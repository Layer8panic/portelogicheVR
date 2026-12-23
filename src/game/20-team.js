'use strict';
/* =========================================================
   SQUADRA DELLE RENNE E SLITTA, VOLO FINALE
   ========================================================= */
const TEAM_X = -2.6;
const team = { group: new THREE.Group(), deer: [], sleigh: null, state: 'parked', s: 0, v: 0, curve: null, trail: null };
function buildTeam() {
  const T = team.group; T.position.set(TEAM_X, 0, 10); T.userData.dynamic = true; scene.add(T);
  team.sleigh = buildSleigh(); T.add(team.sleigh); team.sleighBlob = blobAt(T, 0, 0.006, 0, 1.6, 2.6);
  team.curve = new THREE.CatmullRomCurve3([[0, 0, 10], [0, 0, 18], [0, 0.6, 25], [1, 4, 34], [8, 11, 44], [24, 19, 46], [40, 27, 28], [42, 35, -6], [18, 42, -34], [-28, 50, -46], [-90, 62, -30]].map(([x, y, z]) => new V3(x + TEAM_X, y, z)));
  { const n = 500, p = new Float32Array(n * 3).fill(-200); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); team.trail = new THREE.Points(g, new THREE.PointsMaterial({ map: TEX.sparkle, size: 0.25, color: 0xffe08a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); team.trail.frustumCulled = false; scene.add(team.trail); team.trailI = 0; team.trailLife = new Float32Array(n); team.trailVel = new Float32Array(n * 3); }
  const place = proto => {
    const spots = [[0.55, 2.4], [-0.55, 2.4], [0.55, 4.0], [-0.55, 4.0], [0.55, 5.6], [-0.55, 5.6], [0.55, 7.2], [-0.55, 7.2], [0, 8.8]];
    spots.forEach(([x, z], k) => { const d = new Reindeer(proto, { lead: k === 8 }); d.group.position.set(x, 0, z); T.add(d.group); team.deer.push(d); });
    // redini dorate
    for (const sx of [-1, 1]) { const pts = [new V3(sx * 0.35, 0.95, 0.8)]; for (const z of [2.4, 4.0, 5.6, 7.2]) pts.push(new V3(sx * 0.86, 0.98, z), new V3(sx * 0.84, 0.9, z + 0.75)); pts.push(new V3(sx * 0.3, 1.05, 8.6)); T.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.009, 6, false), MAT.leather)); }
  };
  place(null);
}
team.takeoff = function () { if (!santa.seat) { const seat = this.sleigh.userData.seat; seat.attach(santa.root); santa.root.position.set(0, 0, 0); santa.root.rotation.set(0, 0, 0); santa.seat = seat; santa.mode = 'sit'; } this.state = 'run'; this.s = 0; this.v = 0; this.bank = 0; this.prevHeading = null; santa.mode = 'sitwave'; music.play('finale', 0.45); synth.play('fanfare', 0.7); synth.play('bell', 0.8, 1, this.group.position); };
team.reset = function () { this.state = 'parked'; this.s = 0; this.v = 0; this.group.position.set(TEAM_X, 0, 10); this.group.rotation.set(0, 0, 0); this.group.visible = true; };
team.update = function (dt, t) { if (this.sleighBlob) { this.sleighBlob.visible = this.group.position.y < 0.2; this.sleighBlob.position.copy(this.sleigh.position); this.sleighBlob.position.y = 0.01; }
  if (this.state === 'run') {
    this.v = Math.min(16, this.v + dt * (this.v < 4 ? 1.6 : 3.2)); this.s += this.v * dt; const L = this.curve.getLength(), u = Math.min(1, this.s / L);
    this.curve.getPointAt(u, this.group.position); const tan = this.curve.getTangentAt(u, _v4); this.group.lookAt(_v5.copy(this.group.position).add(tan));
    // la slitta si inclina in curva come un aereo, e all'inizio impenna leggermente
    const heading = Math.atan2(tan.x, tan.z); if (this.prevHeading === null) this.prevHeading = heading; let dh = heading - this.prevHeading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.prevHeading = heading;
    this.bank += (clamp(-dh / Math.max(dt, 1e-3) * 0.35, -0.55, 0.55) - this.bank) * Math.min(1, dt * 2); this.group.rotateZ(this.bank);
    if (this.s < 30) this.group.rotateX(-0.12 * Math.sin(Math.PI * this.s / 30));
    this.bellT = (this.bellT || 0) - dt; if (this.bellT <= 0) { this.bellT = 0.28; synth.play('sleighbell', 0.5, rnd(0.95, 1.1), this.group.position); }
    const a = this.trail.geometry.attributes.position.array;
    for (let k = 0; k < 6; k++) { const i = this.trailI++ % this.trailLife.length; this.group.localToWorld(_v1.set(rnd(-0.6, 0.6), rnd(0, 0.3), rnd(-1.2, 9))); a[i * 3] = _v1.x; a[i * 3 + 1] = _v1.y; a[i * 3 + 2] = _v1.z; this.trailLife[i] = 2.5; }
    if (u >= 1) { this.state = 'gone'; this.group.visible = false; }
  }
  const a = this.trail.geometry.attributes.position.array; for (let i = 0; i < this.trailLife.length; i++) if (this.trailLife[i] > 0) { this.trailLife[i] -= dt; a[i * 3 + 1] -= dt * 0.4; if (this.trailLife[i] <= 0) a[i * 3 + 1] = -200; }
  this.trail.geometry.attributes.position.needsUpdate = true;
  const sp = this.state === 'run' ? this.v : 0; this.deer.forEach((d, k) => { d.update(dt, t, sp); if (!d.base) d.base = d.group.position.clone(); if (this.state === 'run') { const lift = Math.min(1, this.v / 6); d.group.position.y = d.base.y + Math.sin(t * 6 + k * 0.7) * 0.08 * lift + (this.group.position.y > 1 ? 0.15 * Math.sin(t * 2 + k) : 0); d.group.position.x = d.base.x + Math.sin(t * 1.7 + k) * 0.05 * lift; } else d.group.position.copy(d.base); });
  // le renne a riposo sbuffano nuvolette nel freddo
  if (this.state === 'parked' && this.group.visible) { this.breathT = (this.breathT || 0) - dt; if (this.breathT <= 0) { this.breathT = rnd(0.6, 1.4); const d = this.deer[(Math.random() * this.deer.length) | 0]; if (d) { d.head.localToWorld(_v1.set(0, -0.07, 0.27)); for (let q = 0; q < 3; q++) bursts.spawn(_v1, new V3(rnd(-0.05, 0.05), rnd(0.05, 0.15), rnd(-0.05, 0.05)).add(_v2.set(0, 0, 0.25).applyQuaternion(d.head.getWorldQuaternion(_q2))), 0xe8f0ff, 0, 0.09, 1.2); } } }
};
