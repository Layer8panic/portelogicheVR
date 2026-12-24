'use strict';
/* =========================================================
   VOCI DEI PERSONAGGI: "blip" cantilenati o sintesi vocale
   ========================================================= */
// Voci registrate (assets/audio/voce): si caricano una battuta prima, così partono subito.
// Le frasi calcolate al momento, che non sono registrate, restano con i suoni cantilenati.
const voice = {
  idx: null, buf: new Map(), src: null,
  async index() { if (!this.idx) { this.idx = {}; try { this.idx = await (await fetch('assets/audio/voce/indice.json?v=' + VERSION)).json(); } catch (e) { /* si resta ai suoni */ } } },
  key(ch, text) { return (ch.kind === 'santa' ? 'S' : elves.indexOf(ch)) + '|' + text; },
  has(ch, text) { return settings.voices === 'voce' && synth.ctx && synth.enabled && this.idx && this.idx[this.key(ch, text)]; },
  load(ch, text) { const h = this.has(ch, text); if (!h) return null; if (!this.buf.has(h[0])) { if (this.buf.size > 20) this.buf.delete(this.buf.keys().next().value); this.buf.set(h[0], fetch('assets/audio/voce/' + h[0] + '.mp3').then(r => r.arrayBuffer()).then(d => new Promise((ok, ko) => synth.ctx.decodeAudioData(d, ok, ko))).catch(() => null)); } return this.buf.get(h[0]); },
  stop() { if (this.src) { try { this.src.stop(); } catch (e) { /* già finita */ } this.src = null; } this.pend = 0; this.turn = (this.turn || 0) + 1; },
  // la battuta sta ancora arrivando dalla rete o sta ancora suonando: il copione aspetta, così nessuno viene tagliato
  busy(ch) { if (!ch || this.who !== ch) return false; if (this.src) return performance.now() - this.t0 < 26000; return !!this.pend && performance.now() - this.pend < 6000; },
  speak(ch, text) {
    this.stop(); const p = this.load(ch, text); if (!p) return false; const turn = this.turn; this.who = ch; this.pend = performance.now();
    p.then(b => { if (turn !== this.turn) return; this.pend = 0; if (!b) return; this.t0 = performance.now(); const s = synth.ctx.createBufferSource(), g = synth.ctx.createGain(), pan = synth.panner(ch.headWorld(new V3()), 2.2); s.buffer = b; g.gain.value = ch.kind === 'santa' ? 1.5 : 1.25; s.connect(g); if (!this.an) { this.an = synth.ctx.createAnalyser(); this.an.fftSize = 512; this.lv = new Float32Array(512); } s.connect(this.an); this.who = ch; s.onended = () => { if (this.src === s) this.src = null; }; g.connect(pan); pan.connect(synth.master); s.start(); this.src = s; }); return true;
  },
  // quanto è forte la voce in questo istante: muove la bocca di chi parla
  level(ch) { if (!this.src || this.who !== ch || !this.an) return -1; this.an.getFloatTimeDomainData(this.lv); let e = 0; for (const x of this.lv) e += x * x; return clamp(Math.sqrt(e / 512) * 7, 0, 1); },
  blip(ch) {
    if (settings.voices === 'off') return;
    const base = ch.kind === 'santa' ? 140 : 520 * (ch.pitch || 1);
    ch.headWorld(_v1); synth.tone(base * rnd(0.85, 1.25), ch.kind === 'santa' ? 0.09 : 0.06, ch.kind === 'santa' ? 0.12 : 0.08, ch.kind === 'santa' ? 'sawtooth' : 'triangle', _v1);
  }
};
