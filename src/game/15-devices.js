'use strict';
/* =========================================================
   DISPOSITIVI DI INGRESSO: rubinetti, tasti 1/0, chiavi,
   leve di zucchero, pulsanti, tasti di pianoforte, spinotti
   ========================================================= */
// vetro colorato lucido: rosso scuro da spento (0), verde che brilla da acceso (1)
const gemma = () => new THREE.MeshStandardMaterial({ color: 0x8a0c14, emissive: 0xff2414, emissiveIntensity: 0.3, roughness: 0.14 });
function setGemma(m, v, k = 1) { if (m.userData.v === !!v) return; m.userData.v = !!v; m.color.setHex(v ? 0x0c8a42 : 0x8a0c14); m.emissive.setHex(v ? 0x18ff6a : 0xff2414); m.emissiveIntensity = (v ? 0.95 : 0.3) * k; }
// spia con la ghiera d'oro; piatta = appoggiata su un piano, altrimenti guarda chi gioca
function lamp(parent, x, y, z, r = 0.017, piatta = false) { const g = new THREE.Group(); g.position.set(x, y, z); if (piatta) g.rotation.x = -Math.PI / 2; parent.add(g); addMesh(g, new THREE.TorusGeometry(r * 1.08, r * 0.26, 8, 24), MAT.gold); return addMesh(g, new THREE.SphereGeometry(r, 18, 12), gemma(), 0, 0, 0, 0, 0, 0, 1, 1, 0.75); }
function setLamp(m, v) { setGemma(m.material, v); }
// lettera bianca sopra i pulsanti grandi
const LETTERA = {}; const letteraMat = n => LETTERA[n] || (LETTERA[n] = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasTex(128, 128, g => { g.font = `900 104px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 9; g.strokeStyle = 'rgba(40,0,0,0.35)'; g.strokeText(n, 64, 70); g.fillStyle = '#fff'; g.fillText(n, 64, 70); }) }));
const CUPOLA = latheS([[0.001, -0.025], [0.071, -0.025], [0.0725, 0.004], [0.067, 0.023], [0.05, 0.034], [0.026, 0.0395], [0.001, 0.041]], 40, 36);
function inputLabel(parent, node, desc, x, y, z) { // etichetta sola: nome della cosa e il suo valore
  const a = new TextSprite('', { size: 0.05, w: 640, h: 112 }); a.sprite.position.set(x, y, z); parent.add(a.sprite);
  return { a, update(v) { a.set(node.vals ? `${desc}: ${node.vals[v ? 1 : 0]} (${v ? 1 : 0})` : `${desc}: ${node.id} = ${v ? 1 : 0}`, v ? '#7dffa8' : '#ff9a8a'); } };
}
class TextSprite {
  constructor(text, { size = 0.06, color = '#ffffff', bg = 'rgba(58,16,16,0.92)', w = 256, h = 128 } = {}) {
    this.w = w; this.h = h; this.bg = bg; this.c = mkCanvas(w, h); this.g = this.c.getContext('2d'); this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.tex, transparent: true, depthWrite: false, toneMapped: false })); this.sprite.scale.set(size * w / h, size, 1); this.sprite.raycast = () => {}; this.set(text, color);
  }
  set(text, color = '#ffffff') {
    if (this._t === text && this._c === color) return; this._t = text; this._c = color;
    const g = this.g, w = this.w, h = this.h; g.clearRect(0, 0, w, h);
    if (this.bg) { roundRect(g, 5, 5, w - 10, h - 10, h * 0.25); g.fillStyle = this.bg; g.fill(); g.lineWidth = 6; g.strokeStyle = color; g.stroke(); }
    let fs = h * 0.6; g.font = `900 ${fs}px ${ROUNDF}`; while (g.measureText(text).width > w - 30 && fs > 10) { fs -= 3; g.font = `900 ${fs}px ${ROUNDF}`; }
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + fs * 0.05); this.tex.needsUpdate = true;
  }
}
class Device {
  constructor(frame, pos, node) { this.frame = frame; this.node = node; this.holder = null; this.group = new THREE.Group(); this.group.position.copy(pos); frame.add(this.group); devices.push(this); }
  local(p, out) { return this.group.worldToLocal(out.copy(p)); }
  localVel(v, out) { this.group.getWorldQuaternion(_q2); return out.copy(v).applyQuaternion(_q2.invert()); }
  active() { return isVisibleChain(this.group); }
  // la mano che ha appena lasciato il comando si allontana senza urtarlo: conta di nuovo quando se n'è andata
  libere(touches, c, r = 0.16) { if (this.lascia == null) return touches; const L = touches.filter(t => t.hand === this.lascia); if (L.length && !L.some(t => t.pos.distanceTo(c) < r)) { this.lascia = null; return touches; } return touches.filter(t => t.hand !== this.lascia); }
  setValue(v) { if (v !== this.node.value) { this.node.value = v; this.group.getWorldPosition(_v4); synth.play('relay', 0.6, 1, _v4); synth.play(v ? 'on' : 'off', 0.4, 1, _v4); if (this.holder) hapticPulse(this.holder.i, 0.6, 40); } }
}
// rubinetto a ruota: si gira con la mano (o con un dito, come una manovella)
class ValveInput extends Device {
  constructor(frame, pos, node, desc, color = 0xc8202c) {
    super(frame, pos, node); this.maxA = Math.PI * 1.15; this.rest = 0; this.angle = node.value ? this.maxA : 0; this.vel = 0; this.auto = null; this.R = 0.11;
    const g = this.group;
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.12, 14), MAT.brass, 0, 0, -0.03, Math.PI / 2);
    this.wheel = new THREE.Group(); this.wheel.position.z = 0.05; g.add(this.wheel);
    addMesh(this.wheel, new THREE.TorusGeometry(this.R, 0.017, 12, 40), new THREE.MeshStandardMaterial({ map: TEX.candy, roughness: 0.3, color }));
    for (let k = 0; k < 4; k++) addMesh(this.wheel, new THREE.CylinderGeometry(0.009, 0.009, this.R * 2, 8), MAT.brass, 0, 0, 0, 0, 0, k * Math.PI / 4 * 2 / 2 + k * Math.PI / 4);
    addMesh(this.wheel, new THREE.SphereGeometry(0.03, 14, 10), MAT.gold);
    addMesh(this.wheel, new THREE.SphereGeometry(0.022, 10, 8), MAT.gold, this.R, 0, 0.02);
    this.lampM = lamp(g, 0, -0.17, 0.02, 0.016); this.lbl = inputLabel(g, node, desc, 0, 0.27, 0.02);
    tagTargets(this.wheel, this); grabbables.push(this);
  }
  grabCenter(out) { return this.wheel.localToWorld(out.set(0, 0, 0)); }
  grabDist(p) { this.local(p, _v4); return Math.max(0, Math.hypot(_v4.x, _v4.y) - this.R - 0.03) + Math.max(0, Math.abs(_v4.z - 0.05) - 0.05); }
  haloSize() { return 0.32; }
  onGrab(I) { if (!this.active()) return false; this.holder = I; this.local(I.pos, _v4); this.phi = Math.atan2(_v4.y, _v4.x); this.auto = null; return true; }
  onHold(I, dt) {
    if (this.holder !== I) return; this.local(I.pos, _v4); const phi = Math.atan2(_v4.y, _v4.x); let d = phi - this.phi; d = Math.atan2(Math.sin(d), Math.cos(d)); this.phi = phi;
    if (Math.hypot(_v4.x, _v4.y) > 0.03) { const prev = this.angle; this.angle = clamp(this.angle + d, 0, this.maxA); this.vel = (this.angle - prev) / Math.max(dt, 1e-3); }
    if (Math.hypot(_v4.x, _v4.y, _v4.z) > 0.4) { this.onRelease(I); I.held = null; }
  }
  // lasciata la ruota, finisce da sola la corsa verso il fermo più vicino: le dita che si aprono non la fanno tornare indietro
  onRelease(I) { if (this.holder !== I) return; this.holder = null; this.vel = 0; this.rest = 1.6; this.lascia = I.i; this.auto = this.angle > this.maxA * 0.5 ? this.maxA : 0; }
  click() { this.auto = this.node.value ? 0 : this.maxA; synth.play('squeak', 0.9, 1, this.group.getWorldPosition(new V3())); }
  touch(touches) {
    if (this.holder || this.rest > 0 || !this.active()) return;
    for (const t of this.libere(touches, this.group.getWorldPosition(_v1), 0.24)) { if (!t.index) continue; this.local(t.pos, _v4); const r = Math.hypot(_v4.x, _v4.y); if (Math.abs(r - this.R) < 0.035 && Math.abs(_v4.z - 0.05) < 0.05 && r > 0.02) { this.localVel(t.vel, _v5); const vt = (-_v4.y * _v5.x + _v4.x * _v5.y) / r; if (Math.abs(vt) > 0.08) { this.vel = clamp(vt / this.R, -5.5, 5.5); this.auto = null; } } }
  }
  update(dt) {
    this.rest = Math.max(0, this.rest - dt); if (!this.holder && this.auto === null && Math.abs(this.vel) < 0.25 && this.angle > 0.01 && this.angle < this.maxA - 0.01) this.auto = this.angle > this.maxA * 0.5 ? this.maxA : 0;
    if (!this.holder) { if (this.auto !== null) { const d = this.auto - this.angle; this.angle += Math.sign(d) * Math.min(Math.abs(d), dt * 6); if (Math.abs(d) < 0.01) this.auto = null; } else { this.angle = clamp(this.angle + this.vel * dt, 0, this.maxA); this.vel *= Math.exp(-4 * dt); } }
    if (Math.abs(this.vel) > 1.5) { this.sqT = (this.sqT || 0) - dt; if (this.sqT <= 0) { this.sqT = 0.35; synth.play('squeak', 0.7, rnd(0.9, 1.2), this.group.getWorldPosition(_v4)); } }
    this.wheel.rotation.z = this.angle; this.setValue(this.angle > this.maxA * 0.5); setLamp(this.lampM, this.node.value); this.lbl.update(this.node.value);
  }
}
// coppia di tasti a fungo: verde = 1, rosso = 0
class ButtonPair extends Device {
  constructor(frame, pos, node, desc) {
    super(frame, pos, node); const g = this.group; this.caps = [];
    addMesh(g, rbox(0.32, 0.05, 0.16, 0.025), MAT.darkWood, 0, 0, 0);
    [[1, 0.075, 0x1fbf5a, '1'], [0, -0.075, 0xe02a2a, '0']].forEach(([v, x, col, txt]) => {
      addMesh(g, new THREE.CylinderGeometry(0.055, 0.06, 0.03, 24), MAT.gold, x, 0.04, 0);
      const capMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.25, emissive: col, emissiveIntensity: 0.15 });
      const cap = addMesh(g, new THREE.SphereGeometry(0.05, 24, 14, 0, TAU, 0, Math.PI / 2), capMat, x, 0.055, 0); cap.userData.base = 0.055;
      const t = new TextSprite(txt, { size: 0.045, w: 96, h: 96, bg: null, color: '#ffffff' }); t.sprite.position.set(x, 0.14, 0); g.add(t.sprite);
      const btn = { radius: 0.06, fine: true, wasInside: false, cool: 0, center: new V3(), cap, v, getCenter: () => cap.localToWorld(btn.center.set(0, 0.03, 0)), press: () => { if (!this.active() || btn.cool > 0) return false; this.caps.forEach(b => { b.cool = 0.3; }); cap.position.y = 0.035; synth.play('click', 0.8, v ? 1.2 : 0.9, btn.getCenter()); this.setValue(!!v); return true; }, click: () => btn.press() };
      cap.userData.target = btn; rayTargets.push(cap); pokeables.push(btn); this.caps.push(btn);
    });
    this.lampM = lamp(g, 0, 0.027, -0.058, 0.013, true); this.lbl = inputLabel(g, node, desc, 0, 0.27, 0);
  }
  update(dt) { for (const b of this.caps) { b.cool = Math.max(0, b.cool - dt); b.cap.position.y += (b.cap.userData.base - b.cap.position.y) * Math.min(1, dt * 8); b.cap.material.emissiveIntensity = (b.v === 1) === this.node.value ? 0.9 : 0.12; } setLamp(this.lampM, this.node.value); this.lbl.update(this.node.value); }
}
// interruttore a chiave: afferra la chiave e ruota il polso (o toccala per girarla)
class KeySwitch extends Device {
  constructor(frame, pos, node, desc) {
    super(frame, pos, node); const g = this.group; this.angle = node.value ? Math.PI / 2 : 0; this.auto = null;
    addMesh(g, rbox(0.17, 0.17, 0.04, 0.02), MAT.gold, 0, 0, 0); addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.02, 24), MAT.darkRed, 0, 0, 0.025, Math.PI / 2);
    for (const [a, txt] of [[0, '0'], [Math.PI / 2, '1']]) { const t = new TextSprite(txt, { size: 0.035, w: 64, h: 64, bg: null, color: a ? CSS_TRUE : CSS_FALSE }); t.sprite.position.set(Math.sin(a) * 0.065, Math.cos(a) * 0.065, 0.03); g.add(t.sprite); }
    this.key = new THREE.Group(); this.key.position.z = 0.03; g.add(this.key);
    addMesh(this.key, new THREE.CylinderGeometry(0.008, 0.008, 0.06, 10), MAT.silver, 0, 0, 0.02, Math.PI / 2);
    addMesh(this.key, new THREE.TorusGeometry(0.032, 0.01, 10, 24), MAT.gold, 0, 0.0, 0.065, 0, Math.PI / 2, Math.PI / 2);
    addMesh(this.key, rbox(0.02, 0.07, 0.02, 0.008), MAT.gold, 0, 0, 0.065);
    addMesh(this.key, new THREE.SphereGeometry(0.012, 10, 8), MAT.berry, 0, 0.035, 0.065);
    this.lampM = lamp(g, 0, -0.12, 0.02, 0.014); this.lbl = inputLabel(g, node, desc, 0, 0.21, 0.02);
    tagTargets(this.key, this); grabbables.push(this); this.wasTouch = false;
  }
  roll(I) { if (I.isMouse) return -I.pos.x * 12; this.group.getWorldQuaternion(_q2); _q2.invert().multiply(I.quat); _v4.set(1, 0, 0).applyQuaternion(_q2); return Math.atan2(_v4.y, _v4.x); }
  grabCenter(out) { return this.key.localToWorld(out.set(0, 0, 0.065)); }
  grabDist(p) { return this.grabCenter(_v4).distanceTo(p) - 0.04; }
  haloSize() { return 0.14; }
  onGrab(I) { if (!this.active()) return false; this.holder = I; this.r0 = this.roll(I); this.a0 = this.angle; this.auto = null; return true; }
  onHold(I, dt) { if (this.holder !== I) return; let d = this.roll(I) - this.r0; d = Math.atan2(Math.sin(d), Math.cos(d)); this.angle = clamp(this.a0 - d, 0, Math.PI / 2); if (this.grabCenter(_v5).distanceTo(I.pos) > 0.3) { this.onRelease(I); I.held = null; } }
  onRelease(I) { if (this.holder === I) { this.holder = null; this.lascia = I.i; this.auto = this.angle > Math.PI / 4 ? Math.PI / 2 : 0; } }
  click() { this.auto = this.node.value ? 0 : Math.PI / 2; }
  touch(touches) { if (this.holder || !this.active()) return; let any = false; const c = this.grabCenter(_v5); for (const t of this.libere(touches, c)) if (t.pos.distanceTo(c) < 0.045 + t.r) any = true; if (any && !this.wasTouch) this.click(); this.wasTouch = any; }
  update(dt) {
    if (!this.holder && this.auto !== null) { const d = this.auto - this.angle; this.angle += Math.sign(d) * Math.min(Math.abs(d), dt * 7); if (Math.abs(d) < 0.01) { this.angle = this.auto; this.auto = null; synth.play('keyturn', 0.7, 1, this.group.getWorldPosition(_v4)); } }
    this.key.rotation.z = -this.angle; this.setValue(this.angle > Math.PI / 4); setLamp(this.lampM, this.node.value); this.lbl.update(this.node.value);
  }
}
// leva a forma di bastoncino di zucchero (bistabile, verso di te = 1)
const LMAX = 0.6, LR = 0.16;
class CandyLever extends Device {
  constructor(frame, pos, node, desc) {
    super(frame, pos, node); const g = this.group; this.theta = node.value ? LMAX : -LMAX; this.w = 0; this.wasTouch = false;
    addMesh(g, rbox(0.12, 0.035, 0.16, 0.015), MAT.gold, 0, 0.017, 0); addMesh(g, rbox(0.02, 0.006, 0.12, 0.003), MAT.black, 0, 0.036, 0);
    this.pivot = new THREE.Group(); this.pivot.position.y = 0.035; g.add(this.pivot);
    addMesh(this.pivot, new THREE.CylinderGeometry(0.014, 0.016, LR, 14), MAT.candy, 0, LR / 2, 0);
    this.knobMat = gemma();
    addMesh(this.pivot, new THREE.SphereGeometry(0.036, 24, 16), this.knobMat, 0, LR, 0);
    for (const [z, txt, c] of [[0.06, '1', CSS_TRUE], [-0.06, '0', CSS_FALSE]]) { const t = new TextSprite(txt, { size: 0.03, w: 64, h: 64, bg: null, color: c }); t.sprite.position.set(0.075, 0.045, z); g.add(t.sprite); }
    this.lbl = inputLabel(g, node, desc, 0, 0.33, 0); tagTargets(this.pivot, this); grabbables.push(this);
  }
  knobLocal(out) { return out.set(0, 0.035 + LR * Math.cos(this.theta), LR * Math.sin(this.theta)); }
  grabCenter(out) { return this.group.localToWorld(this.knobLocal(out)); }
  grabDist(p) { return this.grabCenter(_v4).distanceTo(p) - 0.036; }
  haloSize() { return 0.11; }
  onGrab(I) { if (!this.active()) return false; this.holder = I; return true; }
  onHold(I, dt) { if (this.holder !== I) return; this.local(I.pos, _v4); const dy = _v4.y - 0.035, dz = _v4.z; const tgt = clamp(Math.atan2(dz, Math.max(0.02, dy)), -LMAX, LMAX), prev = this.theta; this.theta += (tgt - this.theta) * Math.min(1, dt * 20); this.w = (this.theta - prev) / Math.max(dt, 1e-3); if (Math.hypot(_v4.x, dy, dz) > 0.45) { this.onRelease(I); I.held = null; } }
  onRelease(I) { if (this.holder === I) { this.holder = null; this.lascia = I.i; } }
  click() { this.w = this.theta > 0 ? -9 : 9; }
  touch(touches) {
    if (this.holder || !this.active()) return; const L = this.libere(touches, this.grabCenter(_v1)), k = this.knobLocal(_v5); let any = false;
    for (const p of L) {
      this.local(p.pos, _v4); const d = _v4.distanceTo(k), R = 0.038 + p.r; if (d >= R) continue; any = true;
      const tx = 0, ty = -Math.sin(this.theta), tz = Math.cos(this.theta); const side = Math.sign((k.y - _v4.y) * ty + (k.z - _v4.z) * tz) || 1;
      this.theta += side * (R - d) / LR * 0.9; this.localVel(p.vel, _v3); const vt = _v3.y * ty + _v3.z * tz; if (side * vt > 0) this.w = side * Math.max(Math.abs(this.w), Math.abs(vt) / LR);
      if (!this.wasTouch) { const sp = _v3.length(); if (sp > 0.15 && Math.abs(vt) < 0.35 * sp) this.click(); }
    }
    this.wasTouch = any;
  }
  update(dt) {
    if (!this.holder) { const s = Math.sign(this.theta) || 1; this.w += s * 30 * dt; this.w *= Math.exp(-3 * dt); this.theta += this.w * dt; }
    if (this.theta > LMAX) { if (this.w > 1.5) synth.play('relay', 0.5, 1, this.grabCenter(_v4)); this.theta = LMAX; this.w = -this.w * 0.25; }
    if (this.theta < -LMAX) { if (this.w < -1.5) synth.play('relay', 0.5, 1, this.grabCenter(_v4)); this.theta = -LMAX; this.w = -this.w * 0.25; }
    this.pivot.rotation.x = this.theta; this.setValue(this.theta > 0); setGemma(this.knobMat, this.node.value, 0.5); this.lbl.update(this.node.value);
  }
}
// grande pulsante a scatto: premi una volta = 1, premi ancora = 0
class ToggleButton extends Device {
  constructor(frame, pos, node, desc) {
    super(frame, pos, node); const g = this.group;
    addMesh(g, new THREE.CylinderGeometry(0.085, 0.095, 0.05, 28), MAT.gold, 0, 0.025, 0);
    this.capMat = gemma(); this.cap = addMesh(g, CUPOLA, this.capMat, 0, 0.075, 0); { const l = addMesh(this.cap, new THREE.PlaneGeometry(0.066, 0.066), letteraMat(node.id), 0, 0.0425, 0, -Math.PI / 2); l.raycast = () => {}; }
    this.lbl = inputLabel(g, node, desc, 0, 0.27, 0);
    this.btn = { radius: 0.075, wasInside: false, cool: 0, center: new V3(), getCenter: () => this.cap.localToWorld(this.btn.center.set(0, 0.03, 0)), press: () => { if (!this.active() || this.btn.cool > 0) return false; this.btn.cool = 0.35; synth.play('click', 0.8, 1, this.btn.getCenter()); this.setValue(!this.node.value); return true; }, click: () => this.btn.press() };
    this.cap.userData.target = this.btn; rayTargets.push(this.cap); pokeables.push(this.btn);
  }
  update(dt) { this.btn.cool = Math.max(0, this.btn.cool - dt); const ty = this.node.value ? 0.06 : 0.078; this.cap.position.y += (ty - this.cap.position.y) * Math.min(1, dt * 12); setGemma(this.capMat, this.node.value, 0.4); this.lbl.update(this.node.value); }
}
// giocattolo a molla che si accende e si spegne con un tocco (tamburo, trombetta)
class ToyInput extends Device {
  constructor(frame, pos, node, desc, build) {
    super(frame, pos, node); this.body = new THREE.Group(); this.group.add(this.body); addMesh(this.group, new THREE.CylinderGeometry(0.115, 0.13, 0.03, 40), MAT.darkWood, 0, 0.015, 0); addMesh(this.group, new THREE.TorusGeometry(0.122, 0.006, 8, 48), MAT.gold, 0, 0.03, 0, Math.PI / 2); this.anim = build(this.body); this.lampM = lamp(this.group, 0, 0.022, 0.13, 0.011); this.lbl = inputLabel(this.group, node, desc, 0, 0.4, 0); this.t = 0; this.k = 0;
    this.btn = { radius: 0.105, wasInside: false, cool: 0, center: new V3(), getCenter: () => this.group.localToWorld(this.btn.center.set(0, 0.115, 0)), press: () => { if (!this.active() || this.btn.cool > 0) return false; this.btn.cool = 0.45; this.setValue(!this.node.value); return true; }, click: () => this.btn.press() };
    { const h = addMesh(this.group, new THREE.CylinderGeometry(0.125, 0.125, 0.28, 16), new THREE.MeshBasicMaterial({ visible: false }), 0, 0.14, 0); tagTargets(h, this.btn); } // zona sensibile comoda per mouse e raggio
    tagTargets(this.body, this.btn); pokeables.push(this.btn);
  }
  update(dt) { this.btn.cool = Math.max(0, this.btn.cool - dt); this.k += ((this.node.value ? 1 : 0) - this.k) * Math.min(1, dt * 7); this.t += dt * this.k; this.anim(this.t, this.k); this.body.scale.setScalar(1 + 0.12 * Math.max(0, this.btn.cool - 0.25)); setLamp(this.lampM, this.node.value); this.lbl.update(this.node.value); }
}
// sacco che vale 1 quando dentro c'è un pacco: si riempie e si svuota con le mani
class SackInput extends Device {
  constructor(frame, pos, node, desc, mat, giftHome, giftIdx) {
    super(frame, pos, node); const g = this.group, H = 0.8; this.locked = false; this.item = null; this.auto = null;
    const sg = latheS([[0.001, 0], [0.2, 0.01], [0.235, 0.2], [0.21, 0.5], [0.165, 0.68], [0.18, 0.74], [0.2, 0.8]], 64, 60); crease(sg, 0.03, 5, 9); const m = mat.clone(); m.userData = {}; patch(m, mat.userData.fx); m.side = THREE.DoubleSide; addMesh(g, sg, m); addMesh(g, new THREE.TorusGeometry(0.17, 0.012, 10, 48), MAT.gold, 0, 0.68, 0, Math.PI / 2);
    this.lampM = lamp(g, 0, 0.6, 0.2, 0.017); this.lbl = inputLabel(g, node, desc, 0, 1.18, 0); this.slot = new V3(); this.H = H; frame.updateMatrixWorld(true); g.updateMatrixWorld(true); g.localToWorld(this.slot.set(0, H + 0.015, 0));
    this.gift = new Prop({ name: 'Pacco', kind: 'pacco', noPush: true, mesh: giftBox(0.15, 0.135, 0.15, giftIdx, giftIdx + 1), half: [0.075, 0.0675, 0.075], mass: 0.25, sound: 'soft', area: 'factory', respawn: 3, home: { pos: giftHome, quat: frame.getWorldQuaternion(new Q()) } }); this.gift.onClick = p => { if (p.state === 'socket') p.respawnHome(true); else this.put(p); };
    SACKS.push(this);
  }
  put(p) { if (this.item || p.socketOwner && p.state === 'socket') return; if (p.holder) { p.holder.held = null; p.holder = null; } p.state = 'socket'; p.socketOwner = this; const b = p.body; b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.velocity.setZero(); b.angularVelocity.setZero(); this.item = p; this.dropT = 0; this.near = null; synth.play('tonfo', 0.7, 1, this.slot); }
  detach(p) { if (this.item !== p) return; this.item = null; this.near = p; p.state = 'free'; p.makeDynamic(); }
  sync() { if (this.node.value && !this.item) { this.put(this.gift.state === 'socket' ? SACKS.find(s => s !== this && !s.item).gift : this.gift); } else if (!this.node.value && this.item) { const p = this.item; p.respawnHome(false); this.near = null; } }
  update(dt) {
    if (this.active()) for (const s of SACKS) { const p = s.gift; if ((p.state !== 'free' && p.state !== 'held') || this.item) continue; const b = p.body.position, dx = b.x - this.slot.x, dz = b.z - this.slot.z, d = Math.hypot(dx, dz), dy = b.y - this.slot.y; if (this.near === p) { if (d > 0.24 || dy > 0.3) this.near = null; continue; } if (d < 0.17 && dy < 0.2 && dy > -0.3 && !(p.state === 'held' && dy > 0.12)) { this.put(p); break; } }
    if (this.item) { this.dropT = Math.min(1, this.dropT + dt * 5); const b = this.item.body; b.position.set(this.slot.x, this.slot.y + 0.12 * (1 - this.dropT), this.slot.z); b.velocity.setZero(); }
    this.setValue(!!this.item); setLamp(this.lampM, this.node.value); this.lbl.update(this.node.value);
  }
}
const SACKS = [];
// simboli delle porte logiche (forma normalizzata ANSI)
function gateShapes(type) {
  const bubble = x => { const c = new THREE.Shape(); c.absarc(x, 0, 0.012, 0, TAU, false); return c; };
  const andS = () => { const s = new THREE.Shape(); s.moveTo(-0.05, -0.045); s.lineTo(0.005, -0.045); s.absarc(0.005, 0, 0.045, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-0.05, 0.045); s.lineTo(-0.05, -0.045); return s; };
  const orS = (dx = 0) => { const s = new THREE.Shape(); s.moveTo(-0.05 + dx, -0.045); s.quadraticCurveTo(0.02 + dx, -0.045, 0.055 + dx, 0); s.quadraticCurveTo(0.02 + dx, 0.045, -0.05 + dx, 0.045); s.quadraticCurveTo(-0.025 + dx, 0, -0.05 + dx, -0.045); return s; };
  const xorArc = () => { const s = new THREE.Shape(); s.moveTo(-0.062, -0.045); s.quadraticCurveTo(-0.037, 0, -0.062, 0.045); s.lineTo(-0.071, 0.045); s.quadraticCurveTo(-0.046, 0, -0.071, -0.045); s.lineTo(-0.062, -0.045); return s; };
  switch (type) {
    case 'AND': return [andS()]; case 'NAND': return [andS(), bubble(0.063)]; case 'OR': return [orS()]; case 'NOR': return [orS(), bubble(0.068)];
    case 'XOR': return [orS(0.006), xorArc()]; case 'XNOR': return [orS(0.006), xorArc(), bubble(0.074)];
    case 'NOT': { const s = new THREE.Shape(); s.moveTo(-0.04, -0.042); s.lineTo(0.035, 0); s.lineTo(-0.04, 0.042); s.lineTo(-0.04, -0.042); return [s, bubble(0.048)]; }
  }
  const r = new THREE.Shape(); r.absarc(0, 0, 0.05, 0, TAU, false); const h = new THREE.Path(); h.absarc(0, 0, 0.038, 0, TAU, true); r.holes.push(h); return [r];
}
const _gateGeoCache = {};
function gateGeoFlat(type) { if (_gateGeoCache[type]) return _gateGeoCache[type]; const g = new THREE.ExtrudeGeometry(gateShapes(type), { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.002, bevelSegments: 2, curveSegments: 12 }); g.translate(0, 0, -0.006); _gateGeoCache[type] = g; return g; }
function drawGateSymbol(g, type, cx, cy, sc, color, fill = 'rgba(255,255,255,0.08)') {
  g.save(); g.translate(cx, cy); g.scale(sc, -sc); g.lineWidth = 0.006; g.strokeStyle = color; g.fillStyle = fill;
  for (const s of gateShapes(type)) { const pts = s.getPoints(24); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.closePath(); g.fill(); g.stroke(); }
  g.restore();
}
