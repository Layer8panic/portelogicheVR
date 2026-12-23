'use strict';
/* =========================================================
   LE 7 STAZIONI: macchine con meccanismi diversi
   ========================================================= */
const stations = [], CARD_MAT = patch(std(0xa87d50, 0.9), { detail: TEX.d_stone, ds: 5, dc: 0.4, dn: 0.2 });
class Station {
  constructor(idx) {
    const C = this.cfg = STATIONS_CFG[idx]; this.idx = idx; const th = C.ang * Math.PI / 180;
    this.yaw = Math.atan2(-Math.cos(th), -Math.sin(th));
    this.frame = new THREE.Group(); this.frame.position.set(Math.cos(th) * 6.6, 0, -40 + Math.sin(th) * 6.6); this.frame.rotation.y = this.yaw; factoryGroup.add(this.frame); this.frame.updateMatrixWorld(true);
    this.dyn = new THREE.Group(); this.dyn.userData.dynamic = true; this.frame.add(this.dyn);
    this.names = Object.keys(C.inputs); this.inputs = {}; this.names.forEach(n => { this.inputs[n] = new InputNode(n, C.inputs[n]); });
    this.root = C.build(this.inputs); this.output = new OutputNode(this.root);
    this.solved = false; this.holdT = 0; this.quickT = 0; this.run = 0; this.msg = null; this.devs = [];
    this.elfLocal = new V3(-1.0, 0, -0.5); this.compLocal = [new V3(1.0, 0, -0.5), new V3(-1.5, 0, -0.85)]; this.boardPose = { pos: new V3(0, 2.6, -3.1), ry: 0 };
    STATIC_FOOT.on = true; STATIC_FOOT.list = []; BUILDERS[C.key](this); STATIC_FOOT.on = false;
    this.frame.updateMatrixWorld(true);
    for (const b of STATIC_FOOT.list) NAV.factory.push({ obb: true, ...b });
    if (C.key === 'gate') { const p = this.L(0, 0, -3.35); NAV.factory.push({ obb: true, cx: p.x, cz: p.z, hx: 1.95, hz: 0.2, yaw: this.yaw }); }
    stations.push(this);
  }
  L(x, y, z) { return this.frame.localToWorld(new V3(x, y, z)); }
  pose(kind = 'work') { const p = this.L(0, 0, kind === 'wide' ? 1.0 : 0.12); return { x: p.x, z: p.z, yaw: this.yaw }; }
  dev(d) { d.group.userData.dynamic = true; this.devs.push(d); return d; }
  truthRows() {
    const N = this.names.length, save = this.names.map(n => this.inputs[n].value), rows = [];
    for (let k = 0; k < (1 << N); k++) { const obj = {}; const bits = this.names.map((n, j) => { const b = (k >> (N - 1 - j)) & 1; this.inputs[n].value = !!b; obj[n] = !!b; return b; }); rows.push({ bits, y: this.output.evaluate(), tgt: this.cfg.target ? this.cfg.target(obj) : null }); }
    this.names.forEach((n, j) => { this.inputs[n].value = save[j]; }); this.output.evaluate(); return rows;
  }
  checkTarget() { return this.truthRows().every(r => r.y === r.tgt); }
  reset() {
    this.solved = false; this.holdT = 0; this.quickT = 0; this.msg = null; this.run = 0;
    this.names.forEach(n => { this.inputs[n].value = !!this.cfg.inputs[n]; }); this.devs.forEach(d => d.sync && d.sync());
    if (this.onReset) this.onReset();
  }
  setSolved() { this.solved = true; if (this.onSolvedQuiet) this.onSolvedQuiet(); }
  update(dt, t, active, focus = true) { if (!focus) { this.acc = (this.acc || 0) + dt; if (this.acc < 0.066) return; dt = this.acc; } this.acc = 0; if (this.preEval) this.preEval(); this.output.evaluate(); const tgt = this.solved || this.output.value ? 1 : 0; this.run += (tgt - this.run) * Math.min(1, dt * 1.5); if (active && this.fx) this.fx(dt, t); }
}
ValveInput.prototype.sync = function () { this.angle = this.node.value ? this.maxA : 0; this.auto = null; this.vel = 0; };
KeySwitch.prototype.sync = function () { this.angle = this.node.value ? Math.PI / 2 : 0; this.auto = null; };
CandyLever.prototype.sync = function () { this.theta = this.node.value ? LMAX : -LMAX; this.w = 0; };
function consoleDesk(st, w = 1.3, z = -0.62) {
  const F = st.frame; addMesh(F, rbox(w, 0.86, 0.44, 0.08), MAT.red, 0, 0.43, z); addMesh(F, rbox(w + 0.06, 0.05, 0.5, 0.025), MAT.gold, 0, 0.865, z);
  addMesh(F, rbox(w - 0.1, 0.5, 0.02, 0.01), MAT.candyM, 0, 0.43, z + 0.222); addStaticLocal(F, 0, 0.44, z, w / 2, 0.44, 0.22);
}
function sparkBurst(pos, n = 18, color = 0xffe08a) { for (let k = 0; k < n; k++) bursts.spawn(pos, new V3(rnd(-1.2, 1.2), rnd(0.8, 2.6), rnd(-1.2, 1.2)), color); }
const bursts = { pool: [], i: 0 };
{ const mat = new THREE.SpriteMaterial({ map: TEX.sparkle, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }); for (let k = 0; k < 120; k++) { const s = new THREE.Sprite(mat.clone()); s.visible = false; s.userData = { v: new V3(), life: 0 }; scene.add(s); bursts.pool.push(s); } }
bursts.spawn = function (p, v, color, grav = 3, size = 0.12, life = 1.4) { const s = this.pool[this.i++ % this.pool.length]; s.position.copy(p); s.userData.v.copy(v); s.userData.life = life; s.userData.g = grav; s.userData.sz = size; s.material.color.setHex(color); s.visible = true; };
bursts.update = function (dt) { for (const s of this.pool) { if (!s.visible) continue; const u = s.userData; u.life -= dt; if (u.life <= 0) { s.visible = false; continue; } u.v.y -= (u.g ?? 3) * dt; s.position.addScaledVector(u.v, dt); const sc = (u.sz || 0.12) * Math.min(1, u.life) * (u.g === 0 ? 2.2 - u.life : 1); s.scale.set(sc, sc, 1); s.material.opacity = Math.min(1, u.life); } };
function puffSprites(parent, n, color = 0xffffff, op = 0.3) { const m = new THREE.SpriteMaterial({ map: TEX.soft, transparent: true, depthWrite: false, color, opacity: op }); const arr = []; for (let k = 0; k < n; k++) { const s = new THREE.Sprite(m); s.userData.ph = k / n; parent.add(s); arr.push(s); } return arr; }
function makeTeddy(color = 0xa8743a) {
  const g = new THREE.Group(), fur = furry(new THREE.Color(color).multiplyScalar(0.75).getHex(), { len: 0.009, den: 420, grav: 0.1, curl: 0.5, k: 0.6 }), muz = furry(0xcdb088, { len: 0.004, den: 600, k: 0.4 });
  addMesh(g, fluffy(0.07, 0.06, 6, 20, 14, 1), fur, 0, -0.02, 0, 0, 0, 0, 1, 1.15, 0.9); addMesh(g, fluffy(0.055, 0.06, 6, 20, 14, 2), fur, 0, 0.085, 0.005);
  for (const s of [-1, 1]) { addMesh(g, new THREE.SphereGeometry(0.022, 12, 8), fur, s * 0.045, 0.13, 0); addMesh(g, new THREE.SphereGeometry(0.03, 10, 8), fur, s * 0.07, 0.0, 0.02); addMesh(g, new THREE.SphereGeometry(0.032, 10, 8), fur, s * 0.04, -0.09, 0.03); addMesh(g, new THREE.SphereGeometry(0.008, 8, 6), MAT.black, s * 0.02, 0.1, 0.05); }
  addMesh(g, new THREE.SphereGeometry(0.025, 12, 8), muz, 0, 0.07, 0.045); addMesh(g, new THREE.SphereGeometry(0.009, 8, 6), MAT.black, 0, 0.078, 0.068); addMesh(g, new THREE.TorusGeometry(0.036, 0.007, 10, 32), RIBBONS[1], 0, 0.035, 0.0, Math.PI / 2); const w = new THREE.Group(); while (g.children.length) w.add(g.children[0]); bakeNode(w); g.add(w);
  return g;
}
// sportello del forno a ribalta (cerniera in basso, come un forno vero):
// si tira giù dalla maniglia, si richiude spingendolo con la mano; vicino alla chiusura una molla lo fa scattare.
class OvenDoor {
  constructor(frame, pos) {
    this.frame = frame; this.L = 0.64; this.half = 0.43; this.thick = 0.05; this.maxA = 1.42; this.angle = this.maxA; this.w = 0; this.auto = null; this.holder = null; this.wasClosed = false;
    const g = this.group = new THREE.Group(); g.position.copy(pos); g.userData.dynamic = true; frame.add(g);
    addMesh(g, rbox(0.86, this.L, this.thick, 0.025), MAT.gingerbread, 0, this.L / 2, 0);
    const glass = addMesh(g, new THREE.PlaneGeometry(0.58, 0.34), MAT.glass, 0, 0.34, this.thick / 2 + 0.002); glass.userData.noRay = true;
    for (const y of [0.13, 0.55]) addMesh(g, rbox(0.62, 0.035, 0.015, 0.006), MAT.white, 0, y, this.thick / 2 + 0.006);
    // maniglia orizzontale dorata in alto
    addMesh(g, new THREE.CylinderGeometry(0.014, 0.014, 0.5, 16), MAT.gold, 0, this.L - 0.06, 0.075, 0, 0, Math.PI / 2);
    for (const sx of [-0.25, 0.25]) addMesh(g, new THREE.CylinderGeometry(0.01, 0.01, 0.055, 10), MAT.gold, sx, this.L - 0.06, 0.05, Math.PI / 2);
    tagTargets(g, this); grabbables.push(this); hinges.push(this);
  }
  handleLocal(out) { return out.set(0, this.L - 0.06, 0.075); }
  // posizione della mano nel piano della cerniera: (y in su, z verso il giocatore)
  local(p, out) { this.frame.worldToLocal(out.copy(p)); out.sub(this.group.position); return out; }
  isOpen() { return this.angle > 0.3; }
  grabCenter(out) { return this.group.localToWorld(this.handleLocal(out)); }
  grabDist(p) { this.group.worldToLocal(_v4.copy(p)); const dx = Math.max(0, Math.abs(_v4.x) - 0.25); return Math.hypot(dx, _v4.y - (this.L - 0.06), _v4.z - 0.075) - 0.06; }
  haloSize() { return 0.16; }
  onGrab(I) { if (!isVisibleChain(this.group)) return false; this.holder = I; this.auto = null; const l = this.local(I.pos, _v4); this.off = this.angle - Math.atan2(l.z, l.y); return true; }
  onHold(I, dt) {
    if (this.holder !== I) return; const l = this.local(I.pos, _v4), tgt = clamp(Math.atan2(l.z, l.y) + this.off, 0, this.maxA), prev = this.angle;
    this.angle += (tgt - this.angle) * Math.min(1, dt * 22); this.w = (this.angle - prev) / Math.max(dt, 1e-3);
    if (Math.hypot(l.y, l.z) > this.L + 0.35 || Math.abs(l.x) > 0.7) { this.onRelease(I); I.held = null; }
  }
  onRelease(I) { if (this.holder === I) this.holder = null; this.w = clamp(this.w, -4, 4); }
  click() { this.animateTo(this.isOpen() ? 0 : this.maxA); }
  animateTo(a) { this.auto = a; synth.play('creak', 0.5, rnd(1.0, 1.2), this.grabCenter(new V3())); }
  touch(touches) {
    if (this.holder || !isVisibleChain(this.group)) return;
    for (const t of touches) {
      const l = this.local(t.pos, _v4); if (Math.abs(l.x) > this.half + t.r) continue; const r = Math.hypot(l.y, l.z); if (r < 0.06 || r > this.L + 0.02) continue;
      const phi = Math.atan2(l.z, l.y), gap = (this.thick / 2 + t.r + 0.004) / r, d = phi - this.angle; if (Math.abs(d) > gap) continue;
      const prev = this.angle; this.angle = clamp(d > 0 ? phi - gap : phi + gap, 0, this.maxA); this.w = clamp((this.angle - prev) / 0.016, -5, 5) * 0.6; this.auto = null;
    }
  }
  update(dt) {
    if (!this.holder) {
      if (this.auto !== null) { const d = this.auto - this.angle; this.angle += Math.sign(d) * Math.min(Math.abs(d), dt * 2.2); if (Math.abs(d) < 0.002) { this.auto = null; this.w = 0; } }
      else {
        // gravità oltre il punto morto, molla di chiusura sotto 0.3 rad, attrito della cerniera
        const acc = this.angle < 0.3 ? -14 * (0.3 - this.angle) - 3 : 9 * Math.sin(this.angle) * 0.35;
        this.w += acc * dt; this.w *= Math.exp(-4 * dt); this.angle += this.w * dt;
      }
      if (this.angle <= 0) { if (this.w < -0.6) synth.play('latch', Math.min(1, -this.w / 3), 1, this.grabCenter(new V3())); this.angle = 0; this.w = 0; }
      if (this.angle >= this.maxA) { if (this.w > 1) synth.play('thud', 0.3, 1.2, this.grabCenter(new V3())); this.angle = this.maxA; this.w = 0; }
    }
    this.group.rotation.x = this.angle;
  }
}
const BUILDERS = {
  // 1 · forno dei biscotti: l'ingresso è lo sportello vero del forno
  oven(st) {
    const F = st.frame;
    addMesh(F, rbox(1.36, 1.3, 0.88, 0.14), MAT.gingerbread, 0, 0.7, -1.45);
    for (const y of [1.36, 0.05]) { const ic = addMesh(F, new THREE.PlaneGeometry(1.36, 0.18), MAT.icing, 0, y, -1.0); if (y < 1) ic.rotation.z = Math.PI; }
    addMesh(F, rbox(0.92, 0.7, 0.06, 0.04), std(0x1a0e08, 0.9), 0, 0.82, -1.03);
    st.glowMat = new THREE.MeshBasicMaterial({ color: 0x2a1006, toneMapped: false }); addMesh(F, new THREE.PlaneGeometry(0.84, 0.6), st.glowMat, 0, 0.82, -0.999);
    st.dough = std(0xf2dcb0, 0.8); addMesh(F, rbox(0.72, 0.02, 0.05, 0.005), MAT.silver, 0, 0.62, -0.99);
    for (let k = 0; k < 5; k++) addMesh(F, new THREE.CylinderGeometry(0.05, 0.05, 0.015, 18), st.dough, -0.28 + k * 0.14, 0.64, -0.985, Math.PI / 2 * 0);
    addMesh(F, new THREE.CylinderGeometry(0.1, 0.12, 0.6, 18), MAT.iron, 0.42, 1.6, -1.7); addMesh(F, new THREE.TorusGeometry(0.12, 0.025, 8, 20), MAT.gold, 0.42, 1.9, -1.7, Math.PI / 2);
    st.steam = puffSprites(st.dyn, 10, 0xffffff, 0.35);
    addMesh(F, new THREE.CircleGeometry(0.1, 28), MAT.cream, -0.42, 1.24, -1.0); st.needle = addMesh(st.dyn, rbox(0.008, 0.08, 0.005, 0.002), MAT.red, -0.42, 1.24, -0.995);
    for (const [x, z] of [[-0.55, -1.15], [0.55, -1.15], [-0.55, -1.75], [0.55, -1.75]]) addMesh(F, new THREE.SphereGeometry(0.06, 12, 8), MAT.gold, x, 0.04, z);
    addStaticLocal(F, 0, 0.7, -1.45, 0.68, 0.7, 0.44);
    // tavolino per i biscotti appena sfornati
    addMesh(F, rbox(0.55, 0.04, 0.42, 0.02), MAT.wood, 1.0, 0.78, -1.0); for (const [x, z] of [[0.78, -0.82], [1.22, -0.82], [0.78, -1.18], [1.22, -1.18]]) addMesh(F, new THREE.CylinderGeometry(0.02, 0.02, 0.76, 8), MAT.darkWood, x, 0.38, z);
    addStaticLocal(F, 1.0, 0.78, -1.0, 0.275, 0.02, 0.21);
    st.cookies = [0, 1, 2].map(k => makeCookie(st.L(0.9 + k * 0.11, 0.81, -1.0 + (k % 2) * 0.08), 'factory', true));
    // sportello del forno = ingresso A
    st.door = new OvenDoor(st.frame, new V3(0, 0.5, -0.99));
    st.lbl = inputLabel(st.dyn, st.inputs.A, 'Sportello aperto', -0.95, 1.5, -0.9);
    st.preEval = () => { st.inputs.A.value = st.door.isOpen(); st.lbl.update(st.inputs.A.value); };
    st.onReset = () => { st.door.angle = st.door.maxA; st.door.w = 0; st.door.auto = null; st.cookies.forEach(c => c.hide(true)); };
    st.onSolvedQuiet = () => { st.cookies.forEach(c => c.hide(false)); };
    st.onSolve = () => { st.cookies.forEach((c, k) => setTimeout(() => { c.hide(false); synth.play('pop', 0.7, 1, c.mesh.position); sparkBurst(c.mesh.position, 8); }, 800 + k * 350)); };
    st.loop = 'ovenLoop';
    st.fx = (dt, t) => {
      const h = st.run; st.glowMat.color.setRGB(0.16 + 0.84 * h, 0.06 + 0.4 * h, 0.02 + 0.06 * h);
      st.bake = Math.min(1, (st.bake || 0) + dt * 0.25 * h); st.dough.color.setRGB(lerp(0.95, 0.74, st.bake), lerp(0.86, 0.47, st.bake), lerp(0.69, 0.22, st.bake));
      st.needle.rotation.z = lerp(1.2, -1.2, h);
      st.steam.forEach(s => { s.userData.ph = (s.userData.ph + dt * 0.35) % 1; const p = s.userData.ph; s.position.set(0.42 + Math.sin(t + p * 9) * 0.05 * p, 1.95 + p * 0.9, -1.7); const sc = (0.15 + p * 0.4) * h; s.scale.set(sc, sc, 1); s.visible = h > 0.05; });
    };
  },
  // 2 · imbottitrice di orsetti: due rubinetti a ruota
  teddy(st) {
    const F = st.frame; consoleDesk(st, 1.25);
    for (const x of [-0.3, 0.3]) addMesh(F, rbox(0.34, 0.36, 0.04, 0.03), MAT.gold, x, 1.05, -0.66);
    st.vA = st.dev(new ValveInput(F, new V3(-0.3, 1.02, -0.63), st.inputs.A, 'Imbottitura', 0xc8202c));
    st.vB = st.dev(new ValveInput(F, new V3(0.3, 1.02, -0.63), st.inputs.B, 'Filo', 0x1f8a3a));
    addMesh(F, latheS([[0.001, 0], [0.56, 0], [0.58, 0.12], [0.52, 0.32], [0.001, 0.34]], 40, 20), MAT.red, 0, 0, -2.0);
    addMesh(F, new THREE.CylinderGeometry(0.46, 0.46, 1.0, 40, 1, true), MAT.glass, 0, 0.84, -2.0).userData.noRay = true;
    addMesh(F, new THREE.SphereGeometry(0.49, 32, 16, 0, TAU, 0, Math.PI / 2), MAT.candy, 0, 1.34, -2.0); addMesh(F, new THREE.TorusGeometry(0.48, 0.03, 10, 48), MAT.gold, 0, 1.34, -2.0, Math.PI / 2); addMesh(F, new THREE.TorusGeometry(0.48, 0.03, 10, 48), MAT.gold, 0, 0.34, -2.0, Math.PI / 2);
    addMesh(F, new THREE.SphereGeometry(0.08, 16, 12), MAT.gold, 0, 1.85, -2.0);
    { const n = 160, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.random() * 0.4; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = 0.38 + Math.random() * 0.2; p[i * 3 + 2] = Math.sin(a) * r; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); st.fluff = new THREE.Points(g, new THREE.PointsMaterial({ map: TEX.soft, size: 0.09, color: 0xfff4ea, transparent: true, depthWrite: false })); st.fluff.position.set(0, 0, -2.0); st.dyn.add(st.fluff); }
    for (const sx of [-1, 1]) { const pts = [new V3(sx * 0.3, 1.02, -0.72), new V3(sx * 0.3, 1.3, -0.95), new V3(sx * 0.32, 1.65, -1.4), new V3(sx * 0.2, 1.6, -1.8)]; addMesh(F, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.045, 12, false), MAT.copper || MAT.brass); st['flow' + (sx < 0 ? 'A' : 'B')] = { curve: new THREE.CatmullRomCurve3(pts), dots: puffSprites(st.dyn, 6, sx < 0 ? 0xffd0d0 : 0xd0ffd0, 0.9) }; }
    // scivolo e cesta degli orsetti
    addMesh(F, rbox(0.3, 0.04, 0.9, 0.02), MAT.candyM, 0.75, 0.62, -1.55, 0.45, 0, 0); addMesh(F, rbox(0.5, 0.3, 0.45, 0.06), MAT.sack, 0.95, 0.15, -0.95);
    for (const [x, z, w, d] of [[0.95, -0.73, 0.25, 0.02], [0.95, -1.17, 0.25, 0.02], [0.71, -0.95, 0.02, 0.22], [1.19, -0.95, 0.02, 0.22]]) addStaticLocal(F, x, 0.2, z, w, 0.2, d);
    addStaticLocal(F, 0, 0.9, -2.0, 0.5, 0.9, 0.5);
    st.teddies = [0xa8743a, 0xd9a066, 0x8a5a3a].map((c, k) => new Prop({ name: 'Orsetto', mesh: makeTeddy(c), half: [0.075, 0.13, 0.06], mass: 0.25, sound: 'soft', area: 'factory', home: { pos: st.L(0.88 + k * 0.08, 0.45 + k * 0.1, -0.95), quat: new Q().setFromEuler(new THREE.Euler(0, st.yaw + 0.3, 0)) }, hidden: true }));
    st.onReset = () => st.teddies.forEach(p => p.hide(true));
    st.onSolvedQuiet = () => st.teddies.forEach(p => p.hide(false));
    st.onSolve = () => st.teddies.forEach((p, k) => setTimeout(() => { p.hide(false); synth.play('boing', 0.6, 1, p.mesh.position); sparkBurst(p.mesh.position, 6, 0xffd0e0); }, 700 + k * 450));
    st.loop = 'fanLoop';
    st.fx = (dt, t) => {
      const a = st.fluff.geometry.attributes.position.array, sp = st.run;
      for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2], r = Math.hypot(x, z) || 0.01, ang = Math.atan2(z, x) + dt * (0.5 + 3 * sp) * (1.2 - r); a[i] = Math.cos(ang) * r; a[i + 2] = Math.sin(ang) * r; a[i + 1] += (sp > 0.5 ? Math.sin(t * 2 + i) * 0.4 : -0.6) * dt; a[i + 1] = clamp(a[i + 1], 0.37, sp > 0.5 ? 1.3 : 0.6); }
      st.fluff.geometry.attributes.position.needsUpdate = true;
      for (const k of ['A', 'B']) { const f = st['flow' + k], on = st.inputs[k].value; f.dots.forEach((d, j) => { d.userData.ph = (d.userData.ph + dt * 0.8) % 1; f.curve.getPointAt(d.userData.ph, d.position); d.scale.setScalar(0.05); d.visible = on; }); }
    };
  },
  // 3 · trenino dei regali: tasti 1/0
  train(st) {
    const F = st.frame; consoleDesk(st, 1.25);
    st.dev(new ButtonPair(F, new V3(-0.3, 0.89, -0.6), st.inputs.A, 'Carbone')); st.dev(new ButtonPair(F, new V3(0.3, 0.89, -0.6), st.inputs.B, 'Batteria'));
    const T = new THREE.Group(); T.position.set(0, 0, -1.85); F.add(T);
    addMesh(T, new THREE.CylinderGeometry(1.0, 1.0, 0.07, 64), std(0x2f6a3a, 1), 0, 0.72, 0); addMesh(T, new THREE.TorusGeometry(1.0, 0.035, 10, 64), MAT.gold, 0, 0.72, 0, Math.PI / 2); addMesh(T, new THREE.CylinderGeometry(0.12, 0.2, 0.7, 20), MAT.darkWood, 0, 0.35, 0);
    for (const r of [0.6, 0.68]) addMesh(T, new THREE.TorusGeometry(r, 0.007, 6, 80), MAT.silver, 0, 0.765, 0, Math.PI / 2);
    { const n = 44, ties = new THREE.InstancedMesh(rbox(0.035, 0.012, 0.13, 0.004), MAT.darkWood, n), m4 = new THREE.Matrix4(); for (let k = 0; k < n; k++) { const a = k / n * TAU; m4.compose(new V3(Math.cos(a) * 0.64, 0.758, Math.sin(a) * 0.64), new Q().setFromEuler(new THREE.Euler(0, -a, 0)), new V3(1, 1, 1)); ties.setMatrixAt(k, m4); } T.add(ties); }
    srand(5); const mt = christmasTree(0.5, 0.2, { ornaments: 14, lights: 20 }); mt.position.y = 0.755; T.add(mt);
    for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; const h = new THREE.Group(); h.position.set(Math.cos(a) * 0.85, 0.755, Math.sin(a) * 0.85); h.rotation.y = -a; T.add(h); addMesh(h, rbox(0.12, 0.1, 0.1, 0.01), MAT.gingerbread, 0, 0.05, 0); addMesh(h, new THREE.ConeGeometry(0.1, 0.08, 4), MAT.snow, 0, 0.14, 0, 0, Math.PI / 4); addMesh(h, new THREE.PlaneGeometry(0.03, 0.03), glowMat(0xffc070, 1.5), 0, 0.05, 0.051); }
    const car = (kind, col) => { const c = new THREE.Group(); st.dyn.add(c); if (kind === 'loco') { addMesh(c, new THREE.CylinderGeometry(0.045, 0.045, 0.16, 18), std(col, 0.3), 0.03, 0.07, 0, 0, 0, Math.PI / 2); addMesh(c, rbox(0.08, 0.1, 0.09, 0.012), std(col, 0.3), -0.07, 0.08, 0); addMesh(c, rbox(0.1, 0.012, 0.11, 0.004), MAT.black, -0.07, 0.135, 0); addMesh(c, new THREE.CylinderGeometry(0.014, 0.02, 0.06, 10), MAT.black, 0.08, 0.13, 0); addMesh(c, new THREE.ConeGeometry(0.035, 0.05, 4), MAT.gold, 0.13, 0.04, 0, 0, Math.PI / 4, -Math.PI / 2); } else { addMesh(c, rbox(0.15, 0.06, 0.09, 0.012), std(col, 0.35), 0, 0.06, 0); for (let k = 0; k < 2; k++) { const b = giftBox(0.05, 0.04, 0.05, k + (col & 3), k); b.position.set(-0.03 + k * 0.06, 0.11, 0); c.add(b); } } for (const x of [-0.05, 0.05]) for (const z of [-0.045, 0.045]) addMesh(c, new THREE.CylinderGeometry(0.022, 0.022, 0.012, 14), MAT.black, x, 0.025, z, Math.PI / 2); return c; };
    st.cars = [car('loco', 0xc8202c), car('wag', 0x2b4fa0), car('wag', 0xf2c45a)]; st.phi = 0; st.smoke = puffSprites(st.dyn, 8, 0xeeeeee, 0.45);
    addStaticLocal(F, 0, 0.38, -1.85, 0.9, 0.38, 0.9);
    st.onSolve = () => { synth.play('whistle', 0.9, 1, st.L(0, 1, -1.85)); };
    st.fx = (dt, t) => {
      const sp = st.run * 1.1; st.phi += sp * dt; const center = new V3(0, 0.765, -1.85);
      st.cars.forEach((c, k) => { const a = st.phi - k * 0.27; c.position.set(center.x + Math.cos(a) * 0.64, center.y, center.z + Math.sin(a) * 0.64); c.rotation.y = -a - Math.PI / 2 + Math.PI; });
      st.chugT = (st.chugT || 0) - dt * sp; if (sp > 0.3 && st.chugT <= 0) { st.chugT = 0.6; synth.play('puff', 0.25, rnd(0.9, 1.1), st.L(0, 1, -1.85)); }
      const loco = st.cars[0]; st.smoke.forEach(s => { s.userData.ph = (s.userData.ph + dt * 0.6) % 1; const p = s.userData.ph; loco.localToWorld(_v4.set(0.08, 0.17, 0)); st.dyn.worldToLocal(_v4); s.position.set(_v4.x, _v4.y + p * 0.3, _v4.z); const sc = (0.04 + p * 0.12) * Math.min(1, sp); s.scale.set(sc, sc, 1); s.visible = sp > 0.05; });
      if (st.run > 0.5 && !st.whistled) { st.whistled = true; synth.play('whistle', 0.6, 1.05, st.L(0, 1, -1.85)); } if (st.run < 0.2) st.whistled = false;
    };
  },
  // 4 · nastro dei pacchetti: due chiavi (deviatore XOR)
  wrap(st) {
    const F = st.frame;
    for (const x of [-0.55, 0.55]) { addMesh(F, rbox(0.3, 0.94, 0.24, 0.05), MAT.red, x, 0.47, -0.68); addMesh(F, rbox(0.34, 0.05, 0.28, 0.02), MAT.gold, x, 0.96, -0.68); addStaticLocal(F, x, 0.47, -0.68, 0.15, 0.47, 0.12); }
    st.dev(new KeySwitch(F, new V3(-0.55, 1.1, -0.55), st.inputs.A, 'Chiave sinistra')); st.dev(new KeySwitch(F, new V3(0.55, 1.1, -0.55), st.inputs.B, 'Chiave destra'));
    addMesh(F, rbox(3.3, 0.14, 0.66, 0.05), MAT.iron, 0, 0.78, -1.45); for (const x of [-1.5, 1.5]) for (const z of [-1.2, -1.7]) addMesh(F, new THREE.CylinderGeometry(0.04, 0.05, 0.72, 10), MAT.iron, x, 0.36, z);
    const beltTex = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#2a2a2e'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a40'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 14, h); }, [6, 1]);
    st.beltTex = beltTex; const belt = addMesh(F, new THREE.PlaneGeometry(3.1, 0.52), new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.8 }), 0, 0.856, -1.45, -Math.PI / 2);
    for (const x of [-1.58, 1.58]) addMesh(F, new THREE.CylinderGeometry(0.07, 0.07, 0.6, 18), MAT.silver, x, 0.8, -1.45, Math.PI / 2);
    addMesh(F, new THREE.TorusGeometry(0.45, 0.06, 14, 40, Math.PI), MAT.candy, 0, 0.86, -1.45, 0, Math.PI / 2);
    st.spools = [0, 1].map(k => { const s = addMesh(st.dyn, new THREE.CylinderGeometry(0.09, 0.09, 0.14, 20), RIBBONS[k], 0, 1.32, -1.45 + (k ? 0.12 : -0.12), Math.PI / 2); return s; });
    st.boxes = []; for (let k = 0; k < 6; k++) { const g = new THREE.Group(); st.dyn.add(g); const plain = addMesh(g, rbox(0.26, 0.22, 0.26, 0.03), CARD_MAT, 0, 0.11, 0); const wrapped = giftBox(0.27, 0.23, 0.27, k, k + 1); wrapped.position.y = 0.115; g.add(wrapped); st.boxes.push({ g, plain, wrapped, o: k / 6 }); }
    st.belt = 0; addStaticLocal(F, 0, 0.78, -1.45, 1.65, 0.08, 0.33);
    // cartelli chiari: stato del nastro, tunnel dell'incartatrice, frecce, "gira" sulle chiavi
    st.status = new TextSprite('⛔ NASTRO FERMO', { size: 0.11, w: 1024, h: 128, color: CSS_FALSE }); st.status.sprite.position.set(0, 1.85, -1.45); st.dyn.add(st.status.sprite);
    st.rule = new TextSprite('chiavi uguali = fermo · chiavi diverse = in moto', { size: 0.05, w: 1280, h: 96, color: '#ffe8c0' }); st.rule.sprite.position.set(0, 1.7, -1.45); st.dyn.add(st.rule.sprite);
    const tun = textSign(['INCARTATRICE'], 0.62, 0.14, { w: 640, h: 144 }); tun.position.set(0, 1.4, -1.2); F.add(tun);
    for (let k = 0; k < 5; k++) { const ar = addMesh(F, new THREE.ConeGeometry(0.035, 0.09, 3), MAT.gold, -1.3 + k * 0.62, 0.87, -1.12, 0, 0, -Math.PI / 2); ar.scale.z = 0.3; }
    st.keyTips = [-0.55, 0.55].map(x => { const t = new TextSprite('↻ GIRA', { size: 0.045, w: 256, h: 96, color: '#ffe08a' }); t.sprite.position.set(x, 1.38, -0.55); st.dyn.add(t.sprite); return t; });
    st.elfLocal = new V3(-1.05, 0, -0.45); st.compLocal = [new V3(1.05, 0, -0.45), new V3(-1.6, 0, -0.85)];
    st.loop = 'beltLoop';
    st.fx = (dt, t) => {
      const v = st.run * 0.45; st.belt += v * dt; st.beltTex.offset.x = -st.belt / 3.1 * 6;
      st.spools.forEach(s => s.rotation.x += v * dt * 8);
      st.boxes.forEach(b => { const u = (st.belt / 3.0 + b.o) % 1, x = -1.45 + u * 2.9; b.g.position.set(x, 0.86, -1.45); if (x >= 0 && !b.wasW) { synth.play(Math.random() < 0.5 ? 'tape' : 'scissors', 0.35, 1, st.L(0, 1.1, -1.45)); bursts.spawn(st.L(0, 1.15, -1.45), new V3(rnd(-0.3, 0.3), 0.8, rnd(-0.2, 0.2)), [0xff4d5a, 0xffd34d, 0x2ecc71][Math.floor(rnd(0, 3))], 2, 0.05, 0.8); } b.wasW = x >= 0; b.plain.visible = x < 0; b.wrapped.visible = x >= 0; b.g.scale.setScalar(Math.min(1, Math.min(u, 1 - u) * 12)); });
      const A = st.inputs.A.value, B = st.inputs.B.value, on = st.output.value;
      st.status.set(on ? '✅ NASTRO IN MOTO' : A && B ? '⛔ FERMO: tutte e due le chiavi su 1' : '⛔ FERMO: tutte e due le chiavi su 0', on ? CSS_TRUE : CSS_FALSE);
      st.keyTips.forEach(k => { k.sprite.visible = !st.solved; k.sprite.material.opacity = 0.6 + 0.4 * Math.sin(t * 4); });
    };
  },
  // 5 · cannone della neve: leve di zucchero (NOR)
  snow(st) {
    const F = st.frame; consoleDesk(st, 1.1);
    st.dev(new CandyLever(F, new V3(-0.24, 0.89, -0.6), st.inputs.A, 'Sportello sinistro')); st.dev(new CandyLever(F, new V3(0.24, 0.89, -0.6), st.inputs.B, 'Sportello destro'));
    // plastico del villaggio
    addMesh(F, rbox(1.5, 0.08, 0.7, 0.03), MAT.darkWood, 0, 0.7, -1.38); addMesh(F, rbox(1.44, 0.04, 0.64, 0.02), MAT.snow, 0, 0.76, -1.38);
    for (let k = 0; k < 5; k++) { const x = -0.55 + k * 0.27, z = -1.38 + (k % 2 ? 0.14 : -0.12); addMesh(F, rbox(0.12, 0.1, 0.1, 0.01), MAT.gingerbread, x, 0.83, z); addMesh(F, new THREE.ConeGeometry(0.1, 0.08, 4), MAT.snow, x, 0.92, z, 0, Math.PI / 4); addMesh(F, new THREE.PlaneGeometry(0.03, 0.03), glowMat(0xffc070, 1.5), x, 0.83, z + 0.051); }
    srand(9); for (let k = 0; k < 6; k++) { const tr = christmasTree(0.22, 0.07, { star: false, snow: true }); tr.position.set(-0.65 + k * 0.26, 0.78, -1.38 + (k % 2 ? -0.22 : 0.22)); F.add(tr); }
    addStaticLocal(F, 0, 0.39, -1.38, 0.75, 0.39, 0.35);
    // cannone con ventola e sportelli
    const C = new THREE.Group(); C.position.set(0, 0, -2.45); F.add(C);
    addMesh(C, latheS([[0.001, 0], [0.5, 0], [0.52, 0.2], [0.42, 0.4], [0.001, 0.42]], 40, 20), MAT.blue);
    const body = new THREE.Group(); body.position.y = 0.42; body.rotation.x = 0.5; C.add(body);
    addMesh(body, new THREE.CylinderGeometry(0.42, 0.36, 1.1, 40), MAT.white, 0, 0.55, 0); addMesh(body, new THREE.TorusGeometry(0.43, 0.04, 12, 48), MAT.candyGreen, 0, 1.1, 0, Math.PI / 2); addMesh(body, new THREE.TorusGeometry(0.4, 0.035, 12, 48), MAT.candyGreen, 0, 0.3, 0, Math.PI / 2);
    st.fan = new THREE.Group(); st.fan.position.y = 1.0; body.add(st.fan); st.fan.userData.dynamic = true;
    for (let k = 0; k < 5; k++) addMesh(st.fan, rbox(0.06, 0.02, 0.36, 0.01), MAT.silver, Math.sin(k / 5 * TAU) * 0.18, 0, Math.cos(k / 5 * TAU) * 0.18, 0.3, k / 5 * TAU, 0);
    st.hatches = [-1, 1].map(s => { const h = new THREE.Group(); h.position.set(s * 0.4, 0.55, 0); h.userData.dynamic = true; body.add(h); addMesh(h, rbox(0.04, 0.32, 0.28, 0.02), std(0xc8202c, 0.35), s * 0.02, 0, 0.14); return h; });
    addStaticLocal(F, 0, 0.8, -2.45, 0.55, 0.8, 0.55);
    { const n = 360, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = rnd(-0.7, 0.7); p[i * 3 + 1] = rnd(0.8, 2.6); p[i * 3 + 2] = rnd(-1.7, -1.05); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); st.snowP = new THREE.Points(g, new THREE.PointsMaterial({ map: TEX.flake, size: 0.035, transparent: true, depthWrite: false })); st.dyn.add(st.snowP); }
    st.loop = 'fanLoop';
    st.fx = (dt, t) => {
      st.fan.rotation.y += st.run * dt * 18;
      st.hatches.forEach((h, k) => { const open = st.inputs[k ? 'B' : 'A'].value; h.rotation.y += ((open ? (k ? 1.2 : -1.2) : 0) - h.rotation.y) * Math.min(1, dt * 6); });
      const a = st.snowP.geometry.attributes.position.array; st.snowP.visible = st.run > 0.05; st.snowP.material.opacity = st.run;
      for (let i = 0; i < a.length; i += 3) { a[i + 1] -= dt * (0.3 + (i % 7) * 0.05); a[i] += Math.sin(t * 2 + i) * 0.1 * dt; if (a[i + 1] < 0.79) { a[i] = rnd(-0.7, 0.7); a[i + 1] = rnd(2.0, 2.6); a[i + 2] = rnd(-1.7, -1.05); } }
      st.snowP.geometry.attributes.position.needsUpdate = true;
    };
  },
  // 6 · bilancia dei regali: pulsanti + spinotto da collegare (XNOR)
  scale(st) {
    // Un solo gesto: infilare lo spinotto. La bilancia prova DA SOLA le 4 combinazioni (pacchi che compaiono e
    // spariscono sui piatti) e accanto alla lampada della tua porta c'è la lampada OBIETTIVO da confrontare.
    const F = st.frame; consoleDesk(st, 1.6);
    const SX = -0.32, SZ = -0.66;
    const S = new THREE.Group(); S.position.set(SX, 0.865, SZ); F.add(S);
    addMesh(S, rbox(0.34, 0.05, 0.2, 0.02), MAT.gold, 0, 0.025, 0); addMesh(S, new THREE.CylinderGeometry(0.025, 0.035, 0.5, 16), MAT.gold, 0, 0.28, 0); addMesh(S, new THREE.SphereGeometry(0.045, 16, 12), MAT.gold, 0, 0.54, 0);
    st.beam = new THREE.Group(); st.beam.position.set(SX, 1.405, SZ); st.dyn.add(st.beam); addMesh(st.beam, rbox(0.82, 0.03, 0.04, 0.012), MAT.gold, 0, 0, 0); for (const sx of [-1, 1]) addMesh(st.beam, new THREE.SphereGeometry(0.022, 12, 8), MAT.gold, sx * 0.4, 0, 0);
    st.plates = [-1, 1].map((sx, k) => { const p = new THREE.Group(); st.dyn.add(p); addMesh(p, new THREE.CylinderGeometry(0.15, 0.12, 0.022, 32), MAT.gold, 0, 0, 0); for (let j = 0; j < 3; j++) { const a = j / 3 * TAU; addMesh(p, new THREE.CylinderGeometry(0.003, 0.003, 0.27, 4), MAT.gold, Math.cos(a) * 0.065, 0.135, Math.sin(a) * 0.065, Math.sin(a) * 0.23, 0, -Math.cos(a) * 0.23); } const gift = giftBox(0.15, 0.13, 0.15, k + 2, k + 1); gift.position.y = 0.077; p.add(gift); const tag = new TextSprite(k ? 'B' : 'A', { size: 0.07, w: 128, h: 128 }); tag.sprite.position.set(0, -0.09, 0.16); p.add(tag.sprite); return { p, sx, gift, tag, s: 0 }; });
    // due lampade da confrontare: cosa DEVE succedere e cosa fa la TUA porta
    const lampAt = (x, label) => { addMesh(st.dyn, new THREE.CylinderGeometry(0.05, 0.06, 0.04, 20), MAT.gold, x, 1.62, SZ); const m = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0x000000, emissiveIntensity: 2.2, toneMapped: false }); addMesh(st.dyn, new THREE.SphereGeometry(0.065, 24, 16), m, x, 1.7, SZ); const t = new TextSprite(label, { size: 0.05, w: 512, h: 96, color: '#ffe8c0' }); t.sprite.position.set(x, 1.83, SZ); st.dyn.add(t.sprite); return m; };
    st.goalLamp = lampAt(SX - 0.32, 'OBIETTIVO'); st.yLamp = lampAt(SX + 0.32, 'LA TUA PORTA (Y)');
    st.verdict = new TextSprite('', { size: 0.07, w: 1024, h: 128, color: CSS_WAIT }); st.verdict.sprite.position.set(SX, 1.98, SZ); st.dyn.add(st.verdict.sprite);
    st.combo = new TextSprite('', { size: 0.05, w: 768, h: 96, color: '#ffffff' }); st.combo.sprite.position.set(SX, 1.12, SZ + 0.2); st.dyn.add(st.combo.sprite);
    // pannello delle prese sul banco, a destra, con lo spinotto appoggiato davanti
    addMesh(F, rbox(0.7, 0.46, 0.05, 0.03), MAT.darkWood, 0.45, 1.13, -0.8);
    st.panel = new PlugPanel(F, new V3(0.45, 1.15, -0.76), st.root, st); st.panel.group.userData.dynamic = true; st.panel.keepWrong = true; st.panel.homeWorld = st.L(0.3, 0.92, -0.5);
    const arrow = new TextSprite('▼ SPINOTTO', { size: 0.05, w: 384, h: 96, color: '#ffe08a' }); arrow.sprite.position.set(0.3, 1.02, -0.5); st.dyn.add(arrow.sprite); st.arrow = arrow;
    st.boardPose = { pos: new V3(0, 2.55, -2.3), ry: 0 };
    st.cycleT = 0; st.comboIdx = 0;
    st.preEval = () => { const c = st.solved ? 3 : st.comboIdx; st.inputs.A.value = !!(c & 2); st.inputs.B.value = !!(c & 1); };
    st.onReset = () => { st.panel.reset(); st.cycleT = 0; st.comboIdx = 0; };
    st.onWrong = type => { const e = elves[5]; if (!e || !e.root.visible) return; const rows = st.truthRows(), bad = rows.find(r => r.y !== r.tgt); const txt = bad ? `Hai collegato la ${type}. Guarda la riga A = ${bad.bits[0]}, B = ${bad.bits[1]}: i piatti sono ${bad.tgt ? 'UGUALI' : 'DIVERSI'}, ma la tua lampada ${bad.y ? 'si accende' : 'resta spenta'}. Sfila lo spinotto e prova un'altra presa!` : 'Uhm, riprova!'; e.say(txt, 9); e.setMode('wave', 1.5); };
    st.onSolvedQuiet = () => { const s = st.panel.sockets.find(q => q.type === 'XNOR'); if (!st.panel.plugged) st.panel.insert(st.panel.plug, s); };
    st.fx = (dt, t) => {
      st.panel.update(dt);
      // ciclo automatico delle combinazioni: 00 → 01 → 10 → 11
      if (!st.solved) { st.cycleT += dt; if (st.cycleT > 2.4) { st.cycleT = 0; st.comboIdx = (st.comboIdx + 1) % 4; synth.play('soft', 0.6, 0.9, st.L(SX, 1.2, SZ)); } }
      const A = st.inputs.A.value, B = st.inputs.B.value, plugged = !!st.root.chipType, y = st.output.value, goal = A === B;
      const tilt = ((A ? 1 : 0) - (B ? 1 : 0)) * 0.22; st.beam.rotation.z += (tilt - st.beam.rotation.z) * Math.min(1, dt * 4); st.beam.updateMatrixWorld(true);
      st.plates.forEach((q, k) => { st.beam.localToWorld(_v4.set(q.sx * 0.4, 0, 0)); _v4.y -= 0.27; st.dyn.worldToLocal(_v4); q.p.position.copy(_v4); const on = k ? B : A; q.s += ((on ? 1 : 0) - q.s) * Math.min(1, dt * 8); q.gift.scale.setScalar(Math.max(0.001, q.s)); q.gift.visible = q.s > 0.02; });
      st.goalLamp.emissive.setHex(goal ? COL_TRUE : 0x220000); st.yLamp.emissive.setHex(!plugged ? 0x000000 : y ? COL_TRUE : 0x220000);
      st.combo.set(`A = ${A ? 1 : 0}   B = ${B ? 1 : 0}   →   piatti ${goal ? 'UGUALI' : 'DIVERSI'}`, '#ffffff');
      st.verdict.set(!plugged ? 'INFILA LO SPINOTTO ROSSO' : y === goal ? 'LE LAMPADE CONCORDANO ✓' : 'LE LAMPADE NON CONCORDANO ✗', !plugged ? CSS_WAIT : y === goal ? CSS_TRUE : CSS_FALSE);
      st.arrow.sprite.visible = !plugged && st.panel.plug.state !== 'held'; if (st.arrow.sprite.visible) { st.panel.plug.mesh.getWorldPosition(_v4); st.dyn.worldToLocal(_v4); st.arrow.sprite.position.set(_v4.x, _v4.y + 0.1 + 0.02 * Math.sin(t * 5), _v4.z); }
    };
  },
  // 7 · portone del magazzino: pianoforte gigante (NAND) con serratura a tempo
  gate(st) {
    const F = st.frame;
    addMesh(F, rbox(1.1, 0.8, 0.62, 0.08), MAT.red, 0, 0.42, -0.86); addMesh(F, rbox(1.14, 0.05, 0.66, 0.02), MAT.gold, 0, 0.83, -0.86);
    for (const x of [-0.45, 0.45]) addMesh(F, new THREE.CylinderGeometry(0.04, 0.05, 0.1, 12), MAT.gold, x, 0.05, -0.65);
    for (let k = 0; k < 3; k++) addMesh(F, rbox(0.06, 0.05, 0.22, 0.01), MAT.black, -0.22 + k * 0.22, 0.88, -1.03);
    addStaticLocal(F, 0, 0.42, -0.86, 0.55, 0.42, 0.31);
    // note vere in notazione inglese: A = La4, B = Si4, C = Do5, D = Re5
    [['A', 440.0], ['B', 493.88], ['C', 523.25], ['D', 587.33]].forEach(([n, f], k) => st.dev(new PianoKey(F, new V3(-0.33 + k * 0.22, 0.88, -0.6), st.inputs[n], STATIONS_CFG[6].desc[n], f)));
    // grande portone ad arco
    const ar = new THREE.Shape(); ar.moveTo(-1.8, 0); ar.lineTo(1.8, 0); ar.lineTo(1.8, 3.6); ar.absarc(0, 3.6, 1.8, 0, Math.PI, false); ar.lineTo(-1.8, 0);
    const ho = new THREE.Path(); ho.moveTo(-1.5, 0); ho.lineTo(-1.5, 2.2); ho.absarc(0, 2.2, 1.5, Math.PI, 0, true); ho.lineTo(1.5, 0); ho.lineTo(-1.5, 0); ar.holes.push(ho);
    addMesh(F, new THREE.ExtrudeGeometry(ar, { depth: 0.2, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3, curveSegments: 32 }), MAT.gold, 0, 0, -3.42);
    const leaf = (s) => { const pv = new THREE.Group(); pv.position.set(s * 1.5, 0, -3.3); pv.userData.dynamic = true; F.add(pv); const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(-s * 1.5, 0); sh.lineTo(-s * 1.5, 3.7); sh.absarc(-s * 1.5, 2.2, 1.5, Math.PI / 2, s > 0 ? 0 : Math.PI, s > 0); sh.lineTo(0, 0); const lg = new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2, curveSegments: 24 }); addMesh(pv, lg, MAT.wood, 0, 0, -0.05); for (const y of [0.6, 1.8, 3.0]) addMesh(pv, rbox(1.4, 0.08, 0.03, 0.01), MAT.iron, -s * 0.75, y, 0.07); for (let k = 0; k < 6; k++) addMesh(pv, new THREE.SphereGeometry(0.025, 8, 6), MAT.iron, -s * (0.2 + k * 0.22), 0.6, 0.09); wreath(pv, -s * 0.85, 2.35, 0.1, 0.28); return pv; };
    st.leaves = [leaf(-1), leaf(1)];
    st.gears = [[0, 2.4, 0.3, 14, 1], [0.35, 2.15, 0.18, 9, -1.6], [-0.33, 2.2, 0.15, 8, 1.8]].map(([x, y, r, n, sp]) => { const m = addMesh(st.dyn, gearGeo(r, n, 0.05), MAT.gold, x, y, -3.18); return { m, sp }; });
    // il magazzino dei regali dietro al portone
    const wh = new THREE.Group(); wh.position.set(0, 0, -6.4); F.add(wh);
    addMesh(wh, new THREE.BoxGeometry(6, 4.2, 6), new THREE.MeshBasicMaterial({ map: tx(TEX.brick, 3, 2), color: 0x7a5a40, side: THREE.BackSide }), 0, 2.1, 0);
    { // cataste di pacchi a gradoni, fino al soffitto in fondo
      const P = []; srand(12); for (let r = 0; r < 5; r++) for (let x = -2.5; x <= 2.5; x += 0.5) for (let y = 0; y < [6, 5, 4, 2, 1][r]; y++) if (r < 3 || Math.abs(x) > 0.9 + (r - 3) * 0.5) P.push([x + srr(-0.05, 0.05), 0.2 + y * 0.37, -2.6 + r * 0.62 + srr(-0.05, 0.05), srr(-0.25, 0.25)]);
      const shade = g => { const n = g.attributes.normal, a = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { const k = 0.34 + 0.5 * Math.max(0, n.getY(i)) + 0.3 * Math.max(0, n.getZ(i)); a.fill(k, i * 3, i * 3 + 3); } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, bm = c => new THREE.MeshBasicMaterial({ color: c, vertexColors: true });
      const box = new THREE.InstancedMesh(shade(rbox(0.42, 0.36, 0.42, 0.02)), bm(0xffffff), P.length), rb = new THREE.InstancedMesh(shade(mergeGeometries([rbox(0.07, 0.366, 0.426, 0.004), rbox(0.426, 0.366, 0.07, 0.004)])), bm(0xd6a64a), P.length), m4 = new THREE.Matrix4(), c = new THREE.Color(), cols = [0x8e1720, 0x1c4a2e, 0x22365f, 0xb08a4c, 0x4a2340, 0xe9dfcc];
      P.forEach(([x, y, z, a], k) => { m4.makeRotationY(a).setPosition(x, y, z); box.setMatrixAt(k, m4); rb.setMatrixAt(k, m4); box.setColorAt(k, c.setHex(cols[(sr() * 6) | 0])); }); box.userData.noBake = rb.userData.noBake = true; wh.add(box, rb); }
    { const p = st.L(0, 2.2, -6.0); st.whLight = addLight(factoryLights, 0xffc070, 0, 8, p.x, p.y, p.z, 1.4); }
    st.elfLocal = new V3(1.0, 0, -0.55); st.compLocal = [new V3(-1.0, 0, -0.55), new V3(1.5, 0, -1.05)]; st.boardPose = { pos: new V3(-2.35, 2.35, -2.3), ry: 0.6 };
    st.open = 0;
    st.onReset = () => { st.open = 0; };
    st.onSolvedQuiet = () => { st.open = 1; };
    st.onSolve = () => { if (synth.ctx) { const t0 = synth.ctx.currentTime + 0.1; [440, 493.88, 523.25, 587.33, 659.25, 880].forEach((f, k) => pianoNote(f, t0 + k * 0.16, 0.45, st.L(0, 1, -0.6))); } synth.play('cheer', 0.8, 1, st.L(0, 1.5, -2)); setTimeout(() => synth.play('creak', 1, 0.6, st.L(0, 1.5, -3.2)), 400); for (let k = 0; k < 4; k++) setTimeout(() => sparkBurst(st.L(rnd(-1, 1), 2, -3), 20, [0xffe08a, 0xff6a5a, 0x8ad0ff][k % 3]), k * 300); };
    st.fx = (dt, t) => {
      const hf = st.cfg.hold ? st.holdT / st.cfg.hold : 0; st.gears.forEach(g => { g.m.rotation.z += g.sp * (0.3 + hf * 9 + (st.solved ? 4 : 0)) * dt; });
      if (st.solved) st.open = Math.min(1, st.open + dt * 0.35); const o = smooth(st.open);
      st.gears.forEach(g => g.m.scale.setScalar(Math.max(0.001, 1 - o * 1.6))); st.leaves[0].rotation.y = -1.3 * o; st.leaves[1].rotation.y = 1.3 * o; st.whLight.intensity = 9 * o;
    };
  }
};
function makeCookie(pos, area, hidden = false) {
  const m = new THREE.Group(); const disc = addMesh(m, new THREE.CylinderGeometry(0.045, 0.045, 0.014, 28), [MAT.gingerbread, MAT.cookie, MAT.cookie]); disc.material = [MAT.gingerbread, MAT.cookie, MAT.cookie];
  const bites = []; for (let k = 0; k < 3; k++) { const b = addMesh(m, new THREE.CylinderGeometry(0.022, 0.022, 0.02, 14), std(0x2a1a14, 1), 0.04 * Math.cos(k * 0.9), 0, 0.04 * Math.sin(k * 0.9)); b.visible = false; bites.push(b); }
  return new Prop({ name: 'Biscotto', kind: 'cookie', mesh: m, half: [0.045, 0.008, 0.045], mass: 0.03, sound: 'soft', area, home: { pos, quat: new Q() }, hidden, respawn: 6,
    init: p => { p.bites = 0; p.biteMeshes = bites; p.biteT = 0; }, onRespawnHook: true,
    behave: (p, dt) => {
      p.biteT -= dt; if (p.state !== 'held' || p.biteT > 0) return;
      _v4.set(p.body.position.x, p.body.position.y, p.body.position.z); const mouth = _v5.copy(headPosV).add(_v3.set(0, -0.07, 0));
      if (_v4.distanceTo(mouth) < 0.15) {
        p.biteT = 0.6; p.bites++; synth.play('crunch', 0.9, rnd(0.9, 1.15), mouth); for (let k = 0; k < 6; k++) bursts.spawn(_v4, new V3(rnd(-0.4, 0.4), rnd(-0.2, 0.4), rnd(-0.4, 0.4)), 0xc8904a, 3, 0.022, 0.8);
        p.biteMeshes.forEach((b, k) => { b.visible = k < p.bites; }); game.ate = true;
        if (p.bites >= 3) { p.hide(true); setTimeout(() => { p.bites = 0; p.biteMeshes.forEach(b => b.visible = false); p.hide(false); }, 8000); }
      }
    } });
}
