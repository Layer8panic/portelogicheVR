'use strict';
/* =========================================================
   AVVIO
   ========================================================= */
let board = null;
function init() {
  buildOutdoor(); buildHouseExterior(); buildYard(); buildHouseInterior(); buildFactory();
  for (let i = 0; i < 7; i++) new Station(i);
  sparks.build(factoryGroup); buildLab(); mis.build();
  board = new Board(); buildTeam(); buildCharacters(); buildProps(); consegna.build(); palm.build(); lanterna.build();
  { const c = mkCanvas(1536, 640), tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; endPanel = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false, toneMapped: false })); endPanel.userData.c = c; endPanel.scale.set(15, 6.25, 1); endPanel.visible = false; endPanel.renderOrder = 9; scene.add(endPanel); }
  restartBtn = new FloatButton('RICOMINCIA', 0xff6a5a, () => startIntro()); labBtn = new FloatButton('LABORATORIO', 0x3a8aff, () => goLab()); labBtn.side = 0.17; restartBtn.side = -0.17;
  quizL = new FloatButton('0', 0xff4030, () => quizL.onPick()); quizR = new FloatButton('1', 0x28d060, () => quizR.onPick()); [restartBtn, labBtn, quizL, quizR].forEach(b => b.hide());
  stations.forEach(s => s.reset()); tree.set(0, true); tree.star(0); progress(0.82);
  // luce precalcolata: prima la casa con il cortile, poi la fabbrica
  const recvHome = [...bakeStatic(houseGroup), ...bakeStatic(houseExt, null, 1.05, 26), ...bakeStatic(yardGroup, null, 1.05, 26), outdoor.userData.far]; lmApply('home', recvHome);
  const sector = [...LINE.B, Math.atan2(LAB_POS[0], LAB_POS[1] + 40)], spicchio = (x, z) => { if (Math.hypot(x, z + 40) < 3.4) return 'c'; const a = Math.atan2(x, z + 40); let k = 0, d = 9; sector.forEach((q, i) => { const e = Math.abs(Math.atan2(Math.sin(a - q), Math.cos(a - q))); if (e < d) { d = e; k = i; } }); return k; }, recvF = bakeStatic(factoryGroup, spicchio); fondiIstanze(factoryGroup, spicchio, LITE ? () => 0 : spicchio, LITE ? 700 : 460); fondiIstanze(houseGroup, () => 0); fondiIstanze(yardGroup, (x, z) => Math.round(x / 14) + ',' + Math.round(z / 14)); fondiIstanze(houseExt, () => 0); stations.forEach(s => s.split()); lab.split(); if (LITE) lodFuse(team.group); lmApply('factory', recvF);
  // la zoccolatura non deve sbarrare il portone del magazzino: si tolgono i triangoli davanti al vano
  for (const m of recvF) { const p = m.geometry.attributes.position, ix = m.geometry.index; if (m.userData.plane || !ix) continue; const keep = [], out = i => p.getZ(i) < -49.85 && p.getZ(i) > -50.05 && p.getY(i) < 1.2 && Math.abs(p.getX(i)) < 1.62; let cut = 0; for (let i = 0; i < ix.count; i += 3) { const t = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if ((m.material.userData.fx || m.material.metalness > 0.9) && t.every(out)) cut++; else keep.push(...t); } if (cut) m.geometry.setIndex(keep); }
  unisciFermi(factoryGroup, spicchio);
  // solo le cose che si muovono proiettano ombre in tempo reale
  const big = o => { if (!LITE) return true; o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius * o.scale.x > 0.1; }; // nel visore i pezzetti non fanno ombra
  const cast = r => r.traverse(o => { if (o.isMesh && big(o) && !(o.material && (o.material.transparent || o.material.userData && o.material.userData.isFur))) { o.castShadow = true; o.receiveShadow = true; } });
  [santa.root, ...elves.map(e => e.root), ...(LITE ? [] : [team.group]), ...props.map(p => p.mesh), ...stations.map(s => s.dyn), dono.g].forEach(cast);
  snellisci(); [santa, ...elves].forEach(unisciCorpo); progress(0.9); const vis = [santa.root, ...elves.map(e => e.root), team.group, ...props.map(p => p.mesh), snowfall.points], was = vis.map(o => o.visible); vis.forEach(o => { o.visible = false; });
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
// nessuno sta mai dentro qualcun altro: chi è troppo vicino si scosta piano, anche dal giocatore
function keepApart(dt) {
  const L = [santa, ...elves].filter(c => c.root.visible && !c.seat), r = c => c.kind === 'santa' ? 0.46 : 0.31;
  for (let i = 0; i < L.length; i++) { const a = L[i].root.position; for (let j = i + 1; j < L.length; j++) { const b = L[j].root.position, dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 0.01, o = r(L[i]) + r(L[j]) - d; if (o <= 0) continue; const k = Math.min(o, dt * 1.2) / d * 0.5, wa = L[i].walk ? 1.6 : 1, wb = L[j].walk ? 1.6 : 1; a.x -= dx * k * wa; a.z -= dz * k * wa; b.x += dx * k * wb; b.z += dz * k * wb; }
    if (game.phase === 'travel') continue; const dx = a.x - headPosV.x, dz = a.z - headPosV.z, d = Math.hypot(dx, dz) || 0.01, o = r(L[i]) + 0.36 - d; if (o > 0) { const k = Math.min(o, dt * 1.4) / d; a.x += dx * k; a.z += dz * k; } }
}
// un fotogramma del gioco (separato per poter registrare il video di presentazione a passo fisso)
function mainFrame() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  headPos(headPosV); headPos.cur = headPosV; synth.updateListener(camera);
  const touches = [];
  safe('input', () => {
  updateLocomotion(dt);
  inters.forEach(I => I.update(dt)); inters.forEach(I => handleInteractor(I, dt));
  if (mouseI.held) { mouseI.vel.subVectors(mouseI.pos, mouseI.last).divideScalar(Math.max(dt, 1e-3)); mouseI.last.copy(mouseI.pos); mouseI.held.onHold(mouseI, dt); }
  for (const I of inters) if (I.active && !I.held) for (const tt of I.touch) if (tt.on) touches.push(tt);
  palm.update(dt); processTouch(touches); updateRays();
  });
  // storia e stazioni
  safe('story', () => { updateTweens(dt); updateSeq(dt); });
  safe('stations', () => {
  const cur = game.stIdx >= 0 ? stations[game.stIdx] : null, F = game.area === 'factory';
  for (const s of stations) s.update(dt, t, F);
  updateLOD(dt, headPosV); devices.forEach(d => d.update(dt)); updateLab(dt, t); if (F) { tree.update(dt, t); starBtn.update(dt, t); }
  if (cur && F) { if (game.phase === 'play') playStation(cur, dt); board.update(cur, dt); }
  });
  safe('physics', () => {
  for (const p of props) if (p.state === 'held' && p.holder) p.drive(dt);
  inters.forEach(I => I.syncColliders(dt)); if (dt > 1e-4) { world.step(dt / 2); world.step(dt / 2); } physicsGuard();
  for (const p of props) p.update(dt);
  });
  safe('chars', () => {
  keepApart(dt); if (santa.root.visible) santa.update(dt, t, headPosV); for (const e of elves) if (e.root.visible) e.update(dt, t, headPosV);
  merenda.update(dt, t);
  });
  safe('buttons', () => {
  const end = game.phase === 'end'; for (const b of [restartBtn, labBtn]) { if (end) { b.group.visible = true; b.follow(dt, headPosV); } else if (b.group.visible || b.wasVisible) b.hide(); }
  for (const b of [quizL, quizR, lab.again]) if (b && b.group.visible) b.still(dt);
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
    team.update(dt, t); if (game.area === 'yard') consegna.update(dt, t); if (game.area === 'house') lanterna.update(dt, t);
  } else {
    updateFolla(dt, t); updateBelt(dt, t); updateFesta(dt, t); const C = factoryFx.conveyor; C.t += dt * 0.08; const m4 = _m4c, eu = _euc;
    for (let k = 0; k < C.n; k++) { const a = C.t + k / C.n * TAU; m4.compose(_v1.set(Math.cos(a) * 9.3, 5.95 + Math.sin(a * 3 + k) * 0.03, -40 + Math.sin(a) * 9.3), _q1.setFromEuler(eu.set(0, -a, 0)), _v2.set(1, 1, 1)); C.gb.setMatrixAt(k, m4); _v1.y += 0.17; m4.compose(_v1, _q1, _v2); C.rb.setMatrixAt(k, m4); }
    C.gb.instanceMatrix.needsUpdate = true; C.rb.instanceMatrix.needsUpdate = true;
    factoryFx.stars.forEach((s, k) => { s.rotation.y += dt * 0.4; s.position.y = 6.9 + Math.sin(t * 1.2 + k) * 0.08; });
    factoryFx.tree.userData.star.rotation.y = Math.atan2(headPosV.x, headPosV.z + 40) + 0.45 * Math.sin(t * 0.6);
  }
  if (game.endShown) { endPanel.material.opacity = Math.min(1, (endPanel.material.opacity || 0) + dt * 0.5); }
  bursts.update(dt); snowfall.update(dt, t, headPosV); skyGroup.position.copy(headPosV); updateKeyLight(headPosV); buio.k += ((game.area === 'factory' ? buio.want : 0) - buio.k) * (1 - Math.exp(-dt * (buio.b ? 14 : 2.6))); G.uLmGain.value = game.area === 'house' ? 1 + 0.035 * Math.sin(t * 11) * Math.sin(t * 4.3) : 1 - buio.k; if (game.area === 'factory') { keyLight.intensity = AREA_LOOK.factory.ki * (1 - buio.k); scene.environmentIntensity = 1 - 0.7 * buio.k; } else scene.environmentIntensity = 1; if (game.stIdx < 0) buio.a = 0; governor(dt);
  });
  safe('audio', () => { const talk = speaking(); music.update(talk, updateAmbience(talk, dt)); syncLights(); });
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
