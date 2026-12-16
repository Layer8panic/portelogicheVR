'use strict';
/* =========================================================
   MUSICHE NATALIZIE (melodie tradizionali di pubblico dominio)
   carillon + basso + sonagli, generate nota per nota
   ========================================================= */
const midiF = n => 440 * Math.pow(2, (n - 69) / 12);
const SONGS = {
  // Jingle Bells (J. Pierpont, 1857) – ritornello
  jingle: { bpm: 132, bar: 4, oct: 12, bells: true, bass: [48, 48, 48, 48, 53, 48, 43, 43, 48, 48, 48, 48, 53, 48, 43, 48], mel: [
    [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
    [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5], [64, 1], [62, 1], [62, 1], [64, 1], [62, 2], [67, 2],
    [64, 1], [64, 1], [64, 2], [64, 1], [64, 1], [64, 2], [64, 1], [67, 1], [60, 1.5], [62, 0.5], [64, 4],
    [65, 1], [65, 1], [65, 1.5], [65, 0.5], [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5], [67, 1], [67, 1], [65, 1], [62, 1], [60, 4]] },
  // Deck the Halls (melodia gallese tradizionale)
  deck: { bpm: 120, bar: 4, oct: 12, bells: false, bass: [48, 48, 43, 48, 48, 48, 43, 48, 43, 48, 50, 43, 48, 48, 53, 48], mel: [
    [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1], [62, 0.5], [64, 0.5], [65, 0.5], [62, 0.5], [64, 1.5], [62, 0.5], [60, 1], [59, 1], [60, 2],
    [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1], [62, 0.5], [64, 0.5], [65, 0.5], [62, 0.5], [64, 1.5], [62, 0.5], [60, 1], [59, 1], [60, 2],
    [62, 1.5], [64, 0.5], [65, 1], [62, 1], [64, 1.5], [65, 0.5], [67, 1], [62, 1], [64, 0.5], [66, 0.5], [67, 1], [69, 0.5], [71, 0.5], [72, 1], [71, 1], [69, 1], [67, 2],
    [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 1], [62, 1], [64, 1], [60, 1], [69, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [67, 1.5], [65, 0.5], [64, 1], [62, 1], [60, 2]] },
  // We Wish You a Merry Christmas (canto tradizionale inglese) – 3/4
  wish: { bpm: 112, bar: 3, oct: 12, bells: false, bass: [43, 43, 48, 45, 50, 47, 48, 50, 43], mel: [
    ['R', 2], [62, 1], [67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5], [64, 1], [64, 1], [64, 1], [69, 1], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5], [66, 1], [62, 1], [62, 1],
    [71, 1], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5], [67, 1], [64, 1], [62, 0.5], [62, 0.5], [64, 1], [69, 1], [66, 1], [67, 3]] },
  // Astro del ciel / Silent Night (F. Gruber, 1818) – 6/8 in crome
  silent: { bpm: 150, bar: 6, oct: 12, bells: false, soft: true, bass: [48, 48, 48, 48, 43, 43, 48, 48, 53, 48, 48, 48, 53, 48, 48, 48, 43, 43, 48, 48, 48, 43, 48, 48], mel: [
    [67, 3], [69, 1], [67, 2], [64, 6], [67, 3], [69, 1], [67, 2], [64, 6], [74, 4], [74, 2], [71, 6], [72, 4], [72, 2], [67, 6],
    [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6], [69, 4], [69, 2], [72, 3], [71, 1], [69, 2], [67, 3], [69, 1], [67, 2], [64, 6],
    [74, 4], [74, 2], [77, 3], [74, 1], [71, 2], [72, 6], [76, 6], [72, 3], [67, 1], [64, 2], [67, 3], [65, 1], [62, 2], [60, 6], ['R', 6]] }
};
class MusicBox {
  constructor() { this.song = null; this.next = 0; this.idx = 0; this.beatPos = 0; this.out = null; this.vol = 0.32; this.target = 0; }
  ensure() {
    const ctx = synth.ctx; if (!ctx || this.out) return;
    const sr = ctx.sampleRate, n = Math.floor(sr * 2.4), ir = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4); }
    this.bus = ctx.createGain(); const rev = ctx.createConvolver(); rev.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.35; const dry = ctx.createGain(); dry.gain.value = 0.8;
    this.out = ctx.createGain(); this.out.gain.value = 0;
    this.bus.connect(dry); this.bus.connect(rev); rev.connect(wet); dry.connect(this.out); wet.connect(this.out); this.out.connect(synth.master);
  }
  play(name, vol = 0.32) {
    this.ensure(); if (!this.out) { this.pending = [name, vol]; return; }
    if (this.song === SONGS[name]) { this.setVol(vol); return; }
    this.song = SONGS[name]; this.idx = 0; this.beatPos = 0; this.next = synth.ctx.currentTime + 0.3; this.setVol(vol);
  }
  setVol(v) { this.vol = v; if (this.out) this.out.gain.setTargetAtTime(settings.music && synth.enabled ? v : 0, synth.ctx.currentTime, 0.8); }
  stop() { if (this.out) this.out.gain.setTargetAtTime(0, synth.ctx.currentTime, 0.5); this.song = null; }
  box(f, t, vel, dur) {
    const ctx = synth.ctx, g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(2.6, dur + 1.0)); g.connect(this.bus);
    for (const [h, a] of [[1, 1], [2, 0.12], [3, 0.22], [5.4, 0.07]]) { const o = ctx.createOscillator(); o.frequency.value = f * h; const og = ctx.createGain(); og.gain.value = a; o.connect(og); og.connect(g); o.start(t); o.stop(t + Math.min(2.7, dur + 1.1)); }
  }
  bass(f, t, vel, dur) {
    const ctx = synth.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vel, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(this.bus); o.start(t); o.stop(t + dur + 0.05);
  }
  bell(t, vel) { const ctx = synth.ctx, s = ctx.createBufferSource(); s.buffer = synth.buffers.sleighbell; s.playbackRate.value = rnd(0.95, 1.08); const g = ctx.createGain(); g.gain.value = vel; s.connect(g); g.connect(this.bus); s.start(t); }
  update() {
    const S = this.song; if (!S || !this.out || !settings.music) return;
    const ctx = synth.ctx, bl = 60 / S.bpm; if (this.next < ctx.currentTime) this.next = ctx.currentTime + 0.05;
    while (this.next < ctx.currentTime + 0.3) {
      const [n, d] = S.mel[this.idx];
      const bar = Math.floor(this.beatPos / S.bar + 1e-6), inBar = this.beatPos - bar * S.bar;
      if (inBar < 1e-6) { const b = S.bass[bar % S.bass.length]; this.bass(midiF(b), this.next, S.soft ? 0.14 : 0.2, bl * S.bar * 0.95); }
      if (n !== 'R') this.box(midiF(n + S.oct), this.next, S.soft ? 0.11 : 0.15, d * bl);
      if (S.bells) for (let k = 0; k < d; k += 1) if (Math.abs((this.beatPos + k) % 1) < 1e-6) this.bell(this.next + k * bl, ((this.beatPos + k) % 2 < 1e-6 ? 0.18 : 0.1));
      this.next += d * bl; this.beatPos += d; this.idx++;
      if (this.idx >= S.mel.length) { this.idx = 0; this.beatPos = 0; this.next += bl * 2; }
    }
  }
}
const musicBox = new MusicBox();  // carillon sintetizzato: riserva se i brani non si caricano
