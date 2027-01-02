// #2020 Personal portfolio (portfolio.html): the page itself. Everything it shows comes from PORTAL_DATA['portfolio-data']
// (gen-portfolio.py). This bundle is small and has no three.js in it: it draws the whole page, the still orrery (SVG) and
// every link, then loads portfolio-3d.js only when WebGL exists, motion is allowed and the hero is on screen.
// Navigation: every entry is a real link. Inside Cloud Me the app exposes window.CloudMeNav.open('page:pers/<id>') and the
// link opens the app page; in a browser a public entry follows its href and a device entry explains that it stays private.

type Dict = Record<string, any>;
type Entry = { id: string; group: string; label: string; visibility: 'here' | 'public' | 'external' | 'device'; href?: string;
  target: string; body: string; line: string; name?: string; note?: string; fact?: { count?: number; text?: string; unit: string };
  feeds?: Dict[]; collection?: Dict[] };
type Frame = { w: number; h: number; cx: number; cy: number; r: number; squash: number };
type Scene = { select(id: string): void; focus(group: string): void; resize(): void; setActive(on: boolean): void; stats(): Dict };

const D: Dict = (globalThis as any).PORTAL_DATA['portfolio-data'];
// the build stamps this script's URL with the bundles' hash; the lazy 3D bundle takes the same stamp, so an app that keeps files by URL fetches it anew
const VERSION: string = (document.currentScript as HTMLScriptElement | null)?.src.replace(/^[^?]*/, '') || '';
const L: Dict = D.labels;
const entries: Entry[] = D.entries;
const groups: Dict[] = D.groups;
const byId: Record<string, Entry> = {};
entries.forEach(e => { byId[e.id] = e; });
const groupOf = (e: Entry): Dict => groups.find(g => g.id === e.group) as Dict;
const root = document.documentElement;
const $ = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
const SVG = 'http://www.w3.org/2000/svg';
const RINGS: number[] = groups.map(g => g.radius);
const OUTER = Math.max(...RINGS);
// how flat the orrery is seen: from well above on a tall phone screen (the orbits fill the height), lower on a wide one
const squashNow = (): number => (innerHeight > innerWidth && innerWidth < 760 ? 0.68 : 0.42);
let SQUASH = squashNow();
const TILT: number[] = groups.map(g => g.tilt);
const LOCK = '<svg class="pf-lock" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7"/><circle cx="12" cy="15.5" r="1.2" fill="currentColor"/></svg>';

function h(tag: string, attrs: Dict | null, ...kids: (Node | string | null | undefined)[]): HTMLElement {
  const el = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'style') el.setAttribute('style', v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const kid of kids) if (kid !== null && kid !== undefined) el.append(kid);
  return el;
}
function s(tag: string, attrs: Dict): SVGElement {
  const el = document.createElementNS(SVG, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  return el;
}
const pad2 = (n: number): string => (n < 10 ? '0' : '') + n;
const bridge = (): any => { const b = (globalThis as any)[D.app.bridge]; return b && typeof b.open === 'function' ? b : null; };
const factText = (e: Entry): [string, string] | null => e.fact ? [String(e.fact.count ?? e.fact.text), e.fact.unit] : null;
function factEl(e: Entry): HTMLElement | null {
  const f = factText(e);
  return f ? h('span', { class: 'pf-fact' }, h('b', null, f[0]), f[1]) : null;
}
function badge(e: Entry): HTMLElement {
  const text = e.visibility === 'device' ? L.badge_device : e.visibility === 'here' ? L.badge_here : e.visibility === 'external' ? L.badge_external : L.badge_public;
  const el = h('span', { class: 'pf-badge' });
  if (e.visibility === 'device') el.innerHTML = LOCK;
  el.append(text);
  return el;
}
function link(e: Entry, cls: string, ...kids: (Node | string | null)[]): HTMLElement {
  const href = e.visibility === 'here' ? '#top' : e.visibility === 'device' ? '#pf-sealed' : e.href;
  return h('a', { class: cls, href, 'data-entry': e.id, 'data-target': e.target, rel: e.visibility === 'external' ? 'noopener' : null }, ...kids);
}
function cta(e: Entry): HTMLElement {
  if (e.visibility === 'here') return h('span', { class: 'pf-cta is-here' }, L.here);
  if (bridge()) return link(e, 'pf-cta', L.open_app);
  if (e.visibility === 'device') return link(e, 'pf-cta is-device', L.sealed_short);
  return link(e, 'pf-cta', L.open + ' ' + e.label);
}
function ink(hex: string): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const lum = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return lum > 0.55 ? '#0b0414' : '#f5f0ea';
}

// ── selection, shared by the still orrery, the 3D scene, the chips and the card ──
let selected = 'personal-hub';
let activeGroup = groups[0].id;
let scene: Scene | null = null;
(globalThis as any).PORTFOLIO_STATS = (): Dict | null => (scene ? scene.stats() : null);

function select(id: string, fromScene = false): void {
  const e = byId[id];
  if (!e) return;
  selected = id;
  activeGroup = e.group;
  drawCard();
  markStill();
  markChips();
  if (scene && !fromScene) scene.select(id);
  if (scene) scene.focus(activeGroup);
}
function step(delta: number): void {
  const i = entries.findIndex(e => e.id === selected);
  select(entries[(i + delta + entries.length) % entries.length].id);
}
function drawCard(): void {
  const e = byId[selected];
  const g = groupOf(e);
  const card = $('pf-card');
  card.style.setProperty('--hue', g.hue);
  card.replaceChildren(
    h('p', { class: 'pf-kicker' }, h('span', null, L.orbit + ' ' + g.numeral + ' · ' + g.label), h('span', null, pad2(entries.indexOf(e) + 1) + ' / ' + pad2(entries.length))),
    h('h2', null, e.name ? e.label + ': ' + e.name : e.label),
    h('p', null, e.line),
    h('div', { class: 'pf-meta' }, cta(e), factEl(e), badge(e)),
    h('div', { class: 'pf-steps' },
      h('button', { class: 'pf-step', type: 'button', 'aria-label': L.prev, 'data-step': '-1' }, '←'),
      h('button', { class: 'pf-step', type: 'button', 'aria-label': L.next, 'data-step': '1' }, '→')),
  );
}
function drawChips(): void {
  const box = $('pf-orbits');
  box.setAttribute('aria-label', L.orbit);
  groups.forEach(g => {
    const n = entries.filter(e => e.group === g.id).length;
    box.append(h('button', { class: 'pf-chip', type: 'button', 'data-group': g.id, style: '--hue:' + g.hue, 'aria-pressed': 'false' }, h('i', null, g.numeral), g.label, h('b', null, String(n))));
  });
  box.addEventListener('click', ev => {
    const b = (ev.target as Element).closest('[data-group]') as HTMLElement | null;
    if (!b) return;
    const first = entries.find(e => e.group === b.dataset.group && e.id !== selected && e.visibility !== 'here') as Entry;
    select(byId[selected].group === b.dataset.group ? selected : first.id);
  });
}
function markChips(): void {
  $('pf-orbits').querySelectorAll('[data-group]').forEach(b => b.setAttribute('aria-pressed', String((b as HTMLElement).dataset.group === activeGroup)));
}

// ── the still orrery: the fallback, and what is on screen until 3D has started ──
function bodies(): { e: Entry; ring: number; angle: number }[] {
  const out: { e: Entry; ring: number; angle: number }[] = [];
  groups.forEach((g, ring) => {
    const list = entries.filter(e => e.group === g.id && e.visibility !== 'here');
    list.forEach((e, i) => out.push({ e, ring, angle: ring * 0.9 + 0.35 + (i / list.length) * Math.PI * 2 }));
  });
  return out;
}
function frame(): Frame {
  SQUASH = squashNow();
  const hero = ($('top')).getBoundingClientRect();
  const band = $('pf-band').getBoundingClientRect();
  return { w: hero.width, h: hero.height, cx: band.left - hero.left + band.width / 2, cy: band.top - hero.top + band.height / 2,
    r: Math.max(90, Math.min(band.width * 0.47, (band.height * 0.5) / (SQUASH + 0.16))), squash: SQUASH };
}
function drawStill(): void {
  const f = frame();
  const svg = s('svg', { viewBox: '0 0 ' + f.w + ' ' + f.h, preserveAspectRatio: 'xMidYMid slice' });
  let seed = 20;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 110; i++) svg.append(s('circle', { class: 'pf-star', cx: (rnd() * f.w).toFixed(1), cy: (rnd() * f.h).toFixed(1), r: (0.35 + rnd() * 0.9).toFixed(2), opacity: (0.12 + rnd() * 0.55).toFixed(2) }));
  const defs = s('defs', {});
  defs.innerHTML = '<radialGradient id="pf-glow"><stop offset="0" stop-color="#f3b765" stop-opacity=".55"/><stop offset=".45" stop-color="#b9a2ff" stop-opacity=".2"/><stop offset="1" stop-color="#b9a2ff" stop-opacity="0"/></radialGradient><clipPath id="pf-clip"><circle cx="' + f.cx + '" cy="' + f.cy + '" r="' + (f.r * 0.19) + '"/></clipPath>';
  svg.append(defs);
  const unit = f.r / OUTER;
  groups.forEach((g, ring) => {
    const el = s('ellipse', { class: 'pf-ring', 'data-group': g.id, cx: f.cx, cy: f.cy, rx: RINGS[ring] * unit, ry: RINGS[ring] * unit * SQUASH, transform: 'rotate(' + TILT[ring] + ' ' + f.cx + ' ' + f.cy + ')', style: '--hue:' + g.hue });
    svg.append(el);
  });
  const sr = f.r * 0.19;
  svg.append(s('circle', { class: 'pf-sun-glow', cx: f.cx, cy: f.cy, r: sr * 2.6, fill: 'url(#pf-glow)' }));
  const img = s('image', { href: D.hero.portrait.src, x: f.cx - sr, y: f.cy - sr, width: sr * 2, height: sr * 2, 'clip-path': 'url(#pf-clip)', preserveAspectRatio: 'xMidYMid slice' });
  const sun = s('g', { class: 'pf-node is-sun', 'data-entry': 'personal-hub' });
  sun.append(img, s('circle', { class: 'pf-sun-ring', cx: f.cx, cy: f.cy, r: sr + 3 }), s('circle', { class: 'hit', cx: f.cx, cy: f.cy, r: sr + 8 }));
  svg.append(sun);
  bodies().forEach(b => {
    const t = (TILT[b.ring] * Math.PI) / 180;
    const x0 = RINGS[b.ring] * unit * Math.cos(b.angle), y0 = RINGS[b.ring] * unit * SQUASH * Math.sin(b.angle);
    const x = f.cx + x0 * Math.cos(t) - y0 * Math.sin(t), y = f.cy + x0 * Math.sin(t) + y0 * Math.cos(t);
    const g = s('g', { class: 'pf-node' + (b.e.visibility === 'device' ? ' is-device' : ''), 'data-entry': b.e.id, 'data-group': b.e.group, style: '--hue:' + groupOf(b.e).hue });
    // the label sits on the outer side of its body, unless it would leave the frame: then it turns inward
    const room = b.e.label.length * 7.4 + 16;
    const right = x >= f.cx ? x + 11 + room <= f.w - 4 : x - 11 - room < 4;
    const text = s('text', { x: x + (right ? 11 : -11), y: y + 4, 'text-anchor': right ? 'start' : 'end' });
    text.textContent = b.e.label;
    g.append(s('circle', { class: 'halo', cx: x, cy: y, r: 10 }), s('circle', { class: 'dot', cx: x, cy: y, r: 5 }), text, s('circle', { class: 'hit', cx: x, cy: y, r: 20 }));
    svg.append(g);
  });
  svg.addEventListener('click', ev => {
    const n = (ev.target as Element).closest('[data-entry]');
    if (n) select(n.getAttribute('data-entry') as string);
  });
  $('pf-still').replaceChildren(svg);
  markStill();
}
function markStill(): void {
  $('pf-still').querySelectorAll('.pf-node, .pf-ring').forEach(n => {
    n.classList.toggle('is-active', n.getAttribute('data-group') === activeGroup);
    n.classList.toggle('is-selected', n.getAttribute('data-entry') === selected);
  });
}

// ── 3D: lazy, optional, never needed for content or navigation ──
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const webgl = ((): boolean => {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (_) { return false; }
})();
const PREF = 'pf-3d';
const pref = (): string | null => { try { return localStorage.getItem(PREF); } catch (_) { return null; } };
const remember = (v: string): void => { try { localStorage.setItem(PREF, v); } catch (_) { /* private mode */ } };
let loading = false;

function setMode(mode: 'lite' | 'loading' | '3d', reason = ''): void {
  root.dataset.mode = mode;
  const t = $('pf-toggle');
  t.textContent = !webgl ? D.controls.unavailable : mode === 'loading' ? D.controls.loading : mode === '3d' ? D.controls.off : D.controls.on;
  t.setAttribute('aria-pressed', String(mode === '3d'));
  if (!webgl) t.setAttribute('aria-disabled', 'true');
  $('pf-hint').textContent = mode === '3d' ? D.hero.hint_3d : D.hero.hint_lite;
  $('pf-reason').textContent = reason;
}
function start3d(): void {
  if (!webgl || loading || root.dataset.mode === '3d') return;
  if (scene) { scene.setActive(true); setMode('3d'); return; }
  loading = true;
  setMode('loading');
  const fail = (): void => { loading = false; setMode('lite', D.controls.lite_reason_webgl); };
  const tag = document.createElement('script');
  tag.src = 'portfolio-3d.js' + VERSION;
  tag.onerror = fail;
  tag.onload = (): void => {
    try {
      scene = (globalThis as any).PORTFOLIO_3D.mount({
        canvas: $('pf-canvas'), tags: $('pf-tags'), data: D, bodies: bodies().map(b => ({ id: b.e.id, ring: b.ring, angle: b.angle })), rings: RINGS,
        frame, reduced, auto: pref() !== 'on',
        onLost: () => { if (scene) scene.setActive(false); setMode('lite', D.controls.lite_reason_webgl); },
        onSelect: (id: string) => select(id, true),
        onSlow: () => { if (scene) scene.setActive(false); setMode('lite', D.controls.lite_reason_slow); },
        onReady: () => { loading = false; setMode('3d'); if (scene) { scene.select(selected); scene.focus(activeGroup); } },
      });
    } catch (_) { fail(); }
  };
  document.head.append(tag);
}
function stop3d(reason: string): void {
  if (scene) scene.setActive(false);
  setMode('lite', reason);
}
function boot3d(): void {
  const p = pref();
  if (!webgl) { setMode('lite', D.controls.lite_reason_webgl); return; }
  if (p === 'off') { setMode('lite', D.controls.lite_reason_choice); return; }
  if (reduced && p !== 'on') { setMode('lite', D.controls.lite_reason_motion); return; }
  setMode('lite');
  const go = (): void => {
    if (!('IntersectionObserver' in window)) { start3d(); return; }
    const io = new IntersectionObserver(list => { if (list.some(x => x.isIntersecting)) { io.disconnect(); start3d(); } });
    io.observe($('top'));
  };
  const idle = (globalThis as any).requestIdleCallback as ((cb: () => void, o?: Dict) => void) | undefined;
  const later = (): void => { if (idle) idle(go, { timeout: 1200 }); else setTimeout(go, 350); };
  if (document.readyState === 'complete') later(); else addEventListener('load', later, { once: true });
}

// ── the index: the complete, accessible navigation ──
function drawIndex(): void {
  const nav = $('pf-index');
  nav.setAttribute('aria-label', L.index_title);
  const input = h('input', { id: 'pf-q', type: 'search', placeholder: L.search_placeholder, autocomplete: 'off', enterkeyhint: 'search' }) as HTMLInputElement;
  const count = h('span', { class: 'pf-count', role: 'status' });
  const filters = h('div', { class: 'pf-filters', role: 'group', 'aria-label': L.search });
  [['all', L.filter_all], ['public', L.filter_public], ['device', L.filter_device]].forEach(([k, label], i) =>
    filters.append(h('button', { class: 'pf-chip', type: 'button', 'data-filter': k, 'aria-pressed': String(i === 0) }, label)));
  filters.append(count);
  const lists = h('div', { class: 'pf-groups' });
  const none = h('p', { class: 'pf-none', hidden: true }, L.none);
  groups.forEach(g => {
    const list = entries.filter(e => e.group === g.id);
    const ol = h('ol', null);
    list.forEach(e => ol.append(h('li', { class: 'pf-row', 'data-vis': e.visibility === 'device' ? 'device' : 'public', 'data-text': (e.label + ' ' + e.line + ' ' + g.label).toLowerCase() },
      link(e, '', h('span', { class: 'pf-num' }, pad2(entries.indexOf(e) + 1)),
        h('span', null, h('strong', null, e.label), h('span', { class: 'pf-line' }, e.line)),
        h('span', { class: 'pf-side' }, factEl(e), badge(e))))));
    lists.append(h('section', { class: 'pf-group pf-rise', style: '--hue:' + g.hue, 'aria-labelledby': 'pf-g-' + g.id },
      h('header', null, h('span', { class: 'pf-numeral', 'aria-hidden': 'true' }, g.numeral),
        h('h3', { id: 'pf-g-' + g.id }, g.label, h('small', null, list.length + ' ' + L.pages)), h('p', null, g.line)), ol));
  });
  nav.append(
    h('p', { class: 'pf-kicker pf-rise' }, pad2(entries.length) + ' ' + L.pages),
    h('h2', { class: 'pf-h2 pf-rise' }, L.index_title), h('p', { class: 'pf-lead pf-rise' }, L.index_lead),
    h('div', { class: 'pf-tools pf-rise' }, h('div', { class: 'pf-search' }, h('label', { for: 'pf-q' }, L.search), input), filters), lists, none);
  let vis = 'all';
  const apply = (): void => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    lists.querySelectorAll('.pf-group').forEach(sec => {
      let any = 0;
      sec.querySelectorAll('.pf-row').forEach(row => {
        const el = row as HTMLElement;
        const ok = (vis === 'all' || el.dataset.vis === vis) && (!q || (el.dataset.text as string).includes(q));
        el.hidden = !ok;
        if (ok) any++;
      });
      (sec as HTMLElement).hidden = any === 0;
      shown += any;
    });
    none.hidden = shown !== 0;
    count.textContent = shown + ' / ' + entries.length + ' ' + L.pages;
  };
  input.addEventListener('input', apply);
  filters.addEventListener('click', ev => {
    const b = (ev.target as Element).closest('[data-filter]') as HTMLElement | null;
    if (!b) return;
    vis = b.dataset.filter as string;
    filters.querySelectorAll('[data-filter]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    apply();
  });
  apply();
}

// ── chapters ──
function blockHead(e: Entry): HTMLElement {
  return h('header', null, h('div', null, h('h3', { class: 'pf-h3' }, e.name ? e.label + ': ' + e.name : e.label), factEl(e)), cta(e));
}
function item(tag: string, cls: string, row: Dict, art: Node | null, style = ''): HTMLElement {
  const sub = [row.by, row.year].filter(Boolean).join(' · ');
  return h(tag, { class: cls, style }, art, h('b', null, row.title), sub ? h('small', null, sub) : null);
}
const STYLES: Record<string, (e: Entry) => HTMLElement> = {
  spines: e => h('ul', { class: 'pf-scroller pf-shelf' }, ...(e.collection as Dict[]).map((r, i) =>
    h('li', { class: 'pf-spine', style: '--c:' + r.color + ';--t:' + ink(r.color) + ';--h:' + ((r.title.length * 7 + i * 13) % 46) }, h('b', null, r.title), h('small', null, r.by)))),
  discs: e => h('ul', { class: 'pf-scroller' }, ...(e.collection as Dict[]).map(r => item('li', 'pf-item pf-disc', r, h('i', { 'aria-hidden': 'true' }), '--c:' + r.color))),
  bottles: e => h('ul', { class: 'pf-scroller' }, ...(e.collection as Dict[]).map(r => item('li', 'pf-item pf-bottle', r,
    h('span', { 'aria-hidden': 'true', html: '<svg viewBox="0 0 46 150"><path class="glass" d="M17 26V34C17 48 4 50 4 66V140Q4 146 10 146H36Q42 146 42 140V66C42 50 29 48 29 34V26Z"/><rect class="shine" x="8" y="68" width="3" height="66" rx="1.5"/><rect class="tag" x="10" y="86" width="26" height="30" rx="1"/><rect class="foil" x="16" y="4" width="14" height="24" rx="2"/></svg>' }),
    '--c:' + r.color + ';--c2:' + r.color2))),
  courses: e => h('div', { class: 'pf-courses' }, h('h4', null, e.name || e.label), h('p', null, e.line),
    h('ul', null, ...(e.collection as Dict[]).map(r => h('li', null, r.title, h('span', null, String(r.count)))))),
  frames: e => h('ul', { class: 'pf-scroller pf-strip' }, ...(e.collection as Dict[]).map(r =>
    h('li', { class: 'pf-frame', style: '--c:' + r.color }, h('div', null, h('b', null, r.title), h('small', null, [r.by, r.year].filter(Boolean).join(' · ')))))),
  titles: e => h('ol', { class: 'pf-titles' }, ...(e.collection as Dict[]).map(r => h('li', null, r.title))),
};
const BLOCKS: Record<string, (b: Dict, hue: string) => HTMLElement> = {
  portrait: () => h('figure', { class: 'pf-portrait' }, h('img', { src: D.hero.portrait.src, alt: D.hero.portrait.alt, width: 96, height: 96, loading: 'eager', decoding: 'async' }), h('figcaption', null, D.hero.tagline)),
  prompts: b => h('dl', { class: 'pf-prompts' }, ...b.rows.map((r: Dict) => h('div', null, h('dt', null, r.q), h('dd', null, r.a)))),
  facts: b => h('dl', { class: 'pf-facts' }, ...b.rows.map((r: Dict) => h('div', null, h('dt', null, r.label), h('dd', null, r.value)))),
  chips: b => h('div', null, h('p', { class: 'pf-sub' }, b.title), h('ul', { class: 'pf-chips' }, ...b.rows.map((r: string) => h('li', null, r)))),
  feeds: b => {
    const feeds = byId[b.entry].feeds as Dict[];
    const max = Math.log(Math.max(...feeds.map(f => f.count)) + 1);
    return h('div', null, h('p', { class: 'pf-sub' }, b.title), h('ul', { class: 'pf-feeds' }, ...feeds.map(f =>
      h('li', null, h('a', { href: f.href }, h('span', null, h('strong', null, f.label), h('em', null, f.handle)),
        h('span', { class: 'pf-fact' }, h('b', null, String(f.count)), f.unit),
        h('i', { style: '--w:' + (Math.log(f.count + 1) / max).toFixed(3), 'aria-hidden': 'true' }))))));
  },
  entries: b => h('ul', { class: 'pf-scroller' }, ...b.ids.map((id: string) => {
    const e = byId[id];
    return h('li', null, link(e, 'pf-ticket' + (e.visibility === 'device' ? ' is-device' : ''), h('span', null, h('strong', null, e.label), h('span', { class: 'pf-line' }, e.line)), badge(e)));
  })),
  sealed: b => h('ul', { class: 'pf-ledgers' }, ...b.ids.map((id: string) => {
    const e = byId[id];
    const f = factText(e);
    return h('li', { class: f ? 'pf-ledger-wrap has-fact' : 'pf-ledger-wrap', style: f ? 'grid-column:1/-1' : '' }, link(e, 'pf-ledger' + (f ? ' has-fact' : ''),
      f ? h('span', { class: 'pf-big' }, f[0], h('small', null, f[1])) : h('span', { html: LOCK }),
      h('span', null, h('strong', null, e.label), h('span', { class: 'pf-line' }, e.note || e.line)),
      h('span', { class: 'pf-seal' }, f ? L.sealed_short : L.no_public_data)));
  })),
  collection: b => { const e = byId[b.entry]; return h('div', null, blockHead(e), STYLES[b.style](e)); },
};
function drawChapters(): void {
  const box = $('pf-chapters');
  (D.chapters as Dict[]).forEach(ch => {
    const g = groups.find(x => x.id === ch.id) as Dict;
    const head = h('header', { 'data-numeral': g.numeral, class: 'pf-rise' }, h('p', { class: 'pf-kicker' }, ch.kicker), h('h2', { class: 'pf-h2', id: 'pf-ch-' + ch.id }, ch.title),
      Array.isArray(ch.lead) ? h('ul', { class: 'pf-bio' }, ...ch.lead.map((x: string) => h('li', null, x))) : h('p', { class: 'pf-lead' }, ch.lead));
    const sec = h('section', { class: 'pf-chapter', style: '--hue:' + g.hue, 'aria-labelledby': 'pf-ch-' + ch.id }, head);
    (ch.blocks as Dict[]).forEach(b => sec.append(h('div', { class: 'pf-block pf-rise pf-b-' + b.kind }, BLOCKS[b.kind](b, g.hue))));
    box.append(sec);
  });
  const c = D.colophon;
  $('pf-colophon').append(h('h2', { class: 'pf-rise' }, c.title), h('ul', { class: 'pf-rise' }, ...c.lines.map((x: string) => h('li', null, x))), h('a', { class: 'pf-cta is-here', href: '#top' }, L.back_top));
}

// ── a device page, asked for outside the app ──
function openSealed(e: Entry): void {
  const d = $('pf-sealed') as HTMLDialogElement;
  d.setAttribute('aria-label', e.label + ': ' + L.sealed_title);
  d.replaceChildren(h('span', { html: LOCK }), h('p', { class: 'pf-kicker' }, L.sealed_title), h('h2', null, e.label), h('p', { class: 'pf-body' }, e.line),
    h('p', { class: 'pf-body' }, L.sealed_body), h('form', { method: 'dialog' }, h('button', { class: 'pf-cta is-here', type: 'submit' }, L.close)));
  if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
}

function wire(): void {
  document.addEventListener('click', ev => {
    const t = ev.target as Element;
    const stepBtn = t.closest('[data-step]') as HTMLElement | null;
    if (stepBtn) { step(Number(stepBtn.dataset.step)); (document.querySelector('[data-step="' + stepBtn.dataset.step + '"]') as HTMLElement).focus(); return; }
    const a = t.closest('a[data-target]') as HTMLElement | null;
    if (!a) return;
    const e = byId[a.dataset.entry as string];
    if (!e || e.visibility === 'here') return;
    const b = bridge();
    if (b) { ev.preventDefault(); b.open(e.target); return; }
    if (e.visibility === 'device') { ev.preventDefault(); openSealed(e); }
  });
  document.addEventListener('keydown', ev => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((ev.target as Element).tagName);
    if (ev.key === '/' && !typing) { ev.preventDefault(); $('pf-q').focus(); return; }
    if (typing || !(ev.target as Element).closest('.pf-hero')) return;
    if (ev.key === 'ArrowRight') step(1); else if (ev.key === 'ArrowLeft') step(-1);
  });
  $('pf-toggle').addEventListener('click', () => {
    if (!webgl) { $('pf-reason').textContent = D.controls.lite_reason_webgl; return; }
    if (root.dataset.mode === 'lite') { remember('on'); start3d(); } else { remember('off'); stop3d(D.controls.lite_reason_choice); }
  });
  let raf = 0;
  const sized = (): void => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { drawStill(); if (scene) scene.resize(); }); };
  if ('ResizeObserver' in window) new ResizeObserver(sized).observe($('top')); else addEventListener('resize', sized);
  const bar = h('div', { class: 'pf-progress', 'aria-hidden': 'true' });
  document.body.prepend(bar);
  let tick = false;
  addEventListener('scroll', () => {
    if (tick) return;
    tick = true;
    requestAnimationFrame(() => { tick = false; const max = root.scrollHeight - innerHeight; bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')'; });
  }, { passive: true });
  if (!reduced && 'IntersectionObserver' in window) {
    root.classList.add('pf-anim');
    const io = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } }), { rootMargin: '0px 0px -6% 0px', threshold: 0.04 });
    document.querySelectorAll('.pf-rise').forEach(el => io.observe(el));
  }
}

function main(): void {
  document.title = D.meta.title;
  (document.querySelector('meta[name="description"]') as HTMLMetaElement).content = D.meta.description;
  $('pf-skip').textContent = L.skip;
  $('pf-eyebrow').textContent = D.hero.eyebrow;
  $('pf-title').append(D.hero.title_lead, ' ', h('em', null, D.hero.title_tail));
  $('pf-tagline').textContent = D.hero.tagline;
  entries.forEach(e => $('pf-tags').append(h('span', { class: 'pf-tag', 'data-entry': e.id, 'data-group': e.group, style: '--hue:' + groupOf(e).hue }, e.label)));
  drawChips();
  drawIndex();
  drawChapters();
  drawStill();
  select(selected);
  wire();
  boot3d();
}
main();
