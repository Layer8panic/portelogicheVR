'use strict';
/* =========================================================
   COLONNA SONORA
   Classici natalizi arrangiati per il gioco (tools/musica.py). Regola unica:
   suona SEMPRE un brano solo. Quando si cambia, quello vecchio sfuma fino al
   silenzio e solo dopo comincia il nuovo. Durante le battute si abbassa.
   ========================================================= */
class MusicPlayer {
  constructor() { this.song = null; this.want = null; this.vol = 0.3; this.cache = new Map(); this.loops = null; this.nodes = []; this.fadeEnd = 0; this.duck = 1; this.mute = false; this.busy = false; }
  init() {
    if (this.g || !synth.ctx) return; const c = synth.ctx; this.g = c.createGain(); this.g.gain.value = 0; this.d = c.createGain(); this.g.connect(this.d); this.d.connect(synth.out);
    fetch('assets/audio/music/giri.json?v=' + VERSION).then(r => r.json()).then(j => { this.loops = j; }).catch(() => { this.loops = {}; });
  }
  ensure() { this.init(); }
  load(n) { if (!this.cache.has(n)) { for (const k of [...this.cache.keys()]) if (k !== this.song && this.cache.size > 2) this.cache.delete(k); this.cache.set(n, fetch(`assets/audio/music/${n}.mp3?v=${VERSION}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(d => new Promise((ok, ko) => synth.ctx.decodeAudioData(d, ok, ko))).catch(() => { this.cache.delete(n); return null; })); } return this.cache.get(n); }
  play(n, vol = 0.3) { this.want = n; this.vol = vol; }
  stop() { this.want = null; }
  setVol() {}
  silence(t) { // spegne tutto quello che sta suonando e dice quando sarà silenzio
    const c = synth.ctx; this.g.gain.cancelScheduledValues(t); this.g.gain.setValueAtTime(this.g.gain.value, t); this.g.gain.linearRampToValueAtTime(0, t + 0.9); for (const s of this.nodes) { try { s.stop(t + 0.95); } catch (e) { /* già finito */ } } this.nodes = []; this.fadeEnd = t + 1.0; this.song = null; this.next = 0; }
  async start(n) {
    this.busy = true; const b = await this.load(n); this.busy = false; if (!b || this.want !== n || this.song) return; const c = synth.ctx, t = Math.max(c.currentTime + 0.05, this.fadeEnd);
    this.song = n; this.buf = b; this.len = (this.loops && this.loops[n]) || b.duration; this.next = t; this.g.gain.cancelScheduledValues(t); this.g.gain.setValueAtTime(0, t); this.g.gain.linearRampToValueAtTime(this.vol, t + 0.6); this.vNow = this.vol;
  }
  update(talking, solo) {
    if (!synth.ctx || !this.g || !this.loops) return; const c = synth.ctx, t = c.currentTime, want = settings.music ? this.want : null;
    if (this.song && this.song !== want) this.silence(t);
    else if (!this.song && want && !this.busy && t >= this.fadeEnd - 0.1) this.start(want);
    // giro successivo: parte esattamente sulla battuta, la coda del precedente finisce sopra
    if (this.song && this.next < t + 0.6) { const s = c.createBufferSource(); s.buffer = this.buf; s.connect(this.g); s.start(Math.max(t, this.next)); this.nodes.push(s); s.onended = () => { this.nodes = this.nodes.filter(x => x !== s); }; this.next += this.len; }
    if (this.song && this.vNow !== this.vol && t > this.fadeEnd + 1) { this.vNow = this.vol; this.g.gain.setTargetAtTime(this.vol, t, 0.5); }
    const d = solo ? 0 : talking ? 0.42 : 1; if (d !== this.duck) { this.duck = d; this.d.gain.setTargetAtTime(d, t, d < 1 ? 0.12 : 0.6); }
  }
}
const music = new MusicPlayer();
