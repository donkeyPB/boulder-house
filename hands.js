// Lifelike VR hands. Models: "generic-hand" from WebXR Input Profiles (@webxr-input-profiles/assets 1.0.20, MIT, (c) 2019 Amazon),
// skinned to the 25 WebXR joint names. Skin, nails, creases, glove and cuffs are painted and built here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* ---------- choices for the Options panel ---------- */
export const HAND_TONES = [ // id, label, back of hand, palm, nail
  { id: 'fair', label: 'Fair', skin: 0xe6bba2, palm: 0xeabcaa, nail: 0xe5b0a8 },
  { id: 'light', label: 'Light', skin: 0xd4a182, palm: 0xdfab95, nail: 0xd99a92 },
  { id: 'medium', label: 'Medium', skin: 0xb98263, palm: 0xcb9781, nail: 0xc4867b },
  { id: 'tan', label: 'Brown', skin: 0x8a5a40, palm: 0xb5816a, nail: 0xa56f66 },
  { id: 'deep', label: 'Deep', skin: 0x5a382a, palm: 0x9b6d5b, nail: 0x855750 },
];
export const handStyle = { tone: 'medium', gloves: false };
export function setHands(style) { Object.assign(handStyle, style); }

/* ---------- posing: plain math, no allocation ---------- */
export const FINGERS = ['index-finger', 'middle-finger', 'ring-finger', 'pinky-finger'];
export const NAMES = ['wrist', 'thumb-metacarpal', 'thumb-phalanx-proximal', 'thumb-phalanx-distal', 'thumb-tip',
  ...FINGERS.flatMap(f => [`${f}-metacarpal`, `${f}-phalanx-proximal`, `${f}-phalanx-intermediate`, `${f}-phalanx-distal`, `${f}-tip`])];
const D = Math.PI / 180, X = new THREE.Vector3(1, 0, 0);
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qd = new THREE.Quaternion(), va = new THREE.Vector3(), eu = new THREE.Euler();
// a pose is 15 numbers in degrees: four fingers x (knuckle, middle joint, tip), then thumb base (x, y, z), thumb knuckle, thumb tip
const pose = (i, m, r, l, t) => Float32Array.from([...i, ...m, ...r, ...l, ...t]);
export const POSES = {
  relaxed: pose([12, 18, 8], [18, 26, 12], [22, 30, 14], [24, 30, 14], [6, -6, 7, 4, 6]),
  fist: pose([68, 88, 55], [72, 92, 60], [74, 92, 60], [76, 90, 58], [-10, -16, -21, 30, 56]),
  point: pose([-2, 0, 0], [74, 92, 62], [76, 92, 62], [78, 90, 60], [0, -18, 7, 29, 30]),
  trigger: pose([42, 62, 38], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0, 0, 0]),
  thumbDown: pose([0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [-6, -27, -8, 0, 55]),
  pinch: pose([34, 40, 20], [30, 40, 22], [36, 46, 24], [40, 46, 24], [-9, -34, 0, 10, 4]),
};
// fingers wrapped round something of radius r (metres): each joint bends by the arc its own length covers
export function wrapPose(out, r) {
  const R = r + .01, seg = [[.046, .027, .022], [.05, .032, .022], [.047, .03, .022], [.037, .022, .02]];
  for (let f = 0; f < 4; f++) for (let j = 0; j < 3; j++) out[f * 3 + j] = Math.min([82, 92, 60][j], seg[f][j] / R / D * (j ? 1 : .8));
  const T = [[.015, 11, 1, -19, 55, 65], [.03, -8, -5, -35, 55, 58], [.048, 18, 6, -14, -20, -11]], j = r < T[1][0] ? 0 : 1, k = Math.min(1, Math.max(0, (r - T[j][0]) / (T[j + 1][0] - T[j][0])));
  for (let i = 0; i < 5; i++) out[12 + i] = T[j][i + 1] + (T[j + 1][i + 1] - T[j][i + 1]) * k;
  return out;
}
// bind: {p, q} per name in the wrist's own frame (-z to the fingers, +y out of the back of the hand); writes posed {p, q} into out
export function solve(bind, angles, side, out) {
  const mir = side === 'left' ? -1 : 1;
  out[0].p.copy(bind[0].p); out[0].q.copy(bind[0].q);
  for (let f = -1; f < 4; f++) { // f = -1 is the thumb
    const from = f < 0 ? 1 : 5 + f * 5, n = f < 0 ? 4 : 5; qd.identity();
    for (let k = 0; k < n; k++) {
      const i = from + k, b = bind[i];
      if (k) out[i].p.copy(va.copy(b.p).sub(bind[i - 1].p).applyQuaternion(qd)).add(out[i - 1].p); else out[i].p.copy(b.p);
      let a = 0;
      if (f < 0) { if (k === 0) qd.setFromEuler(eu.set(angles[12] * D, angles[13] * D * mir, angles[14] * D * mir)); else if (k < 3) a = angles[14 + k]; }
      else if (k > 0 && k < 4) a = angles[f * 3 + k - 1];
      if (a) qd.multiply(qa.copy(b.q).multiply(qb.setFromAxisAngle(X, -a * D)).multiply(INV.copy(b.q).invert()));
      out[i].q.copy(qd).multiply(b.q);
    }
  }
  return out;
}
const INV = new THREE.Quaternion();
export const emptyJoints = () => NAMES.map(() => ({ p: new THREE.Vector3(), q: new THREE.Quaternion() }));

/* ---------- painting the skin ---------- */
const hash = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), s = t => t * t * (3 - 2 * t), u = s(x - i), v = s(y - j), w = s(z - k), L = (a, b, t) => a + (b - a) * t;
  return L(L(L(hash(i, j, k), hash(i + 1, j, k), u), L(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), L(L(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), L(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w); };
const clamp = v => v < 0 ? 0 : v > 1 ? 1 : v, smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, bump = (d, w) => Math.exp(-(d * d) / (w * w));
const SIZE = 512, CH = 7; // per texel: palm side, redness, nail, nail tip, crease, mottling, fine grain
function fields(geo, bind, side) {
  const P = geo.attributes.position, N = geo.attributes.normal, UV = geo.attributes.uv, SI = geo.attributes.skinIndex, SW = geo.attributes.skinWeight, ix = geo.index, mir = side === 'left' ? -1 : 1;
  const up = new Float32Array(P.count * 3), v = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { let x = 0, y = 0, z = 0; for (let k = 0; k < 4; k++) { const w = SW.getComponent(i, k); if (!w) continue; v.set(0, 1, 0).applyQuaternion(bind[SI.getComponent(i, k)].q); x += v.x * w; y += v.y * w; z += v.z * w; } v.set(x, y, z).normalize().toArray(up, i * 3); }
  const joints = [], tips = [];
  for (let f = 0; f < 4; f++) for (let k = 1; k < 4; k++) joints.push({ i: 5 + f * 5 + k, k });
  joints.push({ i: 2, k: 2 }, { i: 3, k: 3 });
  for (const t of [3, 8, 13, 18, 23]) { const b = bind[t], tip = bind[t + 1]; tips.push({ p: b.p, inv: b.q.clone().invert(), len: b.p.distanceTo(tip.p), end: tip.p }); }
  for (const j of joints) { j.p = bind[j.i].p; j.inv = bind[j.i].q.clone().invert(); }
  // the creases of the palm, drawn flat (x toward the little finger on the right hand, z toward the fingers)
  const lines = [[[-.024, -.075], [-.012, -.062], [-.004, -.042], [-.002, -.012]], [[-.028, -.072], [-.008, -.068], [.012, -.056], [.026, -.042]], [[-.008, -.082], [.008, -.075], [.022, -.072], [.036, -.074]]];
  const F = new Float32Array(SIZE * SIZE * CH), done = new Uint8Array(SIZE * SIZE), p = new THREE.Vector3(), n = new THREE.Vector3(), u = new THREE.Vector3(), d = new THREE.Vector3(), A = [0, 0, 0];
  const at = (i, o) => { const j = o * CH;
    const back = n.x * d.x + n.y * d.y + n.z * d.z, palm = smooth(.15, -.45, back), dors = smooth(-.1, .6, back);
    let red = 0, crease = 0, nail = 0, edge = 0;
    for (const J of joints) { const r = p.distanceTo(J.p); if (r > .024) continue; u.copy(p).sub(J.p).applyQuaternion(J.inv); const across = bump(u.x, .01);
      if (J.k === 1) { red += .8 * bump(r, .013) * dors; crease += .25 * dors * across * bump(u.z, .007) * Math.max(0, Math.sin(u.z * 2100 + u.x * 500)) ; crease += palm * across * bump(u.z + .017, .0011); }
      else { red += .7 * bump(r, .01) * dors; crease += dors * across * bump(u.z, .0048) * Math.pow(Math.abs(Math.sin(u.z * 1150 + u.x * 260)), 8); crease += palm * across * (bump(u.z - .0012, .0008) + .7 * bump(u.z + .0018, .0007)); } }
    for (const T of tips) { if (p.distanceTo(T.p) > T.len + .016) continue; u.copy(p).sub(T.p).applyQuaternion(T.inv);
      red += .75 * bump(p.distanceTo(T.end), .011) * (1 - dors * .6);
      if (u.y > .001 && back > .1) { const t = -u.z / T.len, e = Math.pow(Math.abs(u.x) / .0062, 4) + Math.pow(Math.abs(t - .68) / .34, 4), m = smooth(1.15, .85, e); if (m > nail) { nail = m; edge = smooth(.9, .98, t) * m - .6 * smooth(.48, .36, t) * bump(u.x, .004) * m; } crease += .5 * bump(e - 1.18, .14); } }
    if (palm > 0 && p.z > -.09 && p.z < 0) for (const L of lines) { let best = 1; for (let s = 0; s + 1 < L.length; s++) { const ax = L[s][0] * mir, az = L[s][1], bx = L[s + 1][0] * mir - ax, bz = L[s + 1][1] - az, t = clamp(((p.x - ax) * bx + (p.z - az) * bz) / (bx * bx + bz * bz)), dx = p.x - ax - bx * t, dz = p.z - az - bz * t; best = Math.min(best, dx * dx + dz * dz); } crease += .9 * palm * Math.exp(-best / (.0009 * .0009)); }
    F[j] = palm; F[j + 1] = clamp(red); F[j + 2] = nail; F[j + 3] = edge; F[j + 4] = clamp(crease) * (1 - nail);
    F[j + 5] = noise(p.x * 140, p.y * 140, p.z * 140) * .65 + noise(p.x * 420, p.y * 420, p.z * 420) * .35; F[j + 6] = noise(p.x * 1300, p.y * 1300, p.z * 1300);
    done[o] = 1;
  };
  for (let t = 0; t < ix.count; t += 3) { // walk every triangle across the texture
    for (let k = 0; k < 3; k++) A[k] = ix.getX(t + k);
    const [a, b, c] = A, ax = UV.getX(a) * SIZE, ay = UV.getY(a) * SIZE, bx = UV.getX(b) * SIZE, by = UV.getY(b) * SIZE, cx = UV.getX(c) * SIZE, cy = UV.getY(c) * SIZE, det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(det) < 1e-9) continue;
    for (let y = Math.max(0, Math.floor(Math.min(ay, by, cy))); y <= Math.min(SIZE - 1, Math.ceil(Math.max(ay, by, cy))); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx, cx))); x <= Math.min(SIZE - 1, Math.ceil(Math.max(ax, bx, cx))); x++) {
      const wa = ((by - cy) * (x + .5 - cx) + (cx - bx) * (y + .5 - cy)) / det, wb = ((cy - ay) * (x + .5 - cx) + (ax - cx) * (y + .5 - cy)) / det, wc = 1 - wa - wb;
      if (wa < -.02 || wb < -.02 || wc < -.02) continue;
      p.set(0, 0, 0); n.set(0, 0, 0); d.set(0, 0, 0);
      for (const [i, w] of [[a, wa], [b, wb], [c, wc]]) { p.x += P.getX(i) * w; p.y += P.getY(i) * w; p.z += P.getZ(i) * w; n.x += N.getX(i) * w; n.y += N.getY(i) * w; n.z += N.getZ(i) * w; d.x += up[i * 3] * w; d.y += up[i * 3 + 1] * w; d.z += up[i * 3 + 2] * w; }
      n.normalize(); d.normalize(); at(t, y * SIZE + x);
    }
  }
  for (let pass = 0; pass < 4; pass++) { const add = []; for (let o = 0; o < SIZE * SIZE; o++) if (!done[o]) for (const s of [1, -1, SIZE, -SIZE]) if (done[o + s] === 1) { F.copyWithin(o * CH, (o + s) * CH, (o + s) * CH + CH); add.push(o); break; } for (const o of add) done[o] = 1; }
  return { F, done };
}
const canvas = () => { const c = document.createElement('canvas'); c.width = c.height = SIZE; return c; };
const texture = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const rgb = hex => [hex >> 16 & 255, hex >> 8 & 255, hex & 255];
function paint(c, { F }, tone, gloves) {
  const g = c.getContext('2d'), img = g.createImageData(SIZE, SIZE), px = img.data, skin = rgb(tone.skin), pale = rgb(tone.palm), nail = rgb(tone.nail), col = [0, 0, 0], NITRILE = [62, 98, 132];
  for (let o = 0; o < SIZE * SIZE; o++) { const j = o * CH, q = o * 4;
    if (gloves) { const k = .93 + F[j + 5] * .12 - F[j + 4] * .14 + F[j + 2] * .05; for (let i = 0; i < 3; i++) px[q + i] = NITRILE[i] * k; }
    else { const palm = F[j], red = F[j + 1] * (.6 + .4 * F[j + 5]), nm = F[j + 2], e = F[j + 3], cr = F[j + 4], mot = F[j + 5] - .5, grain = F[j + 6] - .5;
      for (let i = 0; i < 3; i++) { let v = skin[i] + (pale[i] - skin[i]) * palm; v *= 1 - red * [0, .15, .15][i] + red * .02; v *= 1 + mot * [.09, .15, .15][i] + grain * .07; v *= 1 - cr * [.16, .24, .26][i]; col[i] = v; }
      for (let i = 0; i < 3; i++) { let v = col[i] + (nail[i] - col[i]) * nm * .85; v += (e > 0 ? (235 - v) * e * .6 : (col[i] - v) * -e); px[q + i] = v; } }
    px[q + 3] = 255;
  }
  g.putImageData(img, 0, 0);
}
function relief({ F }, gloves) { // red: height, green: roughness
  const c = canvas(), g = c.getContext('2d'), img = g.createImageData(SIZE, SIZE), px = img.data;
  for (let o = 0; o < SIZE * SIZE; o++) { const j = o * CH, q = o * 4, nm = F[j + 2], cr = F[j + 4];
    px[q] = 255 * clamp(gloves ? .5 - cr * .18 + nm * .06 + (F[j + 6] - .5) * .04 : .5 - cr * .38 + nm * .14 + ((F[j + 6] - .5) * .16 + (F[j + 5] - .5) * .1) * (1 - nm));
    px[q + 1] = 255 * clamp(gloves ? .4 + (F[j + 5] - .5) * .1 : (.6 - .06 * F[j] + (F[j + 6] - .5) * .16) * (1 - nm) + .27 * nm);
    px[q + 2] = px[q]; px[q + 3] = 255; }
  g.putImageData(img, 0, 0); return texture(c);
}

/* ---------- lit the way the things in the rooms are ---------- */
function lit(m, U, key, ps3) {
  m.onBeforeCompile = s => {
    s.uniforms.uRoom = U.room; s.uniforms.uWB = U.wb;
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRoom; uniform vec3 uWB;')
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n\n#if defined( USE_ENVMAP ) && defined( STANDARD )\n irradiance *= uRoom; radiance *= uRoom;\n#endif')
      // the flashlight sits in the right hand: don't let it burn out the fingers holding it
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('getSpotLightInfo( spotLight, geometryPosition, directLight );', 'getSpotLightInfo( spotLight, geometryPosition, directLight ); directLight.color *= smoothstep( .15, .6, length( spotLight.position - geometryPosition ) );'));
    f = f.replace('#include <opaque_fragment>', ps3 ? '#include <opaque_fragment>\n{ vec3 c = gl_FragColor.rgb; float y = dot( c, vec3( .3, .59, .11 ) ); c = mix( vec3( y ), c, .72 ) * vec3( 1.10, 1.02, .84 ); gl_FragColor.rgb = pow( max( c, 0. ) * 1.25, vec3( 1.18 ) ); }' : '#include <opaque_fragment>\ngl_FragColor.rgb *= uWB;');
    s.fragmentShader = f;
  };
  m.customProgramCacheKey = () => key + ps3; return m;
}

/* ---------- jacket cuff with a shirt edge ---------- */
function cuffGeometry() { // rings along the forearm: [z, half width, half height, colour]
  const J = 0x232a36, H = 0x171c25, S = 0xcfccc4, R = [[.012, .0285, .0215, S], [-.001, .0315, .0235, S], [-.003, .0333, .025, S], [.0005, .0345, .026, S], [.014, .0348, .0264, S], [.0141, .035, .0266, H], [.0125, .039, .0305, H], [.0135, .0415, .033, H], [.017, .0425, .034, J], [.031, .0428, .0343, J], [.0325, .0416, .0332, H], [.034, .043, .0345, J], [.07, .046, .038, J], [.115, .049, .042, J], [.15, .05, .044, J], [.152, .03, .026, H], [.152, .001, .001, H]];
  const N = 28, pos = [], col = [], ix = [], c = new THREE.Color();
  R.forEach(([z, a, b, hex], r) => { c.setHex(hex); for (let i = 0; i <= N; i++) { const t = i / N * Math.PI * 2, fold = z > .04 && z < .14 ? 1 + .022 * Math.sin(t * 3 + z * 90) : 1; const slim = z > .01 ? .9 : .97; pos.push(Math.cos(t) * a * fold * slim, Math.sin(t) * b * fold * slim - .001, z); col.push(c.r, c.g, c.b); } });
  for (let r = 0; r + 1 < R.length; r++) for (let i = 0; i < N; i++) { const a = r * (N + 1) + i, b = a + N + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}

/* ---------- the hands themselves ---------- */
// where the wrist frame sits in the grip's frame: palm facing the handle, thumb toward grip -z, fingers tipped 60 degrees thumbward
export function gripBasis(side) {
  const m = new THREE.Matrix4(), s = side === 'left' ? -1 : 1;
  m.makeBasis(new THREE.Vector3(0, 0, s), new THREE.Vector3(s, 0, 0), new THREE.Vector3(0, 1, 0));
  return new THREE.Quaternion().setFromAxisAngle(X, 60 * D).multiply(new THREE.Quaternion().setFromRotationMatrix(m));
}
const PALM = new THREE.Vector3(0, -.004, -.056);

async function load(side) {
  const m = side === 'left' ? await import('./hand-left.js?v=12') : await import('./hand-right.js?v=12'), b = atob(m.default), u = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
  const buf = u.buffer;
  return new GLTFLoader().parseAsync(buf, '');
}

export function makeHands(rig) {
  const rigs = {}, U = { room: { value: 1 }, wb: { value: new THREE.Vector3(.98, .96, 1.34) } };
  const WANT = new Float32Array(17), WRAP = new Float32Array(17), P = new THREE.Vector3(), Q = new THREE.Quaternion(), M = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), half = [0, 0, 0];
  const cuffGeo = cuffGeometry(), cuffMat = [0, 1].map(ps3 => lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, side: THREE.DoubleSide }), U, 'cuff', !!ps3));

  async function build(side) {
    const gltf = await load(side); let src; gltf.scene.traverse(o => { if (o.isSkinnedMesh) src = o; });
    gltf.scene.updateMatrixWorld(true);
    const names = src.skeleton.bones.map(b => b.name), at = NAMES.map(n => names.indexOf(n)); if (at.includes(-1)) throw Error('joints');
    const wrist = src.skeleton.bones[at[0]].matrixWorld.clone(), toWrist = wrist.clone().invert();
    const bind = at.map(i => { const b = { p: new THREE.Vector3(), q: new THREE.Quaternion() }; M.copy(toWrist).multiply(src.skeleton.bones[i].matrixWorld).decompose(b.p, b.q, va); return b; });
    // everything is moved into the wrist's frame, and the bones are put in the order of NAMES
    const geo = src.geometry.clone(), back = new Int32Array(names.length); at.forEach((j, i) => back[j] = i);
    geo.applyMatrix4(toWrist);
    const si = geo.attributes.skinIndex; for (let i = 0; i < si.count; i++) for (let k = 0; k < 4; k++) si.setComponent(i, k, back[si.getComponent(i, k)]);
    const bones = bind.map((b, i) => { const o = new THREE.Bone(); o.name = NAMES[i]; o.position.copy(b.p); o.quaternion.copy(b.q); return o; });
    const inv = bind.map(b => new THREE.Matrix4().compose(b.p, b.q, ONE).invert());
    const root = new THREE.Group(); root.name = 'hand-' + side;
    const mesh = new THREE.SkinnedMesh(geo); root.add(...bones, mesh); mesh.bind(new THREE.Skeleton(bones, inv), new THREE.Matrix4()); mesh.frustumCulled = false;
    const cuff = new THREE.Mesh(cuffGeo, cuffMat[0]); root.add(cuff);
    const F = fields(geo, bind, side), col = [canvas(), canvas()], maps = col.map(c => texture(c, true)), rel = [relief(F, false), relief(F, true)];
    const mats = [0, 1].map(gl => [0, 1].map(ps3 => lit(new THREE.MeshStandardMaterial(ps3 ? { map: maps[gl], roughness: gl ? .6 : .85 } : { map: maps[gl], roughness: 1, roughnessMap: rel[gl], bumpMap: rel[gl], bumpScale: gl ? 1.2 : 2.2 }), U, 'hand' + gl, !!ps3)));
    const joints = emptyJoints(), basis = gripBasis(side);
    const spaces = [], poses = new Float32Array(25 * 16);
    return (rigs[side] = { side, root, mesh, cuff, bones, bind, joints, F, col, maps, mats, basis, painted: [null, null], now: Float32Array.from(POSES.relaxed), offset: new THREE.Vector3(), tracked: false, fresh: true, spaces, poses, source: null });
  }
  const ready = Promise.all([build('left'), build('right')]).catch(e => { console.warn('hands', e); });

  function dress(r, ps3) {
    const gl = handStyle.gloves ? 1 : 0, key = gl ? 'g' : handStyle.tone;
    if (r.painted[gl] !== key) { r.painted[gl] = key; paint(r.col[gl], r.F, HAND_TONES.find(t => t.id === handStyle.tone) || HAND_TONES[2], gl); r.maps[gl].needsUpdate = true; }
    r.mesh.material = r.mats[gl][ps3 ? 1 : 0]; r.cuff.material = cuffMat[ps3 ? 1 : 0];
  }

  // how far the held thing reaches from its middle, along a direction given in the grip's frame
  function reach(o, rel, dir) {
    va.copy(dir); if (rel) va.applyQuaternion(Q.copy(rel).invert()); const s = o.p.size;
    return (Math.abs(va.x) * s[0] + Math.abs(va.y) * s[1] + Math.abs(va.z) * s[2]) / 2;
  }
  const dirN = new THREE.Vector3(), dirF = new THREE.Vector3(), target = new THREE.Vector3();

  function animate(r, h, dt, gp) {
    const side = r.side, s = side === 'left' ? -1 : 1, item = h.item, B = gp?.buttons;
    const grip = B?.[1]?.value || 0, trig = B?.[0]?.value || 0, touched = !!(B?.[3]?.touched || B?.[4]?.touched || B?.[5]?.touched), index = !!B?.[0]?.touched;
    WANT.set(POSES.relaxed);
    let wrapR = 0, pinch = false;
    if (item) {
      const z = item.p.size; half[0] = z[0]; half[1] = z[1]; half[2] = z[2]; half.sort((a, b) => a - b);
      pinch = half[2] < .09 || half[1] < .035 && half[2] < .16;
      if (pinch) { WANT.set(POSES.pinch); const open = Math.min(1, Math.max(0, (half[0] - .012) / .06)); for (let i = 0; i < 17; i++) WANT[i] += (POSES.relaxed[i] - WANT[i]) * open * .6; }
      else {
        const n = Math.min(.14, reach(item, h.rel, dirN.set(-s, 0, 0))) /* a big thing is held by its side */, f = Math.min(.09, reach(item, h.rel, dirF.set(0, -.5, -.866)));
        wrapR = Math.min(.09, Math.max(.015, n * 1.2, f)) /* never curl tighter than the thing is wide, so fingers don't sink into it */; wrapPose(WANT, wrapR); dirN.x = n;
      }
    } else if (h.pull) { wrapR = .016; wrapPose(WANT, wrapR); dirN.x = .012; }
    else if (h.reach && grip < .15) WANT.set(POSES.point);
    else {
      for (let i = 3; i < 17; i++) if (i < 12 || i > 13) WANT[i] += (POSES.fist[i] - WANT[i]) * grip;
      WANT[12] += (POSES.fist[12] - WANT[12]) * grip; WANT[13] += (POSES.fist[13] - WANT[13]) * grip;
      const t = Math.max(trig, index ? .15 : 0); for (let i = 0; i < 3; i++) WANT[i] += (POSES.trigger[i] - WANT[i]) * t;
      if (touched) for (let i = 12; i < 17; i++) WANT[i] = POSES.thumbDown[i] + (WANT[i] - POSES.relaxed[i]) * .5;
    }
    const k = r.fresh ? 1 : 1 - Math.exp(-dt * 16); for (let i = 0; i < 17; i++) r.now[i] += (WANT[i] - r.now[i]) * k;
    solve(r.bind, r.now, side, r.joints);
    for (let i = 0; i < 25; i++) { r.bones[i].position.copy(r.joints[i].p); r.bones[i].quaternion.copy(r.joints[i].q); }
    // move the drawn hand so that what it holds sits between finger and thumb, or against the palm; the thing itself stays put
    if (pinch) { P.copy(r.joints[4].p).add(r.joints[9].p).multiplyScalar(.5).applyQuaternion(r.basis); target.set(0, 0, 0).sub(P); }
    else if (wrapR) { P.set(0, -.012 - dirN.x, -.07).applyQuaternion(r.basis); target.set(0, 0, 0).sub(P); }
    else { P.copy(PALM).applyQuaternion(r.basis); target.set(.022 * s, .015, 0).sub(P); }
    r.offset.lerp(target, r.fresh ? 1 : 1 - Math.exp(-dt * 20)); r.fresh = false;
    r.root.position.copy(r.offset); r.root.quaternion.copy(r.basis); r.cuff.position.set(0, 0, 0); r.cuff.quaternion.identity();
  }

  function track(r, h, frame, space) { // real fingers, from the headset's hand tracking
    const hand = h.src.hand;
    if (r.source !== hand) { r.source = hand; r.spaces.length = 0; for (const n of NAMES) r.spaces.push(hand.get(n)); }
    let ok = !!(frame && space);
    if (ok) { if (frame.fillPoses) ok = frame.fillPoses(r.spaces, space, r.poses); else for (let i = 0; i < 25 && ok; i++) { const p = frame.getJointPose(r.spaces[i], space); if (p) r.poses.set(p.transform.matrix, i * 16); else ok = false; } }
    r.root.visible = ok; if (!ok) return;
    for (let i = 0; i < 25; i++) M.fromArray(r.poses, i * 16).decompose(r.bones[i].position, r.bones[i].quaternion, va);
    r.root.position.set(0, 0, 0); r.root.quaternion.identity(); r.cuff.position.copy(r.bones[0].position); r.cuff.quaternion.copy(r.bones[0].quaternion);
  }

  // call once a frame for each controller; env: { frame, space, ps3, room (0..1 light), indoors }
  function update(h, dt, env) {
    const r = h.src && rigs[h.side];
    if (h.hand && h.hand !== r) { h.hand.root.removeFromParent(); h.hand = null; }
    if (!r) { h.glove.visible = true; return; }
    const tracked = !!h.src.hand, parent = tracked ? rig : h.g;
    if (h.hand !== r || r.root.parent !== parent) { h.hand = r; parent.add(r.root); r.fresh = true; r.root.visible = true; }
    h.glove.visible = false;
    U.room.value = env.room; U.wb.value.set(env.indoors ? .98 : 1, env.indoors ? .96 : .99, env.indoors ? 1.34 : 1.05);
    dress(r, env.ps3);
    if (tracked) track(r, h, env.frame, env.space); else animate(r, h, dt, h.src.gamepad);
  }
  function drop(h) { if (h.hand) { h.hand.root.removeFromParent(); h.hand = null; } }
  return { ready, update, drop, rigs };
}
