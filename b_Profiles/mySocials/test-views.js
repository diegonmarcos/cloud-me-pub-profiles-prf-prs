#!/usr/bin/env node
/* mySocials views guard (#2023): headless Chromium (Playwright) opens EVERY page of dist at 412x915 and fails when
 *  - a themed page (html[data-theme]) does not DISPLAY its own view (the Theater page shipped with no display rule: 200, no error, nothing on screen),
 *  - that view is empty (no text, no painted canvas / image / svg) or holds a renderer error box,
 *  - a page without a theme (articles, social, health, dd, portfolio) has no visible content,
 *  - any page throws a script error,
 *  - the embedded view (?embed=1, what the Cloud Me app loads) still draws the site's floating nav, or the public view lost it.
 * One line per page is printed either way.
 * Usage: node test-views.js [--dist DIR] [--base URL] [--only page.html] [--shots DIR]   (needs playwright)  Default dist: ./dist */
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const distDir = path.resolve(arg('--dist', path.join(__dirname, 'dist')));
const only = arg('--only', ''), shots = arg('--shots', ''), remote = arg('--base', '');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
// the view a theme shows, where it is not .view--<theme>
const VIEW = { 'facebook-diegonmarcos': '.view--facebook', dms: '.view--dms', portfolio: '#pf-main' };   // the portfolio is one page, not a themed view
const viewOf = t => VIEW[t] || (t.startsWith('instagram') ? '.view--instagram' : '.view--' + t);
(async () => {
  const pages = fs.readdirSync(distDir).filter(f => f.endsWith('.html') && (!only || f === only)).sort();
  const server = remote ? null : http.createServer((q, r) => {
    const f = path.join(distDir, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if (!f.startsWith(distDir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end('nf'); }
    r.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
  }).listen(0);
  const base = remote || `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(); const bad = [], lines = [];
  const ctx = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, serviceWorkers: 'block' });
  await ctx.route(/analytics\.diegonmarcos\.com/, r => r.abort());   // third party, not under test
  for (const file of pages) {
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', e => errs.push(String(e).slice(0, 140)));
    const probe = async q => {
      await pg.goto(base + file + q, { waitUntil: 'domcontentloaded', timeout: 45000 }).catch(e => errs.push('load: ' + String(e).slice(0, 100)));
      const theme = await pg.evaluate(() => document.documentElement.getAttribute('data-theme'));
      const sel = theme ? viewOf(theme) : 'body';
      let s = null;
      for (let i = 0; i < 24; i++) {   // up to 12 s: the 3D views import their renderer first
        s = await pg.evaluate(sel => {
          const el = document.querySelector(sel); if (!el) return { missing: true };
          const cs = getComputedStyle(el), r = el.getBoundingClientRect();
          const media = [...el.querySelectorAll('canvas,img,svg,video')].filter(m => { const b = m.getBoundingClientRect(); return b.width > 8 && b.height > 8 && getComputedStyle(m).display !== 'none'; }).length;
          const nav = document.querySelector('.theme-switch');
          const text = [...el.querySelectorAll('*')].filter(n => !n.closest('.theme-switch') && n.children.length === 0 && n.getClientRects().length).map(n => n.textContent.trim()).join(' ').trim().length;
          return { shown: cs.display !== 'none' && cs.visibility !== 'hidden' && r.height > 40, text, media,
            error: !!el.querySelector('[class$="__error"]'), loading: !!el.querySelector('[class$="__loading"]'),
            nav: !!nav && getComputedStyle(nav).display !== 'none' && nav.getBoundingClientRect().height > 0, hasNav: !!nav };
        }, sel);
        if (s.missing || !s.shown || s.error || (!s.loading && (s.text >= 20 || s.media > 0))) break;
        await pg.waitForTimeout(500);
      }
      return { theme, sel, ...s };
    };
    const pub = await probe(''), why = [];
    if (pub.missing) why.push(`no ${pub.sel} element`);
    else {
      if (!pub.shown) why.push(`its view ${pub.sel} is not displayed`);
      if (pub.error) why.push('the view shows a renderer error');
      if (pub.shown && (pub.loading || (pub.text < 20 && pub.media === 0))) why.push(`its view is empty (text ${pub.text}, media ${pub.media}${pub.loading ? ', still loading' : ''})`);
    }
    if (shots) await pg.screenshot({ path: path.join(shots, file.replace('.html', '.png')) });
    const emb = await probe('?embed=1');
    if (emb.hasNav && emb.nav) why.push('embedded (?embed=1): the site nav is drawn');
    if (!emb.missing && (!emb.shown || emb.error)) why.push('embedded (?embed=1): the view is not displayed');
    if (pub.hasNav && !pub.nav) why.push('the public page lost the site nav');
    if (shots) await pg.screenshot({ path: path.join(shots, file.replace('.html', '-embed.png')) });
    for (const e of errs) why.push('script error: ' + e);
    lines.push(`${why.length ? 'FAIL' : 'ok  '} ${file.padEnd(34)} theme=${String(pub.theme).padEnd(24)} view=${pub.sel.padEnd(18)} shown=${pub.shown} text=${pub.text} media=${pub.media} nav(public)=${pub.nav} nav(embed)=${emb.nav}${why.length ? '  <- ' + why.join('; ') : ''}`);
    if (why.length) bad.push(file);
    await pg.close();
  }
  await browser.close(); if (server) server.close();
  console.log(lines.join('\n'));
  console.log(bad.length ? `FAIL: ${bad.length} of ${pages.length} pages: ${bad.join(', ')}` : `PASS: ${pages.length} pages, every page shows its own view with content, no site nav in the embedded view`);
  process.exit(bad.length || !pages.length ? 1 : 0);
})();
