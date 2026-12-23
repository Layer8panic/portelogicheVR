'use strict';
/* =========================================================
   AUDIO: EFFETTI SINTETIZZATI (PCM 44100 Hz, spazializzati)
   ========================================================= */
class Synth {
  constructor() { this.ctx = null; this.buffers = {}; this.enabled = true; this.impacts = []; this.onReady = null; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = 0.9;
    const comp = this.ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 3;
    this.master.connect(comp); comp.connect(this.ctx.destination);
    // la musica passa da un'uscita sua, così gli effetti forti non la fanno "pompare"
    this.out = this.ctx.createGain(); this.out.connect(this.ctx.destination);
    // riverbero leggero della sala: lo prendono solo i suoni con una posizione
    { const SR = this.ctx.sampleRate, n = SR * 1.3 | 0, b = this.ctx.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const e = Math.pow(1 - i / n, 3.2); y += 0.45 * ((Math.random() * 2 - 1) - y); d[i] = y * e; } } this.rev = this.ctx.createConvolver(); this.rev.buffer = b; this.wet = this.ctx.createGain(); this.wet.gain.value = 0.16; this.rev.connect(this.wet); this.wet.connect(this.master); }
    this.generate(); if (this.onReady) this.onReady();
  }
  make(dur, fn, fade = true) {
    const SR = 44100, n = Math.floor(dur * SR), b = this.ctx.createBuffer(1, n, SR), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) { const v = fn(i / SR); d[i] = v > 1 ? 1 : v < -1 ? -1 : v; }
    if (fade) { const f = Math.min(256, n); for (let i = 0; i < f; i++) d[n - 1 - i] *= i / f; }
    return b;
  }
  generate() {
    let seed = 777; const noise = () => { seed = (seed * 16807) % 2147483647; return seed / 1073741823.5 - 1; };
    const S = Math.sin, E = Math.exp, T = TAU, SR = 44100;
    const tri = x => (2 / Math.PI) * Math.asin(Math.sin(x));
    const lp = a => { let y = 0; return x => (y += a * (x - y)); };
    const B = this.buffers, M = (d, f, fade) => this.make(d, f, fade);
    const partials = (P, nz = 0.2) => t => { let s = noise() * nz * E(-t / 0.003); for (const [f, a, d] of P) s += S(T * f * t) * a * E(-t / d); return s; };
    B.click = M(0.07, t => noise() * 0.6 * E(-t / 0.004) + S(T * 2300 * t) * 0.45 * E(-t / 0.012));
    B.on = M(0.2, t => S(T * (t < 0.07 ? 660 : 990) * t) * 0.4 * Math.min(1, t / 0.003) * E(-t / 0.08) + noise() * 0.3 * E(-t / 0.004));
    B.off = M(0.2, t => S(T * (t < 0.07 ? 520 : 330) * t) * 0.4 * Math.min(1, t / 0.003) * E(-t / 0.08) + noise() * 0.3 * E(-t / 0.004));
    B.relay = M(0.12, t => noise() * 0.55 * E(-t / 0.003) + S(T * 3200 * t) * 0.25 * E(-t / 0.012) + S(T * 170 * t) * 0.55 * E(-t / 0.025));
    B.error = M(0.5, t => Math.tanh(3 * S(T * 150 * t)) * 0.22 * Math.min(1, t / 0.01) * E(-t / 0.25));
    B.snap = M(0.3, t => noise() * 0.5 * E(-t / 0.006) + S(T * 1600 * t) * 0.3 * E(-t / 0.05) + S(T * 140 * t) * 0.55 * E(-t / 0.04));
    { let ph = 0; B.pop = M(0.18, t => { ph += (400 + 3000 * t) / SR; return S(T * ph) * 0.3 * S(Math.PI * t / 0.18); }); }
    const arp = (notes, step, tail, vol = 0.2) => t => { let s = 0; notes.forEach((f, k) => { const st = k * step; if (t >= st) { const tt = t - st; s += (tri(T * f * tt) * 0.5 + S(T * f * tt) * 0.5 + S(T * f * 2 * tt) * 0.2) * vol * Math.min(1, tt / 0.005) * E(-tt / (k === notes.length - 1 ? tail : 0.45)); } }); return s; };
    B.success = M(1.4, arp([523.25, 659.25, 783.99, 1046.5], 0.11, 0.7));
    B.fanfare = M(2.6, arp([392, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1568], 0.12, 1.2, 0.17));
    B.clang = M(0.9, partials([[523, 0.32, 0.45], [1307, 0.22, 0.25], [2149, 0.14, 0.15], [3170, 0.08, 0.08]], 0.35));
    { const f = lp(0.08); B.thud = M(0.25, t => S(T * (85 + 70 * E(-t / 0.02)) * t) * 0.6 * E(-t / 0.07) + f(noise()) * 1.4 * E(-t / 0.03)); }
    { const f = lp(0.2); B.soft = M(0.2, t => f(noise()) * 0.9 * E(-t / 0.04)); }
    B.tap = M(0.15, t => S(T * 2400 * t) * 0.25 * E(-t / 0.025) + S(T * 1150 * t) * 0.22 * E(-t / 0.03) + noise() * 0.3 * E(-t / 0.002));
    { let prev = 0; B.paper = M(0.16, t => { const n = noise(); const v = (n - prev) * 0.25; prev = n; return v * Math.min(1, t / 0.004) * E(-t / 0.05); }); }
    B.rattle = M(0.36, t => { let s = 0; for (const st of [0, 0.055, 0.12, 0.17, 0.24]) if (t >= st) { const u = t - st; s += S(T * 1500 * u) * 0.22 * E(-u / 0.01) + S(T * 210 * u) * 0.3 * E(-u / 0.02) + (u < 0.004 ? noise() * 0.4 : 0); } return s; });
    B.ding = M(2.0, partials([[1180, 0.3, 1.2], [2737, 0.15, 0.6], [5015, 0.08, 0.3]]));
    B.chime = M(3.0, partials([[392, 0.34, 2.2], [784, 0.16, 1.2], [1175, 0.1, 0.8], [1568, 0.05, 0.5]], 0.12));
    B.crackle = M(0.06, t => noise() * 0.7 * E(-t / 0.004) + noise() * 0.15 * E(-t / 0.02));
    { const f = lp(0.15); B.whoosh = M(0.35, t => f(noise()) * 1.3 * S(Math.PI * t / 0.35)); }
    B.latch = M(0.15, t => noise() * 0.5 * E(-t / 0.004) + S(T * 900 * t) * 0.3 * E(-t / 0.02) + S(T * 120 * t) * 0.5 * E(-t / 0.03));
    { let ph = 0; B.creak = M(0.9, t => { ph += (95 + 35 * S(T * 2.5 * t) + 25 * noise()) / SR; return Math.tanh(2.2 * S(T * ph)) * 0.12 * S(Math.PI * t / 0.9); }); }
    B.glass = M(0.5, t => { let s = 0; for (const [st, f] of [[0, 5200], [0.07, 6100], [0.15, 4700], [0.22, 6800]]) if (t >= st) { const u = t - st; s += S(T * f * u) * 0.07 * E(-u / 0.05); } return s; });
    // campanellini e sonagli della slitta
    B.jingle = M(0.5, partials([[2600, 0.18, 0.22], [5200, 0.09, 0.1], [7300, 0.05, 0.06]], 0.15));
    { const hits = []; for (let k = 0; k < 7; k++) hits.push([Math.random() * 0.07, rnd(3000, 6500), rnd(0.08, 0.2)]);
      B.sleighbell = M(0.45, t => { let s = 0; for (const [st, f, a] of hits) if (t >= st) { const u = t - st; s += (S(T * f * u) + 0.5 * S(T * f * 2.71 * u)) * a * E(-u / 0.06) + (u < 0.003 ? noise() * 0.2 : 0); } return s; }); }
    // cibo e bevande
    { const f = lp(0.35); B.crunch = M(0.3, t => { const gate = (Math.floor(t * 70) % 3 === 0) ? 1 : 0.25; return f(noise()) * 1.4 * gate * E(-t / 0.12); }); }
    { let ph = 0; B.gulp = M(0.35, t => { ph += (320 - 500 * t) / SR; return S(T * ph) * 0.4 * S(Math.PI * t / 0.35) + noise() * 0.03; }); }
    // meccanismi
    { let ph = 0; B.squeak = M(0.35, t => { ph += (1000 + 260 * S(T * 9 * t)) / SR; return S(T * ph) * 0.12 * S(Math.PI * t / 0.35); }); }
    B.keyturn = M(0.18, t => noise() * 0.4 * E(-t / 0.003) + S(T * 2100 * t) * 0.25 * E(-t / 0.03) + (t > 0.08 ? S(T * 1600 * (t - 0.08)) * 0.3 * E(-(t - 0.08) / 0.02) : 0));
    B.plug = M(0.2, t => noise() * 0.4 * E(-t / 0.005) + S(T * 220 * t) * 0.6 * E(-t / 0.04) + S(T * 1300 * t) * 0.2 * E(-t / 0.02));
    { const f = lp(0.4); B.spark = M(0.4, t => (Math.random() < 0.3 ? f(noise()) * 1.2 : 0) * E(-t / 0.15)); }
    { const f = lp(0.06); B.puff = M(0.35, t => f(noise()) * 2 * S(Math.PI * t / 0.35)); }
    { let ph = 0; B.whistle = M(1.3, t => { const vib = 1 + 0.008 * S(T * 6 * t); let s = 0; for (const f of [587, 740, 880]) s += S(T * f * vib * t); return (s * 0.12 + noise() * 0.03) * Math.min(1, t / 0.08) * Math.min(1, (1.3 - t) / 0.2); }); }
    { let ph = 0; B.boing = M(0.3, t => { ph += (200 + 900 * S(Math.PI * t / 0.3)) / SR; return S(T * ph) * 0.25 * E(-t / 0.15); }); }
    { let ph = 0; B.magic = M(1.6, t => { let s = 0; for (let k = 0; k < 10; k++) { const st = k * 0.07; if (t >= st) { const u = t - st, f = 900 * Math.pow(1.122, k); s += S(T * f * u) * 0.07 * E(-u / 0.35); } } return s; }); }
    // folla di elfi che esulta
    { const vs = []; for (let k = 0; k < 14; k++) vs.push([rnd(500, 950), rnd(0, 0.5), rnd(0.5, 1.2), rnd(4, 9)]);
      B.cheer = M(1.8, t => { let s = 0; for (const [f, st, len, vib] of vs) if (t >= st && t < st + len) { const u = (t - st) / len; s += S(T * f * (1 + 0.04 * S(T * vib * t)) * t) * 0.06 * S(Math.PI * u); } return s; }); }
    // loop d'ambiente
    { const f = lp(0.03); B.windLoop = M(4.0, t => f(noise()) * 3.0, false); }
    { const f = lp(0.06); B.fireLoop = M(3.0, t => f(noise()) * 2.0, false); }
    { const f = lp(0.2); B.fanLoop = M(1.0, t => f(noise()) * 0.8 + S(T * 60 * t) * 0.1, false); }
    { const f = lp(0.3); B.beltLoop = M(1.0, t => { const k = (t * 8) % 1; return f(noise()) * (k < 0.08 ? 1.2 : 0.15) + S(T * 50 * t) * 0.05; }, false); }
    { const f = lp(0.12); B.waterLoop = M(2.0, t => f(noise()) * 1.4 * (0.8 + 0.2 * S(T * 3 * t)), false); }
    { const f = lp(0.05); B.ovenLoop = M(2.0, t => f(noise()) * 1.6 + S(T * 100 * t) * 0.03, false); }
  }
  setPos(p, pos) { if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z); }
  panner(pos, ref = 0.8) { const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.15; this.setPos(p, pos); if (this.rev) p.connect(this.rev); return p; }
  play(name, vol = 1, rate = 1, pos = null) {
    if (!this.ctx || !this.enabled) return;
    const buf = this.buffers[name]; if (!buf || !Number.isFinite(vol) || !Number.isFinite(rate) || rate <= 0) return;
    const s = this.ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = vol; s.connect(g);
    if (pos) { const p = this.panner(pos); g.connect(p); p.connect(this.master); } else g.connect(this.master);
    s.start();
  }
  impact(name, vol, rate, pos) { const now = performance.now(); this.impacts = this.impacts.filter(t => now - t < 120); if (this.impacts.length >= 6) return; this.impacts.push(now); this.play(name, vol, rate, pos); }
  loop(name, pos = null, ref = 1, filterFreq = 0) {
    if (!this.ctx) return null;
    const s = this.ctx.createBufferSource(); s.buffer = this.buffers[name]; s.loop = true;
    const g = this.ctx.createGain(); g.gain.value = 0; let node = s, f = null;
    if (filterFreq) { f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq; s.connect(f); node = f; }
    node.connect(g);
    if (pos) { const p = this.panner(pos, ref); g.connect(p); p.connect(this.master); } else g.connect(this.master);
    s.start(); return { g, f, s };
  }
  setGain(l, v, tc = 0.3) { if (l && this.ctx) l.g.gain.setTargetAtTime(this.enabled ? v : 0, this.ctx.currentTime, tc); }
  tone(freq, dur, vol, type = 'triangle', pos = null) {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(freq * rnd(0.92, 1.12), t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); if (pos) { const p = this.panner(pos, 1); g.connect(p); p.connect(this.master); } else g.connect(this.master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  updateListener(cam) {
    if (!this.ctx) return;
    const L = this.ctx.listener; cam.getWorldPosition(_v1); cam.getWorldQuaternion(_q1);
    const f = _v2.set(0, 0, -1).applyQuaternion(_q1), u = _v3.set(0, 1, 0).applyQuaternion(_q1);
    if (L.positionX) { L.positionX.value = _v1.x; L.positionY.value = _v1.y; L.positionZ.value = _v1.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; }
    else { L.setPosition(_v1.x, _v1.y, _v1.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  }
  toggle() { this.enabled = !this.enabled; if (this.master) { this.master.gain.value = this.enabled ? 0.9 : 0; this.out.gain.value = this.enabled ? 1 : 0; } return this.enabled; }
}
const synth = new Synth();
