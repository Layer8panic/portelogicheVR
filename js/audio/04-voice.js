'use strict';
/* =========================================================
   VOCI DEI PERSONAGGI: "blip" cantilenati o sintesi vocale
   ========================================================= */
const voice = {
  speak(ch, text) {
    if (settings.voices === 'tts' && window.speechSynthesis) {
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/[^\p{L}\p{N}\s.,!?'’]/gu, '')); u.lang = 'it-IT'; u.pitch = ch.kind === 'santa' ? 0.55 : 1.7; u.rate = ch.kind === 'santa' ? 0.92 : 1.12; speechSynthesis.speak(u); return true; } catch (e) { return false; }
    }
    return false;
  },
  blip(ch) {
    if (settings.voices === 'off') return;
    const base = ch.kind === 'santa' ? 140 : 520 * (ch.pitch || 1);
    ch.headWorld(_v1); synth.tone(base * rnd(0.85, 1.25), ch.kind === 'santa' ? 0.09 : 0.06, ch.kind === 'santa' ? 0.12 : 0.08, ch.kind === 'santa' ? 'sawtooth' : 'triangle', _v1);
  }
};
