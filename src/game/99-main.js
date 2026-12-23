'use strict';
/* =========================================================
   AVVIO
   ========================================================= */
let board = null;
function init() {
  buildOutdoor(); buildHouseExterior(); buildYard(); buildHouseInterior(); buildFactory();
  for (let i = 0; i < 7; i++) new Station(i);
  buildLab();
  stations.forEach(s => { if (s.panel) s.panel.init(); });
  board = new Board(); buildTeam(); buildCharacters(); buildProps();
  endPanel = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(1024, 512, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.shadowColor = '#ffb030'; g.shadowBlur = 30; g.fillStyle = '#ffe08a'; g.font = `900 150px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BUON NATALE!', w / 2, h * 0.4); g.font = `700 60px ${ROUNDF}`; g.fillStyle = '#fff'; g.fillText('Hai salvato il Natale con la logica', w / 2, h * 0.72); }), transparent: true, depthWrite: false, fog: false, toneMapped: false }));
  endPanel.scale.set(24, 12, 1); endPanel.visible = false; scene.add(endPanel);
  nextBtn3D = new FloatButton('AVANTI ▶', 0x1fbf5a, () => skipLine());
  restartBtn = new FloatButton('RICOMINCIA ↺', 0xff6a5a, () => startIntro()); restartBtn.hide();
  helpBtn = new FloatButton('AIUTO 💡', 0xffb020, () => helpStation()); helpBtn.hide(); nextBtn3D.hide();
  labBtn = new FloatButton('LABORATORIO 🧪', 0x3a8aff, () => goLab()); labBtn.hide(); labBtn.side = 0.15; restartBtn.side = -0.15;
  contBtn = new FloatButton('CONTINUA ▶', 0x1fbf5a, () => leaveLab()); contBtn.hide();
  stations.forEach(s => s.reset()); progress(0.82);
  // luce precalcolata: prima la casa con il cortile, poi la fabbrica
  const recvHome = [...bakeStatic(houseGroup), ...bakeStatic(houseExt), ...bakeStatic(yardGroup), outdoor.userData.far]; lmApply('home', recvHome);
  const recvF = bakeStatic(factoryGroup); lmApply('factory', recvF);
  // la zoccolatura non deve sbarrare il portone del magazzino: si tolgono i triangoli davanti al vano
  for (const m of recvF) { const p = m.geometry.attributes.position, ix = m.geometry.index; if (m.userData.plane || !ix) continue; const keep = [], out = i => p.getZ(i) < -49.85 && p.getZ(i) > -50.05 && p.getY(i) < 1.2 && Math.abs(p.getX(i)) < 1.62; let cut = 0; for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if ((m.material.userData.fx || m.material.metalness > 0.9) && t.every(out)) cut++; else keep.push(...t); } if (cut) m.geometry.setIndex(keep); }
  // solo le cose che si muovono proiettano ombre in tempo reale
  const cast = r => r.traverse(o => { if (o.isMesh && !(o.material && (o.material.transparent || o.material.userData && o.material.userData.isFur))) { o.castShadow = true; o.receiveShadow = true; } });
  [santa.root, ...elves.map(e => e.root), team.group, ...props.map(p => p.mesh), ...stations.map(s => s.dyn), ...hinges.map(h => h.group)].forEach(cast);
  progress(0.9); const vis = [santa.root, ...elves.map(e => e.root), team.group, ...props.map(p => p.mesh), snowfall.points], was = vis.map(o => o.visible); vis.forEach(o => { o.visible = false; });
  for (const a of ['house', 'yard', 'factory']) { setArea(a); captureEnv(a); captureEnv(a); }
  vis.forEach((o, i) => { o.visible = was[i]; });
  setQuality(quality.name, quality.auto); [houseGroup, houseExt, yardGroup, factoryGroup].forEach(g => g.visible = true); try { renderer.compile(scene, camera); } catch (e) { /* opzionale */ }
  setArea('house'); progress(1);
  document.getElementById('loading').style.display = 'none'; const pw = document.getElementById('progressWrap'); if (pw) pw.style.display = 'none';
}
voice.index(); init(); setupXR(); startIntro();

const clock = new THREE.Clock(); const _m4c = new THREE.Matrix4(), _euc = new THREE.Euler();
const errSeen = new Set();
function safe(tag, fn) { try { fn(); } catch (e) { if (!errSeen.has(tag + e.message)) { errSeen.add(tag + e.message); console.error(tag, e); const el = document.getElementById('err'); if (el && errSeen.size < 6) el.textContent += '⚠ ' + tag + ': ' + e.message + '\n'; } } }
// un fotogramma del gioco (separato per poter registrare il video di presentazione a passo fisso)
function mainFrame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  headPos(headPosV); headPos.cur = headPosV; synth.updateListener(camera);
  const touches = [];
  safe('input', () => {
  updateLocomotion(dt);
  inters.forEach(I => I.update(dt)); inters.forEach(I => handleInteractor(I, dt));
  if (mouseI.held) { mouseI.vel.subVectors(mouseI.pos, mouseI.last).divideScalar(Math.max(dt, 1e-3)); mouseI.last.copy(mouseI.pos); mouseI.held.onHold(mouseI, dt); }
  for (const I of inters) if (I.active) for (const tt of I.touch) if (tt.on) touches.push(tt);
  processTouch(touches); updateRays();
  });
  // storia e stazioni
  safe('story', () => { updateTweens(dt); updateSeq(dt); });
  safe('stations', () => {
  const cur = game.stIdx >= 0 ? stations[game.stIdx] : null;
  for (const s of stations) s.update(dt, t, game.area === 'factory', s === cur);
  updateLab(dt, t);
  devices.forEach(d => d.update(dt)); hinges.forEach(h => h.update(dt));
  if (cur && game.area === 'factory') {
    if (game.phase === 'play' && !cur.solved) {
      const C = cur.cfg;
      if (C.hold) { if (cur.output.value) { cur.holdT += dt; cur.msg = ['Tieni il segnale…', CSS_WAIT]; if (cur.holdT >= C.hold) { cur.holdT = C.hold; stationSolved(cur); } } else { if (cur.holdT > 0.3) { synth.play('error', 0.5); cur.msg = ['✗ Segnale interrotto! Riprova', CSS_FALSE]; } cur.holdT = 0; } }
      else if (C.plug) { if (cur.panel.locked) { cur.quickT += dt; if (cur.quickT > 0.8) stationSolved(cur); } else cur.quickT = 0; }
      else { if (cur.output.value) { cur.quickT += dt; if (cur.quickT > 0.35) stationSolved(cur); } else cur.quickT = 0; }
    }
    if (game.phase === 'play' && !cur.solved) coach(cur, dt);
    board.update(cur, game);
  }
  });
  safe('physics', () => {
  for (const p of props) if (p.state === 'held' && p.holder) p.drive(dt);
  inters.forEach(I => I.syncColliders(dt)); if (dt > 1e-4) { world.step(dt / 2); world.step(dt / 2); } physicsGuard();
  for (const p of props) p.update(dt);
  });
  safe('chars', () => {
  if (santa.root.visible) santa.update(dt, t, headPosV); for (const e of elves) if (e.root.visible) e.update(dt, t, headPosV);
  updateEaters(dt, t);
  });
  safe('buttons', () => {
  const talking = !!game.cur && (Array.isArray(game.cur) || game.cur.skippable);
  const cs = game.stIdx >= 0 ? stations[game.stIdx] : null;
  if (game.phase === 'play' && cs && !cs.solved) game.playT = (game.playT || 0) + dt; else game.playT = 0;
  const showHelp = game.phase === 'play' && game.playT > 40, showEndB = game.phase === 'end';
  for (const [b, on] of [[nextBtn3D, talking && !showEndB], [helpBtn, showHelp && !talking], [restartBtn, showEndB], [labBtn, showEndB], [contBtn, game.phase === 'lab' && !talking]]) { if (on) { b.group.visible = true; b.follow(dt, headPosV); } else if (b.group.visible || b.wasVisible) b.hide(); }
  });
  safe('world', () => {
  if (game.area !== 'factory') {
    for (const s of houseFire.parts) { const u = s.userData; u.ph += dt * u.sp * 1.3; if (u.ph > 1) { u.ph -= 1; u.x = rnd(-0.06, 0.06); u.z = rnd(-0.3, 0.3); } s.position.set(houseFire.pos.x + u.x, houseFire.pos.y + u.ph * 0.5, houseFire.pos.z + u.z * (1 - u.ph * 0.6)); const sz = 0.26 * (1 - u.ph * 0.8); s.scale.set(sz, sz * 1.4, 1); }
    houseFire.light.intensity = 13 * (0.82 + 0.1 * Math.sin(t * 13) + 0.08 * Math.sin(t * 29) + Math.random() * 0.06);
    candleFlames.forEach((f, k) => { const s = 0.9 + 0.1 * Math.sin(t * 11 + k * 3) + Math.random() * 0.05; f.scale.set(0.035 * s, 0.06 * s, 1); });
    chimneySmoke.parts.forEach(s => { s.userData.ph = (s.userData.ph + dt * 0.12) % 1; const p = s.userData.ph; s.position.set(3.0 + Math.sin(t * 0.5 + p * 6) * 0.3 * p + p * 1.5, 6.4 + p * 5, 1.2 + p * 0.8); const sc = 0.6 + p * 2.5; s.scale.set(sc, sc, 1); s.material.opacity = 0.35 * (1 - p); });
    magicDoor.power += (magicDoor.target - magicDoor.power) * Math.min(1, dt * 2); magicDoor.glow.emissiveIntensity = 0.12 + magicDoor.power * 0.5 + 0.06 * Math.sin(t * 3);
    magicDoor.sp.forEach(s => { s.userData.ph = (s.userData.ph + dt * 0.3) % 1; const a = s.userData.ph * Math.PI; s.position.set(Math.cos(a) * (0.7 + 0.05 * Math.sin(t * 5 + a * 9)), 1.8 + Math.sin(a) * 0.7, 0.15); s.scale.setScalar(0.06 + 0.06 * magicDoor.power * Math.abs(Math.sin(t * 6 + a * 7))); });
    globeSpin.mesh.rotation.y += globeSpin.w * dt; globeSpin.w *= Math.exp(-0.6 * dt); if (Math.abs(globeSpin.w) < 0.15) globeSpin.w = 0.15 * Math.sign(globeSpin.w || 1);
    const d = new Date(), sec = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + sec / 60, h = (d.getHours() % 12) + m / 60; clockHands.s.rotation.z = -Math.floor(sec) / 60 * TAU; clockHands.m.rotation.z = -m / 60 * TAU; clockHands.h.rotation.z = -h / 12 * TAU;
    team.update(dt, t);
  } else {
    const C = factoryFx.conveyor; C.t += dt * 0.08; const m4 = _m4c, eu = _euc;
    for (let k = 0; k < C.n; k++) { const a = C.t + k / C.n * TAU; m4.compose(_v1.set(Math.cos(a) * 9.3, 5.95 + Math.sin(a * 3 + k) * 0.03, -40 + Math.sin(a) * 9.3), _q1.setFromEuler(eu.set(0, -a, 0)), _v2.set(1, 1, 1)); C.gb.setMatrixAt(k, m4); _v1.y += 0.17; m4.compose(_v1, _q1, _v2); C.rb.setMatrixAt(k, m4); }
    C.gb.instanceMatrix.needsUpdate = true; C.rb.instanceMatrix.needsUpdate = true;
    factoryFx.stars.forEach((s, k) => { s.rotation.y += dt * 0.4; s.position.y = 6.9 + Math.sin(t * 1.2 + k) * 0.08; });
    if (factoryFx.tree.userData.star) factoryFx.tree.userData.star.rotation.y += dt * 0.5;
  }
  if (game.endShown) { endPanel.material.opacity = Math.min(1, (endPanel.material.opacity || 0) + dt * 0.5); }
  bursts.update(dt); snowfall.update(dt, t, headPosV); skyDome.position.copy(headPosV); moon.position.set(headPosV.x + 150, 175, headPosV.z + 250); updateKeyLight(headPosV); G.uLmGain.value = game.area === 'house' ? 1 + 0.035 * Math.sin(t * 11) * Math.sin(t * 4.3) : 1; governor(dt);
  });
  safe('audio', () => { updateAmbience(t); music.update(); syncLights(); });
  if (window.__cine) window.__cine(dt, t); // telecamera della modalità ripresa (solo per il video)
  else if (!renderer.xr.isPresenting) { controls.update(); rig.updateMatrixWorld(); camera.lookAt(rig.localToWorld(_v7.copy(controls.target))); } // il bersaglio di OrbitControls è nelle coordinate del rig
  if (!window.__skip) renderFrame(t);
}
renderer.setAnimationLoop(mainFrame);

// sicurezza: se un corpo fisico finisce con valori non validi (NaN) lo si rimette a posto,
// così un solo urto sbagliato non "contagia" tavoli e oggetti vicini
let guardWarned = false;
function physicsGuard() {
  for (const b of world.bodies) {
    const ok = Number.isFinite(b.position.x + b.position.y + b.position.z + b.velocity.x + b.velocity.y + b.velocity.z + b.angularVelocity.x + b.angularVelocity.y + b.angularVelocity.z + b.quaternion.w);
    if (ok) continue;
    physicsGuard.n = (physicsGuard.n || 0) + 1; if (!guardWarned) { guardWarned = true; console.warn('physicsGuard: corpo non valido', b.id, b.type); }
    b.velocity.setZero(); b.angularVelocity.setZero(); b.vlambda.setZero(); b.wlambda.setZero(); b.force.setZero(); b.torque.setZero();
    const p = props.find(q => q.body === b);
    if (p) { b.quaternion.set(0, 0, 0, 1); if (p.state === 'free' || !Number.isFinite(b.position.x + b.position.y + b.position.z)) p.respawnHome(false); }
  }
}
