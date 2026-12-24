'use strict';
/* =========================================================
   AUDIO D'AMBIENTE
   Fuori il vento, in casa il camino e l'orologio. In fabbrica si sente a che punto siamo: all'inizio una
   sala vuota, poi a ogni reparto che riparte tornano i martelletti, le cremagliere e le chiacchiere degli
   elfi. In più i suoni della macchina che si sta usando.
   ========================================================= */
const amb = { st: null, loops: [], bed: {}, k: 0, T: 2, last: '' };
synth.onReady = () => { voice.index(); music.ensure();
  ASSETS.onSfx = () => { const L = (n, pos, ref) => synth.buffers[n] ? synth.loop(n, pos, ref) : null; amb.wind = L('vento', null, 1); amb.fire = L('camino', houseFire.pos, 1.2); amb.clock = L('clocktick', new V3(-1.6, 2.35, -3.9), 1.2); amb.bed = { viva: L('fabbrica'), ferma: L('salaferma') }; amb.ready = true; }; ASSETS.loadSfx();
};
// che cosa si sente da ogni reparto quando lavora
const VITA = [['martello', 'raganella', 'pacco'], ['martello', 'sega', 'gioco'], ['raganella', 'gioco', 'jingle'], ['ding', 'pop', 'elfo'], ['magic', 'jingle', 'elfo'], ['paper', 'elfo', 'pacco'], ['tonfo', 'ding', 'elfo']], VITA_V = { martello: 0.9, raganella: 0.75, sega: 0.8, gioco: 0.8, elfo: 0.95, ding: 0.5, pop: 0.6, magic: 0.45, jingle: 0.6, paper: 0.7, pacco: 0.8, tonfo: 0.35 };
const riavviati = () => game.phase === 'tree' || game.phase === 'lab' ? 7 : stations.reduce((n, s) => n + (s.solved ? 1 : 0), 0);
function vita(dt, talking, n) {
  if ((amb.T -= dt * (0.35 + 0.65 * n / 7) * (talking ? 0.45 : 1)) > 0) return; amb.T = rnd(0.9, 2.4); let k = (Math.random() * 7) | 0; for (let i = 0; i < 7 && !(game.phase === 'tree' || game.phase === 'lab' || stations[k].solved); i++) k = (k + 1) % 7; if (k === game.stIdx) return; // davanti a sé si sente già la macchina
  const V = VITA[k], name = V[(Math.random() * V.length) | 0]; if (name === amb.last) return; amb.last = name; const s = stations[k], su = Math.random() < 0.4, p = su ? new V3((s.frame.position.x < 0 ? -1 : 1) * 11.2, GALL.y + 0.9, clamp(s.frame.position.z + rnd(-2, 2), -48, -32)) : s.L(rnd(-0.8, 0.8), 1.1, -1.4);
  synth.play(name, VITA_V[name] * rnd(0.6, 1) * (talking ? 0.55 : 1), rnd(0.94, 1.08), p, 2.4);
}
// restituisce true se la macchina sta suonando una musica sua: allora la colonna sonora tace
function updateAmbience(talking, dt = 0.016) {
  if (!synth.ctx || !amb.ready) return false; const a = game.area, home = a !== 'factory', n = home ? 0 : riavviati(), sp = talking ? 0.62 : 1;
  synth.setGain(amb.wind, a === 'yard' ? 0.4 : a === 'house' ? 0.09 : 0.05, 0.8); synth.setGain(amb.clock, a === 'house' ? 0.35 : 0, 0.5); synth.setGain(amb.fire, home ? 0.6 : 0, 0.5);
  synth.setGain(amb.bed.ferma, home ? 0 : 0.42 * (1 - n / 7) * sp, 0.9); synth.setGain(amb.bed.viva, home || !n ? 0 : (0.12 + 0.26 * n / 7) * sp, 0.9); if (!home && n && game.phase !== 'travel') vita(dt, talking, n);
  const st = !home && game.stIdx >= 0 && (game.phase === 'play' || game.phase === 'win') ? stations[game.stIdx] : null;
  if (st !== amb.st) { for (const l of amb.loops) { if (!l.n) continue; synth.setGain(l.n, 0, 0.15); try { l.n.s.stop(synth.ctx.currentTime + 1); } catch (e) { /* già fermo */ } } amb.loops = st ? st.loops.filter(l => synth.buffers[l[0]]).map(([m, v, p]) => ({ n: synth.loop(m, st.L(p.x, p.y, p.z), 1.5), v })) : []; amb.st = st; }
  let solo = false; for (const l of amb.loops) { const v = l.v(); synth.setGain(l.n, v * 1.6 * (talking ? 0.45 : 1), 0.1); if (st.solo && v > 0.05) solo = true; }
  return solo;
}
// passi sul legno, sul tappeto e nella neve
function footstep(pos, vol) { const y = game.area === 'yard'; synth.play(y ? 'neve' : 'passo', vol * (y ? 1.3 : 1.15), rnd(0.94, 1.1), pos); }
