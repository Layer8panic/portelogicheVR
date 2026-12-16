'use strict';
/* =========================================================
   COLONNA SONORA: brani natalizi CC0 (vedi assets/CREDITS.md)
   Ogni scena ha il suo brano, con dissolvenza incrociata.
   Se un file non si carica si usa il carillon sintetizzato.
   ========================================================= */
const TRACKS = { wish: 'office', jingle: 'factory_a', deck: 'factory_b', silent: 'living', finale: 'finale' };
class MusicPlayer {
  constructor(fallback) { this.fb = fallback; this.vol = 0.32; this.els = {}; this.amb = {}; this.failed = false; this.pending = null; this.last = performance.now(); this.cur = null; }
  get bus() { return this.fb.bus; }
  make(name, store) {
    if (!store[name]) {
      const a = new Audio(); a.src = `assets/audio/music/${name}.mp3`; a.loop = true; a.preload = 'auto'; a.volume = 0;
      const e = store[name] = { a, v: 0, target: 0, ok: true };
      a.addEventListener('error', () => { e.ok = false; if (store === this.els) this.failed = true; if (store === this.els && this.cur === name && this.song) this.fb.play(this.song, this.vol); });
    }
    return store[name];
  }
  ensure() {
    this.fb.ensure();
    for (const store of [this.els, this.amb]) for (const k in store) { const e = store[k]; if (e.target > 0 && e.a.paused && e.ok) e.a.play().catch(() => {}); }
  }
  play(song, vol = 0.32) {
    this.vol = vol; this.song = SONGS[song] ? song : 'jingle';
    const file = TRACKS[song] || song;
    if (this.failed) { this.fb.play(this.song, vol); return; }
    this.fb.stop();
    for (const k in this.els) this.els[k].target = 0;
    const e = this.make(file, this.els); e.target = 1; this.cur = file;
    if (e.a.paused) { try { e.a.currentTime = 0; } catch (err) { /* non ancora caricato */ } e.a.play().catch(() => {}); }
  }
  ambient(name, level) { const e = this.make(name, this.amb); e.target = level; if (level > 0 && e.a.paused && e.ok) e.a.play().catch(() => {}); }
  setVol(v) { this.vol = v; this.fb.setVol(v); }
  stop() { for (const k in this.els) this.els[k].target = 0; this.fb.stop(); }
  update() {
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.fb.update();
    const on = settings.music && synth.enabled ? 1 : 0, amb = synth.enabled ? 1 : 0;
    for (const k in this.els) { const e = this.els[k]; e.v += (e.target - e.v) * Math.min(1, dt * 0.7); e.a.volume = clamp(e.v * this.vol * 1.5 * on * voice.duckV, 0, 1); if (e.target === 0 && e.v < 0.01 && !e.a.paused) e.a.pause(); }
    for (const k in this.amb) { const e = this.amb[k]; e.v += (e.target - e.v) * Math.min(1, dt * 0.6); e.a.volume = clamp(e.v * 0.55 * amb, 0, 1); if (e.target === 0 && e.v < 0.01 && !e.a.paused) e.a.pause(); }
  }
}
const music = new MusicPlayer(musicBox);
