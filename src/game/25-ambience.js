'use strict';
/* =========================================================
   AUDIO D'AMBIENTE
   ========================================================= */
const amb = {};
synth.onReady = () => { voice.index();
  amb.wind = synth.loop('windLoop', null, 1, 700); amb.fire = synth.loop('fireLoop', houseFire.pos, 1.2, 900);
  amb.machine = synth.loop('fanLoop', null, 1, 1200); music.ensure(); if (music.pending) { music.play(...music.pending); music.pending = null; }
  ASSETS.onSfx = () => { amb.clock = synth.loop('clocktick', new V3(-1.6, 2.35, -3.9), 1.2, 0); }; ASSETS.loadSfx();
};
function updateAmbience(t) {
  if (!synth.ctx) return; const outside = game.area === 'yard';
  synth.setGain(amb.wind, outside ? 0.18 : 0.05, 0.8); music.ambient('wind', outside ? 0.9 : game.area === 'house' ? 0.12 : 0.05);
  if (amb.clock) synth.setGain(amb.clock, game.area === 'house' ? 0.35 : 0, 0.5); if (amb.wind && amb.wind.f) amb.wind.f.frequency.setTargetAtTime(500 + 300 * Math.sin(t * 0.3), synth.ctx.currentTime, 0.5);
  synth.setGain(amb.fire, game.area !== 'factory' ? 0.3 : 0, 0.5);
  const st = game.stIdx >= 0 ? stations[game.stIdx] : null; synth.setGain(amb.machine, game.area === 'factory' && st ? 0.05 + 0.12 * st.run : 0, 0.6);
}
