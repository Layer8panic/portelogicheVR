'use strict';
/* =========================================================
   MENO TRIANGOLI NEL VISORE
   Le forme sono modellate per reggere la vista da vicino e le foto a 8K. Nel
   Quest quei triangoli non si distinguono e costano fluidità: qui si tolgono
   quelli che spostano la superficie di pochi millimetri. I vertici rimasti sono
   gli originali, quindi colori, venature e luce precalcolata non cambiano.
   (meshoptimizer, licenza MIT)
   ========================================================= */
if (LITE) await MeshoptSimplifier.ready;
const snello = { prima: 0, dopo: 0, ms: 0 };
function snellisciGeo(g, err, copies, map) {
  const p = g.attributes.position; if (!p || p.isInterleavedBufferAttribute || g.groups.length > 1 || g.morphAttributes.position) return; const n = p.count, id = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i), T = id.length / 3; snello.prima += T; if (T * copies < 900 || T < 24) { snello.dopo += T; return; }
  const pos = p.array instanceof Float32Array && p.itemSize === 3 && !p.normalized ? p.array : Float32Array.from({ length: n * 3 }, (_, i) => p.getComponent((i / 3) | 0, i % 3));
  // peso di ogni attributo in metri: quanto una differenza "vale" come spostamento della superficie
  const A = [['normal', 0.006, 3], ['color', 0.025, 3], ['lmv', 0.02, 3], ['lmw', 0.012, 3], ['uv', map ? 0.07 : 0.004, 2]].map(([k, w, c]) => [g.attributes[k], w, c]).filter(a => a[0]), S = A.reduce((s, a) => s + a[2], 0), at = new Float32Array(n * S), W = []; let o = 0; for (const [a, w, c] of A) { for (let j = 0; j < c; j++) { W.push(w * err / 0.0015); for (let i = 0; i < n; i++) at[i * S + o + j] = a.getComponent(i, j); } o += c; }
  const [ix] = MeshoptSimplifier.simplifyWithAttributes(id, pos, 3, at, S, W, null, 0, err, ['ErrorAbsolute']); snello.dopo += ix.length / 3; if (ix.length > id.length * 0.9 || !ix.length) return;
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(ix) : ix, 1));
}
function snellisci() {
  if (!LITE || !MeshoptSimplifier.supported) return; const t0 = performance.now(), G0 = new Map(), s = new V3(); scene.updateMatrixWorld(true);
  const people = new Set([santa.root, ...elves.map(e => e.root)]);
  scene.traverse(o => {
    if (!o.isMesh || !o.geometry || o.geometry.userData.keep || o.geometry.drawRange.count !== Infinity) return; let r = o; while (r.parent && r.parent !== scene) r = r.parent; o.matrixWorld.decompose(_v4, _q2, s); let k = Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z)) || 1, n = 1;
    if (o.isInstancedMesh && !o.userData.fur) { const m = new THREE.Matrix4(); let q = 0; for (let i = 0; i < Math.min(o.count, 40); i++) { o.getMatrixAt(i, m); q = Math.max(q, m.getMaxScaleOnAxis()); } k *= q || 1; n = o.count; }
    const fur = o.userData.fur || o.userData.furred, mm = people.has(r) ? (fur ? 0.0026 : 0.0011) : r === outdoor ? 0.05 : r === factoryGroup && n > 1 ? 0.0032 : r === factoryGroup || r === houseGroup ? 0.0022 : r === yardGroup || r === houseExt || r === team.group ? 0.004 : 0.0014, e = mm / k; G0.set(o.geometry, { e: Math.min(e, (G0.get(o.geometry) || { e: Infinity }).e), n: Math.max(n, (G0.get(o.geometry) || { n: 0 }).n), map: !!o.material.map || (G0.get(o.geometry) || {}).map });
  });
  for (const [g, q] of G0) try { snellisciGeo(g, q.e, q.n, q.map); } catch (x) { console.warn('semplificazione saltata', x.message); }
  snello.ms = Math.round(performance.now() - t0);
}
