'use strict';
/* =========================================================
   MENO DISEGNI NEL VISORE
   Ogni oggetto con un materiale suo costa una chiamata di disegno, e nel visore
   ogni chiamata si paga due volte (un occhio per volta). Qui, a scena finita:
   - tutto quello che ha un colore pieno diventa un materiale solo: colore,
     ruvidità e metallo sono scritti nei vertici;
   - i cartelli finiscono in un foglio unico;
   - il corpo di un personaggio, che era fatto di quaranta pezzi appesi alle ossa,
     diventa una decina di pelli che le ossa muovono da dentro la scheda video.
   Le forme, i colori e la luce restano quelli. Sul PC non serve e non si usa.
   ========================================================= */
// aggiunge a un materiale la ruvidità e il metallo letti dai vertici
function vertRM(m, key) {
  const obc = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    obc.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 rm; varying vec2 vRm;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRm = rm;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRm;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRm.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRm.y;');
  };
  m.customProgramCacheKey = () => key; return m;
}
// quanto è lucido davvero un materiale: la vernice trasparente conta come una superficie più liscia
const lucido = m => { const cc = m.clearcoat || 0; return clamp(cc > 0.2 ? lerp(m.roughness, Math.max(0.14, m.clearcoatRoughness + 0.06), cc * 0.75) : m.roughness, 0.08, 1); };
// mette insieme più geometrie tenendo solo i vertici usati. attr: nome → [componenti, tipo, valore se manca]
function fondi(list, attr) {
  let nv = 0, ni = 0; const maps = list.map(({ g, doppio }) => { const id = g.index, n = g.attributes.position.count, r = new Int32Array(n).fill(-1), N = id ? id.count : n; let k = 0; for (let i = 0; i < N; i++) { const a = id ? id.getX(i) : i; if (r[a] < 0) r[a] = k++; } nv += doppio ? k * 2 : k; ni += doppio ? N * 2 : N; return { r, k, N }; });
  const out = new THREE.BufferGeometry(), A = {}; for (const [k, [n, T, , norm]] of Object.entries(attr)) A[k] = new THREE.BufferAttribute(new T(nv * n), n, !!norm); const ix = nv < 65536 ? new Uint16Array(ni) : new Uint32Array(ni); let v0 = 0, i0 = 0;
  list.forEach(({ g, doppio, fill = {}, gira }, q) => {
    const { r, k, N } = maps[q], id = g.index;
    for (const [name, [n, , def]] of Object.entries(attr)) { const s = fill[name] === undefined ? g.attributes[name] : null, d = A[name], f = fill[name] !== undefined ? fill[name] : def; for (let i = 0; i < r.length; i++) if (r[i] >= 0) for (let j = 0; j < n; j++) { const x = s ? s.getComponent(i, j) : typeof f === 'function' ? f(i, j) : Array.isArray(f) ? f[j] : f; d.setComponent(v0 + r[i], j, x); if (doppio) d.setComponent(v0 + k + r[i], j, name === 'normal' ? -x : x); } }
    for (let i = 0; i < N; i += 3) { const a = v0 + r[id ? id.getX(i) : i], b = v0 + r[id ? id.getX(i + 1) : i + 1], c = v0 + r[id ? id.getX(i + 2) : i + 2]; ix[i0++] = gira ? c : a; ix[i0++] = b; ix[i0++] = gira ? a : c; } if (doppio) for (let i = 0; i < N; i += 3) { ix[i0++] = v0 + k + r[id ? id.getX(i + 2) : i + 2]; ix[i0++] = v0 + k + r[id ? id.getX(i + 1) : i + 1]; ix[i0++] = v0 + k + r[id ? id.getX(i) : i]; }
    v0 += doppio ? k * 2 : k;
  });
  for (const k in A) out.setAttribute(k, A[k]); out.setIndex(new THREE.BufferAttribute(ix, 1)); return out;
}
const unione = { prima: 0, dopo: 0 };
/* La fabbrica che sta ferma. Va chiamata dopo la luce precalcolata, che resta nei vertici (lmv, lmw). */
function unisciFermi(G, zona) {
  if (!LITE) return; G.updateMatrixWorld(true); const two = !!LM.tex.albero, A = { position: [3, Float32Array, 0], normal: [3, Float32Array, 0], color: [3, Float32Array, 1], lmv: [4, Uint8Array, 0, true], lmw: [4, Uint8Array, 0, true], rm: [2, Float32Array, 0] };
  const fermi = [...G.children].filter(o => o.isMesh && !o.isInstancedMesh && !o.children.length && o.visible && !o.userData.dynamic && !o.userData.plane && !o.userData.target && !o.morphTargetInfluences && !Array.isArray(o.material) && o.material.isMeshStandardMaterial); unione.prima = G.children.length;
  const luce = o => o.geometry.attributes.lmv, accesa = m => m.emissive && m.emissive.getHex() && m.emissiveIntensity > 0, pieno = m => !m.map && !m.normalMap && !m.transparent && !m.alphaTest && !m.userData.isFur && !accesa(m), via = L => L.forEach(o => { o.parent.remove(o); o.geometry.dispose(); });
  const metti = (g, m) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.raycast = () => {}; o.layers.enable(1); G.add(o); return o; };
  // la parte di una forma che sta in ogni spicchio di sala: stessi vertici, elenco di triangoli diviso
  const spicchi = g => { const H = new Map(), p = g.attributes.position, id = g.index, N = id ? id.count : p.count, at = i => id ? id.getX(i) : i; for (let i = 0; i < N; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2), k = String(zona((p.getX(a) + p.getX(b) + p.getX(c)) / 3, (p.getZ(a) + p.getZ(b) + p.getZ(c)) / 3)); if (!H.has(k)) H.set(k, []); H.get(k).push(a, b, c); } return [...H].map(([k, L]) => { const h = new THREE.BufferGeometry(); h.attributes = g.attributes; h.setIndex(L); return [k, h]; }); };
  // 1. colori pieni: un disegno per spicchio di sala
  const S = new Map(), usati = [], c = new THREE.Color(); for (const o of fermi) if (luce(o) && pieno(o.material) && !o.userData.furred) { const m = o.material, vc = m.vertexColors && o.geometry.attributes.color, R = lucido(m), q = c.copy(m.color).toArray(), fill = { color: vc ? (i, j) => vc.getComponent(i, j) * q[j] : q, rm: [R, m.metalness], ...(o.geometry.attributes.lmw ? {} : { lmw: 0 }) }; usati.push(o); for (const [k, g] of o.userData.sp ? [[o.userData.zona, o.geometry]] : spicchi(o.geometry)) { if (!S.has(k)) S.set(k, []); S.get(k).push({ g, fill, doppio: m.side === THREE.DoubleSide }); } }
  const UNO = vertRM(patch(new THREE.MeshStandardMaterial({ vertexColors: true }), { lm: 1, lm2: two }), 'uno' + two); for (const L of S.values()) { const o = metti(fondi(L, A), UNO); o.userData.sp = o.userData.uno = true; } via(usati);
  // 2. legni e zucchero: pochi triangoli, un disegno solo per tutta la sala
  const T = new Map(); for (const o of [...G.children]) if (o.isMesh && !o.isInstancedMesh && luce(o) && o.userData.sp && !o.userData.uno && o.material.map) { const m = o.material, k = m.map.source.uuid + (m.normalMap ? 'n' : '') + m.type; if (!T.has(k)) T.set(k, []); T.get(k).push(o); }
  for (const L of T.values()) { if (L.length < 2) continue; const m = L[0].material, r0 = m.map.repeat; metti(fondi(L.map(o => { const r = o.material.map.repeat, u = o.geometry.attributes.uv; return { g: o.geometry, fill: r.equals(r0) ? {} : { uv: (i, j) => u.getComponent(i, j) * (j ? r.y / r0.y : r.x / r0.x) } }; }), { position: A.position, normal: A.normal, uv: [2, Float32Array, 0], lmv: A.lmv, lmw: A.lmw }), m).userData.err = m.normalMap && m.color.getHex() === 0xc9b8a8 ? 0.008 : m.normalMap ? 0 : 0.0032; via(L); } // travi e bastoncini stanno lontani: qualche millimetro in meno non si vede
  // 3. lampadine sempre accese: il colore vero sta nei vertici
  const E = fermi.filter(o => o.parent && accesa(o.material) && !o.material.map); if (E.length > 1) { const o = metti(fondi(E.map(o => { o.updateMatrix(); const g = o.geometry.clone().applyMatrix4(o.matrix); return { g, fill: { color: c.copy(o.material.emissive).multiplyScalar(o.material.emissiveIntensity).toArray() } }; }), { position: A.position, color: A.color }), new THREE.MeshBasicMaterial({ vertexColors: true })); o.receiveShadow = false; via(E); }
  // 4. i vetri delle finestre
  const V = []; G.traverse(o => { if (o.isMesh && o.material === MAT.glass && !o.children.length) { for (let p = o; p && p !== G; p = p.parent) if (p.userData.dynamic) return; V.push(o); } }); if (V.length > 1) { const inv = G.matrixWorld.clone().invert(), o = metti(fondi(V.map(o => ({ g: o.geometry.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)) })), { position: A.position, normal: A.normal }), MAT.glass); o.userData.noBake = true; via(V); }
  // 5. cartelli, targhe e carte da regalo: un foglio solo con tutte le scritte
  const K = [], mossi = new Set(LINE.tex); for (const o of [...G.children]) { if (!o.isMesh || o.isInstancedMesh || !luce(o) || o.userData.dynamic || o.children.length) continue; const m = o.material, t = m.map; if (!t || !t.isCanvasTexture || !t.image || m.normalMap || m.transparent || m.alphaTest || mossi.has(t) || accesa(m)) continue; t.updateMatrix(); const u = o.geometry.attributes.uv, e = t.matrix.elements; let ok = true; const U = new Float32Array(u.count * 2); for (let i = 0; i < u.count && ok; i++) { const x = u.getX(i), y = u.getY(i), X = e[0] * x + e[3] * y + e[6], Y = e[1] * x + e[4] * y + e[7]; if (X < -0.002 || X > 1.002 || Y < -0.002 || Y > 1.002) ok = false; U[i * 2] = clamp(X, 0, 1); U[i * 2 + 1] = clamp(Y, 0, 1); } if (ok) K.push({ o, m, img: t.image, U }); }
  if (K.length > 2) {
    const imgs = [...new Set(K.map(k => k.img))], W = 2048, pad = 6; let f = 1, pos, H; for (; ; f *= 0.93) { pos = new Map(); let x = 0, y = 0, row = 0; for (const im of [...imgs].sort((p, q) => q.height - p.height)) { const w = Math.ceil(im.width * Math.min(1, 1024 / im.width) * f) + pad * 2, h = Math.ceil(im.height * Math.min(1, 1024 / im.width) * f) + pad * 2; if (x + w > W) { x = 0; y += row; row = 0; } pos.set(im, [x, y, w, h]); x += w; row = Math.max(row, h); } H = y + row; if (H <= 2048) break; }
    H = H <= 512 ? 512 : H <= 1024 ? 1024 : 2048; const T2 = canvasTex(W, H, g => { for (const [im, [x, y, w, h]] of pos) { g.drawImage(im, x, y, w, h); g.drawImage(im, x + pad, y + pad, w - pad * 2, h - pad * 2); } }); T2.anisotropy = 8;
    const mat = vertRM(patch(new THREE.MeshStandardMaterial({ map: T2, vertexColors: true }), { lm: 1, lm2: two }), 'cartelli' + two); metti(fondi(K.map(({ o, m, img, U }) => { const [x, y, w, h] = pos.get(img); return { g: o.geometry, doppio: m.side === THREE.DoubleSide, fill: { color: c.copy(m.color).toArray(), rm: [lucido(m), m.metalness], uv: (i, j) => j ? 1 - (y + pad + (1 - U[i * 2 + 1]) * (h - pad * 2)) / H : (x + pad + U[i * 2] * (w - pad * 2)) / W } }; }), { ...A, uv: [2, Float32Array, 0] }), mat); via(K.map(k => k.o)); unione.foglio = [K.length, W, H, +f.toFixed(2)];
  }
  unione.dopo = G.children.length;
}
/* I personaggi. Le ossa restano gli stessi nodi di prima, quindi animazioni, cappelli che dondolano e
   palpebre funzionano allo stesso modo: cambia solo chi li disegna. I pezzi originali restano nascosti,
   servono per l'istantanea da lontano. */
const PELLE = new Map(); // materiali condivisi fra tutti i personaggi
const conOssa = (m, extra) => { const c = m.clone(); c.defines = { ...(m.defines || {}) }; c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; if (extra) extra(c); return c; };
function unisciCorpo(c) {
  if (!LITE || c.pelle) return; const root = c.root; root.updateMatrixWorld(true);
  const bones = [], inv = [], idx = new Map(), mossi = new Set([...c.lids, ...c.jiggles.map(j => j.obj)]), osso = (o, scala) => { if (!idx.has(o)) { idx.set(o, bones.length); bones.push(o); inv.push(scala ? new THREE.Matrix4().makeScale(1 / o.scale.x, 1 / o.scale.y, 1 / o.scale.z) : new THREE.Matrix4()); } return idx.get(o); };
  const G0 = new Map(), nascosti = [], peli = [], col = new THREE.Color(), vedi = o => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return false; return true; };
  c.hips.traverse(o => {
    if (!o.isMesh || !vedi(o) || o.geometry.morphAttributes.position || o.geometry.attributes.bw) return; if (o.isInstancedMesh && !o.userData.fur) return; const m = o.material; if (Array.isArray(m) || m.transparent) return;
    if (o.userData.fur) { peli.push(o); return; }
    const occhio = m.customProgramCacheKey && m.customProgramCacheKey() === 'eye', solo = mossi.has(o) || occhio, k = osso(solo ? o : o.parent, solo), M = solo ? new THREE.Matrix4().makeScale(o.scale.x, o.scale.y, o.scale.z) : (o.updateMatrix(), o.matrix);
    const kind = occhio || m === DEER_EYE ? 'o' + m.uuid : m.isMeshBasicMaterial ? 'b' : m.map ? 'c' + m.map.uuid : m.userData.fx && m.userData.fx.skin ? 'pelle' : m.sheen > 0 && m.userData.fx && m.userData.fx.detail ? 'stoffa' + [m.userData.fx.ds, m.userData.fx.dc, m.userData.fx.dn].join() : 'liscio';
    if (!G0.has(kind)) G0.set(kind, []); G0.get(kind).push({ o, m, k, M }); nascosti.push(o);
  });
  const A = { position: [3, Float32Array, 0], normal: [3, Float32Array, 0], uv: [2, Float32Array, 0], color: [3, Float32Array, 1], rm: [2, Float32Array, 0], skinIndex: [4, Uint8Array, 0], skinWeight: [4, Uint8Array, 0, true] }, skel = new THREE.Skeleton(bones, inv), pelle = c.pelle = [], sfera = c.sferaPelle = new THREE.Sphere(new V3(0, (c.headY || 1) * 0.62, 0), (c.headY || 1) * 0.95);
  const pezzo = ({ o, m, k, M }) => { const g = o.geometry.clone(); g.applyMatrix4(M); const vc = m.vertexColors && g.attributes.color; col.copy(m.color); const q = [col.r, col.g, col.b]; return { g, gira: M.determinant() < 0, doppio: m.side === THREE.DoubleSide, fill: { color: vc ? (i, j) => vc.getComponent(i, j) * q[j] : q, rm: [lucido(m), m.metalness || 0], skinIndex: [k, 0, 0, 0], skinWeight: [1, 0, 0, 0] } }; };
  const metti = (g, mat, ombra) => { const s = new THREE.SkinnedMesh(g, mat); s.bind(skel, new THREE.Matrix4()); s.boundingSphere = sfera; s.boundingBox = new THREE.Box3(new V3(-1, -0.2, -1), new V3(1, 2.4, 1)); s.castShadow = s.receiveShadow = ombra; s.raycast = () => {}; s.userData.pelle = true; root.add(s); pelle.push(s); return s; };
  for (const [kind, L] of G0) {
    const m0 = L[0].m; if (!PELLE.has(kind)) {
      let mat; if (kind === 'liscio') { mat = vertRM(patch(new THREE.MeshStandardMaterial({ vertexColors: true }), {}), 'liscioRM'); }
      else if (kind.startsWith('stoffa')) { mat = conOssa(m0, q => { q.color.set(0xffffff); q.vertexColors = true; q.sheenColor = new THREE.Color(1, 1, 1); const obc = m0.onBeforeCompile; q.onBeforeCompile = (sh, r) => { obc.call(q, sh, r); sh.fragmentShader = sh.fragmentShader.replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n#ifdef USE_SHEEN\n material.sheenColor *= mix(vColor, vec3(1.0), 0.12);\n#endif'); }; q.customProgramCacheKey = () => 'stoffaSK'; }); }
      else mat = conOssa(m0, q => { if (kind === 'pelle' || kind === 'b' || kind[0] === 'c') { q.color.set(0xffffff); q.vertexColors = true; } }); mat.side = THREE.FrontSide; PELLE.set(kind, mat); }
    metti(fondi(L.map(pezzo), A), PELLE.get(kind), kind !== 'b' && kind[0] !== 'o');
  }
  // il pelo: stesse ciocche, stessi strati, un disegno solo
  if (peli.length) {
    const P = new Map(); for (const I of peli) { const f = I.userData.fur, k = [f.len, f.den, f.grav, f.curl, f.k || 1, I.material.color.getHex()].join(); if (!P.has(k)) P.set(k, []); P.get(k).push(I); }
    for (const L of P.values()) {
      const I0 = L[0], kind = { ...I0.userData.fur }, g = fondi(L.map(I => pezzo({ o: I, m: { color: col.set(0xffffff), vertexColors: I.material.vertexColors, side: THREE.FrontSide, roughness: 1, metalness: 0 }, k: osso(I.parent), M: (I.updateMatrix(), I.matrix) })), A); kind.u = { value: I0.count };
      const base = { color: I0.material.color, vertexColors: true, isMaterial: true }, mat = furMat(base, kind, false), s = metti(g, mat, false); s.isInstancedMesh = true; s.count = I0.count; const id = new THREE.Matrix4(), a = new Float32Array(24 * 16); for (let i = 0; i < 24; i++) id.toArray(a, i * 16); s.instanceMatrix = new THREE.InstancedBufferAttribute(a, 16); s.instanceColor = null; s.morphTexture = null; s.userData.fur = kind; s.renderOrder = 0;
      for (const I of L) { const q = FURS.indexOf(I); if (q >= 0) FURS.splice(q, 1); nascosti.push(I); } FURS.push(s);
    }
  }
  // da lontano: corpo in un disegno solo e occhi in un altro, con pochi triangoli ma vivi (li muovono le stesse ossa)
  if (c.kind === 'elf') {
    const riga = (m, u) => { const a = new THREE.Color(m.map === TEX.tightsRed ? 0xe62832 : 0x288c46).toArray(), b = new THREE.Color(0xfaf6f0).toArray(); return (i, j) => (Math.floor(u.getY(i) * 12 + 1200) % 2 ? a : b)[j] * 0.9; };
    // per semplificare, ogni parte si mette nella posa di riposo (le ossa hanno ognuna il suo sistema)
    const ri = root.matrixWorld.clone().invert(), MB = bones.map((b, i) => ri.clone().multiply(b.matrixWorld).multiply(inv[i])), v = new V3();
    const riduci = (L, err, wn, wc) => { const g = fondi(L, A), n = g.attributes.position.count, at = new Float32Array(n * 6), w = new Float32Array(n * 3); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { at[i * 6 + j] = g.attributes.normal.getComponent(i, j); at[i * 6 + 3 + j] = g.attributes.color.getComponent(i, j); } v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(MB[g.attributes.skinIndex.getX(i)]).toArray(w, i * 3); } if (MeshoptSimplifier.supported) { const [ix] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(g.index.array), w, 3, at, 6, [wn, wn, wn, wc, wc, wc], null, 0, err, ['ErrorAbsolute']); if (ix.length) g.setIndex(new THREE.BufferAttribute(n < 65536 ? Uint16Array.from(ix) : ix, 1)); } return fondi([{ g }], A); };
    const corpo = [], occhi = [], bocca = []; let ME = null; for (const [kind, L] of G0) for (const q of L) { const p = pezzo(q), m = q.m; if (kind[0] === 'o') { occhi.push(p); ME = PELLE.get(kind); continue; } if (kind === 'b') continue; if (m.map === TEX.tightsRed || m.map === TEX.tightsGreen) p.fill.color = riga(m, p.g.attributes.uv); else if (m.map || q.o.userData.furred) p.fill.color = lodColor(q.o)[0].toArray(); (m === LIP_MAT ? bocca : corpo).push(p); }
    c.lontana = [metti(fondi([{ g: riduci(corpo, 0.0042, 0.004, 0.02) }, { g: riduci(bocca, 0.0012, 0, 0) }], A), PELLE.get('liscio'), false), metti(riduci(occhi, 0.0016, 0, 0), ME, false)]; pelle.length -= 2; c.lontana.forEach(o => { o.visible = false; });
  }
  skel.bones = bones; skel.boneInverses = inv; skel.init(); for (const o of nascosti) { o.visible = false; o.userData.originale = true; } c.nascosti = nascosti;
}
