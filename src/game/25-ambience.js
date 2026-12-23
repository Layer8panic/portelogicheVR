'use strict';
/* =========================================================
   AUDIO D'AMBIENTE
   Vento, camino e suoni continui della macchina che si sta usando.
   ========================================================= */
const amb = { st: null, loops: [] };
synth.onReady = () => { voice.index(); music.ensure();
  ASSETS.onSfx = () => { const L = (n, pos, ref) => synth.buffers[n] ? synth.loop(n, pos, ref) : null; amb.wind = L('vento', null, 1); amb.fire = L('camino', houseFire.pos, 1.2); amb.clock = L('clocktick', new V3(-1.6, 2.35, -3.9), 1.2); amb.ready = true; }; ASSETS.loadSfx();
};
// restituisce true se la macchina sta suonando una musica sua: allora la colonna sonora tace
function updateAmbience(talking) {
  if (!synth.ctx || !amb.ready) return false; const a = game.area, home = a !== 'factory';
  synth.setGain(amb.wind, a === 'yard' ? 0.34 : a === 'house' ? 0.07 : 0.05, 0.8); synth.setGain(amb.clock, a === 'house' ? 0.3 : 0, 0.5); synth.setGain(amb.fire, home ? 0.5 : 0, 0.5);
  const st = !home && game.stIdx >= 0 && (game.phase === 'play' || game.phase === 'win') ? stations[game.stIdx] : null;
  if (st !== amb.st) { for (const l of amb.loops) { synth.setGain(l.n, 0, 0.15); const s = l.n.s; setTimeout(() => { try { s.stop(); } catch (e) { /* già fermo */ } }, 900); } amb.loops = st ? st.loops.filter(l => synth.buffers[l[0]]).map(([n, v, p]) => ({ n: synth.loop(n, st.L(p.x, p.y, p.z), 1.5), v })) : []; amb.st = st; }
  let solo = false; for (const l of amb.loops) { const v = l.v(); synth.setGain(l.n, v * (talking ? 0.4 : 1), 0.1); if (st.solo && v > 0.05) solo = true; }
  return solo;
}
// passi sul legno, sul tappeto e nella neve
function footstep(pos, vol) { synth.play('passo', vol * (game.area === 'yard' ? 1.2 : 1), game.area === 'yard' ? rnd(0.75, 0.85) : rnd(0.95, 1.12), pos); }
