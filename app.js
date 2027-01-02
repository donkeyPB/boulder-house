import * as THREE from 'three';
import { makeSpeed } from './speed.js?v=12';
import { makeSound } from './sound.js?v=12';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildHouse, join, box, paint, mx, mz, LEVEL, LEVEL_NAMES, ROOMS, WALL_H, solids, boxes, drawersSpec, ground, surfaces, roomAt, zoneAt, levelOf } from './house.js?v=12';
import { ZONES, DOORS, LAMP as OUTLAMP, outFloor } from './outside.js?v=12';
import { makeLooks } from './looks.js?v=12';
import { makeHands, setHands, handStyle, HAND_TONES } from './hands.js?v=12';
import { loadReal } from './real.js?v=12';
import { evidence, notebookPages } from './evidence.js?v=12';
import { makeInteract } from './interact.js?v=12';
import { makeArrival } from './arrival.js?v=12';
import { addInteract2 } from './interact2.js?v=12';
import * as pBase from './props-basement.js?v=12';
import * as pMain from './props-main.js?v=12';
import * as pUp from './props-upstairs.js?v=12';

const $ = id => document.getElementById(id);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('bhd-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('bhd-' + k, JSON.stringify(v)); } catch { /* private mode */ } } };
const opt = Object.assign({ hints: 'full', look: 'real', lights: 'on', turn: 'snap', music: 'on', sound: 'on', comfort: 'high', speed: 'off', height: 'real', floor: 0 }, store.get('opt2', {}));
let real = null; // the baked house, once it has loaded
const found = new Set(store.get('found', []));
const touch = matchMedia('(pointer:coarse)').matches;

/* ---------- renderer and scene ---------- */
const renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
// sharper picture by default; if this headset couldn't hold its frame rate last time, ease off
const PACE = [[1.28, .3], [1.18, .35], [1.05, .7], [.9, 1]]; let pace = store.get('pace12', 1); renderer.xr.setFoveation(PACE[pace][1]); renderer.xr.setFramebufferScaleFactor(PACE[pace][0]); // steps down when the headset can't keep up, and tries one step sharper after a visit that stayed smooth
$('c').addEventListener('webglcontextrestored', () => location.reload()); // baked reflections can't be rebuilt in place
const scene = new THREE.Scene();
const NIGHT = new THREE.Color(0x0b1714);
scene.background = NIGHT; const NIGHTSKY = new THREE.Color(0x060b14);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, .05, 130);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const hemi = new THREE.HemisphereLight(0xfff4e0, 0xa59c8c, 1), sun = new THREE.DirectionalLight(0xffe9c8, 1);
sun.position.set(6, 12, 4);
const torch = new THREE.SpotLight(0xfff3d6, 0, 14, .42, .55, 1.1);
torch.target.position.set(0, 0, -1); torch.add(torch.target);
scene.add(hemi, sun); camera.add(torch); torch.position.set(.12, -.12, 0);
const world = new THREE.Group(); scene.add(world); scene.matrixAutoUpdate = false; // the scene itself never moves; otherwise three.js re-places every object in the house on every frame
const looks = makeLooks(THREE);
const glassMat = new THREE.MeshBasicMaterial({ vertexColors: true });

/* ---------- house ---------- */
const house = buildHouse();
const extra = [[], [], [], []];
for (const m of [pBase, pMain, pUp]) m.dress?.((l, g) => extra[l].push(g));
const floors = house.parts.map((p, l) => {
  const g = new THREE.Group(); world.add(g); g.matrixAutoUpdate = false;
  const mesh = new THREE.Mesh(mergeVertices(join([...p, ...extra[l]])), looks.basic); mesh.userData.look = true;
  const ceil = new THREE.Mesh(mergeVertices(join(house.ceil[l])), looks.basic); ceil.userData.look = true;
  g.add(mesh, ceil); if (house.glass[l].length) g.add(new THREE.Mesh(join(house.glass[l]), glassMat));
  g.userData = { mesh, ceil }; return g;
});
const active = []; // everything a hand or a tap can act on
const objMesh = g => { const m = new THREE.Mesh(g, looks.basic); m.userData.look = true; return m; };

/* doors */
const doors = house.doors.map(d => {
  const piv = new THREE.Group(); piv.position.set(...d.hinge); piv.rotation.y = d.ang;
  const leaf = new THREE.Group(); piv.add(leaf);
  leaf.add(objMesh(join([
    box(d.W, 2.04, .045, d.W / 2, 1.03, 0, d.col), ...[.55, 1.45].flatMap(y => [-1, 1].map(s => box(d.W * .62, .62, .012, d.W / 2, y, s * .026, new THREE.Color(d.col).multiplyScalar(.86).getHex()))),
    ...[-1, 1].map(s => paint(new THREE.SphereGeometry(.035, 10, 8).translate(d.W - .08, 1, s * .065), 0xb08d44))])));
  floors[d.level].add(piv);
  const o = { kind: 'door', node: leaf, d, open: !d.shut, t: d.shut ? 0 : 1, label: d.ext || d.fixed ? 'Outside door' : 'Door' };
  o.goal = o.t; o.sign = 1; o.piv = piv; o.slack = .1; Object.defineProperty(o, 'open', { get: () => o.goal > .5, set: v => { o.goal = v ? 1 : 0; } });
  o.swing = d.level === 1 && Math.abs(d.hinge[0] - mx(255)) < .1 ? 1.1 : 1.75; leaf.rotation.y = o.t * o.swing; tag(leaf, o); return o;
});
/* drawers */
const drawers = drawersSpec.map(s => {
  const dy = Math.abs(s.dir[1]) > 0, node = new THREE.Group(), w = dy ? s.w : s.d, d = dy ? s.d : s.w;
  const fx = s.dir[0] * s.d / 2, fz = s.dir[1] * s.d / 2, col = new THREE.Color(s.col).multiplyScalar(1.12).getHex();
  node.add(objMesh(join([
    box(w, .015, d, 0, .01, 0, 0xc9b58c), box(dy ? s.w : .02, s.h, dy ? .02 : s.w, fx, s.h / 2, fz, col), box(dy ? s.w : .015, s.h * .7, dy ? .015 : s.w, -fx, s.h * .35, -fz, 0xc9b58c),
    ...[-1, 1].map(k => box(dy ? .015 : s.d, s.h * .7, dy ? s.d : .015, dy ? k * s.w / 2 : 0, s.h * .35, dy ? 0 : k * s.w / 2, 0xc9b58c)),
    box(dy ? .16 : .03, .025, dy ? .03 : .16, fx + s.dir[0] * .02, s.h * .55, fz + s.dir[1] * .02, 0xb08d44)])));
  node.position.set(s.x, s.y, s.z); floors[s.level].add(node);
  const o = { kind: 'drawer', node, s, goal: 0, t: 0, label: 'Drawer', slack: .1 }; Object.defineProperty(o, 'open', { get: () => o.goal > .5, set: v => { o.goal = v ? 1 : 0; } }); tag(node, o); return o;
});
function tag(node, o) { node.traverse(m => { if (m.isMesh) { m.userData.act = o; active.push(m); } }); }

/* props and evidence */
const items = [];
function addItem(p, isEv) {
  const node = new THREE.Group(); node.add(objMesh(p.build()));
  const home = new THREE.Vector3(mx(p.x), LEVEL[p.level] + (p.h || 0), mz(p.y));
  node.position.copy(home); node.rotation.y = p.rotY || 0; floors[p.level].add(node);
  if (p.onDoor) { const [dx, dy, dl] = p.onDoor, d = doors.filter(q => q.d.level === dl).sort((a, b) => Math.hypot(a.d.hinge[0] - mx(dx), a.d.hinge[2] - mz(dy)) - Math.hypot(b.d.hinge[0] - mx(dx), b.d.hinge[2] - mz(dy)))[0]; d.node.add(node); node.position.set(d.d.W * .62, p.h, -.027); node.rotation.y = Math.PI; }
  if (p.decal) node.add(decal(p.decal));
  const pad = new THREE.Mesh(new THREE.BoxGeometry(...p.size.map(v => Math.max(v, .11))), new THREE.MeshBasicMaterial({ visible: false }));
  pad.position.y = p.size[1] / 2; node.add(pad);
  const o = { kind: 'item', node, p, slack: p.id.startsWith('store-') ? .62 : 0, ev: isEv, home, homeQ: node.quaternion.clone(), level: p.level, label: isEv && !found.has(p.id) ? p.plain || p.name : p.name, vy: 0, falling: false, held: null };
  tag(node, o); items.push(o);
  if (isEv) { o.glint = glint(); node.add(o.glint); o.glint.position.y = p.size[1] / 2 + .02; o.pin = pin(); floors[p.level].add(o.pin); o.pin.position.copy(home).setY(home.y + .5); }
  return o;
}
function decal(kind) { // prints and cracks, drawn once on a small canvas
  const c = document.createElement('canvas'), g = c.getContext('2d'); let w, h, o = .8, place;
  const rough = (n, a) => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * a})`; g.beginPath(); g.arc(Math.random() * c.width, Math.random() * c.height, 1 + Math.random() * 9, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; };
  if (kind === 'boot') { c.width = 256; c.height = 512; w = .135; h = .3; o = .95; // only part of the sole took
    g.fillStyle = '#c9ceb9'; g.beginPath(); g.ellipse(128, 300, 122, 205, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'destination-out'; const m = g.createRadialGradient(128, 300, 60, 128, 300, 200); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)'); g.fillStyle = m; g.fillRect(0, 0, 256, 512); g.globalCompositeOperation = 'source-over';
    g.fillStyle = g.strokeStyle = '#1d1e16'; g.save(); g.beginPath(); g.moveTo(66, 40); g.bezierCurveTo(20, 130, 40, 220, 62, 290); g.bezierCurveTo(50, 380, 60, 470, 128, 486); g.bezierCurveTo(196, 470, 204, 380, 190, 290); g.bezierCurveTo(222, 190, 210, 80, 170, 34); g.closePath(); g.clip(); for (let y = 20; y < 500; y += 30) { if (y > 255 && y < 345) continue; for (let x = 20; x < 240; x += 38) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26, y + 9); g.lineTo(x + 26, y + 20); g.lineTo(x, y + 11); g.fill(); } } g.font = '800 44px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('HI-TEC', 127, 316); g.restore(); rough(240, .6); g.clearRect(0, 0, 256, 96); g.globalCompositeOperation = 'destination-out'; const f = g.createLinearGradient(0, 90, 0, 190); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 256, 190); place = q => { q.rotation.x = -Math.PI / 2; q.position.y = .006; }; }
  else if (kind === 'palm') { c.width = c.height = 256; w = .15; h = .17; o = .62; g.strokeStyle = g.fillStyle = '#2b2620'; const blob = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7); g.clip(); g.lineWidth = 2.1; for (let k = -ry * 2; k < ry * 2; k += 5.2) { g.beginPath(); g.ellipse(0, k + 26, rx * 1.3, 26, 0, Math.PI, 0); g.stroke(); } g.restore(); };
    blob(128, 172, 62, 56, 0); blob(70, 74, 13, 36, -.22); blob(106, 52, 13, 42, -.06); blob(144, 54, 13, 41, .07); blob(180, 78, 12, 33, .24); blob(46, 146, 14, 34, -.95); rough(260, .7); place = q => { q.position.z = .004; }; }
  else if (kind === 'scuff') { c.width = 128; c.height = 256; w = .2; h = .42; o = .55; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { g.strokeStyle = `rgba(40,36,30,${.12 + Math.random() * .4})`; g.lineWidth = 1 + Math.random() * 7; const x = 40 + Math.random() * 40, y = 20 + Math.random() * 120; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8 - Math.random() * 16, y + 40, x + 10 - Math.random() * 26, y + 50 + Math.random() * 60); g.stroke(); } rough(200, .6); place = q => { q.rotation.y = Math.PI / 2; q.position.set(.006, .25, 0); }; }
  else if (kind === 'pry') { c.width = c.height = 128; w = .05; h = .09; o = .95; g.fillStyle = '#3a2416'; g.beginPath(); g.moveTo(50, 18); g.lineTo(78, 26); g.lineTo(84, 74); g.lineTo(66, 108); g.lineTo(44, 80); g.closePath(); g.fill(); g.fillStyle = '#c9a77c'; g.beginPath(); g.moveTo(56, 30); g.lineTo(70, 34); g.lineTo(72, 70); g.lineTo(60, 86); g.closePath(); g.fill(); rough(20, .5); place = q => { q.rotation.y = Math.PI; q.position.set(0, .06, -.02); }; }
  else { c.width = c.height = 256; w = .25; h = .29; o = .85; g.strokeStyle = '#e9f0f2'; g.lineWidth = 1.5; g.fillStyle = 'rgba(4,7,8,.9)'; g.beginPath(); const R = [34, 20, 38, 24, 44, 26, 36, 18, 40]; R.forEach((r, i) => { const a = i / R.length * 6.283; g[i ? 'lineTo' : 'moveTo'](128 + Math.cos(a) * r, 128 + Math.sin(a) * r); }); g.closePath(); g.fill(); g.stroke(); for (let i = 0; i < 13; i++) { let a = i * .483 + .1, x = 128 + Math.cos(a) * 30, y = 128 + Math.sin(a) * 30; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { a += (Math.random() - .5) * .3; x += Math.cos(a) * 24; y += Math.sin(a) * 24; g.lineTo(x, y); } g.stroke(); } place = q => { q.rotation.y = Math.PI / 2; q.position.set(-.1, .565, .14); }; }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.renderOrder = 1; place(m); m.userData.decal = o; decals.push(m); return m;
}
const decals = [];
function glowTex() { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,240,180,.7)'); r.addColorStop(1, 'rgba(255,240,180,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }
const GLOW = glowTex();
const HALO = (() => { // lamp glow: bright at the heart, then a long tail that fades to nothing, so no edge shows
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n);
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { const r2 = Math.min(1, ((x + .5 - n / 2) ** 2 + (y + .5 - n / 2) ** 2) / (n * n / 4)), e = 1 - r2; d.data[i] = 255; d.data[i + 1] = 246; d.data[i + 2] = 226; d.data[i + 3] = 255 * e * e / (1 + 16 * r2) + Math.random(); }
  g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c);
})();
function glint() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ toneMapped: false, map: GLOW, blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false })); s.scale.setScalar(.3); return s; }
function pin() { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xc8372d }); const a = new THREE.Mesh(new THREE.SphereGeometry(.28, 12, 10), m), b = new THREE.Mesh(new THREE.ConeGeometry(.16, .7, 10).rotateX(Math.PI), m); a.position.y = 1.1; b.position.y = .6; g.add(a, b); g.visible = false; return g; }
for (const m of [pBase, pMain, pUp]) for (const p of m.items) addItem(p, false);
for (const p of evidence) addItem(p, true);
const evItems = items.filter(i => i.ev);
const logged = () => evItems.filter(o => found.has(o.p.id)).length;

/* labels for the map */
function textSprite(t) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), f = '700 44px Archivo, system-ui, sans-serif';
  g.font = f; c.width = Math.ceil(g.measureText(t).width) + 44; c.height = 72; g.font = f;
  g.fillStyle = 'rgba(16,35,29,.92)'; g.beginPath(); g.roundRect(0, 0, c.width, 72, 18); g.fill(); g.fillStyle = '#f2df8b'; g.textBaseline = 'middle'; g.fillText(t, 22, 38);
  const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ toneMapped: false, map: x, depthTest: false, transparent: true })); s.scale.set(c.width / 72, 1, 1); s.renderOrder = 5; return s;
}
const roomTags = ROOMS.map(r => { const s = textSprite(r.name); const w = (r.r[0] + r.r[2]) / 2, d = (r.r[1] + r.r[3]) / 2; s.position.set(mx(w), LEVEL[r.level] + 2.9, mz(d)); s.userData.room = r; s.visible = false; const k = Math.min(.95, .5 + Math.min(r.r[2] - r.r[0], r.r[3] - r.r[1]) / 190); s.scale.multiplyScalar(k); floors[r.level].add(s); return s; });
for (const z of ZONES) { const s = textSprite(z.name); s.position.set(z.tag[0], 2.9, z.tag[1]); s.userData.room = z; s.visible = false; s.scale.multiplyScalar(.85); floors[1].add(s); roomTags.push(s); }
const youPin = new THREE.Mesh(new THREE.ConeGeometry(.35, 1, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xffffff, depthTest: false })); youPin.renderOrder = 6; youPin.visible = false; world.add(youPin);

/* ---------- player ---------- */
const pos = new THREE.Vector3(mx(640), 0, mz(460)); let yaw = Math.PI / 2, pitch = -.05, mode = 'menu', eye = 1.6;
const R = .2, V = () => new THREE.Vector3();
const zoneNow = () => zoneAt(pos.x, pos.z, pos.y), lvl = () => zoneNow() ? 1 : levelOf(pos.y); // the garden belongs to the main floor
function push(p, y) {
  const lo = y + .4, hi = y + 1.45;
  for (let k = 0; k < 2; k++) {
    for (const s of solids) {
      if (s.off || s.y1 < lo || s.y0 > hi) continue;
      const dx = s.x2 - s.x1, dz = s.z2 - s.z1, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p.x - s.x1) * dx + (p.z - s.z1) * dz) / L));
      const ex = p.x - s.x1 - dx * t, ez = p.z - s.z1 - dz * t, q = Math.hypot(ex, ez), r = R + .07;
      if (q < r && q > 1e-5) { p.x += ex / q * (r - q); p.z += ez / q * (r - q); }
    }
    for (const b of boxes) {
      if (b.y1 < y + .15 || b.y0 > hi) continue;
      const cx = Math.max(b.x0, Math.min(p.x, b.x1)), cz = Math.max(b.z0, Math.min(p.z, b.z1)), ex = p.x - cx, ez = p.z - cz, q = Math.hypot(ex, ez);
      if (q > 1e-5 && q < R) { p.x += ex / q * (R - q); p.z += ez / q * (R - q); }
      else if (q <= 1e-5) { const d = [p.x - b.x0, b.x1 - p.x, p.z - b.z0, b.z1 - p.z], i = d.indexOf(Math.min(...d)); if (i === 0) p.x = b.x0 - R; if (i === 1) p.x = b.x1 + R; if (i === 2) p.z = b.z0 - R; if (i === 3) p.z = b.z1 + R; }
    }
  }
}
function walk(dx, dz) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .12));
  for (let i = 0; i < n; i++) for (const [a, b] of [[dx / n, dz / n], [dx / n, 0], [0, dz / n]]) {
    const p = V().set(pos.x + a, 0, pos.z + b); push(p, pos.y);
    const g = ground(p.x, p.z, pos.y); if (g === null || (a === 0 && b === 0)) continue;
    pos.x = p.x; pos.z = p.z; pos.y = g; break;
  }
}
function clearRun(a, room) { // metres of open floor in a direction, stopping at walls, open doors and tall furniture
  let inside = 0; for (let d = .3; d < 9; d += .2) { const x = pos.x - Math.sin(a) * d, z = pos.z - Math.cos(a) * d, e = pos.y + 1.5;
    if (x > mx(room.r[0]) && x < mx(room.r[2]) && z > mz(room.r[1]) && z < mz(room.r[3])) inside = d;
    if (segBlocked(pos, new THREE.Vector3(x, pos.y + 1, z))) return inside + (d - inside) * .5;
    if (boxes.some(b => b.y0 < e && b.y1 > e && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)) return inside + (d - inside) * .5; }
  return inside + (9 - inside) * .5; }
function goTo(room) { if (room.out) { pos.set(...room.spot); pos.y = ground(pos.x, pos.z, pos.y) ?? pos.y; yaw = room.yaw; pitch = room.pitch ?? .04; if (inVR()) { turnRig(yaw - headYaw()); seatRig(); } return; } pos.copy(room.spot); const p = pos.clone(); push(p, pos.y); if (ground(p.x, p.z, pos.y) !== null) pos.copy(p);
  const FACE = { 'Sunroom': 0, 'Powder room': 2, 'Stair passage': 1, 'Burke’s bath': 0, 'Family bath': 2, 'South bath': 1 }[room.name]; // small rooms: look at the fixtures, not a blank wall
  // face the longest clear view that stays inside the room
  let best = -1; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12; let n = 9; for (const o of [-.3, 0, .3]) n = Math.min(n, clearRun(a + o, room)); if (n > best + .05) { best = n; yaw = a; } } if (FACE !== undefined) yaw = FACE * Math.PI / 2; pitch = -.12;
  if (inVR()) { turnRig(yaw - headYaw()); seatRig(); } }

/* ---------- sound: starts on the first press, as browsers require ---------- */
const CLOCK = [604, 443], FRIDGE = [540, 425], BOILER = [688, 520]; let snd = null; const PAPER = /note|sheet|pad|paper|book|card|photo|letter|magazine|drawing|mail|list/i;
const sfx = (k, ...a) => { if (snd && opt.sound !== 'off') snd[k](...a); };
const spotOf = o => o.node.getWorldPosition(V());
function startSound() {
  try { if (!snd) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; actx = new C({ latencyHint: 'interactive' }); snd = makeSound(actx); const P = (x, y, l, h) => new THREE.Vector3(mx(x), LEVEL[l] + h, mz(y));
    snd.place('clock', P(CLOCK[0], CLOCK[1], 1, 1.7), 7); snd.place('hum', P(FRIDGE[0], FRIDGE[1], 1, .9), 6); snd.place('boiler', P(BOILER[0], BOILER[1], 0, .9), 9); }
    actx.resume(); } catch (e) { console.warn('sound', e); snd = null; }
}
let actx = null; document.addEventListener('visibilitychange', () => { if (actx && !inVR()) document.hidden ? actx.suspend() : actx.resume(); });
for (const t of ['pointerup', 'keydown']) addEventListener(t, () => { if (actx && actx.state !== 'running' && !document.hidden) actx.resume(); });
function floorKind() { // what's underfoot
  if (zoneNow()) return outFloor(pos.x, pos.z);
  const l = lvl(), off = Math.min(...LEVEL.map(y => Math.abs(y - pos.y))), n = roomName;
  if (off > .06) return /Spiral|Laundry landing/.test(n) ? 'metal' : 'wood';
  if (/bath|Powder|Kitchen|Laundry$/.test(n)) return 'tile'; if (l === 0) return n === 'Train room' ? 'carpet' : 'concrete'; if (n === 'Garage') return 'concrete'; return l >= 2 ? 'carpet' : 'wood';
}
const lastStep = new THREE.Vector3(1e9, 0, 0);
function soundStep() {
  if (!snd) return; const head = inVR() ? headPos() : camera.getWorldPosition(V());
  if (mode === 'walk') { const d = Math.hypot(pos.x - lastStep.x, pos.z - lastStep.z); // measured from the last footfall, so leaning or swaying in VR makes no steps
    if (d > 1.5) { if (lastStep.x < 1e8) snd.step(floorKind(), opt.sound === 'off' ? 0 : .8); lastStep.copy(pos); } else if (d > .68) { lastStep.copy(pos); if (opt.sound !== 'off') snd.step(floorKind(), keys.ShiftLeft ? 1.2 : 1); } }
  snd.ear(head, headDir()); snd.update({ music: opt.music === 'off' ? false : opt.music, sound: opt.sound !== 'off', quiet: roomName === 'Storage cellar' && mode === 'walk', level: lvl(), out: mode === 'walk' && !!zoneNow(), at: mode === 'walk' ? pos : null });
}

/* ---------- actions ---------- */
let sayT = 0;
function say(t, s = 2.4) { $('say').textContent = t; $('say').hidden = false; sayT = s; if (inVR()) { vrToast(t); } }
const inVR = () => renderer.xr.isPresenting;
const itemInfo = o => o.ev ? o.p.card : { title: o.p.name, blocks: [['', o.p.info], ['', 'Set dressing for this model. It is not part of the case.']] };
function inspect(o) {
  if (o.ev && !found.has(o.p.id)) { found.add(o.p.id); store.set('found', [...found]); o.label = o.p.name; sfx('logged'); act.marker(o, logged()); }
  openPanel(itemInfo(o));
}
function use(o, p) {
  if (o.kind === 'gadget') return o.use(p || spotOf(o));
  if (o.kind === 'cup') { o.goal = o.goal > .5 ? 0 : 1; if (o.goal && o.t === 0) sfx('cupboard', spotOf(o), true); return; }
  if (o.kind === 'door') { if (o.d.fixed) { sfx('locked', spotOf(o)); return say('Locked.'); } if (o.d.ext && !real?.out) { sfx('locked', spotOf(o)); return say('Locked. The outside needs the detailed house.'); } o.open = !o.open; o.d.solid.off = true; if (o.open) sfx('doorOpen', spotOf(o)); }
  else if (o.kind === 'drawer') { o.open = !o.open; sfx('drawer', spotOf(o), o.open); }
}
function lift(o, holder) { if (o.held) o.held.item = null; o.held = holder; holder.item = o; o.falling = false; o.vy = 0; o.vel = null; world.attach(o.node); sfx('pick', spotOf(o), PAPER.test(o.p.name)); }
function restore(o) { if (o.p.onDoor) return; if (o.run) { o.run.stop(); o.run = null; } o.node.scale.setScalar(1); if (o.held) o.held.item = null; o.held = null; o.falling = false; floors[o.p.level].add(o.node); o.level = o.p.level; o.node.position.copy(o.home); o.node.quaternion.copy(o.homeQ); }
function release(o, vel, spin) {
  o.node.scale.setScalar(1); o.w = spin || V();
  if (o.held) o.held.item = null; o.held = null; o.falling = true; o.vel = vel || V(); o.vy = o.vel.y;
  if (!vel) { const e = new THREE.Euler().setFromQuaternion(o.node.quaternion, 'YXZ'); o.node.quaternion.setFromEuler(new THREE.Euler(0, e.y, 0)); } // set down upright; thrown things tumble
  const q_ = o.node.position, l = zoneAt(q_.x, q_.z, q_.y) ? 1 : levelOf(q_.y); floors[l].attach(o.node); o.level = l;
}
function support(x, z, y) { let b = -99; for (const s of surfaces(x, z)) if (s <= y + .05 && s > b) b = s; for (const q of boxes) if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && q.y1 <= y + .08 && q.y1 > b) b = q.y1; return b; }
function reset() { items.forEach(restore); act.clearMarks(); found.clear(); store.set('found', []); evItems.forEach(o => o.label = o.p.plain || o.p.name); say('Everything is back in place and the notebook is empty.'); }

const act = makeInteract({ world, floors, active, looks, sfx, getSnd: () => snd, opt, glow: GLOW, say, segBlocked: (a, b) => segBlocked(a, b), support, lift, relight: () => light(), mode: () => mode, eye: () => inVR() ? headPos() : camera.position.clone(), near: (p, d) => Math.hypot(p.x - pos.x, p.z - pos.z) < d && Math.abs(p.y - pos.y - 1) < 2.6, seenRoom: (i, l) => !real || i < 0 || seen.has(i) || ROOMS[i].level !== lvl() });
addInteract2(act, { floors, active, looks, sfx, getSnd: () => snd, opt, glow: GLOW, say, items });
{ let k = 0; for (const o of evItems) if (found.has(o.p.id)) { o.home.y = o.home.y; world.updateMatrixWorld(true); act.marker(o, ++k); } }

/* ---------- panels: one description, drawn as HTML or on a canvas in VR ---------- */
let panel = null;
function bookPanel(page = 0) {
  const pages = [{ title: 'Evidence', blocks: evItems.some(o => found.has(o.p.id)) ? [['', `${logged()} of ${evItems.length} logged.`]] : [['', `Nothing logged yet. There are ${evItems.length} pieces of evidence somewhere in the house. Pick one up and inspect it to log it here.`]], buttons: evItems.filter(o => found.has(o.p.id)).map(o => [o.p.name, () => openPanel({ ...o.p.card, back: () => bookPanel(0) })]) }, ...notebookPages];
  const p = pages[page];
  openPanel({ ...p, title: p.title, tabs: pages.map((q, i) => [q.title, () => bookPanel(i), i === page]) });
}
function optPanel() {
  const pick = (k, list) => list.map(([v, t]) => [t, () => { opt[k] = v; store.set('opt2', opt); applyOpt(); optPanel(); }, opt[k] === v]);
  openPanel({ title: 'Options', groups: [...(inVR() ? [['Map', [['Open the house map', () => { closePanel(); blink(() => setMap(true)); }]]]] : []), ['Look', pick('look', [['real', 'Realistic'], ['ps3', 'PS3 style']])], ['House lights', pick('lights', [['on', 'On'], ['dim', 'Dim'], ['off', 'Off']])], ['Clues when you’re close', pick('hints', [['full', 'Full'], ['subtle', 'Subtle'], ['off', 'Off']])], ['Music', pick('music', [...(snd?.genres?.map(g => [g.id === 'ominous' && opt.music !== 'ominous' ? 'on' : g.id, g.label]) || [['on', 'On']]), ['low', 'Low'], ['off', 'Off']])], ['Sounds', pick('sound', [['on', 'On'], ['off', 'Off']])], ['Hands in VR', pick('hand', [...HAND_TONES.map(t => [t.id, t.label]), ['gloves', 'Detective gloves']])], ['Moving in VR', pick('comfort', [['high', 'Jump (gentlest)'], ['some', 'Walk, dark edges'], ['off', 'Walk freely']])], ...(inVR() ? [['Your height', [['Check or adjust my height', () => heightPanel()]]]] : []), ['Turning in VR', pick('turn', [['snap', 'In steps'], ['smooth', 'Smooth']])], ...arrival.groups(optPanel), ['Show speed', pick('speed', [['on', 'On'], ['off', 'Off']])], ['Start over', [['Reset everything', () => { reset(); closePanel(); }]]]] });
}
function applyOpt() { setHands(opt.hand === 'gloves' ? { gloves: true } : { tone: opt.hand, gloves: false });
  if (real) { real.setLook(opt.look); renderer.toneMapping = opt.look === 'ps3' ? THREE.ACESFilmicToneMapping : THREE.CustomToneMapping; renderer.toneMappingExposure = opt.look === 'ps3' ? .95 : 1;
    if (!inVR()) renderer.setPixelRatio(opt.look === 'ps3' ? Math.min(devicePixelRatio, Math.max(.6, 720 / Math.min(innerWidth, innerHeight) * (innerWidth > innerHeight ? 1 : .8))) : Math.min(devicePixelRatio, 1.75)); }
  light();
}
function light() {
  const L = mode === 'map' ? [2.6, 1.5] : { on: [2.3, .95], dim: [1.05, .35], off: [.16, .02] }[opt.lights];
  const here = ROOMS.indexOf(roomAt(pos.x, pos.z, pos.y)), dim = !real && mode !== 'map' && here >= 0 && !act.on[here] ? .12 : 1; L[0] *= dim; L[1] *= dim;
  decals.forEach(m => m.material.color.setScalar(mode === 'map' ? 1 : ({ on: .8, dim: .4, off: .07 }[opt.lights]) * 1));
  glassMat.color.setScalar(mode === 'map' ? 1 : { on: .9, dim: .5, off: .2 }[opt.lights]);
  if (real) { const v = mode === 'map' ? 1.3 : { on: 1, dim: .34, off: .035 }[opt.lights]; hemi.visible = sun.visible = false; real.setLevel(v); scene.environmentIntensity = v * real.range; }
  hemi.intensity = L[0]; sun.intensity = L[1];
  torch.intensity = torchOn && mode !== 'map' ? (real ? (opt.lights === 'on' ? 30 : 38) : opt.lights === 'on' ? 14 : 20) : 0;
}
let torchOn = false;
function setTorch(v) { if (v !== torchOn) sfx('click', v); torchOn = v; $('bTorch').setAttribute('aria-pressed', v); light(); }
function openPanel(p) { toast.visible = false; if (p.title !== 'Options') sfx('paper'); panel = p; inVR() ? drawVR() : drawHTML(); }
function closePanel() { panel = null; $('sheet').hidden = true; vrPanel.visible = false; }
function drawHTML() {
  const s = $('sheet'); s.replaceChildren(); s.hidden = false; s.scrollTop = 0;
  const el = (t, x, c) => { const e = document.createElement(t); if (x) e.textContent = x; if (c) e.className = c; s.append(e); return e; };
  const row = list => { const r = el('div', '', 'row'); for (const [t, f, on] of list) { const b = document.createElement('button'); b.textContent = t; if (on !== undefined) b.setAttribute('aria-pressed', !!on); b.onclick = f; r.append(b); } };
  const x = el('button', panel.back ? 'Back' : 'Close', 'x'); x.onclick = panel.back || closePanel;
  el('h2', panel.title); if (panel.tabs) row(panel.tabs);
  for (const [h, t] of panel.blocks || []) { if (h) el('h3', h); if (t) el('p', t); }
  for (const [h, b] of panel.groups || []) { el('h3', h); row(b); }
  if (panel.buttons?.length) row(panel.buttons);
  if (panel.sources) { el('h3', 'Sources'); for (const q of panel.sources) { const a = document.createElement('a'); a.href = q.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = q.name; el('p').append(a); } }
}
/* VR panel */
const pc = document.createElement('canvas'); pc.width = 1024; pc.height = 1024; const pg = pc.getContext('2d'), ptex = new THREE.CanvasTexture(pc); ptex.colorSpace = THREE.SRGBColorSpace;
const vrPanel = new THREE.Mesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ toneMapped: false, map: ptex, side: THREE.DoubleSide })); vrPanel.visible = false; vrPanel.renderOrder = 8; scene.add(vrPanel);
let hot = [], scrollY = 0, scrollMax = 0, lastPanel = null;
function drawVR(keep) {
  if (!panel) return;
  if (!vrPanel.visible) { const h = headPos(), d = headDir(); d.y = 0; d.normalize(); vrPanel.position.copy(h).addScaledVector(d, .95); vrPanel.position.y = h.y - .12; vrPanel.lookAt(h.x, h.y - .02, h.z); vrPanel.visible = true; }
  if (!keep) scrollY = 0;
  hot = []; const g = pg, W = 1024, P = 52; g.fillStyle = '#f2df8b'; g.fillRect(0, 0, W, W); g.textBaseline = 'top';
  const F = (w, s) => { g.font = `${w} ${s}px Archivo, system-ui, sans-serif`; };
  let y = 150 - scrollY;
  const text = (t, w, s, gap) => { F(w, s); g.fillStyle = '#1b2b4a'; let line = ''; for (const word of t.split(' ')) { if (g.measureText(line + word).width > W - 2 * P) { g.fillText(line, P, y); y += s * 1.32; line = ''; } line += word + ' '; } g.fillText(line, P, y); y += s * 1.32 + gap; };
  const btns = (list, fixedY) => { F(600, 32); let x = P; if (fixedY !== undefined) y = fixedY; for (const [t, f, on] of list) { const w = g.measureText(t).width + 44; if (x + w > W - P) { x = P; y += 76; } g.fillStyle = on ? '#1b2b4a' : 'rgba(27,43,74,.15)'; g.beginPath(); g.roundRect(x, y, w, 62, 12); g.fill(); g.fillStyle = on ? '#fff' : '#1b2b4a'; g.fillText(t, x + 22, y + 15); if (y > 100) hot.push([x, y, w, 62, f]); x += w + 12; } y += 90; };
  if (panel.tabs) btns(panel.tabs);
  for (const [h, t] of panel.blocks || []) { if (h) text(h, 800, 32, 2); if (t) text(t, 400, 31, 16); }
  for (const [h, b] of panel.groups || []) { text(h, 800, 32, 8); btns(b); }
  if (panel.buttons?.length) btns(panel.buttons);
  if (panel.sources) { text('Sources', 800, 32, 2); text(panel.sources.map(s => s.name).join('; ') + '. Links are in the phone and desktop view.', 400, 28, 10); }
  scrollMax = Math.max(0, y + scrollY - W + 40);
  g.fillStyle = '#f2df8b'; g.fillRect(0, 0, W, 132); F(800, 50); g.fillStyle = '#1b2b4a'; g.fillText(panel.title, P, 46, 700);
  g.fillStyle = '#1b2b4a'; g.beginPath(); g.roundRect(W - 210, 36, 160, 66, 12); g.fill(); g.fillStyle = '#fff'; F(600, 32); g.fillText(panel.back ? 'Back' : 'Close', W - 176, 52); hot.push([W - 210, 36, 160, 66, panel.back || closePanel]);
  if (scrollMax > 5) { g.fillStyle = 'rgba(27,43,74,.2)'; g.fillRect(W - 22, 140, 8, 860); g.fillStyle = '#1b2b4a'; g.fillRect(W - 22, 140 + 700 * scrollY / scrollMax, 8, 160); }
  ptex.needsUpdate = true;
}
const tc = document.createElement('canvas'); tc.width = 768; tc.height = 96; const ttex = new THREE.CanvasTexture(tc); ttex.colorSpace = THREE.SRGBColorSpace;
const toast = new THREE.Mesh(new THREE.PlaneGeometry(.72, .09), new THREE.MeshBasicMaterial({ toneMapped: false, map: ttex, transparent: true, depthTest: false })); toast.visible = false; toast.renderOrder = 9; toast.position.set(0, -.27, -1); camera.add(toast);
function vrToast(t) { const g = tc.getContext('2d'); g.clearRect(0, 0, 768, 96); g.fillStyle = 'rgba(16,35,29,.92)'; g.beginPath(); g.roundRect(0, 0, 768, 96, 22); g.fill(); g.fillStyle = '#eef0e4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 34px Archivo, system-ui, sans-serif'; g.fillText(t, 384, 50, 730); ttex.needsUpdate = true; toast.visible = true; }

/* ---------- map ---------- */
let mapFloor = 1, mapT = 0, mapFrom = null, mapYaw = 0, mapZoom = 1; const mapPan = new THREE.Vector2();
$('floors').append(...LEVEL_NAMES.map((n, i) => { const b = document.createElement('button'); b.textContent = n.replace(' floor', ''); b.onclick = () => showMapFloor(i); return b; }));
function showMapFloor(l) {
  mapFloor = Math.max(0, Math.min(3, l));
  floors.forEach((f, i) => { f.visible = mode === 'map' ? i === mapFloor : true; f.userData.ceil.visible = mode !== 'map' && !real; });
  if (real) { real.floors.forEach(f => f.traverse(m => { m.visible = true; })); for (const o of [...doors, ...drawers]) o.node.visible = true; seenKey = ''; }
  roomTags.forEach(s => s.visible = mode === 'map' && s.userData.room.level === mapFloor);
  evItems.forEach(o => o.pin.visible = mode === 'map' && found.has(o.p.id));
  [...$('floors').children].forEach((b, i) => b.setAttribute('aria-pressed', i === mapFloor));
  youPin.visible = mode === 'map' && lvl() === mapFloor;
  if (inVR() && mode === 'map') { placeDollhouse(); }
}
const mv_ = { zoom: 1, spin: 0, f: new THREE.Vector3(), lift: 0 }; // VR map view: size, turn, and the spot of the house held in front of you
function resetMapView() { mv_.zoom = 1; mv_.spin = 0; mv_.lift = 0; mv_.f.set(-.6, 0, .3); }
function placeDollhouse() {
  const s = .045 * mv_.zoom; if (!mapFrom) { mapFrom = { h: headPos(), d: headDir().setY(0).normalize() }; resetMapView(); }
  world.scale.setScalar(s); world.rotation.set(0, Math.atan2(mapFrom.d.x, mapFrom.d.z) + Math.PI + mv_.spin, 0);
  const a = mapFrom.h.clone().addScaledVector(mapFrom.d, .75); a.y = mapFrom.h.y - .62 + mv_.lift - Math.max(0, .124 * mv_.zoom - .45); // close up, the walls sink so they never rise past your eyes
  world.position.copy(a).sub(V().set(mv_.f.x, LEVEL[mapFloor], mv_.f.z).multiplyScalar(s).applyEuler(world.rotation));
  drawSign();
}
function slideMap(dx, dz, dy = 0) { // metres in the real room
  const q = V().set(dx, 0, dz).applyAxisAngle(new THREE.Vector3(0, 1, 0), -world.rotation.y).divideScalar(world.scale.x); mv_.f.x = Math.max(-16, Math.min(16, mv_.f.x - q.x)); mv_.f.z = Math.max(-13, Math.min(13, mv_.f.z - q.z)); mv_.lift = Math.max(-.35, Math.min(.5, mv_.lift + dy));
}
const zoomMap = k => { mv_.zoom = Math.max(.5, Math.min(7, mv_.zoom * k)); };
/* the sign that stands behind the map: what every control does, plus buttons you can point at */
const sc = document.createElement('canvas'); sc.width = 1280; sc.height = 760; const sg = sc.getContext('2d'), stex = new THREE.CanvasTexture(sc); stex.colorSpace = THREE.SRGBColorSpace; stex.anisotropy = 4;
const mapSign = new THREE.Mesh(new THREE.PlaneGeometry(1.28, .76), new THREE.MeshBasicMaterial({ toneMapped: false, map: stex })); mapSign.visible = false; scene.add(mapSign); let signHot = [], signKey = '';
function drawSign() {
  mapSign.visible = true; const d = mapFrom.d, h = mapFrom.h; mapSign.position.copy(h).addScaledVector(d, 1.75); mapSign.position.y = h.y + .18; mapSign.lookAt(h.x, h.y + .05, h.z);
  const key = mapFloor + '|' + (mapHover?.name || ''); if (key === signKey || signKey.startsWith(mapFloor + '|') && performance.now() - mapHoverT < 150) return; signKey = key; signHot = []; const g = sg, F = (w, z) => { g.font = `${w} ${z}px Archivo, system-ui, sans-serif`; };
  g.fillStyle = '#10231d'; g.fillRect(0, 0, 1280, 760); g.strokeStyle = '#f2df8b'; g.lineWidth = 6; g.strokeRect(3, 3, 1274, 754); g.textBaseline = 'middle'; g.textAlign = 'left';
  F(800, 54); g.fillStyle = '#f2df8b'; g.fillText('House map: ' + LEVEL_NAMES[mapFloor], 44, 62); F(600, 36); g.fillStyle = mapHover ? '#3dff8f' : '#fff'; g.fillText(mapHover ? 'Trigger: go to the ' + mapHover.name.replace(/^(.)/, c => c.toLowerCase()) : 'Point at a room and pull the trigger to go there.', 44, 124);
  const rows = [['Zoom', 'Right stick up or down'], ['Turn the map', 'Right stick left or right'], ['Slide the map', 'Left stick'], ['Grab it', 'Hold a grip and move your hand'], ['Stretch it', 'Hold both grips, hands apart or together'], ['Change floor', 'X is down, Y is up'], ['Leave the map', 'B']];
  rows.forEach(([a, b], i) => { const y = 192 + i * 51; F(800, 33); g.fillStyle = '#f2df8b'; g.fillText(a, 44, y); F(500, 33); g.fillStyle = '#fff'; g.fillText(b, 330, y); });
  const btn = (t, x, y, w, on, f) => { g.fillStyle = on ? '#f2df8b' : '#2b4a40'; g.beginPath(); g.roundRect(x, y, w, 76, 14); g.fill(); F(700, 33); g.fillStyle = on ? '#10231d' : '#fff'; g.textAlign = 'center'; g.fillText(t, x + w / 2, y + 40); g.textAlign = 'left'; signHot.push([x, y, w, 76, f]); };
  ['Basement', 'Main', 'Second', 'Third'].forEach((t, i) => btn(t, 44 + i * 200, 568, 186, i === mapFloor, () => showMapFloor(i)));
  btn('Zoom in', 44, 660, 236, false, () => zoomMap(1.35)); btn('Zoom out', 294, 660, 236, false, () => zoomMap(1 / 1.35)); btn('Reset view', 544, 660, 286, false, () => { mapFrom = null; placeDollhouse(); }); btn('Back to the house', 850, 660, 386, false, () => blink(() => setMap(false)));
  F(500, 26); g.fillStyle = '#b9c9c1'; g.fillText('The white arrow is you.', 860, 606); stex.needsUpdate = true;
}
let mapHover = null, mapHoverT = 0, grab = null, mapPtr = 'right'; // mapPtr: the hand that last pulled a trigger does the pointing
function mapHand(h, gp, down, dt, ax, ay) { // one controller while the map is open
  setRay(h); let len = 2.2, hot_ = false, hit = null;
  ray.far = 6; const sh = ray.intersectObject(mapSign, false)[0];
  if (sh) { if (h.side === mapPtr) mapHover = null; len = sh.distance; const x = sh.uv.x * 1280, y = (1 - sh.uv.y) * 760, k = signHot.find(q => x > q[0] && x < q[0] + q[2] && y > q[1] && y < q[1] + q[3]); hot_ = !!k; if (k && down(0)) { buzz(h, .5, 30); k[4](); } }
  else { if (down(0)) mapPtr = h.side; if (h.side === mapPtr || !hands.some(o => o.side === mapPtr && o.src)) { hit = pickRoom(true); if (hit) { len = hit.d; hot_ = !!hit.room; } if ((hit?.room || null) !== mapHover) { mapHover = hit?.room || null; mapHoverT = performance.now(); if (mapHover) buzz(h, .12, 12); } if (down(0) && hit?.room) { const r = hit.room; buzz(h, .6, 50); mapHover = null; blink(() => dropInto(r)); return true; } } }
  setBeam(h, len, hot_);
  if (h.side === 'right') { if (Math.abs(ay) > .2 && Math.abs(ay) > Math.abs(ax)) zoomMap(Math.exp(-ay * dt * 1.6)); else if (Math.abs(ax) > .25) mv_.spin += ax * dt * 1.5; }
  if (h.side === 'left') { if (Math.hypot(ax, ay) > .18) { const a = Math.atan2(mapFrom.d.x, mapFrom.d.z), c = Math.cos(a), s = Math.sin(a), v = dt * .9; slideMap((-ax * c - ay * s) * v, (ax * s - ay * c) * v); } if (down(4)) showMapFloor(mapFloor - 1); if (down(5)) showMapFloor(mapFloor + 1); }
  return false;
}
function mapGrab() { // one grip drags, two grips stretch and twist
  const H = hands.filter(h => h.src?.gamepad?.buttons[1]?.pressed).map(h => h.c.getWorldPosition(V())); const n = H.length; if (!n) { grab = null; return; }
  const mid = n > 1 ? H[0].clone().add(H[1]).multiplyScalar(.5) : H[0], d = n > 1 ? H[0].distanceTo(H[1]) : 0, a = n > 1 ? Math.atan2(H[1].x - H[0].x, H[1].z - H[0].z) : 0;
  if (grab && grab.n === n) { slideMap(mid.x - grab.mid.x, mid.z - grab.mid.z, mid.y - grab.mid.y); if (n > 1) { const z0 = mv_.zoom; zoomMap(Math.max(.03, d) / Math.max(.03, grab.d)); let t = a - grab.a; t = Math.atan2(Math.sin(t), Math.cos(t)); mv_.spin += t; const k = mv_.zoom / z0, x = mid.x - mapFrom.h.x - mapFrom.d.x * .75, z = mid.z - mapFrom.h.z - mapFrom.d.z * .75, c = Math.cos(t), s = Math.sin(t); placeDollhouse(); slideMap(x - k * (x * c + z * s), z - k * (z * c - x * s)); } } grab = { n, mid, d, a };
}
const endAim = () => { aimHand = aim = null; arc.visible = mark.visible = false; };
function setMap(v) { endAim();
  if (v === (mode === 'map')) return;
  closePanel(); if (hand.item) restore(hand.item); hands.forEach(h => h.item && release(h.item));
  mode = v ? 'map' : 'walk'; mapFrom = null; mapPan.set(0, 0); mapZoom = 1;
  $('bMap').setAttribute('aria-pressed', v); $('bMap').textContent = v ? 'Back' : 'Map';
  $('floors').hidden = !v; $('stick').hidden = v || !touch; $('dot').hidden = v || touch;
  youPin.position.set(pos.x, pos.y + 2.8, pos.z); youPin.rotation.y = inVR() ? headYaw() : yaw;
  if (!v) { roomTags.forEach(t => t.userData.k && t.scale.copy(t.userData.k)); mapSign.visible = false; mapHover = null; grab = null; signKey = ''; }
  if (inVR()) { if (!v) { world.scale.setScalar(1); world.position.set(0, 0, 0); world.rotation.set(0, 0, 0); } mapT = v ? 1 : 0; }
  showMapFloor(lvl()); light(); if (v) sfx('map', true); if (v && !inVR()) say('Tap a room to go there. Drag to move the map.', 4);
}
function dropInto(room) { sfx('map', false); lastStep.set(1e9, 0, 0); setMap(false); goTo(room); say(room.name, 1.6); }

/* ---------- ray picking ---------- */
const ray = new THREE.Raycaster(); ray.camera = camera;
const vis = o => { for (let n = o; n; n = n.parent) if (!n.visible) return false; return true; };
function pick(far) {
  ray.far = far; const hit = ray.intersectObjects(active, false).find(h => vis(h.object) && !h.object.userData.act.held); if (!hit) return null;
  ray.far = hit.distance - (hit.object.userData.act.slack || .06); if (ray.far > 0 && wallBetween(levelOf(rayY()), ray.far)) return null;
  return { o: hit.object.userData.act, d: hit.distance, p: hit.point };
}
const rayY = () => ray.ray.origin.y - 1.2;
// is a wall or furniture of the plain model in the way? its triangles are sorted into one-metre squares once, so a short ray looks at a few hundred instead of all of them
const squares = [], TA = V(), TB = V(), TC = V(), TP = V();
function sortSquares(l) { const g = floors[l].userData.mesh.geometry, p = g.attributes.position, ix = g.index, M = new Map(), n = ix.count; for (let t = 0; t < n; t += 3) { const a = ix.getX(t), b = ix.getX(t + 1), c = ix.getX(t + 2), x = [p.getX(a), p.getX(b), p.getX(c)], z = [p.getZ(a), p.getZ(b), p.getZ(c)]; for (let i = Math.floor(Math.min(...x) - .15); i <= Math.floor(Math.max(...x) + .15); i++) for (let j = Math.floor(Math.min(...z) - .15); j <= Math.floor(Math.max(...z) + .15); j++) { const k = i * 1000 + j; M.has(k) ? M.get(k).push(a, b, c) : M.set(k, [a, b, c]); } } return squares[l] = M; }
function wallBetween(l, far) { const M = squares[l] || sortSquares(l), p = floors[l].userData.mesh.geometry.attributes.position, r = ray.ray; let was = null;
  for (let d = 0, end = false; !end; d += .2) { if (d >= far) { d = far; end = true; } const k = Math.floor(r.origin.x + r.direction.x * d) * 1000 + Math.floor(r.origin.z + r.direction.z * d); if (k === was) continue; was = k; const T = M.get(k); if (T) for (let t = 0; t < T.length; t += 3) { TA.fromBufferAttribute(p, T[t]); TB.fromBufferAttribute(p, T[t + 1]); TC.fromBufferAttribute(p, T[t + 2]); if (r.intersectTriangle(TA, TB, TC, true, TP) && TP.distanceTo(r.origin) <= far) return true; } }
  return false; }
function pickRoom(full) { // full: also say how far away the hit is
  ray.far = 200; const t = ray.intersectObjects(roomTags.filter(s => s.visible), false)[0]; if (t) return full ? { room: t.object.userData.room, d: t.distance } : t.object.userData.room;
  const h = ray.intersectObject(floors[mapFloor].userData.mesh, false)[0]; if (!h) return null;
  const p = world.worldToLocal(h.point.clone()), rm = roomAt(p.x, p.z, LEVEL[mapFloor]) || (mapFloor === 1 && real?.out ? zoneAt(p.x, p.z, 0) : null); return full ? { room: rm, d: h.distance } : rm;
}

/* ---------- touch, mouse, keyboard ---------- */
const hand = { item: null, q: new THREE.Quaternion(), from: null };
const keys = {}, stick = { x: 0, y: 0, id: null }; let drag = null, hover = null; const ptrs = new Map(); let pinch = 0;
addEventListener('keydown', e => { if (mode === 'menu') return; keys[e.code] = true; if (e.repeat) return; if (e.code === 'KeyM') setMap(mode !== 'map'); if (e.code === 'KeyF') setTorch(!torchOn); if (e.code === 'KeyN') panel ? closePanel() : bookPanel(); if (e.code === 'Escape') panel ? closePanel() : hand.item ? restoreHeld() : mode === 'map' && setMap(false); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
const cv = $('c');
cv.addEventListener('pointerdown', e => { if (mode === 'menu') return; cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) pinch = gap(); drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, t: performance.now(), id: e.pointerId, far: ptrs.size > 1 }; });
const gap = () => { const [a, b] = [...ptrs.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.addEventListener('pointermove', e => {
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2 && mode === 'map') { const g = gap(); mapZoom = Math.max(.35, Math.min(1.4, mapZoom * pinch / g)); pinch = g; return; }
  if (!drag || drag.id !== e.pointerId) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY; if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 9) drag.far = true;
  if (mode === 'map') { const k = 32 * mapZoom / innerHeight; mapPan.x -= dx * k; mapPan.y -= dy * k; }
  else if (hand.item) { hand.q.premultiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(dy * .011, dx * .011, 0))); }
  else { const k = touch ? .0052 : .0038; yaw += dx * k; pitch = Math.max(-1.35, Math.min(1.3, pitch + dy * k)); }
});
const up = e => {
  ptrs.delete(e.pointerId); if (!drag || drag.id !== e.pointerId) return; const d = drag; drag = null; if (d.far || performance.now() - d.t > 450) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera);
  if (mode === 'map') { const r = pickRoom(); if (r) dropInto(r); return; }
  if (hand.item) return; const h = pick(2.6); if (!h) return; h.o.kind === 'item' ? h.o.p.fixed ? inspect(h.o) : take(h.o) : use(h.o, h.p);
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { ptrs.delete(e.pointerId); drag = null; });
cv.addEventListener('wheel', e => { if (mode === 'map') mapZoom = Math.max(.35, Math.min(1.4, mapZoom * (1 + e.deltaY * .001))); }, { passive: true });
function take(o) { hand.from = null; lift(o, hand); hand.q.setFromEuler(new THREE.Euler(o.p.tilt ?? .35, 0, 0)); $('held').hidden = false; $('held').querySelector('b').textContent = o.label; $('hUse').hidden = !act.actOf(o); $('hUse').textContent = act.word(o); if (touch) say('Drag to turn it over.', 2); }
function letGo() { $('held').hidden = true; }
function restoreHeld() { if (hand.item) restore(hand.item); letGo(); }
$('hRead').onclick = () => { if (hand.item) { inspect(hand.item); $('held').querySelector('b').textContent = hand.item.label; } };
$('hUse').onclick = () => { const o = hand.item; if (o && act.act(o)) $('hUse').textContent = act.word(o); };
$('hBack').onclick = restoreHeld;
$('hDrop').onclick = () => { const o = hand.item; if (!o) return; const d = V().set(-Math.sin(yaw), 0, -Math.cos(yaw)); let q = pos.clone().addScaledVector(d, .55); const blocked = pos.clone().addScaledVector(d, .55); push(blocked, pos.y); let y = support(q.x, q.z, pos.y + 1.35); if (y < pos.y - .5) { q = pos.clone(); y = pos.y; } if (Math.hypot(blocked.x - q.x, blocked.z - q.z) > .05 && y < pos.y + .3) q = pos.clone(); o.node.position.set(q.x, pos.y + 1.3, q.z); release(o); letGo(); };
const st = $('stick');
st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); stick.id = e.pointerId; mv(e); });
const mv = e => { if (stick.id !== e.pointerId) return; const r = st.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46, m = Math.max(1, Math.hypot(x, y)); stick.x = x / m; stick.y = y / m; $('knob').style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`; };
st.addEventListener('pointermove', mv); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { stick.id = null; stick.x = stick.y = 0; $('knob').style.transform = ''; });
$('bMap').onclick = () => setMap(mode !== 'map'); $('bTorch').onclick = () => setTorch(!torchOn); $('bBook').onclick = () => bookPanel(); $('bOpt').onclick = optPanel;
for (const t of ['touchmove', 'gesturestart']) document.addEventListener(t, e => { if (!e.target.closest('#sheet,#start')) e.preventDefault(); }, { passive: false });

/* ---------- VR hands ---------- */
function gloveShape(side, grip = 0, point = 0) { // a relaxed hand in a nitrile glove, built from rounded pieces
  const P = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), put = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.applyMatrix4(m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1))); P.push(g); }, s = side ? -1 : 1;
  const palm = new THREE.SphereGeometry(.5, 16, 12); palm.scale(.088, .034, .1); put(palm, 0, 0, .018); put(new THREE.CapsuleGeometry(.0165, .05, 4, 10), 0, .002, -.022, 0, 0, Math.PI / 2);
  [[-.031, .030, .0105], [-.0105, .036, .0112], [.0105, .033, .0108], [.031, .024, .0095]].forEach(([x, L, r], k) => { const f = k === 0 ? point : grip, a = .32 + k * .07 + f * .95, b = a + .55 + f * 1.05, c = b + .4 + f * .6; let y = 0, z = -.036; for (const [ang, len, rr] of [[a, L, r], [b, L * .72, r * .95], [c, L * .5, r * .88]]) { const dy = -Math.sin(ang) * len, dz = -Math.cos(ang) * len; put(new THREE.CapsuleGeometry(rr, len * .92, 4, 9), x * s, y + dy / 2, z + dz / 2, Math.PI / 2 - ang + Math.PI); y += dy; z += dz; } });
  put(new THREE.CapsuleGeometry(.0125, .036, 4, 9), -.05 * s, -.006, -.006, 1.25, 0, -.6 * s); put(new THREE.CapsuleGeometry(.011, .024, 4, 9), -.06 * s, -.012, -.04, 1.45, 0, -.12 * s);
  const cuff = new THREE.CylinderGeometry(.033, .039, .07, 18, 1, true); cuff.scale(1, 1, .78); put(cuff, 0, -.001, .09, Math.PI / 2); return join(P.map(g => { g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; }));
}
const GLOVES = Object.fromEntries([['right', 0], ['left', 1]].map(([n, s]) => { // the fingers close on the grip, and the index on the trigger
  const g = gloveShape(s), d = (a, b, k) => { const x = b.attributes[k].array, y = a.attributes[k].array, o = new Float32Array(x.length); for (let i = 0; i < x.length; i++) o[i] = x[i] - y[i]; return new THREE.BufferAttribute(o, 3); }, A = gloveShape(s, 1, 0), B = gloveShape(s, 0, 1);
  g.morphAttributes.position = [d(g, A, 'position'), d(g, B, 'position')]; g.morphAttributes.normal = [d(g, A, 'normal'), d(g, B, 'normal')]; g.morphTargetsRelative = true; return [n, g]; }));
// pointer: a bright beam with a dark edge, so it shows on pale walls and dark ones, ending in a dot that grows when you can use something
const DOT = (() => { const c = document.createElement('canvas'); c.width = c.height = 96; const g = c.getContext('2d'); g.fillStyle = 'rgba(8,20,18,.92)'; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(48, 48, 32, 0, 7); g.fill(); return new THREE.CanvasTexture(c); })();
const BEAM = new THREE.CylinderGeometry(.0016, .0034, 1, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.5), EDGE = new THREE.CylinderGeometry(.0034, .0058, 1, 10, 1, true).rotateX(-Math.PI / 2).translate(0, 0, -.5);
const beamColor = { idle: new THREE.Color(0xffd93b), use: new THREE.Color(0x3dff8f) };
function makeBeam() {
  const g = new THREE.Group(), core = new THREE.Mesh(BEAM, new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xffd93b })), edge = new THREE.Mesh(EDGE, new THREE.MeshBasicMaterial({ toneMapped: false, color: 0x08140f, side: THREE.BackSide }));
  const dot = new THREE.Sprite(new THREE.SpriteMaterial({ map: DOT, toneMapped: false, depthTest: false, transparent: true })); dot.renderOrder = 12; g.add(core, edge); g.userData = { core, edge, dot }; scene.add(dot); dot.visible = false; return g;
}
function setBeam(h, len, hot) { // len in metres; hot = something usable is under the dot
  const u = h.line.userData; u.core.scale.z = u.edge.scale.z = Math.max(.02, len); u.core.material.color.copy(hot ? beamColor.use : beamColor.idle); u.dot.material.color.copy(hot ? beamColor.use : beamColor.idle);
  const p = h.c.getWorldPosition(V()).addScaledVector(V().set(0, 0, -1).applyQuaternion(h.c.getWorldQuaternion(new THREE.Quaternion())), len); u.dot.position.copy(p); u.dot.scale.setScalar(Math.max(.012, headPos().distanceTo(p) * (hot ? .042 : .026))); u.dot.visible = h.line.visible = len > .03;
}
const lifelike = makeHands(rig), handEnv = { frame: null, space: null, ps3: false, room: 1, indoors: true }; // the gloves above are only shown if the hand models can't load
const hands = [0, 1].map(i => {
  const c = renderer.xr.getController(i), g = renderer.xr.getControllerGrip(i); rig.add(c, g);
  const line = makeBeam(); c.add(line);
  const glove = new THREE.Mesh(GLOVES.right, new THREE.MeshStandardMaterial({ color: 0x5f93b8, roughness: .42 })); g.add(glove);
  const h = { c, g, line, glove, item: null, src: null, was: {}, last: V(), vel: V(), hover: null, side: 'none' };
  c.addEventListener('connected', e => { h.src = e.data; h.side = e.data.handedness; glove.geometry = GLOVES[h.side] || GLOVES.right; glove.updateMorphTargets(); c.visible = g.visible = true; if (h.side === 'right') { c.add(torch); torch.position.set(0, 0, 0); } });
  c.addEventListener('disconnected', () => { lifelike.drop(h); h.src = null; if (h.pull) act.ungrip(h.pull, h); if (h.item) release(h.item); c.visible = g.visible = false; line.userData.dot.visible = false; if (aimHand === h) endAim(); });
  return h;
});
const ARCN = 26, arc = new THREE.InstancedMesh(new THREE.SphereGeometry(.017, 10, 8), new THREE.MeshBasicMaterial({ toneMapped: false, color: 0xffd93b }), ARCN); arc.frustumCulled = false; arc.visible = false; scene.add(arc);
const mark = new THREE.Group(); { const flat = (a, b, c, o, y) => { const m = new THREE.Mesh(a ? new THREE.RingGeometry(a, b, 40) : new THREE.CircleGeometry(b, 40), new THREE.MeshBasicMaterial({ toneMapped: false, color: c, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = 4; mark.add(m); }; flat(0, .3, 0x3dff8f, .38, 0); flat(.27, .32, 0xffffff, 1, .002); flat(.32, .355, 0x08140f, .9, .001); } mark.visible = false; scene.add(mark);
let aim = null, aimHand = null;
/* ---------- comfort: blink, tunnel, and a shade when the head goes into a wall ---------- */
const shadeU = { blink: { value: 0 }, edge: { value: 0 } };
const shade = new THREE.Mesh(new THREE.SphereGeometry(.4, 32, 20), new THREE.ShaderMaterial({ uniforms: shadeU, side: THREE.BackSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
  vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  fragmentShader: 'varying vec3 p; uniform float blink, edge; void main(){ float a = acos(clamp(-normalize(p).z, -1., 1.)); float e = edge * smoothstep(.42, .72, a); gl_FragColor = vec4(.012, .02, .018, max(blink, e)); }' }));
shade.renderOrder = 20; shade.frustumCulled = false; shade.visible = false; camera.add(shade);
let blinkT = -1, blinkDo = null, wallDark = 0, gliding = 0;
function blink(f) { if (blinkDo) { blinkDo(); } blinkDo = f; blinkT = 0; } // dark, move, light again: the eye never sees the jump
function comfortStep(dt) {
  let b = 0; if (blinkT >= 0) { blinkT += dt; if (blinkT >= .09 && blinkDo) { const f = blinkDo; blinkDo = null; f(); } b = blinkT < .12 ? Math.min(1, blinkT / .07) : Math.max(0, 1 - (blinkT - .12) / .16); if (blinkT > .3) blinkT = -1; }
  const want = opt.comfort === 'some' ? gliding : 0; shadeU.edge.value += (want - shadeU.edge.value) * Math.min(1, dt * (want ? 9 : 4)); gliding = 0;
  shadeU.blink.value = Math.max(b, wallDark); shade.visible = inVR() && (shadeU.blink.value > .004 || shadeU.edge.value > .01);
}
function comfortPanel(keep) {
  const go = v => () => { opt.comfort = v; if (v !== 'off') opt.turn = 'snap'; store.set('opt2', opt); closePanel(); vrToast(v === 'high' ? 'Push a stick forward, point, let go to jump there.' : 'Left stick walks. Right stick turns.'); sayT = 6; };
  showAgain({ title: 'Before you start', line: heightLine, again: comfortPanel, blocks: [['', heightLine()]], groups: [...heightGroups(),
    ['Are you used to VR? If you ever feel queasy, stop and take the headset off.', [['New to VR: jump from place to place (gentlest)', go('high'), opt.comfort === 'high'], ['Some practice: walk slowly, edges go dark', go('some'), opt.comfort === 'some'], ['Used to VR: walk freely', go('off'), opt.comfort === 'off']]]] }, keep);
}
const headPos = () => camera.getWorldPosition(V()), headDir = () => camera.getWorldDirection(V()), headYaw = () => { const d = headDir(); return Math.atan2(-d.x, -d.z); };
function seatRig() { const h = headPos(); rig.position.x += pos.x - h.x; rig.position.z += pos.z - h.z; rig.position.y = pos.y + seatLift(); rig.updateMatrixWorld(true); }
/* your real height, sitting or standing; a raised view is only for people who ask for it, and only while they really sit */
let raise = 0, seatedFor = 0;
const headLocal = () => camera.position.y + opt.floor; // how high the eyes are above your own floor
const seatLift = () => opt.floor + raise; // opt.floor is the one and only floor correction: always worked out afresh from the headset's own reading, never added up
const feet = m => { const i = Math.round(m * 39.37); return `${Math.floor(i / 12)} ft ${i % 12} in`; };
const tallIn = () => opt.tall || 69, eyeFor = how => how === 'sit' ? .4 + .46 * tallIn() * .0254 : (tallIn() - 4.5) * .0254; // eye height on a normal chair, or standing
const tooHigh = () => opt.tall ? tallIn() * .0254 + .1 : 1.95; // nobody's eyes are above this; kinder while we don't know how tall you are
/* what the headset says: only real, tracked, level readings that hold still for .7 s count */
const H = { ok: false, up: false, real: 0, y: 0, n: 0, sum: 0, lo: 0, hi: 0, t0: 0, last: 0, steady: 0, at: 0, wins: 0, fresh: false, over: 0 };
let how = null, howY = 0, hold = false, fixed = false, asked = false, eyesWere = 0, panelAt = 0; // what you told us, and the reading at that moment; hold: you set the height by hand, so leave it alone
function startHead(first) { // just entered, or recentred
  eyesWere = !first && H.at ? H.steady + opt.floor : 0; fresh = true; how = null; hold = fixed = asked = false; H.ok = H.fresh = false; H.real = H.n = H.at = H.wins = H.over = 0; if (first) panelAt = performance.now() + 4000;
}
function readHead() {
  const now = performance.now(); if (H.ok && now - H.last < 90) return; H.last = now;
  const sp = renderer.xr.getReferenceSpace(), p = sp && renderer.xr.getFrame()?.getViewerPose(sp); if (!p || p.emulatedPosition) { H.ok = false; H.n = 0; return; }
  const y = p.transform.position.y, q = p.transform.orientation; H.ok = true; H.y = y; H.up = 1 - 2 * (q.x * q.x + q.z * q.z) > .7; if (!H.real++ && panelAt) panelAt = now + 900;
  if (!H.up) { H.n = 0; return; } if (H.n && Math.max(H.hi, y) - Math.min(H.lo, y) > .05) H.n = 0;
  if (!H.n) { H.t0 = now; H.sum = 0; H.lo = H.hi = y; } H.n++; H.sum += y; H.lo = Math.min(H.lo, y); H.hi = Math.max(H.hi, y);
  if (now - H.t0 >= 700 && H.n > 2) { H.steady = H.sum / H.n; H.at = now; H.n = 0; H.wins++; H.fresh = true; }
}
function setFloor(v, then) { // move the view to a new floor behind a blink; an open panel comes along
  blink(() => { const was = seatLift(); opt.floor = Math.round(v * 100) / 100 + 0; raise = 0; store.set('opt2', opt); if (mode === 'walk') { rig.position.y = pos.y + seatLift(); rig.updateMatrixWorld(true); } if (vrPanel.visible) vrPanel.position.y += seatLift() - was; then?.(); });
}
function heightStep(dt) { // notice sitting down and standing up, and change the view behind a blink
  if (!H.at) return; const stand = eyeFor('stand'), mid = (stand + eyeFor('sit')) / 2, h = headLocal(), sat = h < mid - (raise ? 0 : .08) && h > .6, want = opt.height === 'raise' && sat, now = performance.now(); if (want === raise > 0) { seatedFor = 0; return; } seatedFor ||= now;
  if (now - seatedFor > (want ? 700 : 250)) { seatedFor = 0; const to = want ? Math.min(.6, stand - h) : 0; blink(() => { raise = to; seatRig(); }); }
}
function checkFloor() { // after each steady reading: if you are clearly floating, put your feet back on the floor
  if (!H.fresh) return; H.fresh = false; const e = H.steady + opt.floor, high = e > tooHigh() && !hold && !opt.high; H.over = high ? H.over + 1 : 0;
  if (high && (H.over > 1 || H.wins === 1)) { fixed = true; how = null; asked = false; eyesWere = 0; setFloor(eyeFor('stand') - H.steady, () => { if (panel?.again) panel.again(true); else { vrToast('You were floating, so your feet are back on the floor.'); sayT = 6; } }); }
  else if (eyesWere) { const moved = Math.abs(e - eyesWere) > .15; eyesWere = 0; if (moved && !panel) heightPanel(); } // the headset's floor moved when it was recentred: ask
  if (panel?.again) { if (Math.abs(vrPanel.position.y + .12 - headPos().y) > .35) { vrPanel.visible = false; panel.again(true); } else if (panel.line() !== panel.blocks[0][1]) panel.again(true); }
}
function heightLine() {
  if (asked) return 'Put the headset on, look straight ahead, then press again.';
  if (how) return `All set. Your eyes are ${feet(headLocal())} above the floor.`;
  if (!H.at) return 'Look straight ahead and hold still for a moment.';
  if (fixed) return 'You were floating, so your feet are back on the floor. If it still looks off, press the button that fits you.';
  const e = H.steady + opt.floor, s = Math.abs(e - eyeFor('stand')), t = Math.abs(e - eyeFor('sit')), g = Math.min(s, t) > .15 ? '' : s < t ? 'standing' : 'sitting';
  return g ? `It looks like you’re ${g}. If the floor looks wrong, check your height and press the button that fits.` : 'Set how tall you are, then press the button that fits. That puts the floor in the right place.';
}
const eyeLine = () => how || asked || !H.at ? heightLine() : `Your eyes are ${feet(headLocal())} above the floor right now. ${hold ? 'Standing, that should be about 4 inches less than how tall you are.' : heightLine()}`;
const again = () => panel?.again?.(true);
function showAgain(p, keep) { if (keep === true) { panel = p; drawVR(true); } else openPanel(p); }
function sayHow(v) { // one press: you told us how you are, so the floor can be worked out
  const y = H.at && performance.now() - H.at < 3000 && Math.abs(H.y - H.steady) < .1 ? H.steady : H.y, f = eyeFor(v) - y;
  if (!H.ok || (!H.up || f > .5) && !asked) { asked = true; again(); return; } // in your hands, or lying on a table
  how = v; howY = y; asked = fixed = hold = false; opt.high = false; opt.tall = tallIn(); setFloor(f, again);
}
function setTall(d) { opt.tall = Math.max(48, Math.min(84, tallIn() + d)); store.set('opt2', opt); if (how) setFloor(eyeFor(how) - howY, again); else again(); }
const heightGroups = () => [[`How tall are you? ${Math.floor(tallIn() / 12)} ft ${tallIn() % 12} in`, [['     −     ', () => setTall(-1)], ['     +     ', () => setTall(1)]]],
  ['How are you right now?', [['   I’m standing   ', () => sayHow('stand'), how === 'stand'], ['   I’m sitting   ', () => sayHow('sit'), how === 'sit']]]];
function heightPanel(keep) {
  const by = f => () => { hold = true; how = null; asked = fixed = false; const v = f(); opt.high = v > opt.floor && headLocal() + v - opt.floor > tooHigh(); setFloor(v, again); }, nudge = d => by(() => Math.max(-1.5, Math.min(1.5, opt.floor + d)));
  const sit = v => () => { opt.height = v; setFloor(opt.floor, again); };
  showAgain({ title: 'Your height', line: eyeLine, again: heightPanel, blocks: [['', eyeLine()]], groups: [...heightGroups(),
    ['Floor looks too far away or too close?', [['Lower me', nudge(-.05)], ['Raise me', nudge(.05)], ['Reset', by(() => 0)]]],
    ['When I sit', [['Keep my real height', sit('real'), opt.height !== 'raise'], ['Raise me to standing', sit('raise'), opt.height === 'raise']]]], buttons: [['   Done   ', () => closePanel()]] }, keep);
}
function buzz(h, s, ms) { const a = h.src?.gamepad?.hapticActuators?.[0]; a?.pulse?.(s, ms); }
function aimArc(h) {
  const p = h.c.getWorldPosition(V()), v = V().set(0, 0, -1).applyQuaternion(h.c.getWorldQuaternion(new THREE.Quaternion())).multiplyScalar(6.5), P = [p.clone()]; aim = null;
  for (let n = 0; n < 40; n++) {
    const q = p.clone().addScaledVector(v, .035); v.y -= 9.8 * .035; if (segBlocked(p, q)) break;
    const s = surfaces(q.x, q.z).filter(y => y <= p.y && y >= q.y).sort((x, y) => y - x)[0];
    if (s !== undefined && v.y < 0) { const t = V().set(q.x, 0, q.z); push(t, s); const g = ground(t.x, t.z, s, .1, .1); if (g !== null && Math.hypot(t.x - q.x, t.z - q.z) < .5) aim = V().set(t.x, g, t.z); P.push(V().set(q.x, s, q.z)); break; }
    p.copy(q); P.push(q);
  }
  const m = new THREE.Matrix4(), e = headPos(); for (let k = 0; k < ARCN; k++) { const t = (k + 1) / ARCN * (P.length - 1), a = P[Math.floor(t)], b = P[Math.min(P.length - 1, Math.ceil(t))], q = a.clone().lerp(b, t % 1); m.makeScale(1, 1, 1).multiplyScalar(Math.max(.35, e.distanceTo(q) * .42)); m.setPosition(q); arc.setMatrixAt(k, m); }
  arc.instanceMatrix.needsUpdate = true; arc.visible = true; arc.material.color.set(aim ? 0x3dff8f : 0xff5a4a); mark.visible = !!aim; if (aim) mark.position.copy(aim).setY(aim.y + .02); setBeam(h, 0, false);
}
function segBlocked(a, b) { const y = (a.y + b.y) / 2; return solids.some(s => { if (s.off || y < s.y0 || y > s.y1) return false; const d = (x1, z1, x2, z2, x3, z3) => (x2 - x1) * (z3 - z1) - (z2 - z1) * (x3 - x1); return d(a.x, a.z, b.x, b.z, s.x1, s.z1) * d(a.x, a.z, b.x, b.z, s.x2, s.z2) < 0 && d(s.x1, s.z1, s.x2, s.z2, a.x, a.z) * d(s.x1, s.z1, s.x2, s.z2, b.x, b.z) < 0; }); }
const TM = new THREE.Matrix4();
function setRay(h) { TM.identity().extractRotation(h.c.matrixWorld); ray.ray.origin.setFromMatrixPosition(h.c.matrixWorld); ray.ray.direction.set(0, 0, -1).applyMatrix4(TM); }
function panelHit() { if (!vrPanel.visible) return null; ray.far = 4; const h = ray.intersectObject(vrPanel, false)[0]; return h ? { x: h.uv.x * 1024, y: (1 - h.uv.y) * 1024, d: h.distance } : null; }
function glove_(h, dt, gp) { // ease the fingers toward what the buttons say
  const m = h.glove.morphTargetInfluences; if (!m) return; const g = gp?.buttons[1]?.value || 0, t = gp?.buttons[0]?.value || 0, k = Math.min(1, dt * 18), a = h.item || h.pull ? .62 : g, b_ = h.item || h.pull ? .6 : Math.max(t, g > .5 && !t ? 0 : 0); m[0] += (a - m[0]) * k; m[1] += (b_ - m[1]) * k;
}
const QP = new THREE.Quaternion(), reachV = new THREE.Vector3();
function poke(h, tip, dt) { // touch things: press switches and piano keys, push loose objects, shake what you hold
  const q = h.g.getWorldQuaternion(new THREE.Quaternion()); if (h.q0) { QP.copy(q).multiply(h.q0.clone().invert()); const a = 2 * Math.acos(Math.min(1, Math.abs(QP.w))), s = Math.sign(QP.w) / Math.max(1e-4, Math.sqrt(1 - QP.w * QP.w)); (h.spin ??= V()).lerp(V().set(QP.x, QP.y, QP.z).multiplyScalar(s * a / Math.max(dt, .005)), .35); } h.q0 = q;
  if (h.item) { const v = h.vel; h.shake = (h.shake || 0) - dt; if (h.v0 && v.length() > .7 && v.dot(h.v0) < 0 && h.shake < 0 && act.actOf(h.item) === 'rattle') { h.shake = .1; sfx('rattle', tip, Math.min(1, v.length() * .5)); buzz(h, .3, 20); } h.v0 = v.clone(); return; }
  const k = act.list.piano.keys(tip); if (k >= 0 && k !== h.key) { act.list.piano.play(k); buzz(h, .35, 18); } h.key = k;
  let on = null; for (const g of act.list) if (g.touch && g.node.visible) { const p = g.node.worldToLocal(tip.clone()); if (g.pad) p.sub(g.pad.position); if (Math.abs(p.x) < g.size[0] / 2 && Math.abs(p.y) < g.size[1] / 2 && Math.abs(p.z) < g.size[2] / 2) { on = g; break; } }
  if (on && on !== h.on) { on.use(tip); buzz(h, .6, 30); } h.on = on;
  const sp = h.vel.length(), fist = h.src?.gamepad?.buttons[1]?.pressed; // a fist or a swipe pushes things; a reaching hand doesn't
  if (sp > (fist ? .35 : 1.3)) for (const o of items) { if (o.ev || o.held || o.falling || o.p.fixed || o.level !== lvl()) continue; const c = o.node.position; if (Math.abs(c.x - tip.x) > .4 || Math.abs(c.z - tip.z) > .4) continue; const s = o.p.size, d = Math.hypot(c.x - tip.x, c.z - tip.z); if (d < (s[0] + s[2]) / 4 + .03 && tip.y > c.y - .02 && tip.y < c.y + s[1] + .03) { act.knock(o, h.vel.clone().multiplyScalar(.75).clampLength(0, 3)); sfx('thump', c, .35); buzz(h, .35, 20); } }
}
let fresh = true;
function vrStep(dt) {
  const head = headPos(); let mvx = 0, mvz = 0;
  if (mode !== 'walk') wallDark = 0;
  if (mode === 'walk') { // physical steps count, unless they go through a wall
    const dx = head.x - pos.x, dz = head.z - pos.z; const m = Math.hypot(dx, dz);
    readHead(); heightStep(dt); checkFloor(); if (panelAt && performance.now() > panelAt) { panelAt = 0; comfortPanel(); }
    if (fresh || m > 1.6) { if (fresh) { raise = 0; fresh = H.real < 2; } seatRig(); wallDark = 0; } // just entered or recentred: stay put until the headset really knows where your head is
    else if (m > .002) { walk(dx, dz); // the room never moves because of a real step or lean; leaning into a wall goes dark instead
      const rx = head.x - pos.x, rz = head.z - pos.z, rest = Math.hypot(rx, rz);
      if (rest > .45 && !segBlocked(pos, V().set(head.x, pos.y + 1, head.z))) { const q = V().set(head.x, 0, head.z); push(q, pos.y); const g = ground(q.x, q.z, pos.y); if (g !== null && Math.hypot(q.x - head.x, q.z - head.z) < .05) { pos.set(q.x, g, q.z); } } }
    const in_ = Math.hypot(head.x - pos.x, head.z - pos.z) > .1 && segBlocked(V().set(pos.x, pos.y + 1, pos.z), V().set(head.x, pos.y + 1, head.z)); wallDark += ((in_ ? .97 : 0) - wallDark) * Math.min(1, dt * 12);
  }
  { const r = real && mode === 'walk' && !zoneNow() ? ROOMS.indexOf(roomAt(pos.x, pos.z, pos.y)) : -1; handEnv.frame = renderer.xr.getFrame(); handEnv.space = renderer.xr.getReferenceSpace(); handEnv.ps3 = opt.look === 'ps3'; handEnv.room = r >= 0 ? real.roomL[r] : 1; handEnv.indoors = r >= 0; }
  for (const h of hands) {
    lifelike.update(h, dt, handEnv); h.reach = false;
    if (!h.src) continue; const gp = h.src.gamepad, w = h.was, b = i => !!gp?.buttons[i]?.pressed, down = i => b(i) && !w[i], upb = i => !b(i) && w[i];
    const ax = gp?.axes.length > 2 ? gp.axes[2] : gp?.axes[0] || 0, ay = gp?.axes.length > 2 ? gp.axes[3] : gp?.axes[1] || 0;
    const wp = h.g.getWorldPosition(V()); h.vel.lerp(wp.clone().sub(h.last).divideScalar(Math.max(dt, .005)), .35); h.last.copy(wp);
    setRay(h); const ph = panelHit();
    if (down(0) && ph) { const k = hot.find(q => ph.x > q[0] && ph.x < q[0] + q[2] && ph.y > q[1] && ph.y < q[1] + q[3]); if (k) { buzz(h, .4, 25); k[4](); } }
    else if (mode === 'map') { if (mapHand(h, gp, down, dt, ax, ay)) { w[0] = true; break; }
    } else {
      const G = glove_(h, dt, gp), tip = h.g.localToWorld(V().set(0, -.03, -.1));
      if (h.pull) { const o = h.pull; if (b(1)) { const t = act.pull(o, wp); if (Math.abs(t - o.t) > .04) buzz(h, .12, 10); o.t = o.goal = t; setBeam(h, 0, false); for (let i = 0; i < 6; i++) w[i] = b(i); continue; } if (act.ungrip(o, h)) { o.goal = o.t0; use(o); } }
      poke(h, tip, dt);
      for (const q of act.list) if (q.touch && q.node.visible && q.node.getWorldPosition(reachV).distanceTo(tip) < .3) { h.reach = true; break; }
      const near = !h.item && items.filter(o => !o.held && !o.p.fixed && (o.p.onDoor || Math.abs(o.node.position.x - wp.x) < .25 && Math.abs(o.node.position.z - wp.z) < .25)).map(o => [o, o.node.getWorldPosition(V()).distanceTo(wp)]).filter(q => q[1] < .2).sort((x, y) => x[1] - y[1])[0];
      const hit = h.item ? null : near ? { o: near[0], d: 0 } : pick(2.6); const t = hit?.o || null;
      if (t && (near || hit.d < .7)) h.reach = true;
      if (t !== h.hover) { h.hover = t; if (t) { buzz(h, .15, 15); vrToast(t.label + (t.kind === 'item' && act.actOf(t) ? ': grab, then trigger' : '')); toast.visible = true; sayT = 1.2; } }
      const overBtn = ph && hot.some(q => ph.x > q[0] && ph.x < q[0] + q[2] && ph.y > q[1] && ph.y < q[1] + q[3]); setBeam(h, ph ? ph.d : h.item || aimHand === h ? 0 : t ? Math.max(.06, hit.d) : 1.5, overBtn || !!t);
      if (down(1) && t) { if (t.kind === 'item') { if (t.p.fixed) inspect(t); else { lift(t, h); buzz(h, .5, 40); h.rel = null; } } else if (t.kind !== 'gadget' && !t.d?.fixed && hit.d < .55) { if (t.t < .02 && t.kind !== 'drawer') sfx(t.kind === 'cup' ? 'cupboard' : 'doorOpen', spotOf(t), true); if (t.d) t.d.solid.off = true; act.grip(t, h, wp); buzz(h, .5, 30); } else use(t, hit.p); }
      if (upb(1) && h.item) { const a = h.vel.clone().clampLength(0, 6); release(h.item, a, (h.spin || V()).clone().clampLength(0, 14)); }
      if (down(0)) { if (h.item) { if (act.act(h.item)) buzz(h, .5, 40); else inspect(h.item); } else if (t && t.kind !== 'item') { use(t, hit.p); buzz(h, .4, 30); } else if (t) { inspect(t); } }
      const jumper = h.side === 'right' || opt.comfort === 'high';
      if (!jumper) { if (Math.hypot(ax, ay) > .15) { mvx += ax; mvz += ay; } }
      else {
        if (vrPanel.visible && Math.abs(ay) > .3) { scrollY = Math.max(0, Math.min(scrollMax, scrollY + ay * dt * 900)); drawVR(true); }
        else if (!aimHand && ay < -.6 && Math.abs(ax) < .5) aimHand = h;
        if (aimHand === h) { aimArc(h); if (ay > -.25) { aimHand = null; arc.visible = mark.visible = false; if (aim) { const to = aim.clone(); blink(() => { pos.copy(to); seatRig(); }); buzz(h, .4, 30); } } }
        else if (opt.turn === 'smooth' && opt.comfort !== 'high') { if (Math.abs(ax) > .2) { turnRig(-ax * dt * 1.5); gliding = 1; } }
        else { if (Math.abs(ax) > .65 && !h.snap) { h.snap = true; const k = -Math.sign(ax) * Math.PI / 6; opt.comfort === 'off' ? turnRig(k) : blink(() => turnRig(k)); } if (Math.abs(ax) < .3) h.snap = false; }
      }
    }
    if (h.side === 'right') { if (down(4) && mode !== 'map') setTorch(!torchOn); if (down(5)) { const v = mode !== 'map'; blink(() => setMap(v)); } }
    if (h.side === 'left' && mode !== 'map') { if (down(4)) panel ? closePanel() : bookPanel(); if (down(5)) panel ? closePanel() : optPanel(); }
    for (let i = 0; i < 6; i++) w[i] = b(i);
  }
  if (mode === 'walk') {
    if (mvx || mvz) { const y = headYaw(), m = Math.hypot(mvx, mvz), s = (opt.comfort === 'some' ? 1.3 : 1.7) * dt / m * Math.min(1, m), was = pos.clone(); walk((mvx * Math.cos(y) + mvz * Math.sin(y)) * s, (-mvx * Math.sin(y) + mvz * Math.cos(y)) * s); rig.position.x += pos.x - was.x; rig.position.z += pos.z - was.z; gliding = 1; }
    const ty = pos.y + seatLift(); rig.position.y += (ty - rig.position.y) * (Math.abs(ty - rig.position.y) > .6 ? 1 : Math.min(1, dt * 10)); rig.updateMatrixWorld(true); // stairs rise smoothly
    for (const h of hands) if (h.item) { const o = h.item, gp = h.g.getWorldPosition(V()), gq = h.g.getWorldQuaternion(new THREE.Quaternion()); if (!h.rel) h.rel = gq.clone().invert().multiply(o.node.quaternion); o.node.quaternion.copy(gq).multiply(h.rel); o.node.position.copy(gp).add(V().set(0, -o.p.size[1] / 2, 0).applyQuaternion(o.node.quaternion)); }
  }
  if (mode === 'map' && mapFrom) { mapGrab(); placeDollhouse(); roomTags.forEach(t => { const on = t.userData.room === mapHover; t.userData.k ??= t.scale.clone(); t.scale.copy(t.userData.k).multiplyScalar((on ? 1.3 : 1) * Math.min(1, 1.6 / Math.sqrt(mv_.zoom))); }); }
  if (vrPanel.visible && vrPanel.position.distanceTo(head) > 2.4) closePanel();
}
function turnRig(a) { const h = headPos(); rig.position.sub(h).applyAxisAngle(new THREE.Vector3(0, 1, 0), a).add(h); rig.rotation.y += a; rig.updateMatrixWorld(true); }

/* ---------- clues ---------- */
let pulseT = 0;
function clues(dt) {
  const head = inVR() ? headPos() : camera.getWorldPosition(V()), dir = headDir(); let nearest = 9;
  for (const o of evItems) {
    const p = o.node.getWorldPosition(V()), d = p.distanceTo(head), look = p.clone().sub(head).normalize().dot(dir), same = Math.abs(p.y - (pos.y + .7)) < 1.9;
    let a = 0;
    if (mode === 'walk' && opt.hints !== 'off' && !found.has(o.p.id) && !o.held && same) {
      nearest = Math.min(nearest, d);
      if (d < 5 && look > .86) a = (opt.hints === 'full' ? .55 : .22) * Math.min(1, (look - .86) / .1) * (torchOn ? 1.6 : 1) * (.65 + .35 * Math.sin(performance.now() / 260));
    }
    { const q = o.glint.parent.worldToLocal(p.clone().setY(p.y + o.p.size[1] / 2).lerp(head, Math.min(.45, .3 / Math.max(.3, d)))); o.glint.position.copy(q); } // float it toward the eye so walls and floors never slice it
    o.glint.visible = o.glint.material.opacity > .01 || a > 0; o.glint.material.opacity += (Math.min(1, a) - o.glint.material.opacity) * Math.min(1, dt * 6);
  }
  const reach = opt.hints === 'full' ? 3.2 : 1.6, k = Math.max(0, 1 - nearest / reach); pulseT -= dt;
  if (k > 0 && pulseT <= 0) { pulseT = 1.15 - .8 * k; const s = .12 + .45 * k; hands.forEach(h => buzz(h, s, 45)); if (!inVR() && opt.hints === 'full') { $('near').style.opacity = .16 + .4 * k; setTimeout(() => $('near').style.opacity = 0, 240); } }
}

/* ---------- main loop ---------- */
const speed = makeSpeed(THREE, renderer, camera);
const timer = new THREE.Timer(); timer.connect(document); let roomName = '';
// other floors are only drawn where you can see them through a stairwell
const STAIRS = { 'Stair landing': [1], 'Front hall': [0, 2], 'Vestibule': [2], 'Boiler room': [1], 'Pantry hall': [0], 'JonBenét’s room': [1], 'South guest room': [1, 3], 'Spiral stair hall': [2], 'West hall': [2], 'Upstairs hall': [1, 3], 'Stair passage': [1, 3], 'Laundry landing': [1, 3], 'West passage': [1, 3], 'Parents’ bedroom': [2], 'Upper landing': [2] };
const CAMQ = new THREE.Quaternion();
const slots = [0, 1, 2, 3].map(() => ({ i: -1, w: 0 })); let lampT = 0, best = [];
function lampStep(dt) { // hand the four glint slots to the nearest, brightest lamps, fading so nothing pops
  const L = real.lamps; if ((lampT -= dt) < 0) { lampT = .2; const e = inVR() ? headPos() : camera.position; best = L.map((q, i) => [q[4] / (.6 + (q[1] - e.x) ** 2 + (-q[2] - e.z) ** 2 + (LEVEL[q[0]] + q[3] - e.y) ** 2), i]).filter(q => L[q[1]][0] === lvl()).sort((a, b) => b[0] - a[0]).slice(0, 4).map(q => q[1]); }
  slots.forEach((s, k) => { const keep = best.includes(s.i); s.w += ((keep ? 1 : 0) - s.w) * Math.min(1, dt * 5); if (!keep && s.w < .03) { const n = best.find(i => !slots.some(q => q.i === i)); s.i = n ?? -1; s.w = 0; if (n !== undefined) { const q = L[n]; real.uLamp.value[k].set(q[1], LEVEL[q[0]] + q[3], -q[2]); } }
    const q = L[s.i], c = q?.[6] || [1, .72, .44]; q ? real.uLampI.value[k].set(...c).multiplyScalar(s.w * lampRoom(s.i) * q[4] * 1.5) : real.uLampI.value[k].set(0, 0, 0); });
}
const lampRoom = i => { const q = real.lamps[i], r = q.room ??= ROOMS.indexOf(roomAt(q[1], -q[2], LEVEL[q[0]] + .1)); return r >= 0 ? real.roomL[r] : 1; };
let paceN = 0, paceT = 0, paceLast = 0, paceGood = 0; // watch the headset's real pace: a steady picture matters more than a sharp one
// Sharpness inside a visit: if frames are being missed the drawn area shrinks a step, and it grows back only after a long smooth spell, never to a step that failed, so it can't swing to and fro.
let vs = 1, vsTop = 1, vsN = 0, vsT = 0, vsGood = 0, vsFrom = 0, vsTries = 0;
function sharpStep(d) {
  vsN++; vsT += d; if (vsN < 216) return; const ms = vsT / vsN; vsN = vsT = 0; let to = vs;
  if (ms > 15.4) { vsGood = 0; if (vsTries >= 2 && ms > vsFrom - .4) { to = vsTop = 1; vsTries = 99; } /* smaller didn't help, so the picture size isn't the trouble: put it back */ else if (vsTries < 99 && vs > .8) { if (!vsTries) vsFrom = ms; vsTries++; vsTop = vs - .1; to = vs - .1; } }
  else if (ms < 14.3 && vs < vsTop - .01 && ++vsGood >= 20) { vsGood = 0; to = vs + .1; }
  if (to === vs) return; vs = to; const sp = renderer.xr.getReferenceSpace(), pose = sp && renderer.xr.getFrame()?.getViewerPose(sp); for (const v of pose?.views || []) v.requestViewportScale?.(vs);
}
function paceStep() {
  const t = performance.now(), d = t - paceLast; paceLast = t; if (d > 200 || mode !== 'walk') return; paceN++; paceT += d; sharpStep(d);
  if (paceN >= 360) { const ms = paceT / paceN; paceN = paceT = 0; if (ms > 15.4) { paceGood = -1e9; if (pace < 3) { pace++; renderer.xr.setFoveation(1); store.set('pace12', pace); store.set('paceCap', pace); } } else if (ms < 14.3 && ++paceGood === 24) { const to = Math.max(pace - 1, store.get('paceCap', 0)); if (to < pace) store.set('pace12', to); } } // two smooth minutes: next visit starts one step sharper, never above a step that failed
}
// draw only the rooms that can be seen from here
const halos = []; // a soft bloom round each lamp, as the eye sees it at night
function addHalos(list) {
  const SIZE = p => Math.min(1.5, .55 + p * .03);
  { const n = 90, P = new Float32Array(n * 3), tx = mx(686), tz = mz(570); for (let k = 0; k < n; k++) { const t = (k + .5) / n, a = k * 2.399 + 1, r = (.66 * (1 - t) ** .9 + .04) * .9; P.set([tx + Math.cos(a) * r, .3 + t ** .9 * 1.72, tz - Math.sin(a) * r], k * 3); }
    const s = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(P, 3)), new THREE.PointsMaterial({ map: GLOW, size: .11, color: new THREE.Color(1, .72, .34), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); s.userData = { level: 1, room: ROOMS.indexOf(roomAt(tx - .5, tz, .1)), base: .95 }; s.renderOrder = 3; world.add(s); halos.push(s); }
  for (const [l, x, y, z, p, r, c] of list) { if (z > 2.1) continue; const ceil = z > 1.9, s = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(...(c || [1, .68, .36])), opacity: 0 }));
    s.position.set(x, LEVEL[l] + z, -y); s.scale.setScalar(SIZE(p) * (ceil ? 1.55 : 1.35)); s.userData = { level: l, room: ROOMS.indexOf(roomAt(x, -y, LEVEL[l] + .1)), base: c && c[1] < .5 ? .5 : ceil ? .3 : .38, fire: !!(c && c[1] < .5) }; s.renderOrder = 3; world.add(s); halos.push(s); }
}
let haloMesh = null; const HQ = new THREE.Vector4();
function drawHalos() { // every soft glow in one draw instead of one each; same picture, same blending
  if (!haloMesh) { const list = halos.filter(h => h.isSprite);
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv); for (const k of ['at', 'tint']) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(list.length * 4), 4).setUsage(THREE.DynamicDrawUsage));
    haloMesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { map: { value: HALO } }, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'attribute vec4 at, tint; varying vec2 u; varying vec4 c; void main(){ u = uv; c = tint; vec4 m = modelViewMatrix * vec4( at.xyz, 1. ); m.xy += position.xy * at.w * length( modelMatrix[ 0 ].xyz ); gl_Position = projectionMatrix * m; }',
      fragmentShader: 'uniform sampler2D map; varying vec2 u; varying vec4 c; void main(){ gl_FragColor = texture2D( map, u ) * c;\n#include <colorspace_fragment>\n}' })); haloMesh.frustumCulled = false; haloMesh.renderOrder = 3; haloMesh.matrixAutoUpdate = false; world.add(haloMesh); for (const h of list) h.removeFromParent(); drawHalos.list = list; }
  const { at, tint } = haloMesh.geometry.attributes; let n = 0; for (const h of drawHalos.list) { const m = h.material; if (!h.visible || m.opacity < .004) continue; at.setXYZW(n, h.position.x, h.position.y, h.position.z, h.scale.x); tint.setXYZW(n++, m.color.r, m.color.g, m.color.b, m.opacity); }
  haloMesh.geometry.instanceCount = n; haloMesh.visible = n > 0; at.needsUpdate = tint.needsUpdate = true; }
let seenKey = '', seen = new Set(), seenOff = new Set(), outVis = false; // seenOff: rooms on other floors that show through a stairwell
const DW = DOORS.map(d => ({ ...d, i: ROOMS.findIndex(r => r.name === d.room), o: doors.filter(o => o.d.ext).sort((a, b) => Math.hypot(a.d.hinge[0] - d.x, a.d.hinge[2] - d.z) - Math.hypot(b.d.hinge[0] - d.x, b.d.hinge[2] - d.z))[0] }));
const openDoors = () => DW.filter(d => d.o.t > 0 || d.o.goal > 0);
// rooms on the lines of sight from here through an open outside door
function throughDoor(d) {
  const out = new Set([d.i]), px = d.face[1] ? 1 : 0, pz = d.face[0] ? 1 : 0;
  for (let k = -4; k <= 4; k++) for (const lean of [-.35, 0, .35]) { const gx = d.x + px * k * .115, gz = d.z + pz * k * .115, ox = pos.x + px * lean, oz = pos.z + pz * lean; let vx = gx - ox, vz = gz - oz; const L = Math.hypot(vx, vz) || 1; vx /= L; vz /= L;
    let p = V().set(gx, 1.5, gz); for (let t = .25; t < 22; t += .25) { const q = V().set(gx + vx * t, 1.5, gz + vz * t); if (t > .5 && segBlocked(p, q)) break; const i = ROOMS.indexOf(roomAt(q.x, q.z, .1)); if (i >= 0) out.add(i); p = q; } }
  return [...out];
}
// the outside is drawn when you're in it, or when an open door shows it
function seeOut() { if (!real?.out) return; const zn = zoneNow(), vis = mode === 'walk' && (!!zn || lvl() === 1 && openDoors().some(d => seen.has(d.i))); if (vis !== outVis) { outVis = vis; seenKey = ''; } real.out.visible = vis; if (vis) { const w = new Set(zn ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : openDoors().filter(d => seen.has(d.i)).flatMap(d => d.room === 'Vestibule' ? [0, 4, 5, 6, 7] : d.room === 'Pantry hall' ? [0, 1, 4, 5, 6, 8] : [2, 3, 7, 8, 9])); for (const m of real.out.userData.parts) m.visible = w.has(m.userData.sector); } if (vis) { const sky = real.out.userData.sky; sky.position.set(pos.x, 0, pos.z); sky.updateMatrixWorld(true); } scene.background = vis ? NIGHTSKY : NIGHT; }
function seeRooms(l, also) {
  const near = [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4]].map(([a, b]) => ROOMS.indexOf(roomAt(pos.x + a, pos.z + b, pos.y))).filter(i => i >= 0), cell = l + '_' + Math.round(pos.x * 2) + '_' + Math.round(pos.z * 2), key = cell + '|' + near + '|' + also + openDoors().map(d => d.room) + (Math.abs(pos.y - LEVEL[l]) > .25);
  if (key === seenKey) return; seenKey = key; seen = new Set([...near, ...(real.cells[cell] || near.flatMap(i => real.pvs[i]))]); halos.forEach(h => { h.visible = h.userData.level === 'out' ? !!outVis : h.userData.level === l && (h.userData.room < 0 || seen.has(h.userData.room)); });
  const zn = zoneNow(); if (zn) seen = new Set(openDoors().filter(d => Math.hypot(d.x - pos.x, d.z - pos.z) < 15 && (pos.x - d.x) * d.face[0] + (pos.z - d.z) * d.face[1] > -.6).flatMap(throughDoor));
  for (const o of doors) { o.rooms ??= [-1, 1].map(s => { const d = o.d, c = Math.cos(d.ang), n = Math.sin(d.ang), a = [d.hinge[0] + c * d.W / 2 - n * .45 * s, d.hinge[2] - n * d.W / 2 - c * .45 * s]; return ROOMS.indexOf(roomAt(a[0], a[1], LEVEL[d.level] + .1)); }); }
  if (zn) halos.forEach(h => { h.visible = h.userData.level === 'out' || h.userData.level === 1 && seen.has(h.userData.room); });
  const spots = [pos, ...[...seen].filter(i => STAIRS[ROOMS[i].name] && Math.hypot(ROOMS[i].spot.x - pos.x, ROOMS[i].spot.z - pos.z) < 11).map(i => ROOMS[i].spot)];
  seenOff = new Set(); const climbing = Math.abs(pos.y - LEVEL[l]) > .25; // from a level floor only the stairwell itself shows; on the stairs you can look into the rooms around it
  for (const i of [l, ...also]) { const well = new Set(ROOMS.flatMap((r, k) => r.level === i && STAIRS[r.name]?.includes(l) ? climbing ? [k, ...real.pvs[k]] : [k] : [])); if (i !== l) well.forEach(k => seenOff.add(k));
    for (const m of real.parts[i]) { const u = m.userData; m.renderOrder = m.material.alphaTest ? -1 : near.includes(u.room) ? u.r[1] === 'L' ? -6 : -7 : (i !== l ? -3 : -5) + (u.r[1] === 'L' ? 0 : 1); /* this room first, then the walls of the others: what they hide is never coloured in */ m.visible = zn ? i === 1 && seen.has(u.room) : i === l ? u.room < 0 || seen.has(u.room) : (u.room < 0 || well.has(u.room)) && spots.some(s => Math.abs(u.cx - s.x) < u.hx + 4.5 && Math.abs(u.cz - s.z) < u.hz + 4.5); } }
  const shows = i => i >= 0 && (seen.has(i) || seenOff.has(i)); // doors and drawers go with their rooms
  for (const o of doors) o.node.visible = o.d.ext || o.rooms.some(shows) || !zn && o.rooms.every(i => i < 0);
  for (const o of drawers) { o.rooms ??= [0, .45].map(k => ROOMS.indexOf(roomAt(o.s.x + o.s.dir[0] * k, o.s.z + o.s.dir[1] * k, LEVEL[o.s.level] + .1))); o.node.visible = o.rooms.some(shows) || !zn && o.rooms.every(i => i < 0); }
}
function frame() { window.__fs = performance.now();
  timer.update(); const dt = Math.min(Math.max(timer.getDelta(), 0), .05);
  for (const o of doors) { const t = o.grip ? o.t : o.goal, was = o.t; if (o.t !== t) o.t = Math.abs(t - o.t) < .004 ? t : o.t + Math.sign(t - o.t) * Math.min(Math.abs(t - o.t), dt * 2.2); if (o.grip || o.t !== was || o.shown !== o.t) { o.node.rotation.y = o.t * o.swing; if (o.t === 0 && o.shown > 0 && !o.grip) { o.d.solid.off = false; sfx('doorShut', spotOf(o)); } o.shown = o.grip && o.t === 0 ? .001 : o.t; } }
  for (const o of drawers) { const t = o.grip ? o.t : o.goal; o.t += Math.sign(t - o.t) * Math.min(Math.abs(t - o.t), dt * 2.6); o.at ??= 0; if (o.t !== o.at) { const m = (o.t - o.at) * o.s.d * .75; o.at = o.t; o.node.position.x += o.s.dir[0] * m; o.node.position.z += o.s.dir[1] * m; } }
  for (const o of items) { if (o.falling && act.fall(o, dt, items) === 'lost') restore(o); if (o.spin > .02) { o.node.rotateY(o.spin * dt); o.spin *= Math.exp(-dt * .7); } }
  act.step(dt);
  if (inVR()) { paceStep(); vrStep(dt); comfortStep(dt); } else flatStep(dt);
  clues(dt); soundStep(); arrival.step(dt);
  if (sayT > 0 && (sayT -= dt) <= 0) { $('say').hidden = true; toast.visible = false; }
  if (mode !== 'walk') seeOut();
  if (mode === 'walk') { const zn = zoneNow(), r = zn || roomAt(pos.x, pos.z, pos.y), n = r ? r.name : ''; if (n && n !== roomName) { roomName = n; if (!real) light(); if (real) { const i = ROOMS.indexOf(r); if (zn) { real.setEnv(real.outEnv); real.setRoom(-1); } else { real.setEnv(real.envs[i]); real.setRoom(i, LEVEL[r.level], WALL_H[r.level]); } } $('where').textContent = n; const s = document.createElement('span'); s.textContent = zn ? 'Outside, 1996' : LEVEL_NAMES[lvl()]; $('where').append(s); if (n === 'Storage cellar') say('JonBenét was found in this room.', 5); }
    const l = lvl(); const also = zn ? [] : !real ? STAIRS[roomName] || [] : [...new Set([...(STAIRS[roomName] || []), ...[...seen].flatMap(i => ROOMS[i].level === l ? STAIRS[ROOMS[i].name] || [] : [])])]; floors.forEach((f, i) => { f.visible = i === l || also.includes(i);
    });
    if (real) { seeRooms(l, also); seeOut(); } }
  for (const o of items) { const q = o.node.position; if (o.seenAt !== q.x + q.z) { o.seenAt = q.x + q.z; o.room = o.p.onDoor ? ROOMS.findIndex(r => r.name === 'Boiler room') : ROOMS.indexOf(roomAt(q.x, q.z, LEVEL[o.level ?? o.p.level] + .1)); o.node.traverse(m => { if (m.isMesh) { m.userData.room = o.room; if (real && m.userData.r) real.assign(m); } }); } o.node.visible = o.p.onDoor || mode !== 'walk' || !!o.held || o.falling || (!real || o.room < 0 || seen.has(o.room) || seenOff.has(o.room)) && Math.hypot(q.x - pos.x, q.z - pos.z) < (o.ev ? 9 : 6.5); }
  if (real && mode === 'walk') lampStep(dt);
  { const k = { on: 1, dim: .4, off: 0 }[opt.lights] * (mode === 'map' ? 0 : 1), t = performance.now() / 1000; for (const h of halos) if (h.visible) h.material.opacity = h.userData.base * (h.userData.level === 'out' ? mode === 'map' ? 0 : 1 : k) * (real && h.userData.room >= 0 && !h.isPoints && !h.userData.fire ? real.roomL[h.userData.room] : 1) * (h.userData.fire ? +act.list.fire.lit() : h.isPoints ? act.list.tree(t) : 1) * (h.userData.fire ? .8 + .13 * Math.sin(t * 9.1) + .09 * Math.sin(t * 23.7) : 1); }
  if (real) { drawHalos(); real.cull.tight = mode === 'walk'; } if (inVR() && camera.near < .05) camera.near = .05; // steadier depth in the headset
  if (mode !== 'walk') world.matrixAutoUpdate = true; else if (world.matrixAutoUpdate) { world.updateMatrix(); world.matrixAutoUpdate = false; } // only the map moves the house
  renderer.render(scene, camera);
  speed(opt.speed === 'on');
}
function flatStep(dt) {
  if (mode === 'walk' && !panel) {
    let x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, z = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y; const m = Math.hypot(x, z);
    if (m > .08) { const s = (keys.ShiftLeft ? 3.4 : 2.1) * dt * Math.min(1, m) / m; walk((x * Math.cos(yaw) + z * Math.sin(yaw)) * s, (-x * Math.sin(yaw) + z * Math.cos(yaw)) * s); }
  }
  eye += (pos.y - eye) * Math.min(1, dt * 12);
  const P = V().set(pos.x, eye + 1.6, pos.z), Q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, 'YXZ'));
  const goal = mode === 'map' ? 1 : 0, spd = matchMedia('(prefers-reduced-motion:reduce)').matches ? 9 : 1.7; mapT += Math.sign(goal - mapT) * Math.min(Math.abs(goal - mapT), dt * spd);
  if (mapT > 0) {
    const e = mapT * mapT * (3 - 2 * mapT), tall = innerHeight > innerWidth, H = (tall ? 21 * Math.min(1.75, .74 * innerHeight / innerWidth) : 21) * mapZoom, y = LEVEL[mapFloor];
    // on a tall screen turn the plan so its long side runs up the display
    const M = tall ? V().set(mapPan.y + H * .22, y + H, -mapPan.x) : V().set(mapPan.x, y + H, mapPan.y + H * .28), T = tall ? V().set(mapPan.y, y, -mapPan.x) : V().set(mapPan.x, y, mapPan.y);
    const mq = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(M, T, tall ? new THREE.Vector3(-1, 0, 0) : new THREE.Vector3(0, 0, -1)));
    P.lerp(M, e); Q.slerp(mq, e);
  }
  camera.position.copy(P); camera.quaternion.copy(Q); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); camera.updateMatrixWorld(true);
  if (hand.item) { const o = hand.item, s = Math.max(...o.p.size), d = Math.min(.95, Math.max(.32, s * 1.9)); const k = .3, c = V().set(0, -.02, -d * k).applyQuaternion(Q).add(P); // small and close: looks the same size, never clips into walls
    o.node.scale.setScalar(k); o.node.quaternion.copy(Q).multiply(hand.q); o.node.position.copy(c).add(V().set(0, -o.p.size[1] * k / 2, 0).applyQuaternion(o.node.quaternion)); }
  if (!touch && mode === 'walk' && !hand.item) { ray.setFromCamera(new THREE.Vector2(0, 0), camera); const h = pick(2.6); $('dot').classList.toggle('on', !!h); }
}
addEventListener('resize', () => { if (inVR()) return; camera.aspect = innerWidth / innerHeight; camera.near = .03; camera.fov = innerHeight > innerWidth ? 78 : 68; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
dispatchEvent(new Event('resize'));

/* ---------- swap the simple model for the baked one ---------- */
const uvBox = g => { const p = g.attributes.position, n = g.attributes.normal, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)) > .5 ? [p.getZ(i), p.getY(i)] : Math.abs(n.getY(i)) > .5 ? [p.getX(i), p.getZ(i)] : [p.getY(i), p.getX(i)]; u[i * 2] = a[0] / .8; u[i * 2 + 1] = a[1] / .8; } g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return g; };
async function upgrade() {
  let failed = false; const bar = $('flat'); bar.disabled = true; bar.textContent = 'Loading the house… 0%';
  try {
    const R = await loadReal(renderer, k => { if (!failed) bar.textContent = `Loading the house… ${Math.round(k * 100)}%`; });
    floors.forEach((f, l) => { f.add(R.floors[l]); f.children.forEach(c => { if (c.isMesh) c.visible = false; }); f.userData.ceil.visible = false; });
    { const p = R.items.get('PANESP') || R.items.get('PANES'); if (p) R.floors.forEach((f, l) => 0) || world.add(p); }
    const swap = (node, id, tweak) => { const m = R.clone(id); if (!m) return false; const old = node.children.find(c => c.isMesh && c.userData.look); if (old) { node.remove(old); active.splice(active.indexOf(old), 1); } const g = new THREE.Group(); g.add(m); tweak?.(g); node.add(g); R.dress(g); g.traverse(o => { o.updateMatrix(); o.matrixAutoUpdate = false; }); return g; };
    for (const o of items) { const g = swap(o.node, o.p.id); if (g) g.traverse(m => { if (m.isMesh) { m.userData.act = o; active.push(m); } }); }
    for (const o of doors) { const g = swap(o.node, !o.d.ext ? 'door' : o.d.hinge[0] > 11 ? 'door-front' : 'door-back', g => { g.scale.set(o.d.W, 1, 1); g.position.y = .01; }); if (g) g.traverse(m => { if (m.isMesh) { m.userData.act = o; active.push(m); } }); }
    for (const o of drawers) { const s = o.s, ang = Math.atan2(s.dir[0], s.dir[1]); const old = o.node.children.find(c => c.isMesh); uvBox(old.geometry); old.geometry.setDrawRange(0, old.geometry.attributes.position.count - 36); old.userData.r = ['wood', 'I', 0]; old.userData.look = false; R.dress(old);
      const m = R.clone('drawer-front'); if (m) { const g = new THREE.Group(); g.add(m); g.scale.set(s.w, s.h / .22, 1); g.rotation.y = ang; g.position.set(s.dir[0] * (s.d / 2 + .012), 0, s.dir[1] * (s.d / 2 + .012)); o.node.add(g); R.dress(g); g.traverse(q => { if (q.isMesh) { q.userData.act = o; active.push(q); } }); } }
    for (const o of items) if (!R.items.has(o.p.id)) o.node.traverse(m => { if (m.isMesh && m.userData.look) { m.userData.r = ['gloss', 'I', 0]; m.userData.look = false; R.dress(m); } });
    act.realize(R); addHalos(R.lamps); if (R.out) { world.add(R.out); R.out.visible = false; for (const [x, y, z, p] of OUTLAMP) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: HALO, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(1, .66, .34), opacity: 0 })); s.position.set(x, z, -y); s.scale.setScalar(p > 40 ? 3.6 : p > 20 ? 2.1 : p > 5 ? 1.4 : .6); s.userData = { level: 'out', room: -1, base: p > 5 ? .5 : .6 }; s.renderOrder = 3; world.add(s); halos.push(s); } } real = R; items.forEach(o => { o.seenAt = null; }); world.updateMatrixWorld(true); applyOpt(); roomName = '';
    const r0 = roomAt(pos.x, pos.z, pos.y); scene.environment = R.env; R.setEnv(R.envs[ROOMS.indexOf(r0)]);
    // get every surface ready now, for the headset's version too, so nothing stutters the first time it comes into view
    { const sky = R.out?.userData.sky.children[0]; if (sky) { sky.renderOrder = 50; sky.material.vertexShader = sky.material.vertexShader.replace('vec4( position, 1. ); }', 'vec4( position, 1. ); gl_Position.z = gl_Position.w * .999999; }'); } } // the sky is drawn last, behind everything, only where it shows
    for (const m of active) if (['cup', 'door', 'drawer'].includes(m.userData.act?.kind)) m.renderOrder = -8; // cupboard fronts and doors stand before everything they hide
    await R.batch(world, scene); // pieces that share a surface are drawn together (real.js)
    squares.length = 0; floors.forEach((f, l) => sortSquares(l)); drawHalos(); if (await navigator.xr?.isSessionSupported?.('immersive-vr').catch(() => false)) { R.setVR(true); await Promise.race([renderer.compileAsync(scene, camera), new Promise(r => setTimeout(r, 20000))]); if (!inVR()) R.setVR(false); }
    bar.disabled = false; bar.textContent = touch ? 'Start on this screen' : 'Start here';
  } catch (e) { failed = true; console.error(e); bar.disabled = false; bar.textContent = 'Start the simple version'; $('how').textContent = 'The detailed house didn’t load, so this is the plain model. Reload to try again.'; }
}
/* ---------- start ---------- */
const arrival = makeArrival({ scene, opt, store, $, pos, boxes, hands, touch, yaw: () => yaw, openPanel, closePanel, goTo, blink: f => inVR() ? blink(f) : f(), settle: () => { eye = pos.y; }, panel: () => panel, mode: () => mode, real: () => real, zone: zoneNow, inVR, headPos, headDir, snd: () => snd, ctx: () => actx, headsetBusy: () => panelAt !== 0,
  pointed: () => hands.filter(q => q.src).map(q => { setRay(q); const p = panelHit(); return p && hot.find(k => p.x > k[0] && p.x < k[0] + k[2] && p.y > k[1] && p.y < k[1] + k[3])?.[4]; }).filter(Boolean) });
function begin() { mode = 'walk'; startSound(); $('start').hidden = true; $('ui').hidden = false; $('stick').hidden = !touch; $('dot').hidden = touch; light(); say(touch ? 'Left thumb walks. Drag to look. Tap almost anything: doors, cupboards, switches, taps, the piano.' : 'WASD to walk, drag to look. Click almost anything: doors, cupboards, switches, taps, the piano.', 5); arrival.begin(); }
$('flat').onclick = begin;
$('how').textContent = touch ? 'Left thumb walks, right thumb looks. Tap doors, drawers and objects. Has sound; change it in Options.' : 'WASD walks, drag looks. Click doors and drawers to open them, click objects to pick them up. M map, F flashlight, N notebook. Has sound and quiet, tense music; change it in Options.';
const quest = /OculusBrowser|Quest/i.test(navigator.userAgent);
const noVR = () => { if (quest) $('how').textContent = 'This page can’t open VR from here. Open the hosted copy of this app directly in the headset’s browser.'; };
if (navigator.xr) navigator.xr.isSessionSupported('immersive-vr').then(async ok => { if (!ok) return noVR(); await ready; $('vr').hidden = false; if (quest) $('how').textContent = 'Push a stick forward to jump, sideways to turn. Grip grabs things and pulls doors, trigger uses them. A light, B map, X notebook, Y options.'; }).catch(noVR); else noVR();
$('vr').onclick = async () => {
  try {
    const s = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'], optionalFeatures: ['bounded-floor', 'hand-tracking'] });
    s.addEventListener('end', () => { endAim(); if (mode === 'map') setMap(false); world.scale.setScalar(1); world.position.set(0, 0, 0); world.rotation.set(0, 0, 0); closePanel(); hands.forEach(h => h.item && release(h.item)); camera.add(torch); torch.position.set(.12, -.12, 0); rig.position.set(0, 0, 0); rig.rotation.set(0, 0, 0); real?.setVR(false); applyOpt(); dispatchEvent(new Event('resize')); });
    real?.setVR(true); begin(); await renderer.xr.setSession(s); rig.rotation.y = Math.PI / 2; startHead(true); vs = vsTop = 1; vsN = vsT = vsGood = vsTries = 0; blinkT = -1; blinkDo = null; try { s.updateTargetFrameRate?.(72)?.catch?.(() => {}); } catch {} // a steady rate matters most
    renderer.xr.getReferenceSpace()?.addEventListener('reset', () => startHead(false));
  } catch (e) { $('how').textContent = 'VR didn’t start: ' + e.message; }
};
applyOpt(); showMapFloor(1); mapFloor = 1; const ready = upgrade();
renderer.setAnimationLoop(frame);
Object.assign(window, { renderer, scene, __t: { inspect, heightPanel, comfortPanel, ready, get real() { return real; }, pos, items, doors, drawers, walk, ground, goTo, ROOMS, setMap, dropInto, evItems, found, opt, applyOpt, setTorch, solids, boxes, push, get mode() { return mode; }, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, set pitch(v) { pitch = v; }, hands, setHands, handStyle, lifelike, world, camera, get snd() { return snd; }, get actx() { return actx; }, get mapView() { return { ...mv_, floor: mapFloor, hover: mapHover?.name, sign: mapSign.visible, hot: signHot.length }; }, act, get decals() { return decals; }, doors, drawers, items, get comfort() { return { dark: wallDark, edge: shadeU.edge.value, blink: shadeU.blink.value, panel: panel?.title }; }, closePanel } });
