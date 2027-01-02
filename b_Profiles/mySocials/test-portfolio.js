#!/usr/bin/env node
/* mySocials Personal portfolio guard (#2020): headless Chromium (Playwright) opens dist/portfolio.html at 412x915 and checks
 *  1. every declared entry (src/data/portfolio-data.json) is a real link in the index: a public entry to a file that exists in dist,
 *     an external one to https, a device (private) one to the sealed dialog and to nothing else; each carries its app target page:pers/<id>
 *  2. the page draws itself with no script error in three settings: default (3D starts and paints), prefers-reduced-motion (still form,
 *     a visible control that turns 3D on) and WebGL unavailable (still form, every entry still there, the control says so)
 *  3. inside the app (window.CloudMeNav present) every entry hands page:pers/<id> to the app instead of following a web link
 *  4. privacy: no contact detail and no private source name anywhere in what the page ships
 *  5. every index link is reachable by keyboard and the filter narrows the list
 * Usage: node test-portfolio.js [--dist DIR]   (needs playwright)  Default dist: ./dist */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const distDir = path.resolve(arg('--dist', path.join(__dirname, 'dist')));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.png': 'image/png' };
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/data/portfolio-data.json'), 'utf8'));
const ENTRIES = DATA.entries, PREFIX = 'page:pers/';
const SHIPPED = ['portfolio.html', 'portfolio.js', 'portfolio-3d.js', 'style-portfolio.css', 'data-portfolio-data.json.js', 'portfolio-portrait.webp'];
const bad = [];
// #2538 the orbits, their bodies, the index and the chapters are Cloud Me's Pers rows and their pages, in order, checked both ways against
// the copy of its declaration (src/data/cloudme-pers.json): a page that is no entry is red, and so is an entry that is no page
const CLOUDME = JSON.parse(fs.readFileSync(path.join(__dirname, 'src/data/cloudme-pers.json'), 'utf8')).groups;
const parity = d => {
  const rows = CLOUDME.map(g => g.id).join();
  if (d.groups.map(g => g.id).join() !== rows) bad.push(`orbits are ${d.groups.map(g => g.id)}, Cloud Me's rows are ${rows}`);
  if (d.chapters.map(c => c.id).join() !== rows) bad.push(`chapters are ${d.chapters.map(c => c.id)}, want ${rows}`);
  const want = CLOUDME.flatMap(g => g.pages.map(p => `${g.id}/${p.id}/${p.label}`)), got = d.entries.map(e => `${e.group}/${e.id}/${e.label}`);
  for (const x of want) if (!got.includes(x)) bad.push(`Cloud Me's page ${x} is no entry`);
  for (const x of got) if (!want.includes(x)) bad.push(`the entry ${x} is no page of Cloud Me`);
  if (!bad.length && got.join() !== want.join()) bad.push('the entries are not in Cloud Me\'s order');
  // the orbits stay apart: radii, and the still page's tilted ellipses at both squashes
  const rings = [...d.groups].sort((a, b) => a.radius - b.radius);
  const rho = (g, t, q) => { const a = t - g.tilt * Math.PI / 180; return g.radius * q / Math.hypot(q * Math.cos(a), Math.sin(a)); };
  for (let i = 1; i < rings.length; i++) {
    if (rings[i].radius - rings[i - 1].radius < 0.34) bad.push(`orbits ${rings[i - 1].id} and ${rings[i].id} are too close`);
    for (const q of [0.42, 0.68]) if ([...Array(360).keys()].some(t => rho(rings[i], t * Math.PI / 180, q) <= rho(rings[i - 1], t * Math.PI / 180, q))) bad.push(`orbits ${rings[i - 1].id} and ${rings[i].id} cross on the still page`);
  }
};
(async () => {
  for (const f of SHIPPED) if (!fs.existsSync(path.join(distDir, f))) bad.push(`dist lacks ${f}`);
  if (bad.length) { console.log('FAIL\n' + bad.map(b => '  - ' + b).join('\n')); process.exit(1); }
  // 4. privacy, on the shipped text
  const text = ['portfolio.html', 'portfolio.js', 'data-portfolio-data.json.js'].map(f => fs.readFileSync(path.join(distDir, f), 'utf8')).join('\n');
  for (const [name, re] of [['an e-mail address', /[\w.+-]+@[\w-]+\.[a-z]{2,}/i], ['a phone number', /\+\d[\d ()-]{8,}\d/], ['a messaging link', /wa\.me|t\.me\/|viber:|mailto:/], ['a private source', /profile-health|profile-dd|strava\.json/]]) {
    const hit = text.match(re); if (hit) bad.push(`the page ships ${name}: ${hit[0]}`);
  }
  const shipped = (() => { const g = {}; require('vm').runInNewContext(fs.readFileSync(path.join(distDir, 'data-portfolio-data.json.js'), 'utf8'), { globalThis: g, window: g }); return (g.PORTAL_DATA || {})['portfolio-data'] || { entries: [] }; })();
  if (shipped.entries.length) parity(shipped);
  for (const e of shipped.entries) if (e.visibility === 'device' && (e.href || e.collection || e.feeds)) bad.push(`device entry ${e.id} carries a link or data`);
  const server = http.createServer((q, r) => {
    const f = path.join(distDir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(distDir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch();
  const open = async (name, opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, serviceWorkers: 'block', reducedMotion: opts.reduce ? 'reduce' : 'no-preference' });
    if (opts.nogl) await ctx.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; });
    if (opts.bridge) await ctx.addInitScript(() => { window.__nav = []; window.CloudMeNav = { open: t => { window.__nav.push(t); } }; });
    const pg = await ctx.newPage();
    pg.on('pageerror', e => bad.push(`${name}: page error: ${String(e).slice(0, 160)}`));
    pg.on('console', m => { if (m.type() === 'error') bad.push(`${name}: console error: ${m.text().slice(0, 160)}`); });
    pg.on('response', r => { if (r.status() >= 400) bad.push(`${name}: ${r.status()} ${r.url()}`); });
    await pg.goto(base + 'portfolio.html', { waitUntil: 'load', timeout: 30000 });
    await pg.waitForSelector('#pf-index a[data-entry]', { timeout: 10000 }).catch(() => bad.push(`${name}: the index did not render`));
    return { ctx, pg };
  };
  const mode = pg => pg.evaluate(() => document.documentElement.dataset.mode);
  const indexLinks = pg => pg.$$eval('#pf-index a[data-entry]', as => as.map(a => ({ id: a.dataset.entry, href: a.getAttribute('href'), target: a.dataset.target, tab: a.tabIndex, shown: a.getClientRects().length > 0 })));

  // 1 + 2a. default: 3D starts and paints
  { const { ctx, pg } = await open('default');
    const links = await indexLinks(pg);
    if (JSON.stringify(links.map(l => l.id)) !== JSON.stringify(ENTRIES.map(e => e.id))) bad.push(`index entries are ${links.map(l => l.id)}, want ${ENTRIES.map(e => e.id)}`);
    for (const e of ENTRIES) {
      const l = links.find(x => x.id === e.id); if (!l) continue;
      if (l.target !== PREFIX + e.id) bad.push(`${e.id}: app target is ${l.target}`);
      if (l.tab < 0 || !l.shown) bad.push(`${e.id}: the index link is not reachable`);
      if (e.visibility === 'device') { if (l.href !== '#pf-sealed') bad.push(`${e.id}: a private page links to ${l.href}`); }
      else if (e.visibility === 'here') { if (l.href !== '#top') bad.push(`${e.id}: this page links to ${l.href}`); }
      else if (e.visibility === 'external') { if (!/^https:\/\//.test(l.href)) bad.push(`${e.id}: external link is ${l.href}`); }
      else if (l.href !== e.href || !fs.existsSync(path.join(distDir, l.href))) bad.push(`${e.id}: links to ${l.href}, which dist does not hold`);
    }
    await pg.waitForFunction(() => document.documentElement.dataset.mode === '3d', null, { timeout: 20000 }).catch(() => {});
    if ((await mode(pg)) !== '3d') bad.push(`default: 3D did not start (mode ${await mode(pg)}: ${await pg.$eval('#pf-reason', e => e.textContent)})`);
    else {
      await pg.waitForTimeout(1200);
      const st = await pg.evaluate(() => window.PORTFOLIO_STATS && window.PORTFOLIO_STATS());
      if (!st || !(st.frames > 2) || !(st.triangles > 500)) bad.push(`default: the 3D scene is not drawing (${JSON.stringify(st)})`);
      else if (st.ratio > 2) bad.push(`default: the pixel ratio is not capped (${st.ratio})`);
      // off screen = paused: scroll the hero away, the loop must stop; back, it runs again
      await pg.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })); await pg.waitForTimeout(700);
      if ((await pg.evaluate(() => window.PORTFOLIO_STATS().running))) bad.push('default: the 3D loop keeps running with the hero off screen');
      await pg.evaluate(() => scrollTo({ top: 0, behavior: 'instant' })); await pg.waitForTimeout(700);
      if (!(await pg.evaluate(() => window.PORTFOLIO_STATS().running))) bad.push('default: the 3D loop did not resume when the hero came back');
    }
    // a device entry in a browser: explained, never navigated
    const dev = ENTRIES.find(e => e.visibility === 'device');
    await pg.$eval(`#pf-index a[data-entry="${dev.id}"]`, a => a.click());
    if (!(await pg.$eval('#pf-sealed', d => d.open))) bad.push(`${dev.id}: the sealed dialog did not open in a browser`);
    if (!pg.url().endsWith('portfolio.html')) bad.push(`${dev.id}: a private entry navigated to ${pg.url()}`);
    await pg.keyboard.press('Escape');
    // 5. the filter narrows the list
    await pg.fill('#pf-q', ENTRIES[ENTRIES.length - 1].label);
    const left = (await indexLinks(pg)).filter(l => l.shown).map(l => l.id);
    if (left.length !== 1 || left[0] !== ENTRIES[ENTRIES.length - 1].id) bad.push(`the filter left ${left}`);
    await ctx.close(); }

  // 2b. reduced motion: still form, with a control that turns 3D on
  { const { ctx, pg } = await open('reduced-motion', { reduce: true });
    await pg.waitForTimeout(2500);
    if ((await mode(pg)) !== 'lite') bad.push(`reduced-motion: mode is ${await mode(pg)}, want lite`);
    if ((await indexLinks(pg)).filter(l => l.shown).length !== ENTRIES.length) bad.push('reduced-motion: entries missing');
    if (!(await pg.$eval('#pf-still svg', s => s.querySelectorAll('[data-entry]').length >= 1).catch(() => false))) bad.push('reduced-motion: no still orrery');
    const t = await pg.$('#pf-toggle');
    if (!t || !(await t.isVisible()) || (await t.getAttribute('aria-disabled')) === 'true') bad.push('reduced-motion: no usable control to turn 3D on');
    else { await t.click(); await pg.waitForFunction(() => document.documentElement.dataset.mode === '3d', null, { timeout: 20000 }).catch(() => {}); if ((await mode(pg)) !== '3d') bad.push('reduced-motion: the control did not turn 3D on'); }
    await ctx.close(); }

  // 2c. no WebGL: complete still form
  { const { ctx, pg } = await open('no-webgl', { nogl: true });
    await pg.waitForTimeout(2000);
    if ((await mode(pg)) !== 'lite') bad.push(`no-webgl: mode is ${await mode(pg)}, want lite`);
    if ((await indexLinks(pg)).filter(l => l.shown).length !== ENTRIES.length) bad.push('no-webgl: entries missing');
    if ((await pg.$$eval('#pf-still svg .pf-node', n => n.length)) !== ENTRIES.length) bad.push('no-webgl: the still orrery does not hold every entry');
    if ((await pg.$eval('#pf-toggle', t => t.getAttribute('aria-disabled'))) !== 'true') bad.push('no-webgl: the control does not say 3D is unavailable');
    if (!(await pg.$eval('#pf-reason', e => e.textContent.trim().length > 0))) bad.push('no-webgl: no reason shown');
    await ctx.close(); }

  // 3. inside the app: every entry hands its page to the app
  { const { ctx, pg } = await open('in-app', { bridge: true });
    for (const e of ENTRIES) { if (e.visibility === 'here') continue; await pg.$eval(`#pf-index a[data-entry="${e.id}"]`, a => a.click()); }
    const got = await pg.evaluate(() => window.__nav), want = ENTRIES.filter(e => e.visibility !== 'here').map(e => PREFIX + e.id);
    if (JSON.stringify(got) !== JSON.stringify(want)) bad.push(`in-app: the app was handed ${got}, want ${want}`);
    if (!pg.url().endsWith('portfolio.html')) bad.push(`in-app: the page navigated to ${pg.url()}`);
    await ctx.close(); }

  await browser.close(); server.close();
  console.log(bad.length ? 'FAIL\n' + bad.map(b => '  - ' + b).join('\n') : `PASS: ${ENTRIES.length} entries linked, 3D starts, still form complete under reduced motion and without WebGL, the app bridge gets every page, nothing private shipped`);
  process.exit(bad.length ? 1 : 0);
})();
