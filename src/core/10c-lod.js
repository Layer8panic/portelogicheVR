'use strict';
/* =========================================================
   VERSIONE LEGGERA PER IL VISORE
   Quello che è lontano si disegna in una o due chiamate: una "istantanea" fusa e
   semplificata di macchina o elfo, con i colori scritti nei vertici. Da vicino
   torna l'originale. Sul PC non serve e non si usa.
   ========================================================= */
const LITE = IS_LITE;
const AVG = new Map([['candy', 0xb87068], ['candyM', 0xb87068], ['wood', 0x6b4426], ['darkWood', 0x2e1a10], ['beam', 0x3a2416], ['knit', 0x9a4a44], ['sack', 0x6b4a2c], ['siding', 0x7a1a18], ['gingerbread', 0x7a4a26], ['stone', 0x6a625a], ['snow', 0xdfe8f2]].map(([k, c]) => [MAT[k], new THREE.Color(c)]));
const LOD_LIT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }), LOD_GLOW = new THREE.MeshBasicMaterial({ vertexColors: true });
function lodColor(o) { // colore medio di un materiale, e se fa luce
  const m = o.material, c = new THREE.Color(); if (m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0.6) return [c.copy(m.emissive).multiplyScalar(Math.min(m.emissiveIntensity, 4)), true]; if (m.isMeshBasicMaterial) return [c.copy(m.color), true];
  if (AVG.has(m)) c.copy(AVG.get(m)); else { c.copy(m.color); if (m.map) c.multiply(new THREE.Color(m.map === TEX.tightsRed ? 0xc08078 : m.map === TEX.tightsGreen ? 0x80a880 : 0x9a8468)); } if (o.userData.furred) c.multiplyScalar(1.9); if (m.metalness > 0.7) c.multiplyScalar(0.55); return [c, false];
}
// cell = quanto semplificare: i vertici che cadono nello stesso cubetto diventano uno solo (0 = nessuna semplificazione)
function lodMesh(list, inv, cell) {
  const out = [], M = new THREE.Matrix4(), v = new V3(), I = new THREE.Matrix4();
  for (const glow of [false, true]) {
    const pos = [], col = [], cnt = [], ix = [], map = new Map();
    for (const o of list) { const [c, g0] = lodColor(o); if (g0 !== glow) continue; const g = o.geometry, p = g.attributes.position, vc = g.attributes.color, id = g.index, N0 = id ? id.count : p.count, N = Math.min(N0, g.drawRange.count === Infinity ? N0 : g.drawRange.count), copies = o.isInstancedMesh ? o.count : 1, cc = new THREE.Color();
      for (let k = 0; k < copies; k++) { M.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, I); M.multiply(I); } cc.copy(c); if (o.instanceColor) { const t = new THREE.Color(); o.getColorAt(k, t); cc.multiply(t); } const remap = new Int32Array(p.count).fill(-1);
        for (let i = 0; i < N; i += 3) { const t = [0, 1, 2].map(j => { const a = id ? id.getX(i + j) : i + j; if (remap[a] >= 0) return remap[a]; v.fromBufferAttribute(p, a).applyMatrix4(M); const key = cell ? Math.round(v.x / cell) + ',' + Math.round(v.y / cell) + ',' + Math.round(v.z / cell) + (cell > 0.02 ? '' : ',' + cc.getHex()) : pos.length; let n = map.get(key); if (n === undefined) { n = cnt.length; map.set(key, n); pos.push(0, 0, 0); col.push(0, 0, 0); cnt.push(0); }
            pos[n * 3] += v.x; pos[n * 3 + 1] += v.y; pos[n * 3 + 2] += v.z; col[n * 3] += cc.r * (vc ? vc.getX(a) : 1); col[n * 3 + 1] += cc.g * (vc ? vc.getY(a) : 1); col[n * 3 + 2] += cc.b * (vc ? vc.getZ(a) : 1); cnt[n]++; return remap[a] = n; });
          if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) ix.push(...(M.determinant() < 0 ? [t[2], t[1], t[0]] : t)); } } }
    if (!ix.length) continue; for (let n = 0; n < cnt.length; n++) for (let j = 0; j < 3; j++) { pos[n * 3 + j] /= cnt[n]; col[n * 3 + j] /= cnt[n]; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); const m = new THREE.Mesh(g, glow ? LOD_GLOW : LOD_LIT); m.raycast = () => {}; m.userData.noBake = true; out.push(m);
  }
  return out;
}
const lodOk = o => o.isMesh && !o.userData.fur && o.material !== MAT.blob && !Array.isArray(o.material) && !o.material.transparent && o.material.visible !== false && (!o.isInstancedMesh || o.count < 60);
function lodSnapshot(root, cell) { root.updateMatrixWorld(true); const L = [], G0 = new THREE.Group(); root.traverseVisible(o => { if (lodOk(o)) L.push(o); }); G0.add(...lodMesh(L, new THREE.Matrix4().copy(root.matrixWorld).invert(), cell)); return G0; }
// scheletri di contorno (le renne): un solo pezzo per ogni osso, senza pelo
function lodFuse(root) {
  root.updateMatrixWorld(true); const bones = []; root.traverse(o => { if (!o.isMesh && o.children.length) bones.push(o); });
  for (const b of bones) { const L = b.children.filter(o => lodOk(o) && !o.userData.keep && !o.children.length && !o.isInstancedMesh); for (const f of b.children.filter(o => o.userData.fur)) { b.remove(f); const i = FURS.indexOf(f); if (i >= 0) FURS.splice(i, 1); } if (!L.length) continue; const M = lodMesh(L, new THREE.Matrix4().copy(b.matrixWorld).invert(), 0.012); L.forEach(o => b.remove(o)); if (M.length) b.add(...M); }
}
let lodT = 0;
function updateLOD(dt, eye) {
  if (!LITE || game.area !== 'factory' || (lodT -= dt) > 0) return; lodT = 0.4; updateLontano(eye); const far = (p, d) => Math.hypot(p.x - eye.x, p.z - eye.z) > d;
  for (const s of stations) s.setFar(s.idx !== game.stIdx && far(s.frame.position, 4.6)); lab.setFar(game.phase !== 'lab' && far(lab.frame.position, 4.6)); for (const e of elves) if (e.root.visible) e.setFar(!e.walk && !(e.talking > 0) && far(e.root.position, 5.2));
}
