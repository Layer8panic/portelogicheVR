'use strict';
/* =========================================================
   VOCI DEI PERSONAGGI
   'dub'  = doppiaggio: ogni battuta è un file mp3 registrato in anticipo
            (assets/audio/voci, una voce diversa per Babbo Natale e per ogni elfo),
            suonato in 3D dalla testa di chi parla, con la bocca che segue il volume
   'blip' = suoni cantilenati (anche quando una battuta non ha il file)
   ========================================================= */
const VOICE_DIR = 'assets/audio/voci/';
function fnv32(s) { let h = 0x811c9dc5; for (const b of new TextEncoder().encode(s)) { h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(16).padStart(8, '0'); }
const voice = {
  index: null, cache: new Map(), cur: new Map(), duckV: 1,
  load() { fetch(VOICE_DIR + 'index.json').then(r => r.ok ? r.json() : {}).then(j => { this.index = j; }).catch(() => { this.index = {}; }); },
  key(ch, text) { const id = ch.voiceId || 'elf0'; return id + '_' + fnv32(id + '|' + String(text).trim()); },
  // durata della battuta registrata (0 se non c'è o se il doppiaggio è spento)
  duration(ch, text) { if (!ch || settings.voices !== 'dub' || !this.index) return 0; return this.index[this.key(ch, text)] || 0; },
  buffer(k) {
    if (!this.cache.has(k)) {
      this.cache.set(k, fetch(VOICE_DIR + k + '.mp3').then(r => r.arrayBuffer()).then(b => synth.ctx.decodeAudioData(b)).catch(() => null));
      if (this.cache.size > 40) this.cache.delete(this.cache.keys().next().value); // tiene in memoria solo le ultime battute
    }
    return this.cache.get(k);
  },
  prefetch(ch, text) { if (ch && settings.voices === 'dub' && this.index && synth.ctx) { const k = this.key(ch, text); if (this.index[k]) this.buffer(k); } },
  speak(ch, text) {
    this.stop(ch);
    if (settings.voices === 'dub' && this.index && synth.ctx && synth.enabled) {
      const k = this.key(ch, text); if (this.index[k]) { this.play(ch, k); return true; }
    }
    return false;
  },
  play(ch, k) {
    const tok = { k }; this.cur.set(ch, tok);
    this.buffer(k).then(buf => {
      if (!buf || this.cur.get(ch) !== tok || !(ch.talking > 0)) return;
      const ctx = synth.ctx, src = ctx.createBufferSource(); src.buffer = buf;
      const g = ctx.createGain(); g.gain.value = 1.25;
      const p = synth.panner(ch.headWorld(_v1), ch.kind === 'santa' ? 1.4 : 1.1);
      src.connect(g); g.connect(p); p.connect(synth.master);
      Object.assign(tok, { src, p, buf, pcm: buf.getChannelData(0), t0: this.now(), on: true });
      src.onended = () => { if (!window.__vclock && this.cur.get(ch) === tok) this.cur.delete(ch); };
      src.start(); if (this.onPlay) this.onPlay(ch, k);
    });
  },
  now() { return window.__vclock ? window.__vclock() : synth.ctx.currentTime; },
  stop(ch) { const t = this.cur.get(ch); if (t && t.src) { try { t.src.stop(); } catch (e) { /* già finita */ } if (this.onStop) this.onStop(ch, t.k); } this.cur.delete(ch); },
  // volume istantaneo della voce (per muovere la bocca); -1 se non sta parlando con un file
  level(ch) {
    const t = this.cur.get(ch); if (!t) return -1; if (!t.pcm) return 0;
    const el = this.now() - t.t0, n = t.pcm.length, i0 = Math.floor(el * t.buf.sampleRate);
    if (i0 >= n) { this.cur.delete(ch); return -1; }
    let s = 0, c = 0; for (let i = Math.max(0, i0 - 600); i < Math.min(n, i0 + 600); i += 3) { s += t.pcm[i] * t.pcm[i]; c++; }
    if (t.p) synth.setPos(t.p, ch.headWorld(_v1));
    return Math.sqrt(s / Math.max(1, c));
  },
  pending(ch) { return this.cur.has(ch); },
  // la musica si abbassa mentre qualcuno parla
  update(dt) { this.duckV += ((this.cur.size ? 0.42 : 1) - this.duckV) * Math.min(1, dt * 4); },
  blip(ch) {
    const base = ch.kind === 'santa' ? 140 : 520 * (ch.pitch || 1);
    ch.headWorld(_v1); synth.tone(base * rnd(0.85, 1.25), ch.kind === 'santa' ? 0.09 : 0.06, ch.kind === 'santa' ? 0.12 : 0.08, ch.kind === 'santa' ? 'sawtooth' : 'triangle', _v1);
  }
};
voice.load();
