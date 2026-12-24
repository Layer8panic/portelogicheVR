'use strict';
/* =========================================================
   MANI, CONTROLLER, MOVIMENTO SENZA NAUSEA
   ========================================================= */
const controllers = [], grips = [], hands = [];
const XR_BASE = new URL('app/xr/', document.baseURI).href, handFactory = new XRHandModelFactory(null, () => gloveColor()).setPath(XR_BASE + 'generic-hand/'), ctrlFactory = new XRControllerModelFactory(); ctrlFactory.setPath(XR_BASE.slice(0, -1));
// mani con i guanti di lana: rossi all'inizio, poi del colore del paio cucito da Guantino
const glove = new THREE.MeshStandardMaterial({ color: 0xe9dcc4, roughness: 0.95 });
function gloveColor(c) { if (c !== undefined) glove.color.setHex(c); hands.forEach(h => h.traverse(o => { if (o.isSkinnedMesh) { o.material = glove; o.frustumCulled = false; } })); }
const raycaster = new THREE.Raycaster(); raycaster.camera = camera; const tmpMat = new THREE.Matrix4();
const haloTex = canvasTex(128, 128, g => { g.strokeStyle = 'rgba(255,224,138,0.35)'; g.lineWidth = 18; g.beginPath(); g.arc(64, 64, 50, 0, TAU); g.stroke(); g.strokeStyle = '#ffe08a'; g.lineWidth = 6; g.beginPath(); g.arc(64, 64, 50, 0, TAU); g.stroke(); });
function makeHalo() { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })); s.renderOrder = 999; s.visible = false; s.raycast = () => {}; scene.add(s); return s; }
const tipMarkMat = new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false });
const teleMarker = new THREE.Group(); { const r = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.2, 40), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85, toneMapped: false, depthWrite: false })); r.rotation.x = -Math.PI / 2; teleMarker.add(r); teleMarker.visible = false; scene.add(teleMarker); }
for (let i = 0; i < 2; i++) {
  const ctrl = renderer.xr.getController(i);
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new V3(0, 0, 0), new V3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.8 })); line.scale.z = 3; ctrl.add(line); ctrl.userData.line = line;
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a, toneMapped: false })); dot.visible = false; scene.add(dot); ctrl.userData.dot = dot;
  ctrl.addEventListener('connected', e => { ctrl.userData.inputSource = e.data; }); ctrl.addEventListener('disconnected', () => { ctrl.userData.inputSource = null; });
  rig.add(ctrl); controllers.push(ctrl);
  const grip = renderer.xr.getControllerGrip(i); grip.add(ctrlFactory.createControllerModel(grip)); rig.add(grip); grips.push(grip);
  const hand = renderer.xr.getHand(i); hand.add(handFactory.createHandModel(hand, 'mesh')); rig.add(hand); hands.push(hand);
}
const vigMat = new THREE.ShaderMaterial({ uniforms: { uS: { value: 0 }, uFade: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: 'varying vec2 vUv; uniform float uS, uFade; void main(){ float d = length(vUv-0.5)*2.0; float a = uS > 0.001 ? smoothstep(1.0-0.6*uS, 1.08-0.5*uS, d) : 0.0; a = max(a, uFade); gl_FragColor = vec4(0.03,0.02,0.05,a); }' });
const vignette = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), vigMat); vignette.position.z = -0.2; vignette.renderOrder = 2000; vignette.frustumCulled = false; camera.add(vignette);
const TIP_JOINTS = ['thumb-tip', 'index-finger-tip', 'middle-finger-tip', 'ring-finger-tip', 'pinky-finger-tip'];
const NEEDED = ['wrist', 'middle-finger-phalanx-proximal', ...TIP_JOINTS];
class Interactor {
  constructor(i) {
    this.i = i; this.pos = new V3(); this.prevPos = new V3(); this.vel = new V3(); this.quat = new Q(); this.active = false; this.isHand = false; this.grab = false; this.wasGrab = false; this.held = null; this.aim = false; this.aimPoint = new V3(); this.aimValid = false; this.aimT = 0;
    this.fist = false; this.pinch = false; this.pinchMode = false; this.trigger = false; this.wasTrigger = false; this.hadPos = false; this.pinchPos = new V3(); this.grabT = 9; this.J = {}; NEEDED.forEach(n => { this.J[n] = new V3(); });
    this.touch = TIP_JOINTS.map((_, k) => { const body = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, collisionFilterGroup: G_HAND, collisionFilterMask: G_PROP }); body.addShape(new CANNON.Sphere(0.011)); body.allowSleep = false; body.position.set(0, -10, 0); world.addBody(body); return { pos: new V3(), prev: new V3(), vel: new V3(), r: 0.01, body, index: k === 1, hand: i, on: false, had: false }; });
    this.halo = makeHalo(); this.tipMark = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), tipMarkMat); this.tipMark.visible = false; scene.add(this.tipMark);
  }
  update(dt) {
    this.wasGrab = this.grab; this.wasTrigger = this.trigger; this.active = false; this.tipMark.visible = false; this.touch.forEach(t => { t.on = false; });
    const src = renderer.xr.isPresenting ? controllers[this.i].userData.inputSource : null;
    // se le telecamere perdono la mano per un attimo (vicino alla bocca, una mano davanti all'altra) quello che teneva non cade
    const lost = () => { this.lostT = (this.lostT || 0) + dt; this.grab = !!(this.held && this.isHand && this.wasGrab && this.lostT < 0.7); this.trigger = false; this.hadPos = false; this.aim = false; };
    if (!src) return lost();
    this.isHand = !!src.hand;
    if (this.isHand) {
      const J = hands[this.i].joints, w = J && J['wrist']; if (!w || !w.visible) return lost(); if (this.lostT > 0) this.backT = 0.3; this.lostT = 0; this.backT = Math.max(0, (this.backT || 0) - dt);
      for (const n of NEEDED) if (J[n]) J[n].getWorldPosition(this.J[n]);
      const P = this.J, wp = P['wrist'], kn = P['middle-finger-phalanx-proximal'], size = Math.max(0.05, wp.distanceTo(kn));
      const curl = (P['index-finger-tip'].distanceTo(wp) + P['middle-finger-tip'].distanceTo(wp) + P['ring-finger-tip'].distanceTo(wp)) / (3 * size), pd = P['thumb-tip'].distanceTo(P['index-finger-tip']);
      this.fist = this.fist ? curl < 1.68 : curl < 1.42; this.pinch = this.pinch ? pd < 0.048 : pd < 0.026; this.grab = this.fist || this.pinch || !!(this.held && this.wasGrab && this.backT > 0); w.getWorldQuaternion(this.quat);
      if (this.grab && !this.wasGrab) this.pinchMode = this.pinch && !this.fist;
      if (this.grab && this.pinchMode) this.pos.copy(P['thumb-tip']).add(P['index-finger-tip']).multiplyScalar(0.5); else { this.pos.copy(wp).lerp(kn, 0.6); this.pos.add(_v1.set(0, -0.025, 0).applyQuaternion(this.quat)); }
      this.pinchPos.copy(P['thumb-tip']).add(P['index-finger-tip']).multiplyScalar(0.5); if (!this.grab) this.grabT = 9; else this.grabT = this.wasGrab ? this.grabT + dt : 0;
      TIP_JOINTS.forEach((n, k) => { const t = this.touch[k]; t.pos.copy(P[n]); t.on = true; t.r = k === 1 ? 0.012 : 0.01; }); this.tipMark.position.copy(P['index-finger-tip']); this.tipMark.visible = true;
    } else {
      const g = grips[this.i]; if (!g.visible) { this.grab = false; this.hadPos = false; return; }
      g.getWorldQuaternion(this.quat); g.getWorldPosition(_v2); this.pos.set(0, -0.015, -0.05).applyQuaternion(this.quat).add(_v2);
      const gp = src.gamepad; this.trigger = !!(gp && gp.buttons[0] && gp.buttons[0].pressed); const sq = !!(gp && gp.buttons[1] && gp.buttons[1].pressed); this.grab = this.trigger || sq;
      const t = this.touch[1]; t.pos.copy(this.pos); t.on = true; t.r = 0.025;
      if (gp && gp.buttons[4] && gp.buttons[4].pressed && !this.wasA) skipLine(); this.wasA = !!(gp && gp.buttons[4] && gp.buttons[4].pressed);
    }
    this.active = true; if (!this.hadPos) { this.prevPos.copy(this.pos); this.hadPos = true; }
    _v1.subVectors(this.pos, this.prevPos).divideScalar(Math.max(dt, 1e-3)); this.vel.lerp(_v1, 0.5); this.prevPos.copy(this.pos);
    for (const t of this.touch) { if (!t.on) { t.had = false; continue; } if (!t.had) { t.prev.copy(t.pos); t.had = true; } t.vel.subVectors(t.pos, t.prev).divideScalar(Math.max(dt, 1e-3)); t.prev.copy(t.pos); }
  }
  syncColliders(dt) { for (const t of this.touch) { const b = t.body; if (!t.on || !this.active) { if (b.position.y > -5) b.position.set(0, -10, 0); b.velocity.setZero(); continue; } const dx = t.pos.x - b.position.x, dy = t.pos.y - b.position.y, dz = t.pos.z - b.position.z; if (dx * dx + dy * dy + dz * dz > 0.0625) { b.position.set(t.pos.x, t.pos.y, t.pos.z); b.velocity.setZero(); } else b.velocity.set(dx / dt, dy / dt, dz / dt); } }
}
const inters = [new Interactor(0), new Interactor(1)];
const mouseI = { i: -1, isMouse: true, pos: new V3(), vel: new V3(), quat: new Q(), held: null, active: true, dist: 1, last: new V3() };
const allInteractors = () => [inters[0], inters[1], mouseI];
function hapticPulse(i, intensity = 0.6, ms = 40) { if (i === undefined || i < 0) return; const src = controllers[i] && controllers[i].userData.inputSource; const act = src && !src.hand && src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0]; if (act && act.pulse) { try { act.pulse(intensity, ms); } catch (e) { /* ignora */ } } }
function rayHit(origin, dir, far = 10) { raycaster.ray.origin.copy(origin); raycaster.ray.direction.copy(dir); raycaster.far = far; const hits = raycaster.intersectObjects(rayTargets, true); for (const h of hits) { const t = findTarget(h.object); if (t && (t === floorTarget ? isVisibleChain(h.object.parent) : isVisibleChain(h.object))) return h; } return null; }
function rayFromController(ctrl) { tmpMat.identity().extractRotation(ctrl.matrixWorld); return rayHit(_v1.setFromMatrixPosition(ctrl.matrixWorld), _v2.set(0, 0, -1).applyMatrix4(tmpMat), 10); }
function grabDistance(t, p) { return t.distTo ? t.distTo(p) : t.grabDist(p); }
function findGrabTarget(p, max = 0.06) { let best = null, bd = max; for (const t of grabbables) { if (t.grabbable && !t.grabbable()) continue; if (t.group && !isVisibleChain(t.group)) continue; const d = grabDistance(t, p); if (d < bd) { bd = d; best = t; } } return best; }
// a mani nude la presa è più larga, e vale sia il palmo sia la punta delle dita
function handTarget(I) { if (!I.isHand) return findGrabTarget(I.pos); const a = findGrabTarget(I.pos, 0.085), b = findGrabTarget(I.pinchPos, 0.05); if (!a || !b || a === b) return a || b; return grabDistance(b, I.pinchPos) < grabDistance(a, I.pos) ? b : a; }
function headPos(out) { return camera.getWorldPosition(out); }
function navLocal(a, x, z) { if (!a.obb) return [x, z, (a.x0 + a.x1) / 2, (a.z0 + a.z1) / 2, (a.x1 - a.x0) / 2, (a.z1 - a.z0) / 2]; const dx = x - a.cx, dz = z - a.cz, c = Math.cos(a.yaw), s = Math.sin(a.yaw); return [dx * c - dz * s, dx * s + dz * c, 0, 0, a.hx, a.hz]; }
function validSpot(x, z, m = 0.2) { const B = WALK[game.area]; if (x < B.x0 || x > B.x1 || z < B.z0 || z > B.z1) return false; for (const a of NAV[game.area]) { const [lx, lz, cx, cz, hx, hz] = navLocal(a, x, z); if (Math.abs(lx - cx) < hx + m && Math.abs(lz - cz) < hz + m) return false; } return true; }
function shiftHeld(fn) { for (const I of inters) { const p = I.held; if (!(p instanceof Prop)) continue; const b = p.body; _v5.set(b.position.x, b.position.y, b.position.z); fn(_v5); b.position.set(_v5.x, _v5.y, _v5.z); } }
function resolvePlayer() {
  rig.updateMatrixWorld(true); const h = headPos(_v4), B = WALK[game.area], r = 0.2; let px = 0, pz = 0;
  if (h.x < B.x0) px += B.x0 - h.x; if (h.x > B.x1) px += B.x1 - h.x; if (h.z < B.z0) pz += B.z0 - h.z; if (h.z > B.z1) pz += B.z1 - h.z;
  for (const a of NAV[game.area]) {
    const [lx, lz, cx, cz, hx, hz] = navLocal(a, h.x + px, h.z + pz), ux = lx - cx, uz = lz - cz, ex = hx + r - Math.abs(ux), ez = hz + r - Math.abs(uz);
    if (ex <= 0 || ez <= 0) continue; let qx = 0, qz = 0; if (ex < ez) qx = Math.sign(ux || 1) * ex; else qz = Math.sign(uz || 1) * ez;
    if (a.obb) { const c = Math.cos(a.yaw), s = Math.sin(a.yaw); px += qx * c + qz * s; pz += -qx * s + qz * c; } else { px += qx; pz += qz; }
  }
  if (px || pz) { rig.position.x += px; rig.position.z += pz; shiftHeld(v => { v.x += px; v.z += pz; }); }
}
const loco = { snapReady: true, vig: 0, fade: 0, pending: null };
function teleportTo(x, z) { if (!validSpot(x, z, 0.15)) return; loco.fade = 0.001; loco.pending = { area: game.area, x, z, yaw: null }; synth.play('whoosh', 0.35, 1.3); }
function updateLocomotion(dt) {
  walkKeys(dt);
  let moveMag = 0;
  if (loco.fade > 0) {
    loco.fade += dt * 5;
    if (loco.pending && loco.fade >= 1) {
      const p = loco.pending; loco.pending = null;
      if (p.yaw === null) { const h = headPos(_v4), dx = p.x - h.x, dz = p.z - h.z; rig.position.x += dx; rig.position.z += dz; shiftHeld(v => { v.x += dx; v.z += dz; }); }
      else applyTravel(p);
    }
    if (!loco.pending && loco.fade >= 2) loco.fade = 0;
  }
  if (renderer.xr.isPresenting && game.phase !== 'travel') {
    for (const ctrl of controllers) {
      const src = ctrl.userData.inputSource; if (!src || src.hand || !src.gamepad) continue;
      const ax = src.gamepad.axes, x = ax.length >= 4 ? ax[2] : (ax[0] || 0), y = ax.length >= 4 ? ax[3] : (ax[1] || 0);
      if (src.handedness === 'left' && settings.smoothMove) { const mag = Math.hypot(x, y); if (mag > 0.15) { camera.getWorldDirection(_v3); _v3.y = 0; _v3.normalize(); const rx = -_v3.z, rz = _v3.x, sp = 1.4 * Math.min(1, (mag - 0.15) / 0.75); const dx = (_v3.x * -y / mag + rx * x / mag) * sp * dt, dz = (_v3.z * -y / mag + rz * x / mag) * sp * dt; loco.step = (loco.step || 0) + sp * dt; if (loco.step > 0.72) { loco.step = 0; footstep(null, 0.16); } rig.position.x += dx; rig.position.z += dz; shiftHeld(v => { v.x += dx; v.z += dz; }); moveMag = Math.max(moveMag, sp / 1.4); resolvePlayer(); } }
      if (src.handedness === 'right' || (!settings.smoothMove && src.handedness === 'left')) {
        if (loco.snapReady && Math.abs(x) > 0.7) { loco.snapReady = false; const ang = -Math.sign(x) * Math.PI / 6, h = headPos(_v4).clone(); const rot = v => { const dx = v.x - h.x, dz = v.z - h.z, c = Math.cos(ang), s = Math.sin(ang); v.x = h.x + dx * c + dz * s; v.z = h.z - dx * s + dz * c; }; _v5.copy(rig.position); rot(_v5); rig.position.copy(_v5); rig.rotation.y += ang; shiftHeld(rot); loco.vig = 0.9; synth.play('whoosh', 0.15, 1.6); }
        if (Math.abs(x) < 0.3) loco.snapReady = true;
      }
    }
  }
  loco.vig = Math.max(loco.vig - dt * 2.5, moveMag * 0.85);
  vigMat.uniforms.uS.value = loco.vig; vigMat.uniforms.uFade.value = loco.fade > 0 ? (loco.fade < 1 ? loco.fade : Math.max(0, 2 - loco.fade)) : 0;
}
function rayAction(I) {
  const hit = rayFromController(controllers[I.i]); if (!hit) return; const t = findTarget(hit.object);
  if (t === floorTarget) { I.aim = true; I.aimT = 0; return; }
  if (t instanceof Prop) { if (t.grabbable() && t.onGrab(I, true)) { I.held = t; synth.play('whoosh', 0.45, 1, t.mesh.position); hapticPulse(I.i); } }
  else if (t && t.click) { t.click(); hapticPulse(I.i, 0.8, 60); }
}
function handleInteractor(I, dt) {
  if (I.isHand && I.grab && I.wasGrab && !I.held && !I.aim && !I.acted && I.grabT < 0.25) { const t = handTarget(I); if (t && t.onGrab(I)) I.held = t; } // mano chiusa un attimo prima di arrivare: vale lo stesso
  if (I.grab && !I.wasGrab && !I.held) { I.acted = false; const t = handTarget(I); if (t && t.onGrab(I)) { I.held = t; hapticPulse(I.i, 0.5, 30); } else if (I.isHand ? I.pinch : (I.trigger && !I.wasTrigger)) { rayAction(I); I.acted = !!I.held || !I.aim; } }
  if (I.aim) { const hit = rayFromController(controllers[I.i]); I.aimValid = !!(hit && findTarget(hit.object) === floorTarget && validSpot(hit.point.x, hit.point.z, 0.15)); if (hit) I.aimPoint.copy(hit.point); I.aimT += dt; if (!I.grab) { if (I.aimValid && (I.aimT > 0.6 || !I.isHand)) teleportTo(I.aimPoint.x, I.aimPoint.z); I.aim = false; } }
  if (!I.grab && I.held) { I.held.onRelease(I); I.held = null; }
  if (I.held && I.held.onHold) I.held.onHold(I, dt);
  const h = I.halo; if (I.active && !I.held && !I.aim) { const t = handTarget(I), b = !t && I.isHand ? nearButton(I) : null; if (t) { t.grabCenter(h.position); h.scale.setScalar(t.haloSize()); h.visible = true; } else if (b) { h.position.copy(b.getCenter()); h.scale.setScalar(b.radius * 2.9); h.visible = true; } else h.visible = false; } else h.visible = false;
}
// senza vibrazione serve un segno: il pulsante sotto il dito si cerchia prima di premerlo
function nearButton(I) { const p = I.touch[1].pos; let best = null, bd = 0.13; for (const t of pokeables) { if (t.wasInside || t.skip === I.i) continue; const d = p.distanceTo(t.getCenter()); if (d > bd) continue; if (!t.obj) t.obj = rayTargets.find(o => o.userData.target === t) || true; if (t.obj !== true && !isVisibleChain(t.obj)) continue; bd = d; best = t; } return best; }
function processTouch(touches) {
  for (const t of pokeables) { const c = t.getCenter(); let inside = false; for (const p of touches) if ((!t.fine || p.index) && t.skip !== p.hand && p.pos.distanceTo(c) < (t.wasInside ? t.radius + 0.035 : t.radius)) { inside = p; break; }
    // i pulsanti sospesi si premono andandoci incontro: se la mano ci passa di striscio non succede niente
    if (inside && !t.wasInside && t.face) { t.inT = (t.inT || 0) + 1 / 72; const n = t.face.getWorldDirection(_v1), v = inside.vel; if (-v.dot(n) < 0.5 * v.length() && t.inT < 0.25) continue; }
    if (!inside) t.inT = 0;
    // si preme entrando. Se il dito era già lì (il pulsante è spuntato sotto la mano, o non era ancora il suo momento)
    // vale il gesto: basta tornare indietro un poco e affondare di nuovo, senza dover togliere la mano dal pulsante
    if (inside) { const d = inside.pos.distanceTo(c); let giu = !t.wasInside; if (!giu) { t.pT += 1 / 72; if (t.si && d < t.lo) t.lo = t.hi = d; t.hi = Math.max(t.hi, d); giu = t.si ? t.hi - t.lo > 0.045 && t.hi - d > 0.04 && t.pT > 0.35 : t.hi - d > 0.05 && t.pT > 0.2; } if (giu) { t.si = t.press() !== false; t.lo = t.hi = d; t.pT = 0; } }
    // si riarma quando il dito è uscito davvero da un attimo: una mano che trema sul bordo non preme due volte
    if (inside) { t.wasInside = true; t.outT = 0; } else if (t.wasInside && (t.outT = (t.outT || 0) + 1 / 72) > 0.12) t.wasInside = false; }
  for (const d of devices) if (d.touch) d.touch(touches);
  // il mappamondo gira con una carezza
  if (globeSpin.mesh && game.area !== 'factory') for (const p of touches) { const d = p.pos.distanceTo(globeSpin.center); if (d < 0.34 && d > 0.25) { globeSpin.w += (p.vel.x * Math.cos(0) - p.vel.z * 0) * 0.8; } }
}
function updateRays() {
  let aimShown = false;
  controllers.forEach((ctrl, i) => {
    const I = inters[i], dot = ctrl.userData.dot, line = ctrl.userData.line, src = ctrl.userData.inputSource;
    if (!renderer.xr.isPresenting || !src || I.held) { dot.visible = false; line.visible = false; return; }
    const hit = rayFromController(ctrl), t = hit && findTarget(hit.object), isFloor = t === floorTarget;
    if (I.aim) { line.visible = true; line.material.color.setHex(I.aimValid ? 0xffe08a : 0xff6a5a); line.scale.z = hit ? hit.distance : 3; dot.visible = false; if (I.aimValid && (I.aimT > 0.25 || !I.isHand)) { teleMarker.position.set(I.aimPoint.x, I.aimPoint.y + 0.01, I.aimPoint.z); aimShown = true; } return; }
    line.material.color.setHex(0xffe08a); const showHand = src.hand && hit && !isFloor && hit.distance > 0.35; line.visible = src.hand ? !!showHand : true;
    if (hit && (!src.hand || showHand)) { line.scale.z = hit.distance; dot.position.copy(hit.point); dot.visible = !isFloor; } else { line.scale.z = 3; dot.visible = false; }
  });
  teleMarker.visible = aimShown;
}
// pulsanti sospesi: previsione 0/1 nelle stazioni, RICOMINCIA e LABORATORIO alla fine
class FloatButton {
  constructor(text, color, onPress) {
    this.group = new THREE.Group(); this.group.userData.dynamic = true; scene.add(this.group); this.onPress = onPress; this.cool = 0;
    addMesh(this.group, new THREE.CylinderGeometry(0.075, 0.085, 0.04, 28), MAT.gold, 0, 0, 0, Math.PI / 2);
    this.capMat = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(0.55), emissive: color, emissiveIntensity: 0.3, roughness: 0.16 }); this.cap = addMesh(this.group, CUPOLA, this.capMat, 0, 0, 0.025, Math.PI / 2, 0, 0, 0.86);
    this.label = new TextSprite(text, { size: 0.07, w: 512, h: 128, color: '#ffe08a' }); this.label.sprite.position.set(0, 0.13, 0); this.group.add(this.label.sprite);
    this.group.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.depthTest = false; o.material.depthWrite = false; o.material.transparent = true; o.renderOrder = 1500; } }); this.label.sprite.renderOrder = 1501;
    this.shownT = 0;
    this.btn = { radius: 0.075, fine: true, wasInside: false, getCenter: () => this.group.localToWorld(_v3.set(0, 0, 0.03)), press: () => { if (!this.group.visible || this.cool > 0 || this.shownT < 0.9) return false; this.cool = 1.0; synth.play('click', 0.8); this.cap.position.z = 0.012; setTimeout(() => { this.cap.position.z = 0.025; }, 150); this.onPress(); return true; }, click: () => this.btn.press() };
    this.btn.face = this.group;
    tagTargets(this.group, this.btn); pokeables.push(this.btn);
  }
  follow(dt, head, snap = false) {
    camera.getWorldDirection(_v1); _v1.y = 0; _v1.normalize(); const right = _v2.set(-_v1.z, 0, _v1.x);
    const vr = renderer.xr.isPresenting, tgt = _v3.copy(head).addScaledVector(_v1, vr ? 0.6 : 0.95).addScaledVector(right, this.side || 0); tgt.y = head.y - 0.32;
    if (!this.wasVisible) snap = true; this.wasVisible = true; this.shownT += dt;
    if (snap || this.group.position.distanceTo(tgt) > 0.3) this.moving = true; if (this.moving) { this.group.position.lerp(tgt, snap ? 1 : 1 - Math.exp(-dt * 4)); if (this.group.position.distanceTo(tgt) < 0.03) this.moving = false; }
    this.group.lookAt(head.x, this.group.position.y, head.z); this.cool = Math.max(0, this.cool - dt);
    this.capMat.emissiveIntensity = 0.32 + 0.16 * Math.sin(performance.now() / 250);
  }
}
/* --- MENU SUL PALMO: chi gioca a mani nude non ha il tasto A né le levette.
   Gira il palmo verso di sé e con l'indice dell'altra mano preme:
   SALTA la battuta · RIPETI la spiegazione · AL POSTO, per tornare davanti alla macchina */
const palm = { grp: null, k: 0, side: -1, t: 0, btns: [],
  build() {
    const g = this.grp = new THREE.Group(); g.visible = false; scene.add(g); addMesh(g, rbox(0.215, 0.085, 0.012, 0.03), MAT.darkRed, 0, 0, -0.012); addMesh(g, rbox(0.223, 0.093, 0.008, 0.03), MAT.gold, 0, 0, -0.016);
    [['SALTA', 0xffb030, () => skipLine()], ['RIPETI', 0x30c060, () => repeatLine()], ['AL POSTO', 0x3a8aff, () => backInPlace()]].forEach(([txt, col, fn], k) => {
      const q = new THREE.Group(); q.position.set((k - 1) * 0.068, 0.008, 0); g.add(q); addMesh(q, new THREE.CylinderGeometry(0.024, 0.026, 0.01, 28), MAT.gold, 0, 0, 0, Math.PI / 2); const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: col, emissiveIntensity: 1.1, toneMapped: false }), cap = addMesh(q, new THREE.CylinderGeometry(0.02, 0.021, 0.012, 28), m, 0, 0, 0.008, Math.PI / 2);
      const l = new TextSprite(txt, { size: 0.0165, w: 384, h: 104, bg: null, color: '#fff2d0' }); l.sprite.position.set(0, -0.034, 0.008); q.add(l.sprite);
      const b = { radius: 0.027, fine: true, wasInside: false, cool: 0, c: new V3(), getCenter: () => cap.getWorldPosition(b.c), press: () => { if (this.k < 0.95 || b.cool > 0) return false; this.btns.forEach(x => { x.cool = 0.7; }); synth.play('click', 0.8, 1.1, b.c); m.emissiveIntensity = 3; b.m = m; fn(); return true; }, click: () => {} }; b.m = m; tagTargets(cap, b); pokeables.push(b); this.btns.push(b);
    });
  },
  update(dt) {
    let best = -1; if (renderer.xr.isPresenting) inters.forEach((I, i) => { if (!I.active || !I.isHand || I.held || I.fist) return; const h = _v1.copy(headPosV).sub(I.pos), d = h.length(); h.divideScalar(d); const n = _v2.set(0, -1, 0).applyQuaternion(I.quat), look = camera.getWorldDirection(_v3).dot(h); const on = this.side === i && this.k > 0; if (d < 0.75 && n.dot(h) > (on ? 0.6 : 0.8) && look < (on ? -0.7 : -0.82) && !inters[1 - i].held) best = i; });
    // l'altra mano, passando davanti, può nascondere questa alle telecamere: il menu aspetta
    if (best < 0 && this.k > 0.5 && !inters[this.side].active && (this.miss = (this.miss || 0) + dt) < 1) best = this.side; else if (best >= 0 && inters[best].active) this.miss = 0;
    if (best >= 0 && (this.side === best || this.k <= 0)) { this.side = best; this.btns.forEach(b => { b.skip = best; }); this.t += dt; } else this.t = 0; const show = this.t > 0.25; this.k = clamp(this.k + dt * (show ? 5 : -6), 0, 1); this.grp.visible = this.k > 0.02; this.btns.forEach(b => { b.cool = Math.max(0, b.cool - dt); b.m.emissiveIntensity += (1.1 - b.m.emissiveIntensity) * Math.min(1, dt * 6); }); if (!this.grp.visible) return;
    const I = inters[this.side], G = this.grp; if (I.active) { _v1.copy(headPosV).sub(I.pos).normalize(); _v2.copy(I.pos).addScaledVector(_v1, 0.075); _v2.y -= 0.015; if (this.k < 0.25) G.position.copy(_v2); else G.position.lerp(_v2, 1 - Math.exp(-dt * 9)); G.lookAt(headPosV); } G.scale.setScalar(Math.max(0.01, smooth(this.k))); this.used = this.used || this.k > 0.9;
  }
};
let restartBtn = null, labBtn = null; // quizL e quizR stanno nella regia
FloatButton.prototype.still = function (dt) { this.shownT += dt; this.cool = Math.max(0, this.cool - dt); this.capMat.emissiveIntensity = 0.32 + 0.16 * Math.sin(performance.now() / 250); };
FloatButton.prototype.hide = function () { this.group.visible = false; this.wasVisible = false; this.shownT = 0; };

// --- mouse (PC / LIM)
const ndc = new THREE.Vector2(); let downXY = null, mouseMoved = 0;
function mouseRay(e) { ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1); camera.updateWorldMatrix(true, false); raycaster.setFromCamera(ndc, camera); }
// con il mouse o con un dito manca la profondità: quando si passa davanti alla presa, al sacco o alla cassetta
// che aspetta proprio quell'oggetto, il pezzo ci si avvicina da solo
const _mg = new V3();
function calamita(p) {
  const L = [], st = game.stIdx >= 0 ? stations[game.stIdx] : null; if (!(p instanceof Prop)) return null;
  if (st && st.q && st.q.all.includes(p)) st.q.slots.forEach(s => { if (!s.locked) L.push([s.w, 0.11, 0.015]); });
  if (SACKS.some(s => s.gift === p)) SACKS.forEach(s => { if (!s.item && s.active()) L.push([s.slot, 0.2, 0.05]); });
  if (game.phase === 'lab' && lab.blocks.includes(p)) L.push([lab.slotW, 0.11, 0.015]); if (consegna.on && !consegna.done && p === consegna.p) L.push([consegna.s, 0.34, 0.98]);
  let best = null, bd = 9; for (const [w, r, up] of L) { _mg.copy(w); _mg.y += up; const d = raycaster.ray.distanceToPoint(_mg); if (d < r && d < bd) { bd = d; best = _mg.clone(); } } return best;
}
renderer.domElement.addEventListener('pointerdown', e => {
  if (!e.isPrimary) return; synth.init(); music.ensure(); downXY = [e.clientX, e.clientY]; mouseMoved = 0; if (renderer.xr.isPresenting) return;
  mouseRay(e); const hit = rayHit(raycaster.ray.origin.clone(), raycaster.ray.direction.clone(), 30); if (!hit) return; const t = findTarget(hit.object);
  if (t && t.onGrab) { mouseI.pos.copy(hit.point); mouseI.last.copy(hit.point); mouseI.dist = hit.distance; mouseI.quat.identity(); if (t.onGrab(mouseI)) { mouseI.held = t; controls.enabled = false; } }
});
renderer.domElement.addEventListener('pointermove', e => { if (downXY) mouseMoved = Math.max(mouseMoved, Math.hypot(e.clientX - downXY[0], e.clientY - downXY[1])); if (!mouseI.held) return; mouseRay(e); const m = calamita(mouseI.held); if (m) mouseI.pos.copy(m); else mouseI.pos.copy(raycaster.ray.origin).addScaledVector(raycaster.ray.direction, mouseI.dist); });
renderer.domElement.addEventListener('pointerup', e => {
  const t = mouseI.held;
  if (t) { t.onRelease(mouseI); mouseI.held = null; controls.enabled = true; if (mouseMoved < 6 && t.click) t.click(); }
  else if (downXY && mouseMoved < 6 && !renderer.xr.isPresenting) { mouseRay(e); const hit = rayHit(raycaster.ray.origin.clone(), raycaster.ray.direction.clone(), 30); const tt = hit && findTarget(hit.object); if (tt === floorTarget) teleportTo(hit.point.x, hit.point.z); else if (tt && tt.click) tt.click(); }
  downXY = null;
});
renderer.domElement.addEventListener('pointercancel', () => { if (mouseI.held) { mouseI.held.onRelease(mouseI); mouseI.held = null; controls.enabled = true; } downXY = null; });
renderer.domElement.addEventListener('wheel', e => { if (mouseI.held) { mouseI.dist = clamp(mouseI.dist - e.deltaY * 0.0015, 0.3, 6); } else if (!renderer.xr.isPresenting) { camera.fov = clamp(camera.fov + e.deltaY * 0.03, 32, 78); camera.updateProjectionMatrix(); } e.preventDefault(); }, { passive: false });
const keysDown = new Set(); window.addEventListener('keyup', e => keysDown.delete(e.key)); window.addEventListener('blur', () => keysDown.clear());
function walkKeys(dt) { // al PC: frecce per camminare e girarsi
  if (renderer.xr.isPresenting || game.phase === 'travel' || !keysDown.size) return; const f = (keysDown.has('ArrowUp') ? 1 : 0) - (keysDown.has('ArrowDown') ? 1 : 0), r = (keysDown.has('ArrowLeft') ? 1 : 0) - (keysDown.has('ArrowRight') ? 1 : 0);
  if (r) { const h = headPos(_v4).clone(), a = r * dt * 1.6, c = Math.cos(a), s = Math.sin(a), x = rig.position.x - h.x, z = rig.position.z - h.z; rig.position.x = h.x + x * c + z * s; rig.position.z = h.z - x * s + z * c; rig.rotation.y += a; }
  if (f) { camera.getWorldDirection(_v3); _v3.y = 0; _v3.normalize(); rig.position.addScaledVector(_v3, f * 1.5 * dt); loco.step = (loco.step || 0) + 1.5 * dt; if (loco.step > 0.72) { loco.step = 0; footstep(null, 0.16); } resolvePlayer(); }
}
window.addEventListener('keydown', e => {
  if (e.key.startsWith('Arrow')) { keysDown.add(e.key); e.preventDefault(); }
  synth.init(); music.ensure(); const k = e.key.toUpperCase();
  if (k === 'ENTER' || k === ' ') skipLine();
  else if (game.phase === 'play' && game.stIdx >= 0) { const st = stations[game.stIdx]; if (st.inputs[k]) devClick(st.devs.find(d => d.node === st.inputs[k])); }
});
// lo stesso comando per tastiera e prove automatiche: cambia valore all'ingresso
function devClick(d) { if (!d) return; if (d.click) d.click(); else if (d.btn) d.btn.press(); else if (d.caps) d.caps[d.node.value ? 1 : 0].press(); else if (d.gift) { if (d.item) d.item.respawnHome(true); else d.put(d.gift.state === 'socket' ? SACKS.find(s => s !== d && !s.item && s.gift.state !== 'socket')?.gift || d.gift : d.gift); } }
document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => teacherGo(b.dataset.go)));
document.getElementById('nextBtn').addEventListener('click', () => { synth.init(); skipLine(); });
document.getElementById('saltaBtn').addEventListener('click', () => { synth.init(); skipLine(); }); document.getElementById('postoBtn').addEventListener('click', () => backInPlace());
document.getElementById('tidyBtn').addEventListener('click', () => { synth.init(); props.forEach(p => { if (p.state !== 'hidden' && p.state !== 'socket') p.respawnHome(false); }); });
document.getElementById('audioBtn').addEventListener('click', e => { synth.init(); e.target.textContent = synth.toggle() ? '🔊 Audio' : '🔇 Muto' });
document.getElementById('musicBtn').addEventListener('click', e => { synth.init(); settings.music = !settings.music; e.target.textContent = settings.music ? '🎵 Musica: sì' : '🎵 Musica: no' });
document.getElementById('voiceBtn').addEventListener('click', e => { settings.voices = { voce: 'blip', blip: 'off', off: 'voce' }[settings.voices]; voice.stop(); e.target.textContent = '🗣 Voci: ' + { voce: 'sì', blip: 'suoni', off: 'mute' }[settings.voices]; });
document.getElementById('moveBtn').addEventListener('click', e => { settings.smoothMove = !settings.smoothMove; e.target.textContent = settings.smoothMove ? '🚶 Fluido: sì' : '🚶 Solo teletrasporto'; });
document.getElementById('photoBtn').addEventListener('click', e => { const b = e.target, t = b.textContent; b.textContent = '📷 Scatto…'; setTimeout(() => { const c = photo8K(); c.toBlob(x => { const a = document.createElement('a'); a.href = URL.createObjectURL(x); a.download = 'porte-logiche-8k.jpg'; a.click(); b.textContent = t; }, 'image/jpeg', 0.93); }, 60); });
document.getElementById('qualBtn').addEventListener('click', e => { const o = ['auto', 'visore', 'alta', 'ultra'], k = o[(o.indexOf(quality.auto ? 'auto' : quality.name) + 1) % 4]; setQuality(k === 'auto' ? 'alta' : k, k === 'auto'); e.target.textContent = '✨ Grafica: ' + (k === 'visore' ? 'leggera' : k); });
document.getElementById('toggleUi').addEventListener('click', () => { const u = document.getElementById('ui'); u.style.display = u.style.display === 'none' ? '' : 'none'; });
