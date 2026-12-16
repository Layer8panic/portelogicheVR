'use strict';
/* =========================================================
   AMBIENTI: cielo stellato, neve, paesaggio esterno, casa
   ========================================================= */
const AREAS = { house: null, factory: null, yard: null };
const houseGroup = new THREE.Group(), houseExt = new THREE.Group(), yardGroup = new THREE.Group(), factoryGroup = new THREE.Group(), outdoor = new THREE.Group();
scene.add(houseGroup, houseExt, yardGroup, factoryGroup, outdoor);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform float uTime; varying vec3 vDir;
    float hash(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    void main(){
      vec3 d = normalize(vDir); float h = max(d.y, 0.0);
      vec3 col = mix(vec3(0.10,0.12,0.24), vec3(0.015,0.02,0.07), pow(h, 0.5));
      if (d.y < 0.0) col = vec3(0.10,0.12,0.22);
      float s = hash(floor(d*420.0)); col += vec3(step(0.9968, s)) * smoothstep(0.03, 0.25, d.y) * (0.55 + 0.45*sin(uTime*2.0 + s*60.0));
      float s2 = hash(floor(d*160.0)+3.0); col += vec3(1.0,0.95,0.8)*step(0.9992, s2) * smoothstep(0.05,0.3,d.y);
      float wave = 0.3 + 0.08*sin(d.x*3.0 + uTime*0.12) + 0.04*sin(d.z*6.0 - uTime*0.2);
      float band = exp(-pow((d.y - wave)*7.0, 2.0));
      float curtain = 0.55 + 0.45*sin(d.x*22.0 + d.z*9.0 + uTime*0.5);
      col += (vec3(0.1,0.95,0.55)*curtain + vec3(0.55,0.25,0.85)*(1.0-curtain)*0.45) * band * 0.55;
      gl_FragColor = vec4(col, 1.0);
    }`
});
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), skyMat); skyDome.frustumCulled = false; scene.add(skyDome);
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, g => { const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, '#fffbe8'); gr.addColorStop(0.28, '#f4efd8'); gr.addColorStop(0.32, 'rgba(220,230,255,0.35)'); gr.addColorStop(1, 'rgba(200,220,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), transparent: true, fog: false, depthWrite: false }));
moon.scale.set(30, 30, 1); moon.position.set(-90, 120, 160); scene.add(moon);
// neve che cade intorno al giocatore, esclusa dentro gli edifici
const BUILDINGS = [{ x0: -4.4, x1: 4.4, z0: -4.4, z1: 4.4, y: 6 }, { x0: -12.4, x1: 12.4, z0: -50.4, z1: -29.6, y: 9 }];
const snowfall = { n: 1800 };
{
  const p = new Float32Array(snowfall.n * 3); snowfall.sp = new Float32Array(snowfall.n);
  for (let i = 0; i < snowfall.n; i++) { snowfall.sp[i] = rnd(0.5, 1.2); p[i * 3] = rnd(-16, 16); p[i * 3 + 1] = rnd(0, 12); p[i * 3 + 2] = rnd(-16, 16); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  snowfall.points = new THREE.Points(g, new THREE.PointsMaterial({ map: TEX.flake, size: 0.09, transparent: true, depthWrite: false, opacity: 0.95 }));
  snowfall.points.frustumCulled = false; scene.add(snowfall.points);
}
snowfall.update = function (dt, t, c) {
  const a = this.points.geometry.attributes.position.array;
  for (let i = 0; i < this.n; i++) {
    const k = i * 3; a[k + 1] -= this.sp[i] * 0.8 * dt; a[k] += (0.35 + Math.sin(t * 0.7 + i) * 0.35) * dt; a[k + 2] += Math.cos(t * 0.5 + i * 0.7) * 0.2 * dt;
    if (a[k + 1] < 0 || Math.abs(a[k] - c.x) > 16 || Math.abs(a[k + 2] - c.z) > 16) { a[k] = c.x + rnd(-16, 16); a[k + 1] = rnd(6, 12); a[k + 2] = c.z + rnd(-16, 16); }
    for (const b of BUILDINGS) if (a[k] > b.x0 && a[k] < b.x1 && a[k + 2] > b.z0 && a[k + 2] < b.z1 && a[k + 1] < b.y) { a[k + 1] = -50; break; }
  }
  this.points.geometry.attributes.position.needsUpdate = true;
};
// paesaggio: neve, abeti, montagne, villaggio
// terreno innevato: materiale a parte perché la texture si ripete su 600 metri
const MAT_GROUND = new THREE.MeshStandardMaterial({ color: 0xeef4ff, roughness: 0.8, normalMap: TEX.snowN });
function buildOutdoor() {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(600, 600, 60, 60), MAT_GROUND); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02;
  { const p = ground.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), r = Math.hypot(x, y + 20), wz = -y, fd = Math.hypot(Math.max(0, Math.abs(x) - 15), Math.max(0, -54 - wz, wz + 26)); if (r > 40) p.setZ(i, (fbm(x * 0.02, y * 0.02, 1, 4) - 0.4) * Math.min(1, (r - 40) / 60) * Math.min(1, fd / 25) * 18); } ground.geometry.computeVertexNormals(); }
  outdoor.add(ground);
  // abeti innevati istanziati
  const parts = [], add = (geo, col) => { const c = new THREE.Color(col), n = geo.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; } geo.setAttribute('color', new THREE.BufferAttribute(arr, 3)); parts.push(geo.index ? geo.toNonIndexed() : geo); };
  const t0 = new THREE.CylinderGeometry(0.15, 0.22, 1.2, 7); t0.translate(0, 0.6, 0); add(t0, 0x4a3020);
  [[1.7, 2.2, 1.6, 0x1f4a32], [1.35, 1.9, 2.8, 0x245a3a], [0.95, 1.6, 3.9, 0x2c6a44], [0.55, 1.2, 4.9, 0x2c6a44]].forEach(([r, h, y, c]) => { const g = new THREE.ConeGeometry(r, h, 9, 2); g.translate(0, y, 0); add(g, c); const sn = new THREE.ConeGeometry(r * 0.7, h * 0.32, 9); sn.translate(0, y + h * 0.36, 0); add(sn, 0xeef4ff); });
  const treeGeo = mergeGeometries(parts, false);
  const trees = new THREE.InstancedMesh(treeGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.9 }), 160);
  const m4 = new THREE.Matrix4(), qq = new Q(), sc = new V3(); let n = 0; srand(7);
  while (n < 160) {
    const x = srr(-90, 90), z = srr(-90, 90);
    if (Math.abs(x) < 7 && z > -7 && z < 30) continue; if (Math.abs(x) < 15 && z < -27 && z > -53) continue; if (Math.abs(x) < 4 && z > 5 && z < 60) continue;
    const s = srr(0.7, 1.7); qq.setFromEuler(new THREE.Euler(0, sr() * TAU, 0)); sc.set(s, s * srr(0.9, 1.3), s); m4.compose(new V3(x, -0.05, z), qq, sc); trees.setMatrixAt(n++, m4);
  }
  outdoor.add(trees);
  // montagne lontane innevate
  const mp = [];
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, r = srr(170, 220), hh = srr(45, 80); const g = new THREE.ConeGeometry(srr(45, 70), hh, 9, 4); g.translate(Math.cos(a) * r, hh / 2 - 6, Math.sin(a) * r); const pos = g.attributes.position, col = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), sn = y > hh * 0.35; col[i * 3] = sn ? 0.9 : 0.32; col[i * 3 + 1] = sn ? 0.93 : 0.38; col[i * 3 + 2] = sn ? 0.98 : 0.5; } g.setAttribute('color', new THREE.BufferAttribute(col, 3)); mp.push(g.toNonIndexed()); }
  outdoor.add(new THREE.Mesh(mergeGeometries(mp, false), new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })));
}
// fumo del camino
const chimneySmoke = { parts: [] };
// --- casa di Babbo Natale: esterno (cottage rosso con neve sul tetto)
const HOUSE = { x: 4, z: 4, h: 3.3 };
const H_OPEN = {
  back: [[-1.2, 1.0, 0.95, 2.05], [1.8, 1.0, 0.0, 2.2]], // finestra salotto, porta d'ingresso (z = +4)
  left: [[1.6, 1.0, 0.95, 2.05]],                         // finestra salotto (x = -4), valori in z
  front: [[0, 1.2, 1.4, 2.4]]                              // finestra ufficio (z = -4)
};
function wallShape(x0, x1, h, holes, arch = false) {
  const s = new THREE.Shape(); s.moveTo(x0, 0); s.lineTo(x1, 0); s.lineTo(x1, h); s.lineTo(x0, h); s.lineTo(x0, 0);
  for (const [cx, w, y0, y1] of holes) { const p = new THREE.Path(); if (arch) { const r = w / 2; p.moveTo(cx - r, y0); p.lineTo(cx + r, y0); p.lineTo(cx + r, y1 - r); p.absarc(cx, y1 - r, r, 0, Math.PI, false); p.lineTo(cx - r, y0); } else { p.moveTo(cx - w / 2, y0); p.lineTo(cx - w / 2, y1); p.lineTo(cx + w / 2, y1); p.lineTo(cx + w / 2, y0); p.lineTo(cx - w / 2, y0); } s.holes.push(p); }
  return new THREE.ShapeGeometry(s, 16);
}
const TEX_REDPLANK = fnTex(256, 256, (u, v) => { const k = Math.floor(u * 8), f = (u * 8) % 1, n = fbm(u * 8, v * 30, k, 3); const seam = f < 0.05 ? 0.55 : 1; const b = (0.85 + hash3(k, 1, 1) * 0.15) * seam; return [168 * b + n * 20, 32 * b + n * 8, 30 * b + n * 8]; }, [1, 1]);
TEX_REDPLANK.repeat.set(1 / 1.6, 1 / 1.6);
const TEX_WALLPAPER_S = TEX.wallpaper.clone(); TEX_WALLPAPER_S.repeat.set(1 / 1.0, 1 / 1.0); TEX_WALLPAPER_S.needsUpdate = true;
const MAT_EXTWALL = new THREE.MeshStandardMaterial({ map: TEX_REDPLANK, roughness: 0.8 });
const MAT_INTWALL = new THREE.MeshStandardMaterial({ map: TEX_WALLPAPER_S, roughness: 0.9 });
function buildHouseExterior() {
  const G = houseExt, W = 4.15, H = HOUSE.h;
  const back = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.back.map(([cx, w, a, b]) => [cx, w, a, b])), MAT_EXTWALL); back.position.z = W; G.add(back);
  const front = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.front.map(([cx, w, a, b]) => [-cx, w, a, b])), MAT_EXTWALL); front.position.z = -W; front.rotation.y = Math.PI; G.add(front);
  const left = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.left.map(([cz, w, a, b]) => [cz, w, a, b])), MAT_EXTWALL); left.position.x = -W; left.rotation.y = -Math.PI / 2; G.add(left);
  const right = new THREE.Mesh(wallShape(-W, W, H, []), MAT_EXTWALL); right.position.x = W; right.rotation.y = Math.PI / 2; G.add(right);
  for (const [x, z] of [[-W, -W], [W, -W], [-W, W], [W, W]]) addMesh(G, rbox(0.3, H + 0.1, 0.3, 0.06), MAT.white, x, H / 2, z);
  // zoccolo di pietra: solo una cornice esterna, così non copre il pavimento interno
  for (const [x, z, sx, sz] of [[0, -W - 0.08, 2 * W + 0.4, 0.24], [0, W + 0.08, 2 * W + 0.4, 0.24], [-W - 0.08, 0, 0.24, 2 * W + 0.4], [W + 0.08, 0, 0.24, 2 * W + 0.4]]) addMesh(G, rbox(sx, 0.3, sz, 0.06), MAT.stone, x, 0.08, z);
  // tetto a capanna con neve spessa e ghiaccioli
  const ridge = 5.5, eave = H + 0.05, span = W + 0.55, slope = Math.atan2(ridge - eave, span), len = Math.hypot(ridge - eave, span) + 0.2;
  for (const s of [-1, 1]) {
    const roof = addMesh(G, rbox(2 * W + 1.0, 0.18, len, 0.06), std(0x5a2a1a, 0.7), 0, (ridge + eave) / 2, s * span / 2, s * slope, 0, 0);
    const snowL = addMesh(G, rbox(2 * W + 1.1, 0.26, len + 0.05, 0.13), MAT.snow, 0, (ridge + eave) / 2 + 0.17, s * span / 2, s * slope);
  }
  for (const sx of [-1, 1]) { const tri = new THREE.Shape(); tri.moveTo(-W, 0); tri.lineTo(W, 0); tri.lineTo(0, ridge - eave + 0.05); tri.lineTo(-W, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), MAT_EXTWALL); m.position.set(sx * W, eave, 0); m.rotation.y = sx * Math.PI / 2; G.add(m); }
  const ice = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 1, 6), MAT.ice, 80), m4 = new THREE.Matrix4(); let n = 0; srand(5);
  for (const s of [-1, 1]) for (let x = -W - 0.4; x < W + 0.4 && n < 80; x += 0.21) { const l = srr(0.12, 0.45); m4.compose(new V3(x, eave - 0.05 - l / 2, s * (span + 0.05)), new Q().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new V3(1, l, 1)); ice.setMatrixAt(n++, m4); }
  ice.count = n; G.add(ice);
  for (const s of [-1, 1]) G.add(stringLights([new V3(-W - 0.4, eave - 0.05, s * (span + 0.08)), new V3(0, eave - 0.2, s * (span + 0.1)), new V3(W + 0.4, eave - 0.05, s * (span + 0.08))], 40));
  // comignolo con fumo
  addMesh(G, rbox(0.7, 2.0, 0.7, 0.05), MAT.stone, 3.0, ridge - 0.3, 1.2); addMesh(G, rbox(0.8, 0.15, 0.8, 0.05), MAT.snow, 3.0, ridge + 0.75, 1.2);
  const smat = new THREE.SpriteMaterial({ map: TEX.soft, color: 0xcfd6e6, transparent: true, opacity: 0.35, depthWrite: false });
  for (let k = 0; k < 12; k++) { const sp = new THREE.Sprite(smat); sp.userData.ph = k / 12; G.add(sp); chimneySmoke.parts.push(sp); }
  // cornici delle finestre, porta con ghirlanda, lanterne
  const frameAt = (x, z, ry, w, y0, y1) => { const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = ry; G.add(f); addMesh(f, rbox(w + 0.2, 0.1, 0.12, 0.03), MAT.white, 0, y0 - 0.05, 0.03); addMesh(f, rbox(w + 0.2, 0.1, 0.1, 0.03), MAT.white, 0, y1 + 0.05, 0.03); for (const sx of [-1, 1]) addMesh(f, rbox(0.1, y1 - y0 + 0.2, 0.1, 0.03), MAT.white, sx * (w / 2 + 0.05), (y0 + y1) / 2, 0.03); if (y0 > 0.1) addMesh(f, rbox(w + 0.3, 0.12, 0.3, 0.06), MAT.snow, 0, y0 - 0.02, 0.15); return f; };
  frameAt(-1.2, W, 0, 1.0, 0.95, 2.05); frameAt(1.8, W, 0, 1.0, 0.0, 2.2); frameAt(-W, 1.6, -Math.PI / 2, 1.0, 0.95, 2.05); frameAt(0, -W, Math.PI, 1.2, 1.4, 2.4);
  const wreath = addMesh(G, fluffyTorus(0.28, 0.08, 0.5, 6), MAT.holly, 1.8, 1.75, W + 0.12);
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; addMesh(G, new THREE.SphereGeometry(0.025, 8, 6), MAT.berry, 1.8 + Math.cos(a) * 0.28, 1.75 + Math.sin(a) * 0.28, W + 0.2); }
  addMesh(G, rbox(1.4, 0.18, 0.8, 0.05), MAT.stone, 1.8, 0.09, W + 0.45);
  for (const dx of [-0.8, 0.8]) { addMesh(G, rbox(0.16, 0.24, 0.16, 0.03), MAT.iron, 1.8 + dx, 2.0, W + 0.15); addMesh(G, new THREE.SphereGeometry(0.06, 12, 10), glowMat(0xffc070, 3), 1.8 + dx, 2.0, W + 0.15); }
}
// --- cortile: sentiero, bastoni di zucchero, pupazzi di neve, lampioni
function snowman(x, z, s = 1, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); yardGroup.add(g);
  addMesh(g, fluffy(0.42, 0.04, 3, 28, 20, 1), MAT.snow, 0, 0.36, 0); addMesh(g, fluffy(0.31, 0.04, 3, 24, 18, 2), MAT.snow, 0, 0.92, 0); addMesh(g, fluffy(0.22, 0.04, 3, 22, 16, 3), MAT.snow, 0, 1.34, 0);
  for (const sx of [-1, 1]) addMesh(g, new THREE.SphereGeometry(0.025, 8, 6), MAT.black, sx * 0.07, 1.4, 0.19);
  addMesh(g, new THREE.ConeGeometry(0.035, 0.22, 10), std(0xf07a1a, 0.5), 0, 1.33, 0.29, Math.PI / 2);
  for (let k = 0; k < 5; k++) { const a = -0.6 + k * 0.3; addMesh(g, new THREE.SphereGeometry(0.018, 6, 4), MAT.black, Math.sin(a) * 0.12, 1.26 - Math.cos(a) * 0.05 + 0.03, 0.19); }
  addMesh(g, fluffyTorus(0.2, 0.045, 0.3, 6), MAT.knit, 0, 1.16, 0, Math.PI / 2); addMesh(g, rbox(0.09, 0.32, 0.03, 0.01), MAT.knit, 0.12, 1.0, 0.18, 0, 0, 0.2);
  addMesh(g, new THREE.CylinderGeometry(0.14, 0.14, 0.2, 18), MAT.black, 0, 1.6, 0); addMesh(g, new THREE.CylinderGeometry(0.22, 0.22, 0.02, 20), MAT.black, 0, 1.5, 0);
  for (const sx of [-1, 1]) addMesh(g, taperTube([new V3(sx * 0.28, 0.95, 0), new V3(sx * 0.5, 1.15, 0.05), new V3(sx * 0.62, 1.3, 0)], 0.018, 0.008, 10, 6), MAT.darkWood);
}
function buildYard() {
  const path = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 30), std(0xd8e2f0, 0.9)); path.rotation.x = -Math.PI / 2; path.position.set(1.8, 0.005, 19); yardGroup.add(path);
  for (let z = 5.5; z < 30; z += 2.2) for (const sx of [-1, 1]) { const c = addMesh(yardGroup, candyCaneGeo(1.0, 0.04), MAT.candy, 1.8 + sx * 1.35, 0, z, 0, sx > 0 ? Math.PI : 0); }
  snowman(-6.2, 14.4, 1.1, 0.9); snowman(6.5, 12, 0.9, -0.8);
  for (const [x, z] of [[-1.5, 6.5], [5.2, 6.5], [-1.5, 14], [5.2, 14]]) { addMesh(yardGroup, new THREE.CylinderGeometry(0.04, 0.06, 2.6, 10), MAT.iron, x, 1.3, z); addMesh(yardGroup, rbox(0.25, 0.32, 0.25, 0.04), MAT.iron, x, 2.7, z); addMesh(yardGroup, new THREE.SphereGeometry(0.1, 12, 10), glowMat(0xffc070, 3), x, 2.7, z); addMesh(yardGroup, fluffyTorus(0.14, 0.05, 0.4, 7), MAT.holly, x, 2.3, z, Math.PI / 2); }
  srand(42);
  for (let k = 0; k < 7; k++) { const t = christmasTree(srr(3.5, 5.5), srr(1.3, 1.8), { lights: 90, snow: true, ornaments: 0, star: k % 2 === 0 }); t.position.set(k % 2 ? srr(8, 14) : srr(-14, -8), 0, srr(6, 28)); yardGroup.add(t); }
  // cumulo di neve per fare palle di neve
  addMesh(yardGroup, fluffy(0.9, 0.08, 2, 28, 18, 4), MAT.snow, -5.6, -0.45, 16.0, 0, 0, 0, 1, 0.75, 1);
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; addMesh(yardGroup, new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6), MAT.darkWood, -7 + Math.cos(a) * 0, 0.45, 4.6 + k * 1.4); }
}
