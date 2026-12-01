#!/usr/bin/env node
/* mySocials DMs card guard (#1999, #2003): headless Chromium (Playwright) opens dms.html at 412x915 and checks the page structure:
 * the Personal VCard group on top (a card with Download, Open and View), then every DISTINCT channel exactly once under its type group, each with
 * a "Show QR code" button and an "Open" link. Open is the channel's deep link and the QR the button reveals DECODES (jsQR) to that same link.
 * The expected list is independent of the page source: a dropped channel, a mis-grouped one, a changed link, a broken VCard action or a QR of
 * something else is red.
 * Usage: node test-dms-cards.js [--dist DIR] [--shot FILE] [--shot-qr FILE]   (needs playwright and jsqr)  Default dist: ./dist */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const jsQR = require('jsqr');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const distDir = path.resolve(arg('--dist', path.join(__dirname, 'dist')));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
// #2003 every DISTINCT channel once, under its type group (the duplicated trailing Mail was removed on the owner's order); the Personal VCard group is on top.
const VCF = 'https://linktree.diegonmarcos.com/public/diegonmarcos-contact.vcf';
const VCARD_IMG = 'https://linktree.diegonmarcos.com/vcard-personal.html';   // #2007 Open on the Personal VCard card shows the vCard CARD (not the QR png)
const GROUPS = [
  ['vcard', [['Personal VCard', VCF]]],
  ['email', [['Mail', 'mailto:me@diegonmarcos.com'], ['mailMe', 'mailto:42@diegonmarcos.com']]],
  ['instant', [['Wapp0', 'https://wa.me/34680614213'], ['Wapp1', 'https://wa.me/4915176069920'], ['Telegram', 'https://t.me/diegonmarcos'], ['Viber', 'viber://chat?number=%2B4915176069920'], ['Matrix', 'https://matrix.to/#/@diegonmarcos:matrix.org']]],
  ['social', [['igDM', 'https://ig.me/m/diegonmarcos'], ['XDM', 'https://x.com/messages/compose?recipient_id=171055690'], ['LinkedinDM', 'https://linkedin.com/in/diegonmarcos']]],
  ['legacy', [['ICQ', 'https://icq.com/chat']]],
  ['aggregator', [['myBeeper', 'https://beeper.com']]],
];
const EXPECTED = GROUPS.flatMap(([g, items]) => items.map(([n, u]) => [g, n, u]));
(async () => {
  const server = http.createServer((q, r) => {
    const f = path.join(distDir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(distDir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(); const bad = [];
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.route(/analytics\.diegonmarcos\.com|fonts\.(googleapis|gstatic)\.com/, r => r.abort());   // third parties are not under test
  const pg = await ctx.newPage();
  pg.on('pageerror', e => bad.push('page error: ' + String(e).slice(0, 120)));
  await pg.goto(base + 'dms.html', { waitUntil: 'domcontentloaded', timeout: 30000 }); await pg.waitForSelector('.dm-card', { timeout: 10000 }).catch(() => bad.push('no .dm-card rendered'));
  const groups = await pg.$$eval('section.dms-group', ss => ss.map(x => x.dataset.group));
  if (JSON.stringify(groups) !== JSON.stringify(GROUPS.map(g => g[0]))) bad.push(`groups are ${groups}, want ${GROUPS.map(g => g[0])}`);
  const heads = await pg.$$eval('section.dms-group > h2.dms-group__title', hs => hs.length); if (heads !== GROUPS.length) bad.push(`${heads} group headers, want ${GROUPS.length}`);
  const cards = await pg.$$('.dm-card');
  if (cards.length !== EXPECTED.length) bad.push(`${cards.length} cards, want ${EXPECTED.length}`);
  for (let i = 0; i < Math.min(cards.length, EXPECTED.length); i++) {
    const [grp, name, url] = EXPECTED[i], c = cards[i];
    const got = await c.getAttribute('data-channel'); if (got !== name) { bad.push(`card ${i} is ${got}, want ${name}`); continue; }
    const inGroup = await c.evaluate(el => el.closest('section.dms-group').dataset.group); if (inGroup !== grp) bad.push(`${name} is under ${inGroup}, want ${grp}`);
    const open = await c.$('a.dm-card__btn--open'), qrBtn = await c.$('button[data-dm-qr]');
    const want = grp === 'vcard' ? VCARD_IMG : url;
    if (!open) { bad.push(`${name}: no Open link`); } else if ((await open.getAttribute('href')) !== want) bad.push(`${name}: Open is ${await open.getAttribute('href')}, want ${want}`);
    if (grp === 'vcard') {
      const dl = await c.$('a.dm-card__btn--download');
      if (!dl) bad.push(`${name}: no Download`); else if ((await dl.getAttribute('href')) !== VCF || (await dl.getAttribute('download')) === null) bad.push(`${name}: Download is not the .vcf with a download attribute`);
      const btns = await c.$$eval('.dm-card__actions > .dm-card__btn', bs => bs.map(b => b.textContent.trim()));   // #2007 exactly four, in this order
      if (JSON.stringify(btns) !== JSON.stringify(['Show Qr Code', 'Open', 'Download', 'Copy'])) bad.push(`${name}: buttons are ${btns}, want Show Qr Code | Open | Download | Copy`);
    } else if (!qrBtn || !/QR/.test(await qrBtn.textContent())) bad.push(`${name}: no Show QR code button`);
    if (!qrBtn) continue;
    if (await c.$('svg.dm-card__qr-svg')) bad.push(`${name}: QR drawn before the button was pressed`);
    await qrBtn.click();
    if ((await qrBtn.getAttribute('aria-expanded')) !== 'true') bad.push(`${name}: aria-expanded not true after the button`);
    const svg = await c.$('svg.dm-card__qr-svg'); if (!svg) { bad.push(`${name}: no QR after pressing the button`); continue; }
    const px = await pg.evaluate(async el => {
      const x = new XMLSerializer().serializeToString(el), img = new Image();
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(x); });
      const n = 328, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); g.drawImage(img, 0, 0, n, n);
      return { n, data: Array.from(g.getImageData(0, 0, n, n).data) };
    }, svg);
    const dec = jsQR(Uint8ClampedArray.from(px.data), px.n, px.n);
    if (!dec) bad.push(`${name}: the QR does not decode`); else if (dec.data !== url) bad.push(`${name}: the QR encodes ${dec.data}, want ${url}`);
  }
  const shot = arg('--shot', ''), shotQr = arg('--shot-qr', '');
  if (shot) { await pg.evaluate(() => scrollTo(0, 0)); await pg.screenshot({ path: shot, fullPage: false }); }
  if (shotQr) { await pg.evaluate(() => document.querySelector('.dm-card[data-channel="Telegram"]').scrollIntoView({ block: 'center' })); await pg.screenshot({ path: shotQr }); }
  await browser.close(); server.close();
  console.log(bad.length ? 'FAIL\n' + bad.map(b => '  - ' + b).join('\n') : `PASS: ${EXPECTED.length} cards in typed groups, the VCard with Download + Open + View, every QR decodes to its link`);
  process.exit(bad.length ? 1 : 0);
})();
