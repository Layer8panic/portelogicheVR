'use strict';
/* =========================================================
   COLONNA SONORA
   Classici natalizi arrangiati per il gioco (tools/musica.py). Regola unica: suona SEMPRE un brano
   solo. Quando si cambia, quello vecchio sfuma fino al silenzio e solo dopo comincia il nuovo.
   Ogni reparto ha il suo brano in due vesti che vanno a tempo tra loro: sommessa (_a) quando la
   macchina è ferma, piena (_b) da quando riparte. Al riavvio si passa dall'una all'altra senza
   perdere la battuta. Durante le battute la musica si abbassa.
   ========================================================= */
const REPARTI_MUS = { r1: 'Jingle Bells', r2: 'Marcia dallo Schiaccianoci', r3: 'Deck the Halls', r4: 'Danza della Fata Confetto', r5: 'Tu scendi dalle stelle', r6: 'Carol of the Bells', r7: 'Joy to the World', albero: 'O Tannenbaum' };
class MusicPlayer {
  constructor() { this.song = null; this.want = null; this.vol = 0.5; this.cache = new Map(); this.loops = null; this.nodes = []; this.fadeEnd = 0; this.duck = 1; this.busy = false; this.full = 0; this.kNow = -1; this.parts = {}; }
  init() {
    if (this.g || !synth.ctx) return; const c = synth.ctx; this.g = c.createGain(); this.g.gain.value = 0; this.d = c.createGain(); this.g.connect(this.d); this.d.connect(synth.out); this.lay = { a: c.createGain(), b: c.createGain() }; for (const k in this.lay) this.lay[k].connect(this.g);
    fetch('assets/audio/music/giri.json?v=' + VERSION).then(r => r.json()).then(j => { this.loops = j; }).catch(() => { this.loops = {}; });
  }
  ensure() { this.init(); }
  file(n, k) { return n in REPARTI_MUS ? n + '_' + k : n; }
  load(f) { if (!this.cache.has(f)) { for (const k of [...this.cache.keys()]) if (this.cache.size > 3 && k.split('_')[0] !== this.song && k.split('_')[0] !== this.want) this.cache.delete(k); this.cache.set(f, fetch(`assets/audio/music/${f}.mp3?v=${VERSION}`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(d => new Promise((ok, ko) => synth.ctx.decodeAudioData(d, ok, ko))).catch(() => { this.cache.delete(f); return null; })); } return this.cache.get(f); }
  // full = 1: si parte già con l'orchestra piena
  play(n, vol = 0.5, full = 0) { if (this.want !== n || this.vol !== vol) { this.want = n; this.vol = vol; } this.full = full; }
  reparto(i) { this.play('r' + (i + 1), 0.5); }
  // la macchina è ripartita: entra tutta l'orchestra, e intanto si prepara il brano del reparto dopo
  piena() { this.full = 1; const q = /^r([1-6])$/.exec(this.want || ''); if (q && synth.ctx) later(6, () => this.load(this.file('r' + (+q[1] + 1), 'a'))); }
  stop() { this.want = null; }
  // si fa da parte per un momento: così la fanfara del riavvio si sente tutta
  hold(sec) { if (synth.ctx) this.holdT = synth.ctx.currentTime + sec; }
  silence(t) { // spegne tutto quello che sta suonando e dice quando sarà silenzio
    this.g.gain.cancelScheduledValues(t); this.g.gain.setValueAtTime(this.g.gain.value, t); this.g.gain.linearRampToValueAtTime(0, t + 1.1); for (const s of this.nodes) { try { s.stop(t + 1.15); } catch (e) { /* già finito */ } } this.nodes = []; this.parts = {}; this.fadeEnd = t + 1.2; this.song = null; this.next = 0; }
  node(k, t, off = 0) { const s = synth.ctx.createBufferSource(); s.buffer = this.parts[k]; s.connect(this.lay[k]); s.start(t, off); this.nodes.push(s); s.onended = () => { this.nodes = this.nodes.filter(x => x !== s); }; }
  // peso delle due vesti: la somma dell'energia resta uguale
  mix(t, tc) { const k = this.parts.b ? this.full : this.parts.a ? 0 : 1; if (k === this.kNow) return; this.kNow = k; const a = Math.cos(k * Math.PI / 2), b = Math.sin(k * Math.PI / 2); if (tc) { this.lay.a.gain.setTargetAtTime(a, t, tc); this.lay.b.gain.setTargetAtTime(b, t, tc); } else { this.lay.a.gain.cancelScheduledValues(t); this.lay.b.gain.cancelScheduledValues(t); this.lay.a.gain.setValueAtTime(a, t); this.lay.b.gain.setValueAtTime(b, t); } }
  async start(n) {
    this.busy = true; const two = n in REPARTI_MUS, k0 = two && this.full ? 'b' : 'a', b = await this.load(this.file(n, k0)); this.busy = false; if (!b || this.want !== n || this.song) return; const c = synth.ctx, t = Math.max(c.currentTime + 0.05, this.fadeEnd);
    this.song = n; this.parts = { [k0]: b }; this.len = (this.loops && this.loops[this.file(n, k0)]) || b.duration; this.next = t; this.kNow = -1; this.mix(t, 0); this.g.gain.cancelScheduledValues(t); this.g.gain.setValueAtTime(0, t); this.g.gain.linearRampToValueAtTime(this.vol, t + 0.7); this.vNow = this.vol;
    // l'altra veste arriva con calma e si aggancia alla stessa battuta
    if (two) { const k1 = k0 === 'a' ? 'b' : 'a', b1 = await this.load(this.file(n, k1)); if (b1 && this.song === n && !this.parts[k1]) { this.parts[k1] = b1; const t1 = c.currentTime + 0.06, off = t1 - (this.next - this.len); if (off > 0 && off < b1.duration - 0.2 && this.next > t) this.node(k1, t1, off); } }
  }
  update(talking, solo) {
    if (!synth.ctx || !this.g || !this.loops) return; const t = synth.ctx.currentTime, want = settings.music ? this.want : null;
    if (this.song && this.song !== want) this.silence(t);
    else if (!this.song && want && !this.busy && t >= this.fadeEnd - 0.1) this.start(want);
    // giro successivo: parte esattamente sulla battuta, la coda del precedente finisce sopra
    if (this.song && this.next < t + 0.6) { const w = Math.max(t, this.next); for (const k in this.parts) this.node(k, w); this.next = w + this.len; }
    if (this.song) this.mix(t, 0.45);
    if (this.song && this.vNow !== this.vol && t > this.fadeEnd + 1) { this.vNow = this.vol; this.g.gain.setTargetAtTime(this.vol, t, 0.5); }
    const d = solo ? 0 : talking ? 0.4 : t < (this.holdT || 0) ? 0.45 : 1; if (d !== this.duck) { this.duck = d; this.d.gain.setTargetAtTime(d, t, d < 1 ? 0.14 : 0.7); }
  }
}
const music = new MusicPlayer();
// i suoni con delle note (scritti in do) si accordano al brano che si sta sentendo, così non stonano mai
const TONICA = { ufficio: -5, r1: -5, r2: -5, r3: 5, r4: -5, r5: 5, r6: -2, r7: 2, albero: 5, silent: 0, slitta: -5, laboratorio: 5 };
function intona(name, vol = 1, pos = null) { const k = (TONICA[music.want] || 0) - (name === 'fanfare' ? -5 : 0); synth.play(name, vol, Math.pow(2, k / 12), pos); }
function fanfara(vol) { music.hold(2.4); synth.play('stazione' + ({ '-5': 'G', 5: 'F', '-2': 'Bb', 2: 'D' }[TONICA[music.want]] || 'G'), vol); }
