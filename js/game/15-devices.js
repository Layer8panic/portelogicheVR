'use strict';
/* =========================================================
   DISPOSITIVI DI INGRESSO: rubinetti, tasti 1/0, chiavi,
   leve di zucchero, pulsanti, tasti di pianoforte, spinotti
   ========================================================= */
function lamp(parent, x, y, z, r = 0.03) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: COL_FALSE, emissiveIntensity: 1.6, toneMapped: false })); m.position.set(x, y, z); parent.add(m); return m; }
function setLamp(m, v) { m.material.emissive.setHex(v ? COL_TRUE : COL_FALSE); }
function inputLabel(parent, node, desc, x, y, z) {
  const a = new TextSprite(node.id, { size: 0.07, w: 128, h: 128 }); a.sprite.position.set(x, y, z); parent.add(a.sprite);
  const d = new TextSprite(desc, { size: 0.035, w: 640, h: 96, color: '#ffe8c0' }); d.sprite.position.set(x, y - 0.065, z); parent.add(d.sprite);
  return { a, d, update(v) { a.set(`${node.id} = ${v ? 1 : 0}`, v ? CSS_TRUE : CSS_FALSE); } };
}
class TextSprite {
  constructor(text, { size = 0.06, color = '#ffffff', bg = 'rgba(40,12,14,0.9)', w = 256, h = 128 } = {}) {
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
  setValue(v) { if (v !== this.node.value) { this.node.value = v; this.group.getWorldPosition(_v4); synth.play('relay', 0.6, 1, _v4); synth.play(v ? 'on' : 'off', 0.4, 1, _v4); if (this.holder) hapticPulse(this.holder.i, 0.6, 40); } }
}
// rubinetto a ruota: si gira con la mano (o con un dito, come una manovella)
class ValveInput extends Device {
  constructor(frame, pos, node, desc, color = 0xc8202c) {
    super(frame, pos, node); this.maxA = Math.PI * 1.5; this.angle = node.value ? this.maxA : 0; this.vel = 0; this.auto = null; this.R = 0.11;
    const g = this.group;
    addMesh(g, new THREE.CylinderGeometry(0.035, 0.035, 0.12, 14), MAT.brass, 0, 0, -0.03, Math.PI / 2);
    this.wheel = new THREE.Group(); this.wheel.position.z = 0.05; g.add(this.wheel);
    addMesh(this.wheel, new THREE.TorusGeometry(this.R, 0.017, 12, 40), new THREE.MeshStandardMaterial({ map: TEX.candy, roughness: 0.3, color }));
    for (let k = 0; k < 4; k++) addMesh(this.wheel, new THREE.CylinderGeometry(0.009, 0.009, this.R * 2, 8), MAT.brass, 0, 0, 0, 0, 0, k * Math.PI / 4 * 2 / 2 + k * Math.PI / 4);
    addMesh(this.wheel, new THREE.SphereGeometry(0.03, 14, 10), MAT.gold);
    addMesh(this.wheel, new THREE.SphereGeometry(0.022, 10, 8), MAT.gold, this.R, 0, 0.02);
    this.lampM = lamp(g, 0, -0.17, 0.02); this.lbl = inputLabel(g, node, desc, 0, 0.27, 0.02);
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
  onRelease(I) { if (this.holder === I) this.holder = null; }
  click() { this.auto = this.node.value ? 0 : this.maxA; synth.play('squeak', 0.6, 1, this.group.getWorldPosition(new V3())); }
  touch(touches) {
    if (this.holder || !this.active()) return;
    for (const t of touches) { this.local(t.pos, _v4); const r = Math.hypot(_v4.x, _v4.y); if (Math.abs(r - this.R) < 0.035 && Math.abs(_v4.z - 0.05) < 0.05 && r > 0.02) { this.localVel(t.vel, _v5); const vt = (-_v4.y * _v5.x + _v4.x * _v5.y) / r; if (Math.abs(vt) > 0.05) { this.vel = vt / this.R; this.auto = null; } } }
  }
  update(dt) {
    if (!this.holder) { if (this.auto !== null) { const d = this.auto - this.angle; this.angle += Math.sign(d) * Math.min(Math.abs(d), dt * 6); if (Math.abs(d) < 0.01) this.auto = null; } else { this.angle = clamp(this.angle + this.vel * dt, 0, this.maxA); this.vel *= Math.exp(-4 * dt); } }
    if (Math.abs(this.vel) > 1.5) { this.sqT = (this.sqT || 0) - dt; if (this.sqT <= 0) { this.sqT = 0.35; synth.play('squeak', 0.35, rnd(0.9, 1.2), this.group.getWorldPosition(_v4)); } }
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
      const btn = { radius: 0.06, wasInside: false, cool: 0, center: new V3(), cap, v, getCenter: () => cap.localToWorld(btn.center.set(0, 0.03, 0)), press: () => { if (!this.active() || btn.cool > 0) return false; btn.cool = 0.3; cap.position.y = 0.035; synth.play('click', 0.8, v ? 1.2 : 0.9, btn.getCenter()); this.setValue(!!v); return true; }, click: () => btn.press() };
      cap.userData.target = btn; rayTargets.push(cap); pokeables.push(btn); this.caps.push(btn);
    });
    this.lampM = lamp(g, 0, 0.05, -0.065, 0.022); this.lbl = inputLabel(g, node, desc, 0, 0.27, 0);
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
    this.lampM = lamp(g, 0, -0.12, 0.02); this.lbl = inputLabel(g, node, desc, 0, 0.21, 0.02);
    tagTargets(this.key, this); grabbables.push(this); this.wasTouch = false;
  }
  roll(I) { if (I.isMouse) return -I.pos.x * 12; this.group.getWorldQuaternion(_q2); _q2.invert().multiply(I.quat); _v4.set(1, 0, 0).applyQuaternion(_q2); return Math.atan2(_v4.y, _v4.x); }
  grabCenter(out) { return this.key.localToWorld(out.set(0, 0, 0.065)); }
  grabDist(p) { return this.grabCenter(_v4).distanceTo(p) - 0.04; }
  haloSize() { return 0.14; }
  onGrab(I) { if (!this.active()) return false; this.holder = I; this.r0 = this.roll(I); this.a0 = this.angle; this.auto = null; return true; }
  onHold(I, dt) { if (this.holder !== I) return; let d = this.roll(I) - this.r0; d = Math.atan2(Math.sin(d), Math.cos(d)); this.angle = clamp(this.a0 - d, 0, Math.PI / 2); if (this.grabCenter(_v5).distanceTo(I.pos) > 0.3) { this.onRelease(I); I.held = null; } }
  onRelease(I) { if (this.holder === I) { this.holder = null; this.auto = this.angle > Math.PI / 4 ? Math.PI / 2 : 0; } }
  click() { this.auto = this.node.value ? 0 : Math.PI / 2; }
  touch(touches) { if (this.holder || !this.active()) return; let any = false; const c = this.grabCenter(_v5); for (const t of touches) if (t.pos.distanceTo(c) < 0.045 + t.r) any = true; if (any && !this.wasTouch) this.click(); this.wasTouch = any; }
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
    this.knobMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: COL_FALSE, emissiveIntensity: 1.4, toneMapped: false });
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
  onRelease(I) { if (this.holder === I) this.holder = null; }
  click() { this.w = this.theta > 0 ? -9 : 9; }
  touch(touches) {
    if (this.holder || !this.active()) return; const k = this.knobLocal(_v5); let any = false;
    for (const p of touches) {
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
    this.pivot.rotation.x = this.theta; this.setValue(this.theta > 0); this.knobMat.emissive.setHex(this.node.value ? COL_TRUE : COL_FALSE); this.lbl.update(this.node.value);
  }
}
// grande pulsante a scatto: premi una volta = 1, premi ancora = 0
class ToggleButton extends Device {
  constructor(frame, pos, node, desc) {
    super(frame, pos, node); const g = this.group;
    addMesh(g, new THREE.CylinderGeometry(0.085, 0.095, 0.05, 28), MAT.gold, 0, 0.025, 0);
    this.capMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: COL_FALSE, emissiveIntensity: 1.3, toneMapped: false });
    this.cap = addMesh(g, new THREE.CylinderGeometry(0.07, 0.072, 0.05, 28), this.capMat, 0, 0.075, 0);
    this.lbl = inputLabel(g, node, desc, 0, 0.27, 0);
    this.btn = { radius: 0.075, wasInside: false, cool: 0, center: new V3(), getCenter: () => this.cap.localToWorld(this.btn.center.set(0, 0.03, 0)), press: () => { if (!this.active() || this.btn.cool > 0) return false; this.btn.cool = 0.35; synth.play('click', 0.8, 1, this.btn.getCenter()); this.setValue(!this.node.value); return true; }, click: () => this.btn.press() };
    this.cap.userData.target = this.btn; rayTargets.push(this.cap); pokeables.push(this.btn);
  }
  update(dt) { this.btn.cool = Math.max(0, this.btn.cool - dt); const ty = this.node.value ? 0.06 : 0.078; this.cap.position.y += (ty - this.cap.position.y) * Math.min(1, dt * 12); this.capMat.emissive.setHex(this.node.value ? COL_TRUE : COL_FALSE); this.lbl.update(this.node.value); }
}
// nota di pianoforte: armoniche intere con decadimento più rapido per quelle alte e leggera stonatura delle corde
function pianoNote(f, t, vel = 0.5, pos = null) {
  const ctx = synth.ctx; if (!ctx || !synth.enabled) return; const out = ctx.createGain(); out.gain.value = vel;
  if (pos) { const p = synth.panner(pos, 1.2); out.connect(p); p.connect(synth.master); } else out.connect(synth.master);
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(9000, f * 9), t); lp.frequency.exponentialRampToValueAtTime(Math.max(400, f * 2), t + 1.4); lp.connect(out);
  [[1, 1, 2.2], [2, 0.42, 1.4], [3, 0.2, 0.9], [4, 0.12, 0.6], [5, 0.06, 0.4]].forEach(([h, a, d]) => {
    for (const det of [-0.6, 0.6]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * h * (1 + det / 1200 * h); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a * 0.5, t + 0.004); g.gain.exponentialRampToValueAtTime(a * 0.18, t + 0.12); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(lp); o.start(t); o.stop(t + d + 0.05); }
  });
}
// tasto gigante del pianoforte giocattolo (resta abbassato quando vale 1)
class PianoKey extends Device {
  constructor(frame, pos, node, desc, freq) {
    super(frame, pos, node); const g = this.group; this.freq = freq;
    this.pivot = new THREE.Group(); this.pivot.position.z = -0.24; g.add(this.pivot);
    addMesh(this.pivot, rbox(0.17, 0.07, 0.5, 0.025), std(0xfffaf0, 0.25), 0, 0, 0.24);
    this.stripe = addMesh(this.pivot, rbox(0.15, 0.012, 0.06, 0.005), new THREE.MeshStandardMaterial({ color: 0x111111, emissive: COL_FALSE, emissiveIntensity: 1.4, toneMapped: false }), 0, 0.037, 0.42);
    const t = new TextSprite(node.id, { size: 0.07, w: 96, h: 96, bg: null, color: '#7a1218' }); t.sprite.position.set(0, 0.08, 0.3); this.pivot.add(t.sprite);
    this.lbl = inputLabel(g, node, desc, 0, 0.3, -0.05);
    this.btn = { radius: 0.09, wasInside: false, cool: 0, center: new V3(), getCenter: () => this.pivot.localToWorld(this.btn.center.set(0, 0.06, 0.38)), press: () => { if (!this.active() || this.btn.cool > 0) return false; this.btn.cool = 0.35; this.play(); this.setValue(!this.node.value); return true; }, click: () => this.btn.press() };
    tagTargets(this.pivot, this.btn); pokeables.push(this.btn);
  }
  play() { if (!synth.ctx) return; pianoNote(this.freq, synth.ctx.currentTime + 0.005, 0.5, this.btn.getCenter()); synth.play('thud', 0.15, 1.6, this.btn.getCenter()); }
  update(dt) { this.btn.cool = Math.max(0, this.btn.cool - dt); const ta = this.node.value ? 0.09 : 0; this.pivot.rotation.x += (ta - this.pivot.rotation.x) * Math.min(1, dt * 14); this.stripe.material.emissive.setHex(this.node.value ? COL_TRUE : COL_FALSE); this.lbl.update(this.node.value); }
}
// cavo con spinotto (corda simulata a punti) e pannello a prese
class Rope {
  constructor(anchor, n = 18, len = 1.1, color = 0x1a1a1e) { this.anchor = anchor.clone(); this.n = n; this.seg = len / (n - 1); this.p = []; this.o = []; for (let i = 0; i < n; i++) { const v = anchor.clone(); v.y -= i * this.seg * 0.5; this.p.push(v); this.o.push(v.clone()); } this.mat = std(color, 0.4); this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.mesh.frustumCulled = false; this.mesh.userData.noRay = true; scene.add(this.mesh); }
  update(dt, end) {
    const g = -9.8 * dt * dt;
    for (let i = 1; i < this.n - 1; i++) { const p = this.p[i], o = this.o[i]; const vx = (p.x - o.x) * 0.97, vy = (p.y - o.y) * 0.97, vz = (p.z - o.z) * 0.97; o.copy(p); p.x += vx; p.y += vy + g; p.z += vz; if (p.y < 0.01) p.y = 0.01; }
    this.p[0].copy(this.anchor); this.p[this.n - 1].copy(end);
    for (let it = 0; it < 12; it++) for (let i = 0; i < this.n - 1; i++) {
      const a = this.p[i], b = this.p[i + 1], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-6, diff = (d - this.seg) / d;
      if (d < this.seg) continue;
      const wa = i === 0 ? 0 : 0.5, wb = i + 1 === this.n - 1 ? 0 : 0.5, s = wa + wb || 1;
      a.x += dx * diff * wa / s; a.y += dy * diff * wa / s; a.z += dz * diff * wa / s; b.x -= dx * diff * wb / s; b.y -= dy * diff * wb / s; b.z -= dz * diff * wb / s;
    }
    this.mesh.geometry.dispose(); this.mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(this.p), this.n * 2, 0.011, 6, false);
  }
}
class PlugPanel {
  constructor(frame, pos, node, station) {
    this.node = node; this.station = station; this.locked = false; this.plugged = null; this.ejectT = 0; this.group = new THREE.Group(); this.group.position.copy(pos); frame.add(this.group);
    const g = this.group; addMesh(g, rbox(0.62, 0.36, 0.05, 0.03), MAT.darkWood, 0, 0, 0); addMesh(g, rbox(0.66, 0.4, 0.03, 0.03), MAT.gold, 0, 0, -0.02);
    const title = new TextSprite('Infila lo spinotto rosso nella porta giusta', { size: 0.035, w: 768, h: 96, color: '#ffe08a' }); title.sprite.position.set(0, 0.23, 0.04); g.add(title.sprite);
    this.sockets = ['AND', 'OR', 'XOR', 'XNOR', 'NAND'].map((type, k) => {
      const x = -0.24 + k * 0.12, s = { type, local: new V3(x, 0.03, 0.035), world: new V3() };
      addMesh(g, new THREE.CylinderGeometry(0.026, 0.026, 0.02, 20), MAT.black, x, 0.03, 0.03, Math.PI / 2);
      addMesh(g, new THREE.TorusGeometry(0.03, 0.006, 8, 20), MAT.gold, x, 0.03, 0.04);
      const sym = new THREE.Mesh(gateGeoFlat(type), new THREE.MeshStandardMaterial({ color: 0xffe08a, emissive: 0x6a4a10, emissiveIntensity: 0.6 })); sym.position.set(x, -0.08, 0.035); sym.scale.setScalar(0.42); g.add(sym);
      const t = new TextSprite(type, { size: 0.028, w: 160, h: 64, bg: null, color: '#fff4e0' }); t.sprite.position.set(x, -0.135, 0.04); g.add(t.sprite);
      const hit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.03), new THREE.MeshBasicMaterial({ visible: false })); hit.position.set(x, 0.03, 0.04); g.add(hit);
      hit.userData.target = { click: () => { if (this.plug && !this.locked) this.insert(this.plug, s); } }; rayTargets.push(hit);
      return s;
    });
    this.anchorLocal = new V3(-0.36, -0.12, 0.03); addMesh(g, new THREE.CylinderGeometry(0.02, 0.02, 0.04, 14), MAT.red, -0.36, -0.12, 0.03, Math.PI / 2);
    this.okLamp = lamp(g, 0.34, 0.12, 0.04, 0.025);
  }
  init() {
    this.group.updateMatrixWorld(true); for (const s of this.sockets) this.group.localToWorld(s.world.copy(s.local));
    const anchor = this.group.localToWorld(this.anchorLocal.clone()); this.rope = new Rope(anchor, 18, 1.0, 0xc8202c);
    const m = new THREE.Group(); this.plugMat = new THREE.MeshStandardMaterial({ color: 0xc8202c, roughness: 0.4, emissive: 0xff3030, emissiveIntensity: 0.6 }); addMesh(m, new THREE.CylinderGeometry(0.022, 0.022, 0.08, 16), this.plugMat, 0, 0, 0, Math.PI / 2); addMesh(m, new THREE.CylinderGeometry(0.006, 0.006, 0.05, 8), MAT.silver, 0, 0, -0.055, Math.PI / 2);
    const home = this.homeWorld ? this.homeWorld.clone() : this.group.localToWorld(new V3(-0.2, -0.19, 0.24)); this.homePos = home.clone();
    this.plug = new Prop({ name: 'Spinotto', kind: 'plug', mesh: m, half: [0.02, 0.02, 0.055], mass: 0.1, sound: 'plastic', area: 'factory', home: { pos: home, quat: this.group.getWorldQuaternion(new Q()) }, respawn: 3 });
    this.plug.socketOwner = this; this.anchorW = anchor;
  }
  insert(plug, s) {
    if (this.plugged || this.locked) return; if (plug.holder) { plug.holder.held = null; plug.holder = null; }
    plug.state = 'socket'; const b = plug.body; b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.velocity.setZero(); b.angularVelocity.setZero();
    const q = this.group.getWorldQuaternion(new Q()); b.position.set(s.world.x, s.world.y, s.world.z); _v4.set(0, 0, 0.04).applyQuaternion(q); b.position.x += _v4.x; b.position.y += _v4.y; b.position.z += _v4.z; b.quaternion.set(q.x, q.y, q.z, q.w);
    this.plugged = s; this.node.chipType = s.type; synth.play('plug', 1, 1, s.world);
    if (this.station.checkTarget()) { this.locked = true; setLamp(this.okLamp, true); synth.play('magic', 0.6, 1, s.world); if (this.station.onLock) this.station.onLock(); }
    else if (this.keepWrong) { synth.play('spark', 0.5, 1.3, s.world); this.station.msg = [`Porta ${s.type}: confronta le due lampade e la colonna OK`, CSS_WAIT]; if (this.station.onWrong) this.station.onWrong(s.type); }
    else { synth.play('spark', 0.9, 1, s.world); setTimeout(() => synth.play('error', 0.7, 1, s.world), 300); this.ejectT = 1.4; this.station.msg = ['✗ Porta sbagliata: guarda la colonna OK', CSS_FALSE]; if (this.station.onWrong) this.station.onWrong(s.type); }
  }
  detach(plug) { if (!this.plugged) return; this.plugged = null; this.node.chipType = null; this.ejectT = 0; plug.state = 'free'; plug.makeDynamic(); }
  update(dt) {
    if (!this.plug) return; const p = this.plug;
    if (this.ejectT > 0) { this.ejectT -= dt; if (this.ejectT <= 0 && this.plugged) { this.detach(p); p.grabCool = 0.6; const q = this.group.getWorldQuaternion(_q2); _v4.set(0, 1.2, 1.4).applyQuaternion(q); p.body.velocity.set(_v4.x, _v4.y, _v4.z); synth.play('pop', 0.8, 1, p.mesh.position); this.station.msg = ['Prova un\'altra porta!', CSS_WAIT]; } }
    if (!this.plugged && !this.locked && (p.state === 'free' || p.state === 'held') && p.grabCool <= 0) { _v4.set(p.body.position.x, p.body.position.y, p.body.position.z); let best = null, bd = 0.065; for (const s of this.sockets) { const d = _v4.distanceTo(s.world); if (d < bd) { bd = d; best = s; } } if (best) this.insert(p, best); }
    // la corda limita la distanza dello spinotto
    const b = p.body, dx = b.position.x - this.anchorW.x, dy = b.position.y - this.anchorW.y, dz = b.position.z - this.anchorW.z, d = Math.hypot(dx, dy, dz), L = 1.05;
    if (d > L && p.state !== 'socket') { const k = L / d; b.position.set(this.anchorW.x + dx * k, this.anchorW.y + dy * k, this.anchorW.z + dz * k); const vr = (b.velocity.x * dx + b.velocity.y * dy + b.velocity.z * dz) / d; if (vr > 0) { b.velocity.x -= vr * dx / d; b.velocity.y -= vr * dy / d; b.velocity.z -= vr * dz / d; } }
    this.plugMat.emissiveIntensity = this.plugged ? 0.15 : 0.5 + 0.5 * Math.sin(performance.now() / 180);
    p.mesh.localToWorld(_v5.set(0, 0, 0.035)); this.rope.update(dt, _v5);
    setLamp(this.okLamp, this.locked);
  }
  reset() { this.locked = false; if (this.plugged) this.detach(this.plug); this.plug.respawnHome(false); }
}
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
