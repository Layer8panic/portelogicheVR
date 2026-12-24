'use strict';
/* =========================================================
   AUDIO: MIXER ED EFFETTI SPAZIALIZZATI
   I suoni sono file già allo stesso volume percepito (tools/suoni.py): il numero passato a play dice
   quanto si sentono. Catena: effetti e voci → compressore → limitatore ← musica.
   Chi ha una posizione passa anche dal riverbero della stanza in cui si trova il giocatore.
   ========================================================= */
// riverbero di ogni ambiente: durata della coda (s), quanto è scura, quanto se ne sente
const ROOMS = { house: [0.7, 0.35, 0.1], factory: [2.1, 0.42, 0.26], yard: [0.5, 0.25, 0.02] };
const MASTER = 0.43; // il compressore recupera da solo qualche decibel: così le voci stanno intorno a -16 LUFS
class Synth {
  constructor() { this.ctx = null; this.buffers = {}; this.enabled = true; this.impacts = []; this.onReady = null; }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = this.ctx = new AC();
    // in fondo a tutto un limitatore: anche con voci, musica e fuochi insieme non si distorce mai
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -2.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12; lim.connect(c.destination);
    this.master = c.createGain(); this.master.gain.value = MASTER; const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 2.5; comp.attack.value = 0.006; comp.release.value = 0.2; this.master.connect(comp); comp.connect(lim);
    // la musica passa da un'uscita sua, così gli effetti forti non la fanno "pompare"
    this.out = c.createGain(); this.out.connect(lim);
    this.rev = c.createGain(); this.rooms = {}; this.wet = {}; this.room(typeof game === 'undefined' ? 'house' : game.area);
    if (this.onReady) this.onReady();
  }
  // la stanza cambia: il riverbero vecchio si spegne, quello nuovo si accende
  room(a) {
    if (!this.ctx || !ROOMS[a]) return; const c = this.ctx, t = c.currentTime;
    if (!this.rooms[a]) { const [d, k, g] = ROOMS[a], SR = c.sampleRate, n = SR * d | 0, b = c.createBuffer(2, n, SR); for (let q = 0; q < 2; q++) { const x = b.getChannelData(q); let y = 0; for (let i = 0; i < n; i++) { const u = i / n; y += (k * (1 - 0.6 * u)) * ((Math.random() * 2 - 1) - y); x[i] = y * Math.pow(1 - u, 1.4) * Math.exp(-4.5 * u); } for (let j = 0; j < 7; j++) { const i = (SR * (0.006 + 0.05 * Math.random() * Math.min(1, d))) | 0; x[i] += (Math.random() < 0.5 ? -1 : 1) * 0.5 * (1 - j / 9); } } const v = c.createConvolver(), w = c.createGain(); v.buffer = b; w.gain.value = 0; w.K = g; v.connect(w); w.connect(this.master); this.rooms[a] = v; this.wet[a] = w; }
    for (const r in this.wet) this.wet[r].gain.setTargetAtTime(r === a ? this.wet[r].K : 0, t, 0.15);
    if (this.now !== a) { if (this.now) this.old = [this.rooms[this.now], t + 1]; this.rev.connect(this.rooms[a]); this.now = a; }
  }
  setPos(p, pos) { if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z); }
  panner(pos, ref = 0.8) { const p = this.ctx.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.15; this.setPos(p, pos); if (this.rev) p.connect(this.rev); return p; }
  play(name, vol = 1, rate = 1, pos = null, ref = 0.8) {
    if (!this.ctx || !this.enabled) return;
    const buf = this.buffers[name]; if (!buf || !Number.isFinite(vol) || !Number.isFinite(rate) || rate <= 0) return;
    const s = this.ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
    const g = this.ctx.createGain(); g.gain.value = vol; s.connect(g);
    if (pos) { const p = this.panner(pos, ref); g.connect(p); p.connect(this.master); } else g.connect(this.master);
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
    if (!this.ctx) return; if (this.old && this.ctx.currentTime > this.old[1]) { if (this.old[0] !== this.rooms[this.now]) { try { this.rev.disconnect(this.old[0]); } catch (e) { /* già staccato */ } } this.old = null; }
    const L = this.ctx.listener; cam.getWorldPosition(_v1); cam.getWorldQuaternion(_q1);
    const f = _v2.set(0, 0, -1).applyQuaternion(_q1), u = _v3.set(0, 1, 0).applyQuaternion(_q1);
    if (L.positionX) { L.positionX.value = _v1.x; L.positionY.value = _v1.y; L.positionZ.value = _v1.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; }
    else { L.setPosition(_v1.x, _v1.y, _v1.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
  }
  toggle() { this.enabled = !this.enabled; if (this.master) { this.master.gain.value = this.enabled ? MASTER : 0; this.out.gain.value = this.enabled ? 1 : 0; } return this.enabled; }
}
const synth = new Synth();
