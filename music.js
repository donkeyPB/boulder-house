// Original looping music, composed as it plays with Web Audio: no samples, no existing songs.
// A light timer writes a little way ahead. Each genre plays on a "deck" with a pool of voice slots
// (filter, envelope, panner); only the sources are made per note, and at most CAP voices sound at once.
export const GENRES = [
  { id: 'noir', label: 'Noir jazz', blurb: 'Brushes, walking bass, late-night piano and a muted horn' },
  { id: 'synth', label: '80’s synth', blurb: 'Analogue pads, arpeggios and gated drums' },
  { id: 'calm', label: 'Soothing', blurb: 'Warm pads and slow, soft piano' },
  { id: 'lofi', label: 'Lo-fi beats', blurb: 'Dusty drums and mellow keys' },
  { id: 'classical', label: 'Piano nocturne', blurb: 'A quiet solo piano at night' },
  { id: 'ominous', label: 'Suspense', blurb: 'The house’s own uneasy drone' },
  { id: 'ambient', label: 'Rain and night', blurb: 'Steady rain, distant thunder, faint tones' },
  { id: 'off', label: 'No music', blurb: 'Just the sounds of the scene' }
];

const CAP = 24, FADE = 1.5, AHEAD = .7;
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], chance = p => Math.random() < p;
const hz = n => 440 * 2 ** ((n - 69) / 12);
// loudness trim for each genre, set from offline renders so they sit at about the same level
const TRIM = { noir: 1.4, synth: 1.6, calm: 1, lofi: 1.35, classical: 1.48, ominous: .68, ambient: 1.53 };
// a chord: [bass note, upper voicing]
const C = (root, ...up) => ({ root, up });

export function makeMusic(ctx, destination) {
  const G = (v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const F = (type, f, q, to) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (to) b.connect(to); return b; };

  /* output: mix -> (on your ears | off your ears) -> duck -> level */
  const out = G(1, destination), duckG = G(1, out), mix = G(1);
  const near = G(1, duckG), shelf = F('lowshelf', 140, .7, near); mix.connect(shelf);
  const far = G(0, duckG), farLp = F('lowpass', 3000, .7, far), farHp = F('highpass', 550, .7, farLp), mono = G(.28, farHp);
  mono.channelCount = 1; mono.channelCountMode = 'explicit'; mix.connect(mono);

  /* shared: noise, vinyl dust, a small generated room, tone shapes and two slow wobbles */
  const SR = ctx.sampleRate;
  const noise = ctx.createBuffer(1, SR * 3, SR); { const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const dust = ctx.createBuffer(1, SR * 7, SR); { const d = dust.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * .012; for (let k = 0; k < 90; k++) { const i = Math.random() * (d.length - 60) | 0, a = rnd(.08, .5); for (let j = 0; j < 40; j++) d[i + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / 7); } }
  const verb = ctx.createConvolver(); { const n = Math.floor(SR * 1.9), b = ctx.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; for (let i = 0; i < n; i++) { const k = i / n; lp += ((Math.random() * 2 - 1) - lp) * (.55 - .4 * k); d[i] = lp * (1 - k) ** 2.8 * Math.min(1, i / (SR * .008)); } } verb.buffer = b; } verb.connect(mix);
  const wave = h => ctx.createPeriodicWave(new Float32Array(h.length + 1), new Float32Array([0, ...h]));
  const W = { piano: wave([1, .45, .22, .12, .08, .04, .025, .012]), felt: wave([1, .28, .08, .03, .01]), rhodes: wave([1, .12, .04, .16, .01, .03]), bass: wave([1, .55, .2, .1, .04]), horn: wave([.6, .9, 1, .7, .45, .3, .18, .1, .05]) };
  const lfo = (f, depth) => { const o = ctx.createOscillator(), g = G(depth); o.frequency.value = f; o.connect(g); o.start(); return g; };
  const vib = lfo(5.1, 14), wow = lfo(.55, 7);

  /* ---------- voices ---------- */
  const decks = []; let current = null, peakVoices = 0;
  const busy = t => { let n = 0; for (const d of decks) for (const s of d.slots) if (s.start <= t && s.end > t) n++; return n; };
  // o: f pitch, v level, a attack, s level left at the end, r release, w tone, noise, type/cut/cut1/q filter, pan, det cents for a second oscillator, mod wobble
  const note = (deck, t, dur, o) => {
    const a = o.a ?? .006, r = o.r ?? .08, end = t + Math.max(dur, a + .01) + r;
    const live = busy(t); if (live >= CAP) return;
    let s = deck.slots.find(x => x.end <= t);
    if (!s) { if (deck.slots.length >= CAP) return; const p = ctx.createStereoPanner(); p.connect(deck.in); const g = G(0, p), f = F('lowpass', 2000, .7, g); s = { f, g, p, src: [], start: 0, end: 0 }; deck.slots.push(s); }
    s.start = t; s.end = end + .02; if (live + 1 > peakVoices) peakVoices = live + 1;
    s.f.type = o.type || 'lowpass';
    s.f.Q.setValueAtTime(o.q ?? .6, t); s.f.frequency.setValueAtTime(o.cut || 3000, t); if (o.cut1) s.f.frequency.exponentialRampToValueAtTime(o.cut1, end);
    s.p.pan.setValueAtTime(o.pan || 0, t);
    const g = s.g.gain, v = o.v, hold = Math.max(t + a + .005, t + dur);
    g.setValueAtTime(0, t); g.linearRampToValueAtTime(v, t + a); g.exponentialRampToValueAtTime(Math.max(.0002, v * (o.s ?? .3)), hold); g.linearRampToValueAtTime(0, hold + r);
    const srcs = [];
    if (o.noise) { const n = ctx.createBufferSource(); n.buffer = noise; n.connect(s.f); n.start(t, rnd(0, 3 - Math.min(2.9, end - t + .05))); srcs.push(n); }
    else for (let i = 0; i < (o.det ? 2 : 1); i++) {
      const q = ctx.createOscillator(); if (typeof o.w === 'string' && W[o.w]) q.setPeriodicWave(W[o.w]); else q.type = o.w || 'sine';
      q.frequency.setValueAtTime(o.f, t); if (o.f1) q.frequency.exponentialRampToValueAtTime(o.f1, end); if (o.det) q.detune.value = i ? o.det : -o.det; if (o.mod) o.mod.connect(q.detune); q.connect(s.f); q.start(t); srcs.push(q);
    }
    for (const q of srcs) { q.stop(end + .01); q.onended = () => { q.disconnect(); if (o.mod) try { o.mod.disconnect(q.detune); } catch { } const i = s.src.indexOf(q); if (i >= 0) s.src.splice(i, 1); }; s.src.push(q); }
  };
  // a sound that runs for as long as the deck does
  const bed = (deck, buffer, type, f, q, v, pan = 0) => { const s = ctx.createBufferSource(), p = ctx.createStereoPanner(), g = G(v, p); s.buffer = buffer; s.loop = true; p.pan.value = pan; p.connect(deck.in); s.connect(F(type, f, q, g)); s.start(deck.t0, rnd(0, buffer.duration - .5)); deck.beds.push(s); return g; };
  const drone = (deck, type, f, det, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det; o.connect(to); o.start(deck.t0); deck.beds.push(o); };

  /* ---------- instruments ---------- */
  const piano = (d, t, n, v, len = 2, w = 'piano') => note(d, t, len, { w, f: hz(n), v, a: w === 'felt' ? .018 : .006, s: .06, r: .25, cut: Math.min(7000, hz(n) * (w === 'felt' ? 5 : 9)), cut1: Math.max(300, hz(n) * 1.6), pan: Math.max(-.5, Math.min(.5, (n - 60) / 40)) });
  const rhodes = (d, t, n, v, len, pan, mod) => note(d, t, len, { w: 'rhodes', f: hz(n), v, a: .012, s: .22, r: .3, cut: 2600, cut1: 900, pan, mod });
  const pad = (d, t, n, v, len, pan, cut, cut1, w = 'sawtooth', det = 7) => note(d, t, len, { w, f: hz(n), det, v, a: Math.min(1.4, len * .35), s: .85, r: 1.1, cut, cut1, pan });
  const bass = (d, t, n, v, len) => note(d, t, len, { w: 'bass', f: hz(n), v, a: .012, s: .25, r: .07, cut: 900, cut1: 260, q: .8 });
  const hit = (d, t, v, type, f, q, a, len, pan = 0, s = .02) => note(d, t, len, { noise: true, type, cut: f, q, v, a, s, r: .03, pan });
  const kick = (d, t, v, f = 120) => note(d, t, .22, { f, f1: 44, v, a: .004, s: .02, r: .04, cut: 900 });

  /* ---------- the genres: each writes one bar and returns its length in seconds ---------- */
  const STYLE = {
    noir: {
      verb: .22, tone: 7500,
      bar(d, t, n) {
        const A = [C(38, 53, 57, 60, 64), C(43, 53, 58, 62, 69), C(40, 55, 58, 62, 64), C(45, 55, 58, 61, 64), C(38, 53, 57, 59, 64), C(46, 53, 57, 62, 65), C(40, 55, 58, 62, 67), C(45, 55, 58, 61, 65)];
        const B = [C(46, 57, 62, 65, 69), C(43, 53, 58, 62, 65), C(48, 52, 58, 62, 64), C(41, 52, 57, 60, 64), C(46, 53, 57, 60, 62), C(40, 55, 58, 62, 64), C(45, 55, 59, 61, 64), C(45, 55, 58, 61, 65)];
        const sec = (n / 8 | 0) % 6, form = sec === 2 || sec === 4 ? B : A, ch = form[n % 8], nx = form[(n + 1) % 8], beat = 60 / 84, sw = beat * .65;
        // walking bass: root, two chord or scale tones, then a half step into the next chord
        const tones = ch.up.map(m => 36 + (m % 12) + (m % 12 < 4 ? 12 : 0)), walk = [ch.root, pick(tones), chance(.5) ? ch.root + 7 : pick(tones), nx.root + (chance(.5) ? 1 : -1)];
        walk.forEach((m, i) => { bass(d, t + i * beat + rnd(0, .012), m, i ? .16 : .2, beat * .92); if (chance(.08)) bass(d, t + i * beat + sw, m, .09, beat * .3); });
        for (let i = 0; i < 4; i++) { // brushes: a sweep on every beat, taps on the swung beat
          hit(d, t + i * beat, i % 2 ? .075 : .045, 'bandpass', rnd(2600, 3600), .5, beat * .3, beat * .85, i % 2 ? .25 : -.1, .12);
          hit(d, t + i * beat, .05, 'highpass', 7000, .6, .003, .09, .35); if (i % 2) hit(d, t + i * beat + sw, .035, 'highpass', 7500, .6, .003, .06, .35);
          if (i % 2 === 0 && chance(.5)) kick(d, t + i * beat, .09, 90);
        }
        const comp = pick([[0, beat + sw], [sw, 2 * beat], [0, 2 * beat + sw], [beat, 3 * beat + sw], [0]]);
        for (const at of comp) ch.up.forEach((m, i) => rhodes(d, t + at + i * .012 + rnd(0, .01), m, rnd(.075, .1), comp.length < 2 ? beat * 3 : beat * 1.1, -.35 + i * .2));
        if ((sec === 1 || sec === 3 || sec === 4) && n % 4 !== 3 && chance(.75)) { // the horn, in short phrases
          let at = pick([0, sw, beat]), m = pick(ch.up) + 12;
          for (let i = 0; i < 4 && at < 3.4 * beat; i++) { const len = pick([sw, beat - sw, beat, beat * 1.6]); note(d, t + at, len, { w: 'horn', f: hz(m), f1: hz(m) * (chance(.15) ? .97 : 1.001), mod: vib, v: rnd(.075, .1), a: .06, s: .75, r: .12, type: 'bandpass', cut: 1150, cut1: 850, q: 1.3, pan: .22 }); at += len; m = pick(ch.up.map(x => x + 12).filter(x => Math.abs(x - m) < 7 && x !== m).concat(m - 2)); }
        } else if (chance(.22)) { let at = 2 * beat; for (const m of [...ch.up].sort(() => Math.random() - .5).slice(0, 3)) { piano(d, t + at, m + 12, .07, 1.2); at += sw / 2 + .06; } }
        return beat * 4;
      }
    },
    synth: {
      verb: .18, tone: 9000,
      bar(d, t, n) {
        const A = [C(45, 57, 60, 64), C(41, 57, 60, 65), C(48, 55, 60, 64), C(43, 55, 59, 62)], B = [C(38, 57, 62, 65), C(41, 57, 60, 65), C(45, 57, 60, 64), C(40, 56, 59, 64)];
        const sec = (n / 8 | 0) % 6, ch = (sec === 3 || sec === 4 ? B : A)[n % 4], beat = 60 / 104, s = beat / 4, drums = sec !== 0 && sec !== 5;
        const open = 900 + 1500 * (.5 - .5 * Math.cos(n / 16 * Math.PI * 2));
        ch.up.forEach((m, i) => pad(d, t, m, .045, beat * 4 - .3, [-.7, 0, .7][i], open * .8, open * 1.5, 'sawtooth', 9));
        const seq = [ch.up[0], ch.up[1], ch.up[2], ch.up[0] + 12], pat = [[0, 1, 2, 3], [3, 2, 1, 0], [0, 2, 1, 3], [0, 3, 2, 3]][sec % 4];
        for (let i = 0; i < 16; i++) note(d, t + i * s, s * .9, { w: 'square', f: hz(seq[pat[i % 4]] + (i >= 12 && sec > 1 ? 24 : 12)), v: i % 4 ? .022 : .032, a: .004, s: .1, r: .05, cut: open * 1.8, cut1: 500, q: 3, pan: i % 2 ? .45 : -.45 });
        for (let i = 0; i < 8; i++) note(d, t + i * beat / 2, beat * .42, { w: 'sawtooth', f: hz(ch.root - (i % 4 === 3 ? -12 : 0)), det: 5, v: sec === 0 ? .055 : .085, a: .006, s: .35, r: .04, cut: 700, cut1: 180, q: 2.5 });
        if (drums) {
          for (let i = 0; i < 4; i++) {
            if (i % 2 === 0) kick(d, t + i * beat, .3, 130); else { // big snare, held then cut short like a noise gate
              hit(d, t + i * beat, .12, 'bandpass', 1500, .45, .003, .24, 0, .55); hit(d, t + i * beat, .055, 'highpass', 3500, .5, .005, .24, -.3, .6); note(d, t + i * beat, .12, { w: 'triangle', f: 210, f1: 150, v: .13, s: .05, r: .03 });
            }
            hit(d, t + i * beat + beat / 2, .045, 'highpass', 8000, .7, .002, .07, .3);
          }
          if (chance(.25)) kick(d, t + 2 * beat + s * 3, .2, 120);
          if (n % 8 === 7) for (let i = 0; i < 4; i++) note(d, t + 3 * beat + i * s, s * .8, { f: 220 - i * 35, f1: 90 - i * 10, v: .13, s: .05, r: .03, pan: -.4 + i * .27 });
        }
        if ((sec === 2 || sec === 4) && n % 2 === 0) { let at = 0, m = ch.up[2] + 12; for (const len of pick([[3, 1, 4], [2, 2, 2, 2], [6, 2], [4, 4]])) { note(d, t + at * beat, len * beat * .92, { w: 'sawtooth', f: hz(m), det: 6, mod: vib, v: .032, a: .04, s: .6, r: .25, cut: 2600, cut1: 1400, pan: .1 }); at += len; m = pick(ch.up) + 12; } }
        return beat * 4;
      }
    },
    calm: {
      verb: .45, tone: 5000,
      bar(d, t, n) {
        const A = [C(41, 57, 60, 64, 67), C(45, 55, 60, 64, 69), C(38, 53, 57, 60, 64), C(46, 53, 57, 60, 65)], B = [C(43, 53, 58, 62, 65), C(48, 52, 55, 62, 64), C(41, 52, 57, 60, 67), C(46, 50, 57, 62, 65)];
        const sec = (n / 8 | 0) % 4, ch = (sec === 2 ? B : A)[n % 4], beat = 60 / 58, len = beat * 4;
        [ch.up[0], ch.up[2], ch.up[3]].forEach((m, i) => pad(d, t, m, .05, len, [-.6, .1, .6][i], 700, 1100, 'triangle', 6));
        pad(d, t, ch.root, .07, len, 0, 400, 500, 'triangle', 3);
        piano(d, t + .02, ch.root + 12, .09, 3.5, 'felt');
        const path = pick([[1, 2, 3, 4, 6], [1, 2.5, 3], [.5, 2, 3.5], [1.5, 2, 2.5, 4], [2]]); let k = Math.random() * 4 | 0;
        for (const b of path) { k = (k + pick([1, 1, 2, 3])) % 4; piano(d, t + (b % 4) * beat + rnd(-.02, .03), ch.up[k] + (chance(sec === 1 ? .6 : .25) ? 12 : 0), rnd(.08, .13), 2.8, 'felt'); }
        return len;
      }
    },
    lofi: {
      verb: .14, tone: 4200,
      start(d) { bed(d, dust, 'highpass', 900, .5, .16); },
      bar(d, t, n) {
        const A = [C(41, 57, 60, 64, 67), C(40, 56, 59, 62, 65), C(45, 55, 60, 64, 71), C(43, 53, 58, 62, 69)], B = [C(46, 57, 62, 65, 69), C(45, 55, 60, 64, 67), C(38, 53, 57, 60, 64), C(43, 53, 59, 62, 64)];
        const sec = (n / 8 | 0) % 5, ch = (sec === 2 ? B : A)[n % 4], beat = 60 / 76, s = beat / 4, late = s * .36;
        const at = i => t + i * s + (i % 2 ? late : 0);
        const hits = pick([[0, 10], [0, 7], [0], [0, 6, 11]]);
        for (const h of hits) ch.up.forEach((m, i) => rhodes(d, at(h) + i * .022, m, h ? .075 : .1, h ? beat * 1.3 : beat * (hits.length > 1 ? 2.6 : 3.8), -.4 + i * .27, wow));
        bass(d, at(0), ch.root, .17, beat * 1.6); bass(d, at(chance(.5) ? 7 : 10), ch.root + pick([0, 7, 12]), .14, beat * .7); if (chance(.35)) bass(d, at(14), ch.root + pick([-2, 2, 7]), .11, beat * .4);
        if (!(sec === 0 && n % 8 < 4)) {
          kick(d, at(0), .32, 105); kick(d, at(pick([7, 10])), .22, 100); if (chance(.3)) kick(d, at(11), .14, 100);
          for (const i of [4, 12]) { hit(d, at(i), .15, 'bandpass', 1700, .7, .003, .14, .05); note(d, at(i), .08, { w: 'triangle', f: 190, f1: 140, v: .09, s: .05, r: .03 }); }
          for (let i = 0; i < 16; i += 2) hit(d, at(i) + (i % 4 ? s * .24 : 0), rnd(.025, .05), 'highpass', 6500, .7, .002, .045, .3);
        }
        if ((sec === 1 || sec === 3) && n % 2) { let i = pick([0, 2, 4]); while (i < 14) { piano(d, at(i), pick(ch.up) + 12, rnd(.055, .08), 1.3, 'felt'); i += pick([2, 3, 4, 6]); } }
        return beat * 4;
      }
    },
    classical: {
      verb: .4, tone: 8000,
      bar(d, t, n) { // 6/8: a rolling left hand under a singing line, with a little rubato
        const A = [C(36, 48, 55, 63), C(32, 48, 56, 63), C(41, 48, 56, 60), C(43, 50, 53, 59), C(36, 48, 55, 63), C(41, 51, 56, 60), C(34, 50, 56, 62), C(39, 51, 55, 58)];
        const B = [C(44, 51, 56, 60), C(39, 51, 55, 58), C(41, 48, 56, 60), C(36, 52, 55, 58), C(41, 48, 56, 60), C(43, 51, 55, 60), C(38, 50, 54, 60), C(43, 50, 53, 59)];
        const sec = (n / 8 | 0) % 4, form = sec === 2 ? B : A, ch = form[n % 8], e = .36 * (1 + .07 * Math.sin(n * .8)) * (n % 8 === 7 ? 1.12 : 1), loud = [.85, 1, 1.12, .75][sec];
        piano(d, t, ch.root, .14 * loud, e * 5.5);
        const roll = pick([[0, 1, 2, 1, 0], [0, 1, 2, 2, 1], [1, 0, 2, 1, 0]]);
        roll.forEach((k, i) => piano(d, t + (i + 1) * e + rnd(-.008, .012), ch.up[k] + (i === 2 && chance(.3) ? 12 : 0), rnd(.05, .066) * loud, e * 2.6));
        if (n % 8 !== 7 || chance(.4)) {
          let at = 0; const scale = [60, 62, 63, 65, 67, 68, 70, 72, 74, 75, 77, 79, 80, 82, 84], pcs = [ch.root, ...ch.up].map(m => m % 12), lift = sec === 1 ? 12 : 0;
          let m = d.line || 72;
          for (const len of pick([[3, 3], [4, 1, 1], [2, 1, 3], [6], [3, 1, 1, 1], [5, 1]])) {
            const opts = scale.filter(x => (at % 3 ? Math.abs(x - m) <= 2 : pcs.includes(x % 12) && Math.abs(x - m) <= 5) && x !== m); m = opts.length ? pick(opts) : 72;
            const when = t + at * e + rnd(0, .025);
            if (at === 0 && chance(.18)) piano(d, when - .07, m + 2 + lift, .06 * loud, .1);
            piano(d, when, m + lift, rnd(.14, .17) * loud, Math.max(1.1, len * e * 1.5)); at += len;
          }
          d.line = m;
        }
        return e * 6;
      }
    },
    ominous: { // the house's suspense music
      verb: .5, tone: 6000,
      start(d) {
        const low = F('lowpass', 330, .8), breathe = G(.34, d.in); low.connect(breathe);
        for (const [f, type, v, det] of [[55, 'sawtooth', .2, -5], [55, 'sawtooth', .2, 6], [82.4, 'triangle', .22, 0], [110, 'sine', .2, 3], [36.7, 'sine', .3, 0]]) drone(d, type, f, det, G(v, low));
        const wg = bed(d, noise, 'bandpass', 420, 2.2, .022);
        drone(d, 'sine', .043, 0, G(95, low.frequency)); drone(d, 'sine', .07, 0, G(.09, breathe.gain)); drone(d, 'sine', .061, 0, G(.008, wg.gain));
        d.next = d.t0 + 3; d.swell = d.t0 + 12;
      },
      bar(d, t) { // one second at a time: a lone struck note now and then, and a bowed cluster
        if (t >= d.next) {
          const NOTES = [57, 60, 63, 64, 69, 70, 72]; let m; do m = pick(NOTES); while (m === d.line); d.line = m; const v = rnd(.14, .21), f = hz(m);
          for (const [k, a, len] of [[1, 1, 4], [2.003, .32, 2.3], [3.01, .12, 1.3]]) note(d, t + .05, len, { f: f * k, v: v * a, a: .012, s: .004, r: .2, cut: 6000, pan: rnd(-.5, .5) });
          d.next = t + rnd(5, 11);
        }
        if (t >= d.swell) { const f = pick([110, 123.5, 146.8]); [1, 1.0595, 2].forEach((k, i) => note(d, t, 7, { w: 'sawtooth', f: f * k * (1 + rnd(-.002, .002)), v: .055, a: 4, s: .3, r: 2, cut: 250, cut1: 900, pan: (i - 1) * .5 })); d.swell = t + rnd(20, 32); }
        return 1;
      }
    },
    ambient: {
      verb: .3, tone: 9000,
      start(d) {
        const a = bed(d, noise, 'bandpass', 1300, .35, .085, -.55), b = bed(d, noise, 'bandpass', 2100, .35, .06, .55); bed(d, noise, 'highpass', 5200, .5, .018); bed(d, noise, 'lowpass', 320, .5, .12);
        drone(d, 'sine', .053, 0, G(.022, a.gain)); drone(d, 'sine', .031, 0, G(.018, b.gain));
        d.swell = d.t0 + 1; d.next = d.t0 + rnd(14, 24);
      },
      bar(d, t) {
        for (let i = 0; i < 5; i++) { const at = t + rnd(0, 1); if (chance(.75)) { const f = rnd(900, 2600); note(d, at, rnd(.02, .05), { f, f1: f * rnd(1.15, 1.5), v: rnd(.008, .035), a: .003, s: .05, r: .02, cut: 6000, pan: rnd(-.85, .85) }); } }
        if (t >= d.swell) { const set = pick([[45, 52, 59, 64], [41, 48, 55, 64], [43, 50, 57, 62], [38, 45, 53, 60]]); set.forEach((m, i) => pad(d, t, m, .035, 11, [-.6, .3, -.2, .6][i], 500, 800, 'triangle', 8)); if (chance(.6)) piano(d, t + rnd(2, 7), pick(set) + 24, .05, 4, 'felt'); d.swell = t + 11; }
        if (t >= d.next) { const pan = rnd(-.6, .6); hit(d, t, .2, 'lowpass', 170, .8, .9, 3.5, pan, .12); hit(d, t + rnd(.9, 1.6), .16, 'lowpass', 120, .8, .5, 4, -pan, .05); d.next = t + rnd(22, 45); }
        return 1;
      }
    }
  };

  /* ---------- decks, timer and controls ---------- */
  const fadeOut = (d, len) => {
    if (d.dead) return; d.dead = true; const t = ctx.currentTime, g = d.fade.gain;
    if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); }
    g.linearRampToValueAtTime(0, t + len); d.gone = t + len + .05;
  };
  const drop = d => { for (const s of d.slots) { for (const q of s.src) try { q.stop(); } catch { } s.p.disconnect(); } for (const q of d.beds) try { q.stop(); } catch { } d.fade.disconnect(); d.send.disconnect(); decks.splice(decks.indexOf(d), 1); };
  const pump = until => { // write bars up to this time
    const d = current; if (!d) return; const s = STYLE[d.id];
    if (d.time < ctx.currentTime - .05) d.time = ctx.currentTime + .05; // after a pause, carry on from now
    while (d.time < until) d.time += s.bar(d, d.time, d.n++);
  };
  let timer = 0;
  const tick = () => {
    for (let i = decks.length - 1; i >= 0; i--) if (decks[i].dead && ctx.currentTime > decks[i].gone) drop(decks[i]);
    if (!decks.length) { clearInterval(timer); timer = 0; return; }
    if (typeof document !== 'undefined' && document.hidden) return;
    if (ctx.state !== 'suspended') pump(ctx.currentTime + AHEAD);
  };
  const stop = () => { if (current) fadeOut(current, FADE); current = null; };
  const play = id => {
    if (!STYLE[id]) return stop();
    if (current && current.id === id) return;
    const first = !current, t = ctx.currentTime; stop();
    while (decks.length > 1) { const old = decks[0]; if (!old.dead) fadeOut(old, .05); drop(old); } // quick flipping through a menu
    const s = STYLE[id], fade = G(0, mix), send = G(s.verb, verb), trim = G(TRIM[id]), lp = F('lowpass', s.tone, .5); fade.connect(send); lp.connect(trim).connect(fade);
    const d = current = { id, in: lp, fade, send, slots: [], beds: [], t0: t + .03, time: t + .06, n: 0, dead: false, gone: 0 };
    decks.push(d); fade.gain.setValueAtTime(0, t); fade.gain.linearRampToValueAtTime(1, t + (first ? .6 : FADE));
    if (s.start) s.start(d);
    pump(t + AHEAD);
    if (!timer) timer = setInterval(tick, 120);
  };
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { const t = ctx.currentTime; out.gain.setTargetAtTime(document.hidden ? 0 : level, t, .05); });
  let level = 1, ducked = 0, phones = true;
  return {
    play, stop,
    duck(v) { v = Math.max(0, Math.min(1, v)); if (v === ducked) return; ducked = v; duckG.gain.setTargetAtTime(1 - v, ctx.currentTime, .15); }, // 0 = full, 1 = silent
    headphones(on) { on = !!on; if (on === phones) return; phones = on; const t = ctx.currentTime; near.gain.setTargetAtTime(on ? 1 : 0, t, .12); far.gain.setTargetAtTime(on ? 0 : 1, t, .12); },
    level(v) { v = Math.max(0, Math.min(1.5, v)); if (v === level) return; level = v; out.gain.setTargetAtTime(v, ctx.currentTime, .1); },
    // for tests: write ahead in an OfflineAudioContext, and report voice use
    pump, get current() { return current ? current.id : 'off'; }, get peakVoices() { return peakVoices; }
  };
}
