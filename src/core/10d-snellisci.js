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
function snellisciGeo(g, err, copies, map, alto) {
  const p = g.attributes.position; if (!p || p.isInterleavedBufferAttribute || g.groups.length > 1 || g.morphAttributes.position) return; const n = p.count, id = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: n }, (_, i) => i), T = id.length / 3; snello.prima += T; if (T * copies < 900 || T < 24) { snello.dopo += T; return; }
  const pos = p.array instanceof Float32Array && p.itemSize === 3 && !p.normalized ? p.array : Float32Array.from({ length: n * 3 }, (_, i) => p.getComponent((i / 3) | 0, i % 3));
  // peso di ogni attributo in metri: quanto una differenza "vale" come spostamento della superficie
  const A = [['normal', 0.006, 3], ['color', 0.025, 3], ['lmv', 0.02, 3], ['lmw', 0.012, 3], ['uv', map ? 0.07 : 0.004, 2]].map(([k, w, c]) => [g.attributes[k], w, c]).filter(a => a[0]), S = A.reduce((s, a) => s + a[2], 0), at = new Float32Array(n * S), W = []; let o = 0; for (const [a, w, c] of A) { const luce = alto && (a === g.attributes.lmv || a === g.attributes.lmw); for (let j = 0; j < c; j++) { W.push(w * err / 0.0015); for (let i = 0; i < n; i++) at[i * S + o + j] = a.getComponent(i, j) * (luce && pos[i * 3 + 1] > 3.3 ? 0.35 : 1); } o += c; } // sulle travi e sulle ghirlande alte la luce conta meno
  const [ix] = MeshoptSimplifier.simplifyWithAttributes(id, pos, 3, at, S, W, null, 0, err, ['ErrorAbsolute']); snello.dopo += ix.length / 3; if (ix.length > id.length * 0.9 || !ix.length) return;
  g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(ix) : ix, 1));
}
// indice ancora più leggero per gli spicchi lontani: stessi vertici, si cambia solo l'elenco dei triangoli
const LODS = [];
function lontano(m, err) { const g = m.geometry, p = g.attributes.position, n = p.count, id = Uint32Array.from(g.index.array), c = g.attributes.color, S = c ? 6 : 3, at = new Float32Array(n * S), N = g.attributes.normal; for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { at[i * S + j] = N.getComponent(i, j); if (c) at[i * S + 3 + j] = c.getComponent(i, j); } const W = Array.from({ length: S }, (_, j) => j < 3 ? 0.012 : 0.05), [ix] = MeshoptSimplifier.simplifyWithAttributes(id, p.array, 3, at, S, W, null, 0, err, ['ErrorAbsolute']); if (!ix.length || ix.length > id.length * 0.75) return; LODS.push({ g, near: g.index, far: new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(ix) : ix, 1), P: campioni(p), on: false }); }
// la distanza si misura dal punto più vicino, non dal centro: ogni forma tiene un campione rado dei suoi punti
function campioni(p) { const C = new Map(); for (let i = 0; i < p.count; i++) { const x = Math.round(p.getX(i) / 0.7), z = Math.round(p.getZ(i) / 0.7), y = p.getY(i); if (y > 3.4) continue; C.set(x + ',' + z, [x * 0.7, z * 0.7]); } if (!C.size) for (let i = 0; i < p.count; i += Math.max(1, p.count >> 5)) C.set(i, [p.getX(i), p.getZ(i)]); return Float32Array.from([...C.values()].flat()); }
function updateLontano(eye, all) { for (const l of LODS) { let d = 99; const P = l.P; for (let i = 0; i < P.length; i += 2) { const x = P[i] - eye.x, z = P[i + 1] - eye.z, q = x * x + z * z; if (q < d) d = q; } const f = all || d > (l.on ? 8.4 : 10.2); if (f !== l.on) { l.on = f; l.g.setIndex(f ? l.far : l.near); } } }
// una forma ripetuta tante volte e vista da lontano (gli elfi di contorno): si salda e si alleggerisce una volta sola
function snellaCopia(g, err) {
  if (!LITE || !MeshoptSimplifier.supported) return g; const w = weld(g), n = w.attributes.position.count, A = [['normal', 0.004], ['color', 0.05], ['tint', 1]].filter(([k]) => w.attributes[k]), S = A.reduce((a, [k]) => a + w.attributes[k].itemSize, 0), at = new Float32Array(n * S), W = []; let o = 0; for (const [k, p] of A) { const a = w.attributes[k]; for (let j = 0; j < a.itemSize; j++) { W.push(p); for (let i = 0; i < n; i++) at[i * S + o + j] = a.getComponent(i, j); } o += a.itemSize; }
  const [ix] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(w.index.array), w.attributes.position.array, 3, at, S, W, null, 0, err, ['ErrorAbsolute']); if (ix.length) w.setIndex(new THREE.BufferAttribute(Uint16Array.from(ix), 1)); return w;
}
function snellisci() {
  if (!LITE || !MeshoptSimplifier.supported) return; const t0 = performance.now(), G0 = new Map(), s = new V3(); scene.updateMatrixWorld(true);
  const people = new Set([santa.root, ...elves.map(e => e.root)]);
  scene.traverse(o => {
    if (!o.isMesh || !o.geometry || o.geometry.userData.keep || o.geometry.drawRange.count !== Infinity) return; let r = o; while (r.parent && r.parent !== scene) r = r.parent; o.matrixWorld.decompose(_v4, _q2, s); let k = Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z)), n = 1; if (k < 0.2) k = 1; // ciò che adesso è nascosto e rimpicciolito a zero va misurato com'è quando si vede: altrimenti si sbriciola
    if (o.isInstancedMesh && !o.userData.fur) { const m = new THREE.Matrix4(); let q = 0; for (let i = 0; i < Math.min(o.count, 40); i++) { o.getMatrixAt(i, m); q = Math.max(q, m.getMaxScaleOnAxis()); } k *= q || 1; n = o.count; }
    const fur = o.userData.fur || o.userData.furred, mm = o.userData.err ? o.userData.err : people.has(r) ? (fur ? 0.0026 : 0.0011) : r === outdoor ? 0.05 : r === factoryGroup && n > 1 ? 0.0032 : r === factoryGroup || r === houseGroup ? 0.0022 : r === yardGroup || r === houseExt || r === team.group ? 0.004 : 0.0014, e = mm / k; G0.set(o.geometry, { e: Math.min(e, (G0.get(o.geometry) || { e: Infinity }).e), n: Math.max(n, (G0.get(o.geometry) || { n: 0 }).n), map: !!o.material.map || (G0.get(o.geometry) || {}).map, alto: r === factoryGroup && !o.isInstancedMesh });
  });
  for (const [g, q] of G0) try { snellisciGeo(g, q.e, q.n, q.map, q.alto); } catch (x) { console.warn('semplificazione saltata', x.message); }
  for (const m of factoryGroup.children) if (m.isMesh && m.userData.sp && m.geometry.index.count > 4500) try { lontano(m, 0.014); } catch (x) { console.warn('livello lontano saltato', x.message); }
  snello.ms = Math.round(performance.now() - t0);
}
