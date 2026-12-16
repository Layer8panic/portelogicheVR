'use strict';
/* =========================================================
   CASA DI BABBO NATALE: ufficio + salotto
   ========================================================= */
const NAV = { house: [], factory: [], yard: [] };
const WALK = { house: { x0: -3.7, x1: 3.7, z0: -3.7, z1: 3.7 }, factory: { x0: -11.5, x1: 11.5, z0: -49.5, z1: -30.5 }, yard: { x0: -12, x1: 12, z0: 4.7, z1: 30 } };
const nav = (area, x0, x1, z0, z1) => NAV[area].push({ x0, x1, z0, z1 });
const houseLights = [], factoryLights = [], yardLights = [];
function addLight(list, color, intensity, dist, x, y, z, decay = 1.5) { const l = new THREE.PointLight(color, intensity, dist, decay); l.position.set(x, y, z); l.userData.base = intensity; list.push(l); return l; }
const LIGHT_POOL = []; for (let k = 0; k < 4; k++) { const l = new THREE.PointLight(0xffffff, 0, 1, 1.5); scene.add(l); LIGHT_POOL.push(l); }
let activeLights = [];
function assignLights(list) { activeLights = list.slice(0, LIGHT_POOL.length); LIGHT_POOL.forEach((p, k) => { const s = activeLights[k]; if (!s) { p.intensity = 0; return; } s.updateMatrixWorld(true); s.getWorldPosition(p.position); p.color.copy(s.color); p.distance = s.distance; p.decay = s.decay; p.intensity = s.intensity; }); }
function syncLights() { LIGHT_POOL.forEach((p, k) => { const s = activeLights[k]; p.intensity = s ? s.intensity : 0; }); }
const houseFire = { parts: [], level: 1 };
let magicDoor = null, houseTree = null;
function gearGeo(r, teeth, depth) { const s = new THREE.Shape(), n = teeth * 4; for (let k = 0; k < n; k++) { const a = k / n * TAU, rr = (k % 4 < 2) ? r : r * 0.82; if (k === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, r * 0.22, 0, TAU, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.2, bevelSize: r * 0.02, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -depth / 2); return g; }
function stocking(parent, x, y, z, ry, name) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  addMesh(g, new THREE.CapsuleGeometry(0.075, 0.22, 6, 14), MAT.knit, 0, -0.17, 0);
  addMesh(g, new THREE.SphereGeometry(0.085, 14, 10), MAT.knit, 0.06, -0.31, 0, 0, 0, 0, 1.25, 0.8, 0.9);
  addMesh(g, fluffyTorus(0.08, 0.035, 0.4, 8, 32, 8), MAT.fur, 0, -0.02, 0, Math.PI / 2);
  const t = textSign([name], 0.15, 0.05, { w: 256, h: 84, bg: '#fffaf0', fg: '#7a1218', border: '#c8202c' }); t.position.set(0, -0.1, 0.08); g.add(t);
}
function buildHouseInterior() {
  const G = houseGroup, W = 4, H = HOUSE.h;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), MAT.floor); fl.rotation.x = -Math.PI / 2; G.add(fl);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), MAT.wood); ce.rotation.x = Math.PI / 2; ce.position.y = H; G.add(ce);
  const back = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.back.map(([cx, w, a, b]) => [-cx, w, a, b])), MAT_INTWALL); back.position.z = W; back.rotation.y = Math.PI; G.add(back);
  const front = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.front), MAT_INTWALL); front.position.z = -W; G.add(front);
  const left = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.left.map(([cz, w, a, b]) => [-cz, w, a, b])), MAT_INTWALL); left.position.x = -W; left.rotation.y = Math.PI / 2; G.add(left);
  const right = new THREE.Mesh(wallShape(-W, W, H, []), MAT_INTWALL); right.position.x = W; right.rotation.y = -Math.PI / 2; G.add(right);
  // spallette delle aperture, zoccolini, cornici, travi
  const reveal = (x, z, ry, w, y0, y1) => { const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = ry; G.add(f); addMesh(f, rbox(w + 0.04, 0.05, 0.17, 0.01), MAT.white, 0, y0 + 0.025, 0); addMesh(f, rbox(w + 0.04, 0.05, 0.17, 0.01), MAT.white, 0, y1 - 0.025, 0); for (const s of [-1, 1]) addMesh(f, rbox(0.05, y1 - y0, 0.17, 0.01), MAT.white, s * (w / 2 + 0.01), (y0 + y1) / 2, 0); if (y0 > 0.1) addMesh(f, rbox(w + 0.2, 0.05, 0.28, 0.02), MAT.white, 0, y0, 0.06); };
  reveal(-1.2, W + 0.075, Math.PI, 1.0, 0.95, 2.05); reveal(1.8, W + 0.075, Math.PI, 1.0, 0.0, 2.2); reveal(-W - 0.075, 1.6, -Math.PI / 2, 1.0, 0.95, 2.05); reveal(0, -W - 0.075, 0, 1.2, 1.4, 2.4);
  for (const [x, z, w, ry] of [[0, W - 0.01, 8, Math.PI], [0, -W + 0.01, 8, 0], [-W + 0.01, 0, 8, Math.PI / 2], [W - 0.01, 0, 8, -Math.PI / 2]]) { addMesh(G, rbox(w, 0.12, 0.03, 0.01), MAT.darkWood, x, 0.06, z, 0, ry); addMesh(G, rbox(w, 0.05, 0.03, 0.01), MAT.darkWood, x, 1.0, z, 0, ry); addMesh(G, rbox(w, 0.1, 0.06, 0.02), MAT.white, x, H - 0.05, z, 0, ry); }
  for (const z of [-2.6, -0.8, 1.0, 2.8]) addMesh(G, rbox(8, 0.2, 0.18, 0.03), MAT.beam, 0, H - 0.1, z);
  // porta d'ingresso (lato interno) e ghirlanda sulla finestra
  const door = addMesh(G, rbox(0.96, 2.16, 0.06, 0.03), std(0x1f5a3a, 0.5), 1.8, 1.08, W + 0.02);
  addMesh(G, new THREE.SphereGeometry(0.035, 12, 8), MAT.gold, 1.45, 1.05, W - 0.03);
  addMesh(G, fluffyTorus(0.24, 0.07, 0.5, 6), MAT.holly, -1.2, 2.35, W - 0.05);
  addMesh(G, new THREE.SphereGeometry(0.05, 10, 8), MAT.berry, -1.2, 2.12, W - 0.08);
  // ======= UFFICIO =======
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2), MAT.rug); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.004, -2.0); G.add(rug);
  // scrivania intagliata
  addMesh(G, rbox(2.1, 0.08, 0.95, 0.04), MAT.darkWood, 0, 0.8, -2.35); addMesh(G, rbox(1.7, 0.012, 0.7, 0.005), std(0x2a5a3a, 0.7), 0, 0.845, -2.35);
  for (const sx of [-1, 1]) { addMesh(G, rbox(0.55, 0.76, 0.85, 0.05), MAT.darkWood, sx * 0.72, 0.38, -2.35); for (const y of [0.2, 0.5]) { addMesh(G, rbox(0.45, 0.22, 0.02, 0.01), MAT.wood, sx * 0.72, y, -1.92); addMesh(G, new THREE.SphereGeometry(0.02, 10, 8), MAT.gold, sx * 0.72, y, -1.9); } }
  addStaticBox(0, 0.8, -2.35, 1.05, 0.04, 0.475); for (const sx of [-1, 1]) addStaticBox(sx * 0.72, 0.38, -2.35, 0.275, 0.38, 0.425); nav('house', -1.1, 1.1, -2.85, -1.85);
  // poltrona di Babbo Natale
  addMesh(G, rbox(1.0, 0.5, 0.8, 0.12), MAT.velvetRed, 0, 0.3, -3.55); addMesh(G, rbox(1.05, 1.3, 0.25, 0.12), MAT.velvetRed, 0, 0.85, -3.85); for (const sx of [-1, 1]) addMesh(G, rbox(0.18, 0.7, 0.8, 0.08), MAT.velvetRed, sx * 0.55, 0.45, -3.55);
  addMesh(G, rbox(1.12, 0.1, 0.3, 0.05), MAT.gold, 0, 1.52, -3.85); nav('house', -0.7, 0.7, -4, -3.1);
  // lista dei buoni che scende dalla scrivania fino al pavimento
  { // percorso nel piano y-z: piano della scrivania → bordo arrotondato → caduta verticale → pavimento
    const TOP = 0.858, EDGE = -1.872, R1 = 0.03, FY = 0.007, R2 = 0.05, Z0 = -2.66;
    const segs = [['L', Z0, TOP, EDGE - 0.01, TOP], ['A', EDGE - 0.01, TOP - R1, R1, Math.PI / 2, 0], ['L', EDGE - 0.01 + R1, TOP - R1, EDGE - 0.01 + R1, FY + R2], ['A', EDGE - 0.01 + R1 + R2, FY + R2, R2, Math.PI, 3 * Math.PI / 2], ['L', EDGE - 0.01 + R1 + R2, FY, EDGE + 0.62, FY]];
    const lens = segs.map(q => q[0] === 'L' ? Math.hypot(q[3] - q[1], q[4] - q[2]) : q[3] * Math.abs(q[5] - q[4])), tot = lens.reduce((u, v) => u + v, 0);
    const at = u => { let d = u * tot; for (let k = 0; k < segs.length; k++) { const q = segs[k]; if (d <= lens[k] || k === segs.length - 1) { const f = Math.min(1, d / lens[k]); if (q[0] === 'L') return [lerp(q[1], q[3], f), lerp(q[2], q[4], f)]; const a = lerp(q[4], q[5], f); return [q[1] + Math.cos(a) * q[3], q[2] + Math.sin(a) * q[3]]; } d -= lens[k]; } };
    const N = 140, geo = new THREE.PlaneGeometry(0.34, 1, 1, N), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u = 1 - uv.getY(i), [z, y] = at(u); const wob = u > 0.75 ? Math.sin(u * 40) * 0.004 : 0; p.setXYZ(i, p.getX(i), y + Math.max(0, wob), z); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, MAT.list); m.userData.noBake = true; G.add(m);
    addMesh(G, new THREE.CylinderGeometry(0.028, 0.028, 0.38, 16), MAT.darkWood, 0, TOP + 0.028, Z0 - 0.02, 0, 0, Math.PI / 2);
    for (const sx of [-1, 1]) addMesh(G, new THREE.SphereGeometry(0.022, 12, 8), MAT.gold, sx * 0.2, TOP + 0.028, Z0 - 0.02);
    // estremità arrotolata sul pavimento
    addMesh(G, new THREE.CylinderGeometry(0.022, 0.022, 0.36, 14), std(0xf3e3bf, 0.9), 0, FY + 0.022, EDGE + 0.64, 0, 0, Math.PI / 2);
  }
  // lettere dei bambini
  { const n = 60, env = new THREE.InstancedMesh(rbox(0.16, 0.012, 0.11, 0.004), std(0xfaf3e2, 0.8), n), m4 = new THREE.Matrix4(); srand(3); for (let k = 0; k < n; k++) { const pile = k < 30, x = pile ? -0.65 + srr(-0.05, 0.05) : -3.3 + srr(-0.35, 0.35), y = pile ? 0.86 + k * 0.013 : 0.02 + srr(0, 0.25), z = pile ? -2.4 + srr(-0.05, 0.05) : -3.3 + srr(-0.35, 0.35); m4.compose(new V3(x, y, z), new Q().setFromEuler(new THREE.Euler(pile ? 0 : srr(-0.5, 0.5), srr(-0.6, 0.6), pile ? 0 : srr(-0.5, 0.5))), new V3(1, 1, 1)); env.setMatrixAt(k, m4); } G.add(env); }
  for (const [x, z] of [[-3.3, -3.3], [-2.6, -3.5]]) { addMesh(G, fluffy(0.38, 0.08, 3, 24, 18, x), std(0x9a7a4c, 0.95), x, 0.36, z, 0, 0, 0, 1, 1.05, 0.9); addMesh(G, fluffyTorus(0.12, 0.03, 0.3, 8), std(0xc8202c, 0.6), x, 0.74, z, Math.PI / 2); }
  nav('house', -3.8, -2.2, -3.9, -2.9);
  // lampada da scrivania, calamaio e piuma
  addMesh(G, new THREE.CylinderGeometry(0.08, 0.1, 0.03, 20), MAT.brass, 0.75, 0.855, -2.6); addMesh(G, new THREE.CylinderGeometry(0.01, 0.01, 0.35, 8), MAT.brass, 0.75, 1.02, -2.6);
  addMesh(G, new THREE.CylinderGeometry(0.06, 0.16, 0.14, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0x1f6a3a, emissive: 0x88ffaa, emissiveIntensity: 0.25, side: THREE.DoubleSide }), 0.75, 1.2, -2.6);
  addLight(houseLights, 0xffd8a0, 3, 4, 0.75, 1.1, -2.55);
  addMesh(G, new THREE.CylinderGeometry(0.035, 0.04, 0.06, 14), std(0x14143a, 0.1), -0.25, 0.875, -2.15); addMesh(G, new THREE.ConeGeometry(0.02, 0.32, 8), MAT.white, -0.2, 1.0, -2.15, 0, 0, -0.35);
  // librerie con libri istanziati
  for (const sx of [-1, 1]) {
    const cx = sx * 2.75; addMesh(G, rbox(1.5, 2.6, 0.4, 0.03), MAT.darkWood, cx, 1.3, -3.8); for (const y of [0.4, 0.9, 1.4, 1.9]) addMesh(G, rbox(1.4, 0.03, 0.36, 0.01), MAT.wood, cx, y, -3.75);
    const bk = new THREE.InstancedMesh(rbox(1, 1, 1, 0.08), std(0xffffff, 0.75), 80), m4 = new THREE.Matrix4(), c = new THREE.Color(), cols = [0x7a2a22, 0x2f4a6b, 0x3d5a2f, 0x8c6a2a, 0x5a2f5a, 0xa38b5a]; let n = 0; srand(20 + sx);
    for (const y of [0.4, 0.9, 1.4, 1.9]) { let x = cx - 0.66; while (x < cx + 0.62 && n < 80) { const bw = srr(0.03, 0.06), bh = srr(0.26, 0.4); m4.compose(new V3(x + bw / 2, y + 0.015 + bh / 2, -3.72), new Q(), new V3(bw, bh, 0.22)); bk.setMatrixAt(n, m4); bk.setColorAt(n++, c.setHex(cols[(sr() * cols.length) | 0])); x += bw + 0.004; } }
    bk.count = n; G.add(bk); nav('house', cx - 0.8, cx + 0.8, -4, -3.5); addStaticBox(cx, 1.3, -3.8, 0.75, 1.3, 0.2);
  }
  // mappamondo su piedistallo (si fa girare con un dito!)
  addMesh(G, new THREE.CylinderGeometry(0.18, 0.24, 0.08, 20), MAT.darkWood, -2.9, 0.04, -1.4); addMesh(G, new THREE.CylinderGeometry(0.03, 0.04, 0.85, 12), MAT.darkWood, -2.9, 0.47, -1.4);
  addMesh(G, new THREE.TorusGeometry(0.32, 0.012, 8, 40, Math.PI * 1.2), MAT.brass, -2.9, 1.2, -1.4, 0, Math.PI / 2, -0.4);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.3, 40, 28), MAT.globe); globe.position.set(-2.9, 1.2, -1.4); globe.rotation.z = 0.41; globe.userData.dynamic = true; G.add(globe);
  globeSpin.mesh = globe; nav('house', -3.3, -2.5, -1.8, -1.0);
  // orologio e quadri
  { const c = new THREE.Group(); c.position.set(-1.6, 2.35, -3.98); G.add(c); addMesh(c, new THREE.CircleGeometry(0.22, 40), MAT.cream); addMesh(c, new THREE.TorusGeometry(0.22, 0.025, 10, 40), MAT.gold); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; addMesh(c, rbox(0.012, 0.035, 0.005, 0.002), MAT.black, Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0.01, 0, 0, -a); } const hand = (len, w, z, mat) => { const g = new THREE.BoxGeometry(w, len, 0.004); g.translate(0, len / 2 - 0.02, 0); const m = new THREE.Mesh(g, mat); m.position.z = z; m.userData.dynamic = true; c.add(m); return m; }; clockHands.h = hand(0.11, 0.014, 0.03, MAT.black); clockHands.m = hand(0.16, 0.009, 0.036, MAT.black); clockHands.s = hand(0.17, 0.004, 0.042, MAT.red); addMesh(c, new THREE.SphereGeometry(0.014, 12, 8), MAT.gold, 0, 0, 0.045); c.userData.dynamic = true; }
  const pic = (x, y, z, ry, w, h, seed) => { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; G.add(f); addMesh(f, rbox(w + 0.08, h + 0.08, 0.04, 0.02), MAT.gold); addMesh(f, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: winterScene(seed), roughness: 0.8 }), 0, 0, 0.022); };
  pic(1.6, 2.2, -3.97, 0, 0.7, 0.5, 1); pic(-3.97, 2.0, -0.4, Math.PI / 2, 0.8, 0.55, 2); pic(3.97, 2.1, -2.4, -Math.PI / 2, 0.6, 0.8, 3);
  // porta magica verso la fabbrica
  magicDoor = buildMagicDoor(G, -W + 0.02, -1.9, Math.PI / 2);
  // ======= SALOTTO =======
  const rr = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), MAT.rugRound); rr.rotation.x = -Math.PI / 2; rr.position.set(1.1, 0.004, 1.9); G.add(rr);
  // camino in pietra con calze e ghirlanda
  { const fx = W - 0.28, fz = 1.9;
    addMesh(G, rbox(0.56, 0.22, 2.0, 0.04), MAT.stone, fx, 0.11, fz); addMesh(G, rbox(0.56, 0.9, 0.5, 0.04), MAT.stone, fx, 0.66, fz - 0.75); addMesh(G, rbox(0.56, 0.9, 0.5, 0.04), MAT.stone, fx, 0.66, fz + 0.75);
    addMesh(G, rbox(0.56, 0.3, 2.0, 0.04), MAT.stone, fx, 1.25, fz); addMesh(G, rbox(0.45, 1.9, 1.5, 0.04), MAT.stone, fx + 0.06, 2.35, fz); addMesh(G, rbox(0.05, 0.85, 1.0, 0.01), std(0x140e0a, 1), W - 0.03, 0.66, fz);
    addMesh(G, rbox(0.4, 0.06, 2.2, 0.03), MAT.stone, fx - 0.42, 0.03, fz); addMesh(G, rbox(0.3, 0.1, 2.3, 0.04), MAT.darkWood, fx - 0.2, 1.43, fz);
    for (const [y, rz] of [[0.3, 0], [0.38, 0.2]]) addMesh(G, new THREE.CylinderGeometry(0.06, 0.07, 0.65, 10), MAT.darkWood, fx + 0.02, y, fz, Math.PI / 2, 0.2, rz);
    const gl = []; for (let k = 0; k <= 8; k++) gl.push(new V3(fx - 0.32, 1.42 - Math.sin(k / 8 * Math.PI) * 0.12, fz - 1.1 + k * 0.275)); G.add(garland(gl, 0.06)); G.add(stringLights(gl.map(p => p.clone().add(new V3(-0.04, -0.02, 0))), 18));
    ['Giulia', 'Marco', 'Sofia', 'Luca'].forEach((nm, k) => stocking(G, fx - 0.36, 1.36, fz - 0.75 + k * 0.5, -Math.PI / 2, nm));
    for (const z of [fz - 0.95, fz + 0.95]) { addMesh(G, new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12), MAT.cream, fx - 0.2, 1.58, z); candleFlames.push(flameAt(G, fx - 0.2, 1.71, z)); }
    addStaticBox(fx, 0.66, fz, 0.28, 0.66, 1.0); nav('house', 3.3, 4, 0.8, 3.0);
    houseFire.pos = new V3(fx + 0.02, 0.32, fz);
    const fm = [new THREE.SpriteMaterial({ map: TEX.flame, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0xffb060 }), new THREE.SpriteMaterial({ map: TEX.flame, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0xff5a1a })];
    for (let k = 0; k < 26; k++) { const s = new THREE.Sprite(fm[k % 2]); s.userData = { ph: Math.random(), sp: rnd(0.7, 1.3), x: rnd(-0.06, 0.06), z: rnd(-0.3, 0.3) }; G.add(s); houseFire.parts.push(s); }
    houseFire.light = addLight(houseLights, 0xff8a3a, 6, 7, fx - 0.4, 0.6, fz);
  }
  // albero di Natale con regali
  srand(11); houseTree = christmasTree(2.6, 0.95, { ornaments: 90, lights: 140 }); houseTree.position.set(-2.85, 0, 2.85); G.add(houseTree);
  for (let k = 0; k < 7; k++) { const b = giftBox(srr(0.25, 0.45), srr(0.18, 0.35), srr(0.25, 0.45), k, k + 2); const a = k / 7 * TAU; b.position.set(-2.85 + Math.cos(a) * 0.95, 0.12, 2.85 + Math.sin(a) * 0.8); b.position.y = b.children[0].geometry.parameters ? 0.1 : 0.1; b.rotation.y = a; G.add(b); }
  addLight(houseLights, 0xffc890, 2.2, 4, -2.5, 1.6, 2.4);
  nav('house', -3.9, -1.9, 1.9, 3.9);
  // divano e poltrona di velluto
  addMesh(G, rbox(2.0, 0.42, 0.85, 0.12), MAT.velvetGreen, -0.7, 0.27, 3.5); addMesh(G, rbox(2.1, 0.75, 0.25, 0.12), MAT.velvetGreen, -0.7, 0.62, 3.85); for (const sx of [-1, 1]) addMesh(G, rbox(0.22, 0.6, 0.85, 0.1), MAT.velvetGreen, -0.7 + sx * 1.0, 0.38, 3.5);
  for (const x of [-1.3, -0.1]) addMesh(G, rbox(0.4, 0.38, 0.14, 0.07), MAT.knit, x, 0.62, 3.65, -0.25);
  addStaticBox(-0.7, 0.27, 3.5, 1.05, 0.27, 0.42); nav('house', -1.8, 0.4, 3.0, 4);
  { const ac = new THREE.Group(); ac.position.set(2.75, 0, 3.25); ac.rotation.y = -2.4; G.add(ac); addMesh(ac, rbox(0.85, 0.42, 0.8, 0.12), MAT.velvetRed, 0, 0.27, 0); addMesh(ac, rbox(0.9, 0.85, 0.22, 0.12), MAT.velvetRed, 0, 0.68, -0.35); for (const sx of [-1, 1]) addMesh(ac, rbox(0.18, 0.55, 0.8, 0.08), MAT.velvetRed, sx * 0.42, 0.38, 0); addMesh(ac, rbox(0.5, 0.06, 0.7, 0.03), MAT.knit, 0.1, 0.5, 0.05, 0, 0.2, 0.1); nav('house', 2.2, 3.4, 2.7, 3.8); }
  // tavolino rotondo per latte e biscotti
  addMesh(G, new THREE.CylinderGeometry(0.48, 0.48, 0.05, 40), MAT.darkWood, 1.2, 0.5, 2.0); addMesh(G, new THREE.CylinderGeometry(0.05, 0.08, 0.48, 14), MAT.darkWood, 1.2, 0.24, 2.0); addMesh(G, new THREE.CylinderGeometry(0.25, 0.28, 0.03, 24), MAT.darkWood, 1.2, 0.015, 2.0);
  addMesh(G, new THREE.CylinderGeometry(0.2, 0.17, 0.02, 32), std(0xfaf6ee, 0.25), 1.15, 0.535, 1.95); addMesh(G, new THREE.TorusGeometry(0.2, 0.008, 8, 40), std(0x2b6fd0, 0.3), 1.15, 0.545, 1.95, Math.PI / 2);
  addStaticBox(1.2, 0.5, 2.0, 0.34, 0.025, 0.34); addStaticBox(1.15, 0.54, 1.95, 0.18, 0.01, 0.18); nav('house', 0.7, 1.7, 1.5, 2.5);
  // lucine lungo le travi
  for (const z of [-0.8, 1.0, 2.8]) G.add(stringLights([new V3(-3.9, 3.1, z + 0.1), new V3(0, 2.95, z + 0.1), new V3(3.9, 3.1, z + 0.1)], 40));
  addLight(houseLights, 0xffe0b0, 3.5, 9, 0, 2.8, 0.2);
  blobAt(G, 0, 0, -2.35, 2.6, 1.3); blobAt(G, -0.7, 0, 3.5, 2.4, 1.1); blobAt(G, 1.2, 0, 2.0, 1.2, 1.2); blobAt(G, -2.85, 0, 2.85, 2.2, 2.2);
  floorPick(G, 0, 0, 7.8, 7.8);
}
const globeSpin = { mesh: null, w: 0.2, wasInside: false, radius: 0.33, center: new V3(-2.9, 1.2, -1.4) };
const clockHands = {};
function winterScene(seed) { return canvasTex(256, 192, (g, w, h) => { srand(seed * 31); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, seed % 2 ? '#1b2a5a' : '#2a3a7a'); gr.addColorStop(1, '#9ab0d8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let k = 0; k < 40; k++) g.fillRect(sr() * w, sr() * h * 0.6, 2, 2); g.fillStyle = '#dfe8f5'; g.beginPath(); g.moveTo(0, h * 0.7); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.6 + 0.1 * Math.sin(x * 0.03 + seed))); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#1f4a32'; for (let k = 0; k < 6; k++) { const x = sr() * w, y = h * 0.75; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x - 14, y); g.lineTo(x + 14, y); g.fill(); } g.fillStyle = '#a3261c'; g.fillRect(w * 0.6, h * 0.62, 40, 28); g.fillStyle = '#ffd77a'; g.fillRect(w * 0.6 + 14, h * 0.62 + 10, 10, 10); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.6 - 6, h * 0.62); g.lineTo(w * 0.6 + 20, h * 0.62 - 18); g.lineTo(w * 0.6 + 46, h * 0.62); g.fill(); }); }
const candleFlames = [];
function flameAt(parent, x, y, z) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.flame, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0xffc070 })); f.scale.set(0.035, 0.06, 1); f.position.set(x, y, z); parent.add(f); return f; }
function buildMagicDoor(G, x, z, ry) {
  const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; d.userData.dynamic = true; G.add(d);
  const arch = new THREE.Shape(); arch.moveTo(-0.75, 0); arch.lineTo(0.75, 0); arch.lineTo(0.75, 1.8); arch.absarc(0, 1.8, 0.75, 0, Math.PI, false); arch.lineTo(-0.75, 0);
  const hole = new THREE.Path(); hole.moveTo(-0.6, 0); hole.lineTo(-0.6, 1.8); hole.absarc(0, 1.8, 0.6, Math.PI, 0, true); hole.lineTo(0.6, 0); hole.lineTo(-0.6, 0); arch.holes.push(hole);
  const fr = new THREE.ExtrudeGeometry(arch, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
  const glow = glowMat(0xffd34d, 0.6); addMesh(d, fr, glow, 0, 0, 0);
  const leafShape = new THREE.Shape(); leafShape.moveTo(-0.6, 0); leafShape.lineTo(0.6, 0); leafShape.lineTo(0.6, 1.8); leafShape.absarc(0, 1.8, 0.6, 0, Math.PI, false); leafShape.lineTo(-0.6, 0);
  addMesh(d, new THREE.ExtrudeGeometry(leafShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }), std(0x2b4fa0, 0.35), 0, 0, -0.01);
  addMesh(d, starGeo(0.22, 0.04), MAT.gold, 0, 1.6, 0.06);
  for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI; addMesh(d, new THREE.SphereGeometry(0.02, 8, 6), glowMat(0xfff0b0, 2), Math.cos(a) * 0.5, 1.8 + Math.sin(a) * 0.5, 0.06); }
  const sign = textSign(['FABBRICA DEI GIOCATTOLI'], 1.4, 0.24, { w: 768, h: 132 }); sign.position.set(0, 2.85, 0.03); d.add(sign);
  const sp = []; const smat = new THREE.SpriteMaterial({ map: TEX.sparkle, color: 0xfff0b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let k = 0; k < 24; k++) { const s = new THREE.Sprite(smat); s.userData.ph = k / 24; s.scale.setScalar(0.08); d.add(s); sp.push(s); }
  return { group: d, glow, sp, power: 0.3, target: 0.3 };
}
