// #2020 Personal portfolio: the 3D orrery (three.js, bundled; loaded by portfolio.ts only when it is wanted).
// One tilted orbit per Pers row of Cloud Me (data.groups) around the portrait. Every body is procedural and, where the page has
// public data, BUILT FROM it: one box per book, one disc per record, one bottle per wine, one frame per film, one sheet per
// article, one plate per course with one bead per dish, one moon per feed sized by its count. A page whose data is
// private is a sealed cage with nothing inside. No models, no textures except the portrait.
// Phone budget: capped pixel ratio, no shadows, no post-processing, instanced geometry, the loop stops when the hero is
// off screen, the tab is hidden or 3D is switched off, and a slow device is stepped down, then handed back to the still page.
import {
  AdditiveBlending, AmbientLight, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, Color, CylinderGeometry,
  DirectionalLight, DoubleSide, EdgesGeometry, Group, IcosahedronGeometry, InstancedMesh, LatheGeometry,
  LineBasicMaterial, LineLoop, LineSegments, Mesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, OctahedronGeometry,
  PerspectiveCamera, PlaneGeometry, PointLight, Points, PointsMaterial, RingGeometry, Scene, ShaderMaterial, SphereGeometry,
  SRGBColorSpace, TextureLoader, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from 'three';

type Dict = Record<string, any>;
type Opts = { canvas: HTMLCanvasElement; tags: HTMLElement; data: Dict; bodies: { id: string; ring: number; angle: number }[]; rings: number[];
  frame: () => { w: number; h: number; cx: number; cy: number; r: number; squash: number }; reduced: boolean; auto: boolean;
  onSelect: (id: string) => void; onSlow: () => void; onLost: () => void; onReady: () => void };
type Body = { id: string; ring: number; angle: number; node: Group; spin: Object3D; scale: number; tag: HTMLElement | null; pulse?: Mesh[] };

const FOV = 30;
// one incline and one speed per orbit: the rings share a centre and differ in radius by 0.35 or more, so no two bodies can meet
const INCLINE = [[0.1, 0.04], [-0.07, -0.05], [0.13, 0.02], [-0.16, 0.08], [0.06, -0.07], [-0.11, -0.02], [0.08, 0.06]];
const SPEED = [0.05, -0.022, 0.034, -0.028, 0.044, -0.038, 0.07];
const SIZE = 0.82;

const lift = (hex: string, min = 0.34): Color => {
  const c = new Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  return c.setHSL(hsl.h, Math.min(1, hsl.s * 1.1 + 0.06), Math.max(min, hsl.l));
};
const solid = (color: Color | string, extra: Dict = {}): MeshStandardMaterial =>
  new MeshStandardMaterial({ color, roughness: 0.52, metalness: 0.12, flatShading: true, ...extra });
const tmp = new Object3D();
function instanced(geo: BufferGeometry, mat: MeshStandardMaterial, n: number, place: (i: number, o: Object3D) => Color | null): InstancedMesh {
  const mesh = new InstancedMesh(geo, mat, n);
  for (let i = 0; i < n; i++) {
    tmp.position.set(0, 0, 0); tmp.rotation.set(0, 0, 0); tmp.scale.set(1, 1, 1);
    const c = place(i, tmp);
    tmp.updateMatrix();
    mesh.setMatrixAt(i, tmp.matrix);
    if (c) mesh.setColorAt(i, c);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  return mesh;
}
const white = (): MeshStandardMaterial => solid('#ffffff');

// ── one builder per kind of body; `rows` is the page's own published list ──
const BUILD: Record<string, (e: Dict, hue: Color, body: Body) => Object3D> = {
  books: e => {
    const rows = e.collection as Dict[], n = rows.length, g = new Group();
    g.add(instanced(new BoxGeometry(0.046, 1, 0.15), white(), n, (i, o) => {
      const tall = 0.2 + ((rows[i].title.length * 7 + i * 13) % 46) / 460;
      o.scale.y = tall; o.position.set((i - (n - 1) / 2) * 0.05, tall / 2 - 0.12, 0); o.rotation.z = i === n - 1 ? 0.16 : 0;
      return lift(rows[i].color);
    }));
    const shelf = new Mesh(new BoxGeometry(n * 0.05 + 0.06, 0.012, 0.18), solid('#3a2d4a'));
    shelf.position.y = -0.126;
    g.add(shelf);
    return g;
  },
  records: e => {
    const rows = e.collection as Dict[], n = rows.length, g = new Group();
    const at = (i: number, o: Object3D, lift_ = 0): void => { const a = (i / n) * Math.PI * 2; o.position.set(Math.cos(a) * 0.11, (i - n / 2) * 0.012 + lift_, Math.sin(a) * 0.11); };
    // a record is dark by nature: the vinyl keeps a sheen, every disc gets its own label colour and a rim that catches the light
    g.add(instanced(new CylinderGeometry(0.155, 0.155, 0.008, 40), solid('#3b3350', { flatShading: false, roughness: 0.22, metalness: 0.75, emissive: '#1c1530', emissiveIntensity: 0.9 }), n, (i, o) => { at(i, o); return null; }));
    g.add(instanced(new CylinderGeometry(0.072, 0.072, 0.011, 24), solid('#ffffff', { flatShading: false, emissive: '#ffffff', emissiveIntensity: 0.08 }), n, (i, o) => { at(i, o, 0.001); return lift(rows[i].color, 0.5); }));
    g.add(instanced(new TorusGeometry(0.155, 0.0035, 6, 40), solid('#cfc4ee', { flatShading: false, metalness: 0.6, roughness: 0.3 }), n, (i, o) => { at(i, o); o.rotation.x = Math.PI / 2; return null; }));
    g.rotation.x = 0.5;
    return g;
  },
  bottles: e => {
    const rows = e.collection as Dict[], n = rows.length, g = new Group();
    const profile = [[0, 0], [0.036, 0], [0.036, 0.13], [0.03, 0.165], [0.013, 0.195], [0.013, 0.25], [0, 0.25]].map(p => new Vector2(p[0], p[1]));
    const at = (i: number, o: Object3D, y: number): void => { const a = (i / n) * Math.PI * 2; o.position.set(Math.cos(a) * 0.17, y, Math.sin(a) * 0.17); };
    g.add(instanced(new LatheGeometry(profile, 14), solid('#ffffff', { flatShading: false, roughness: 0.2, metalness: 0.3 }), n, (i, o) => { at(i, o, -0.12); return lift(rows[i].color, 0.3); }));
    g.add(instanced(new CylinderGeometry(0.0155, 0.0155, 0.06, 12), solid('#ffffff', { flatShading: false, metalness: 0.6, roughness: 0.3 }), n, (i, o) => { at(i, o, 0.105); return lift(rows[i].color2, 0.45); }));
    return g;
  },
  plates: (e, hue) => {
    const rows = e.collection as Dict[], n = rows.length, g = new Group();
    const dishes = rows.reduce((sum, r) => sum + r.count, 0);
    const where: [number, number, number][] = [];
    rows.forEach((r, i) => { const a = (i / n) * Math.PI * 2; for (let k = 0; k < r.count; k++) { const b = (k / r.count) * Math.PI * 2; where.push([Math.cos(a) * 0.17 + Math.cos(b) * 0.042, 0.022, Math.sin(a) * 0.17 + Math.sin(b) * 0.042]); } });
    g.add(instanced(new CylinderGeometry(0.085, 0.07, 0.014, 28), solid('#efe6d8', { flatShading: false, roughness: 0.35 }), n, (i, o) => { const a = (i / n) * Math.PI * 2; o.position.set(Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17); return null; }));
    g.add(instanced(new SphereGeometry(0.017, 10, 8), solid(hue, { flatShading: false, emissive: hue, emissiveIntensity: 0.35 }), dishes, (i, o) => { o.position.set(where[i][0], where[i][1], where[i][2]); return null; }));
    g.rotation.x = 0.45;
    return g;
  },
  frames: e => {
    const rows = e.collection as Dict[], n = rows.length, g = new Group();
    g.add(instanced(new BoxGeometry(0.1, 0.145, 0.006), white(), n, (i, o) => { const a = (i / n) * Math.PI * 2; o.position.set(Math.sin(a) * 0.21, 0, Math.cos(a) * 0.21); o.rotation.y = a; return lift(rows[i].color, 0.36); }));
    const reel = new Mesh(new TorusGeometry(0.21, 0.004, 6, 48), solid('#efe6d8'));
    reel.rotation.x = Math.PI / 2; reel.position.y = 0.082;
    const reel2 = reel.clone(); reel2.position.y = -0.082;
    g.add(reel, reel2);
    return g;
  },
  sheets: e => {
    const n = (e.collection as Dict[]).length, g = new Group();
    const geo = new BoxGeometry(0.17, 0.003, 0.24);
    geo.translate(0, 0, 0.1);
    g.add(instanced(geo, solid('#f2eadc', { roughness: 0.8 }), n, (i, o) => { o.rotation.y = (i - (n - 1) / 2) * 0.24; o.position.y = i * 0.007 - 0.03; o.position.z = -0.1; return null; }));
    g.rotation.x = 0.7;
    return g;
  },
  cluster: (e, hue) => {
    const feeds = e.feeds as Dict[], n = feeds.length, g = new Group();
    const max = Math.log(Math.max(...feeds.map(f => f.count)) + 1);
    g.add(new Mesh(new IcosahedronGeometry(0.09, 0), solid(hue, { emissive: hue, emissiveIntensity: 0.25 })));
    g.add(instanced(new SphereGeometry(1, 14, 10), solid(hue, { flatShading: false, roughness: 0.35 }), n, (i, o) => {
      const a = (i / n) * Math.PI * 2, r = 0.028 + 0.042 * (Math.log(feeds[i].count + 1) / max);
      o.position.set(Math.cos(a) * 0.2, Math.sin(a * 2) * 0.035, Math.sin(a) * 0.2); o.scale.setScalar(r);
      return new Color(hue).offsetHSL((i / n) * 0.16 - 0.08, 0, (i % 2) * 0.08);
    }));
    return g;
  },
  gem: (e, hue) => {
    // one moon per item of a short list; a long one (posts, pins) is shown on a log scale
    const count = (e.fact && e.fact.count) || 0, n = count > 12 ? Math.min(30, Math.round(Math.log2(count) * 2.5)) : count, g = new Group();
    g.add(new Mesh(new OctahedronGeometry(0.15, 0), solid(hue, { roughness: 0.2, metalness: 0.35, emissive: hue, emissiveIntensity: 0.18 })));
    if (n) g.add(instanced(new SphereGeometry(0.024, 10, 8), solid('#f5f0ea', { flatShading: false }), n, (i, o) => { const a = (i / n) * Math.PI * 2; o.position.set(Math.cos(a) * 0.23, 0, Math.sin(a) * 0.23); return null; }));
    g.rotation.z = 0.35;
    return g;
  },
  ringed: (_e, hue) => {
    const g = new Group();
    g.add(new Mesh(new SphereGeometry(0.13, 24, 16), solid(hue, { flatShading: false, roughness: 0.6, emissive: hue, emissiveIntensity: 0.12 })));
    const ring = new Mesh(new RingGeometry(0.18, 0.26, 56), new MeshBasicMaterial({ color: hue, transparent: true, opacity: 0.55, side: DoubleSide, depthWrite: false }));
    ring.rotation.x = Math.PI / 2 - 0.35;
    g.add(ring);
    g.rotation.z = 0.3;
    return g;
  },
  beacon: (_e, hue, body) => {
    const g = new Group();
    g.add(new Mesh(new OctahedronGeometry(0.1, 0), solid('#f5f0ea', { emissive: hue, emissiveIntensity: 0.6 })));
    body.pulse = [0, 1, 2].map(i => {
      const m = new Mesh(new TorusGeometry(0.14 + i * 0.05, 0.004, 6, 48), new MeshBasicMaterial({ color: hue, transparent: true, opacity: 0.7 - i * 0.2 }));
      m.rotation.x = Math.PI / 2;
      g.add(m);
      return m;
    });
    return g;
  },
  globe: (e, hue) => {
    const g = new Group();
    g.add(new LineSegments(new EdgesGeometry(new IcosahedronGeometry(0.17, 1)), new LineBasicMaterial({ color: hue, transparent: true, opacity: 0.8 })));
    g.add(new Mesh(new IcosahedronGeometry(0.165, 1), solid('#140c20', { roughness: 0.9 })));
    const n = parseInt((e.fact && e.fact.text) || '0', 10) || 0;
    if (n) {
      const pos = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.25 + ((i * 37) % 11) * 0.006; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = (((i * 53) % 9) - 4) * 0.004; pos[i * 3 + 2] = Math.sin(a) * r; }
      const geo = new BufferGeometry();
      geo.setAttribute('position', new BufferAttribute(pos, 3));
      const halo = new Points(geo, new PointsMaterial({ color: hue, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0.9, depthWrite: false }));
      halo.rotation.x = 0.4;
      g.add(halo);
    }
    return g;
  },
  sealed: (_e, hue) => {
    const g = new Group();
    g.add(new Mesh(new IcosahedronGeometry(0.075, 0), solid('#241a36', { roughness: 0.95, metalness: 0 })));
    g.add(new LineSegments(new EdgesGeometry(new IcosahedronGeometry(0.14, 0)), new LineBasicMaterial({ color: hue, transparent: true, opacity: 0.6 })));
    return g;
  },
};

function mount(o: Opts): Dict {
  const D = o.data;
  const entry: Record<string, Dict> = {};
  (D.entries as Dict[]).forEach(e => { entry[e.id] = e; });
  const hueOf = (gid: string): Color => new Color((D.groups as Dict[]).find(g => g.id === gid).hue);
  const small = Math.min(innerWidth, innerHeight) < 700;
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75);
  const renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(ratio);
  const scene = new Scene();
  const camera = new PerspectiveCamera(FOV, 1, 0.1, 200);
  const system = new Group();
  scene.add(system, new AmbientLight(0xffffff, 0.62));
  const sunLight = new PointLight(0xffe0b0, 2.4, 0, 0);
  const fill = new DirectionalLight(0xd9ccff, 1.25);
  fill.position.set(2, 5, 6);
  scene.add(sunLight, fill);

  // the sun: the portrait, always facing the viewer, in a slow corona
  const sun = new Group();
  const portrait = new Mesh(new CircleGeometry(0.4, 56), new MeshBasicMaterial({ color: 0x2a2038, transparent: true }));
  new TextureLoader().load(D.hero.portrait.src, tex => { tex.colorSpace = SRGBColorSpace; const m = portrait.material as MeshBasicMaterial; m.map = tex; m.color.set(0xffffff); m.needsUpdate = true; });
  const rim = new Mesh(new RingGeometry(0.42, 0.432, 72), new MeshBasicMaterial({ color: 0xf5f0ea, transparent: true, opacity: 0.75 }));
  const corona = new Mesh(new PlaneGeometry(3.4, 3.4), new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision mediump float; varying vec2 vUv; uniform float uTime; void main(){ vec2 p = vUv - 0.5; float d = length(p) * 2.0; float a = atan(p.y, p.x); float rays = 0.5 + 0.5 * sin(a * 9.0 + uTime * 0.35) * sin(a * 4.0 - uTime * 0.22); float g = exp(-d * 5.0) * 1.3 + exp(-d * 2.4) * 0.22 * rays; vec3 c = mix(vec3(0.95, 0.72, 0.4), vec3(0.72, 0.63, 1.0), smoothstep(0.1, 0.8, d)); gl_FragColor = vec4(c, g * (1.0 - smoothstep(0.75, 1.0, d))); }',
  }));
  corona.position.z = -0.02;
  sun.add(corona, portrait, rim);
  scene.add(sun);

  // far stars, twinkling
  const starN = small ? 520 : 900;
  const sp = new Float32Array(starN * 3), ss = new Float32Array(starN), sph = new Float32Array(starN);
  let seed = 20;
  const rnd = (): number => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < starN; i++) {
    const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, r = 26 + rnd() * 30, q = Math.sqrt(1 - u * u);
    sp[i * 3] = q * Math.cos(a) * r; sp[i * 3 + 1] = u * r; sp[i * 3 + 2] = q * Math.sin(a) * r - 20;
    ss[i] = 0.7 + rnd() * rnd() * 2.4; sph[i] = rnd() * 6.283;
  }
  const starGeo = new BufferGeometry();
  starGeo.setAttribute('position', new BufferAttribute(sp, 3));
  starGeo.setAttribute('aSize', new BufferAttribute(ss, 1));
  starGeo.setAttribute('aPhase', new BufferAttribute(sph, 1));
  const starMat = new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending, uniforms: { uTime: { value: 0 }, uPx: { value: ratio } },
    vertexShader: 'attribute float aSize; attribute float aPhase; uniform float uTime; uniform float uPx; varying float vA; void main(){ float tw = 0.72 + 0.28 * sin(uTime * (0.6 + aPhase * 0.2) + aPhase); vA = tw; gl_PointSize = aSize * uPx * tw; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'precision mediump float; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(0.93, 0.9, 1.0, smoothstep(0.5, 0.05, d) * vA * 0.9); }',
  });
  const stars = new Points(starGeo, starMat);
  scene.add(stars);

  // the three orbits, each with its dust belt and its bodies
  const rings: { group: Group; line: LineLoop; hue: Color }[] = [];
  const dust: Points[] = [];
  (D.groups as Dict[]).forEach((g, k) => {
    const group = new Group();
    const tilt = new Group();
    tilt.rotation.set(INCLINE[k % INCLINE.length][0], 0, INCLINE[k % INCLINE.length][1]);
    tilt.add(group);
    system.add(tilt);
    const hue = new Color(g.hue), R = o.rings[k];
    const pts: Vector3[] = [];
    for (let i = 0; i < 160; i++) { const a = (i / 160) * Math.PI * 2; pts.push(new Vector3(Math.cos(a) * R, 0, Math.sin(a) * R)); }
    const line = new LineLoop(new BufferGeometry().setFromPoints(pts), new LineBasicMaterial({ color: hue, transparent: true, opacity: 0.4 }));
    group.add(line);
    const n = small ? 110 : 190, dp = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd() * Math.PI * 2, r = R + (rnd() - 0.5) * 0.16; dp[i * 3] = Math.cos(a) * r; dp[i * 3 + 1] = (rnd() - 0.5) * 0.05; dp[i * 3 + 2] = Math.sin(a) * r; }
    const dg = new BufferGeometry();
    dg.setAttribute('position', new BufferAttribute(dp, 3));
    const belt = new Points(dg, new PointsMaterial({ color: hue, size: 1.4 * ratio, sizeAttenuation: false, transparent: true, opacity: 0.5, depthWrite: false }));
    group.add(belt);
    dust.push(belt);
    rings.push({ group, line, hue });
  });
  const tagOf = (id: string): HTMLElement | null => o.tags.querySelector('[data-entry="' + id + '"]');
  const bodies: Body[] = o.bodies.map(b => {
    const e = entry[b.id];
    const node = new Group();
    const body: Body = { id: b.id, ring: b.ring, angle: b.angle, node, spin: node, scale: 1, tag: tagOf(b.id) };
    const built = (BUILD[e.body] || BUILD.sealed)(e, hueOf(e.group), body);
    built.scale.setScalar(SIZE);
    body.spin = built;
    node.add(built);
    node.position.set(Math.cos(b.angle) * o.rings[b.ring], 0, Math.sin(b.angle) * o.rings[b.ring]);
    rings[b.ring].group.add(node);
    return body;
  });
  const sunTag = tagOf('personal-hub');
  const marker = new Mesh(new RingGeometry(0.44, 0.45, 64), new MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false }));
  marker.visible = false;
  scene.add(marker);

  // ── state ──
  let selected = 'personal-hub', focus = 0, follow = false;
  let yaw = 0, yawV = 0, dist = 12, wantDist = 12, time = 0, scrollP = 0, elev = 0.43;
  let f = o.frame();
  let ELEVATION = Math.asin(f.squash);   // the still page draws its ellipses with the same squash
  elev = ELEVATION;
  const look = new Vector3(), wantLook = new Vector3(), v = new Vector3();
  const bodyOf = (id: string): Body | undefined => bodies.find(b => b.id === id);
  const worldOf = (b: Body, out: Vector3): Vector3 => b.node.getWorldPosition(out);
  const outer = Math.max(...o.rings);
  const fit = (radius: number): number => ((f.h / 2) * radius) / (f.r * Math.tan((FOV * Math.PI) / 360));

  function resize(): void {
    f = o.frame();
    ELEVATION = Math.asin(f.squash);
    renderer.setSize(f.w, f.h, false);
    camera.aspect = f.w / f.h;
    camera.setViewOffset(f.w, f.h, f.w / 2 - f.cx, f.h / 2 - f.cy, f.w, f.h);
    camera.updateProjectionMatrix();
    retarget();
  }
  function retarget(): void {
    const sel = bodyOf(selected);
    wantDist = sel ? fit(Math.max(o.rings[focus] * 1.12, 1.3)) * 0.9 : fit(outer * 1.04);
  }
  function place(el: HTMLElement | null, p: Vector3, gid: number, id: string, dx: number): void {
    if (!el) return;
    const on = id === selected, act = gid === focus;
    el.classList.toggle('is-selected', on);
    el.classList.toggle('is-active', act && !on);
    if (!on && !act) return;
    v.copy(p).project(camera);
    el.style.transform = 'translate(' + ((v.x * 0.5 + 0.5) * f.w + dx).toFixed(1) + 'px,' + ((-v.y * 0.5 + 0.5) * f.h).toFixed(1) + 'px) translate(0,-50%)';
  }
  const p3 = new Vector3();
  function update(dt: number): void {
    time += dt;
    const still = o.reduced;
    if (!still) rings.forEach((r, k) => { r.group.rotation.y += SPEED[k % SPEED.length] * dt; });
    const sel = bodyOf(selected);
    if (sel && follow && !dragging) {
      const want = sel.angle - rings[sel.ring].group.rotation.y - Math.PI / 2 + 0.5;
      let d = (want - yaw) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
      yaw += still ? d : d * Math.min(1, dt * 2.6);
    } else if (!dragging) { yaw += yawV * dt; yawV *= Math.pow(0.04, dt); }
    system.rotation.y = yaw;
    system.updateMatrixWorld(true);
    if (sel) worldOf(sel, p3).multiplyScalar(0.42); else p3.set(0, 0, 0);
    wantLook.copy(p3);
    const k = still ? 1 : Math.min(1, dt * 2.4);
    look.lerp(wantLook, k);
    dist += (wantDist - dist) * k;
    const wantElev = Math.min(1.45, ELEVATION + scrollP * 0.6);
    elev += (wantElev - elev) * (still ? 1 : Math.min(1, dt * 4));
    camera.position.set(look.x, look.y + Math.sin(elev) * dist, look.z + Math.cos(elev) * dist);
    camera.lookAt(look);
    camera.updateMatrixWorld();
    sun.quaternion.copy(camera.quaternion);
    (corona.material as ShaderMaterial).uniforms.uTime.value = still ? 0 : time;
    starMat.uniforms.uTime.value = still ? 0 : time;
    if (!still) stars.rotation.y = time * 0.004;
    rings.forEach((r, i) => { const m = r.line.material as LineBasicMaterial; m.opacity += ((i === focus ? 0.95 : 0.32) - m.opacity) * k; });
    bodies.forEach(b => {
      const on = b.id === selected;
      b.scale += ((on ? 2.1 : 1) - b.scale) * k;
      b.node.scale.setScalar(b.scale);
      if (!still) b.spin.rotation.y += dt * (on ? 0.55 : 0.2);
      if (b.pulse && !still) b.pulse.forEach((m, i) => { const t = (time * 0.45 + i / 3) % 1; m.scale.setScalar(0.6 + t * 1.3); (m.material as MeshBasicMaterial).opacity = 0.75 * (1 - t); });
      worldOf(b, v);
      const wp = p3.copy(v);
      place(b.tag, wp, b.ring, b.id, 8 + b.scale * 13);
      if (on) { marker.position.copy(wp); marker.quaternion.copy(camera.quaternion); marker.scale.setScalar(1 + (still ? 0 : Math.sin(time * 2.2) * 0.035)); (marker.material as MeshBasicMaterial).color.copy(rings[b.ring].hue); }
    });
    marker.visible = !!sel;
    place(sunTag, p3.set(0, 0, 0), 0, 'personal-hub', 40);
  }

  // ── pointer: drag turns the system, a tap picks the nearest body; vertical pans stay with the page ──
  let dragging = false, downX = 0, downY = 0, lastX = 0, downT = 0, moved = 0;
  const c = o.canvas;
  c.addEventListener('pointerdown', ev => { dragging = true; downX = lastX = ev.clientX; downY = ev.clientY; downT = performance.now(); moved = 0; yawV = 0; c.classList.add('is-dragging'); try { c.setPointerCapture(ev.pointerId); } catch (_) { /* older WebView */ } });
  c.addEventListener('pointermove', ev => {
    if (!dragging) return;
    const dx = ev.clientX - lastX;
    lastX = ev.clientX;
    moved += Math.abs(dx);
    if (moved > 6) { follow = false; yaw -= dx * 0.0085; yawV = -dx * 0.0085 * 40; }
  });
  const up = (ev: PointerEvent, cancelled: boolean): void => {
    if (!dragging) return;
    dragging = false;
    c.classList.remove('is-dragging');
    if (cancelled || moved > 6 || Math.hypot(ev.clientX - downX, ev.clientY - downY) > 10 || performance.now() - downT > 600) return;
    const box = c.getBoundingClientRect();
    const x = ev.clientX - box.left, y = ev.clientY - box.top;
    let best = '', bestD = 46;
    const test = (id: string, p: Vector3, reach: number): void => { v.copy(p).project(camera); const d = Math.hypot((v.x * 0.5 + 0.5) * f.w - x, (-v.y * 0.5 + 0.5) * f.h - y) - reach; if (d < bestD) { bestD = d; best = id; } };
    bodies.forEach(b => test(b.id, worldOf(b, p3), 0));
    test('personal-hub', p3.set(0, 0, 0), 26);
    if (best) { select(best); o.onSelect(best); }
  };
  c.addEventListener('pointerup', ev => up(ev, false));
  c.addEventListener('pointercancel', ev => up(ev, true));

  function select(id: string): void {
    selected = id;
    follow = !!bodyOf(id);
    const b = bodyOf(id);
    if (b) focus = b.ring;
    retarget();
  }

  // ── the loop: only while wanted, visible and on screen ──
  let active = true, onScreen = true, raf = 0, last = 0, frames = 0, slowMs = 0, stage = 0, lost = false, drawn = 0, tris = 0;
  const loop = (t: number): void => {
    raf = requestAnimationFrame(loop);
    const ms = last ? t - last : 16;
    last = t;
    update(Math.min(0.05, ms / 1000));
    renderer.render(scene, camera);
    frames++; drawn++; tris = renderer.info.render.triangles;
    if (frames > 30) slowMs += ms;
    if (frames === 120) {
      const avg = slowMs / 90;
      frames = 0; slowMs = 0;
      if (avg > 42 && stage === 0) { stage = 1; ratio = 1; renderer.setPixelRatio(1); starMat.uniforms.uPx.value = 1; dust.forEach(d => { d.visible = false; }); resize(); }
      else if (avg > 55 && stage === 1 && o.auto) { stage = 2; o.onSlow(); }
    }
  };
  const run = (): void => {
    const want = active && onScreen && !document.hidden && !lost;
    if (want && !raf) { last = 0; raf = requestAnimationFrame(loop); }
    if (!want && raf) { cancelAnimationFrame(raf); raf = 0; }
  };
  document.addEventListener('visibilitychange', run);
  if ('IntersectionObserver' in window) new IntersectionObserver(list => { onScreen = list[list.length - 1].isIntersecting; run(); }, { threshold: 0.02 }).observe(c);
  addEventListener('scroll', () => { scrollP = Math.max(0, Math.min(1, scrollY / Math.max(1, f.h))); }, { passive: true });
  c.addEventListener('webglcontextlost', ev => { ev.preventDefault(); lost = true; run(); o.onLost(); });
  c.addEventListener('webglcontextrestored', () => { lost = false; run(); });

  resize();
  dist = wantDist * 1.5;
  update(0.016);
  renderer.render(scene, camera);
  run();
  requestAnimationFrame(() => o.onReady());
  return {
    select,
    focus: (gid: string): void => { const i = (D.groups as Dict[]).findIndex(g => g.id === gid); if (i >= 0) { focus = i; retarget(); } },
    resize,
    setActive: (on: boolean): void => { active = on; run(); },
    // what the guard reads: frames drawn so far, triangles in the last one, the pixel ratio in use and whether the loop is running
    stats: (): Dict => ({ frames: drawn, triangles: tris, ratio, running: !!raf, stage }),
  };
}

(globalThis as any).PORTFOLIO_3D = { mount };
