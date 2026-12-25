'use strict';
/* =========================================================
   REGIA
   La storia va avanti da sola: ogni battuta dura quanto la sua voce. Il
   giocatore decide solo con le mani, e alla fine sceglie se ricominciare o
   giocare nel Laboratorio.
   ========================================================= */
const game = { phase: 'intro', area: 'house', stIdx: -1, queue: [], cur: null, curT: 0, ate: false, onDone: null, endShown: false };
const whoChar = w => w === 'S' ? santa : elves[w];
const later = (sec, fn) => tween(sec, () => {}, fn); // come setTimeout, ma sul tempo del gioco: si ferma se il visore va in pausa
function sayLine(ch, text, anim) { const rec = voice.has(ch, text), dur = rec ? rec[1] + 0.9 : clamp(2.2 + text.length * 0.07, 3.4, 14); elves.concat(santa).forEach(c => { if (c !== ch && c.talking > 0) c.hush(); }); ch.root.visible = true; game.last = [ch, text]; ch.say(text, dur); if (anim) ch.setMode(anim, Math.min(dur, 3.2)); return dur; }
function runSeq(items, onDone) { if (game.cur && game.cur.ch) game.cur.ch.hush(); game.queue = items.slice(); game.cur = null; game.curT = 0; game.onDone = onDone || null; nextItem(); }
function nextItem() {
  if (game.cur && game.cur.ch) game.cur.ch.hush();
  game.cur = game.queue.shift() || null; if (!game.cur) { const cb = game.onDone; game.onDone = null; if (cb) cb(); return; }
  const nx = game.queue.find(q => Array.isArray(q)); if (nx && typeof nx[1] === 'string') voice.load(whoChar(nx[0]), nx[1]);
  const it = game.cur; it.t = 0;
  if (Array.isArray(it)) { const [w, text, anim] = it, ch = whoChar(w); it.ch = ch; game.curT = sayLine(ch, text, anim); return; }
  if (it.fn) it.fn(); game.curT = it.until ? Infinity : (it.wait || 0);
}
function updateSeq(dt) {
  if (!game.cur) return; const it = game.cur; it.t += dt;
  if (it.until) { if (speaking()) it.t -= dt; else if (it.hint && it.t > (it.nextHint || 16)) { it.nextHint = it.t + 22; it.hint(); } if (it.until() || (it.max && it.t > it.max && !speaking())) nextItem(); return; }
  game.curT -= dt; if (it.ch && voice.busy(it.ch)) game.curT = Math.max(game.curT, 0.8); if (game.curT <= 0) nextItem();
}
function repeatLine() { if (game.phase === 'play' && game.stIdx >= 0 && !game.cur && (stations[game.stIdx].ready || stations[game.stIdx].stage === 'monta')) { const st = stations[game.stIdx], S = SCRIPT.stations[st.idx]; if (st.stage === 'accendi') sayLine(elves[st.idx], S.goal); else runSeq(st.stage === 'monta' ? S.intro.slice(1) : S.montata, null); return; } const L = game.last; if (!L || !L[0].root.visible) return; const d = sayLine(L[0], L[1]); if (Array.isArray(game.cur)) game.curT = d; }
// di nuovo davanti alla macchina, dritto e all'altezza giusta (al posto delle levette)
function backInPlace() { if (!game.pose || game.phase === 'travel' || loco.pending) return; synth.play('whoosh', 0.35, 1.3); loco.fade = 0.001; loco.pending = { ...game.pose, stay: true, after: null }; }
const usingHands = () => renderer.xr.isPresenting && inters.some(I => I.isHand && I.active);
const speaking = () => santa.talking > 0 || elves.some(e => e.talking > 0);
// salta la battuta: tasto A del controller destro, Invio sul PC, "Salta" nel pannello del docente
function skipLine() { if (game.cur && (Array.isArray(game.cur) || (game.cur.wait !== undefined && !game.cur.until))) nextItem(); else [santa, ...elves].forEach(c => { if (c.talking > 0) c.hush(); }); }
// transizione con dissolvenza verso una posa
function travel(area, x, z, yaw, after, view) {
  loco.fade = 0.001; loco.pending = { area, x, z, yaw, after, ...view }; synth.play('magic', 0.5);
}
// a ogni reparto si arriva guardando la lavagna, ovunque fosse girata la testa un attimo prima
function versoLavagna(st, x, z) { const b = st.frame.localToWorld(st.boardPose.pos.clone()); return Math.atan2(x - b.x, z - b.z); }
// sullo schermo la testa non si gira da sola: dopo qualche secondo l'inquadratura passa alla macchina, a meno che chi gioca non l'abbia già spostata
function mostraLavagna(st) {
  const w = headPos(new V3()), T1 = controls.target.clone(), o = rig.worldToLocal(w.clone()), y = versoLavagna(st, w.x, w.z), pit = 0.03, T0 = rig.worldToLocal(new V3(w.x - Math.sin(y) * Math.cos(pit) * 0.05, w.y + Math.sin(pit) * 0.05, w.z - Math.cos(y) * Math.cos(pit) * 0.05)); controls.target.copy(T0); controls.update();
  later(4.5, () => { if (game.phase !== 'play' || game.stIdx !== st.idx || renderer.xr.isPresenting || controls.target.distanceTo(T0) > 0.002) return; tween(1.3, u => { controls.target.lerpVectors(T0, T1, smooth(u)).sub(o).setLength(0.05).add(o); }); });
}
function applyTravel(p) {
  if (!p.stay) { tweens.length = 0; buio.b = 0; setArea(p.area); } game.pose = { area: p.area, x: p.x, z: p.z, yaw: p.yaw };
  // chi gioca seduto o è basso viene alzato quanto basta per arrivare ai comandi
  { const eye = renderer.xr.isPresenting ? headPos(_v4).y - rig.position.y : 0; rig.position.y = eye > 0.4 ? clamp(1.42 - eye, 0, 0.6) : 0; rig.updateMatrixWorld(true); }
  const h = headPos(_v4), cam = _v5; camera.getWorldDirection(cam); const curYaw = Math.atan2(-cam.x, -cam.z);
  const dyaw = (renderer.xr.isPresenting && p.guarda ? versoLavagna(p.guarda, p.x, p.z) : p.yaw) - curYaw; const hx = h.x, hz = h.z, c = Math.cos(dyaw), s = Math.sin(dyaw);
  const rx = rig.position.x - hx, rz = rig.position.z - hz; rig.position.x = hx + rx * c + rz * s; rig.position.z = hz - rx * s + rz * c; rig.rotation.y += dyaw;
  rig.updateMatrixWorld(true); headPos(_v4); rig.position.x += p.x - _v4.x; rig.position.z += p.z - _v4.z;
  for (const I of inters) if (I.held) { if (I.held.onRelease) I.held.onRelease(I); I.held = null; }
  // al PC si guarda da un passo più indietro e un poco in giù, così entrano insieme banco, macchina e albero
  if (!renderer.xr.isPresenting) { const F = p.area === 'factory', back = p.back ?? (F ? 0.6 : 0), side = p.side ?? (F && game.stIdx >= 0 ? 0.075 : 0), pit = p.pit ?? (F ? -0.2 : p.area === 'house' ? -0.1 : 0.06); rig.position.x += Math.sin(p.yaw) * back; rig.position.z += Math.cos(p.yaw) * back; camera.position.set(0, F ? 1.68 : 1.6, 0); rig.updateMatrixWorld(true); const w = headPos(_v4); controls.target.copy(rig.worldToLocal(_v5.set(w.x - Math.sin(p.yaw + side) * Math.cos(pit) * 0.05, w.y + Math.sin(pit) * 0.05, w.z - Math.cos(p.yaw + side) * Math.cos(pit) * 0.05))); controls.update(); }
  if (p.guarda && !renderer.xr.isPresenting) mostraLavagna(p.guarda);
  relight(); if (p.after) p.after();
}
function setArea(a) {
  game.area = a; synth.room(a);
  houseGroup.visible = a !== 'factory'; houseExt.visible = a !== 'factory'; yardGroup.visible = a !== 'factory'; factoryGroup.visible = a === 'factory'; team.group.visible = a !== 'factory' && team.state !== 'gone';
  const L = AREA_LOOK[a]; keyLight.color.setHex(L.key); keyLight.intensity = L.ki; KEY.dir.set(...L.dir).normalize(); G.uKeyPos.value.set(...L.pos); G.uKeyCol.value.setHex(L.key); renderer.toneMappingExposure = L.exp; snowfall.area(a);
  if (outdoor.userData.dentro) outdoor.userData.dentro(a === 'factory');
  // dal vicino al lontano: quello che resta nascosto non costa niente
  houseGroup.renderOrder = a === 'house' ? -2 : 1; factoryGroup.renderOrder = -2; houseExt.renderOrder = a === 'yard' ? -1 : 1; yardGroup.renderOrder = a === 'yard' ? -1 : 2; outdoor.renderOrder = 3; relight();
  props.forEach(p => { if (p.state !== 'hidden') p.mesh.visible = (p.area === 'factory') === (a === 'factory'); }); board.group.visible = a === 'factory' && game.phase !== 'lab' && game.phase !== 'tree'; ASSETS.envFor(a);
}
// carattere di ogni ambiente: luce principale (colore, forza, direzione, punto da cui arriva) ed esposizione
const AREA_LOOK = { house: { key: 0xffe0b8, ki: 0.55, dir: [0.2, 1, 0.25], pos: [0, 2.5, 0.2], exp: 1.75 }, factory: { key: 0xffe8cc, ki: 0.7, dir: [0.12, 1, 0.1], pos: [0, 6, -36], exp: 1.3 }, yard: { key: 0xa8c0ff, ki: 1.5, rt: 1.9, dir: [0.42, 0.62, 0.6], pos: [60, 80, 100], exp: 1.35 } };
function relight() { const a = game.area; headPos(_v6); if (a === 'yard' && _v6.lengthSq() < 1) _v6.set(-4, 1.6, 8); assignLights(a === 'factory' ? factoryLights : a === 'yard' ? yardLights : houseLights, a === 'house' ? null : _v6); }
const poseLook = (x, z, tx, tz) => ({ x, z, yaw: Math.atan2(-(tx - x), -(tz - z)) });
function placeElf(k, p, yaw) { const e = elves[k]; e.setFar(false); lodT = 0; e.root.visible = true; if (e.root.parent !== scene) scene.attach(e.root); e.placeAt(p.x, p.z, yaw); e.mode = 'idle'; e.holdMode = null; e.seat = null; e.hush(); e.bubble.off = 0; return e; }
function placeSanta(x, z, yaw) { santa.root.visible = true; if (santa.root.parent !== scene) scene.attach(santa.root); santa.placeAt(x, z, yaw); santa.mode = 'idle'; santa.holdMode = null; santa.seat = null; santa.hush(); }
// siede un personaggio su un divano o una poltrona: h = altezza del cuscino
function sitDown(c, h) { c.seat = c.root; c.root.position.y = h - c.hipY * 0.58 + (c.kind === 'santa' ? 0.13 : 0.06); c.mode = 'sit'; }
const faceTo = (x, z, P) => Math.atan2(P.x - x, P.z - z);
function placeStationCast(st) {
  // negli altri reparti: chi è già ripartito lavora, chi è ancora fermo aspetta sconsolato
  // nel visore stanno tutti accanto alla lavagna, lontani dalle mani di chi gioca; sullo schermo a destra, dove si vedono
  const P = st.pose(), vr = renderer.xr.isPresenting || settings.comeVR, G1 = vr ? st.elfVR : st.elfLocal; stations.forEach((s, k) => { const q = s === st ? G1 : s.elfLocal, p = s.L(q.x, 0, q.z), e = placeElf(k, p, s === st ? faceTo(p.x, p.z, P) : s.yaw + Math.PI * 0.75); if (s === st && vr) e.bubble.off = -0.33; else if (s !== st) e.mode = e.holdMode = s.solved ? 'work' : 'sad'; });
  (vr ? st.compVR : st.compLocal).forEach((c, j) => { const p = st.L(c.x, 0, c.z); const e = placeElf(7 + j, p, faceTo(p.x, p.z, P)); if (vr) e.bubble.off = -0.33; }); santa.root.visible = false;
}
function setProgress(n) { stations.forEach((s, k) => { s.reset(); if (k < n) s.setSolved(); }); tree.set(n, true); tree.star(0); LINE.fill(n); }
function hideButtons() { lanterna.off(); [restartBtn, labBtn, lab.again].forEach(b => b && b.hide()); if (mis.on) mis.stop(); else if (mis.btn) mis.btn.hide(); }
function startIntro() {
  registro.apri(); lanterna.off();  consegna.off(); dono.hide(); dono.color = 0; dono.sym = 0; dono.marco = 0;   hideAllBubbles(); hideButtons(); setProgress(0); team.reset(); Object.assign(game, { ate: false, endShown: false, phase: 'intro', stIdx: -1 }); endPanel.visible = false; magicDoor.target = 0.3;
  music.play('ufficio', 0.5); const P = poseLook(0.5, 0.35, -0.35, -2.6);
  travel('house', P.x, P.z, P.yaw, () => {
    placeSanta(0, -3.2, 0); elves.forEach(e => { e.root.visible = false; });
    runSeq([{ wait: 1.0 }, { fn: () => { if (usingHands() && !palm.told) { palm.told = true; game.queue.unshift(...SCRIPT.hands); } }, wait: 0.05 }, ...SCRIPT.intro.map(l => l[0] === 'enter' ? { fn: () => { magicDoor.target = 1; synth.play('magic', 0.6, 1, magicDoor.group.position); synth.play('jingle', 0.4, 1, magicDoor.group.position); [[0, -0.73, -1.47], [7, -1.34, -1.19], [8, -1.78, -0.67]].forEach(([k, x, z], j) => later((j * 650) / 1000, () => { if (game.phase !== 'intro') return; placeElf(k, new V3(-3.45, 0, -2.15), Math.PI / 2); elves[k].walkTo(-2.1, -2.2, 1.5, () => elves[k].walkTo(x, z, 1.4)); })); }, wait: 2.9 } : l[0] === 'prova' ? { fn: () => lanterna.start(), until: () => lanterna.done, hint: () => sayLine(elves[7], SCRIPT.lantern.hint, 'wave'), max: 45 } : l),
      { fn: () => { magicDoor.target = 2; synth.play('magic', 0.7, 0.8, magicDoor.group.position); }, wait: 0.9 }], () => goStation(0));
  });
}
function goStation(i) {
  const st = stations[i]; game.phase = 'travel'; game.stIdx = i; hideAllBubbles(); hideButtons(); st.reset(); st.aiuti = 0; dono.hide(); registro.dentro(i); const P = st.pose();
  travel('factory', P.x, P.z, P.yaw, () => {
    game.phase = 'play'; st.stage = 'monta'; st.ready = false; placeStationCast(st); board.group.visible = true; board.group.scale.setScalar(1); board.place(st); board.update(st, 0, true); dono.enter(st); music.reparto(i);
    // prima si monta la porta logica nel quadro; la tabella comincia a riempirsi quando l'elfo ha spiegato A, B e Y
    runSeq([{ wait: 0.7 }, ...SCRIPT.stations[i].intro], () => { st.idleT = 0; });
  }, { guarda: st });
}
/* ---------- il quadro parla: porta giusta, porta sbagliata, a metà strada, riavvio ---------- */
function quadroMontato(st) {
  const S = SCRIPT.stations[st.idx], e = elves[st.idx]; board.bump(); st.idleT = 0; Object.values(S.rows).forEach(t => voice.load(e, t)); intona('giusto', 0.6); synth.play('relay', 0.9, 0.9, st.L(0, 1, -0.7)); sparkBurst(st.L(0, 1.05, -0.62), 16, GATE_COL[st.cfg.gate]); [7, 8].forEach((k, j) => later(j * 0.2, () => { if (game.phase === 'play') elves[k].setMode('cheer', 1.6); }));
  runSeq([{ wait: 0.75 }, ...S.montata], () => { st.stage = 'scopri'; st.ready = true; st.stillT = 0; st.idleT = 0; st.lastBits = ''; });
}
function quadroSbagliato(st, p, k, n) { const S = SCRIPT.stations[st.idx], one = p.gateType === 'NOT', t = one && n > 1 ? SCRIPT.sbagliata.due : !one && n === 1 ? SCRIPT.sbagliata.uno : (S.sbagliata && S.sbagliata[p.gateType]) || S.monta; st.idleT = 0; st.errori = (st.errori || 0) + 1; runSeq([[st.idx, t]], null); }
function quadroMeta(st) { const S = SCRIPT.stations[st.idx]; st.idleT = 0; if (S.meta) runSeq([[st.idx, S.meta, 'cheer']], null); }
function quadroRiavvia(st) { if (st.pronta) { riavvio(st); return; } const altro = SCRIPT.stations[st.idx].altro; synth.play('tossisce', 1, 1, st.L(0, 0.95, -0.44)); st.idleT = 0; runSeq([[st.idx, altro && st.output.value === st.want ? altro : SCRIPT.nonAncora]], null); }
/* Il riavvio. Un attimo di buio, il motore che prende giri, le luci che si riaccendono una dopo
   l'altra; poi il reparto riparte tutto insieme, e con lui la musica. */
function riavvio(st) {
  st.stage = 'fatto'; game.phase = 'win'; hideAllBubbles(); runSeq([], null); const at = p => st.L(p[0], p[1], p[2]);
  buio.b = 0.62; synth.play('spegni', 0.8, 1.1, at([0, 1, -1.4])); hapticPulse(0, 0.7, 90); hapticPulse(1, 0.7, 90);
  later(0.6, () => { buio.b = 0; synth.play('avvio', 0.95, 1, at([0, 1, -1.5])); });
  [[-0.62, 0.95, -1.15], [0.62, 0.95, -1.15], [-0.42, 1.35, -1.55], [0.42, 1.35, -1.55], [0, 1.8, -1.7]].forEach((p, k) => later(0.85 + k * 0.24, () => { st.pre = 0.14 * (k + 1); synth.play('relay', 1, 0.85 + k * 0.1, at(p)); sparkBurst(at(p), 9, [0xffe08a, 0xffb050, 0xffe08a, 0xff9a70, 0xffffff][k]); hapticPulse(k % 2, 0.25 + 0.1 * k, 40); }));
  later(2.15, () => stationSolved(st));
}
// il cuore del gioco: scopri la tabella, poi accendi la macchina
function playStation(st, dt) {
  const bits = st.bits, S = SCRIPT.stations[st.idx], e = elves[st.idx]; if (bits !== st.lastBits) { st.lastBits = bits; st.stillT = 0; st.idleT = 0; } st.stillT += dt; if (st.stage === 'monta') { if (!speaking() && !game.cur && !st.q.done) st.idleT += dt; if (st.idleT > 15) { st.idleT = 0; st.hints++; st.aiuti++; if (st.hints <= 2) sayLine(e, S.monta); else { st.hints = 0; runSeq([[st.idx, SCRIPT.rescue, 'wave']], null); later(1.2, () => { if (st.stage === 'monta' && game.stIdx === st.idx) st.q.solve(); }); } } return; } if (!st.ready || st.stage === 'fatto') return; if (!speaking()) st.idleT += dt;
  if (st.stage === 'scopri') {
    if (st.stillT > 0.55 && !st.seen.has(bits)) {
      const say = [st.idx, S.rows[bits]]; st.seen.add(bits); board.bump(); intona('riga' + Math.min(4, st.seen.size + 4 - st.rows.length), 0.95, board.group.position); const left = st.rows.length - st.seen.size; st.idleT = 0;
      // chi sta parlando finisce la frase, poi arriva il commento a quello che è appena successo
      const parla = Array.isArray(game.cur) && game.cur.ch.talking > 0; if (left > 0) { if (parla) game.queue = st.aiuto ? [...game.queue, say] : [say]; else runSeq([say], null); } st.aiuto = false;
      if (left === 0) { st.stage = 'scoperto'; const poi = () => { st.stage = 'accendi'; st.quickT = 0; st.idleT = 0; st.q.turn(true); runSeq([[st.idx, S.goal]], null); }; if (parla) { game.queue = [say, ...S.found]; game.onDone = poi; } else runSeq([say, ...S.found], poi); }
    }
  }
  // se il giocatore resta fermo: prima un consiglio, poi l'elfo dà una mano
  if (st.idleT > 14 && !speaking() && !game.cur) { st.idleT = 0; st.hints++; st.aiuti++; if (st.hints <= 2) { sayLine(e, st.stage === 'accendi' ? S.goal : S.hint); } else { st.hints = 1; st.aiuto = true; runSeq([[st.idx, SCRIPT.rescue, 'wave']], null); const r = st.stage === 'accendi' ? st.goalRow() : st.rows.find(q => !st.seen.has(q.key)); if (r) { st.set(r.key); sparkBurst(st.L(0, 1.1, -0.6), 14); if (st.stage === 'accendi') later(2.2, () => { if (st.stage === 'accendi' && game.stIdx === st.idx) quadroRiavvia(st); }); } } }
}
function stationSolved(st) {
  st.solved = true; st.stage = 'fatto'; game.phase = 'win'; registro.fatta(st); board.bump(); music.piena(); fanfara(0.95); synth.play('cheer', 1.15, 1, st.L(1.4, 1, -0.7)); synth.play('vapore', 0.95, 1, st.L(0.4, 1.7, -1.8)); if (st.onSolve) st.onSolve(); LINE.puff(st.idx, headPosV);
  stations.forEach((s, k) => { if (s !== st && s.solved) later(rnd(0.1, 0.7), () => { if (game.phase === 'win') elves[k].setMode('cheer', 2.6); }); });
  for (let k = 0; k < 40; k++) bursts.spawn(st.L(rnd(-0.6, 0.6), 1.5, -1.3), new V3(rnd(-1.2, 1.2), rnd(1.4, 3), rnd(-1.2, 1.2)), [0xff4d5a, 0xffd34d, 0x2ecc71, 0x3a8aff, 0xffffff][k % 5], 2.2, 0.045, 2.2);
  // una scia di luce parte dalla macchina e riaccende il suo anello
  const a = st.L(0, 1.3, -1.6), n = st.idx + 1, ang = Math.atan2(a.x - TREE_C[0], a.z - TREE_C[1]), b = tree.ringPoint(st.idx, ang); tween(1.5, u => { const k = smooth(u); _v4.lerpVectors(a, b, k); _v4.y += Math.sin(k * Math.PI) * 1.2; for (let j = 0; j < 2; j++) bursts.spawn(_v4, new V3(rnd(-0.25, 0.25), rnd(-0.1, 0.3), rnd(-0.25, 0.25)), 0xffd890, 0.4, 0.09, 0.9); }, () => { tree.set(n); intona('anello', 1); });
  [st.idx, 7, 8].forEach((k, j) => later((j * 220) / 1000, () => { if (game.phase === 'win') elves[k].setMode('dance', 5); }));
  later(1.9, () => dono.leave()); const i = st.idx; runSeq([{ wait: 2.3 }, ...SCRIPT.stations[i].win, { wait: 0.4 }], () => { if (i < 6) goStation(i + 1); else goTree(); });
}
// gran finale: tutti sotto l'albero, manca la stella
function goTree() {
  game.phase = 'travel'; game.stIdx = -1; dono.hide(); hideAllBubbles(); hideButtons(); if (tree.lit < 7) tree.set(7, true); tree.star(0); const P = poseLook(0, -31.7, 0, -40);
  travel('factory', P.x, P.z, P.yaw, () => {
    game.phase = 'tree'; board.group.visible = false; board.group.scale.setScalar(1); music.play('albero', 0.5); const at = (g, r) => { const a = g * Math.PI / 180; return [Math.sin(a) * r, -31.7 - Math.cos(a) * r]; }, [sx, sz] = at(41, 2.35); placeSanta(sx, sz, faceTo(sx, sz, P)); [[-59, 2.3], [-45, 2.5], [-32, 2.7], [-19, 2.8], [-6, 2.95], [7, 2.95], [19, 3.1], [66, 2.1], [84, 2.0]].forEach(([g, r], k) => { const [x, z] = at(g, r); placeElf([7, 0, 1, 2, 3, 4, 5, 8, 6][k], new V3(x, 0, z), faceTo(x, z, P)); });
    starBtn.arm(false); runSeq([{ wait: 0.8 }, SCRIPT.tree[0], { fn: () => { board.recap(P); }, wait: 0.7 }, ...SCRIPT.recap, SCRIPT.tree[1], { fn: () => starBtn.arm(true), until: () => starBtn.done, hint: () => sayLine(santa, SCRIPT.treeHint, 'wave') }, { wait: 5.2 }, ...SCRIPT.star, { wait: 0.5 }], () => goLiving());
  }, { back: 0.7, side: 0.05, pit: -0.02 });
}
function lightStar() {
  synth.play('stella', 0.95); hapticPulse(0, 1, 200); hapticPulse(1, 1, 200); music.play('albero', 0.6, 1); tween(2.4, u => tree.star(u * 0.12), () => { tween(1.2, u => tree.star(0.12 + 0.88 * smooth(u)), null); for (let k = 0; k < 6; k++) later((k * 420) / 1000, () => { sparkBurst(new V3(rnd(-1.2, 1.2), 6.3 + rnd(-0.4, 0.4), -40 + rnd(0, 1.4)), 20, [0xffe08a, 0xffffff, 0xffb050][k % 3]); if (k % 2 === 0) synth.play('fireworks', 0.6, rnd(0.9, 1.1)); }); [santa, ...elves].forEach((c, k) => later((k * 110) / 1000, () => { if (game.phase === 'tree') c.setMode(k % 2 ? 'cheer' : 'dance', 6); })); synth.play('applause', 0.5); synth.play('cheer', 0.8); });
}
function goLiving() {
  game.phase = 'living'; hideAllBubbles(); hideButtons(); const P = poseLook(0.75, 1.0, 1.12, 2.7);
  travel('house', P.x, P.z, P.yaw, () => {
    music.play('silent', 0.5); placeSanta(2.62, 3.1, -2.4); sitDown(santa, 0.48); elves.forEach(e => { e.root.visible = false; }); [[7, 0.42, 2.72], [8, -0.32, 2.42], [0, 1.3, 3.1], [5, -1.2, 3.36]].forEach(([k, x, z]) => placeElf(k, new V3(x, 0, z), faceTo(x, z, P))); sitDown(elves[5], 0.6);
    merenda.arm(); merenda.give(santa, 'mr'); merenda.give(elves[7], 'mg'); merenda.give(elves[8], 'c0'); merenda.give(elves[8], 'mr', 'L'); merenda.give(elves[0], 'c1'); merenda.give(elves[5], 'mg');
    const A = SCRIPT.livingAte; runSeq([{ wait: 0.6 }, ...SCRIPT.living, { until: () => game.ate, max: 60, hint: () => sayLine(santa, SCRIPT.livingHint) }, { wait: 1.1 }, { fn: () => runSeq([{ wait: 0 }, ...(A[game.ate] || []), ...A.poi, { wait: 0.4 }], goYard) }], null);
  }, { back: 0.95, side: -0.06, pit: -0.2 });
}
function goYard() {
  merenda.off(); game.phase = 'yard'; hideAllBubbles(); hideButtons(); team.reset(); const P = poseLook(-6.3, 6.4, -3.9, 11.0);
  travel('yard', P.x, P.z, P.yaw, () => {
    consegna.arm(); music.play('slitta', 0.56); const at = (g, r) => { const a = (27.6 + g) * Math.PI / 180; return [-6.3 + Math.sin(a) * r, 6.4 + Math.cos(a) * r]; }, [sx, sz] = at(-10, 2.35); placeSanta(sx, sz, faceTo(sx, sz, P)); [[-27, 2.7], [-38.5, 3.0], [-50, 2.9], [31, 3.3], [43, 2.7], [55, 2.5], [68, 2.4], [82, 2.3], [-33, 3.9]].forEach(([g, r], k) => { const [x, z] = at(g, r); placeElf([7, 8, 0, 4, 1, 2, 3, 5, 6][k], new V3(x, 0, z), faceTo(x, z, P)); });
    const items = SCRIPT.yard.map(l => l[0] === 'give' ? { fn: () => consegna.start(), until: () => consegna.done && consegna.onSleigh.visible, hint: () => { if (consegna.gt++) consegna.finish(); else sayLine(santa, SCRIPT.giveHint, 'wave'); } } : l[0] === 'board' ? { fn: boardSleigh, until: () => !!santa.seat, max: 14 } : l[0] === 'fly' ? { fn: () => { team.takeoff(); elves.forEach((e, k) => later((k * 140) / 1000, () => e.setMode(k % 3 ? 'cheer' : 'wave', 12))); }, wait: 3.2 } : l[0] === 'end' ? { fn: showEnd, wait: 0.5 } : l);
    runSeq([{ wait: 0.8 }, ...items], null);
  });
}
function boardSleigh() {
  santa.walkTo(-3.75, 9.55, 1.1, () => { const seat = team.sleigh.userData.seat, start = santa.root.position.clone(); synth.play('boing', 0.8, 0.8, santa.root.position);
    tween(0.9, u => { seat.getWorldPosition(_v4); santa.root.position.lerpVectors(start, _v4, smooth(u)); santa.root.position.y += Math.sin(u * Math.PI) * 0.45; }, () => { seat.attach(santa.root); santa.root.position.set(0, 0, 0); santa.root.rotation.set(0, 0, 0); santa.seat = seat; santa.mode = 'sit'; synth.play('jingle', 0.6); }); });
}
function showEnd() {
  intona('fanfare', 0.7); later((700) / 1000, () => synth.play('applause', 0.45)); game.phase = 'end'; game.endShown = true; registro.finita(); drawEnd(); endPanel.visible = true; endPanel.material.opacity = 0; endPanel.position.set(-4.5, 6.2, 22);
  for (let k = 0; k < 10; k++) later((k * 420) / 1000, () => { sparkBurst(new V3(rnd(-9, 2), rnd(8, 14), rnd(20, 30)), 30, [0xffe08a, 0xff6a5a, 0x8ad0ff, 0xb8ff9a][k % 4]); if (k % 2 === 0) synth.play('fireworks', 0.65, rnd(0.85, 1.15)); });
}
function hideAllBubbles() { [santa, ...elves].forEach(c => c && c.hush()); }
function teacherGo(key) {
  synth.init(); music.ensure(); if (key === 'intro') return startIntro(); if (key === 'lab') return goLab(); if (key === 'tree') { setProgress(7); return goTree(); } if (key === 'living') { setProgress(7); tree.star(1); return goLiving(); } if (key === 'yard') { setProgress(7); tree.star(1); return goYard(); }
  const i = +key.slice(1); setProgress(i); goStation(i);
}
let endPanel = null;
function drawEnd() { const c = endPanel.userData.c, g = c.getContext('2d'), w = c.width, h = c.height; g.clearRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff9a30'; g.shadowBlur = 30; g.fillStyle = '#ffe08a'; g.font = `900 150px ${ROUNDF}`; g.fillText('Buon Natale!', w / 2, h * 0.3); g.shadowBlur = 12; g.shadowColor = '#000'; g.fillStyle = '#fff'; g.font = `700 62px ${ROUNDF}`; { const nm = registro.cur && registro.cur.nome, t = nm ? `${nm}, sei un Mago delle Porte Logiche` : 'Sei un Mago delle Porte Logiche'; let f = 62; while (g.measureText(t).width > w - 120 && f > 30) { f -= 2; g.font = `700 ${f}px ${ROUNDF}`; } g.fillText(t, w / 2, h * 0.56); } endPanel.material.map.needsUpdate = true; }
// piccole animazioni a tempo, aggiornate dal ciclo principale (funzionano anche dentro il visore)
const tweens = [];
function tween(dur, fn, done) { tweens.push({ t: 0, dur, fn, done }); }
function updateTweens(dt) { for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t += dt; const u = Math.min(1, w.t / w.dur); w.fn(u); if (u >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } } }
const PENTA = [0, 2, 4, 7, 9, 12, 14];
voice.blip = function (ch) {
  if (settings.voices === 'off' || !synth.ctx || !synth.enabled) return; const ctx = synth.ctx, t = ctx.currentTime, big = ch.kind === 'santa';
  ch.headWorld(_v1); const out = ctx.createGain(); out.gain.value = 1; const p = synth.panner(_v1, 2.0); out.connect(p); p.connect(synth.master);
  if (big) {
    // "ho" caldo: sinusoide grave + ottava morbida, attacco dolce, leggero vibrato
    const f = 98 * Math.pow(2, PENTA[(Math.random() * 4) | 0] / 12), dur = 0.2, o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = f; o2.frequency.value = f * 2; lfo.frequency.value = 6; lg.gain.value = f * 0.012; lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    const g2 = ctx.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(g); o.connect(g);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32, t + 0.035); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(out);
    for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + dur + 0.03); }
  } else {
    // campanellino: nota della scala pentatonica, timbro di celesta (fondamentale + armonica 4 smorzata)
    const f = 784 * (ch.pitch || 1) * Math.pow(2, PENTA[(Math.random() * PENTA.length) | 0] / 12) / 1.2, dur = 0.16;
    for (const [h, a, d] of [[1, 0.14, dur], [4, 0.035, dur * 0.4]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * h; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02); }
  }
};
