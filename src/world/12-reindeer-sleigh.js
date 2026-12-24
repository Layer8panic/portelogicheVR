'use strict';
/* =========================================================
   RENNE (modello animato Horse.glb di three.js trasformato in renna)
   e SLITTA
   ========================================================= */
const ANTLER = patch(std(0x9a7f5c, 0.7), { detail: TEX.d_wood, ds: [3, 5], dc: 0.6, dn: 0.6 });
function antlerPair(scale) {
  const g = new THREE.Group(), m = ANTLER;
  for (const s of [-1, 1]) {
    const main = [new V3(s * 0.045, 0, 0), new V3(s * 0.07, 0.1, -0.03), new V3(s * 0.13, 0.22, -0.08), new V3(s * 0.19, 0.34, -0.04), new V3(s * 0.2, 0.45, 0.04)];
    addMesh(g, taperTube(main, 0.016, 0.006, 20, 8), m);
    for (const [t, dx, dy, dz] of [[0.35, 0.02, 0.1, 0.07], [0.6, 0.05, 0.11, 0.06], [0.82, -0.02, 0.09, 0.08]]) {
      const c = new THREE.CatmullRomCurve3(main).getPointAt(t);
      addMesh(g, taperTube([c, new V3(c.x + s * dx * 0.5, c.y + dy * 0.6, c.z + dz * 0.5), new V3(c.x + s * dx, c.y + dy, c.z + dz)], 0.0095, 0.004, 10, 6), m);
    }
  }
  g.scale.setScalar(scale); return g;
}
// renna procedurale con scheletro vero: zampe a due segmenti, collo, testa, orecchie, coda.
// Galoppo "rotatorio" come quello reale (le quattro zampe sfasate), bob del corpo e cenni della testa.
class Reindeer {
  constructor(proto, opts = {}) {
    this.group = new THREE.Group(); this.lead = !!opts.lead; this.phase = Math.random() * TAU; this.speed = 0; this.gait = 0; this.idleT = rnd(2, 6); this.look = 0; this.lookT = 0;
    if (!Reindeer.M) Reindeer.M = [furry(0x6e4a30, { len: 0.02, den: 250, grav: 0.5, curl: 0.12, k: 0.4 }), furry(0x7a5638, { len: 0.02, den: 250, grav: 0.5, curl: 0.12, k: 0.4 }), furry(0x3e2819, { len: 0.012, den: 260, grav: 0.4, curl: 0.1, k: 0.3 }), furry(0xcdbb9c, { len: 0.045, den: 170, grav: 1.1, curl: 0.3, k: 0.5 }), std(0x16100c, 0.45)];
    const FUR = Reindeer.M[this.lead ? 1 : 0], DARK = Reindeer.M[2], CREAM = Reindeer.M[3], HOOF = Reindeer.M[4];
    const B = this.body = new THREE.Group(); B.position.y = 0.92; this.group.add(B);
    this.blob = blobAt(this.group, 0, 0.006, 0, 0.62, 1.45);
    addMesh(B, new THREE.SphereGeometry(0.27, 28, 20), FUR, 0, 0, 0, 0, 0, 0, 0.9, 0.95, 1.9);
    addMesh(B, new THREE.SphereGeometry(0.25, 24, 18), FUR, 0, 0.02, 0.3, 0, 0, 0, 0.95, 1.05, 1.0);
    addMesh(B, new THREE.SphereGeometry(0.24, 24, 18), FUR, 0, 0.03, -0.32, 0, 0, 0, 0.95, 1.0, 1.0);
    addMesh(B, new THREE.SphereGeometry(0.2, 20, 14), CREAM, 0, -0.12, 0.05, 0, 0, 0, 0.85, 0.6, 1.7);
    addMesh(B, fluffy(0.16, 0.12, 5, 24, 18, 7), CREAM, 0, 0.02, 0.5, 0, 0, 0, 1, 1.1, 0.8);
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.12, -0.55); B.add(this.tail); addMesh(this.tail, fluffy(0.07, 0.15, 5, 16, 12, 3), CREAM, 0, -0.03, -0.02, 0, 0, 0, 0.9, 1.2, 0.8);
    // collo e testa
    this.neck = new THREE.Group(); this.neck.position.set(0, 0.12, 0.42); B.add(this.neck);
    addMesh(this.neck, taperTube([new V3(0, 0, 0), new V3(0, 0.16, 0.08), new V3(0, 0.33, 0.16)], 0.13, 0.08, 16, 14), FUR);
    addMesh(this.neck, fluffy(0.1, 0.12, 5, 20, 14, 2), CREAM, 0, 0.08, 0.13, 0, 0, 0, 0.9, 1.3, 0.7);
    const H = this.head = new THREE.Group(); H.position.set(0, 0.36, 0.17); this.neck.add(H);
    addMesh(H, new THREE.SphereGeometry(0.11, 24, 18), FUR, 0, 0, 0, 0, 0, 0, 0.95, 0.95, 1.1);
    addMesh(H, new THREE.CapsuleGeometry(0.058, 0.1, 8, 20), FUR, 0, -0.04, 0.105, Math.PI / 2 + 0.35);
    addMesh(H, new THREE.SphereGeometry(0.05, 16, 12), CREAM, 0, -0.08, 0.15, 0, 0, 0, 1, 0.7, 1.15);
    this.nose = addMesh(H, new THREE.SphereGeometry(0.034, 16, 12), this.lead ? MAT.leather : MAT.leather, 0, -0.066, 0.212);
    for (const sx of [-1, 1]) addMesh(H, new THREE.SphereGeometry(0.008, 8, 6), std(0x1a0e0a, 0.6), sx * 0.018, -0.078, 0.228);
    // collare con campanellino
    addMesh(this.neck, new THREE.TorusGeometry(0.1, 0.018, 10, 32), MAT.red, 0, 0.24, 0.12, -1.12); addMesh(this.neck, new THREE.SphereGeometry(0.03, 12, 10), MAT.gold, 0, 0.17, 0.21);
    for (const sx of [-1, 1]) {
      const lid = makeEye(H, sx * 0.065, 0.03, 0.075, 0.024, 0x1a0e08, DARK); lid.rotation.x = -1.05; (this.lids || (this.lids = [])).push(lid);
      const ear = new THREE.Group(); ear.position.set(sx * 0.085, 0.07, -0.02); ear.rotation.z = sx * -1.0; H.add(ear); addMesh(ear, new THREE.ConeGeometry(0.035, 0.12, 12), FUR, 0, 0.06, 0, 0, 0, 0, 1, 1, 0.45); addMesh(ear, new THREE.ConeGeometry(0.022, 0.08, 10), CREAM, 0, 0.05, 0.008, 0, 0, 0, 1, 1, 0.3);
      (this.ears || (this.ears = [])).push(ear);
    }
    this.antlers = antlerPair(0.8); this.antlers.position.set(0, 0.08, -0.03); H.add(this.antlers);
    // zampe: anca/spalla → ginocchio → zoccolo
    this.legs = [];
    for (const [x, z, front] of [[0.12, 0.36, 1], [-0.12, 0.36, 1], [0.12, -0.36, 0], [-0.12, -0.36, 0]]) {
      const hip = new THREE.Group(); hip.position.set(x, -0.04, z); B.add(hip);
      addMesh(hip, taperTube([new V3(0, 0.05, 0), new V3(0, -0.2, front ? 0.01 : -0.03), new V3(0, -0.42, 0)], front ? 0.075 : 0.09, 0.045, 12, 10), FUR);
      const knee = new THREE.Group(); knee.position.y = -0.42; hip.add(knee);
      addMesh(knee, taperTube([new V3(0, 0, 0), new V3(0, -0.2, 0), new V3(0, -0.4, 0)], 0.04, 0.032, 10, 8), DARK);
      addMesh(knee, pelliccia(0.04, 0.016, 0.3, 8, 24, 6), CREAM, 0, -0.36, 0, Math.PI / 2);
      addMesh(knee, new THREE.SphereGeometry(0.046, 14, 10), HOOF, 0, -0.43, 0.012, 0, 0, 0, 0.9, 0.62, 1.15);
      this.legs.push({ hip, knee, front, x });
    }
    // finimenti rossi con campanelli d'oro
    addMesh(B, new THREE.TorusGeometry(0.3, 0.028, 10, 40), MAT.red, 0, 0, 0.2, 0, 0, 0, 0.95, 1.0, 1);
    for (let k = 0; k < 7; k++) { const a = -1.3 + k * 0.43; addMesh(B, new THREE.SphereGeometry(0.03, 12, 8), MAT.gold, Math.sin(a) * 0.29, -Math.cos(a) * 0.3, 0.22); }
    addMesh(B, rbox(0.3, 0.04, 0.5, 0.02), MAT.red, 0, 0.27, 0.05); addMesh(B, rbox(0.12, 0.05, 0.12, 0.02), MAT.gold, 0, 0.29, 0.05);
    if (this.lead) {
      // Stella, la capofila, porta una lanterna a stella dorata appesa al petto
      this.star = addMesh(B, starGeo(0.09, 0.028), glowMat(0xffb040, 2.2), 0, -0.12, 0.62);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.soft, color: 0xffb860, opacity: 0.35, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(0.5, 0.5, 1); halo.position.copy(this.star.position); B.add(halo); this.halo = halo;
    }
    bakeNode(B); bakeNode(this.neck); bakeNode(H); this.legs.forEach(l => { bakeNode(l.hip); bakeNode(l.knee); });
  }
  headPos(out) { return this.head.getWorldPosition(out); }
  update(dt, t, speed) {
    if (this.blob) this.blob.visible = this.group.getWorldPosition(_v3).y < 0.3;
    this.speed = speed; const run = clamp(speed / 3, 0, 1); this.gait += (run - this.gait) * Math.min(1, dt * 3); const g = this.gait;
    const flying = speed > 0.05 && this.group.parent && this.group.parent.position.y > 0.8;
    this.phase += dt * (g > 0.02 ? 9.5 : 0); const p = this.phase;
    // galoppo: sfasamenti tipici (anteriori vicini, posteriori in opposizione)
    const off = [0, 0.35, Math.PI, Math.PI + 0.35], amp = flying ? 0.45 : 0.75;
    this.legs.forEach((l, k) => {
      const ph = p + off[k], sw = Math.sin(ph);
      const hipA = g * amp * sw + (flying ? (l.front ? -0.5 : 0.55) * g : 0);
      const lift = Math.max(0, Math.cos(ph)), kneeA = l.front ? g * lift * 1.2 : g * (0.25 + lift * 0.7);
      const paw = (!g && this.pawT > 0 && k === 0) ? Math.max(0, Math.sin(this.pawT * 9)) : 0;
      l.hip.rotation.x = -hipA - paw * 0.35; l.knee.rotation.x = kneeA + paw * 1.1;
    });
    const bob = g * Math.abs(Math.sin(p)) * 0.06; this.body.position.y = 0.92 + bob; this.body.rotation.x = g * 0.06 * Math.sin(p * 2);
    // a riposo: respiro, orecchie, coda, testa che si guarda intorno
    this.idleT -= dt; if (this.idleT <= 0) { this.idleT = rnd(2.5, 6); this.lookT = rnd(-0.6, 0.6); const r = Math.random(); if (r < 0.3) this.pawT = 1.2; else if (r < 0.5) this.grazeT = 2.5; }
    this.pawT = Math.max(0, (this.pawT || 0) - dt); this.grazeT = Math.max(0, (this.grazeT || 0) - dt); const graze = g < 0.05 ? smooth(Math.min(1, this.grazeT, 2.5 - this.grazeT)) : 0;
    this.look += (this.lookT * (1 - g) - this.look) * Math.min(1, dt * 2);
    this.neck.rotation.x = -0.1 + g * 0.25 * Math.sin(p * 2 + 0.5) + (1 - g) * 0.04 * Math.sin(t * 1.3 + this.phase) + graze * 1.0;
    this.neck.rotation.y = this.look; this.head.rotation.x = 0.25 - g * 0.15;
    this.ears.forEach((e, k) => { e.rotation.x = 0.15 * Math.sin(t * (k ? 3.1 : 2.3) + this.phase) * Math.max(0, Math.sin(t * 0.7 + k)); });
    this.tail.rotation.x = -0.4 + 0.25 * Math.sin(t * 6 + this.phase) * (0.3 + g);
    this.body.scale.y = 1 + 0.012 * Math.sin(t * 2.2 + this.phase) * (1 - g);
    this.blinkT = (this.blinkT || rnd(2, 5)) - dt; if (this.blinkT <= 0) { this.blinkT = rnd(2.5, 6); this.blink = 1; } this.blink = Math.max(0, (this.blink || 0) - dt * 7); const lidA = lerp(-1.05, 1.55, this.blink > 0.5 ? (1 - this.blink) * 2 : this.blink * 2); this.lids.forEach(l => { l.rotation.x = lidA; });
    if (this.halo) { const q = 0.85 + 0.15 * Math.sin(t * 5); this.halo.scale.set(0.5 * q, 0.5 * q, 1); this.star.rotation.z += dt; }
  }
}
function buildSleigh() {
  const g = new THREE.Group(), LAC = MAT.red, TRIM = MAT.gold;
  const s = new THREE.Shape();
  s.moveTo(-1.0, 0.25); s.lineTo(0.75, 0.25); s.bezierCurveTo(1.05, 0.25, 1.15, 0.5, 1.05, 0.75); s.bezierCurveTo(0.98, 0.9, 0.8, 0.88, 0.82, 0.75);
  s.bezierCurveTo(0.84, 0.62, 0.7, 0.55, 0.5, 0.62); s.lineTo(-0.45, 0.62); s.bezierCurveTo(-0.55, 0.62, -0.6, 0.72, -0.62, 1.05); s.bezierCurveTo(-0.64, 1.25, -0.9, 1.32, -1.02, 1.15); s.bezierCurveTo(-1.1, 1.0, -1.05, 0.6, -1.0, 0.25);
  const side = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 24 }); side.rotateY(-Math.PI / 2);
  const outline = s.getPoints(60).map(p => new V3(0, p.y, p.x));
  for (const x of [0.6, -0.53]) { addMesh(g, side, LAC, x, 0, 0); addMesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(outline.map(q => new V3(x + (x > 0 ? -0.035 : -0.035), q.y, q.z)), true), 160, 0.018, 8, true), TRIM); }
  addMesh(g, rbox(1.1, 0.06, 1.7, 0.03), LAC, 0, 0.28, -0.12);
  addMesh(g, rbox(1.12, 0.5, 0.08, 0.04), LAC, 0, 0.5, 0.78, -0.15);
  addMesh(g, rbox(1.0, 0.14, 0.55, 0.06), MAT.velvetGreen, 0, 0.62, -0.2);
  addMesh(g, rbox(1.0, 0.55, 0.12, 0.06), MAT.velvetGreen, 0, 0.9, -0.52, -0.18);
  for (const sx of [-1, 1]) {
    const run = [new V3(sx * 0.48, 0.03, -1.15), new V3(sx * 0.48, 0.0, -0.6), new V3(sx * 0.48, 0.0, 0.6), new V3(sx * 0.48, 0.07, 1.1), new V3(sx * 0.48, 0.3, 1.32), new V3(sx * 0.48, 0.52, 1.25), new V3(sx * 0.48, 0.5, 1.08), new V3(sx * 0.48, 0.38, 1.12)];
    addMesh(g, taperTube(run, 0.026, 0.02, 80, 10), TRIM);
    for (const z of [-0.8, 0, 0.7]) addMesh(g, new THREE.CylinderGeometry(0.018, 0.018, 0.25, 8), TRIM, sx * 0.48, 0.13, z);
    for (let k = 0; k < 3; k++) addMesh(g, new THREE.TorusGeometry(0.07, 0.012, 8, 20, Math.PI * 1.5), TRIM, sx * 0.64, 0.45, -0.5 + k * 0.4, 0, Math.PI / 2, k);
    lantern(g, sx * 0.6, 0.9, 0.86, 0.75);
  }
  // sacco dei regali e pacchi
  addMesh(g, fluffy(0.4, 0.16, 5, 72, 54, 2), MAT.sack, 0, 0.85, -0.85, 0, 0, 0, 1.05, 1.1, 0.75);
  addMesh(g, fluffyTorus(0.11, 0.025, 0.3, 8), std(0xd9b46a, 0.8), 0, 1.3, -0.85, Math.PI / 2);
  srand(99);
  // la slitta è carica fino all'orlo: un disegno solo per tutti i pacchi, più quelli che spuntano dal sacco
  { const L = [], P = (x, y, z, w, h, d, ry, k, rx = 0, rz = 0) => L.push(paccoGeo(w, h, d, PACK_C[k % 8], PACK_R[(k + (k >> 3)) % 8]).rotateZ(rz).rotateX(rx).rotateY(ry).translate(x, y, z)); let k = 0;
    for (let y = 0; y < 4; y++) for (const q of [-1, 1]) for (const z of [-0.93, -0.69]) { const h = srr(0.19, 0.25); P(q * srr(0.3, 0.36), 0.31 + y * 0.235, z + srr(-0.02, 0.02), srr(0.24, 0.32), h, srr(0.19, 0.23), srr(-0.18, 0.18), k++); }
    for (const [x, y, z, w, ry, rx, rz] of [[-0.12, 1.2, -0.92, 0.2, 0.5, -0.25, 0.3], [0.13, 1.21, -0.86, 0.19, -0.4, -0.2, -0.32], [0.0, 1.27, -0.79, 0.17, 0.2, 0.3, 0.1], [0.02, 1.3, -0.97, 0.16, 1.1, -0.4, -0.05]]) P(x, y, z, w, w * 1.05, w * 0.9, ry, k++, rx, rz); addMesh(g, mergeGeometries(L), PACK_M);
    addMesh(g, TOYS[4], TOY_MAT, -0.27, 1.27, -0.74, 0, 0.6, 0, 1.3); addMesh(g, TOYS[9], TOY_MAT, 0.29, 1.27, -0.8, 0, -0.5, 0, 1.3); }
  g.userData.seat = new THREE.Object3D(); g.userData.seat.position.set(0, 0.36, -0.22); g.add(g.userData.seat);
  return g;
}
