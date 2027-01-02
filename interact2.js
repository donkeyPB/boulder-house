// More things to use round the house: televisions, blinds, cabinets, laundry and oven doors, instruments, lamps,
// and the porch and mailbox. Same gadget pattern as interact.js. Nothing here is part of the case.
import * as THREE from 'three';
import { box, cyl, ball, join, mx, mz, LEVEL, ROOMS, boxes, roomAt } from './house.js?v=12';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const N = Math.PI, S = 0, E = Math.PI / 2, W = -Math.PI / 2; // the way a thing's front faces

export function addInteract2(act, C) {
  const { floors, active, looks, sfx, getSnd, opt, glow, say, items } = C;
  const meshes = [], mine = [], live = new Set(), state = {}; let real = null, placed = false;
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const dress = m => { m.userData.r = [m.userData.mat || 'gloss', 'I', 0]; m.userData.look = false; real.dress(m); };

  function gadget(id, level, x, y, z, yaw, size, label, use, o = {}) { // x, z in plan units, y above that floor
    const node = new THREE.Group(); node.position.set(mx(x), LEVEL[level] + y, mz(z)); node.rotation.y = yaw; floors[level].add(node);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(...size), hidden); if (o.padAt) pad.position.copy(o.padAt); node.add(pad);
    const r = roomAt(mx(x) + Math.sin(yaw) * .25, mz(z) + Math.cos(yaw) * .25, LEVEL[level] + .1);
    const g = { kind: 'gadget', id, node, pad, size, label, use, room: ROOMS.indexOf(r), level, slack: .55, touch: false, ...o }; pad.userData.act = g; active.push(pad); act.list.push(g); mine.push(g); return g;
  }
  const add = (g, geo, mat, parent = g.node) => { const m = new THREE.Mesh(geo, looks.basic); m.userData.look = true; m.userData.mat = mat; m.userData.room = g.room; parent.add(m); meshes.push(m); if (real) dress(m); return m; };
  const at = g => g.node.getWorldPosition(V());
  const snd = () => opt.sound !== 'off' ? getSnd() : null;
  const sprite = (g, size, x, y, z, col, opacity = .8) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false, color: col, opacity })); s.scale.setScalar(size); s.position.set(x, y, z); s.visible = false; s.renderOrder = 3; g.node.add(s); return s; };
  // move a value towards its goal; costs nothing once it has arrived
  function slide(o, speed, apply) { o.t ??= 0; o.goal = o.goal ? 0 : 1; live.add(o.tw ??= dt => { o.t += Math.sign(o.goal - o.t) * Math.min(Math.abs(o.goal - o.t), dt * speed); apply(o.t * o.t * (3 - 2 * o.t), o.t); return o.t !== o.goal; }); }
  const later = (s, f) => { let t = s; live.add(dt => (t -= dt) > 0 || (f(), false)); };
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };

  /* ---------- televisions: off, static, a made-up weather card ---------- */
  const noise = canvasTex(128, 96, g => { for (let y = 0; y < 96; y += 2) for (let x = 0; x < 128; x += 2) { const v = 30 + Math.random() * 180 | 0; g.fillStyle = `rgb(${v},${v},${v + 8})`; g.fillRect(x, y, 2, 2); } });
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  const weather = canvasTex(256, 192, g => {
    g.fillStyle = '#17324f'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#e8eef4'; g.textAlign = 'center';
    g.font = '700 22px system-ui, sans-serif'; g.fillText('TONIGHT', 128, 34); g.font = '800 64px system-ui, sans-serif'; g.fillText('\u22126\u00b0', 128, 108);
    g.font = '600 20px system-ui, sans-serif'; g.fillText('Light snow, clearing late', 128, 142); g.fillText('Roads icy after dark', 128, 170);
    for (let i = 0; i < 40; i++) g.fillRect((i * 67) % 256, (i * 37) % 60 + 40 * (i % 2), 2, 2);
  });
  function tv(id, level, x, z, base, yaw, sc) {
    const m = new THREE.MeshBasicMaterial({ map: noise, toneMapped: false }), screen = new THREE.Mesh(new THREE.PlaneGeometry(.31 * sc, .232 * sc), m); screen.visible = false;
    let mode = 0, run = null;
    const g = gadget(id, level, x, base + .258 * sc, z, yaw, [.4 * sc, .41 * sc, .36 * sc], 'Television', () => {
      mode = (mode + 1) % 3; run?.stop(); run = null; screen.visible = mode > 0; sfx('click', mode > 0);
      if (mode === 1) { m.map = noise; m.color.setScalar(.8); run = snd()?.run('water', at(g)) || null; live.add(() => { if (mode !== 1) return false; noise.offset.set(Math.random(), Math.random()); return g.node.visible || (run?.stop(), run = null, mode = 0, screen.visible = false); }); }
      if (mode === 2) { m.map = weather; m.color.setScalar(1); sfx('ring', at(g)); }
    });
    screen.position.z = .175 * sc + .004; g.node.add(screen); g.state = () => mode;
  }
  tv('tv-play', 2, 430.2, 530, .56, E, 1.35);
  tv('tv-parents', 3, 648, 445.3, .9, S, 1.5);

  /* ---------- roller blinds ---------- */
  function blind(id, level, x, z, yaw, width, col = 0xd9ccae) {
    const w = width / 22.7 - .14, o = {};
    const g = gadget(id, level, x, 2.17, z, yaw, [w, 1.2, .03], 'Window blind', () => { sfx('drawer', at(g), !o.goal); slide(o, 1.2, k => { sheet.visible = k > .001; sheet.scale.y = Math.max(.001, k * 1.27); hem.position.y = -k * 1.27; }); }, { padAt: V(0, -.55, .1), slack: .25 });
    add(g, cyl(.028, .028, w + .04, 0, 0, 0, col, 10).rotateZ(Math.PI / 2).translate(0, 0, .105), 'paint');
    const sheet = add(g, box(w, 1, .004, 0, -.5, 0, col, 0, 1), 'paint'); sheet.position.z = .11; sheet.visible = false; sheet.scale.y = .001;
    const hem = new THREE.Group(); g.node.add(hem); add(g, box(w + .01, .028, .018, 0, -.022, .112, 0x6b5a3c), 'gloss', hem); g.state = () => o.goal || 0;
  }
  blind('blind-living', 1, 703, 535, W, 70);
  blind('blind-dining', 1, 505, 716, N, 50);
  blind('blind-breakfast', 1, 424, 540, E, 50);
  blind('blind-pantry', 1, 475, 359, S, 70);
  blind('blind-study', 1, 300, 557, N, 50);
  blind('blind-sunroom', 1, 703, 627.5, W, 51);
  blind('blind-guest', 2, 230, 300, S, 40);
  blind('blind-play', 2, 460, 415, S, 40);
  blind('blind-southguest', 2, 568.5, 590, N, 47);
  blind('blind-parents', 3, 460, 587, N, 40);
  blind('blind-dressing', 3, 182, 392.5, E, 25);

  /* ---------- mirror cabinets over the basins ---------- */
  function cabinet(id, level, x, z, yaw, y, mw, mh) {
    const w = mw + .12, h = mh + .13, o = {};
    const g = gadget(id, level, x, y, z, yaw, [w, h, .06], 'Mirror cabinet', () => { sfx('cupboard', at(g), !o.goal); slide(o, 2.4, k => { door.rotation.y = -k * 1.75; inside.visible = k > 0; }); }, { padAt: V(0, 0, .17), slack: .12 });
    add(g, join([box(.012, h, .095, -w / 2, 0, .118, 0xe9e6da, 0, 1), box(.012, h, .095, w / 2, 0, .118, 0xe9e6da, 0, 1), box(w, .012, .095, 0, h / 2 - .006, .118, 0xe9e6da, 0, 1), box(w, .012, .095, 0, -h / 2 + .006, .118, 0xe9e6da, 0, 1)]), 'gloss');
    const P = [box(w - .012, h - .012, .004, 0, 0, .114, 0xd8d5cb, 0, 1)];
    for (const sy of [-h / 6, h / 6]) P.push(box(w - .02, .008, .045, 0, sy, .139, 0xf4f1e8, 0, 1));
    [[-.3, -1, 0x6f93a8], [-.12, -1, 0xe8e2d0], [.2, -1, 0x8aa06a], [-.22, 1, 0xf1eee4], [.08, 1, 0xc79bb0], [.28, 1, 0x6f93a8]].forEach(([dx, row, c], i) => P.push(cyl(.018, .018, .06 + (i % 3) * .018, dx * w, row * h / 6 + .038 + (i % 3) * .009, .138, c, 10)));
    const inside = add(g, join(P), 'gloss'); inside.visible = false;
    const door = new THREE.Group(); door.position.set(-w / 2 - .006, 0, .172); g.node.add(door);
    add(g, box(w + .022, h + .02, .014, w / 2 + .006, 0, 0, 0x8a7458, 0, 1), 'gloss', door);
    add(g, box(w - .035, h - .037, .004, w / 2 + .006, 0, .01, 0xdbe6ea, 0, 1), 'mirror', door); g.state = () => o.goal || 0;
  }
  cabinet('cab-guest', 2, 238, 458, N, 1.5, .52, .66);
  cabinet('cab-burke', 2, 652, 415, S, 1.52, .48, .6);
  cabinet('cab-family', 2, 548, 455, W, 1.5, .45, .6);
  cabinet('cab-west', 3, 247, 440, W, 1.45, .7, .7);
  cabinet('cab-north', 3, 325, 420, E, 1.45, .45, .6);

  /* ---------- oven, washer and dryer ---------- */
  {
    const o = {};
    const g = gadget('oven', 1, 413, 0, 423, S, [.68, .58, .05], 'Oven door', () => { sfx('cupboard', at(g), !o.goal); slide(o, 1.8, k => { door.rotation.x = k * 1.5; cav.visible = lamp.visible = k > 0; }); }, { padAt: V(0, .45, .39), slack: .12 });
    const cav = add(g, join([box(.64, .5, .002, 0, .45, .366, 0x14120f, 0, 1), ...[.34, .52].flatMap(y => [box(.58, .006, .004, 0, y, .37, 0x9da3a3), ...[-.2, -.07, .07, .2].map(x => box(.006, .03, .004, x, y - .012, .37, 0x9da3a3))])]), 'metal'); cav.visible = false;
    const lamp = sprite(g, .3, .2, .6, .39, 0xffc070, .5);
    const door = new THREE.Group(); door.position.set(0, .17, .377); g.node.add(door);
    add(g, join([box(.68, .56, .016, 0, .28, 0, 0x2f3133, 0, 1), box(.5, .012, .022, 0, .51, .026, 0xb9bfc0), box(.012, .02, .02, -.24, .506, .012, 0xb9bfc0), box(.012, .02, .02, .24, .506, .012, 0xb9bfc0)]), 'gloss', door);
    add(g, box(.46, .25, .004, 0, .29, .01, 0x07090a, 0, 1), 'black', door); g.state = () => o.goal || 0;
  }
  for (const [id, x, label] of [['dryer', 520, 'Dryer door'], ['washer', 540, 'Washer door']]) { // both load from the front: things stand on their tops
    const o = {};
    const g = gadget(id, 0, x, 0, 426, S, [.5, .5, .05], label, () => { sfx('cupboard', at(g), !o.goal); slide(o, 2, k => { door.rotation.y = -k * 1.8; drum.visible = k > 0; }); }, { padAt: V(0, .47, .38), slack: .12 });
    const disc = (r, h, z, col, n = 24) => cyl(r, r, h, 0, 0, 0, col, n).rotateX(Math.PI / 2).translate(0, .47, z);
    const drum = add(g, join([disc(.2, .002, .356, 0x2a2d30), ball(.07, -.06, .36, .33, id === 'dryer' ? 0x6f93a8 : 0x7a4a42), ball(.06, .07, .37, .325, 0xe8ddd0)]), 'metal'); drum.visible = false;
    const door = new THREE.Group(); door.position.set(-.23, 0, .372); g.node.add(door);
    add(g, disc(.23, .022, 0, 0xeff0ec).translate(.23, 0, 0), 'gloss', door);
    add(g, join([disc(.15, .006, .014, 0x223038).translate(.23, 0, 0), box(.02, .09, .02, .42, .47, .02, 0x9da3a3)]), 'gloss', door); g.state = () => o.goal || 0;
  }

  /* ---------- sliding closet doors in the dressing room ---------- */
  {
    const o = {}, len = 1.5;
    const g = gadget('closet', 3, 385, 0, 452.5, W, [len, 2, .09], 'Closet doors', () => { sfx('drawer', at(g), !o.goal); slide(o, 1.4, k => { a.position.x = -len / 4 + k * (len / 2 - .03); }); }, { padAt: V(0, 1.02, 0), slack: .15 });
    add(g, join([box(len + .04, .05, .09, 0, 2.045, -.012, 0x6b5a3c), box(len, .012, .07, 0, .001, -.012, 0x6b5a3c)]), 'wood');
    const panel = (x, z) => { const p = new THREE.Group(); p.position.set(x, 0, z); g.node.add(p); add(g, join([box(len / 2 + .02, 2, .022, 0, 1.018, 0, 0xe9e4d6), ...[.56, 1.46].map(y => box(len / 2 - .14, .8, .006, 0, y, .013, 0xddd6c4)), box(.022, .16, .012, len / 4 - .05, 1.06, .02, 0xb08d44)]), 'gloss', p); return p; };
    const a = panel(-len / 4, .012); panel(len / 4, -.03); g.state = () => o.goal || 0;
    boxes.push({ x0: mx(383.6), x1: mx(386), z0: mz(435.5), z1: mz(469.5), y0: LEVEL[3], y1: LEVEL[3] + 2 });
  }

  /* ---------- music: ukuleles, a toy xylophone, the playroom boombox ---------- */
  const tune = (g, notes, gap) => { let i = 0, t = 0; const p = at(g); live.add(dt => { if ((t -= dt) > 0) return true; if (snd()) sfx('note', p, notes[i]); t = gap; return ++i < notes.length; }); g.plays = (g.plays || 0) + 1; };
  for (const [id, level, x, z] of [['uke-living', 1, 654, 586], ['uke-play', 2, 512, 512.5]]) {
    let n = 0; const g = gadget(id, level, x, .29, z, S, [.2, .54, .14], 'Ukulele', () => { tune(g, [[67, 60, 64, 69], [65, 69, 72, 77], [67, 71, 74, 79], [72, 67, 64, 60]][n++ % 4], .045); }, { touch: true }); g.state = () => g.plays || 0;
  }
  {
    const cols = [0xb8352f, 0xd98a4b, 0xd8b04a, 0x4f7a5c, 0x3f8a8a, 0x3f6d8e, 0x5b4a7a, 0xa3557a], scale = [72, 74, 76, 77, 79, 81, 83, 84];
    const g = gadget('xylophone', 2, 490, .45, 533.5, S, [.34, .07, .15], 'Toy xylophone', p => {
      const q = g.node.worldToLocal(p.clone()), i = Math.max(0, Math.min(7, Math.floor((q.x + .16) / .04))); sfx('note', at(g), scale[i]); bars[i].position.y = -.004; later(.15, () => { bars[i].position.y = 0; }); g.plays = (g.plays || 0) + 1;
    }, { touch: true, padAt: V(0, .03, 0), slack: .12 });
    add(g, join([box(.34, .012, .018, 0, .002, -.035, 0x7a5236), box(.34, .012, .018, 0, .002, .035, 0x7a5236), box(.12, .008, .008, 0, 0, .085, 0x7a5236), ball(.012, .07, .008, .085, 0xb8352f)]), 'wood');
    const bars = cols.map((c, i) => add(g, box(.032, .01, .125 - i * .007, -.14 + i * .04, .016, 0, c), 'gloss')); g.state = () => g.plays || 0;
  }
  {
    let on = false, next = 0, i = 0; const beat = [48, 0, 60, 0, 55, 0, 60, 63, 46, 0, 58, 0, 53, 0, 58, 62];
    const g = gadget('boombox', 2, 435.4, 1.24, 422, S, [.74, .48, .22], 'Boombox', () => {
      on = !on; sfx('click', on); led.visible = on; i = 0; next = 0;
      if (on) live.add(dt => { if (!on) return false; if (!g.node.visible) { on = false; led.visible = false; return false; } if ((next -= dt) <= 0) { next += .24; if (beat[i] && snd()) sfx('note', at(g), beat[i]); i = (i + 1) % beat.length; } return true; });
    }, { touch: true });
    const led = sprite(g, .07, .22, .1, .12, 0x60ff90); g.state = () => on;
  }

  /* ---------- desk lamps, the study telephone, the boiler and the wall clock ---------- */
  for (const [id, level, x, z] of [['lamp-study', 1, 312, 523], ['lamp-bay', 3, 312, 543]]) {
    let on = false; const g = gadget(id, level, x, 1.2, z, S, [.2, .9, .55], 'Desk lamp', () => { on = !on; sfx('click', on); a.visible = b.visible = on; }, { touch: true });
    const a = sprite(g, .22, -.01, .33, .19, 0xffd9a0, .95), b = sprite(g, .8, -.01, .12, .19, 0xffc878, .3); g.state = () => on;
  }
  {
    const o = {}; let run = null;
    const g = gadget('phone', 1, 288, .75, 515, S, [.24, .1, .18], 'Desk telephone', () => {
      run?.stop(); run = null; sfx('click', true); slide(o, 4, k => { hand.position.set(-.05 * k, .11 * k, .06 * k); hand.rotation.z = .35 * k; }); if (o.goal) { run = snd()?.run('dial', at(g)) || null; live.add(() => { if (!o.goal) return false; if (g.node.visible) return true; run?.stop(); run = null; return false; }); }
    }, { touch: true, padAt: V(0, .05, 0), slack: .15 });
    add(g, join([box(.2, .035, .15, 0, .0175, 0, 0x2b2f31), box(.09, .004, .08, .035, .035, .012, 0x55605c), ...[0, 1, 2].flatMap(r => [0, 1, 2].map(c => box(.016, .006, .012, .013 + c * .022, .038, -.01 + r * .022, 0xe9e4d6)))]), 'gloss');
    const hand = new THREE.Group(); g.node.add(hand); add(g, join([box(.042, .024, .17, -.065, .052, 0, 0x2b2f31), box(.05, .02, .045, -.065, .037, -.064, 0x2b2f31), box(.05, .02, .045, -.065, .037, .064, 0x2b2f31)]), 'gloss', hand); g.state = () => o.goal || 0;
  }
  {
    let on = false; const g = gadget('boiler', 0, 688, 1, 520, W, [.24, .18, .05], 'Boiler window', () => { on = !on; flame.visible = on; sfx('thump', at(g), .4); if (on) sfx('spray', at(g)); }, { padAt: V(0, 0, .48), slack: .15 });
    add(g, join([box(.16, .1, .006, 0, 0, .467, 0x9da3a3), box(.12, .064, .004, 0, 0, .472, 0x07090a)]), 'metal');
    const flame = sprite(g, .17, 0, 0, .482, 0x5a8cff, .95); g.state = () => on;
  }
  {
    let n = 0; const g = gadget('wallclock', 1, 441, 2, 487.4, N, [.34, .34, .08], 'Kitchen clock', () => { n++; let k = 0, t = 0; const p = at(g); live.add(dt => { if ((t -= dt) > 0) return true; sfx('clack', p); t = .5; return ++k < 8; }); }, { padAt: V(0, 0, .04) }); g.state = () => n;
  }

  /* ---------- outside: doorbell, porch light and the mailbox ---------- */
  let bell, porch;
  {
    let n = 0; bell = gadget('doorbell', 1, 442 + 11.74 * 22.7, 1.15, 500 - 1.36 * 22.7, E, [.1, .14, .07], 'Doorbell', () => { n++; const p = at(bell); sfx('note', p, 76); later(.45, () => sfx('note', p, 72)); }, { touch: true, slack: .15 });
    add(bell, box(.07, .11, .014, 0, 0, 0, 0xb08d44), 'metal'); add(bell, cyl(.017, .017, .012, 0, 0, 0, 0xf4f1e8, 16).rotateX(Math.PI / 2).translate(0, 0, .012), 'gloss'); bell.state = () => n;
    let on = false; porch = gadget('porchlight', 1, 442 + 11.74 * 22.7, 1.15, 500 - 2.87 * 22.7, E, [.1, .14, .07], 'Porch light switch', () => { on = !on; sfx('click', on); lever.rotation.x = on ? -.28 : .28; a.visible = on; }, { touch: true, slack: .15 });
    add(porch, box(.075, .118, .012, 0, 0, 0, 0xf1ece0), 'gloss'); const lever = add(porch, box(.012, .028, .016, 0, 0, .012, 0x8a8478), 'gloss'); lever.rotation.x = .28;
    const a = sprite(porch, 1.5, 0, 0, 0, 0xffb866, .75); porch.lantern = a; porch.state = () => on;
  }
  {
    const o = {}, X = 442 + 20.05 * 22.7, Z = 500 - 3.35 * 22.7, base = -1.49;
    const g = gadget('mailbox', 1, X, base, Z, E, [.3, .3, .52], 'Mailbox', () => { sfx('cupboard', at(g), !o.goal); slide(o, 2.5, k => { door.rotation.x = k * 1.7; }); }, { padAt: V(0, 1.16, 0), slack: .15 });
    add(g, join([box(.08, 1.05, .08, 0, .525, -.04, 0x5b3d28), box(.24, .015, .44, 0, 1.05, 0, 0x2f4a42), box(.015, .2, .44, -.112, 1.16, 0, 0x2f4a42), box(.015, .2, .44, .112, 1.16, 0, 0x2f4a42), box(.24, .2, .015, 0, 1.16, -.213, 0x2f4a42),
      cyl(.12, .12, .44, 0, 0, 0, 0x2f4a42, 20).rotateX(Math.PI / 2).scale(1, .6, 1).translate(0, 1.26, 0), box(.008, .14, .02, .128, 1.17, -.08, 0xa3362f), box(.008, .05, .07, .128, 1.27, -.055, 0xa3362f)]), 'gloss');
    const door = new THREE.Group(); door.position.set(0, 1.065, .228); g.node.add(door);
    add(g, join([box(.238, .245, .012, 0, .115, 0, 0x3a5a50, 0, 1), box(.04, .018, .016, 0, .2, .012, 0xb9bfc0)]), 'gloss', door); g.state = () => o.goal || 0;
    boxes.push({ x0: mx(X) - .22, x1: mx(X) + .22, z0: mz(Z) - .12, z1: mz(Z) + .12, y0: base, y1: base + 1.35 });
  }

  /* ---------- hooks into interact.js ---------- */
  const step0 = act.step, realize0 = act.realize;
  act.step = dt => {
    step0(dt);
    if (live.size) for (const f of live) if (!f(dt)) live.delete(f);
    if (!placed && getSnd()) { placed = true; getSnd().place('clock', V(mx(441), LEVEL[1] + 2, mz(487)), 3.5); getSnd().place('clock', V(mx(602), LEVEL[3] + 1.2, mz(583.5)), 3.5); }
  };
  act.realize = R => {
    realize0(R); real = R; meshes.forEach(dress);
    for (const o of items) if (o.p.id.startsWith('i2-')) o.node.children[0].traverse(m => { if (m.isMesh && m.userData.look) { m.userData.mat = 'gloss'; m.userData.room = ROOMS.indexOf(roomAt(o.home.x, o.home.z, LEVEL[o.p.level] + .1)); dress(m); } });
    // sit the bell, the switch and the lantern glow on the porch wall as built
    const ray = new THREE.Raycaster(); ray.camera = new THREE.PerspectiveCamera();
    for (const g of [bell, porch]) { const p = g.node.position, root = R.out; if (!root) break; root.updateMatrixWorld(true); ray.set(V(12.7, p.y, p.z), V(-1, 0, 0)); ray.far = 1.6;
      const hit = [...ray.intersectObjects([root, ...R.floors], true)].find(h => h.object.isMesh); if (hit && hit.point.x > 11.3 && hit.point.x < 12.2) p.x = hit.point.x + .01; }
    porch.lantern.position.set(porch.node.position.z + 2.115, .8, 12.3 - porch.node.position.x); // the lantern, in the switch's own frame (facing east)
  };
  act.i2 = { mine, live };
}
