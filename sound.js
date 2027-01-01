// Every sound here is synthesised in the browser: no audio files. Music is a slow, restrained drone with sparse notes.
const rnd = (a, b) => a + Math.random() * (b - a);

export function makeSound(ctx) {
  const now = () => ctx.currentTime, G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -12; limit.ratio.value = 6; limit.attack.value = .004; limit.release.value = .2; limit.connect(ctx.destination);
  const music = G(0, limit), fx = G(1, limit), duck = G(1, music);

  /* noise and a small room echo, built once */
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const ir = s => { const n = Math.floor(ctx.sampleRate * s), b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.5 - .38 * k); d[i] = lp * (1 - k) ** 2.6; } } return b; };
  const hall = ctx.createConvolver(); hall.buffer = ir(2.8); hall.connect(G(.9, duck));
  const room = ctx.createConvolver(); room.buffer = ir(.45); const roomG = G(.35, fx); room.connect(roomG);

  /* helpers: a shaped tone and a shaped burst of noise */
  const env = (g, t, peak, a, d) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const tone = (out, type, f0, f1, t, peak, a, d) => { const o = ctx.createOscillator(), g = G(0, out); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + a + d); o.connect(g); env(g, t, peak, a, d); o.start(t); o.stop(t + a + d + .05); };
  const hiss = (out, type, f, q, t, peak, a, d, f1) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = G(0, out); s.buffer = noise; b.type = type; b.frequency.setValueAtTime(f, t); if (f1) b.frequency.exponentialRampToValueAtTime(f1, t + a + d); b.Q.value = q; s.connect(b).connect(g); env(g, t, peak, a, d); s.start(t, rnd(0, 2.4)); s.stop(t + a + d + .05); };
  // where a sound happens in the house; no position means "in your own hands"
  const at = p => { const g = G(1); g.connect(room); if (!p) { g.connect(fx); return g; } const n = ctx.createPanner(); n.panningModel = 'equalpower'; n.distanceModel = 'inverse'; n.refDistance = 1.2; n.rolloffFactor = 1.1; n.positionX.value = p.x; n.positionY.value = p.y; n.positionZ.value = p.z; g.connect(n).connect(fx); return g; };

  /* ---------- music ---------- */
  const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 240; low.Q.value = .8; low.connect(G(.2, duck)); low.connect(G(.1, hall));
  let playing = false, nextNote = 0, nextSwell = 0, mood = 0;
  const startMusic = () => {
    if (playing) return; playing = true; const t = now();
    for (const [f, type, v, det] of [[55, 'sawtooth', .2, -5], [55, 'sawtooth', .2, 6], [82.4, 'triangle', .22, 0], [110, 'sine', .2, 3], [36.7, 'sine', .3, 0]]) { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(G(v, low)); o.start(t); }
    for (const [hz, depth, p] of [[.043, 95, low.frequency], [.07, .32, duck.gain]]) { const o = ctx.createOscillator(); o.frequency.value = hz; const g = G(depth); o.connect(g).connect(p); o.start(t); } // slow breathing
    const w = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = G(.05, duck); w.buffer = noise; w.loop = true; b.type = 'bandpass'; b.frequency.value = 420; b.Q.value = 2.2; w.connect(b).connect(g); w.start(t); const lo = ctx.createOscillator(), lg = G(190); lo.frequency.value = .061; lo.connect(lg).connect(b.frequency); lo.start(t); // winter wind
    nextNote = t + 4; nextSwell = t + 14;
  };
  const NOTES = [220, 261.6, 311.1, 329.6, 440, 466.2, 523.3]; let last = -1;
  const musicStep = t => {
    if (!playing) return;
    if (t > nextNote) { // a lone struck note, left to ring
      let i; do i = Math.random() * NOTES.length | 0; while (i === last); last = i; const f = NOTES[i] * (mood ? .5 : 1), v = rnd(.05, .09);
      for (const [m, k, d] of [[1, 1, 4.2], [2.003, .32, 2.4], [3.01, .12, 1.3]]) { tone(hall, 'sine', f * m, f * m, t + .05, v * k * 2.4, .012, d); tone(duck, 'sine', f * m, f * m, t + .05, v * k, .012, d * .8); }
      nextNote = t + rnd(5, 12);
    }
    if (t > nextSwell) { // a close, uneasy pair of bowed tones that rises and fades
      const f = [110, 123.5, 146.8][Math.random() * 3 | 0]; for (const k of [1, 1.0595, 2]) { const o = ctx.createOscillator(), b = ctx.createBiquadFilter(), g = G(0, hall); o.type = 'sawtooth'; o.frequency.value = f * k * (1 + rnd(-.002, .002)); b.type = 'lowpass'; b.frequency.setValueAtTime(180, t); b.frequency.linearRampToValueAtTime(900, t + 4); b.frequency.linearRampToValueAtTime(180, t + 9); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.055, t + 4); g.gain.linearRampToValueAtTime(0, t + 9); o.connect(b).connect(g); o.start(t); o.stop(t + 9.1); }
      nextSwell = t + rnd(20, 34);
    }
  };

  /* ---------- steps and things ---------- */
  let foot = 0;
  const step = (kind, hard = 1) => {
    const t = now() + .005, out = G(.8 * hard * rnd(.85, 1.1)), p = ctx.createStereoPanner(); foot ^= 1; p.pan.value = foot ? .14 : -.14; out.connect(p); p.connect(fx); if (kind !== 'carpet') p.connect(room); const j = rnd(.92, 1.08);
    if (kind === 'carpet') { tone(out, 'sine', 95 * j, 48, t, .3, .006, .1); hiss(out, 'lowpass', 520 * j, .4, t, .22, .012, .1); hiss(out, 'lowpass', 700 * j, .4, t + .09, .09, .02, .08); }
    else if (kind === 'wood') { tone(out, 'sine', 150 * j, 62, t, .5, .003, .11); tone(out, 'triangle', 310 * j, 210, t, .13, .002, .05); hiss(out, 'bandpass', 1300 * j, .9, t, .2, .002, .035); tone(out, 'sine', 120 * j, 70, t + .1, .2, .004, .07); hiss(out, 'bandpass', 900 * j, .8, t + .1, .09, .005, .05); if (Math.random() < .07) creak(out, t + .05, .28, .05, 230); }
    else if (kind === 'tile') { tone(out, 'sine', 180 * j, 90, t, .32, .002, .06); hiss(out, 'bandpass', 2600 * j, 1.4, t, .34, .001, .028); hiss(out, 'bandpass', 1900 * j, 1.2, t + .095, .15, .002, .035); }
    else if (kind === 'metal') { tone(out, 'sine', 170 * j, 80, t, .3, .003, .09); for (const f of [412, 689, 1130]) tone(out, 'sine', f * j, f * j, t, .05, .002, .32); hiss(out, 'bandpass', 2200, 1, t, .12, .002, .03); }
    else if (kind === 'lawn') { tone(out, 'sine', 82 * j, 44, t, .24, .006, .09); for (let i = 0; i < 5; i++) hiss(out, 'bandpass', rnd(1700, 4200), 1.6, t + i * rnd(.012, .026), rnd(.07, .17), .002, .022); hiss(out, 'lowpass', 900 * j, .5, t + .09, .1, .02, .07); } // frosted grass and old crust
    else { tone(out, 'sine', 115 * j, 55, t, .36, .003, .07); hiss(out, 'bandpass', 800 * j, .7, t, .3, .003, .05); hiss(out, 'highpass', 2400, .5, t + .08, .06, .015, .07); } // concrete
  };
  const creak = (out, t, len, v, f = 300) => { // stick and slip: a run of tiny clicks through a wooden resonance
    const b = ctx.createBiquadFilter(), b2 = ctx.createBiquadFilter(), g = G(v, out); b.type = b2.type = 'bandpass'; b.Q.value = 9; b2.Q.value = 7; b.frequency.setValueAtTime(f * 2.1, t); b.frequency.linearRampToValueAtTime(f * rnd(2.6, 3.3), t + len); b2.frequency.value = f * 4.3; b.connect(g); b2.connect(G(.5, g));
    const o = ctx.createOscillator(), e = G(0); o.type = 'sawtooth'; o.frequency.setValueAtTime(rnd(26, 36), t); o.frequency.linearRampToValueAtTime(rnd(48, 70), t + len * .6); o.frequency.linearRampToValueAtTime(rnd(22, 34), t + len); o.connect(e); e.connect(b); e.connect(b2); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + len * .2); e.gain.linearRampToValueAtTime(.6, t + len * .7); e.gain.linearRampToValueAtTime(0, t + len); o.start(t); o.stop(t + len + .02);
  };
  const S = {
    step,
    doorOpen(p) { const t = now(), o = at(p); hiss(o, 'bandpass', 1900, 2, t, .5, .001, .03); tone(o, 'triangle', 420, 260, t + .02, .22, .001, .05); creak(o, t + .08, rnd(.45, .7), 1.5, rnd(210, 290)); },
    doorShut(p) { const t = now(), o = at(p); tone(o, 'sine', 120, 46, t, .9, .002, .2); hiss(o, 'lowpass', 900, .6, t, .6, .001, .08); hiss(o, 'bandpass', 2100, 2.4, t + .035, .4, .001, .03); },
    locked(p) { const t = now(), o = at(p); for (const d of [0, .11, .19]) { hiss(o, 'bandpass', 1700, 3, t + d, .5, .001, .03); tone(o, 'triangle', 240, 170, t + d, .2, .001, .05); } },
    drawer(p, open) { const t = now(), o = at(p); hiss(o, 'bandpass', open ? 420 : 560, .9, t, .4, .05, .3, open ? 640 : 380); tone(o, 'sine', 150, 70, t + .33, .5, .002, .09); hiss(o, 'bandpass', 1200, 1, t + .33, .22, .001, .04); },
    pick(p, paper) { const t = now(), o = at(p); if (paper) S.paper(); else { tone(o, 'sine', 260, 170, t, .26, .003, .07); hiss(o, 'bandpass', 1500, .8, t, .26, .008, .07); } },
    land(p, size, speed, kind) { const t = now(), o = at(p), v = Math.min(1, .25 + speed * .16), f = Math.max(70, 260 - size * 260); if (kind === 'paper') return hiss(o, 'bandpass', 1900, .6, t, .3, .01, .12); tone(o, 'sine', f, f * .45, t, v * .8, .002, .12); hiss(o, 'bandpass', f * 6, .9, t, v * .35, .001, .05); },
    paper() { const t = now(), o = at(); for (let i = 0; i < 4; i++) hiss(o, 'bandpass', rnd(2200, 4200), .8, t + i * rnd(.03, .06), rnd(.16, .3), .012, .07); },
    click(on) { const t = now(), o = at(); hiss(o, 'bandpass', on ? 3200 : 2500, 2.5, t, .8, .0008, .016); tone(o, 'square', on ? 900 : 700, 500, t, .05, .001, .018); },
    thump(p, k = 1) { const t = now(), o = at(p); tone(o, 'sine', 140, 60, t, .6 * k, .002, .11); hiss(o, 'bandpass', 900, .8, t, .3 * k, .001, .05); },
    cupboard(p, open) { const t = now(), o = at(p); if (open) { hiss(o, 'bandpass', 1500, 2, t, .3, .001, .03); creak(o, t + .04, .25, .5, 380); } else { tone(o, 'sine', 210, 90, t, .5, .002, .07); hiss(o, 'bandpass', 1400, 1, t, .35, .001, .04); } },
    note(p, n) { const t = now() + .002, o = at(p), f = 440 * 2 ** ((n - 69) / 12), d = 2.6 - n * .012; for (const [m, v] of [[1, .42], [2.002, .2], [3.006, .09], [4.02, .045]]) tone(o, 'sine', f * m, f * m, t, v, .004, d / m ** .5); hiss(o, 'bandpass', f * 3, 1, t, .05, .001, .03); },
    chime(p) { const t = now(), o = at(p); [64, 60, 62, 55].forEach((n, i) => { const f = 440 * 2 ** ((n - 69) / 12); for (const [m, v] of [[1, .3], [2.76, .1], [5.4, .04]]) tone(o, 'sine', f * m, f * m, t + i * .62, v, .004, 2.4 / m); }); },
    flush(p) { const t = now(), o = at(p); hiss(o, 'bandpass', 2100, 3, t, .5, .001, .03); hiss(o, 'bandpass', 700, .6, t + .05, .8, .25, 3, 260); hiss(o, 'highpass', 2600, .5, t + 1.2, .12, .8, 4.5); },
    rattle(p, v = 1) { const t = now(), o = at(p); for (let i = 0; i < 4; i++) hiss(o, 'bandpass', rnd(2400, 5200), 5, t + i * rnd(.015, .035), .35 * v, .0008, .02); },
    spray(p) { hiss(at(p), 'highpass', 4200, .6, now(), .35, .02, .28); },
    ring(p) { const t = now(), o = at(p); for (const f of [1760, 2640, 3970]) tone(o, 'sine', f, f, t, .1, .001, 1.1); },
    whistle(p) { const t = now(), o = at(p); for (const [a, b] of [[0, .25], [.34, .6]]) for (const f of [587, 740, 880]) tone(o, 'triangle', f, f * .985, t + a, .12, .05, b); },
    clack(p) { const t = now(), o = at(p); for (const d of [0, .09]) { hiss(o, 'bandpass', 2600, 4, t + d, .16, .0008, .016); tone(o, 'triangle', 520, 300, t + d, .06, .001, .03); } },
    // a sound that runs until it is told to stop: water, a dial tone, a small radio
    run(kind, p) {
      const o = at(p), g = G(0, o), t = now(), S_ = []; g.gain.setTargetAtTime(1, t, .08); let timer = 0;
      const nz = (type, f, q, v) => { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(G(v, g)); s.start(t, rnd(0, 2)); S_.push(s); };
      const os = (f, v, type = 'sine', to = g) => { const s = ctx.createOscillator(); s.type = type; s.frequency.value = f; s.connect(G(v, to)); s.start(t); S_.push(s); };
      if (kind === 'water') { nz('bandpass', 1500, .5, .3); nz('highpass', 3800, .4, .1); } if (kind === 'bath') { nz('bandpass', 620, .5, .5); nz('highpass', 2600, .4, .12); }
      if (kind === 'dial') { os(350, .09); os(440, .09); }
      if (kind === 'fire') { nz('lowpass', 300, .5, .16); const pop = () => { hiss(g, 'bandpass', rnd(900, 3400), 3, now(), rnd(.1, .4), .0008, rnd(.01, .04)); timer = setTimeout(pop, rnd(60, 620)); }; pop(); }
      if (kind === 'radio') { // an old carol through a tiny speaker, with static (Silent Night, 1818)
        const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1500; b.Q.value = .8; b.connect(G(1.5, g)); nz('bandpass', 2600, .6, .035);
        const T = [[67, 1.5], [69, .5], [67, 1], [64, 3], [67, 1.5], [69, .5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3], [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3], [69, 2], [69, 1], [72, 1.5], [71, .5], [69, 1], [67, 1.5], [69, .5], [67, 1], [64, 3], [74, 2], [74, 1], [77, 1.5], [74, .5], [71, 1], [72, 3], [76, 3], [72, 1.5], [67, .5], [64, 1], [67, 1.5], [65, .5], [62, 1], [60, 6]];
        let i = 0, next = t + .5; const go = () => { const n = now(); while (next < n + .8) { const [m, d] = T[i], f = 440 * 2 ** ((m - 69) / 12), L = d * .5; tone(b, 'triangle', f, f, next, .2, .03, L * 1.1); tone(b, 'sine', f * 2, f * 2, next, .06, .02, L * .8); tone(b, 'sine', f * .7937, f * .7937, next, .07, .04, L); next += L; i = (i + 1) % T.length; if (!i) next += 2; } timer = setTimeout(go, 300); }; go(); }
      return { move(q) { }, stop() { clearTimeout(timer); g.gain.setTargetAtTime(0, now(), .05); setTimeout(() => { S_.forEach(s => { try { s.stop(); } catch { } }); o.disconnect(); }, 400); } };
    },
    map(open) { const t = now(); hiss(at(), 'bandpass', open ? 300 : 900, .8, t, .32, .18, .35, open ? 900 : 260); },
    logged() { const t = now(); for (const [f, d] of [[196, 0], [293.7, .16]]) { tone(hall, 'sine', f, f, t + d, .22, .01, 2.2); tone(fx, 'sine', f, f, t + d, .1, .01, 1.6); } },
    /* ---------- called every frame ---------- */
    ear(p, d) { const l = ctx.listener; if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = d.x; l.forwardY.value = d.y; l.forwardZ.value = d.z; } else { l.setPosition(p.x, p.y, p.z); l.setOrientation(d.x, d.y, d.z, 0, 1, 0); } },
    update(o) { // {music, level, quiet}
      const t = now(); mood = o.level === 0 ? 1 : 0; if (o.music) startMusic(); musicStep(t);
      music.gain.setTargetAtTime((o.quiet ? .0 : o.music === 'low' ? .26 : o.music ? .62 : 0), t, o.quiet ? 1.4 : 1); fx.gain.setTargetAtTime(o.sound ? 1.5 : 0, t, .05); roomG.gain.setTargetAtTime(o.level === 0 ? .7 : .35, t, .3);
      if (o.out && !wind) { wind = G(0, fx); const n = ctx.createBufferSource(), b = ctx.createBiquadFilter(), lo = ctx.createOscillator(), lg = G(150), lv = ctx.createOscillator(), la = G(.05), v = G(.11, wind); n.buffer = noise; n.loop = true; b.type = 'bandpass'; b.frequency.value = 340; b.Q.value = .7; n.connect(b).connect(v); lo.frequency.value = .09; lo.connect(lg).connect(b.frequency); lv.frequency.value = .13; lv.connect(la).connect(v.gain); for (const q of [n, lo, lv]) q.start(); }
      if (wind) wind.gain.setTargetAtTime(o.out ? 1 : 0, t, .7); // cold air moving in bare trees
      for (const l of loops) { const near = o.at ? Math.hypot(o.at.x - l.p.x, o.at.z - l.p.z) < l.far && Math.abs(o.at.y - l.p.y) < 2 : false; l.g.gain.setTargetAtTime(near && o.sound ? 1 : 0, t, .4);
        if (l.tick && near && t > l.next) { l.next = Math.max(t, l.next + 1); if (l.next - t < .2) l.next = t + 1; l.odd = !l.odd; hiss(l.g, 'bandpass', l.odd ? 2300 : 1800, 6, t, .5, .0008, .02); tone(l.g, 'triangle', l.odd ? 760 : 610, 420, t, .12, .001, .035); } }
    },
    /* steady sounds that live in a place */
    place(kind, p, far) { const g = G(0, at(p)), l = { g, p, far, tick: kind === 'clock', next: 0 }; if (kind === 'hum' || kind === 'boiler') { for (const [f, v] of kind === 'hum' ? [[60, .1], [120, .07], [180, .025]] : [[49, .22], [98, .09], [147, .03]]) { const o = ctx.createOscillator(); o.frequency.value = f; o.connect(G(v, g)); o.start(); } if (kind === 'boiler') { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; s.loop = true; b.type = 'lowpass'; b.frequency.value = 260; s.connect(b).connect(G(.22, g)); s.start(); } } loops.push(l); }
  };
  let wind = null; const loops = []; return S;
}
