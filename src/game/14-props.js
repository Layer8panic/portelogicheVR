'use strict';
/* =========================================================
   INTERAZIONI: bersagli, oggetti fisici, cerniere
   ========================================================= */
const rayTargets = [], grabbables = [], pokeables = [], devices = [];
function findTarget(o) { while (o && !(o.userData && o.userData.target)) o = o.parent; return o ? o.userData.target : null; }
function isVisibleChain(o) { while (o) { if (!o.visible) return false; o = o.parent; } return true; }
function tagTargets(group, target) { group.traverse(m => { if (m.isMesh && !m.userData.noRay) { m.userData.target = target; rayTargets.push(m); } }); }
const floorTarget = { isFloor: true };
function floorPick(parent, x, z, w, d) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ visible: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.001, z); m.userData.target = floorTarget; m.userData.noBake = true; parent.add(m); rayTargets.push(m); return m; }
const AREA_BOUNDS = { house: { x0: -3.95, x1: 3.95, z0: -3.95, z1: 3.95, y1: 3.25 }, factory: { x0: -11.9, x1: 11.9, z0: -49.9, z1: -30.1, y1: 7.9 }, yard: { x0: -40, x1: 40, z0: 4.3, z1: 45, y1: 25 } };
const SOUNDS = { metal: ['clang', 4, 0.5, 1.2], wood: ['thud', 3, 0.9, 1], ceramic: ['tap', 2.5, 0.7, 1], plastic: ['tap', 3, 0.6, 0.7], paper: ['paper', 2, 0.8, 1], soft: ['soft', 3, 0.8, 1], glass: ['tap', 2, 0.6, 1.6], snow: ['soft', 2, 0.9, 1.4] };
const props = [];
const homeAt = (x, y, z, ry = 0) => ({ pos: new V3(x, y, z), quat: new Q().setFromEuler(new THREE.Euler(0, ry, 0)) });
class Prop {
  constructor(o) {
    this.name = o.name || ''; this.kind = o.kind || 'prop'; this.sound = o.sound || 'wood'; this.respawnDelay = o.respawn ?? 12; this.behave = o.behave || null; this.area = o.area || 'house';
    this.mesh = o.mesh; scene.add(this.mesh); this.mesh.userData.target = this; this.mesh.userData.dynamic = true;
    this.half = o.half || null; this.sphere = o.sphere || 0; this.mass = o.mass;
    this.mask = o.noPush ? MASK_PROP & ~G_HAND : MASK_PROP; // noPush: le dita non lo spingono via mentre si prova a prenderlo
    const b = this.body = new CANNON.Body({ mass: o.mass, collisionFilterGroup: G_PROP, collisionFilterMask: this.mask, linearDamping: 0.04, angularDamping: 0.12 });
    b.addShape(this.sphere ? new CANNON.Sphere(this.sphere) : new CANNON.Box(new CANNON.Vec3(this.half[0], this.half[1], this.half[2])));
    b.sleepSpeedLimit = 0.12; b.sleepTimeLimit = 0.5; world.addBody(b);
    this.size = this.sphere ? this.sphere : Math.hypot(...this.half);
    this.home = o.home; this.state = 'free'; this.holder = null; this.floorT = 0; this.grabCool = 0; this.unmaskT = 0; this.lastSnd = 0; this.stuckT = 0; this.pull = false;
    this.offPos = new V3(); this.offQuat = new Q();
    b.addEventListener('collide', e => this.onCollide(e));
    rayTargets.push(this.mesh); props.push(this); grabbables.push(this);
    this.follow = Math.min(0.92, 1.25 / (1 + this.mass * 0.16)); this.maxV = 10 / (1 + this.mass * 0.12); this.maxW = 25 / (1 + this.mass * 0.1);
    if (o.init) o.init(this);
    this.respawnHome(false);
    if (o.hidden) this.hide(true);
  }
  onCollide(e) {
    const now = performance.now(); if (now - this.lastSnd < 90 || this.state === 'hidden' || !this.vicino()) return;
    let v = 0; try { v = Math.abs(e.contact.getImpactVelocityAlongNormal()); } catch (err) { v = 0; }
    if (v < 0.5) return; this.lastSnd = now; const [n, vref, vol, rate] = SOUNDS[this.sound]; synth.impact(n, Math.min(1, v / vref) * vol, rate * rnd(0.92, 1.08), this.mesh.position);
  }
  // si sente solo se è nello stesso posto di chi gioca (casa e cortile comunicano)
  vicino() { return (this.area === 'factory') === (game.area === 'factory'); }
  setPose(p, q) { const b = this.body; b.position.set(p.x, p.y, p.z); if (q) b.quaternion.set(q.x, q.y, q.z, q.w); b.velocity.setZero(); b.angularVelocity.setZero(); b.previousPosition.copy(b.position); b.interpolatedPosition.copy(b.position); b.wakeUp(); }
  makeDynamic() { const b = this.body; b.type = CANNON.Body.DYNAMIC; b.collisionResponse = true; b.collisionFilterMask = this.mask; b.updateMassProperties(); b.wakeUp(); }
  hide(v) {
    if (v) { this.detach(); this.state = 'hidden'; this.mesh.visible = false; const b = this.body; b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.collisionFilterMask = 0; b.velocity.setZero(); b.position.set(0, -50, 0); }
    else if (this.state === 'hidden') { this.state = 'free'; this.mesh.visible = true; this.respawnHome(false); }
  }
  detach() { if (this.holder) { this.holder.held = null; this.holder = null; } if (this.state === 'socket' && this.socketOwner) this.socketOwner.detach(this); }
  respawnHome(effect = true) {
    if (this.state === 'hidden') return;
    this.detach(); this.setPose(this.home.pos, this.home.quat); this.makeDynamic(); this.state = 'free'; this.floorT = 0; this.grabCool = 0; this.syncMesh();
    if (this.onRespawn) this.onRespawn(this);
    if (effect) { this.mesh.scale.setScalar(0.05); if (this.vicino()) synth.play('pop', 0.5, 1, this.mesh.position); }
  }
  grabbable() { if (this.grabCool > 0 || !this.mesh.visible) return false; return this.state === 'free' || this.state === 'held' || (this.state === 'socket' && !(this.socketOwner && this.socketOwner.locked)); }
  distTo(p) {
    const b = this.body; _v1.set(p.x - b.position.x, p.y - b.position.y, p.z - b.position.z);
    if (this.sphere) return Math.max(0, _v1.length() - this.sphere);
    _q1.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w).invert(); _v1.applyQuaternion(_q1);
    const h = this.half; _v2.set(clamp(_v1.x, -h[0], h[0]), clamp(_v1.y, -h[1], h[1]), clamp(_v1.z, -h[2], h[2])); return _v1.distanceTo(_v2);
  }
  grabCenter(out) { return out.copy(this.body.position); }
  haloSize() { return clamp(this.size * 2.6, 0.08, 0.45); }
  onGrab(I, pull = false) {
    if (!this.grabbable()) return false;
    if (this.state === 'socket' && this.socketOwner) this.socketOwner.detach(this);
    if (this.holder && this.holder !== I) this.holder.held = null;
    this.makeDynamic(); this.body.collisionFilterMask = MASK_PROP & ~G_HAND; this.state = 'held'; this.holder = I; this.pull = pull; this.stuckT = 0; this.floorT = 0;
    const bp = this.body.position, bq = this.body.quaternion; _q1.copy(I.quat).invert();
    if (pull) this.offPos.set(0, 0, 0); else this.offPos.set(bp.x - I.pos.x, bp.y - I.pos.y, bp.z - I.pos.z).applyQuaternion(_q1);
    this.offQuat.copy(_q1).multiply(_q2.set(bq.x, bq.y, bq.z, bq.w)); return true;
  }
  onHold() {}
  onRelease(I) { if (this.holder !== I) return; this.holder = null; this.state = 'free'; this.unmaskT = 0.25; this.pull = false; }
  click() { if (this.onClick) { this.onClick(this); return; } if (this.state === 'free') { const b = this.body; b.wakeUp(); b.velocity.set(rnd(-0.25, 0.25), 2.0, rnd(-0.25, 0.25)); b.angularVelocity.set(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)); } }
  drive(dt) {
    const I = this.holder, b = this.body, tp = _v1.copy(this.offPos).applyQuaternion(I.quat).add(I.pos), tq = _q1.copy(I.quat).multiply(this.offQuat);
    let follow = this.follow, maxV = this.maxV; const dx = tp.x - b.position.x, dy = tp.y - b.position.y, dz = tp.z - b.position.z, dist = Math.hypot(dx, dy, dz);
    if (this.pull) { follow = 0.2; maxV = Math.max(maxV, 4); if (dist < 0.08) this.pull = false; }
    let vx = dx / dt * follow, vy = dy / dt * follow, vz = dz / dt * follow; const sp = Math.hypot(vx, vy, vz); if (sp > maxV) { const k = maxV / sp; vx *= k; vy *= k; vz *= k; }
    b.velocity.set(vx, vy, vz);
    if (!this.pull && dist > 0.3) { this.stuckT += dt; if (this.stuckT > 0.25) { const h = this.holder; this.onRelease(h); h.held = null; return; } } else this.stuckT = 0;
    _q2.set(b.quaternion.x, b.quaternion.y, b.quaternion.z, b.quaternion.w).invert(); const dq = tq.multiply(_q2); if (dq.w < 0) dq.set(-dq.x, -dq.y, -dq.z, -dq.w);
    const s = Math.sqrt(Math.max(0, 1 - dq.w * dq.w)); if (s < 1e-4) b.angularVelocity.set(0, 0, 0); else { const ang = 2 * Math.acos(Math.min(1, dq.w)), w = Math.min(ang / dt * follow, this.maxW); b.angularVelocity.set(dq.x / s * w, dq.y / s * w, dq.z / s * w); }
    b.wakeUp();
  }
  syncMesh() { this.mesh.position.copy(this.body.position); this.mesh.quaternion.copy(this.body.quaternion); }
  update(dt) {
    if (this.state === 'hidden') return;
    this.grabCool = Math.max(0, this.grabCool - dt);
    if (this.unmaskT > 0) { this.unmaskT -= dt; if (this.unmaskT <= 0 && this.state === 'free') this.body.collisionFilterMask = this.mask; }
    if (this.state === 'free') {
      const p = this.body.position, B = AREA_BOUNDS[this.area];
      if (p.y < -0.5 || p.x < B.x0 || p.x > B.x1 || p.z < B.z0 || p.z > B.z1 || p.y > B.y1) this.respawnHome(true);
      else if (p.y < 0.16 && this.respawnDelay < 1e6 && Math.hypot(p.x - this.home.pos.x, p.y - this.home.pos.y, p.z - this.home.pos.z) > 0.25) { this.floorT += dt; if (this.floorT > this.respawnDelay) this.respawnHome(true); } else this.floorT = 0;
    }
    this.syncMesh(); const sc = this.mesh.scale.x; if (sc < 1) this.mesh.scale.setScalar(Math.min(1, sc + dt * 5));
    if (this.behave) this.behave(this, dt);
  }
}
const hinges = [];
class Hinge {
  constructor(o) {
    Object.assign(this, { locked: false, maxA: 1.5, sound: 'creak', inSign: 1 }, o);
    this.angle = o.start || 0; this.vel = 0; this.holder = null; this.auto = null; this.autoSpeed = 1.2; this.jiggleT = 0; this.userMoved = 0;
    const g = this.group = new THREE.Group(); g.position.set(o.pivot.x, 0, o.pivot.z); g.rotation.y = o.rotY0; g.userData.dynamic = true; scene.add(g);
    this.handleLocal = o.build(g, this); tagTargets(g, this); grabbables.push(this);
    const b = this.body = new CANNON.Body({ mass: 0, type: CANNON.Body.KINEMATIC, collisionFilterGroup: G_TRAY, collisionFilterMask: G_PROP }); b.allowSleep = false;
    b.addShape(new CANNON.Box(new CANNON.Vec3(o.width / 2, (o.y1 - o.y0) / 2, (o.thick || 0.05) / 2)), new CANNON.Vec3(o.width / 2, (o.y0 + o.y1) / 2, 0));
    b.position.set(o.pivot.x, 0, o.pivot.z); this.bodyYaw = this.yaw(); b.quaternion.setFromEuler(0, this.bodyYaw, 0); world.addBody(b); hinges.push(this);
  }
  yaw() { return this.rotY0 + this.dir * this.angle; }
  isOpen() { return this.angle > 0.25; }
  handleWorld(out = _v3) { return this.group.localToWorld(out.copy(this.handleLocal)); }
  grabCenter(out) { return this.handleWorld(out); }
  grabDist(p) { return this.handleWorld(_v4).distanceTo(p) - 0.07; }
  haloSize() { return 0.12; }
  handAngle(p) { const dx = p.x - this.pivot.x, dz = p.z - this.pivot.z; let r = Math.atan2(-dz, dx) - this.rotY0; r = Math.atan2(Math.sin(r), Math.cos(r)); return r * this.dir; }
  onGrab(I) { if (!isVisibleChain(this.group)) return false; this.holder = I; this.auto = null; this.off = this.angle - this.handAngle(I.pos); this.tugT = 0; if (this.locked) synth.play('rattle', 0.7, 0.8, this.handleWorld(new V3())); return true; }
  onHold(I, dt) {
    if (this.holder !== I) return;
    if (this.locked) { this.tugT -= dt; const d = this.handAngle(I.pos) + this.off - this.angle; this.jiggle = clamp(d, -0.02, 0.03); if (Math.abs(d) > 0.08 && this.tugT <= 0) { synth.play('rattle', 0.6, 0.9, this.handleWorld(new V3())); this.tugT = 0.7; } return; }
    const tgt = clamp(this.handAngle(I.pos) + this.off, 0, this.maxA), prev = this.angle;
    this.angle += (tgt - this.angle) * Math.min(1, dt * 18); this.vel = (this.angle - prev) / Math.max(dt, 1e-3); this.userMoved = 0.6;
    if (this.handleWorld(_v2).distanceTo(I.pos) > 0.35) { this.onRelease(I); I.held = null; }
  }
  onRelease(I) { if (this.holder === I) this.holder = null; this.jiggle = 0; }
  click() { if (this.locked) { synth.play('rattle', 0.8, 0.8, this.handleWorld(new V3())); this.jiggleT = 0.35; return; } this.animateTo(this.isOpen() ? 0 : this.maxA * 0.85, 1.8); this.userMoved = 1.5; }
  animateTo(a, speed = 1.2) { this.auto = a; this.autoSpeed = speed; if (Math.abs(a - this.angle) > 0.2) synth.play(this.sound, 0.6, rnd(0.9, 1.1), this.handleWorld(new V3())); }
  touch(touches) {
    if (this.holder || this.locked || !isVisibleChain(this.group)) return;
    for (const t of touches) {
      this.group.worldToLocal(_v1.copy(t.pos)); if (_v1.x < 0.05 || _v1.x > this.width || _v1.y < this.y0 || _v1.y > this.y1) continue;
      const half = (this.thick || 0.05) / 2 + t.r; if (Math.abs(_v1.z) > half) continue;
      const vz = _v2.copy(t.vel).applyQuaternion(_q1.copy(this.group.quaternion).invert()).z; if (Math.abs(vz) < 0.05) continue;
      const da = Math.sign(vz) * this.inSign * (half - Math.abs(_v1.z)) / Math.max(0.15, _v1.x);
      this.angle = clamp(this.angle + da, 0, this.maxA); this.vel = da / 0.016 * 0.5; this.auto = null; this.userMoved = 0.6;
    }
  }
  update(dt) {
    this.userMoved = Math.max(0, this.userMoved - dt);
    if (!this.holder) {
      if (this.auto !== null) { const d = this.auto - this.angle, st = Math.sign(d) * Math.min(Math.abs(d), this.autoSpeed * dt); this.angle += st; this.vel = st / Math.max(dt, 1e-3); if (Math.abs(d) < 0.003) { this.auto = null; this.vel = 0; } }
      else { this.angle += this.vel * dt; this.vel *= Math.exp(-3.5 * dt); }
      if (this.angle < 0) { if (this.vel < -0.4) synth.play('latch', Math.min(1, -this.vel / 3), 1, this.handleWorld(new V3())); this.angle = 0; this.vel = 0; }
      if (this.angle > this.maxA) { this.angle = this.maxA; this.vel = -this.vel * 0.2; }
    }
    let shown = this.angle + (this.locked && this.holder ? (this.jiggle || 0) : 0); if (this.jiggleT > 0) { this.jiggleT -= dt; shown += Math.sin(this.jiggleT * 90) * 0.012; }
    this.group.rotation.y = this.rotY0 + this.dir * shown; this.group.updateMatrixWorld();
    const b = this.body, target = this.rotY0 + this.dir * shown; b.quaternion.setFromEuler(0, this.bodyYaw, 0); b.angularVelocity.set(0, (target - this.bodyYaw) / Math.max(dt, 1e-3), 0); this.bodyYaw = target;
  }
}
