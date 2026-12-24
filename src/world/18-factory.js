'use strict';
/* =========================================================
   LA FABBRICA DEI GIOCATTOLI
   ========================================================= */
const FC = new V3(0, 0, -40);
const headPosV = new V3();
// il Grande Albero: sette anelli e una stella, spenti finché non si riparano le macchine
const tree = { obj: null, lit: 0, v: new Array(7).fill(0), starV: 0,
  set(n, now) { this.lit = n; if (now) { this.v = this.v.map((x, k) => (k < n ? 1 : 0)); this.apply(); } },
  star(u) { this.starV = u; this.apply(); },
  ringPoint(k, ang) { const u = 0.08 + k * 0.133, r = treeR(u, TREE_R); return new V3(Math.sin(ang) * r, TREE_H * (0.1 + u * 0.9), -40 + Math.cos(ang) * r); },
  update(dt, t) { let ch = false; for (let k = 0; k < 7; k++) { const g = k < this.lit ? 1 : 0; if (Math.abs(g - this.v[k]) > 0.002) { this.v[k] += (g - this.v[k]) * (1 - Math.exp(-dt * 2.4)); ch = true; } } if (ch) this.apply(); this.halo.scale.setScalar(2.9 + 0.25 * Math.sin(t * 2)); },
  apply() { const s = this.v.reduce((a, b) => a + b, 0) / 7; this.obj.userData.rings.forEach((r, k) => r.userData.set(this.v[k])); this.starMat.emissiveIntensity = 3.2 * this.starV; this.halo.material.opacity = 0.62 * this.starV; G.uTree.value = 0.02 + 0.8 * s + 0.35 * this.starV; this.lamps.forEach(l => { l.intensity = l.userData.base = 16 * s + 8 * this.starV; }); }
};
// il grande pulsante rosso che accende la stella
const starBtn = { done: false, armed: false, arm(on) { this.done = false; this.armed = on; this.grp.visible = true; this.cap.position.y = 0; }, update(dt, t) { if (!this.grp) return; const show = game.phase === 'tree'; this.rise = clamp((this.rise || 0) + dt * (show ? 1.2 : -3), 0, 1); this.grp.visible = this.rise > 0.01; this.grp.position.y = -1.15 * (1 - smooth(this.rise)); this.m.emissiveIntensity = this.armed && !this.done ? 0.9 + 0.7 * Math.sin(t * 5) : 0.08; const ty = this.done ? -0.035 : 0; this.cap.position.y += (ty - this.cap.position.y) * Math.min(1, dt * 14); } };
function buildStarButton(P0) {
  const g = starBtn.grp = new THREE.Group(); g.position.set(0, 0, -32.32); g.userData.dynamic = true; P0.add(g); addMesh(g, latheS([[0.001, 0], [0.24, 0], [0.24, 0.05], [0.13, 0.12], [0.11, 0.7], [0.17, 0.86], [0.2, 0.93], [0.2, 0.97], [0.001, 0.98]], 48, 50), MAT.candy); addMesh(g, new THREE.TorusGeometry(0.2, 0.014, 10, 56), MAT.gold, 0, 0.96, 0, Math.PI / 2); addMesh(g, new THREE.CylinderGeometry(0.155, 0.17, 0.05, 48), MAT.gold, 0, 0.99, 0);
  starBtn.m = new THREE.MeshPhysicalMaterial({ color: 0xa00d14, emissive: 0xff2020, emissiveIntensity: 0.1, roughness: 0.25, clearcoat: 1 }); const c = starBtn.cap = new THREE.Group(); g.add(c); addMesh(c, new THREE.SphereGeometry(0.13, 48, 20, 0, TAU, 0, Math.PI / 2), starBtn.m, 0, 1.01, 0, 0, 0, 0, 1, 0.55, 1); addMesh(c, starGeo(0.05, 0.01), MAT.gold, 0, 1.083, 0, -Math.PI / 2);
  const b = { radius: 0.15, wasInside: false, getCenter: () => c.localToWorld(_v3.set(0, 1.05, 0)), press: () => { if (!starBtn.armed || starBtn.done || game.phase !== 'tree') return false; starBtn.done = true; synth.play('click', 1, 0.6, b.getCenter()); lightStar(); return true; }, click: () => b.press() }; tagTargets(c, b); pokeables.push(b); nav('factory', -0.22, 0.22, -32.54, -32.1);
}
const factoryFx = { conveyor: null, gifts: [], stars: [] };
function buildFactory() {
  const G = factoryGroup;
  const fl = flag(new THREE.Mesh(planeM(24, 20), MAT.factoryFloor), 56); fl.rotation.x = -Math.PI / 2; fl.position.copy(FC); G.add(fl);
  const brickS = factoryFx.brickMat = MAT.brick;
  const WY0 = 3.2, WY1 = 6.4, WW = 1.7;
  const back = new THREE.Mesh(wallShape(-12, 12, 8, [[-8, WW, WY0, WY1], [-4, WW, WY0, WY1], [4, WW, WY0, WY1], [8, WW, WY0, WY1], [0, 2.6, 0, 3.5]], true), brickS); back.position.z = -50; G.add(flag(back, 40));
  const front = new THREE.Mesh(wallShape(-12, 12, 8, [[-8, WW, WY0, WY1], [-4, WW, WY0, WY1], [4, WW, WY0, WY1], [8, WW, WY0, WY1]], true), brickS); front.position.z = -30; front.rotation.y = Math.PI; G.add(flag(front, 40));
  const left = new THREE.Mesh(wallShape(30, 50, 8, [[34, WW, WY0, WY1], [40, WW, WY0, WY1], [46, WW, WY0, WY1]], true), brickS); left.position.x = -12; left.rotation.y = Math.PI / 2; G.add(flag(left, 40));
  const right = new THREE.Mesh(wallShape(-50, -30, 8, [[-46, WW, WY0, WY1], [-40, WW, WY0, WY1], [-34, WW, WY0, WY1]], true), brickS); right.position.x = 12; right.rotation.y = -Math.PI / 2; G.add(flag(right, 40));
  // tetto di vetro: travi, vetri e neve sui bordi. Da sotto si vedono l'aurora e i fiocchi che scendono
  // al centro la trave si interrompe e lascia un lucernario libero sopra la stella
  for (let x = -12; x <= 12; x += 4) for (const [z, l] of x ? [[-40, 20.4]] : [[-46.1, 8.2], [-33.9, 8.2]]) { addMesh(G, rbox(0.22, 0.34, l, 0.04), MAT.beam, x, 7.95, z); addMesh(G, rbox(0.34, 0.12, l, 0.05), MAT.snow, x, 8.2, z); }
  for (let z = -50; z <= -30; z += 4) { addMesh(G, rbox(24.2, 0.24, 0.18, 0.04), MAT.beam, 0, 7.9, z); addMesh(G, rbox(24.2, 0.1, 0.28, 0.045), MAT.snow, 0, 8.16, z); }
  for (let x = -10; x <= 10; x += 4) addMesh(G, rbox(0.05, 0.06, 20, 0.012), MAT.iron, x, 8.04, -40); for (let z = -48; z <= -32; z += 4) if (z !== -40) addMesh(G, rbox(24, 0.06, 0.05, 0.012), MAT.iron, 0, 8.04, z);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(24, 20), new THREE.MeshBasicMaterial({ map: canvasTex(1024, 1024, (g, w) => { g.clearRect(0, 0, w, w); srand(17); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) { const x0 = i * w / 6, y0 = j * w / 5, W1 = w / 6, H1 = w / 5; for (let k = 0; k < 70; k++) { const e = srr(0, 1), s2 = (sr() * 4) | 0, d = Math.pow(sr(), 3) * 26, x = s2 === 0 ? d : s2 === 1 ? W1 - d : e * W1, y = s2 === 2 ? d : s2 === 3 ? H1 - d : e * H1, r = srr(8, 26); const gr = g.createRadialGradient(x0 + x, y0 + y, 0, x0 + x, y0 + y, r); gr.addColorStop(0, 'rgba(225,235,255,0.2)'); gr.addColorStop(1, 'rgba(225,235,255,0)'); g.fillStyle = gr; g.fillRect(x0 + x - r, y0 + y - r, r * 2, r * 2); } } }), transparent: true, depthWrite: false, side: THREE.DoubleSide, color: 0x8ea4d0 })); m.rotation.x = Math.PI / 2; m.position.set(0, 8.1, -40); m.userData.noBake = true; m.raycast = () => {}; G.add(m); }
  // cornici ad arco delle finestre con neve sul davanzale
  const archFrame = (cx, cz, ry) => { const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; G.add(g); const r = WW / 2, pts = [new V3(-r, WY0, 0), new V3(-r, WY1 - r, 0)]; for (let k = 1; k < 12; k++) { const a = Math.PI - k / 12 * Math.PI; pts.push(new V3(Math.cos(a) * r, WY1 - r + Math.sin(a) * r, 0)); } pts.push(new V3(r, WY1 - r, 0), new V3(r, WY0, 0)); addMesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.06, 8, false), MAT.white, 0, 0, 0.04); addMesh(g, rbox(WW + 0.3, 0.12, 0.35, 0.05), MAT.snow, 0, WY0, 0.1); addMesh(g, new THREE.PlaneGeometry(WW, WY1 - WY0 - 0.5), MAT.glass, 0, (WY0 + WY1) / 2 - 0.25, -0.05); for (const x of [-0.28, 0.28]) addMesh(g, rbox(0.04, WY1 - WY0 - 0.1, 0.05, 0.01), MAT.iron, x, (WY0 + WY1) / 2 - 0.05, -0.02); for (const y of [0.8, 1.6, 2.4]) addMesh(g, rbox(WW, 0.04, 0.05, 0.01), MAT.iron, 0, WY0 + y, -0.02); };
  for (const x of [-8, -4, 4, 8]) { archFrame(x, -49.97, 0); archFrame(x, -30.03, Math.PI); }
  for (const z of [-34, -40, -46]) { archFrame(-11.97, z, Math.PI / 2); archFrame(11.97, z, -Math.PI / 2); }
  // zoccolatura in legno e colonne a bastoncino di zucchero
  for (const [x, z, w, ry] of [[-6.7, -49.96, 10.6, 0], [6.7, -49.96, 10.6, 0], [0, -30.04, 24, Math.PI], [-11.96, -40, 20, Math.PI / 2], [11.96, -40, 20, -Math.PI / 2]]) { addMesh(G, rbox(w, 1.1, 0.06, 0.02), MAT.wood, x, 0.55, z, 0, ry); addMesh(G, rbox(w, 0.08, 0.1, 0.03), MAT.gold, x, 1.12, z, 0, ry); }
  const candyS = MAT.candy.clone(); candyS.map = tx(TEX.candy, 1, 4);
  for (const [x, z] of [[-11.6, -30.4], [11.6, -30.4], [-11.6, -49.6], [11.6, -49.6], [-11.6, -37], [-11.6, -43], [11.6, -37], [11.6, -43], [-6, -49.6], [6, -49.6], [-6, -30.4], [6, -30.4]]) { addMesh(G, new THREE.CylinderGeometry(0.28, 0.32, 8, 24), candyS, x, 4, z); addMesh(G, new THREE.SphereGeometry(0.34, 20, 12), MAT.gold, x, 8, z); }
  // ghirlande con fiocchi lungo le pareti
  const wallG = (a, b, n) => { const pts = []; for (let k = 0; k <= n; k++) { const t = k / n; pts.push(new V3(lerp(a.x, b.x, t), 7.0 - Math.abs(Math.sin(t * Math.PI * n / 2)) * 0.5, lerp(a.z, b.z, t))); } G.add(garland(pts, 0.1)); G.add(stringLights(pts.map(p => p.clone().add(new V3(0, -0.08, 0))), n * 6)); for (let k = 0; k <= n; k += 2) { const p = pts[k]; addMesh(G, new THREE.TorusGeometry(0.12, 0.04, 8, 16), MAT.red, p.x, p.y + 0.05, p.z, 0, 0, 0.7); addMesh(G, new THREE.TorusGeometry(0.12, 0.04, 8, 16), MAT.red, p.x, p.y + 0.05, p.z, 0, 0, -0.7); } };
  wallG(new V3(-11.6, 0, -30.6), new V3(-11.6, 0, -49.4), 8); wallG(new V3(11.6, 0, -30.6), new V3(11.6, 0, -49.4), 8); wallG(new V3(-11.4, 0, -49.6), new V3(11.4, 0, -49.6), 10); wallG(new V3(-11.4, 0, -30.4), new V3(11.4, 0, -30.4), 10);
  const s1 = textSign(['FABBRICA DEI GIOCATTOLI DI BABBO NATALE'], 6.0, 0.7, { w: 1536, h: 180 }); s1.position.set(0, 5.2, -30.06); s1.rotation.y = Math.PI; G.add(s1);
  for (const sx of [-1, 1]) { const s = textSign(['BUON NATALE!'], 3.0, 0.6, { w: 1024, h: 200, bg: '#1f6a3a' }); s.position.set(sx * 11.94, 2.4, -40); s.rotation.y = -sx * Math.PI / 2; G.add(s); }
  buildMagicDoor(G, 0, -30.05, Math.PI, false);
  // grande albero centrale con regali e staccionata di zucchero
  const rr = new THREE.Mesh(new THREE.CircleGeometry(3.2, 64), MAT.rugRound); rr.rotation.x = -Math.PI / 2; rr.position.set(0, 0.006, -40); G.add(flag(rr, 60));
  const starMat = STAR_MAT.clone(); starMat.emissiveIntensity = 0; srand(77); const T = christmasTree(TREE_H, TREE_R, { ornaments: 230, lights: 1, rings: 7, starMat }); T.position.copy(FC); G.add(T); factoryFx.tree = T; T.userData.star.scale.setScalar(1.45); T.userData.star.position.y += 0.1; tree.obj = T; tree.starMat = starMat;
  tree.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.soft, color: 0xffb860, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); tree.halo.position.set(0, TREE_H * 1.03 + 0.1, -40); tree.halo.scale.setScalar(5); tree.halo.raycast = () => {}; G.add(tree.halo);
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + 0.2, r = srr(2.0, 2.7), b = giftBox(srr(0.3, 0.6), srr(0.25, 0.5), srr(0.3, 0.6), k, k + 1); b.position.set(Math.cos(a) * r, 0.15, -40 + Math.sin(a) * r); b.rotation.y = a; G.add(b); }
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; addMesh(G, candyCaneGeo(0.7, 0.03), MAT.candy, Math.cos(a) * 3.05, 0, -40 + Math.sin(a) * 3.05, 0, -a); }
  nav('factory', -3.1, 3.1, -43.1, -36.9); addStaticBox(0, 1.5, -40, 1.5, 1.5, 1.5);
  // nastro trasportatore sospeso con i regali
  addMesh(G, new THREE.TorusGeometry(9.3, 0.06, 8, 160), MAT.candy, 0, 6.4, -40, Math.PI / 2);
  const hooks = 24, gb = new THREE.InstancedMesh(rbox(0.36, 0.32, 0.36, 0.04), std(0xffffff, 0.45), hooks), rb = new THREE.InstancedMesh(rbox(0.38, 0.06, 0.38, 0.02), std(0xffd34d, 0.3, { metalness: 0.2 }), hooks), c = new THREE.Color();
  const cols = [0xc8202c, 0x1f6a3a, 0x2b4fa0, 0xf2c45a, 0x7a2a8c, 0xffffff]; for (let k = 0; k < hooks; k++) gb.setColorAt(k, c.setHex(cols[k % cols.length]));
  G.add(gb, rb); factoryFx.conveyor = { gb, rb, n: hooks, t: 0 };
  // stelle luminose appese
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, s = addMesh(G, starGeo(0.35, 0.08), STAR_MAT, Math.cos(a) * 6, 6.9, -40 + Math.sin(a) * 6); s.userData.dynamic = true; factoryFx.stars.push(s); addMesh(G, new THREE.CylinderGeometry(0.004, 0.004, 1.0, 4), MAT.gold, Math.cos(a) * 6, 7.5, -40 + Math.sin(a) * 6); }
  // tavolo dei giocattoli all'ingresso
  addMesh(G, rbox(1.6, 0.06, 0.7, 0.03), MAT.wood, -2.7, 0.75, -30.75); for (const [x, z] of [[-3.4, -30.45], [-2.0, -30.45], [-3.4, -31.05], [-2.0, -31.05]]) addMesh(G, new THREE.CylinderGeometry(0.035, 0.035, 0.74, 10), MAT.darkWood, x, 0.37, z);
  addStaticBox(-2.7, 0.75, -30.75, 0.8, 0.03, 0.35); nav('factory', -3.6, -1.8, -31.15, -30.3);
  // due credenze aperte ai lati del portone, piene di pacchi e di giocattoli pronti
  for (const x of [-9.6, 9.6]) {
    const g = new THREE.Group(); g.position.set(x, 0, -30.1); g.rotation.y = Math.PI; G.add(g); srand(960 + x);
    addMesh(g, rbox(2.2, 2.26, 0.03, 0.008), MAT.darkWood, 0, 1.17, 0.045); for (const s of [-1, 1]) addMesh(g, rbox(0.055, 2.3, 0.46, 0.012), MAT.wood, s * 1.09, 1.15, 0.26); for (const y of [0.09, 0.66, 1.2, 1.72]) { addMesh(g, rbox(2.14, 0.04, 0.44, 0.01), MAT.wood, 0, y, 0.26); addMesh(g, rbox(2.14, 0.018, 0.014, 0.005), MAT.gold, 0, y + 0.008, 0.483); } addMesh(g, rbox(2.34, 0.075, 0.54, 0.022), MAT.red, 0, 2.325, 0.27); addMesh(g, rbox(2.36, 0.018, 0.555, 0.006), MAT.gold, 0, 2.368, 0.27);
    for (let k = 0; k < 4; k++) pacco(g, -0.78 + k * 0.52, 0.11, 0.26, srr(0.38, 0.46), srr(0.28, 0.42), 0.34, srr(-0.12, 0.12), (sr() * 8) | 0); for (let k = 0; k < 9; k++) toyAt(g, (sr() * 14) | 0, -0.94 + k * 0.235, 0.68, 0.27, srr(-0.5, 0.5), 1.45); for (let k = 0; k < 6; k++) pacco(g, -0.88 + k * 0.35, 1.22, 0.26, srr(0.22, 0.3), srr(0.2, 0.34), 0.28, srr(-0.2, 0.2), (sr() * 8) | 0); for (let k = 0; k < 9; k++) toyAt(g, (sr() * 14) | 0, -0.94 + k * 0.235, 1.74, 0.27, srr(-0.5, 0.5), 1.45); for (let k = 0; k < 3; k++) pacco(g, -0.62 + k * 0.6, 2.37, 0.27, 0.36, srr(0.24, 0.34), 0.34, srr(-0.3, 0.3), (sr() * 8) | 0);
    nav('factory', x - 1.2, x + 1.2, -31.0, -30);
  }
  // lampade industriali smaltate: una sopra ogni macchina, più il giro interno intorno all'albero
  const shade = new THREE.LatheGeometry([[0.05, 0.26], [0.07, 0.24], [0.09, 0.17], [0.24, 0.08], [0.36, 0.0], [0.365, -0.012], [0.35, -0.006], [0.23, 0.07], [0.08, 0.15]].map(p => new THREE.Vector2(...p)), 48), SM = new THREE.MeshPhysicalMaterial({ color: 0x14402a, roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide });
  const campane = []; // l'interno smaltato delle lampade, acceso dalla lampadina
  const pend = (x, y, z, I, solo) => { campane.push([x, y, z]); addMesh(G, shade, SM, x, y, z); addMesh(G, new THREE.CylinderGeometry(0.008, 0.008, 8 - y - 0.25, 8), MAT.iron, x, (8 + y + 0.25) / 2, z); addMesh(G, new THREE.SphereGeometry(0.06, 20, 14), glowMat(0xffc888, 9), x, y + 0.05, z); G.add(bulbs([[x, y + 0.02, z]], 0.018, [0xffb868])); if (solo) bakeLight('factory', 0xffe0b8, I, 0.12, x, y - 0.06, z); else addLight(factoryLights, 0xffe0b8, I, 16, x, y - 0.06, z, 0.09); };
  STATIONS_CFG.forEach(C => { const [x, z] = C.pos, d = Math.hypot(x, z + 40), k = 1 - 1.5 / d; pend(x * k, 3.7, -40 + (z + 40) * k, 24); }); // e una sopra la testa di chi gioca: illumina il davanti della macchina e la plancia (solo luce fissa, così non abbaglia sul quadro)
  STATIONS_CFG.forEach(C => { const [x, z] = C.pos, d = Math.hypot(x, z + 40), k = 1 + 0.35 / d; pend(x * k, 3.55, -40 + (z + 40) * k, 17, true); });
  // il tetto di lucine fa la sua luce: morbida, calda, da tutta la sala
  for (let k = 0; k < 10; k++) { const a = (k + 0.5) / 10 * TAU; bakeLight('factory', 0xffd09a, 9, 1.1, Math.sin(a) * 6.6, 6.1, -40 + Math.cos(a) * 6.1); }
  { const [x, z] = LAB_POS, d = Math.hypot(x, z + 40), k = 1 - 1.2 / d; pend(x * k, 3.7, -40 + (z + 40) * k, 24); } pend(-3.3, 4.0, -31.9, 14); pend(3.3, 4.0, -31.9, 14);
  { const prof = [[0.351, -0.011], [0.3, 0.02], [0.232, 0.063], [0.155, 0.104], [0.082, 0.143]].map(p => new THREE.Vector2(...p)), luce = [[0.17, 0.12, 0.065], [0.27, 0.19, 0.1], [0.48, 0.34, 0.18], [0.85, 0.61, 0.34], [1.5, 1.1, 0.65]], L = campane.map(([x, y, z]) => { const g = new THREE.LatheGeometry(prof, 32), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(luce[i % prof.length], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g.translate(x, y, z); }), m = addMesh(G, mergeGeometries(L), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.userData.noBake = true; m.raycast = () => {}; }
  // luce dell'albero: calcolata a parte, si alza un anello alla volta
  for (let k = 0; k < 7; k++) { const u = 0.06 + k * 0.133, r = treeR(u, TREE_R) * 0.98, y = TREE_H * (0.1 + u * 0.9); for (let j = 0; j < 3; j++) { const a = j / 3 * TAU + k; bakeLight('albero', 0xffc080, 9.5 * (1 - u * 0.5), 0.3, Math.cos(a) * (r + 0.32), y, -40 + Math.sin(a) * (r + 0.32)); } } bakeLight('albero', 0xffc890, 26, 0.25, 0, TREE_H + 0.75, -40);
  tree.lamps = [0, 1, 2].map(j => { const a = j / 3 * TAU + 0.5; return addLight(factoryLights, 0xffc890, 0, 14, Math.sin(a) * 3.1, 2.2, -40 + Math.cos(a) * 3.1, 0.4); });
  // magazzino dei regali dietro l'arco in fondo
  { const wh = new THREE.Group(); wh.position.set(0, 0, -53); wh.userData.noBake = true; G.add(wh); addMesh(wh, new THREE.BoxGeometry(5, 4.2, 6), new THREE.MeshBasicMaterial({ map: tx(TEX.brick, 3, 2), color: 0x6a5038, side: THREE.BackSide }), 0, 2.1, 0); { const f = new THREE.Mesh(new THREE.PlaneGeometry(5, 6), new THREE.MeshBasicMaterial({ map: MAT.floorF ? MAT.floorF.map : MAT.wood.map, color: 0x7a6048 })); f.rotation.x = -Math.PI / 2; f.position.y = 0.004; wh.add(f); }
    const P = []; srand(12); for (let r = 0; r < 4; r++) for (let x = -2.1; x <= 2.1; x += 0.5) for (let y = 0; y < [6, 5, 3, 2][r]; y++) P.push([x + srr(-0.05, 0.05), 0.2 + y * 0.37, -0.7 + r * 0.85, srr(-0.25, 0.25)]);
    const shade = g => { const n = g.attributes.normal, a = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) a.fill(0.3 + 0.45 * Math.max(0, n.getY(i)) + 0.28 * Math.max(0, n.getZ(i)), i * 3, i * 3 + 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, bm = c => new THREE.MeshBasicMaterial({ color: c, vertexColors: true }), box = new THREE.InstancedMesh(shade(new THREE.BoxGeometry(0.42, 0.36, 0.42)), bm(0xffffff), P.length), rb = new THREE.InstancedMesh(shade(mergeGeometries([new THREE.BoxGeometry(0.07, 0.366, 0.426), new THREE.BoxGeometry(0.426, 0.366, 0.07)])), bm(0xd6a64a), P.length), m4 = new THREE.Matrix4(), c = new THREE.Color(), cols2 = [0x8e1720, 0x1c4a2e, 0x22365f, 0xb08a4c, 0x4a2340, 0xe9dfcc];
    P.forEach(([x, y, z, a], k) => { m4.makeRotationY(a).setPosition(x, y, z); box.setMatrixAt(k, m4); rb.setMatrixAt(k, m4); box.setColorAt(k, c.setHex(cols2[(sr() * 6) | 0])); }); box.userData.noBake = rb.userData.noBake = true; wh.add(box, rb);
    const ar = new THREE.Shape(); ar.moveTo(-1.55, 0); ar.lineTo(1.55, 0); ar.lineTo(1.55, 2.2); ar.absarc(0, 2.2, 1.55, 0, Math.PI, false); ar.lineTo(-1.55, 0); const ho = new THREE.Path(); ho.moveTo(-1.28, 0); ho.lineTo(-1.28, 2.2); ho.absarc(0, 2.2, 1.28, Math.PI, 0, true); ho.lineTo(1.28, 0); ho.lineTo(-1.28, 0); ar.holes.push(ho); addMesh(G, new THREE.ExtrudeGeometry(ar, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 40 }), MAT.gold, 0, 0, -50.02); const sg = textSign(['MAGAZZINO REGALI'], 1.7, 0.26, { w: 768, h: 118 }); sg.position.set(0, 4.05, -49.9); G.add(sg); }
  buildStarButton(G); buildMainBelt(G); buildFesta(G); buildFolla(G); buildPareti(G);
  floorPick(G, 0, -40, 23.6, 19.6);
}
