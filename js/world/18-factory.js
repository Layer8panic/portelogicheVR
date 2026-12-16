'use strict';
/* =========================================================
   LA FABBRICA DEI GIOCATTOLI
   ========================================================= */
const FC = new V3(0, 0, -40);
const headPosV = new V3();
const factoryFx = { conveyor: null, gifts: [], stars: [] };
function buildFactory() {
  const G = factoryGroup;
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(24, 20), MAT.factoryFloor); fl.rotation.x = -Math.PI / 2; fl.position.copy(FC); G.add(fl);
  const brickS = factoryFx.brickMat = new THREE.MeshStandardMaterial({ map: TEX.brick.clone(), normalMap: TEX.brickN.clone(), roughness: 0.9 }); brickS.map.repeat.set(0.5, 0.5); brickS.normalMap.repeat.set(0.5, 0.5); brickS.map.needsUpdate = brickS.normalMap.needsUpdate = true;
  const WY0 = 3.2, WY1 = 6.4, WW = 1.7;
  const back = new THREE.Mesh(wallShape(-12, 12, 8, [[-8, WW, WY0, WY1], [-4, WW, WY0, WY1], [4, WW, WY0, WY1], [8, WW, WY0, WY1], [0, 3.0, 0, 3.7]], true), brickS); back.position.z = -50; G.add(back);
  const front = new THREE.Mesh(wallShape(-12, 12, 8, [[-8, WW, WY0, WY1], [-4, WW, WY0, WY1], [4, WW, WY0, WY1], [8, WW, WY0, WY1]], true), brickS); front.position.z = -30; front.rotation.y = Math.PI; G.add(front);
  const left = new THREE.Mesh(wallShape(30, 50, 8, [[34, WW, WY0, WY1], [40, WW, WY0, WY1], [46, WW, WY0, WY1]], true), brickS); left.position.x = -12; left.rotation.y = Math.PI / 2; G.add(left);
  const right = new THREE.Mesh(wallShape(-50, -30, 8, [[-46, WW, WY0, WY1], [-40, WW, WY0, WY1], [-34, WW, WY0, WY1]], true), brickS); right.position.x = 12; right.rotation.y = -Math.PI / 2; G.add(right);
  const ce = new THREE.Mesh(new THREE.PlaneGeometry(24, 20), MAT.wood); ce.rotation.x = Math.PI / 2; ce.position.set(0, 8, -40); G.add(ce);
  for (let x = -10; x <= 10; x += 4) addMesh(G, rbox(0.3, 0.4, 20, 0.05), MAT.beam, x, 7.8, -40);
  for (let z = -48; z <= -32; z += 4) addMesh(G, rbox(24, 0.25, 0.25, 0.05), MAT.beam, 0, 7.6, z);
  // cornici ad arco delle finestre con neve sul davanzale
  const archFrame = (cx, cz, ry) => { const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = ry; G.add(g); const r = WW / 2, pts = [new V3(-r, WY0, 0), new V3(-r, WY1 - r, 0)]; for (let k = 1; k < 12; k++) { const a = Math.PI - k / 12 * Math.PI; pts.push(new V3(Math.cos(a) * r, WY1 - r + Math.sin(a) * r, 0)); } pts.push(new V3(r, WY1 - r, 0), new V3(r, WY0, 0)); addMesh(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.06, 8, false), MAT.white, 0, 0, 0.04); addMesh(g, rbox(WW + 0.3, 0.12, 0.35, 0.05), MAT.snow, 0, WY0, 0.1); addMesh(g, new THREE.PlaneGeometry(WW, WY1 - WY0), MAT.glass, 0, (WY0 + WY1) / 2 - 0.2, -0.05); };
  for (const x of [-8, -4, 4, 8]) { archFrame(x, -49.97, 0); archFrame(x, -30.03, Math.PI); }
  for (const z of [-34, -40, -46]) { archFrame(-11.97, z, Math.PI / 2); archFrame(11.97, z, -Math.PI / 2); }
  // zoccolatura in legno e colonne a bastoncino di zucchero
  for (const [x, z, w, ry] of [[0, -49.96, 24, 0], [0, -30.04, 24, Math.PI], [-11.96, -40, 20, Math.PI / 2], [11.96, -40, 20, -Math.PI / 2]]) { addMesh(G, rbox(w, 1.1, 0.06, 0.02), MAT.wood, x, 0.55, z, 0, ry); addMesh(G, rbox(w, 0.08, 0.1, 0.03), MAT.gold, x, 1.12, z, 0, ry); }
  const candyS = new THREE.MeshStandardMaterial({ map: TEX.candy.clone(), roughness: 0.25 }); candyS.map.repeat.set(1, 4); candyS.map.wrapS = candyS.map.wrapT = THREE.RepeatWrapping; candyS.map.needsUpdate = true;
  for (const [x, z] of [[-11.6, -30.4], [11.6, -30.4], [-11.6, -49.6], [11.6, -49.6], [-11.6, -37], [-11.6, -43], [11.6, -37], [11.6, -43], [-6, -49.6], [6, -49.6], [-6, -30.4], [6, -30.4]]) { addMesh(G, new THREE.CylinderGeometry(0.28, 0.32, 8, 24), candyS, x, 4, z); addMesh(G, new THREE.SphereGeometry(0.34, 20, 12), MAT.gold, x, 8, z); }
  // ghirlande con fiocchi lungo le pareti
  const wallG = (a, b, n) => { const pts = []; for (let k = 0; k <= n; k++) { const t = k / n; pts.push(new V3(lerp(a.x, b.x, t), 7.0 - Math.abs(Math.sin(t * Math.PI * n / 2)) * 0.5, lerp(a.z, b.z, t))); } G.add(garland(pts, 0.1)); G.add(stringLights(pts.map(p => p.clone().add(new V3(0, -0.08, 0))), n * 6)); for (let k = 0; k <= n; k += 2) { const p = pts[k]; addMesh(G, new THREE.TorusGeometry(0.12, 0.04, 8, 16), MAT.red, p.x, p.y + 0.05, p.z, 0, 0, 0.7); addMesh(G, new THREE.TorusGeometry(0.12, 0.04, 8, 16), MAT.red, p.x, p.y + 0.05, p.z, 0, 0, -0.7); } };
  wallG(new V3(-11.6, 0, -30.6), new V3(-11.6, 0, -49.4), 8); wallG(new V3(11.6, 0, -30.6), new V3(11.6, 0, -49.4), 8); wallG(new V3(-11.4, 0, -49.6), new V3(11.4, 0, -49.6), 10); wallG(new V3(-11.4, 0, -30.4), new V3(11.4, 0, -30.4), 10);
  const s1 = textSign(['FABBRICA DEI GIOCATTOLI DI BABBO NATALE'], 6.0, 0.7, { w: 1536, h: 180 }); s1.position.set(0, 5.2, -30.06); s1.rotation.y = Math.PI; G.add(s1);
  for (const sx of [-1, 1]) { const s = textSign(['BUON NATALE!'], 3.0, 0.6, { w: 1024, h: 200, bg: '#1f6a3a' }); s.position.set(sx * 11.94, 2.4, -40); s.rotation.y = -sx * Math.PI / 2; G.add(s); }
  buildMagicDoor(G, 0, -30.05, Math.PI);
  // grande albero centrale con regali e staccionata di zucchero
  const rr = new THREE.Mesh(new THREE.CircleGeometry(3.2, 64), MAT.rugRound); rr.rotation.x = -Math.PI / 2; rr.position.set(0, 0.004, -40); G.add(rr);
  srand(77); const tree = christmasTree(7.0, 2.6, { ornaments: 220, lights: 260 }); tree.position.copy(FC); G.add(tree); factoryFx.tree = tree;
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU + 0.2, r = srr(2.0, 2.7), b = giftBox(srr(0.3, 0.6), srr(0.25, 0.5), srr(0.3, 0.6), k, k + 1); b.position.set(Math.cos(a) * r, 0.15, -40 + Math.sin(a) * r); b.rotation.y = a; G.add(b); }
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; addMesh(G, candyCaneGeo(0.7, 0.03), MAT.candy, Math.cos(a) * 3.05, 0, -40 + Math.sin(a) * 3.05, 0, -a); }
  nav('factory', -3.1, 3.1, -43.1, -36.9); addStaticBox(0, 1.5, -40, 1.5, 1.5, 1.5);
  // nastro trasportatore sospeso con i regali
  addMesh(G, new THREE.TorusGeometry(9.3, 0.06, 8, 160), MAT.candy, 0, 6.4, -40, Math.PI / 2);
  const hooks = 24, gb = new THREE.InstancedMesh(rbox(0.36, 0.32, 0.36, 0.04), std(0xffffff, 0.45), hooks), rb = new THREE.InstancedMesh(rbox(0.38, 0.06, 0.38, 0.02), std(0xffd34d, 0.3, { metalness: 0.2 }), hooks), c = new THREE.Color();
  const cols = [0xc8202c, 0x1f6a3a, 0x2b4fa0, 0xf2c45a, 0x7a2a8c, 0xffffff]; for (let k = 0; k < hooks; k++) gb.setColorAt(k, c.setHex(cols[k % cols.length]));
  G.add(gb, rb); factoryFx.conveyor = { gb, rb, n: hooks, t: 0 };
  // stelle luminose appese
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, s = addMesh(G, starGeo(0.35, 0.08), glowMat(0xffd34d, 1.8), Math.cos(a) * 6, 6.9, -40 + Math.sin(a) * 6); s.userData.dynamic = true; factoryFx.stars.push(s); addMesh(G, new THREE.CylinderGeometry(0.004, 0.004, 1.0, 4), MAT.gold, Math.cos(a) * 6, 7.5, -40 + Math.sin(a) * 6); }
  // tavolo dei giocattoli all'ingresso
  addMesh(G, rbox(1.6, 0.06, 0.7, 0.03), MAT.wood, 0, 0.75, -32.4); for (const [x, z] of [[-0.7, -32.1], [0.7, -32.1], [-0.7, -32.7], [0.7, -32.7]]) addMesh(G, new THREE.CylinderGeometry(0.035, 0.035, 0.74, 10), MAT.darkWood, x, 0.37, z);
  addStaticBox(0, 0.75, -32.4, 0.8, 0.03, 0.35); nav('factory', -0.9, 0.9, -32.8, -32.0);
  for (const [x, z] of [[-9.5, -31.2], [9.5, -31.2]]) { addMesh(G, rbox(2.2, 2.4, 0.5, 0.04), MAT.darkWood, x, 1.2, z); for (const y of [0.6, 1.2, 1.8]) addMesh(G, rbox(2.1, 0.04, 0.46, 0.01), MAT.wood, x, y, z); for (let k = 0; k < 9; k++) { const b = giftBox(0.28, 0.24, 0.28, k, k); b.position.set(x - 0.8 + (k % 3) * 0.75, 0.62 + Math.floor(k / 3) * 0.6 + 0.12, z); G.add(b); } nav('factory', x - 1.2, x + 1.2, z - 0.4, -30); }
  addLight(factoryLights, 0xffd8a8, 26, 22, 0, 6.6, -34.5); addLight(factoryLights, 0xffd8a8, 26, 22, 0, 6.6, -45.5);
  addLight(factoryLights, 0xffc070, 9, 10, 0, 3.0, -37.2);
  floorPick(G, 0, -40, 23.6, 19.6);
}
