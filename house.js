// House layout data and geometry. Original simplified model.
// Plan units: 22.7 units = 1 metre. x runs east, y runs south.
import * as THREE from 'three';
import { outGround, outZone, outSolids, outBoxes } from './outside.js?v=12';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const U = 22.7;
export const LEVEL = [-2.75, 0, 3, 6];
export const WALL_H = [2.5, 2.75, 2.75, 2.5];
export const LEVEL_NAMES = ['Basement', 'Main floor', 'Second floor', 'Third floor'];
const CX = 442, CY = 500;
export const mx = x => (x - CX) / U;
export const mz = y => (y - CY) / U;

// name, level, [x1,y1,x2,y2], wall colour, floor colour
export const ROOMS = [
  ['Stair landing', 0, [559, 415, 675, 487], 0xb9b6ac, 0x8a8478],
  ['Boiler room', 0, [622, 487, 703, 590], 0x9b9a94, 0x77736a],
  ['Train room', 0, [426, 487, 622, 590], 0xe2dccd, 0x8f877a],
  ['Utility storage', 0, [404, 415, 491, 487], 0xa8a69e, 0x77736a],
  ['Laundry', 0, [491, 415, 559, 487], 0xc9ccc8, 0x8d948f],
  ['Basement bathroom', 0, [675, 415, 703, 463], 0xc4d0d0, 0x8fa0a0],
  ['Storage cellar', 0, [622, 590, 712, 690], 0x96938b, 0x6f6b63],
  ['Vestibule', 1, [674, 425, 707, 479], 0xd8cfb6, 0x6b4a33],
  ['Front hall', 1, [550, 415, 674, 479], 0xd8cfb6, 0x7d5638],
  ['Living room', 1, [550, 479, 703, 590], 0xe6cdc4, 0x8a6242],
  ['Sunroom', 1, [620, 590, 703, 665], 0xdfe3d6, 0xa58a68],
  ['Dining room', 1, [462, 590, 620, 716], 0xe3dcc6, 0x7d5638],
  ['Breakfast room', 1, [424, 490, 550, 590], 0xe6dfc8, 0x8a6242],
  ['Kitchen', 1, [403, 415, 550, 490], 0xe9e6da, 0xe8e6de],
  ['Butler’s pantry', 1, [403, 359, 550, 415], 0xcfd6cc, 0x8a6242],
  ['Pantry hall', 1, [550, 371, 594, 415], 0xd9d2bf, 0x7d5638],
  ['Powder room', 1, [594, 371, 637, 415], 0xb7c6cf, 0xc9cbc6],
  ['Spiral stair hall', 1, [345, 300, 403, 408], 0xd4cbb8, 0x94593f],
  ['West hall', 1, [361, 408, 403, 503], 0xd4cbb8, 0x94593f],
  ['Mudroom', 1, [313, 408, 361, 461], 0xc5cabb, 0x8d7a66],
  ['Study', 1, [237, 461, 361, 557], 0x7d8f86, 0x7d5638],
  ['Study bath', 1, [219, 461, 255, 500], 0xcdd6d6, 0xa9b3b1],
  ['Garage', 1, [181, 300, 345, 500], 0xc4c3bd, 0x8c8c88],
  ['Upstairs hall', 2, [498, 437, 610, 510], 0xdcd4c0, 0xb59f80],
  ['Stair passage', 2, [610, 415, 640, 481], 0xdcd4c0, 0xb59f80],
  ['Burke’s bath', 2, [640, 415, 703, 470], 0xd3dedb, 0xb5c1be],
  ['Burke’s room', 2, [610, 470, 703, 590], 0xe9e8e2, 0x8e9196],
  ['South guest room', 2, [520, 510, 610, 590], 0xdcc9a8, 0xb59f80],
  ['Family bath', 2, [498, 415, 548, 475], 0xd3dedb, 0xb5c1be],
  ['Playroom', 2, [422, 415, 520, 590], 0xe0d6a8, 0xa8a087],
  ['West passage', 2, [361, 397, 422, 510], 0xdcd4c0, 0xb59f80],
  ['Laundry landing', 2, [275, 300, 403, 397], 0xd7dccf, 0xb59f80],
  ['JonBenét’s room', 2, [275, 397, 361, 510], 0xdcc3bc, 0xb8a995],
  ['South bath', 2, [181, 458, 275, 510], 0xd8dcd9, 0xb5c1be],
  ['Guest bath', 2, [181, 408, 275, 458], 0xd8dcd9, 0xb5c1be],
  ['Guest bedroom', 2, [181, 300, 275, 408], 0x8fa08f, 0xb59f80],
  ['Parents’ bedroom', 3, [421, 437, 703, 587], 0xdce3e8, 0x5f7a99],
  ['Upper landing', 3, [360, 470, 421, 509], 0xdcd4c0, 0xb8a58b],
  ['Dressing room', 3, [182, 369, 395, 509], 0xd6cfc0, 0xb8a58b],
  ['Sitting bay', 3, [237, 509, 360, 557], 0xd6cfc0, 0xb8a58b],
  ['West bath', 3, [182, 413, 247, 509], 0xd2dcda, 0xb5c1be],
  ['North bath', 3, [325, 369, 395, 432], 0xd2dcda, 0xb5c1be]
].map(([name, level, r, wall, floor]) => ({ name, level, r, wall, floor }));

// Arrival points that differ from the room centre (kept clear of furniture)
const SPOTS = {
  'Basement bathroom': [686, 449], 'Sitting bay': [270, 535], 'Stair landing': [630, 462], 'Boiler room': [655, 520], 'Train room': [520, 536], 'Laundry': [530, 474],
  'Front hall': [635, 460], 'Living room': [632, 512], 'Dining room': [482, 612], 'Breakfast room': [440, 512], 'Kitchen': [500, 450], 'Butler’s pantry': [470, 398],
  'Spiral stair hall': [373, 392], 'West hall': [382, 455], 'Study': [330, 488], 'Garage': [322, 385], 'Upstairs hall': [560, 492], 'Burke’s bath': [652, 440], 'Stair passage': [630, 452], 'Burke’s room': [630, 528],
  'South guest room': [558, 527], 'Playroom': [470, 500], 'West passage': [378, 440], 'Laundry landing': [325, 382], 'JonBenét’s room': [296, 462], 'Guest bedroom': [250, 380],
  'Parents’ bedroom': [500, 500], 'Upper landing': [390, 490], 'Dressing room': [300, 450], 'Vestibule': [690, 452], 'West bath': [228, 490], 'Study bath': [238, 480]
};
for (const r of ROOMS) {
  const s = SPOTS[r.name] || [(r.r[0] + r.r[2]) / 2, (r.r[1] + r.r[3]) / 2];
  r.spot = new THREE.Vector3(mx(s[0]), LEVEL[r.level], mz(s[1]));
}

// [x1,y1,x2,y2, openings]. Opening: [from, to, kind]; o = open, d = door (open), D = door (shut), w = window, X = outside door (stays shut)
export const WALLS = [
  [ // basement
    [404, 415, 703, 415], [404, 415, 404, 482], [404, 482, 426, 482], [426, 482, 426, 590, [[522, 560, 'h']]],
    [426, 590, 712, 590, [[648, 668, 'D']]], [622, 590, 622, 690], [622, 690, 712, 690], [712, 590, 712, 690], [676, 590, 676, 622], [676, 622, 712, 622], [703, 415, 703, 590],
    [491, 415, 491, 487, [[458, 480, 'd']]], [426, 487, 703, 487, [[596, 617, 'd'], [643, 664, 'd']]], [622, 487, 622, 590],
    [675, 415, 675, 463, [[440, 459, 'd']]], [675, 463, 703, 463], [559, 415, 559, 460], [575, 415, 575, 437]
  ],
  [ // main
    [181, 300, 403, 300, [[355, 392, 'w']]], [181, 300, 181, 500], [181, 500, 255, 500], [345, 300, 345, 408], [313, 408, 313, 461, [[424, 446, 'd']]], [313, 408, 361, 408],
    [219, 461, 361, 461], [219, 461, 219, 500], [255, 461, 255, 500, [[470, 490, 'd']]], [237, 500, 237, 530], [237, 530, 265, 557], [265, 557, 335, 557, [[275, 325, 'w']]], [335, 557, 361, 530], [361, 461, 361, 530, [[470, 492, 'd']]],
    [403, 300, 403, 408, [[374, 398, 'o']]], [361, 408, 361, 461, [[424, 446, 'd']]], [403, 408, 403, 503, [[440, 466, 'o']]], [361, 503, 403, 503, [[371, 393, 'E']]],
    [403, 490, 550, 490, [[405, 423, 'w'], [472, 536, 'o']]], [403, 359, 550, 359, [[440, 510, 'w']]], [403, 415, 550, 415, [[500, 528, 'o']]], [550, 359, 550, 415, [[382, 404, 'o']]], [550, 371, 637, 371, [[562, 584, 'E']]],
    [594, 371, 594, 415, [[383, 404, 'D']]], [637, 371, 637, 415, [[384, 402, 'w']]], [550, 415, 674, 415, [[553, 573, 'o']]], [674, 415, 674, 425], [674, 425, 707, 425], [707, 425, 707, 479, [[441, 463, 'E']]],
    [550, 479, 707, 479, [[612, 652, 'o']]], [674, 425, 674, 479, [[440, 466, 'o']]], [575, 415, 575, 437, [[416, 436, 'D']]],
    [550, 415, 550, 490, [[444, 468, 'd']]], [703, 479, 703, 590, [[500, 570, 'w']]], [550, 490, 550, 590],
    [424, 590, 703, 590, [[492, 518, 'o'], [566, 604, 'o'], [655, 690, 'o']]], [424, 490, 424, 590, [[515, 565, 'w']]], [462, 590, 462, 716, [[620, 690, 'w']]],
    [462, 716, 620, 716, [[480, 530, 'w'], [552, 602, 'w']]], [620, 590, 620, 716, [[606, 630, 'd']]], [703, 590, 703, 665, [[602, 653, 'w']]], [620, 665, 703, 665, [[634, 690, 'w']]]
  ],
  [ // second
    [181, 300, 403, 300, [[210, 250, 'w'], [310, 340, 'w']]], [181, 300, 181, 510, [[330, 370, 'w']]], [403, 300, 403, 378], [403, 378, 422, 378], [422, 378, 422, 510, [[478, 504, 'o']]],
    [422, 415, 703, 415, [[440, 480, 'w'], [655, 690, 'w']]], [703, 415, 703, 590, [[480, 520, 'w'], [545, 575, 'w']]], [422, 590, 703, 590, [[445, 490, 'w'], [545, 592, 'w'], [632, 668, 'w']]], [422, 510, 422, 590], [181, 510, 422, 510, [[295, 340, 'w'], [210, 240, 'w']]],
    [275, 300, 275, 510, [[345, 367, 'd'], [474, 496, 'd']]], [181, 408, 275, 408, [[215, 237, 'd']]], [255, 408, 255, 458], [181, 458, 275, 458], [275, 397, 361, 397, [[308, 332, 'd']]], [361, 397, 361, 510], [395, 397, 395, 470],
    [498, 415, 498, 475], [498, 475, 548, 475, [[511, 532, 'd']]], [548, 415, 548, 475], [520, 510, 520, 590], [520, 510, 610, 510, [[568, 591, 'd']]], [610, 481, 610, 590, [[486, 508, 'd']]], [610, 481, 640, 481], [640, 470, 703, 470], [640, 415, 640, 481, [[444, 466, 'd']]]
  ],
  [ // third
    [182, 369, 421, 369, [[270, 305, 'w']]], [182, 369, 182, 509, [[380, 405, 'w']]], [182, 509, 247, 509], [395, 410, 421, 410], [360, 509, 421, 509, [[372, 408, 'w']]], [237, 509, 237, 530], [237, 530, 265, 557], [265, 557, 335, 557, [[275, 325, 'w']]], [335, 557, 360, 530], [360, 509, 360, 530],
    [325, 369, 325, 432], [325, 432, 395, 432, [[350, 372, 'd']]], [395, 369, 395, 470], [182, 413, 247, 413], [247, 413, 247, 509, [[478, 500, 'd']]],
    [421, 369, 421, 587, [[474, 502, 'd']]], [421, 437, 703, 437, [[455, 495, 'w']]], [703, 437, 703, 587, [[545, 568, 'w']]], [421, 587, 703, 587, [[440, 480, 'w'], [552, 578, 'w'], [627, 653, 'w']]]
  ]
];

const SLABS = [
  [[404, 415, 703, 487], [426, 487, 703, 590], [404, 482, 426, 487], [622, 590, 712, 690]],
  [[181, 300, 345, 500], [345, 300, 403, 503], [237, 500, 345, 557], [345, 503, 361, 557], [403, 359, 550, 490], [424, 490, 550, 590], [550, 371, 707, 479], [550, 479, 703, 590], [462, 590, 620, 716], [620, 590, 703, 665]],
  [[181, 300, 403, 510], [403, 378, 422, 510], [422, 415, 703, 590]],
  [[182, 369, 421, 509], [237, 509, 360, 557], [421, 437, 703, 587]]
];
export const SPIRAL = { cx: 373, cy: 352, r0: .16, r1: 1.1, a0: 120, sweep: 300, y0: 0, y1: 3 };
const SQ = [SPIRAL.cx - 26, SPIRAL.cy - 26, SPIRAL.cx + 26, SPIRAL.cy + 26];
const HOLES = [[], [[575, 415, 646, 437]], [[572, 415, 640, 437], SQ], [[397, 412, 421, 470], [546, 440, 600, 462]]];
// Straight stairs: rect, axis, low coordinate, high coordinate, y0, y1
export const RAMPS = [
  { r: [575, 415, 646, 437], ax: 'x', lo: 646, hi: 575, y0: -2.75, y1: 0, col: 0x8b7355 },
  { r: [572, 415, 652, 437], ax: 'x', lo: 652, hi: 572, y0: 0, y1: 3, col: 0x9a5b3f, skirt: true },
  { r: [546, 440, 622, 462], ax: 'x', lo: 622, hi: 546, y0: 3, y1: 6, col: 0xb59f80 },
  { r: [397, 392, 421, 470], ax: 'y', lo: 392, hi: 470, y0: 3, y1: 6, col: 0xb59f80 }
];

/* ---------- solids for collision ---------- */
export const solids = []; // {x1,z1,x2,z2,y0,y1,door?}
export const boxes = [];  // furniture {x0,z0,x1,z1,y0,y1}
const rail = (x1, y1, x2, y2, y0, h) => solids.push({ x1: mx(x1), z1: mz(y1), x2: mx(x2), z2: mz(y2), y0, y1: h });
rail(575, 437, 646, 437, -2.75, 4.2);
rail(572, 462, 622, 462, 3, 7.1);
rail(546, 462, 572, 462, 5.2, 7.1);
rail(600, 440, 600, 462, 6, 7.1);
rail(395, 448, 422, 448, 3, 4.9);

const inRect = (x, y, r) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
const spiralT = (X, Z) => {
  const dx = X - mx(SPIRAL.cx), dz = Z - mz(SPIRAL.cy), r = Math.hypot(dx, dz);
  if (r > SPIRAL.r1 + .06) return null;
  let a = Math.atan2(dz, dx) * 180 / Math.PI;
  a = (a - SPIRAL.a0 + 720) % 360;
  return a > SPIRAL.sweep ? null : { t: a / SPIRAL.sweep, r };
};
// the bay's cut corners and the slab's north-east corner are outdoors
const notch = (x, y) => x > 637.5 && y < 414.5 || y > 530 && y < 557.5 && x < 361.5 && (x < 237 + (y - 530) * 1.04 || x > 361 - (y - 530) * .963);
const indoors = (x, y) => !notch(x, y) && SLABS[1].some(r => inRect(x, y, r));
// Every walkable height at a point
export function surfaces(X, Z) {
  const x = X * U + CX, y = Z * U + CY, out = [];
  const sp = spiralT(X, Z);
  if (sp && sp.r > SPIRAL.r0) out.push(SPIRAL.y0 + (SPIRAL.y1 - SPIRAL.y0) * sp.t);
  for (let l = 0; l < 4; l++) {
    if (!SLABS[l].some(r => inRect(x, y, r)) || l === 1 && notch(x, y)) continue;
    if (HOLES[l].some(h => h !== SQ && inRect(x, y, h))) continue;
    if (l === 2 && sp) continue;
    if (l === 1 && sp && sp.t > .12 && sp.t < .75) continue;
    out.push(LEVEL[l]);
  }
  if (!indoors(x, y)) { const g = outGround(X, Z); if (g !== null) out.push(g); }
  for (const p of RAMPS) if (inRect(x, y, p.r)) {
    const t = ((p.ax === 'x' ? x : y) - p.lo) / (p.hi - p.lo);
    out.push(p.y0 + (p.y1 - p.y0) * t);
  }
  return out;
}
export function ground(X, Z, y, up = .45, down = .6) {
  let best = null;
  for (const s of surfaces(X, Z)) if (s <= y + up && s >= y - down && (best === null || s > best)) best = s;
  return best;
}
export function roomAt(X, Z, y) {
  const px = X * U + CX, py = Z * U + CY;
  let l = 0; for (let i = 0; i < 4; i++) if (y >= LEVEL[i] - .6) l = i;
  const hits = ROOMS.filter(r => r.level === l && inRect(px, py, r.r));
  hits.sort((a, b) => (a.r[2] - a.r[0]) * (a.r[3] - a.r[1]) - (b.r[2] - b.r[0]) * (b.r[3] - b.r[1]));
  return hits[0] || null;
}
// the part of the garden you're standing in, or null indoors
export const zoneAt = (X, Z, y) => y > .9 || y < -1.95 || indoors(X * U + CX, Z * U + CY) ? null : outZone(X, Z);
export const levelOf = y => { let l = 0; for (let i = 0; i < 4; i++) if (y >= LEVEL[i] - .6) l = i; return l; };

/* ---------- geometry ---------- */
const C = new THREE.Color();
export function paint(g, col, foot = 1) {
  if (g.index) g = g.toNonIndexed();
  g.deleteAttribute('uv');
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); }
  C.set(col);
  for (let i = 0; i < p.count; i++) {
    const k = foot + (1 - foot) * ((p.getY(i) - lo) / (hi - lo || 1));
    c[i * 3] = C.r * k; c[i * 3 + 1] = C.g * k; c[i * 3 + 2] = C.b * k;
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}
export function box(w, h, d, x, y, z, col, ry = 0, foot = .82) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  g.translate(x, y, z);
  return paint(g, col, foot);
}
export const cyl = (r0, r1, h, x, y, z, col, n = 12) => paint(new THREE.CylinderGeometry(r0, r1, h, n).translate(x, y, z), col, .85);
export const ball = (r, x, y, z, col) => paint(new THREE.SphereGeometry(r, 12, 8).translate(x, y, z), col, .8);
export const join = a => mergeGeometries(a);

function cut(r, holes) {
  let out = [r];
  for (const h of holes) out = out.flatMap(a => {
    if (h[0] >= a[2] || h[2] <= a[0] || h[1] >= a[3] || h[3] <= a[1]) return [a];
    const y0 = Math.max(a[1], h[1]), y1 = Math.min(a[3], h[3]);
    return [[a[0], a[1], a[2], y0], [a[0], y1, a[2], a[3]], [a[0], y0, h[0], y1], [h[2], y0, a[2], y1]].filter(q => q[2] - q[0] > .01 && q[3] - q[1] > .01);
  });
  return out;
}
function plane(r, y, col, down) {
  const g = new THREE.PlaneGeometry((r[2] - r[0]) / U, (r[3] - r[1]) / U);
  g.rotateX(down ? Math.PI / 2 : -Math.PI / 2);
  g.translate(mx((r[0] + r[2]) / 2), y, mz((r[1] + r[3]) / 2));
  return paint(g, col);
}
const roomNear = (l, x, y) => ROOMS.filter(r => r.level === l && inRect(x, y, r.r)).sort((a, b) => (a.r[2] - a.r[0]) - (b.r[2] - b.r[0]))[0];

export function buildHouse() {
  solids.push(...outSolids); boxes.push(...outBoxes); boxes.push({ x0: mx(SPIRAL.cx) - .1, x1: mx(SPIRAL.cx) + .1, z0: mz(SPIRAL.cy) - .1, z1: mz(SPIRAL.cy) + .1, y0: 0, y1: 4 });
  const parts = [[], [], [], []], glass = [[], [], [], []], ceil = [[], [], [], []], doors = [];
  for (let l = 0; l < 4; l++) {
    const Y = LEVEL[l], H = WALL_H[l], P = parts[l];
    /* floors */
    for (const s of SLABS[l]) for (const r of cut(s, HOLES[l])) P.push(plane(r, Y - .004, 0x8a7f70));
    for (const rm of ROOMS) if (rm.level === l) {
      const over = ROOMS.filter(o => o !== rm && o.level === l && o.r[0] >= rm.r[0] && o.r[1] >= rm.r[1] && o.r[2] <= rm.r[2] && o.r[3] <= rm.r[3]).map(o => o.r);
      for (const r of cut(rm.r, [...HOLES[l], ...over])) P.push(plane(r, Y, rm.floor));
      if (rm.name === 'Kitchen' || rm.name === 'Breakfast room') {
        const s = 11.35;
        for (let i = 0, x = rm.r[0]; x < rm.r[2] - 1; x += s, i++) for (let j = 0, y = rm.r[1]; y < rm.r[3] - 1; y += s, j++)
          if ((i + j) % 2) P.push(plane([x, y, Math.min(x + s, rm.r[2]), Math.min(y + s, rm.r[3])], Y + .003, 0x3b3e40));
      }
    }
    /* ceilings: single sided, so the map view looks straight through them */
    const holesUp = l < 3 ? HOLES[l + 1] : [];
    for (const s of SLABS[l]) for (const r of cut(s, holesUp)) ceil[l].push(plane(r, Y + H, l ? 0xf1eee4 : 0xa9a59a, true));
    /* walls */
    for (const [x1, y1, x2, y2, ops = []] of WALLS[l]) {
      const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, horiz = Math.abs(uy) < .01, vert = Math.abs(ux) < .01;
      const ang = -Math.atan2(uy, ux), base = horiz ? x1 : vert ? y1 : 0;
      const cuts = new Set([0, len]);
      for (const o of ops) { cuts.add(o[0] - base); cuts.add(o[1] - base); }
      if (horiz || vert) for (const r of ROOMS) if (r.level === l) for (const e of horiz ? [r.r[0], r.r[2]] : [r.r[1], r.r[3]]) { const t = e - base; if (t > 0 && t < len) cuts.add(t); }
      const cs = [...cuts].sort((a, b) => a - b);
      const piece = (a, b, h0, h1) => {
        const m = (a + b) / 2, X = x1 + ux * m, Yp = y1 + uy * m;
        const ea = a === 0 ? .066 : 0, eb = b === len ? .066 : 0, L = (b - a) / U + ea + eb, sh = (eb - ea) / 2; // stop just short of the far face, or the ends flicker through
        const g = new THREE.BoxGeometry(L, h1 - h0, .14).toNonIndexed(); g.deleteAttribute('uv');
        const n = g.attributes.normal, p = g.attributes.position, c = new Float32Array(p.count * 3);
        const A = roomNear(l, X - uy * 6, Yp + ux * 6), B = roomNear(l, X + uy * 6, Yp - ux * 6);
        for (let i = 0; i < p.count; i++) {
          const nz = n.getZ(i), ny = n.getY(i);
          C.set(ny > .5 ? 0x33403a : nz > .5 ? (A ? A.wall : 0x8d5a45) : nz < -.5 ? (B ? B.wall : 0x8d5a45) : 0xe7e2d3);
          const v = (p.getY(i) + (h1 + h0) / 2) / H, k = .8 + .2 * Math.min(1, v * 1.4);
          c[i * 3] = C.r * k; c[i * 3 + 1] = C.g * k; c[i * 3 + 2] = C.b * k;
        }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3));
        g.translate(sh, 0, 0); g.rotateY(ang); g.translate(mx(X), Y + (h0 + h1) / 2, mz(Yp));
        P.push(g);
      };
      const solid = (a, b, extra) => { const s = { x1: mx(x1 + ux * a), z1: mz(y1 + uy * a), x2: mx(x1 + ux * b), z2: mz(y1 + uy * b), y0: Y, y1: Y + H, ...extra }; solids.push(s); return s; };
      let run = null;
      for (let i = 0; i < cs.length - 1; i++) {
        const a = cs[i], b = cs[i + 1]; if (b - a < .01) continue;
        const o = ops.find(q => (a + b) / 2 > q[0] - base && (a + b) / 2 < q[1] - base), k = o && o[2];
        if (!k) { piece(a, b, 0, H); run ? run[1] = b : run = [a, b]; continue; }
        if (k === 'w' || k === 'h') { const s0 = k === 'h' ? 1.5 : .85, s1 = k === 'h' ? 2.2 : 2.2; piece(a, b, 0, s0); piece(a, b, s1, H); run ? run[1] = b : run = [a, b]; }
        else { if (run) solid(...run); run = null; piece(a, b, 2.08, H); }
        if (a > o[0] - base + .01) continue;
        const wA = o[0] - base, wB = o[1] - base, m = (wA + wB) / 2, W = (wB - wA) / U;
        const at = (dx, y, dz) => { const q = new THREE.Vector3(dx, 0, dz).applyAxisAngle(new THREE.Vector3(0, 1, 0), ang); return [mx(x1 + ux * m) + q.x, Y + y, mz(y1 + uy * m) + q.z]; };
        if (k === 'w' || k === 'h') {
          const s0 = k === 'h' ? 1.5 : .85, s1 = 2.2, hh = s1 - s0;
          glass[l].push(box(W, hh, .02, ...at(0, (s0 + s1) / 2, 0), k === 'h' ? 0x4a5a63 : 0x9fb9cf, ang, .9));
          const n = Math.max(2, Math.round(W / .7));
          for (let j = 0; j <= n; j++) P.push(box(.05, hh, .1, ...at(-W / 2 + W * j / n, (s0 + s1) / 2, 0), 0xf0ece0, ang));
          for (const y of [s0, (s0 + s1) / 2, s1]) P.push(box(W, .05, y === s0 ? .22 : .1, ...at(0, y, 0), 0xf0ece0, ang));
        } else {
          for (const s of [-1, 1]) P.push(box(.07, 2.1, .2, ...at(s * W / 2, 1.05, 0), 0xefeadc, ang));
          P.push(box(W + .1, .07, .2, ...at(0, 2.1, 0), 0xefeadc, ang));
          if (k !== 'o') {
            const s = solid(wA, wB, { door: true });
            const shut = k !== 'd';
            s.off = !shut;
            doors.push({ level: l, hinge: at(-W / 2 + .03, 0, 0), ang, W: W - .06, shut, fixed: k === 'X', ext: k === 'E', solid: s, col: k === 'X' || k === 'E' ? 0x5a2f24 : l === 0 ? 0x8d8270 : 0xe9e4d6 });
          }
        }
      }
      if (run) solid(...run);
    }
  }
  /* spiral floor cut-out on the second floor, and the ceiling below it */
  const sq = new THREE.Shape([[-26, -26], [26, -26], [26, 26], [-26, 26]].map(p => new THREE.Vector2(p[0] / U, p[1] / U)));
  const hole = new THREE.Path(), R = SPIRAL.r1 + .05;
  hole.moveTo(0, 0);
  for (let i = 0; i <= 40; i++) { const a = (SPIRAL.a0 + SPIRAL.sweep * i / 40) * Math.PI / 180; hole.lineTo(Math.cos(a) * R, Math.sin(a) * R); }
  sq.holes.push(hole);
  const ring = (y, up, col) => { const g = new THREE.ShapeGeometry(sq); g.rotateX(Math.PI / 2); if (up) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals(); } g.translate(mx(SPIRAL.cx), y, mz(SPIRAL.cy)); return paint(g, col); };
  parts[2].push(ring(3, true, 0xb59f80)); ceil[1].push(ring(2.75, false, 0xf1eee4));
  /* spiral treads */
  const N = 16;
  for (let i = 0; i < N; i++) {
    const a0 = (SPIRAL.a0 + SPIRAL.sweep * i / N) * Math.PI / 180, a1 = (SPIRAL.a0 + SPIRAL.sweep * (i + 1.08) / N) * Math.PI / 180;
    const sh = new THREE.Shape();
    sh.moveTo(Math.cos(a0) * .1, Math.sin(a0) * .1);
    for (let j = 0; j <= 4; j++) { const a = a0 + (a1 - a0) * j / 4; sh.lineTo(Math.cos(a) * SPIRAL.r1, Math.sin(a) * SPIRAL.r1); }
    const g = new THREE.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: false }); g.rotateX(Math.PI / 2);
    const top = 3 * (i + .5) / N; g.translate(mx(SPIRAL.cx), top, mz(SPIRAL.cy));
    parts[1].push(paint(g, 0x4d7a5e));
    const am = (a0 + a1) / 2;
    parts[1].push(cyl(.012, .012, .9, mx(SPIRAL.cx) + Math.cos(am) * 1.06, top + .45, mz(SPIRAL.cy) + Math.sin(am) * 1.06, 0x2d3230, 6));
    parts[1].push(ball(.035, mx(SPIRAL.cx) + Math.cos(am) * 1.06, top + .92, mz(SPIRAL.cy) + Math.sin(am) * 1.06, 0x2d3230));
  }
  parts[1].push(cyl(.08, .08, 4, mx(SPIRAL.cx), 2, mz(SPIRAL.cy), 0x2d3230));
  /* straight stairs */
  for (const p of RAMPS) {
    const n = 15, l = levelOf(p.y0), len = Math.abs(p.hi - p.lo) / U, run = len / n, wide = (p.ax === 'x' ? p.r[3] - p.r[1] : p.r[2] - p.r[0]) / U, dir = Math.sign(p.hi - p.lo), rise = (p.y1 - p.y0) / n;
    for (let i = 0; i < n; i++) {
      const c = p.lo + dir * (i + .5) * run * U, top = p.y0 + rise * (i + 1) - rise * .5;
      const X = p.ax === 'x' ? mx(c) : mx((p.r[0] + p.r[2]) / 2), Z = p.ax === 'x' ? mz((p.r[1] + p.r[3]) / 2) : mz(c);
      const s = (h, y, w, col, off = 0) => parts[l].push(p.ax === 'x' ? box(run + .02, h, w, X, y, Z + off, col) : box(w, h, run + .02, X + off, y, Z, col));
      s(.05, top - .025, wide - .04, p.col); s(rise, top - rise / 2 - .03, wide - .1, 0xe9e4d6);
      if (p.skirt) s(top - p.y0, (top + p.y0) / 2, .05, 0xe9e4d6, wide / 2);
      if (p !== RAMPS[0] && i % 2 === 0) for (const e of p.ax === 'x' ? [1] : []) s(.9, top + .45, .03, 0xe9e4d6, e * wide / 2);
    }
    if (p !== RAMPS[3]) {
      const L = Math.hypot(len, p.y1 - p.y0), g = new THREE.BoxGeometry(L, .06, .06);
      g.rotateZ(-dir * -1 * Math.atan2(p.y1 - p.y0, len));
      g.translate(mx((p.lo + p.hi) / 2), (p.y0 + p.y1) / 2 + .95, mz(p === RAMPS[0] ? p.r[1] + 3 : p.r[3]));
      parts[l].push(paint(g, 0x6b3f2a));
    }
  }
  /* balustrades on the upper floors */
  const bal = (x1, y1, x2, y2, l) => {
    const L = Math.hypot(x2 - x1, y2 - y1) / U, a = -Math.atan2(y2 - y1, x2 - x1), Y = LEVEL[l];
    parts[l].push(box(L, .06, .07, mx((x1 + x2) / 2), Y + .95, mz((y1 + y2) / 2), 0x6b3f2a, a));
    const n = Math.ceil(L / .18); for (let i = 0; i <= n; i++) parts[l].push(box(.03, .92, .03, mx(x1 + (x2 - x1) * i / n), Y + .46, mz(y1 + (y2 - y1) * i / n), 0xe9e4d6));
  };
  bal(572, 437, 640, 437, 2); bal(546, 463, 600, 463, 3); bal(600, 440, 600, 463, 3);
  for (let i = 0; i < 20; i++) { const P = k => { const a = (SPIRAL.a0 + SPIRAL.sweep * k / 20) * Math.PI / 180; return [SPIRAL.cx + Math.cos(a) * 1.2 * U, SPIRAL.cy + Math.sin(a) * 1.2 * U]; }; bal(...P(i), ...P(i + 1), 2); } // guard round the spiral stair
  parts[2].push(box(27 / U, 1.9, .1, mx(408.5), 3.95, mz(448), 0xdcd4c0));
  /* brick well outside the hobby room window */
  furnish(parts);
  return { parts, glass, ceil, doors };
}

/* ---------- furniture ---------- */
export const drawersSpec = [];
function furnish(parts) {
  let l = 1;
  const add = (...g) => parts[l].push(...g);
  // solid block with collision: plan centre, size in metres
  const B = (x, y, w, d, h, col, y0 = 0, hit = true) => {
    const X = mx(x), Z = mz(y), Y = LEVEL[l] + y0;
    add(box(w, h, d, X, Y + h / 2, Z, col));
    if (hit) boxes.push({ x0: X - w / 2, x1: X + w / 2, z0: Z - d / 2, z1: Z + d / 2, y0: Y, y1: Y + h });
  };
  const hit = (x, y, w, d, h) => { const X = mx(x), Z = mz(y), Y = LEVEL[l]; boxes.push({ x0: X - w / 2, x1: X + w / 2, z0: Z - d / 2, z1: Z + d / 2, y0: Y, y1: Y + h }); };
  const table = (x, y, w, d, h, col) => { B(x, y, w, d, .05, col, h - .05, false); hit(x, y, w, d, h); for (const i of [-1, 1]) for (const j of [-1, 1]) B(x + i * (w / 2 - .06) * U, y + j * (d / 2 - .06) * U, .06, .06, h - .05, col, 0, false); };
  const chair = (x, y, f, col = 0x7a5236) => { const [dx, dy] = [[0, 1], [0, -1], [1, 0], [-1, 0]][f]; B(x, y, .44, .44, .06, col, .42, false); hit(x, y, .42, .42, .9); for (const i of [-1, 1]) for (const j of [-1, 1]) B(x + i * 4.4, y + j * 4.4, .04, .04, .42, col, 0, false); B(x + dx * 4.6, y + dy * 4.6, dx ? .04 : .44, dy ? .04 : .44, .5, col, .46, false); };
  const sofa = (x, y, w, f, col) => { const [dx, dy] = [[0, 1], [0, -1], [1, 0], [-1, 0]][f], a = dy ? [w, .85] : [.85, w]; B(x, y, a[0], a[1], .42, col); B(x + dx * 7.5, y + dy * 7.5, dy ? w : .2, dy ? .2 : w, .42, col, .42, false); for (const s of [-1, 1]) B(x + (dy ? s * (w / 2 - .09) * U : 0), y + (dy ? 0 : s * (w / 2 - .09) * U), dy ? .18 : .85, dy ? .85 : .18, .2, col, .42, false); };
  const bed = (x, y, w, f, col) => { const [dx, dy] = [[0, 1], [0, -1], [1, 0], [-1, 0]][f], a = dy ? [w, 2] : [2, w]; B(x, y, a[0], a[1], .3, 0x7a5236); B(x, y, a[0] - .04, a[1] - .04, .24, col, .3); B(x + dx * 21, y + dy * 21, dy ? w : .06, dy ? .06 : w, 1.05, 0x7a5236, 0, false); B(x + dx * 16, y + dy * 16, dy ? w * .8 : .38, dy ? .38 : w * .8, .12, 0xf4f1e8, .54, false); };
  const shelf = (x, y, w, d, h, col, fill = true) => { hit(x, y, w, d, h); const n = Math.round(h / .42); for (let i = 0; i <= n; i++) B(x, y, w, d, .03, col, Math.min(h - .03, i * h / n), false); const long = w > d; for (const s of [-1, 1]) B(x + (long ? s * w / 2 * U : 0), y + (long ? 0 : s * d / 2 * U), long ? .03 : w, long ? d : .03, h, col, 0, false); if (fill) for (let i = 0; i < n; i++) { let t = -(long ? w : d) / 2 + .08, k = i * 3; const L = (long ? w : d) / 2 - .1; while (t < L) { const bw = .08 + ((k * 37) % 7) / 40, bh = .2 + ((k * 13) % 6) / 50; const cc = [0x7b3b32, 0x3f5d55, 0xb99a5b, 0x4a5673, 0x8a8478, 0x5b4636][k % 6]; if (k % 5) B(x + (long ? (t + bw / 2) * U : 0), y + (long ? 0 : (t + bw / 2) * U), long ? bw : d * .7, long ? d * .7 : bw, bh, cc, i * h / n + .03, false); t += bw + .012; k++; } } };
  const dresser = (x, y, w, f, col, h = .85) => { const [dx, dy] = [[0, 1], [0, -1], [1, 0], [-1, 0]][f], d = .48; const back = .1; // shell with open front
    hit(x, y, dy ? w : d, dy ? d : w, h);
    B(x, y, dy ? w : d, dy ? d : w, .04, col, h - .04, false); B(x + dx * (d / 2 - .02) * U, y + dy * (d / 2 - .02) * U, dy ? w : .03, dy ? .03 : w, h, col, 0, false);
    for (const s of [-1, 1]) B(x + (dy ? s * (w / 2 - .02) * U : 0), y + (dy ? 0 : s * (w / 2 - .02) * U), dy ? .04 : d, dy ? d : .04, h, col, 0, false);
    B(x, y, dy ? w : d, dy ? d : w, .06, col, 0, false);
    for (let i = 0; i < 3; i++) drawersSpec.push({ level: l, x: mx(x), z: mz(y), y: LEVEL[l] + .08 + i * (h - .14) / 3, w: w - .1, d: d - .06, h: (h - .14) / 3 - .02, dir: [-dx, -dy], col }); };
  const toilet = (x, y) => { B(x, y, .4, .6, .42, 0xf5f4ef); B(x, y - 8, .45, .2, .8, 0xf5f4ef, 0, false); };
  const basin = (x, y, w = .8, d = .5) => { B(x, y, w, d, .82, 0xcfd2cc); B(x, y, w * .6, d * .6, .04, 0xffffff, .81, false); };
  const tub = (x, y, w, d) => { B(x, y, w, d, .55, 0xf5f4ef); B(x, y, w - .2, d - .2, .02, 0xb9c8cb, .54, false); };
  const lamp = (x, y, h0 = 0) => { const X = mx(x), Z = mz(y), Y = LEVEL[l] + h0; add(cyl(.1, .12, .03, X, Y + .015, Z, 0x6b5a3c), cyl(.02, .02, .4, X, Y + .2, Z, 0x6b5a3c), cyl(.1, .17, .22, X, Y + .47, Z, 0xf5dfa6)); };
  const rug = (x, y, w, d, col, c2) => { B(x, y, w, d, .012, col, 0, false); B(x, y, w - .3, d - .3, .014, c2, 0, false); };

  /* main floor */
  rug(620, 535, 3.2, 2.6, 0x3a4f5c, 0xc7b48a); sofa(622, 566, 2.1, 0, 0xe0d4b8); sofa(575, 535, 1.9, 3, 0x596f63); table(620, 536, 1.1, .7, .42, 0x6b3f2a);
  B(694, 498, .9, 1.4, 1, 0x2b2422); B(666, 498, .3, .8, .48, 0x2b2422); // piano, stool
  { const X = mx(686), Z = mz(570); add(cyl(.05, .05, .4, X, .2, Z, 0x5b3d28)); for (let i = 0; i < 4; i++) add(paint(new THREE.ConeGeometry(.62 - i * .13, .75, 14).translate(X, .65 + i * .43, Z), [0x2c5a40, 0x336848][i % 2], .7)); for (let i = 0; i < 26; i++) { const a = i * 2.4, h = .4 + i * .058, r = .56 - i * .0185; add(ball(.035, X + Math.cos(a) * r, h, Z + Math.sin(a) * r, [0xd8b04a, 0xb8352f, 0xf0ead6][i % 3])); } hit(686, 570, .8, .8, 2); }
  B(560, 500, .4, .8, 1.1, 0xe7e2d3); B(560, 500, .42, .5, .6, 0x2b2422, 0, false);
  table(541, 645, 3, 1.15, .75, 0x5b3322); for (let i = 0; i < 4; i++) { chair(512 + i * 19.5, 623, 1); chair(512 + i * 19.5, 667, 0); } chair(500, 645, 3); chair(582, 645, 2); B(610, 660, .45, 1.5, .95, 0x5b3322);
  { const X = mx(541), Z = mz(645); add(cyl(.01, .01, .7, X, 2.4, Z, 0xb08d44), cyl(.35, .3, .04, X, 2.05, Z, 0xb08d44)); for (let i = 0; i < 6; i++) add(cyl(.02, .02, .14, X + Math.cos(i) * .32, 2.13, Z + Math.sin(i) * .32, 0xfff1c4)); }
  table(487, 545, 1.3, 1.3, .75, 0x9a7a52); chair(487, 520, 1); chair(487, 570, 0); chair(464, 545, 3); chair(511, 545, 2); B(538, 570, .45, 1.2, .9, 0xe9e4d6);
  B(448, 475, 1.58, 1.16, .92, 0xf0f0ea); B(448, 472, 1.62, 1.42, .04, 0xc4ae8c, .9, false); B(465, 421, 2.6, .5, .9, 0xf0f0ea); B(465, 421, 2.7, .55, .04, 0xc4ae8c, .9, false); B(540, 425, .7, .75, 1.85, 0xd6d8d4); B(413, 423, .75, .6, .93, 0x3a3d3d); B(416.6, 481.4, 1.13, .56, .92, 0xf0f0ea);
  B(440, 365, 2.4, .45, .9, 0x7f927f); B(440, 365, 2.5, .5, .04, 0xc9b58c, .9, false); B(525, 365, .9, .45, 2.1, 0x7f927f);
  toilet(625, 382); basin(612, 409, .6, .4);
  table(664, 422, .7, .35, .78, 0x6b3f2a); B(604, 443, .4, .3, 2, 0x5b3322);
  sofa(660, 652, 1.6, 0, 0xc9b58c); table(654, 620, .7, .7, .5, 0xc9b58c); chair(690, 615, 2, 0xc9b58c);
  B(390, 307, .9, .35, .9, 0x94593f); B(351.9, 393, .42, .92, .84, 0xa9683a); shelf(396, 482, .35, 1.4, 1.8, 0xd9cfb8);
  B(318, 415, .35, .5, 1.7, 0xe9e4d6, 0); B(335, 454, 1.2, .35, .45, 0x7a5236);
  table(300, 520, 1.6, .8, .75, 0x5b3322); chair(300, 541, 0, 0x3a4f44); shelf(280, 466, 1.8, .3, 2.1, 0x5b3322); sofa(254, 512, 1.2, 3, 0x6b4a33);
  toilet(228, 474); basin(246, 494, .5, .4);
  for (const [y, col] of [[345, 0x44586b], [420, 0x7a2f2b]]) { B(247, y, 4.3, 1.75, .6, col, .3); B(242, y, 2.4, 1.6, .55, 0x222a2e, .88, false); for (const i of [-1, 1]) for (const j of [-1, 1]) { const g = new THREE.CylinderGeometry(.32, .32, .2, 14).rotateX(Math.PI / 2).translate(mx(247 + i * 31), .32, mz(y + j * 18)); add(paint(g, 0x1e1f20)); } }
  B(342, 414.2, 1, .4, .95, 0x7a5236);
  /* basement */
  l = 0;
  table(580, 550, 2.4, 1.3, .8, 0x6b5a3c); B(580, 550, 2.36, 1.26, .02, 0x4f7a4c, .8, false);
  { const X = mx(580), Z = mz(550), Y = LEVEL[0] + .84; add(paint(new THREE.TorusGeometry(.48, .02, 6, 30).rotateX(Math.PI / 2).scale(1.9, 1, 1).translate(X, Y, Z), 0x4a4542)); for (const [a, b, c] of [[-.3, .1, 0xb8352f], [.2, -.1, 0xe0d4b8], [.45, .12, 0x44586b]]) add(box(.18, .14, .14, X + a, Y + .06, Z + b, c)); }
  shelf(600, 582, 1.6, .3, 1.7, 0x7a6a52); shelf(436, 505, .4, 1.1, 1.8, 0x7a6a52); shelf(530, 494, 1.6, .4, 1.8, 0xf0efe8); B(465, 580, .7, .5, .45, 0xb99a5b); B(486, 580, .5, .5, .35, 0xa88a50);
  B(540, 426, .7, .7, .95, 0xf0f1ee); B(520, 426, .7, .7, .95, 0xf0f1ee); B(502, 426, .6, .5, .85, 0xcfd2cc);
  shelf(445, 422, 2.4, .4, 1.9, 0x7a6a52); B(420, 465, .6, .6, .5, 0xb99a5b);
  { const X = mx(690), Z = mz(560); add(cyl(.3, .3, 1.6, X, LEVEL[0] + .8, Z, 0xd9d8d0, 16), cyl(.05, .05, .9, X, LEVEL[0] + 2.05, Z, 0x8d8d88)); hit(690, 560, .6, .6, 1.6); B(688, 520, .9, 1, 1.5, 0x5d7079); B(688, 520, .3, .3, 1, 0x9da3a3, 1.5, false); }
  toilet(694, 425); basin(696, 455, .4, .35);
  shelf(634, 630, .4, 1.6, 1.6, 0x6b5f4d); B(696, 676, .6, .5, .5, 0xa88a50);
  B(584, 480, .9, .45, .9, 0xe9e4d6);
  /* second floor */
  l = 2;
  bed(676, 499, 1.05, 2, 0x4f86b8); bed(676, 557, 1.05, 2, 0x4f86b8); dresser(624, 583, 1.0, 0, 0x4a2a1c); lamp(618, 584, .85);
  bed(575, 558, 1.4, 2, 0xc58f7a); dresser(535, 583, 1.1, 0, 0x7a5236); B(530, 530, .4, .5, .6, 0x7a5236);
  tub(508.1, 436, .75, 1.45); toilet(540, 426); basin(542.3, 455, .35, .7);
  sofa(455, 578, 1.9, 0, 0x7a8f78); table(490, 540, .8, .8, .45, 0x9a7a52); shelf(432.9, 422, .76, .35, 1, 0xe9e4d6); B(505, 580, .8, .5, 1.1, 0x4d3a2c);
  B(290, 310, 1.2, .6, .95, 0xf0f1ee); shelf(290, 391, .9, .3, .9, 0xe9e4d6);
  bed(334, 438, 1.05, 2, 0xe8c4c0); bed(334, 486, 1.05, 2, 0xe8c4c0); B(282, 412, .45, .8, 1.3, 0xf3efe4);
  tub(191.9, 484, .8, 1.7); toilet(245, 469.2); basin(228, 503.4, .7, .4); tub(190.7, 434, .7, 1.7); toilet(245, 419.2);
  bed(228, 326, 1.4, 1, 0x4f6a58); dresser(190, 392, 1, 3, 0x7a5236);
  /* third floor */
  l = 3;
  bed(679, 510, 1.95, 2, 0xe4dcc8); B(692, 479, .45, .45, .62, 0x7a5236); B(692, 541, .45, .45, .62, 0x7a5236); lamp(692, 479, .62); lamp(692, 541, .62);
  dresser(514, 580, 1.5, 0, 0x4a2a1c); sofa(452, 556, 1.6, 0, 0xf0ede4); chair(585, 545, 0, 0xa88f8a); rug(520, 520, 3, 2, 0x7a4a42, 0xc7b48a);
  shelf(238, 377, 2.4, .5, 2, 0xe9e4d6, false); B(317.4, 420, .5, 1.6, 2, 0xe9e4d6); tub(192.9, 487.9, .8, 1.7); basin(239.3, 440, .5, 1); toilet(200, 422.4);
  tub(384.1, 395, .8, 1.6); toilet(338, 378.4); basin(332.7, 420, .5, .5);
  table(300, 540, 1.1, .5, .75, 0x7a5236); chair(300, 524, 1);
  /* rooms corrected against the 1996 plan and photographs */
  l = 2; tub(692.7, 443, .75, 1.6); toilet(666, 426.1); basin(652, 421.6, .7, .42); basin(238, 451.8, .7, .4);
  hit(351, 462, .45, .5, .68); hit(306, 438, .45, .85, .5); hit(326, 307, 1.5, .5, .92); hit(322, 334, 1.15, .32, .88); hit(618, 545, .5, .7, .5); hit(621.5, 520, .5, .5, 1.5);
  l = 3; hit(602, 582, 1.5, .42, 1.25); hit(541, 467, .26, .26, 2.5); hit(605, 467, .26, .26, 2.5); hit(651, 510, .45, 1.3, .48); hit(560, 520, .8, .8, .8);
  l = 1; for (const x of [436, 448, 460]) hit(x, 455, .36, .36, .9); hit(397, 424, .34, 1.2, .78); hit(696, 535, .24, 2.9, .78);
  l = 0; hit(432, 572, .42, .5, 1.25); hit(660, 420, .3, .3, 1.2); hit(640, 676, 1.1, .5, .6); hit(700, 640, .4, 1, .9);
  l = 3; hit(486, 522, .7, .7, 1); hit(452, 533, .95, .6, .42); hit(619.4, 441.8, 1.24, .48, .95); hit(648, 444.5, 1.1, .5, .9); hit(696, 580, .5, .5, 1.3);
  l = 2; hit(430.1, 533, .52, 1.3, .56); hit(402, 448, .6, .1, 1.9); hit(418, 448, .3, .1, 1.9); hit(202, 307, .46, .42, .6); hit(254, 307, .46, .42, .6); hit(262, 391, .7, .7, 1); hit(603, 533, .46, .42, .6); hit(429, 533, .5, 1.08, .6); hit(506, 524, .5, .7, .4); hit(305, 322, .5, .45, .3);
  l = 1; hit(456, 407.4, 2.1, .34, 2.3); hit(476, 365.4, .4, .4, .45); hit(489, 366, .36, .36, .7); hit(503, 363.4, .42, .28, .3); hit(542, 597.5, 1.6, .52, 1.8); hit(189, 469, .5, 1.6, .75); hit(206, 494.5, 1.2, .6, 1.5); hit(188, 388, .5, .65, .8); hit(338, 388, .6, .35, .6); hit(470, 708, .5, .5, 1.3); hit(561, 583, .5, .5, 1.3); hit(696, 658, .5, .5, 1.3); hit(648, 583, .4, .5, .35);
  l = 0; hit(446, 582, .75, .5, .68); hit(417, 476, .5, .7, .8); hit(441, 479, .5, .7, .2); hit(457, 480, .5, .5, .55); hit(583, 426, .7, .5, .36); hit(566, 424, .5, .65, .42); hit(505, 441, .5, .4, .3); hit(629, 663, .45, .4, .4);
}
