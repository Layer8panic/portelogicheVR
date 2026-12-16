'use strict';
/* =========================================================
   REGIA DELLA STORIA
   ========================================================= */
const game = { phase: 'intro', area: 'house', stIdx: -1, queue: [], cur: null, curT: 0, ate: false, onDone: null, endShown: false };
const whoChar = w => w === 'S' ? santa : elves[w];
function sayLine(ch, text, anim) { if (!ch) return 5; ch.root.visible = true; const dur = Math.max(clamp(2.2 + text.length * 0.07, 5, 13), voice.duration(ch, text) + 0.9); ch.say(text, dur); if (anim) ch.setMode(anim, dur); return dur; }
function runSeq(items, onDone) { for (const it of items) if (Array.isArray(it) && typeof it[1] === 'string') try { voice.prefetch(whoChar(it[0]), it[1]); } catch (e) { /* facoltativo */ }
  game.queue = items.slice(); game.cur = null; game.curT = 0; game.onDone = onDone || null; nextItem(); }
function nextItem() {
  if (game.cur && game.cur.ch) game.cur.ch.hush();
  game.cur = game.queue.shift() || null;
  if (!game.cur) { const cb = game.onDone; game.onDone = null; if (cb) cb(); return; }
  const it = game.cur;
  if (Array.isArray(it)) { const [w, text, anim] = it; if (typeof text === 'string') { const ch = whoChar(w); it.ch = ch; game.curT = sayLine(ch, text, anim); return; } }
  if (it.fn) { it.fn(); game.curT = it.until ? Infinity : (it.wait || 0); return; }
  if (it.wait !== undefined) { game.curT = it.wait; return; }
  if (it.until) { game.curT = Infinity; return; }
  game.curT = 0;
}
function updateSeq(dt) {
  if (!game.cur) return; const it = game.cur;
  if (it.until) { it.t = (it.t || 0) + dt; if (it.until() || (it.max && it.t > it.max)) nextItem(); return; }
  game.curT -= dt; if (game.curT <= 0) nextItem();
}
function skipLine() { if (game.cur && (Array.isArray(game.cur) || game.cur.wait !== undefined)) nextItem(); else if (game.cur && game.cur.until && game.cur.skippable) nextItem(); }
// transizione con dissolvenza verso una posa
function travel(area, x, z, yaw, after) {
  loco.fade = 0.001; loco.pending = { area, x, z, yaw, after }; synth.play('magic', 0.5);
}
function applyTravel(p) {
  setArea(p.area);
  const h = headPos(_v4), cam = _v5; camera.getWorldDirection(cam); const curYaw = Math.atan2(-cam.x, -cam.z);
  const dyaw = p.yaw - curYaw; const hx = h.x, hz = h.z, c = Math.cos(dyaw), s = Math.sin(dyaw);
  const rx = rig.position.x - hx, rz = rig.position.z - hz; rig.position.x = hx + rx * c + rz * s; rig.position.z = hz - rx * s + rz * c; rig.rotation.y += dyaw;
  rig.updateMatrixWorld(true); headPos(_v4); rig.position.x += p.x - _v4.x; rig.position.z += p.z - _v4.z;
  for (const I of inters) if (I.held) { if (I.held.onRelease) I.held.onRelease(I); I.held = null; }
  if (!renderer.xr.isPresenting) { controls.target.set(p.x - Math.sin(p.yaw) * 1.2, 1.3, p.z - Math.cos(p.yaw) * 1.2); camera.position.set(0, 1.6, 0); rig.updateMatrixWorld(true); controls.target.copy(rig.worldToLocal(controls.target.clone())); controls.update(); }
  if (p.after) p.after();
}
function setArea(a) {
  game.area = a;
  houseGroup.visible = a !== 'factory'; houseExt.visible = a !== 'factory'; yardGroup.visible = a !== 'factory'; factoryGroup.visible = a === 'factory'; team.group.visible = a !== 'factory' && team.state !== 'gone';
  assignLights(a === 'factory' ? factoryLights : houseLights);
  props.forEach(p => { if (p.state !== 'hidden') p.mesh.visible = (p.area === 'factory') === (a === 'factory'); });
  hinges.forEach(h => { h.group.visible = a === 'factory'; });
  board.group.visible = a === 'factory';
}
const poseLook = (x, z, tx, tz) => ({ x, z, yaw: Math.atan2(-(tx - x), -(tz - z)) });
function placeElf(k, p, yaw) { const e = elves[k]; e.root.visible = true; if (e.root.parent !== scene) scene.attach(e.root); e.placeAt(p.x, p.z, yaw); e.mode = 'idle'; e.seat = null; }
function placeStationCast(st) {
  stations.forEach((s, k) => { const p = s.L(s.elfLocal.x, 0, s.elfLocal.z); placeElf(k, p, s.yaw + Math.PI); elves[k].setMode(s.solved ? 'idle' : 'work', 0); if (s.solved) elves[k].mode = 'idle'; else elves[k].mode = 'work'; });
  st.compLocal.forEach((c, j) => { const p = st.L(c.x, 0, c.z); placeElf(7 + j, p, st.yaw + Math.PI); });
  santa.root.visible = false;
}
function setProgress(n) { stations.forEach((s, k) => { if (k < n) { if (!s.solved) { s.reset(); s.setSolved(); } } else s.reset(); }); }
function startIntro() {
  hideAllBubbles(); setProgress(0); team.reset(); game.ate = false; game.endShown = false; endPanel.visible = false; restartBtn.hide();
  game.phase = 'intro'; music.play('wish', 0.26);
  santa.root.visible = true; if (santa.root.parent !== scene) scene.attach(santa.root); santa.placeAt(0, -3.2, 0); santa.mode = 'idle'; santa.seat = null;
  elves.forEach(e => { e.root.visible = false; });
  const P0 = poseLook(0.6, 0.6, -0.7, -2.0);
  travel('house', P0.x, P0.z, P0.yaw, () => {
    runSeq([...SCRIPT.intro.map(l => l[0] === 'enter' ? { fn: () => { magicDoor.target = 1; synth.play('magic', 0.7, 1, magicDoor.group.position); [[0, -1.4, -1.2], [7, -0.9, -1.25], [8, -1.9, -1.6]].forEach(([k, x, z], j) => { placeElf(k, new V3(-3.6, 0, -1.9), Math.PI / 2); elves[k].walkTo(x, z, 1.1, () => { elves[k].root.rotation.y = Math.atan2(0.6 - x, 0.6 - z); elves[k].setMode('wave', 1.5); }); }); synth.play('jingle', 0.5); }, wait: 2.2 } : l),
      { fn: () => { magicDoor.target = 2; synth.play('magic', 0.8, 0.8, magicDoor.group.position); }, wait: 1.2 }], () => goStation(0));
  });
}
function goStation(i) {
  const st = stations[i]; game.phase = 'travel'; game.stIdx = i; hideAllBubbles();
  const P = st.pose('wide'); travel('factory', P.x, P.z, P.yaw, () => {
    game.phase = 'brief'; placeStationCast(st); board.place(st); board.update(st, game, true); music.play(i % 2 ? 'deck' : 'jingle', 0.2);
    elves[i].mode = 'idle'; st.cKey = undefined;
    // dopo la spiegazione ci si avvicina ai comandi con una breve dissolvenza
    runSeq(SCRIPT.stations[i].intro, () => { const W = st.pose('work'); travel('factory', W.x, W.z, W.yaw, () => { game.phase = 'play'; }); });
  });
}
function stationSolved(st) {
  st.solved = true; game.phase = 'win'; st.msg = ['✓ FUNZIONA!', CSS_TRUE]; synth.play('success', 0.8); synth.play('cheer', 0.6, 1, st.L(0, 1.2, -1)); synth.play('confetti', 0.7, 1, st.L(0, 1.5, -1.2)); for (let k = 0; k < 40; k++) bursts.spawn(st.L(rnd(-0.6, 0.6), 1.6, -1.2), new V3(rnd(-1.4, 1.4), rnd(1.5, 3.2), rnd(-1.4, 1.4)), [0xff4d5a, 0xffd34d, 0x2ecc71, 0x3a8aff, 0xffffff][k % 5], 2.2, 0.07, 2.2);
  if (st.onSolve) st.onSolve(); sparkBurst(st.L(0, 1.6, -1.6), 26);
  const dancers = [st.idx, 7, 8]; dancers.forEach((k, j) => setTimeout(() => elves[k].setMode('dance', 7), j * 250));
  const items = SCRIPT.stations[st.idx].win.slice();
  if (st.idx === 6) { items.splice(1, 0, { fn: () => { santa.root.visible = true; if (santa.root.parent !== scene) scene.attach(santa.root); const p = st.L(-1.7, 0, -1.25), w = st.L(0, 0, 1.0); santa.placeAt(p.x, p.z, Math.atan2(w.x - p.x, w.z - p.z)); santa.setMode('wave', 2); sparkBurst(p.clone().setY(1.2), 30); synth.play('magic', 0.8, 1, p); }, wait: 0.6 }); }
  const Wd = st.pose('wide');
  runSeq([{ wait: 1.0 }, { fn: () => travel('factory', Wd.x, Wd.z, Wd.yaw), wait: 0.8 }, ...items, { wait: 0.5 }], () => { if (st.idx < 6) goStation(st.idx + 1); else goLiving(); });
}
function goLiving() {
  game.phase = 'living'; hideAllBubbles(); setProgress(7);
  const P = poseLook(1.0, 1.3, 0.9, 2.6), face = (x, z) => Math.atan2(P.x - x, P.z - z);
  travel('house', P.x, P.z, P.yaw, () => {
    music.play('silent', 0.24); santa.root.visible = true; if (santa.root.parent !== scene) scene.attach(santa.root); santa.placeAt(2.05, 3.0, face(2.05, 3.0)); santa.mode = 'idle'; santa.seat = null;
    elves.forEach(e => e.root.visible = false); placeElf(7, new V3(0.45, 0, 2.85), face(0.45, 2.85)); placeElf(8, new V3(0.0, 0, 2.5), face(0, 2.5)); placeElf(0, new V3(1.5, 0, 3.15), face(1.5, 3.15));
    game.ate = false; eaters.length || [santa, elves[7], elves[8], elves[0]].forEach(c => giveCookie(c)); eaters.forEach(e => { e.ch.mode = 'eat'; e.on = true; });
    runSeq([...SCRIPT.living, { until: () => game.ate, max: 35, skippable: true }, { wait: 1.2 }, ...SCRIPT.livingAte], () => goYard());
  });
}
function goYard() {
  eaters.forEach(e => { e.m.visible = false; });
  game.phase = 'yard'; hideAllBubbles(); team.reset();
  // inquadratura: Babbo Natale a due passi davanti a te, dietro di lui la slitta e la fila di renne, gli elfi intorno
  const P = poseLook(-6.3, 6.4, -3.9, 11.0), face = (x, z) => Math.atan2(P.x - x, P.z - z);
  travel('yard', P.x, P.z, P.yaw, () => {
    music.play('finale', 0.3); santa.root.visible = true; if (santa.root.parent !== scene) scene.attach(santa.root); santa.placeAt(-5.15, 8.35, face(-5.15, 8.35)); santa.mode = 'idle'; santa.seat = null;
    const spots = [[-6.55, 9.15], [-6.0, 9.75], [-5.45, 10.35], [-6.5, 10.6], [-5.9, 11.2], [-5.3, 11.8], [-4.35, 9.6], [-4.55, 10.75], [-3.95, 11.7]];
    elves.forEach((e, k) => { const [x, z] = spots[k]; placeElf(k, new V3(x, 0, z), face(x, z)); });
    const items = SCRIPT.yard.map(l => {
      if (l[0] === 'board') return { fn: () => boardSleigh(), until: () => !!santa.seat, max: 12 };
      if (l[0] === 'fly') return { fn: () => { team.takeoff(); elves.forEach((e, k) => setTimeout(() => e.setMode('cheer', 12), k * 120)); }, wait: 3.0 };
      if (l[0] === 'end') return { fn: () => showEnd(), wait: 0.5 };
      return l;
    });
    runSeq([{ wait: 0.6 }, ...items], null);
  });
}
function boardSleigh() {
  santa.walkTo(-3.6, 9.7, 1.0, () => {
    const seat = team.sleigh.userData.seat, start = santa.root.position.clone();
    tween(0.8, u => { seat.getWorldPosition(_v4); santa.root.position.lerpVectors(start, _v4, u); santa.root.position.y += Math.sin(u * Math.PI) * 0.5; }, () => { seat.attach(santa.root); santa.root.position.set(0, 0, 0); santa.root.rotation.set(0, 0, 0); santa.seat = seat; santa.setMode('sit', 0); santa.mode = 'sit'; santa.root.rotation.y = 0; synth.play('jingle', 0.6); });
    synth.play('boing', 0.5, 0.8, santa.root.position);
  });
}
function showEnd() { synth.play('fireworks', 0.8); setTimeout(() => synth.play('applause', 0.6), 600); game.phase = 'end'; game.endShown = true; endPanel.visible = true; endPanel.material.opacity = 0; endPanel.position.set(0, 20, 40); synth.play('fanfare', 0.7); for (let k = 0; k < 10; k++) setTimeout(() => sparkBurst(new V3(rnd(-6, 6), rnd(10, 18), rnd(25, 40)), 30, [0xffe08a, 0xff6a5a, 0x8ad0ff, 0xb8ff9a][k % 4]), k * 400); }
function hideAllBubbles() { [santa, ...elves].forEach(c => c && c.hush()); if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) { /* niente */ } }
function teacherGo(key) {
  synth.init(); music.ensure();
  if (key === 'intro') return startIntro();
  if (key === 'lab') return goLab();
  if (key === 'living') { setProgress(7); return goLiving(); }
  if (key === 'yard') { setProgress(7); return goYard(); }
  const i = +key.slice(1); setProgress(i); goStation(i);
}
let endPanel = null;
function coachText(st) {
  const v = n => st.inputs[n].value, b = n => v(n) ? 1 : 0, y = st.output.value;
  switch (st.cfg.key) {
    case 'oven': return v('A') ? 'Sportello aperto: A = 1. La NOT lo rovescia e dà Y = 0, quindi il forno resta freddo. Chiudilo!' : 'Sportello chiuso: A = 0. La NOT rovescia lo 0 in 1: Y = 1, si scalda!';
    case 'teddy': return v('A') && v('B') ? 'A = 1 e B = 1: l\'AND è contenta, Y = 1!' : `A = ${b('A')}, B = ${b('B')}. L'AND vuole TUTTI gli ingressi a 1: ${v('A') ? 'manca la ruota verde (B).' : v('B') ? 'manca la ruota rossa (A).' : 'gira tutte e due le ruote fino in fondo.'}`;
    case 'train': return v('A') || v('B') ? `A = ${b('A')}, B = ${b('B')}: basta un 1 e la OR dà Y = 1!` : 'A = 0 e B = 0: con tutti zeri la OR dà 0. Premi un tasto verde!';
    case 'wrap': return v('A') !== v('B') ? 'Chiavi diverse: la XOR dà 1 e il nastro parte!' : `Chiavi uguali, tutte e due a ${b('A')}: la XOR dà 0. Ne serve UNA sola girata.`;
    case 'snow': return !v('A') && !v('B') ? 'Tutte e due le leve a 0: la NOR dà 1, nevica!' : `C'è ancora un 1 (${[v('A') && 'leva sinistra', v('B') && 'leva destra'].filter(Boolean).join(' e ')}). Alla NOR basta un solo 1 per dare 0: spingila via!`;
    case 'gate': { const r1 = v('A') !== v('B'), r2 = v('C') || v('D'), r3 = !(v('A') && v('D')); if (y) return 'Tutte e tre le regole sono vere: Y = 1! Adesso aspetta 2 secondi senza toccare.'; const miss = [!r1 && (v('A') ? 'A e B sono tutti e due a 1, ne serve uno solo' : 'A e B sono tutti e due a 0, abbassane uno'), !r2 && 'serve almeno un tasto tra C e D', !r3 && 'A e D insieme non vanno bene'].filter(Boolean); return 'Quasi! ' + miss.join('; ') + '.'; }
  }
  return '';
}
function coach(st, dt) {
  const e = elves[st.idx]; if (!e || !e.root.visible) return;
  const key = st.names.map(n => st.inputs[n].value ? 1 : 0).join('');
  if (st.cKey === undefined) { st.cKey = key; st.cIdle = 0; st.cWait = -1; st.cLast = 3; }
  st.cLast += dt; st.cIdle += dt;
  if (!st.cfg.auto && key !== st.cKey) { st.cKey = key; st.cWait = 0.8; st.cIdle = 0; }
  if (st.cWait >= 0) { st.cWait -= dt; if (st.cWait < 0 && st.cLast > 2.5) { const t = coachText(st); if (t) { e.say(t + (Math.random() < 0.4 ? ' Guarda la riga ORA sulla lavagna.' : ''), clamp(2 + t.length * 0.06, 5, 10)); st.cLast = 0; } } }
  if (st.cIdle > 24) { st.cIdle = 0; const steps = st.cfg.steps || []; const tip = steps[Math.min(1, steps.length - 1)]; if (tip) { e.say('Ricorda: ' + tip.charAt(0).toLowerCase() + tip.slice(1) + '!', 6); e.setMode('wave', 1.5); st.cLast = 0; } }
}
// piccole animazioni a tempo, aggiornate dal ciclo principale (funzionano anche dentro il visore)
const tweens = [];
function tween(dur, fn, done) { tweens.push({ t: 0, dur, fn, done }); }
function updateTweens(dt) { for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; w.t += dt; const u = Math.min(1, w.t / w.dur); w.fn(u); if (u >= 1) { tweens.splice(i, 1); if (w.done) w.done(); } } }
// sottotitoli davanti agli occhi: niente torcicollo per leggere chi parla
const hud = { b: null, owner: null, dir: new V3(), shown: false };
function initHud() { hud.b = new Bubble(); const m = hud.b.sprite.material; m.depthTest = false; m.fog = false; hud.b.sprite.renderOrder = 1700; hud.b.sprite.scale.set(0.78, 0.32, 1); }
function hudShow(ch, text) {
  camera.getWorldDirection(_v1); headPos(_v2); const tw = ch.headWorld(_v3).sub(_v2); tw.y = 0; _v1.y = 0;
  const side = _v1.lengthSq() > 1e-6 && tw.lengthSq() > 1e-6 ? Math.atan2(_v1.x * tw.z - _v1.z * tw.x, _v1.dot(tw)) : 0;
  const name = Math.abs(side) < 0.6 ? ch.name : side > 0 ? ch.name + '  ▶' : '◀  ' + ch.name;
  hud.b.set(name, text, ch.color); hud.owner = ch; hud.b.sprite.visible = true; if (!hud.shown) hud.snap = true; hud.shown = true;
}
function hudHide(ch) { if (!ch || hud.owner === ch) { hud.owner = null; hud.b.sprite.visible = false; hud.shown = false; } }
function updateHud(dt, head) {
  if (!hud.owner) return; if (!(hud.owner.talking > 0)) return hudHide();
  camera.getWorldDirection(_v1); if (_v1.y > 0.35) _v1.y = 0.35; _v1.normalize();
  if (hud.snap) { hud.dir.copy(_v1); hud.snap = false; hud.moving = false; }
  const ang = hud.dir.angleTo(_v1); if (ang > 0.26) hud.moving = true; if (hud.moving) { hud.dir.lerp(_v1, Math.min(1, dt * 4)).normalize(); if (ang < 0.04) hud.moving = false; }
  hud.b.sprite.position.copy(head).addScaledVector(hud.dir, 1.25); hud.b.sprite.position.y -= 0.1;
}
// fumetto piccolo sopra la testa (solo per capire chi parla)
function talkIcon(color) { return canvasTex(160, 120, (g, w, h) => { g.fillStyle = '#fffaf0'; g.strokeStyle = color; g.lineWidth = 8; roundRect(g, 8, 8, w - 16, h - 40, 30); g.fill(); g.stroke(); g.beginPath(); g.moveTo(w / 2 - 14, h - 34); g.lineTo(w / 2, h - 8); g.lineTo(w / 2 + 14, h - 34); g.fill(); g.fillStyle = color; for (let k = -1; k <= 1; k++) { g.beginPath(); g.arc(w / 2 + k * 32, (h - 32) / 2 + 4, 9, 0, TAU); g.fill(); } }); }
// voce "borbottata": sillabe con formanti delle vocali, voce grave per Babbo Natale e acuta per gli elfi
voice.blipOld = function (ch) {
  if (!synth.ctx || !synth.enabled) return; const ctx = synth.ctx, t = ctx.currentTime, big = ch.kind === 'santa';
  const f0 = (big ? 105 : 250 * (ch.pitch || 1)) * rnd(0.86, 1.2), V = [[730, 1090], [530, 1840], [300, 2250], [570, 840], [320, 900]][(Math.random() * 5) | 0], dur = big ? rnd(0.1, 0.16) : rnd(0.06, 0.1);
  const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * rnd(0.88, 1.12), t + dur);
  const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(big ? 0.55 : 0.45, t + 0.014); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  V.forEach((f, k) => { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * (big ? 0.82 : 1.18); bp.Q.value = k ? 8 : 5; const gk = ctx.createGain(); gk.gain.value = k ? 1.6 : 2.6; o.connect(bp); bp.connect(gk); gk.connect(g); });
  ch.headWorld(_v1); const p = synth.panner(_v1, 1.8); g.connect(p); p.connect(synth.master); o.start(t); o.stop(t + dur + 0.03);
};
const PENTA = [0, 2, 4, 7, 9, 12, 14];
voice.blip = function (ch) {
  if (!synth.ctx || !synth.enabled) return; const ctx = synth.ctx, t = ctx.currentTime, big = ch.kind === 'santa';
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
// biscotti sgranocchiati da Babbo Natale e dagli elfi
const eaters = [];
function giveCookie(ch) { const m = new THREE.Group(); const disc = addMesh(m, new THREE.CylinderGeometry(0.045, 0.045, 0.014, 24), MAT.cookie, 0, 0, 0, Math.PI / 2); for (let k = 0; k < 5; k++) addMesh(m, new THREE.SphereGeometry(0.007, 6, 5), std(0x3a2214, 0.6), Math.cos(k * 1.3) * 0.025, Math.sin(k * 1.3) * 0.025, 0.008); m.visible = false; scene.add(m); eaters.push({ ch, m, disc, t: rnd(0, 2.5), bites: 0, bit: false, on: false }); }
function updateEaters(dt, t) {
  for (const e of eaters) {
    const c = e.ch; if (!e.on || game.phase !== 'living' || !c.root.visible) { e.m.visible = false; c.eatK = 0; continue; }
    if (c.mode === 'idle') c.mode = 'eat'; e.m.visible = true;
    let k = 0; if (!(c.talking > 0)) { e.t += dt; const u = e.t % 3.4; k = u < 0.6 ? smooth(u / 0.6) : u < 1.3 ? 1 : u < 1.9 ? 1 - smooth((u - 1.3) / 0.6) : 0; if (u > 0.62 && u < 1.3 && !e.bit) { e.bit = true; e.bites++; c.head.localToWorld(_v4.set(0, 0.09, 0.2)); synth.play('crunch', 0.7, rnd(0.95, 1.25) * (c.kind === 'santa' ? 0.8 : 1.15), _v4); for (let j = 0; j < 7; j++) bursts.spawn(_v4, new V3(rnd(-0.3, 0.3), rnd(-0.1, 0.4), rnd(-0.1, 0.4)), 0xc8904a); e.m.scale.setScalar(Math.max(0.35, 1 - e.bites * 0.22)); } if (u > 1.9) { e.bit = false; if (e.bites >= 3) { e.bites = 0; e.m.scale.setScalar(1); } } }
    c.eatK = (c.eatK || 0) + (k - (c.eatK || 0)) * Math.min(1, dt * 10);
    const hand = c.elR.localToWorld(_v4.set(0, c.kind === 'santa' ? -0.34 : -0.15, 0.05)), mouth = c.head.localToWorld(_v5.set(0, c.kind === 'santa' ? 0.09 : 0.085, c.kind === 'santa' ? 0.25 : 0.2));
    e.m.position.lerpVectors(hand, mouth, c.eatK * 0.9); c.head.getWorldQuaternion(e.m.quaternion);
    if (c.eatK > 0.5 && !(c.talking > 0) && c.mouth) c.mouth.scale.y = c.mouthBase * (0.4 + 1.3 * Math.abs(Math.sin(t * 13)));
  }
}
function helpStation() {
  const st = game.stIdx >= 0 ? stations[game.stIdx] : null; if (!st || st.solved || game.phase !== 'play') return;
  game.playT = 0; const e = elves[st.idx]; if (e) { e.say('Ti do una mano: guarda la tabella di verità, la riga con Y = 1!', 5); e.setMode('wave', 2); }
  if (st.cfg.plug) { const P = st.panel; if (P.plugged && !P.locked) P.detach(P.plug); const ok = P.sockets.find(q => { st.root.chipType = q.type; const r = st.checkTarget(); st.root.chipType = null; return r; }); if (ok && !P.locked) P.insert(P.plug, ok); return; }
  const row = st.truthRows().find(r => r.y); if (!row) return;
  st.names.forEach((n, j) => { st.inputs[n].value = !!row.bits[j]; }); st.devs.forEach(d => d.sync && d.sync());
  if (st.door) { st.door.animateTo(st.inputs.A.value ? st.door.maxA : 0); }
  sparkBurst(st.L(0, 1.1, -0.6), 14);
}
