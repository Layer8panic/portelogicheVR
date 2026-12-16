'use strict';
/* =========================================================
   GEOMETRIE MORBIDE (niente spigoli: tutto arrotondato)
   ========================================================= */
const rbox = (w, h, d, r = 0.03, seg = 3) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
// sfera "soffice": vertici spostati con rumore frattale (barbe, pellicce, pompon, neve)
function fluffy(r, amp = 0.15, freq = 6, ws = 32, hs = 24, seed = 0) {
  const g = new THREE.SphereGeometry(r, ws, hs), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x / r * freq * 0.5 + seed, v.y / r * freq * 0.5, v.z / r * freq * 0.5, 4); v.multiplyScalar(1 + amp * (n - 0.5) * 2); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function fluffyTorus(R, r, amp = 0.35, freq = 8, rs = 64, ts = 14) {
  const g = new THREE.TorusGeometry(R, r, ts, rs), p = g.attributes.position, v = new V3(), c = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.y, v.x); c.set(Math.cos(a) * R, Math.sin(a) * R, 0); const off = v.clone().sub(c); const n = fbm(v.x * freq, v.y * freq, v.z * freq, 3); off.multiplyScalar(1 + amp * (n - 0.5) * 2); v.copy(c).add(off); p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
// tornio con profilo spline (corpi tondeggianti)
function latheS(pts, seg = 40, n = 40) { const curve = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))); return new THREE.LatheGeometry(curve.getPoints(n).map(p => new THREE.Vector2(Math.max(0.0001, p.x), p.y)), seg); }
// tubo rastremato lungo una curva (baffi, corna, punte delle scarpe)
function taperTube(points, r0, r1, seg = 32, rad = 10, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points, closed), g = new THREE.TubeGeometry(curve, seg, Math.max(r0, r1), rad, closed);
  const p = g.attributes.position, v = new V3(), c = new V3(), R = Math.max(r0, r1);
  for (let i = 0; i <= seg; i++) { const t = i / seg; curve.getPointAt(t, c); const r = lerp(r0, r1, t) / R; for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(p, k).sub(c).multiplyScalar(r).add(c); p.setXYZ(k, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
// cono piegato (cappelli di Babbo Natale e degli elfi)
function bentCone(r0, h, bend, droop, seg = 28, rings = 18) {
  const g = new THREE.CylinderGeometry(0.002, r0, h, seg, rings, true), p = g.attributes.position, v = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const t = (v.y + h / 2) / h; v.x += bend * t * t; v.y = v.y + h / 2 - droop * t * t * t; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
function starShape(rOut, rIn, n = 5) { const s = new THREE.Shape(); for (let k = 0; k <= n * 2; k++) { const r = k % 2 ? rIn : rOut, a = k / (n * 2) * TAU + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (k === 0) s.moveTo(x, y); else s.lineTo(x, y); } return s; }
function starGeo(rOut, depth = 0.04) { const g = new THREE.ExtrudeGeometry(starShape(rOut, rOut * 0.45), { depth, bevelEnabled: true, bevelThickness: depth * 0.4, bevelSize: rOut * 0.06, bevelSegments: 3 }); g.center(); return g; }
// bastoncino di zucchero (curva a uncino)
function candyCaneGeo(h, r) { const pts = []; for (let k = 0; k <= 10; k++) pts.push(new V3(0, k / 10 * h * 0.8, 0)); for (let k = 1; k <= 10; k++) { const a = k / 10 * Math.PI; pts.push(new V3(-h * 0.12 + Math.cos(a) * h * 0.12, h * 0.8 + Math.sin(a) * h * 0.12, 0)); } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, r, 12, false); }
// pacco regalo con nastro e fiocco
function giftBox(w, h, d, paperIdx = 0, ribbonIdx = 0) {
  const g = new THREE.Group(), pm = PAPER_MATS[paperIdx % PAPER_MATS.length], rm = RIBBONS[ribbonIdx % RIBBONS.length];
  g.add(new THREE.Mesh(rbox(w, h, d, Math.min(w, h, d) * 0.08), pm));
  const r1 = new THREE.Mesh(rbox(w * 0.16, h + 0.004, d + 0.004, 0.006), rm), r2 = new THREE.Mesh(rbox(w + 0.004, h + 0.004, d * 0.16, 0.006), rm); g.add(r1, r2);
  const bs = Math.min(w, d) * 0.22;
  for (const s of [-1, 1]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(bs * 0.6, bs * 0.18, 8, 18), rm); loop.position.set(s * bs * 0.55, h / 2 + bs * 0.45, 0); loop.rotation.set(0, 0, s * 0.6); loop.scale.set(1, 0.75, 0.55); g.add(loop); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(bs * 0.28, 12, 10), rm); knot.position.y = h / 2 + bs * 0.15; g.add(knot);
  return g;
}
// albero di Natale decorato (coni con bordi mossi da rumore)
function christmasTree(height, radius, opts = {}) {
  const g = new THREE.Group(), layers = opts.layers || 6;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.08, radius * 0.11, height * 0.16, 12), MAT.darkWood); trunk.position.y = height * 0.08; g.add(trunk);
  const needle = std(opts.color || 0x1f5e33, 0.85);
  for (let k = 0; k < layers; k++) {
    const t = k / layers, r = radius * (1 - t * 0.82), hh = height * 0.32, y = height * 0.14 + t * height * 0.72;
    const cg = new THREE.ConeGeometry(r, hh, 40, 6, true), p = cg.attributes.position, v = new V3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.z, v.x), rr = Math.hypot(v.x, v.z); const wav = 1 + 0.08 * Math.sin(a * 14 + k) + 0.06 * (fbm(v.x * 4, v.y * 4 + k, v.z * 4, 3) - 0.5); v.x = Math.cos(a) * rr * wav; v.z = Math.sin(a) * rr * wav; if (v.y < -hh * 0.45) v.y -= 0.03 * Math.abs(Math.sin(a * 7)); p.setXYZ(i, v.x, v.y, v.z); }
    cg.computeVertexNormals(); const m = new THREE.Mesh(cg, needle); m.position.y = y + hh / 2; g.add(m);
    if (opts.snow) { const sn = new THREE.Mesh(new THREE.ConeGeometry(r * 0.75, hh * 0.35, 24, 1, true), MAT.snow); sn.position.y = y + hh * 0.85; g.add(sn); }
  }
  if (opts.star !== false) { const st = new THREE.Mesh(starGeo(radius * 0.18, radius * 0.05), glowMat(0xffd34d, 2.2)); st.position.y = height * 1.02; g.add(st); g.userData.star = st; }
  if (opts.ornaments) {
    const n = opts.ornaments, orn = new THREE.InstancedMesh(new THREE.SphereGeometry(radius * 0.06, 14, 10), std(0xffffff, 0.15, { metalness: 0.6 }), n), m4 = new THREE.Matrix4(), c = new THREE.Color();
    const cols = [0xd8202a, 0xffd34d, 0x2b6fd0, 0xe8e8f0, 0xd84ad0, 0x2fae5a];
    for (let i = 0; i < n; i++) { const t = sr() * 0.85, a = sr() * TAU, r = radius * (1 - t * 0.82) * 0.92, y = height * 0.16 + t * height * 0.76; m4.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); orn.setMatrixAt(i, m4); orn.setColorAt(i, c.setHex(cols[i % cols.length])); }
    g.add(orn);
  }
  if (opts.lights) {
    const n = opts.lights, b = new THREE.InstancedMesh(new THREE.SphereGeometry(radius * 0.025, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), n), m4 = new THREE.Matrix4(), c = new THREE.Color();
    const cols = [0xffd08a, 0xff6a5a, 0x8ad0ff, 0xb8ff9a, 0xffe6b0];
    for (let i = 0; i < n; i++) { const t = i / n, a = t * TAU * 7, r = radius * (1 - t * 0.82) * 0.97, y = height * 0.16 + t * height * 0.74; m4.makeTranslation(Math.cos(a) * r, y, Math.sin(a) * r); b.setMatrixAt(i, m4); b.setColorAt(i, c.setHex(cols[i % cols.length]).multiplyScalar(1.6)); }
    g.add(b); g.userData.lights = b;
  }
  return g;
}
// filo di lucine istanziate lungo una curva
function stringLights(points, n, cols = [0xffd08a, 0xff6a5a, 0x8ad0ff, 0xb8ff9a, 0xffe6b0], size = 0.03) {
  const curve = new THREE.CatmullRomCurve3(points), b = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), n), m4 = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < n; i++) { const p = curve.getPointAt(i / (n - 1)); m4.makeTranslation(p.x, p.y - size, p.z); b.setMatrixAt(i, m4); b.setColorAt(i, c.setHex(cols[i % cols.length]).multiplyScalar(1.6)); }
  const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, n * 2, 0.004, 4, false), MAT.black);
  const g = new THREE.Group(); g.add(b, wire); g.userData.bulbs = b; return g;
}
// ghirlanda di abete morbida
function garland(points, r = 0.06) { const curve = new THREE.CatmullRomCurve3(points), g = new THREE.TubeGeometry(curve, points.length * 16, r, 10, false), p = g.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = fbm(v.x * 18, v.y * 18, v.z * 18, 3); p.setXYZ(i, v.x + (n - 0.5) * r * 0.9, v.y + (n - 0.5) * r * 0.9, v.z + (n - 0.5) * r * 0.9); } g.computeVertexNormals(); return new THREE.Mesh(g, MAT.holly); }
function blobAt(parent, x, y, z, sx, sz) { const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), MAT.blob); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.004, z); m.renderOrder = 1; parent.add(m); return m; }
// fusione delle geometrie statiche di un gruppo (meno draw call = più fluidità sul Quest)
function bakeStatic(group) {
  group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), buckets = new Map();
  const dyn = o => { for (let p = o; p && p !== group; p = p.parent) if (p.userData.dynamic || p.userData.noBake || p.userData.target) return true; return false; };
  group.traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.children.length || dyn(o) || Array.isArray(o.material) || (o.material.transparent && o.material !== MAT.blob) || o.geometry.morphAttributes.position) return;
    const g = o.geometry, key = o.material.uuid + '|' + (g.index ? 'i' : 'n') + '|' + Object.keys(g.attributes).sort().join(',');
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, geos: [], meshes: [] });
    const gg = g.clone(); gg.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); const b = buckets.get(key); b.geos.push(gg); b.meshes.push(o);
  });
  for (const b of buckets.values()) {
    if (b.geos.length < 2) continue; let merged = null; try { merged = mergeGeometries(b.geos, false); } catch (e) { merged = null; }
    if (!merged) continue; b.meshes.forEach(m => m.parent.remove(m)); const mm = new THREE.Mesh(merged, b.mat); if (b.mat === MAT.blob) mm.renderOrder = 1; group.add(mm);
  }
}
// fusione dei soli figli diretti di un nodo dello scheletro (personaggi)
function bakeNode(node) {
  const buckets = new Map();
  for (const o of [...node.children]) {
    if (!o.isMesh || o.children.length || o.userData.keep || Array.isArray(o.material)) continue;
    const g = o.geometry, key = o.material.uuid + '|' + (g.index ? 'i' : 'n') + '|' + Object.keys(g.attributes).sort().join(',');
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, list: [] }); buckets.get(key).list.push(o);
  }
  for (const b of buckets.values()) {
    if (b.list.length < 2) continue;
    const geos = b.list.map(o => { o.updateMatrix(); return o.geometry.clone().applyMatrix4(o.matrix); });
    let merged = null; try { merged = mergeGeometries(geos, false); } catch (e) { merged = null; } if (!merged) continue;
    b.list.forEach(o => node.remove(o)); node.add(new THREE.Mesh(merged, b.mat));
  }
}
function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); parent.add(m); return m; }
function textSign(lines, w, h, opts) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTex(lines, opts), roughness: 0.6 })); }
