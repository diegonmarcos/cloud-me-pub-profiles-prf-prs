#!/usr/bin/env node
/* mySocials DMs card guard (#1999): headless Chromium (Playwright) opens dms.html at 412x915 and checks that EVERY channel of the page is a card
 * with a "Show QR code" button and an "Open" link, that Open is the channel's deep link, and that the QR the button reveals DECODES (jsQR) to that same
 * deep link. The expected list below is independent of the page source: a dropped channel, a changed link or a QR of something else is red.
 * Usage: node test-dms-cards.js [--dist DIR] [--shot FILE] [--shot-qr FILE]   (needs playwright and jsqr)  Default dist: ./dist */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const jsQR = require('jsqr');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const distDir = path.resolve(arg('--dist', path.join(__dirname, 'dist')));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
// every channel the page has ever listed (rule 16: nothing dropped), in order; the duplicated Mail is the owner's own list
const EXPECTED = [
  ['mailMe', 'mailto:me@diegonmarcos.com'], ['myBeeper', 'https://beeper.com'],
  ['Mail', 'mailto:me@diegonmarcos.com'], ['Wapp0', 'https://wa.me/34680614213'], ['Wapp1', 'https://wa.me/4915176069920'], ['Telegram', 'https://t.me/diegonmarcos'],
  ['Viber', 'viber://chat?number=%2B4915176069920'], ['Matrix', 'https://matrix.to/#/@diegonmarcos:matrix.org'], ['igDM', 'https://ig.me/m/diegonmarcos'],
  ['XDM', 'https://x.com/messages/compose?recipient_id=171055690'], ['LinkedinDM', 'https://linkedin.com/in/diegonmarcos'], ['ICQ', 'https://icq.com/chat'], ['Mail', 'mailto:me@diegonmarcos.com'],
];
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
  const cards = await pg.$$('.dm-card');
  if (cards.length !== EXPECTED.length) bad.push(`${cards.length} cards, want ${EXPECTED.length}`);
  for (let i = 0; i < Math.min(cards.length, EXPECTED.length); i++) {
    const [name, url] = EXPECTED[i], c = cards[i];
    const got = await c.getAttribute('data-channel'); if (got !== name) { bad.push(`card ${i} is ${got}, want ${name}`); continue; }
    const open = await c.$('a.dm-card__btn--open'), qrBtn = await c.$('button[data-dm-qr]');
    if (!open) { bad.push(`${name}: no Open link`); } else if ((await open.getAttribute('href')) !== url) bad.push(`${name}: Open is ${await open.getAttribute('href')}, want ${url}`);
    if (!qrBtn) { bad.push(`${name}: no Show QR code button`); continue; }
    if (!/QR/.test(await qrBtn.textContent())) bad.push(`${name}: QR button text`);
    if (await c.$('svg.dm-card__qr-svg')) bad.push(`${name}: QR drawn before the button was pressed`);
    await qrBtn.click();
    if ((await qrBtn.getAttribute('aria-expanded')) !== 'true') bad.push(`${name}: aria-expanded not true after Show QR code`);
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
  console.log(bad.length ? 'FAIL\n' + bad.map(b => '  - ' + b).join('\n') : `PASS: ${EXPECTED.length} cards, each with Show QR code + Open, every QR decodes to its deep link`);
  process.exit(bad.length ? 1 : 0);
})();
