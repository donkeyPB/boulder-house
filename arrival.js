// The arrival: night, police cars at the kerb, an officer at the gate, your choice of music and a pair of headphones.
// Nothing here is a real department, badge or person. The camera is never moved for you.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const START = { out: true, spot: [30.4, -1.62, 0], yaw: Math.PI / 2, pitch: -.03 }; // in the road, facing the house
const STREET = -1.62, WALK = -1.5;
// plan metres: x east, y north (three's z is -y); every car faces north
const CARS = [['car', 24.3, 5.8], ['car', 24.3, -4.8], ['unmarked', 29.2, -4]];
const OFFICER = { x: 21.3, y: 3.7, face: 1.1 };
const TAPE = [[-2.6, 1.75], [2.95, 5.6]], TAPE_X = 21.65; // the gap between them is the way in
const CONES = [[22.15, 1.55], [22.15, 3.15]];
const FALLBACK = [['jazz', 'Late-night jazz'], ['soothing', 'Soothing'], ['synth', '80s synth'], ['on', 'Case score'], ['off', 'No music']].map(([id, label]) => ({ id, label }));

export function makeArrival(h) {
  const { scene, opt, store, $ } = h;
  opt.policeLights ??= matchMedia('(prefers-reduced-motion:reduce)').matches ? 'steady' : 'on';
  const home = { out: true, spot: h.pos.toArray(), yaw: h.yaw(), pitch: -.05 }; // where the game began before there was a street
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const canvas = (w, hh, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = hh; draw(c.getContext('2d'), w, hh); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  /* ---------- models ---------- */
  let loading = null, M = null, head = null, body = null, red = null, blue = null;
  function materials() {
    // a small night sky of our own for the paint and glass to mirror: moonlit above, warm street lamps round the horizon
    const env = canvas(256, 128, (g, w, hh) => {
      const s = g.createLinearGradient(0, 0, 0, hh); for (const [k, c] of [[0, '#41506f'], [.4, '#26324a'], [.5, '#5a4a3c'], [.56, '#1c2024'], [1, '#101215']]) s.addColorStop(k, c); g.fillStyle = s; g.fillRect(0, 0, w, hh);
      for (const [x, y, r, c] of [[30, 44, 15, '#ffd9a0'], [105, 56, 7, '#ffc478'], [168, 38, 18, '#e6eeff'], [224, 55, 9, '#ffcf8c']]) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    }); env.mapping = THREE.EquirectangularReflectionMapping;
    const std = (rough, metal, k, extra) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: metal, envMap: env, envMapIntensity: k, ...extra });
    const words = canvas(512, 256, g => { g.fillStyle = '#16213c'; g.font = '800 62px Archivo, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.save(); g.translate(256, 34); g.scale(1.75, 1); g.fillText('POLICE', 0, 0); g.restore(); });
    words.flipY = false; // the model's picture coordinates count from the top
    return { pmatte: std(.86, 0, 2.2), ppaint: std(.24, .15, 1.7), pchrome: std(.28, .9, 2), pglass: std(.06, .75, 2.4, { color: 0x8aa0b8 }),
      plampR: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), plampB: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
      plens: new THREE.MeshBasicMaterial({ vertexColors: true, color: 0x999999, toneMapped: false }),
      pdecal: new THREE.MeshBasicMaterial({ map: words, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, color: 0xb8b8b8, toneMapped: false }) };
  }
  // every piece as the same kind of list of triangles, so that all of one material can be drawn in one go
  function plain(src, matrix, hex) {
    const g = src.index ? src.toNonIndexed() : src, n = g.attributes.position.count, out = new THREE.BufferGeometry(), c = hex === undefined ? null : new THREE.Color(hex);
    for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = g.attributes[k], d = new Float32Array(n * size); for (let i = 0; i < n; i++) for (let j = 0; j < size; j++) d[i * size + j] = k === 'color' && c ? c.toArray()[j] : a ? a.getComponent(i, j) : 0; out.setAttribute(k, new THREE.BufferAttribute(d, size)); }
    if (matrix) out.applyMatrix4(matrix); return out;
  }
  const at = (x, y, z, ry = 0, rx = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  function build(gltf) {
    M = materials();
    const parts = {}, bins = {}, add = (m, g) => (bins[m] ??= []).push(g);
    gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(o => { if (o.isMesh) { const name = o.name || o.parent.name, i = name.lastIndexOf('_'); (parts[name.slice(0, i)] ??= []).push([name.slice(i + 1), o]); } });
    for (const [kind, x, y] of CARS) for (const [m, o] of parts[kind]) add(m, plain(o.geometry, at(x, STREET, -y, Math.PI / 2).multiply(o.matrixWorld)));
    // tape posts, cones, and an evidence case with two number markers on the nearer car's bonnet
    for (const [a, b] of TAPE) for (const y of [a, b]) { add('pmatte', plain(new THREE.CylinderGeometry(.022, .022, 1.05, 8), at(TAPE_X, WALK + .525, -y), 0x55585c)); add('pmatte', plain(new THREE.CylinderGeometry(.14, .16, .05, 12), at(TAPE_X, WALK + .025, -y), 0x111111)); }
    for (const [x, y] of CONES) { add('ppaint', plain(new THREE.CylinderGeometry(.032, .15, .56, 16, 1), at(x, WALK + .31, -y), 0xd8520e)); add('ppaint', plain(new THREE.CylinderGeometry(.07, .094, .11, 16, 1, true), at(x, WALK + .33, -y), 0xd9dcd6)); add('pmatte', plain(new THREE.BoxGeometry(.36, .04, .36), at(x, WALK + .02, -y), 0x141414)); }
    { const x = CARS[1][1], z = -CARS[1][2] - 1.85, y = STREET + .935; // the south car's bonnet
      add('pmatte', plain(new THREE.BoxGeometry(.44, .13, .32), at(x - .12, y + .095, z, .35), 0x2b3138)); add('pchrome', plain(new THREE.BoxGeometry(.448, .012, .328), at(x - .12, y + .11, z, .35), 0x8d9296)); add('pmatte', plain(new THREE.TorusGeometry(.055, .011, 6, 16, Math.PI), at(x - .12, y + .16, z, .35), 0x101010));
      for (const [dx, dz] of [[.3, .12], [.36, -.16]]) add('ppaint', plain(new THREE.ConeGeometry(.07, .11, 4), at(x + dx, y + .08, z + dz, .8), 0xf2c21a)); }
    // the officer: still, apart from breathing and turning to look at you
    body = new THREE.Mesh(mergeGeometries(parts.officer.map(([, o]) => plain(o.geometry, o.matrixWorld))), M.pmatte);
    body.position.set(OFFICER.x, WALK, -OFFICER.y); body.rotation.y = OFFICER.face; root.add(body);
    head = new THREE.Group(); head.position.set(OFFICER.x, WALK + 1.54, -OFFICER.y); head.rotation.y = OFFICER.face; root.add(head);
    const skin = std2(M.pmatte, 3.4); for (const [m, o] of parts.head) head.add(new THREE.Mesh(plain(o.geometry, o.matrixWorld), m === 'pchrome' ? M.pchrome : skin));
    for (const [m, list] of Object.entries(bins)) { const mesh = new THREE.Mesh(mergeGeometries(list), M[m]); mesh.matrixAutoUpdate = false; if (m === 'pdecal') mesh.renderOrder = 2; root.add(mesh); }
    tape(); ground(); solid();
  }
  const std2 = (m, k) => { const c = m.clone(); c.envMapIntensity = k; return c; }; // a little more light on the face
  function tape() {
    const t = canvas(1024, 64, (g, w, hh) => { g.fillStyle = '#e8c414'; g.fillRect(0, 0, w, hh); g.fillStyle = '#111'; g.font = '800 38px Archivo, Arial, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText('POLICE LINE DO NOT CROSS', w / 2, hh / 2 + 2, w - 60); });
    t.wrapS = THREE.RepeatWrapping;
    const list = TAPE.map(([a, b]) => { const L = b - a, g = new THREE.PlaneGeometry(L, .085, 12, 1), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { const k = p.getX(i) / L + .5; p.setY(i, p.getY(i) - .07 * Math.sin(Math.PI * k)); u.setX(i, u.getX(i) * Math.max(1, Math.round(L / 1.35))); } return g.applyMatrix4(at(TAPE_X, WALK + .98, -(a + b) / 2, Math.PI / 2)); });
    root.add(new THREE.Mesh(mergeGeometries(list), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: 0x9a9a9a, toneMapped: false })));
  }
  function ground() { // soft shadows under the cars, and the coloured light the bars throw on road and paint
    const soft = canvas(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.55, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
    const flat = (w, d, x, y, z) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, z);
    const shade = new THREE.Mesh(mergeGeometries(CARS.map(([, x, y]) => flat(2.9, 6.4, x, STREET + .012, -y))), new THREE.MeshBasicMaterial({ map: soft, color: 0x000000, transparent: true, opacity: .75, depthWrite: false })); root.add(shade);
    const cops = CARS.filter(c => c[0] === 'car');
    const tint = (hex, side) => { const g = new THREE.Group();
      g.add(new THREE.Mesh(mergeGeometries(cops.map(([, x, y]) => flat(6.5, 6.5, x + side * 1.2, STREET + .025, -y - side * .5))), new THREE.MeshBasicMaterial({ map: soft, color: hex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
      const p = new THREE.Points(new THREE.BufferGeometry().setFromPoints(cops.map(([, x, y]) => new THREE.Vector3(x - side * .34, STREET + 1.6, -y + .16))), new THREE.PointsMaterial({ map: soft, color: hex, size: 1.35, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); g.add(p); root.add(g); return g; };
    red = tint(0xff1c10, 1); blue = tint(0x1c46ff, -1);
  }
  function solid() {
    const box = (x, y, hx, hy, y1) => h.boxes.push({ x0: x - hx, x1: x + hx, z0: -y - hy, z1: -y + hy, y0: -2, y1, out: true });
    for (const [, x, y] of CARS) box(x, y, 1.02, 2.75, -.15);
    for (const [a, b] of TAPE) box(TAPE_X, (a + b) / 2, .04, (b - a) / 2, -.4);
    for (const [x, y] of CONES) box(x, y, .17, .17, -.9);
    box(OFFICER.x, OFFICER.y, .28, .28, .3);
  }
  const load = () => loading ??= import('./police.js?v=12').then(m => { const b = atob(m.default), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new GLTFLoader().parseAsync(u.buffer, ''); }).then(build).catch(e => console.warn('arrival', e));

  /* ---------- the flow ---------- */
  let state = 'idle', t = 0, mine = null, chosen = null, heard = null, phones = null, onFrom = null;
  const byButton = new Map(); // which genre each button stands for, so that pointing at it can play it
  const genres = () => h.snd()?.genres?.length ? h.snd().genres : FALLBACK;
  const preview = id => { if (id === heard) return; heard = id; h.snd()?.preview?.(id); };
  const restore = () => { heard = null; h.snd()?.preview?.(opt.music); }; // back to the music that is set
  const done = () => { state = 'idle'; store.set('arrived', true); };
  function ask() {
    const list = genres(), sel = list.find(g => g.id === chosen); byButton.clear();
    const row = list.map(g => { const f = () => { chosen = g.id; heard = null; preview(g.id); ask(); }; byButton.set(f, g.id); return [g.label, f, g.id === chosen]; });
    $('say').hidden = true; state = 'ask'; h.openPanel({ title: 'Evening, detective.', blocks: [['Officer at the gate', 'Long night ahead. What do you listen to while you work?'], ['', sel ? sel.blurb || sel.label + ' it is.' : h.touch ? 'Tap one to hear it.' : 'Point at one to hear it.']], groups: [['Music', row]], buttons: [['Put on headphones', wear], ['Skip to the house', skip]] }); mine = h.panel();
    if (!h.inVR()) for (const b of $('sheet').querySelectorAll('button')) { const g = list.find(q => q.label === b.textContent); if (g) b.onpointerenter = b.onfocus = () => preview(g.id); }
  }
  function skip() { h.closePanel(); restore(); done(); h.blink(() => { h.goTo(home); h.settle(); }); }
  function wear() {
    opt.music = chosen || genres()[0].id; store.set('opt2', opt); restore();
    h.closePanel(); phones ??= headphones(); const e = h.headPos(), d = h.headDir().setY(0).normalize(); if (d.lengthSq() < .5) d.set(-1, 0, 0);
    phones.position.copy(e).addScaledVector(d, .55); phones.position.y = e.y - .5; phones.rotation.set(0, Math.atan2(-d.x, -d.z), 0); phones.userData.y = e.y - .1; scene.add(phones); state = 'phones'; t = 0; onFrom = null;
  }
  function headphones() {
    const g = new THREE.Group(), mat = (c, r, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMap: M?.pmatte.envMap || null, envMapIntensity: 3, emissive: c, emissiveIntensity: .25 });
    const dark = mat(0x23262b, .4, .3), pad = mat(0x3a2f2a, .8), silver = mat(0xb9bec4, .3, .8), put = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const q = new THREE.Mesh(geo, m); q.position.set(x, y, z); q.rotation.set(rx, ry, rz); g.add(q); };
    put(new THREE.TorusGeometry(.102, .011, 10, 40, Math.PI), dark, 0, .02, 0); put(new THREE.TorusGeometry(.09, .009, 8, 24, Math.PI * .5), pad, 0, .02, 0, 0, 0, Math.PI * .25);
    for (const s of [-1, 1]) { put(new THREE.CylinderGeometry(.008, .008, .05, 10), silver, s * .102, .0, 0); put(new THREE.CylinderGeometry(.048, .054, .036, 28), dark, s * .108, -.042, 0, 0, 0, Math.PI / 2); put(new THREE.CylinderGeometry(.026, .026, .008, 24), silver, s * .129, -.042, 0, 0, 0, Math.PI / 2); put(new THREE.TorusGeometry(.036, .017, 12, 28), pad, s * .083, -.042, 0, 0, Math.PI / 2, 0); }
    return g;
  }
  function blip() { // the officer's radio keys up: two short tones
    const c = h.ctx(); if (!c || opt.sound === 'off') return; const now = c.currentTime;
    for (const [f, d] of [[1250, 0], [930, .11]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0, now + d); g.gain.linearRampToValueAtTime(.035, now + d + .01); g.gain.linearRampToValueAtTime(0, now + d + .08); o.connect(g).connect(c.destination); o.start(now + d); o.stop(now + d + .1); }
  }
  function brief() {
    scene.remove(phones); h.snd()?.headphones?.(true); blip(); done();
    const door = h.inVR() ? 'point at it and pull the trigger, or hold grip and pull it open' : h.touch ? 'tap it' : 'click it';
    h.openPanel({ title: 'Officer at the gate', blocks: [['', 'Good. Take your time in there and look around. When something seems to matter, pick it up and inspect it: that logs it as evidence in your notes.'], ['', `The front door is straight up the walk, past the tape. To open it, ${door}.`], ['', 'The case is still unsolved. Nothing inside shows what happened or says who did it.']], buttons: [['Start walking', h.closePanel]] });
  }
  function start() { h.closePanel(); load(); h.goTo(START); h.settle(); state = 'wait'; t = 0; chosen = null; }

  /* ---------- every frame ---------- */
  let time = 0;
  function step(dt) {
    const walking = h.mode() === 'walk', real = h.real();
    if (state === 'wait' && walking) { t = h.panel() || h.inVR() && h.headsetBusy() ? 0 : t + dt; if (t > 1.2) ask(); } // after the height and comfort questions
    else if (state === 'ask') {
      if (!h.panel()) { restore(); done(); }
      else if (h.inVR()) { for (const k of h.pointed()) if (byButton.has(k)) preview(byButton.get(k)); }
    } else if (state === 'phones') {
      t += dt; const p = phones.position;
      if (!onFrom) { p.y += (phones.userData.y - p.y) * Math.min(1, dt * 5); const pull = h.inVR() && t > .5 && h.hands.some(q => q.src?.gamepad && (q.src.gamepad.buttons[0]?.pressed || q.src.gamepad.buttons[1]?.pressed) && q.g.getWorldPosition(new THREE.Vector3()).distanceTo(p) < .3); if (pull || t > 2.8) { onFrom = p.clone(); t = 0; } }
      else { const k = Math.min(1, t / .8), e = k * k * (3 - 2 * k), head_ = h.headPos(), d = h.headDir().setY(0).normalize(); head_.addScaledVector(d, .01); head_.y += .02; p.lerpVectors(onFrom, head_, e); p.y += .16 * Math.sin(Math.PI * e); phones.scale.setScalar(1 + .6 * e); if (k >= 1 || h.headPos().distanceTo(p) < .14) { phones.scale.setScalar(1); brief(); } }
    }
    // the street is only drawn when you are out in it
    const show = !!real?.out?.visible && walking && !!h.zone(); if (show && !loading) load(); root.visible = show && !!M; if (!root.visible) return;
    time += dt;
    const mode = opt.policeLights, a = mode === 'on' ? .5 + .5 * Math.sin(time * Math.PI * 2 * .6) : .5, on = mode !== 'off'; // one slow exchange every 1.7 s, never a flash
    M.plampR.color.setScalar(on ? .45 + .9 * a : .22); M.plampB.color.setScalar(on ? .45 + .9 * (1 - a) : .22);
    for (const [g, k] of [[red, a], [blue, 1 - a]]) { g.visible = on; g.children[0].material.opacity = .04 + .2 * k; g.children[1].material.opacity = .08 + .5 * k; g.children[0].position.z = mode === 'on' ? .5 * Math.sin(time * .9 + (g === red ? 0 : 3)) : 0; }
    const e = h.headPos(), want = Math.max(-1.15, Math.min(1.15, Math.atan2(Math.sin(Math.atan2(e.x - OFFICER.x, e.z + OFFICER.y) - OFFICER.face), Math.cos(Math.atan2(e.x - OFFICER.x, e.z + OFFICER.y) - OFFICER.face))));
    head.rotation.y += (OFFICER.face + want - head.rotation.y) * Math.min(1, dt * 2.5);
    const breath = Math.sin(time * 1.6); body.scale.set(1, 1 + .0028 * breath, 1); head.position.y = WALK + 1.54 * body.scale.y;
  }

  return {
    step, start, load,
    begin() { if (!h.real()?.out) return; load(); if (!store.get('arrived', false)) start(); }, // the full arrival only on a fresh start
    groups: again => [['Police lights', [['on', 'Slow glow'], ['steady', 'Steady'], ['off', 'Off']].map(([v, n]) => [n, () => { opt.policeLights = v; store.set('opt2', opt); again(); }, opt.policeLights === v])], ...(h.real()?.out ? [['Arrival', [['Start from the street', start]]]] : [])]
  };
}
