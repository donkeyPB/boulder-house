// The moving, sounding parts of the house: cupboards, switches, taps, piano, train, fire, and how loose things fall.
import * as THREE from 'three';
import { box, cyl, ball, join, mx, mz, LEVEL, ROOMS, WALLS, boxes, roomAt, levelOf, surfaces } from './house.js?v=12';
import spots from './spots.js?v=12';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

/* ---------- where a light switch can go: beside a doorway, on the room's own side of the wall ---------- */
function switchSpots() {
  const out = new Map(), U = 22.7;
  const clear = (x, y, l) => !boxes.some(b => mx(x) > b.x0 - .12 && mx(x) < b.x1 + .12 && mz(y) > b.z0 - .12 && mz(y) < b.z1 + .12 && b.y1 > LEVEL[l] + .95 && b.y0 < LEVEL[l] + 1.35);
  WALLS.forEach((list, l) => list.forEach(([x1, y1, x2, y2, ops = []]) => {
    const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len, horiz = Math.abs(uy) < .01, base = horiz ? x1 : y1; if (!horiz && Math.abs(ux) > .01) return;
    for (const o of ops) { if (!'odDX'.includes(o[2])) continue; for (const [e, s, pref] of [[o[1], 1, 0], [o[0], -1, 1]]) {
      const t = e - base + s * 6.5; if (t < 2.5 || t > len - 2.5 || ops.some(q => q !== o && t > q[0] - base - 4 && t < q[1] - base + 4)) continue;
      const X = x1 + ux * t, Y = y1 + uy * t; if (list.some(w => w[0] !== x1 || w[1] !== y1 || w[2] !== x2 || w[3] !== y2 ? Math.abs(w[0] - w[2]) < .1 && horiz && Math.abs(w[0] - X) < 3.5 && Y > Math.min(w[1], w[3]) - 1 && Y < Math.max(w[1], w[3]) + 1 || Math.abs(w[1] - w[3]) < .1 && !horiz && Math.abs(w[1] - Y) < 3.5 && X > Math.min(w[0], w[2]) - 1 && X < Math.max(w[0], w[2]) + 1 : false)) continue;
      for (const side of [-1, 1]) { const nx = -uy * side, ny = ux * side, px = X + nx * 1.75, py = Y + ny * 1.75, r = roomAt(mx(X + nx * 6), mz(Y + ny * 6), LEVEL[l] + .1); if (!r || r.level !== l || !clear(X + nx * 5, Y + ny * 5, l)) continue;
        const i = ROOMS.indexOf(r), was = out.get(i); if (was && was.pref <= pref) continue; out.set(i, { i, l, pref, p: V(mx(px), LEVEL[l] + 1.14, mz(py)), yaw: Math.atan2(nx, ny) }); } } }
  })); return [...out.values()];
}

export function makeInteract(C) {
  const { world, floors, active, looks, sfx, getSnd, opt, glow, say, seenRoom, segBlocked, support, lift } = C;
  const list = [], meshes = [], cups = [], steps = []; let real = null;
  const mesh = (g, mat = 'gloss') => { const m = new THREE.Mesh(g, looks.basic); m.userData.look = true; m.userData.mat = mat; meshes.push(m); return m; };
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  // a thing you can press: node in the house, an invisible box to aim at, and what it does
  function gadget(level, p, size, label, use, o = {}) {
    const node = new THREE.Group(); node.position.copy(p); node.rotation.y = o.yaw || 0; floors[level].add(node);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(...size), hidden); if (o.padAt) pad.position.copy(o.padAt); node.add(pad);
    const r = o.room ?? ROOMS.indexOf(roomAt(p.x, p.z, LEVEL[level] + .1)), g = Object.assign({ kind: 'gadget', node, pad, size, label, use, room: r, level, slack: .5 }, o); pad.userData.act = g; active.push(pad); list.push(g); return g;
  }
  const at = g => g.node.getWorldPosition(V());
  const add = (g, m) => { g.node.add(m); m.userData.room = g.room; return m; };

  /* ---------- light switches ---------- */
  const on = ROOMS.map(() => true), switches = [];
  const flip = i => { on[i] = !on[i]; real?.switchRoom(i, on[i]); C.relight(); for (const s of switches) if (s.i === i) s.lever.rotation.x = on[i] ? -.28 : .28; };
  for (const s of switchSpots()) {
    const g = gadget(s.l, s.p, [.13, .17, .09], 'Light switch', () => { sfx('click', !on[s.i]); flip(s.i); }, { yaw: s.yaw, room: s.i, touch: true, slack: .12 });
    add(g, mesh(box(.075, .118, .008, 0, 0, .004, 0xf1ece0))); const lever = add(g, mesh(box(.011, .026, .016, 0, 0, .012, 0xfbf8ef))); lever.rotation.x = -.28; switches.push({ i: s.i, lever });
  }

  /* ---------- taps, baths and toilets ---------- */
  const waterMat = new THREE.MeshStandardMaterial({ color: 0xbfd6dc, roughness: .08, transparent: true, opacity: .42, depthWrite: false });
  function tap(level, x, z, y0, y1, r, kind, label, pad) {
    let run = null; const s = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .8, y0 - y1, 10, 1, true).translate(0, (y1 - y0) / 2, 0), waterMat), ring = new THREE.Mesh(new THREE.RingGeometry(r * .8, r * 2.4, 18).rotateX(-Math.PI / 2).translate(0, y1 - y0 + .003, 0), waterMat); s.visible = ring.visible = false;
    const g = gadget(level, V(x, LEVEL[level] + y0, z), pad, label, () => { if (run) { run.stop(); run = null; } else run = getSnd()?.run(kind, at(g)) || { stop() { } }; s.visible = ring.visible = !!run; sfx('click', !!run); }, { touch: false }); g.node.add(s, ring);
    steps.push((dt, t) => { if (!run) return; s.scale.x = s.scale.z = 1 + .12 * Math.sin(t * 31); ring.scale.setScalar(1 + .25 * Math.sin(t * 17)); });
  }
  for (const [l, x, y, a, b] of spots.basins) tap(l, x, -y, a, b + .03, .007, 'water', 'Tap', [.34, .26, .34]);
  tap(1, mx(465), mz(421), 1.15, .95, .008, 'water', 'Kitchen tap', [.36, .34, .4]);
  for (const [l, x, y, a, b] of spots.tubs) tap(l, x, -y, a, b, .014, 'bath', 'Bath tap', [.4, .34, .4]);
  for (const [l, x, y, h] of spots.toilets) gadget(l, V(x, LEVEL[l] + h, -y), [.5, .4, .46], 'Toilet', function () { sfx('flush', at(this)); });

  /* ---------- piano ---------- */
  {
    const Z = mz(498), n = 47, st = .02696, WH = [0, 2, 4, 5, 7, 9, 11], x = mx(687) - .14; const down = [];
    const g = gadget(1, V(x, .675, Z), [.17, .07, n * st], 'Piano', function (p, quiet) { const k = Math.max(0, Math.min(n - 1, Math.floor((p.z - Z) / st + n / 2))); play(k); }, { slack: .6 });
    const play = k => { sfx('note', V(x, .7, Z + (k - n / 2 + .5) * st), 36 + 12 * Math.floor(k / 7) + WH[k % 7]); let m = down.find(d => d.k === k); if (!m) { m = { k, m: add(g, mesh(box(.139, .004, .0245, -.002, .0005, (k - n / 2 + .5) * st, 0x9a9588), 'gloss')) }; if (real) dress(m.m); down.push(m); } m.t = .22; m.m.visible = true; };
    g.keys = p => { const q = g.node.worldToLocal(p.clone()); return Math.abs(q.x) < .1 && q.y < .03 && q.y > -.08 && Math.abs(q.z) < n * st / 2 ? Math.floor(q.z / st + n / 2) : -1; }; g.play = play; list.piano = g;
    steps.push(dt => { for (const d of down) if (d.t > 0 && (d.t -= dt) <= 0) d.m.visible = false; });
  }

  /* ---------- hall clock ---------- */
  { const g = gadget(1, V(mx(604), 1.0, mz(443)), [.46, 2, .4], 'Grandfather clock', () => sfx('chime', at(g)), {}); let q = -1; steps.push(() => { const d = new Date(), m = d.getMinutes(); if (m % 15 === 0 && m !== q && d.getSeconds() < 2 && C.near(at(g), 12)) sfx('chime', at(g)); q = m; }); }

  /* ---------- fire ---------- */
  {
    const F = []; let lit = true, run = null; const g = gadget(1, V(mx(560) + .25, .28, mz(500)), [.3, .6, .62], 'Fireplace', () => { lit = !lit; sfx('thump', at(g), .4); if (!lit) { run?.stop(); run = null; } });
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false })); s.userData.k = i; s.renderOrder = 3; g.node.add(s); F.push(s); }
    steps.push((dt, t) => { const nearby = C.near(at(g), 8); if (lit && nearby && !run && opt.sound !== 'off') run = getSnd()?.run('fire', at(g)) || null; if (run && !nearby) { run.stop(); run = null; }
      F.forEach((s, i) => { s.visible = lit; const c = (t * (.9 + i % 3 * .23) + i * .37) % 1, w = .5 + .5 * Math.sin(i * 2.4); s.position.set(.01 + .03 * Math.sin(i * 1.7), -.2 + c * (.24 + w * .1), (i / 8 - .5) * .3 * (1 - c * .55) + Math.sin(t * 7 + i * 2) * .012); s.scale.set(.15 * (1 - c * .7), .24 * (1 - c * .55), 1); s.material.color.setRGB(1, .5 - c * .28, .13 - c * .1); s.material.opacity = Math.sin(Math.PI * Math.min(1, c * 1.1)) * .75; }); });
    g.lit = () => lit; list.fire = g;
  }

  /* ---------- tree lights ---------- */
  { const mode = { v: 0 }; gadget(1, V(mx(686), .95, mz(570)), [.9, 1.7, .9], 'Christmas tree', () => { mode.v = (mode.v + 1) % 3; sfx('click', mode.v !== 2); say(['Tree lights on', 'Tree lights twinkling', 'Tree lights off'][mode.v], 1.4); }, { slack: .9 }); list.tree = t => mode.v === 2 ? 0 : mode.v ? .35 + .65 * Math.max(0, Math.sin(t * 3.1)) : .93 + .07 * Math.sin(t * 2); }

  /* ---------- model railway ---------- */
  {
    const X = mx(580), Z = mz(550), Y = LEVEL[0] + .836, a = .92, b = .46, N = 240, arc = [0], pt = k => V(Math.cos(k / N * 2 * Math.PI) * a, 0, Math.sin(k / N * 2 * Math.PI) * b); for (let i = 1; i <= N; i++) arc.push(arc[i - 1] + pt(i).distanceTo(pt(i - 1))); const L = arc[N];
    const where = s => { s = ((s % L) + L) % L; let i = 1; while (arc[i] < s) i++; return pt(i - 1 + (s - arc[i - 1]) / (arc[i] - arc[i - 1])); };
    const col = [0x1c2a24, 0x7a2f2b, 0x3f5d55, 0xc2a45a, 0x44586b], cars = col.map((c, j) => { const g = new THREE.Group(), P = [box(.18, .012, .04, 0, .016, 0, 0x17181a)]; for (const wx of [-.06, .06]) for (const s of [-1, 1]) P.push(cyl(.011, .011, .004, 0, 0, 0, 0x55595a, 12).rotateX(Math.PI / 2).translate(wx, .011, s * .017));
      if (!j) P.push(cyl(.022, .022, .11, 0, 0, 0, c, 18).rotateZ(Math.PI / 2).translate(.035, .046, 0), box(.05, .058, .046, -.06, .05, 0, 0x8a2f2a), box(.062, .005, .054, -.06, .081, 0, 0x17181a), cyl(.009, .006, .03, .07, .08, 0, 0x17181a, 12), ball(.009, .02, .07, 0, 0xc9a24a), box(.012, .018, .05, .1, .018, 0, 0x8a2f2a)); else P.push(box(.165, .046, .046, 0, .046, 0, c), box(.17, .006, .05, 0, .0725, 0, 0x4a4d4f), box(.03, .034, .048, 0, .046, 0, 0xd9cfb8));
      const m = mesh(join(P)); m.userData.room = ROOMS.findIndex(r => r.name === 'Train room'); g.add(m); return g; });
    const lamp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(1, .85, .55) })); lamp.scale.setScalar(.09); lamp.position.set(.1, .05, 0); cars[0].add(lamp);
    let s = 1.2, v = 0, goal = 0, next = 0; const g = gadget(0, V(X + .42, LEVEL[0] + .822, Z + .56), [.16, .12, .12], 'Train control', () => { goal = goal ? 0 : .42; lever.rotation.z = goal ? -.5 : .5; sfx('click', !!goal); if (goal) sfx('whistle', at(g)); }, { touch: true, padAt: V(0, .04, 0), slack: .3 });
    add(g, mesh(join([box(.13, .05, .08, 0, .025, 0, 0x22282a), box(.1, .004, .05, 0, .052, 0, 0x9aa3a2)]))); const lever = add(g, mesh(join([cyl(.004, .004, .045, 0, .022, 0, 0xb9bfc0, 8), ball(.01, 0, .048, 0, 0xb8352f)]))); lever.position.y = .05; lever.rotation.z = .5;
    const T = new THREE.Group(); T.position.set(X, Y, Z); floors[0].add(T); T.add(...cars); const tr = ROOMS.findIndex(r => r.name === 'Train room');
    for (const c of cars) { const p = new THREE.Mesh(new THREE.BoxGeometry(.19, .1, .08), hidden); p.position.y = .045; p.userData.act = g; c.add(p); active.push(p); }
    const place = () => cars.forEach((c, j) => { const p = where(s - j * .212), q = where(s - j * .212 + .02); c.position.copy(p); c.rotation.y = -Math.atan2(q.z - p.z, q.x - p.x); }); place(); list.train = { get v() { return v; }, get s() { return s; }, T };
    steps.push(dt => { T.visible = seenRoom(tr, 0); lamp.visible = v > .02; v += Math.max(-dt * .22, Math.min(dt * .16, goal - v)); if (v < .002) { v = 0; return; } s += v * dt; place(); if (T.visible && (next -= v * dt) < 0) { next = .21; sfx('clack', cars[0].getWorldPosition(V())); } });
  }

  /* ---------- the grate over the window well: lift it and look down at the basement windows ---------- */
  { let t = 0, goal = 0, n = null; const hole = { x0: -1.74, x1: -.93, z0: .66, z1: 2.94, y0: -2, y1: -9 }; boxes.push(hole);
    const g = gadget(1, V(-.97, -.255, 1.8), [.72, .07, 2.05], 'Metal grate', () => { goal = goal ? 0 : 1; sfx(goal ? 'drawer' : 'thump', at(g), true); hole.y1 = goal ? 1.2 : -9; }, { touch: false, padAt: V(-.4, 0, 0) });
    steps.push(dt => { if (!n && real?.out) { n = real.clone('x-grate'); if (n) g.node.add(n); } g.node.visible = !!real?.out?.visible; if (t !== goal) { t += Math.sign(goal - t) * Math.min(Math.abs(goal - t), dt * 1.3); g.node.rotation.z = -1.42 * (t * t * (3 - 2 * t)); } }); list.grate = g; }

  /* ---------- cupboards and the refrigerator ---------- */
  const SW = 1.95;
  const swingCup = o => { o.leaf.rotation.y = (o.left ? 1 : -1) * o.t * SW; };
  function buildCups(R) {
    const geo = {}; for (const q of spots.cups) {
      const s = q.kind === 'door' && q.h < 1.2 ? { ...q, h: q.h + .018, z: q.z + .009 } : q; // close the slit under the drawers
      const tall = s.h > 1.2, id = s.kind === 'fridge' ? 'cup-fridge' : s.kind === 'wall' ? 'cup-wall' : tall ? 'cup-tall' : 'cup-door', src = R.clone(id); if (!src) continue; let sm = null; src.traverse(m => { if (m.isMesh && !sm) sm = m; }); src.updateMatrixWorld(true);
      const key = id + s.c, g0 = geo[key] ??= (() => { const g = sm.geometry.clone(); for (const k of ['position', 'normal', 'uv']) { const q = g.attributes[k]; if (!q) continue; const f = new Float32Array(q.count * q.itemSize); for (let i = 0; i < q.count; i++) for (let j = 0; j < q.itemSize; j++) f[i * q.itemSize + j] = q.getComponent(i, j); g.setAttribute(k, new THREE.BufferAttribute(f, q.itemSize)); } g.applyMatrix4(sm.matrixWorld); const c = g.attributes.color, n = c.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = [c.getX(i), c.getY(i), c.getZ(i)], w = Math.min(...q) > .97; for (let k = 0; k < 3; k++) a[i * 3 + k] = (w ? s.c[k] : q[k]) * 1.22; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; })();
      const node = new THREE.Group(), leaf = new THREE.Group(); node.position.set(s.x, LEVEL[s.l] + s.z, -s.y); node.rotation.y = s.rot; node.add(leaf); floors[s.l].add(node);
      const m = new THREE.Mesh(g0, sm.material); m.scale.set((s.left ? 1 : -1) * s.w / (id === 'cup-fridge' ? .343 : .45), s.h / { 'cup-fridge': 1.79, 'cup-wall': .69, 'cup-tall': 1.86, 'cup-door': .62 }[id], 1); leaf.add(m);
      const f = V(0, 0, -.3).applyAxisAngle(UP, s.rot).add(node.position), room = ROOMS.indexOf(roomAt(f.x, f.z, LEVEL[s.l] + .1)); m.userData.r = [s.m === 'wood' ? 'wood' : 'gloss', 'I', 0]; if (s.m === 'wood' && !g0.attributes.uv) m.userData.r[0] = 'gloss'; m.userData.room = room; R.dress(m);
      const o = { kind: 'cup', node: leaf, leaf, piv: node, left: s.left, t: 0, goal: 0, sign: s.left ? 1 : -1, room, level: s.l, label: s.kind === 'fridge' ? 'Refrigerator' : 'Cupboard', slack: .1 };
      // two places on the second floor have their own names (positions from the layout; q is in Blender metres)
      if (s.l === 2 && s.kind !== 'fridge') { const dc = Math.hypot(q.x + 1.476, q.y - 2.291), dh = Math.hypot(q.x + 2.07, q.y - 1.762);
        if (dh < .75 && dh < dc) { o.label = 'Laundry chute'; o.note = 'A laundry chute. One source places it in this hall; not confirmed.'; } else if (dc < .75) o.label = 'Closet'; } m.userData.act = o; active.push(m); cups.push(o); list.push(o);
    }
  }

  /* ---------- pulling doors, cupboards and drawers by hand ---------- */
  const angleAt = (o, p) => { const q = o.piv.worldToLocal(p.clone()); return Math.atan2(-q.z, q.x * (o.sign || 1)); };
  function grip(o, h, p) { o.grip = h; o.t0 = o.t; o.a0 = o.piv ? angleAt(o, p) : 0; o.p0 = p.clone(); o.when = performance.now(); h.pull = o; }
  function pull(o, p) { let t; if (o.kind === 'drawer') t = o.t0 + ((p.x - o.p0.x) * o.s.dir[0] + (p.z - o.p0.z) * o.s.dir[1]) / (o.s.d * .75); else { let d = angleAt(o, p) - o.a0; d = Math.atan2(Math.sin(d), Math.cos(d)); t = o.t0 + d / (o.swing || SW); } return Math.max(0, Math.min(1, t)); }
  function ungrip(o, h) { o.grip = null; h.pull = null; if (Math.abs(o.t - o.t0) < .04 && performance.now() - o.when < 450) return true; o.goal = o.t < .08 ? 0 : o.t > .93 ? 1 : o.t; return false; }

  /* ---------- small things that do something when you use them ---------- */
  const ACTS = [[/radio/i, 'radio'], [/handset|phone/i, 'dial'], [/engine/i, 'whistle'], [/globe/i, 'spin'], [/spray|perfume/i, 'spray'], [/clock/i, 'ring'], [/ornament|bell/i, 'ring'], [/keys|jar|tin|toolbox|blocks|brush|glasses/i, 'rattle'], [/book|magazine/i, 'paper'], [/car\b/i, 'rattle']];
  const actOf = o => o.ev ? null : o.act_ ??= (ACTS.find(([r]) => r.test(o.p.name)) || [0, ''])[1];
  const WORD = { radio: 'Switch on', dial: 'Listen', whistle: 'Blow whistle', spin: 'Spin it', spray: 'Spray', ring: 'Ring it', rattle: 'Shake it', paper: 'Flick through' };
  function act(o) { const k = actOf(o), p = o.node.getWorldPosition(V()); if (!k) return false;
    if (k === 'radio' || k === 'dial') { if (o.run) { o.run.stop(); o.run = null; } else o.run = getSnd() && opt.sound !== 'off' ? getSnd().run(k, p) : { stop() { } }; sfx('click', !!o.run); }
    else if (k === 'spin') { o.spin = 9; sfx('click', true); } else sfx(k, p); return true; }

  /* ---------- falling, tumbling, rolling ---------- */
  const ROUND = /ball|ornament|mug|can|jar|globe|thermos|candle|tin|bottle|vase/i;
  const ext = (q, s) => { const m = new THREE.Matrix4().makeRotationFromQuaternion(q).elements; return Math.abs(m[1]) * s[0] / 2 + Math.abs(m[5]) * s[1] / 2 + Math.abs(m[9]) * s[2] / 2; };
  const cen = (o, q = o.node.quaternion) => V(0, o.p.size[1] / 2, 0).applyQuaternion(q);
  function knock(o, v, spin) { if (o.p.fixed || o.held) return; o.falling = true; o.vel = v.clone(); o.vy = v.y; o.w = spin || V(v.z, 0, -v.x).multiplyScalar(3); }
  function fall(o, dt, items) {
    const s = o.p.size, n = o.node, q = n.quaternion; o.w ??= V(); const c = n.position.clone().add(cen(o)), R = Math.min(...s) / 2 + .01; o.vy -= 9.8 * dt;
    const nx = V(c.x + o.vel.x * dt, c.y, c.z + o.vel.z * dt);
    const side = boxes.some(b => nx.x > b.x0 && nx.x < b.x1 && nx.z > b.z0 && nx.z < b.z1 && c.y < b.y1 - .02 && c.y > b.y0 && !(c.x > b.x0 && c.x < b.x1 && c.z > b.z0 && c.z < b.z1));
    if (side || segBlocked(c, nx)) { if (o.vel.length() > .5) sfx('thump', c, Math.min(1, o.vel.length() * .25)); o.vel.multiplyScalar(-.3); o.w.multiplyScalar(.5); } else { c.x = nx.x; c.z = nx.z; }
    const y0 = c.y; c.y += o.vy * dt; const a = o.w.length() * dt; if (a > 1e-5) q.premultiply(new THREE.Quaternion().setFromAxisAngle(o.w.clone().normalize(), a)).normalize();
    let e = ext(q, s); const y = support(c.x, c.z, Math.max(y0, c.y)); if (y < -90) return 'lost';
    for (const u of items) { if (u === o || u.held || u.ev || u.falling || u.level !== o.level || u.p.fixed) continue; const d = u.node.position, r = (Math.min(s[0], s[2]) + Math.min(u.p.size[0], u.p.size[2])) / 2; if (Math.abs(d.x - c.x) > .4 || Math.abs(d.z - c.z) > .4 || c.y - e > d.y + u.p.size[1] || c.y + e < d.y) continue; const k = Math.hypot(d.x - c.x, d.z - c.z), sp = Math.hypot(o.vel.x, o.vel.z); if (k < r && sp > .35) { const dir = V(d.x - c.x, 0, d.z - c.z).normalize(); knock(u, dir.multiplyScalar(sp * .6)); sfx('thump', c, .4); o.vel.multiplyScalar(.45); } }
    if (c.y - e <= y) {
      c.y = y + e; const round = ROUND.test(o.p.name);
      if (o.vy < -.5) sfx('land', c, Math.max(...s), -o.vy, /note|paper|book|magazine/i.test(o.p.name) && 'paper');
      if (o.vy < -1.1) { o.vy *= round ? -.42 : -.27; o.vel.multiplyScalar(.62); o.w.multiplyScalar(.5).add(V(Math.random() - .5, 0, Math.random() - .5).multiplyScalar(-o.vy * 2.2)); }
      else {
        o.vy = 0; const m = new THREE.Matrix4().makeRotationFromQuaternion(q), ax = [0, 1, 2].map(i => V().setFromMatrixColumn(m, i)), lo = Math.min(...s); let best = null; // tip over onto the nearest steady side
        ax.forEach((v, i) => { const d = Math.abs(v.y) - (s[i] > lo * 2.4 && Math.abs(v.y) < .985 ? .6 : 0); if (!best || d > best.d) best = { d, v, i }; });
        const rolls = round && best.i !== 1 && o.vel.length() > .05; o.vel.multiplyScalar(Math.exp(-dt * (rolls ? 1.1 : 8)));
        if (rolls) o.w.set(o.vel.z, 0, -o.vel.x).divideScalar(R); else {
          o.w.set(0, 0, 0); const to = new THREE.Quaternion().setFromUnitVectors(best.v, V(0, Math.sign(best.v.y) || 1, 0)).multiply(q), g = q.angleTo(to); q.slerp(to, Math.min(1, dt * 13)); if (g < .015 && o.vel.length() < .05) { q.copy(to); o.falling = false; o.vel.set(0, 0, 0); } }
        e = ext(q, s); c.y = y + e;
      }
    }
    n.position.copy(c).sub(cen(o));
  }

  /* ---------- numbered markers beside logged evidence ---------- */
  const marks = new Map();
  function marker(o, n) {
    if (marks.has(o) || o.p.onDoor || o.p.fixed && o.p.h > .05) return; let p = null; for (const [dx, dz] of [[.24, .14], [-.24, .14], [.24, -.14], [-.24, -.14], [0, .3], [.34, 0], [-.34, 0]]) { const x = o.home.x + dx, z = o.home.z + dz; if (Math.abs(support(x, z, o.home.y + .1) - o.home.y) < .03 && !segBlocked(o.home.clone().setY(o.home.y + .1), V(x, o.home.y + .1, z))) { p = V(x, o.home.y, z); break; } } if (!p) return;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#f3c51c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#14160f'; g.font = '800 92px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const G = new THREE.Group(), M = new THREE.MeshStandardMaterial({ map: t, roughness: .5, side: THREE.DoubleSide }); for (const s of [1, -1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(.085, .11), M); q.position.set(0, .05, s * .022); q.rotation.set(-.42, 0, 0); const h = new THREE.Group(); h.rotation.y = s < 0 ? Math.PI : 0; q.position.z = .022; h.add(q); G.add(h); }
    G.position.copy(p); floors[o.p.level].add(G); const e = C.eye(); G.rotation.y = Math.atan2(e.x - p.x, e.z - p.z); marks.set(o, G);
  }

  const dress = m => { m.userData.r = [m.userData.mat, 'I', 0]; m.userData.look = false; real.dress(m); };
  return {
    list, cups, on, flip, grip, pull, ungrip, act, actOf, word: o => o.run ? 'Switch off' : WORD[actOf(o)], knock, fall, marker, clearMarks() { for (const g of marks.values()) g.removeFromParent(); marks.clear(); },
    realize(R) { real = R; meshes.forEach(dress); buildCups(R); for (const [l, x, y, z, p, r, c] of R.lamps) { if (z < .6 || z > 1.3 && z < 1.5 || c && c[1] < .7 || z > 2.1 && z < 2.2) continue; const i = ROOMS.indexOf(roomAt(x, -y, LEVEL[l] + .1)); if (i >= 0) gadget(l, V(x, LEVEL[l] + z, -y), [.34, .34, .34], 'Lamp', () => { sfx('click', !on[i]); flip(i); }, { room: i, slack: .35 }); } },
    step(dt) {
      const t = performance.now() / 1000; for (const f of steps) f(dt, t); real?.fade(dt);
      for (const o of cups) { if (!o.grip && o.t !== o.goal) { const was = o.t; o.t += Math.sign(o.goal - o.t) * Math.min(Math.abs(o.goal - o.t), dt * 2.9); if (o.t === 0 && was > 0) sfx('cupboard', o.piv.getWorldPosition(V()), false); } swingCup(o); if (o.note) { if (o.t > .05 && !o.told) { o.told = true; say(o.note, 5); } else if (o.t === 0) o.told = false; } }
      for (const g of list) { const n = g.piv || g.node; if (n) n.visible = C.mode() !== 'walk' || seenRoom(g.room, g.level) && C.near(n.position, g.kind === 'cup' ? 5 : g.label === 'Fireplace' ? 12 : 7); }
    }
  };
}
