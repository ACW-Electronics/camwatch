// The 3D house. Metres, y up. The front of the house faces +z.
import * as T from './vendor/three.min.js';

const $ = s => document.querySelector(s);
const stage = $('#stage'), canvas = $('#scene'), inset = $('#inset'), boxes = $('#boxes'), toast = $('#toast');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch (e) {
  inset.hidden = true; $('.tries').hidden = true; $('.nogl').hidden = false;
  throw e;
}
renderer.shadowMap.enabled = true;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
renderer.autoClear = false;
renderer.setClearColor(0x000000, 0);

const scene = new T.Scene();
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o });
function add(geo, material, x, y, z, parent = scene) {
  const m = new T.Mesh(geo, material);
  m.position.set(x, y, z); m.castShadow = m.receiveShadow = true;
  parent.add(m); return m;
}
const box = (w, h, d, m, x, y, z, p) => add(new T.BoxGeometry(w, h, d), m, x, y, z, p);

// ---------- light
scene.add(new T.HemisphereLight(0x9cc4e8, 0x1c3328, 1.5));
const moon = new T.DirectionalLight(0xbfdcff, 2.4);
moon.position.set(-12, 18, 12); moon.castShadow = true;
moon.shadow.mapSize.set(2048, 2048); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.03;
Object.assign(moon.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, far: 50 });
scene.add(moon);
const lamp = (x, y, z, power) => { const l = new T.PointLight(0xffb55e, power, 9, 1.6); l.position.set(x, y, z); scene.add(l); };
lamp(1, 2.5, 3.9, 16); lamp(-4.8, 2.4, -1, 9);

// ---------- ground
box(21, 0.8, 19.4, mat(0x35594a), 0, -0.4, 1.5);
box(21, 0.5, 19.4, mat(0x3b3029), 0, -1.05, 1.5);
const paving = mat(0x8c99a1);
box(21, 0.06, 1.6, paving, 0, 0.02, 9.6);
box(1.3, 0.06, 5.8, paving, 1, 0.02, 5.9);
box(3.2, 0.05, 7.8, mat(0x6d7981), 6.4, 0.02, 4.9);

// ---------- house
const wall = mat(0xdfe3dc), trim = mat(0xf6f7f3), roofM = mat(0x3d5265), glow = new T.MeshBasicMaterial({ color: 0xffc675 });
const doorM = mat(0xb14a35);
box(8, 3, 6, wall, 0, 1.5, 0);
const gable = new T.Shape([new T.Vector2(-3, 0), new T.Vector2(3, 0), new T.Vector2(0, 2)]);
const attic = add(new T.ExtrudeGeometry(gable, { depth: 8, bevelEnabled: false }), wall, -4, 3, 0);
attic.rotation.y = Math.PI / 2;
for (const s of [1, -1]) {
  const slope = box(8.8, 0.16, 4.15, roofM, 0, 3.98, s * 1.66);
  slope.rotation.x = s * Math.atan2(2, 3);
}
box(0.8, 1.8, 0.8, mat(0x99594a), 2.2, 4.9, -1);
function win(x, y, z, side) {
  const p = new T.Group(); p.position.set(x, y, z); if (side) p.rotation.y = -Math.PI / 2; scene.add(p);
  box(1.4, 1.3, 0.08, trim, 0, 0, 0, p); box(1.16, 1.06, 0.1, glow, 0, 0, 0.02, p);
  box(0.06, 1.06, 0.13, trim, 0, 0, 0.02, p); box(1.16, 0.06, 0.13, trim, 0, 0, 0.02, p);
}
win(-2.2, 1.7, 3.02); win(3, 1.7, 3.02); win(-4.02, 1.7, 1.9, true);
box(1.3, 2.3, 0.08, trim, 1, 1.15, 3.02); box(1.05, 2.1, 0.12, doorM, 1, 1.05, 3.04);
box(2, 0.12, 1.1, roofM, 1, 2.55, 3.5);
box(0.08, 2.3, 1.3, trim, -4.02, 1.15, -1); box(0.12, 2.1, 1.05, doorM, -4.04, 1.05, -1);

// ---------- fence
const wood = mat(0xa9794f), H = 1.8, runs = [[-8, 1, -4, 1], [-8, 1, -8, -7.6], [-8, -7.6, 8, -7.6], [8, -7.6, 8, 1], [8, 1, 4, 1]];
const pickets = [];
for (const [x1, z1, x2, z2] of runs) {
  const len = Math.hypot(x2 - x1, z2 - z1), n = Math.round(len / 0.32), a = Math.atan2(z1 - z2, x2 - x1);
  for (let i = 0; i <= n; i++) pickets.push([x1 + (x2 - x1) * i / n, z1 + (z2 - z1) * i / n, a]);
  for (const y of [0.45, 1.4]) box(len, 0.1, 0.05, wood, (x1 + x2) / 2, y, (z1 + z2) / 2).rotation.y = a;
}
const slats = new T.InstancedMesh(new T.BoxGeometry(0.27, H, 0.06), wood, pickets.length), o = new T.Object3D();
pickets.forEach(([x, z, a], i) => { o.position.set(x, H / 2, z); o.rotation.y = a; o.updateMatrix(); slats.setMatrixAt(i, o.matrix); });
slats.castShadow = slats.receiveShadow = true; scene.add(slats);

// ---------- garden and car
const leaf = mat(0x2f6b52), leaf2 = mat(0x3f7f5c), bark = mat(0x5d4636);
for (const [x, z, s] of [[-9.2, 6.6, 1.1], [-6.6, -5.8, 1.35], [5.8, -5.4, 1.2], [9.3, 7.3, 0.85]]) {
  add(new T.CylinderGeometry(0.13 * s, 0.2 * s, 1.4 * s, 6), bark, x, 0.7 * s, z);
  add(new T.IcosahedronGeometry(1.15 * s, 0), leaf, x, 2.1 * s, z);
  add(new T.IcosahedronGeometry(0.8 * s, 0), leaf2, x + 0.3 * s, 2.95 * s, z + 0.15);
}
for (const [x, s] of [[-3.2, 0.5], [-2.2, 0.42], [-1.2, 0.5], [2.6, 0.4], [3.4, 0.5]]) add(new T.IcosahedronGeometry(s, 0), leaf2, x, s * 0.6, 3.6);
const paint = mat(0x4b86a8, { roughness: 0.4 }), rubber = mat(0x14191d);
box(1.8, 0.6, 4, paint, 6.4, 0.65, 4.6); box(1.55, 0.55, 2, mat(0x20323f, { roughness: 0.2 }), 6.4, 1.2, 4.4);
box(1.5, 0.08, 1.8, paint, 6.4, 1.5, 4.4);
for (const x of [5.55, 7.25]) for (const z of [3.3, 5.9]) add(new T.CylinderGeometry(0.36, 0.36, 0.2, 14), rubber, x, 0.36, z).rotation.z = Math.PI / 2;

// ---------- security cameras
const ONLY_MAIN = 1;                              // layer the camera's own picture does not show
function secCam(name, pos, target) {
  const cam = new T.PerspectiveCamera(62, 16 / 9, 0.3, 60);
  cam.position.set(...pos); cam.lookAt(...target); cam.updateMatrixWorld(); scene.add(cam);
  const body = new T.Group(); body.position.copy(cam.position); body.quaternion.copy(cam.quaternion); scene.add(body);
  const parts = [box(0.26, 0.26, 0.6, trim, 0, 0, 0.1, body), box(0.2, 0.2, 0.08, rubber, 0, 0, -0.22, body)];
  parts.forEach(m => { m.layers.set(ONLY_MAIN); m.castShadow = false; });
  const far = 5.4, h = Math.tan(31 * Math.PI / 180) * far, w = h * 16 / 9;
  const c = [[-w, h], [w, h], [w, -h], [-w, -h]].map(([x, y]) => new T.Vector3(x, y, -far).applyMatrix4(cam.matrixWorld));
  // Stop each edge at the lawn so the beam lies on the ground.
  c.forEach(p => { if (p.y < 0.05) p.lerpVectors(cam.position, p.clone(), (cam.position.y - 0.05) / (cam.position.y - p.y)); });
  const pts = c.flatMap((p, i) => [cam.position, p, c[(i + 1) % 4]]);
  const beam = new T.Mesh(new T.BufferGeometry().setFromPoints(pts), new T.MeshBasicMaterial({ color: 0x1fd1b2, transparent: true, opacity: 0.1, side: T.DoubleSide, depthWrite: false }));
  beam.layers.set(ONLY_MAIN); scene.add(beam);
  return { name, cam, beam };
}
const side = secCam('Side yard', [-4.25, 2.75, -3.7], [-6.4, 0.8, 1]);
const front = secCam('Front door', [3.6, 2.8, 3.2], [-0.5, 0.8, 6.8]);

// ---------- person: joints are nested groups, so posing is only rotation
const cloth = mat(0x27313a), skin = mat(0xc99673), man = new T.Group(); scene.add(man);
const hips = new T.Group(), chest = new T.Group(); man.add(hips); hips.add(chest);
const torso = add(new T.CapsuleGeometry(0.19, 0.36, 4, 10), cloth, 0, 0.3, 0, chest); torso.scale.set(1.1, 1, 0.8);
const head = add(new T.SphereGeometry(0.15, 12, 10), skin, 0, 0.83, 0.02, chest);
const hood = add(new T.SphereGeometry(0.165, 12, 10), cloth, 0, 0.86, -0.03, chest);
function limb(parent, x, y, len, r) {
  const up = new T.Group(), low = new T.Group(), end = new T.Object3D();
  up.position.set(x, y, 0); low.position.y = -len; end.position.y = -len;
  parent.add(up); up.add(low); low.add(end);
  for (const p of [up, low]) add(new T.CapsuleGeometry(r, len - r, 3, 8), cloth, 0, -len / 2, 0, p);
  return { up, low, end };
}
const armL = limb(chest, 0.27, 0.56, 0.29, 0.06), armR = limb(chest, -0.27, 0.56, 0.29, 0.06);
const legL = limb(hips, 0.11, 0, 0.44, 0.08), legR = limb(hips, -0.11, 0, 0.44, 0.08);
const LINES = [[armL.up, armR.up], [armL.up, armL.low], [armL.low, armL.end], [armR.up, armR.low], [armR.low, armR.end], [armL.up, legL.up], [armR.up, legR.up],
  [legL.up, legR.up], [legL.up, legL.low], [legL.low, legL.end], [legR.up, legR.low], [legR.low, legR.end]];

function pose(mode, p, k) {                        // p: step phase in radians, k: progress 0..1
  const s = Math.sin(p), set = (l, a, b) => { l.up.rotation.x = a; l.low.rotation.x = b; };
  hips.position.y = 0.92; chest.rotation.x = 0.05;
  if (mode === 'walk') {
    hips.position.y = 0.9 + Math.abs(s) * 0.03;
    set(legL, -s * 0.55, Math.max(0, Math.cos(p)) * 0.8); set(legR, s * 0.55, Math.max(0, -Math.cos(p)) * 0.8);
    set(armL, s * 0.5, -0.4); set(armR, -s * 0.5, -0.4);
  } else if (mode === 'climb') {
    set(armL, -2.7 + s * 0.25, -0.2); set(armR, -2.7 - s * 0.25, -0.2);
    set(legL, -0.75 + s * 0.6, 1.1 - s * 0.6); set(legR, -0.75 - s * 0.6, 1.1 + s * 0.6);
  } else if (mode === 'over') {
    const c = Math.sin(k * Math.PI);
    hips.position.y = 0.92 - c * 0.35; chest.rotation.x = 0.05 + c * 0.8;
    set(armL, -1, -0.2); set(armR, -1, -0.2); set(legL, -c * 1.7, c * 2); set(legR, -c * 1.2, c * 2);
  } else {                                         // reach for the door
    set(legL, 0, 0.03); set(legR, 0, 0.03); set(armL, 0.05, -0.15); set(armR, -1.15 + s * 0.12, -0.35);
  }
}

// ---------- what happens: [seconds, mode, end x, y, z, facing]
const EAST = Math.PI / 2, NORTH = Math.PI;         // toward +x; toward the house from the street
const toDoor = [[1.6, 'walk', 1, 0, 9.4], [3.6, 'walk', 1, 0, 3.75], [5, 'reach', 1, 0, 3.75, NORTH]];
const STORIES = {
  climb: { cam: side, start: [-6.2, 0, 9.4], steps: [[4.6, 'walk', -6.2, 0, 1.35], [2, 'climb', -6.2, 1.15, 1.25, NORTH],
    [0.6, 'over', -6.2, 1.85, 1, NORTH], [0.6, 'over', -6.2, 0, 0.3, NORTH], [1.4, 'walk', -4.65, 0, -1], [4.5, 'reach', -4.65, 0, -1, EAST]],
    alerts: [[5.7, 'Climbing', 'Side yard, 2:14 AM', 1, 7.8], [10.4, 'At a door or window', 'Side yard, 2:14 AM', 1]] },
  door: { cam: front, start: [-1.6, 0, 9.4], steps: toDoor, alerts: [[6.3, 'At a door or window', 'Front door, 1:38 AM', 1]] },
  family: { cam: front, start: [-1.6, 0, 9.4], steps: toDoor, who: 'Sam', alerts: [[5.2, 'No alert', 'Sam is someone you added', 0]] },
  pass: { cam: front, start: [-9.8, 0, 9.6], steps: [[11, 'walk', 9.8, 0, 9.6]], alerts: [[5.2, 'No alert', 'The sidewalk is set to be ignored', 0]] },
};
const ORDER = Object.keys(STORIES);
let story = STORIES.climb, name = 'climb', t = 0, auto = true;

function choose(n) {
  name = n; story = STORIES[n]; t = still ? story.alerts[0][0] + 0.3 : 0;
  document.querySelectorAll('[data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === n));
  $('#camname').textContent = story.cam.name;
}
document.querySelectorAll('[data-s]').forEach(b => { b.onclick = () => { auto = false; choose(b.dataset.s); }; });

const smooth = k => k * k * (3 - 2 * k);
function act() {
  let left = t, from = story.start;
  for (const [i, [d, mode, x, y, z, face]] of story.steps.entries()) {
    if (left < d || i === story.steps.length - 1) {
      const k = Math.min(left / d, 1), e = mode === 'over' ? smooth(k) : k;
      man.position.set(...[x, y, z].map((v, j) => from[j] + (v - from[j]) * e));
      const want = face ?? Math.atan2(x - from[0], z - from[2]);
      man.rotation.y = want;
      pose(mode, left * (mode === 'walk' ? 7.5 : 5), mode === 'over' ? (y ? k / 2 : 0.5 + k / 2) : k);
      break;
    }
    left -= d; from = [x, y, z];
  }
}

// ---------- the software's outline over the camera's picture
const g = boxes.getContext('2d'), v = new T.Vector3();
let shown = null;
function outline(alarm) {
  const W = boxes.width, Hh = boxes.height, px = W / 300;
  g.clearRect(0, 0, W, Hh);
  const at = obj => { obj.getWorldPosition(v).project(story.cam.cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * Hh, v.z]; };
  const pts = [head, armL.end, armR.end, legL.end, legR.end, legL.low, legR.low, armL.low, armR.low].map(at);
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), pad = 9 * px;
  const x1 = Math.min(...xs) - pad, x2 = Math.max(...xs) + pad, y1 = Math.min(...ys) - pad * 1.3, y2 = Math.max(...ys) + pad * 0.5;
  if (pts.some(p => p[2] > 1) || x2 < 0 || x1 > W || y2 < 0 || y1 > Hh) return;
  const color = alarm ? '#ff5b47' : '#1fd1b2';
  g.lineWidth = 1.5 * px; g.strokeStyle = '#ffffffcc'; g.beginPath();
  for (const [a, b] of LINES) { const p = at(a), q = at(b); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); }
  g.stroke();
  g.lineWidth = 2 * px; g.strokeStyle = color; g.strokeRect(x1, y1, x2 - x1, y2 - y1);
  const text = alarm ? alarm[1] : story.who ?? 'Person';
  g.font = `700 ${12 * px}px "Schibsted Grotesk", sans-serif`;
  const w = g.measureText(text).width + 8 * px, lx = Math.min(Math.max(x1, 0), W - w), ly = Math.max(y1, 16 * px);
  g.fillStyle = color; g.fillRect(lx, ly - 16 * px, w, 16 * px);
  g.fillStyle = '#10202b'; g.fillText(text, lx + 4 * px, ly - 4 * px);
}
function tell(a) {
  if (a === shown) return;
  shown = a; toast.classList.toggle('show', !!a);
  if (!a) return;
  toast.style.setProperty('--c', a[3] ? 'var(--red)' : '#12a88e');
  toast.replaceChildren(Object.assign(document.createElement('b'), { textContent: a[1] }), Object.assign(document.createElement('small'), { textContent: a[2] }));
}

// ---------- view: drag to turn
const eye = new T.PerspectiveCamera(30, 1, 1, 120); eye.layers.enable(ONLY_MAIN);
let turn = -0.62, drag = null, W = 0, Hs = 0;
canvas.onpointerdown = e => { drag = [e.clientX, turn]; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => { if (drag) turn = drag[1] - (e.clientX - drag[0]) * 0.006; };
canvas.onpointerup = canvas.onpointercancel = () => { drag = null; };
function resize() {
  W = stage.clientWidth; Hs = stage.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W, Hs, false);
  eye.aspect = W / Hs; eye.updateProjectionMatrix();
  boxes.width = inset.clientWidth * 2; boxes.height = inset.clientHeight * 2;
}
new ResizeObserver(resize).observe(stage); resize();

let visible = true, last = performance.now();
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  if (!visible || !W) return;
  if (!still) t += dt;
  if (t > story.steps.reduce((s, x) => s + x[0], 0)) choose(auto ? ORDER[(ORDER.indexOf(name) + 1) % ORDER.length] : name);
  act();
  const a = story.alerts.findLast(x => t >= x[0]), alarm = a?.[3] && t < (a[4] ?? Infinity) ? a : null;
  for (const c of [side, front]) {
    const hot = alarm && c === story.cam;
    c.beam.material.color.set(hot ? 0xff5b47 : 0x1fd1b2);
    c.beam.material.opacity = c === story.cam ? (hot ? 0.24 : 0.17) : 0.05;
  }
  const sway = turn + (still || drag ? 0 : Math.sin(now / 5000) * 0.05), dist = 43 * Math.max(1, 1.25 / eye.aspect);
  eye.position.set(Math.sin(sway) * dist * 0.85, dist * 0.56, Math.cos(sway) * dist * 0.85); eye.lookAt(0, -0.6, 1.5);
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, Hs); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, eye);
  const x = inset.offsetLeft + 2, y = Hs - inset.offsetTop - inset.offsetHeight + 2, w = inset.clientWidth, h = inset.clientHeight;
  renderer.setScissorTest(true); renderer.setScissor(x, y, w, h); renderer.setViewport(x, y, w, h);
  renderer.setClearColor(0x1b3347, 1); renderer.clear(); renderer.render(scene, story.cam.cam);
  outline(alarm); tell(a);
}
choose('climb');
requestAnimationFrame(frame);
