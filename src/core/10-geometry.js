'use strict';
/* =========================================================
   GEOMETRIE MORBIDE (niente spigoli: tutto arrotondato)
   ========================================================= */
// scatola smussata: uv in metri con la venatura lungo il lato più lungo, e facce suddivise
// abbastanza da raccogliere bene la luce precalcolata
function rbox(w, h, d, r = 0.03, seg = 2) {
  const H = [w / 2, h / 2, d / 2]; r = Math.min(r, H[0] - 1e-4, H[1] - 1e-4, H[2] - 1e-4); if (Math.max(w, h, d) < 0.25) seg = Math.min(seg, 2);
  const ax = H.map(q => { const i = q - r, L = []; for (let k = 0; k <= seg; k++) L.push(-i - r * Math.cos(k / seg * Math.PI / 2)); const n = Math.max(1, Math.min(60, Math.ceil(2 * i / 0.3))); for (let k = 1; k < n; k++) L.push(-i + 2 * i * k / n); for (let k = 0; k <= seg; k++) L.push(i + r * Math.sin(k / seg * Math.PI / 2)); return L; });
  const pos = [], nor = [], uv = [], idx = [];
  for (let a = 0; a < 3; a++) for (const s of [-1, 1]) {
    let u = (a + 1) % 3, v = (a + 2) % 3; const A = ax[u], B = ax[v], base = pos.length / 3, swap = H[u] > H[v];
    for (const q of B) for (const p of A) {
      const P = [0, 0, 0]; P[a] = s * H[a]; P[u] = p; P[v] = q; const c = P.map((x, k) => clamp(x, -(H[k] - r), H[k] - r)), n = P.map((x, k) => x - c[k]), l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) { n[k] /= l; pos.push(c[k] + n[k] * r); nor.push(n[k]); }
      if (swap) uv.push(q + a * 0.37, p + s * 0.21); else uv.push(p + a * 0.37, q + s * 0.21);
    }
    const W = A.length; for (let j = 0; j < B.length - 1; j++) for (let i = 0; i < W - 1; i++) { const p0 = base + j * W + i, p1 = p0 + 1, p2 = p0 + W, p3 = p2 + 1; if (s > 0) idx.push(p0, p1, p3, p0, p3, p2); else idx.push(p0, p3, p1, p0, p2, p3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
}
// salda i vertici identici (posizione, normale, colore, trama): stessi triangoli, un terzo dei vertici
function weld(g) {
  const at = Object.values(g.attributes), n = g.attributes.position.count, F = at.map(a => a.array instanceof Float32Array && !a.isInterleavedBufferAttribute ? a.array : Float32Array.from({ length: n * a.itemSize }, (_, i) => a.getComponent((i / a.itemSize) | 0, i % a.itemSize))), S = at.map(a => a.itemSize), B = F.map(f => new Uint32Array(f.buffer, f.byteOffset, f.length)); for (const f of F) for (let i = 0; i < f.length; i++) if (f[i] === 0) f[i] = 0;
  let cap = 16; while (cap < n * 2) cap *= 2; const T = new Int32Array(cap).fill(-1), re = new Uint32Array(n), keep = []; for (let i = 0; i < n; i++) { let h = 2166136261; for (let k = 0; k < B.length; k++) { const b = B[k], s = S[k]; for (let j = 0; j < s; j++) { h = Math.imul(h ^ b[i * s + j], 16777619); h ^= h >>> 15; } } let q = (h >>> 0) & (cap - 1); for (;;) { const v = T[q]; if (v < 0) { T[q] = i; re[i] = keep.length; keep.push(i); break; } let same = true; for (let k = 0; same && k < B.length; k++) { const b = B[k], s = S[k]; for (let j = 0; j < s; j++) if (b[i * s + j] !== b[v * s + j]) { same = false; break; } } if (same) { re[i] = re[v]; break; } q = (q + 1) & (cap - 1); } }
  const m = keep.length, id = g.index ? g.index.array : null, N = id ? id.length : n, ix = m < 65536 ? new Uint16Array(N) : new Uint32Array(N); for (let i = 0; i < N; i++) ix[i] = re[id ? id[i] : i]; const o = new THREE.BufferGeometry(); Object.keys(g.attributes).forEach((k, q) => { const s = S[q], a = new Float32Array(m * s), f = F[q]; for (let i = 0; i < m; i++) for (let j = 0; j < s; j++) a[i * s + j] = f[keep[i] * s + j]; o.setAttribute(k, new THREE.BufferAttribute(a, s)); }); o.setIndex(new THREE.BufferAttribute(ix, 1)); o.userData = g.userData; for (const q of g.groups) o.addGroup(q.start, q.count, q.materialIndex); return o;
}
// piano con uv in metri
function planeM(w, h, sx = 1, sy = 1) { const g = new THREE.PlaneGeometry(w, h, sx, sy), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * w, a.getY(i) * h); return g; }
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
// la stessa, per i bordi di pelo dei personaggi: nel visore con meno facce (i personaggi si muovono, quindi non hanno luce precalcolata)
const pelliccia = (R, r, amp, freq, rs = 64, ts = 14) => IS_LITE && R < 0.2 ? fluffyTorus(R, r, amp, freq, Math.round(rs * 0.7), Math.max(7, Math.round(ts * 0.75))) : fluffyTorus(R, r, amp, freq, rs, ts);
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
  const pg = rbox(w, h, d, Math.min(w, h, d) * 0.035); { const a = pg.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * 4, a.getY(i) * 4); }
  const g = new THREE.Group(), pm = PAPER_MATS[paperIdx % PAPER_MATS.length], rm = RIBBONS[ribbonIdx % RIBBONS.length];
  g.add(new THREE.Mesh(pg, pm));
  const r1 = new THREE.Mesh(rbox(w * 0.16, h + 0.004, d + 0.004, 0.006), rm), r2 = new THREE.Mesh(rbox(w + 0.004, h + 0.004, d * 0.16, 0.006), rm); g.add(r1, r2);
  const bs = Math.min(w, d) * 0.22;
  for (const s of [-1, 1]) { const loop = new THREE.Mesh(new THREE.TorusGeometry(bs * 0.6, bs * 0.18, 8, 18), rm); loop.position.set(s * bs * 0.55, h / 2 + bs * 0.45, 0); loop.rotation.set(0, 0, s * 0.6); loop.scale.set(1, 0.75, 0.55); g.add(loop); }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(bs * 0.28, 12, 10), rm); knot.position.y = h / 2 + bs * 0.15; g.add(knot);
  return g;
}
// abete vero: rami con aghi disegnati, piegati dal peso, disposti a palchi intorno al tronco
const BRANCH_GEO = (() => {
  const parts = []; for (const [ry, dy] of [[0, 0], [0.55, 0.015], [-0.55, 0.015]]) {
    const g = new THREE.PlaneGeometry(0.82, 1, IS_LITE ? 1 : 2, IS_LITE ? 2 : 4), p = g.attributes.position; g.translate(0, 0.5, 0);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * Math.cos(ry), -0.16 * y * y - Math.abs(x) * 0.12 + dy + x * Math.sin(ry), y); }
    g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) { const v = new V3(p.getX(i) * 1.5, 0.42, p.getZ(i) * 0.9 - 0.25).normalize(); n.setXYZ(i, v.x, v.y, v.z); } parts.push(g);
  }
  return mergeGeometries(parts);
})();
const needleMat = (snow, tint = 0xffffff) => { const m = new THREE.MeshStandardMaterial({ map: snow ? TEX.branch_snow : TEX.branch, color: tint, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.75 }); m.alphaToCoverage = !IS_QUEST; m.shadowSide = THREE.DoubleSide; const obc = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal); nonPerturbedNormal = normal;').replace('#include <map_fragment>', 'diffuseColor *= texture2D(map, vMapUv, -1.6);\n { float tip = vMapUv.y; diffuseColor.rgb *= mix(0.10, 1.9, tip * tip * tip) * (1.35 - 1.1 * abs(vMapUv.x - 0.5) * 2.0); }'); }; m.onBeforeCompile = obc; m.customProgramCacheKey = () => 'needle'; return m; };
const NEEDLE = needleMat(false, 0xe8f2e4), NEEDLE_SNOW = needleMat(true, 0xf0f4f4);
const STAR_MAT = MAT.gold.clone(); STAR_MAT.emissive.setHex(0xff9a30); STAR_MAT.emissiveIntensity = 0.75;
const treeR = (t, R) => R * Math.pow(1 - t, 0.86) * 0.98 + R * 0.03;
function christmasTree(height, radius, opts = {}) {
  const seed0 = _seed; srand((height * 1000 | 0) + (radius * 7919 | 0));
  const g = new THREE.Group(), small = height < 1.2, y0 = height * 0.1, H = height * 0.9;
  addMesh(g, new THREE.CylinderGeometry(radius * 0.02, radius * 0.075, height * 0.98, 12), MAT.darkWood, 0, height * 0.49, 0);
  const core = addMesh(g, new THREE.ConeGeometry(radius * 0.46, H * 0.88, 18, 4), std(0x0c1a0e, 1), 0, y0 + H * 0.47, 0);
  const want = Math.round((small ? 90 : clamp(height * 210, 420, 1500)) * (opts.dense || 1) * (IS_LITE ? QLEVELS.visore.tree : 1)), B = new THREE.InstancedMesh(BRANCH_GEO, opts.snow ? NEEDLE_SNOW : NEEDLE, want), m4 = new THREE.Matrix4(), q = new Q(), qy = new Q(), e = new THREE.Euler(), c = new THREE.Color();
  for (let i = 0; i < want; i++) {
    const u = (i + 0.5) / want, t = 1 - Math.sqrt(1 - u * 0.985), R = treeR(t, radius), a = i * 2.39996 + srr(-0.25, 0.25), inner = i % 4 === 0 ? 0.66 : srr(0.9, 1.12), len = (R * 0.6 + radius * 0.12) * srr(0.8, 1.2), start = Math.max(0, R * inner - len * 0.96);
    e.set(-lerp(-0.18, 0.75, t) + srr(-0.12, 0.12), a, srr(-0.35, 0.35), 'YXZ'); q.setFromEuler(e); m4.compose(new V3(Math.sin(a) * start, y0 + t * H + srr(-0.02, 0.02) * height, Math.cos(a) * start), q, new V3(len, len, len)); B.setMatrixAt(i, m4);
    const s = (inner < 0.7 ? 0.35 : 1) * Math.pow(srr(0.62, 1.25), 2); B.setColorAt(i, c.setRGB(s * srr(0.92, 1.06), s, s * srr(0.9, 1.05)));
  }
  B.userData.noBake = true; g.add(B);
  if (opts.star !== false) { const st = addMesh(g, starGeo(radius * 0.17, radius * 0.045), opts.starMat || STAR_MAT, 0, height * 1.03, 0); st.userData.dynamic = true; g.userData.star = st; }
  const pick = (t, a, k) => { const R = treeR(t, radius) * k; return [Math.sin(a) * R, y0 + t * H - R * 0.1, Math.cos(a) * R]; };
  if (opts.ornaments) {
    const n = opts.ornaments, r = radius * (small ? 0.075 : 0.042), geo = new THREE.SphereGeometry(r, ...(IS_LITE ? [11, 7] : [28, 20])), cap = new THREE.CylinderGeometry(r * 0.22, r * 0.25, r * 0.28, 10); cap.translate(0, r * 1.05, 0);
    const orn = new THREE.InstancedMesh(geo, new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0.75, clearcoat: 1, clearcoatRoughness: 0.03 }), n), caps = new THREE.InstancedMesh(cap, MAT.gold, n), cols = [0x9c0f18, 0xc9963c, 0x9c0f18, 0xd9d4c8, 0x14502c, 0xb8792c];
    for (let i = 0; i < n; i++) { const t = Math.pow((i + 0.5) / n, 1.35) * 0.88, a = i * 2.39996 * 1.37, [x, y, z] = pick(t, a, srr(0.88, 1.0)), s = srr(0.75, 1.25); m4.compose(new V3(x, y - r, z), qy.identity(), new V3(s, s, s)); orn.setMatrixAt(i, m4); caps.setMatrixAt(i, m4); orn.setColorAt(i, c.setHex(cols[i % cols.length])); }
    orn.userData.noBake = caps.userData.noBake = true; orn.userData.palla = caps.userData.palla = r; g.add(orn, caps);
  }
  if (opts.lights) {
    const n = opts.lights, turns = opts.rings ? opts.rings : Math.max(4, height * 1.6), sz = radius * (small ? 0.03 : 0.0095), cols = opts.warm === false ? undefined : [0xffb45a, 0xffc070, 0xffa848], P = []; for (let i = 0; i < n; i++) { const t = 1 - Math.sqrt(1 - (i / n) * 0.94); P.push([t, ...pick(t, t * TAU * turns, 0.97)]); }
    if (opts.rings) { // un giro di luci per ogni stazione, dal basso verso l'alto: si accendono uno per volta
      g.userData.rings = []; for (let k = 0; k < opts.rings; k++) { const u0 = 0.02 + k * 0.133, u1 = u0 + 0.118, Q = [], m = Math.round(150 * (1 - u0) + 26); for (let i = 0; i < m; i++) { const u = lerp(u0, u1, (i % 3) / 2.4 + sr() * 0.12), a = i / m * TAU; Q.push(pick(u, a, srr(0.95, 1.0))); } const r = bulbs(Q, sz, [[0xffb45a, 0xffc070, 0xffa848], [0xffb45a, 0xff5038, 0xffc070]][k % 2]); g.add(r); g.userData.rings.push(r); } }
    else g.add(bulbs(P.map(p => p.slice(1)), sz, cols)); }
  _seed = seed0; return g;
}
// lampadine: un nucleo luminoso e un alone morbido, tutto in due sole chiamate di disegno
const haloMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 900 }, uTime: G.uTime, uK: { value: 1 } },
  vertexShader: 'attribute vec3 color; attribute float size; varying vec3 vC; uniform float uH, uTime, uK; void main(){ vC = color * uK * (0.86 + 0.14 * sin(uTime * 2.3 + position.x * 37.0 + position.y * 23.0)); vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = clamp(size * uH / -p.z, 0.0, 90.0); vC *= smoothstep(0.15, 0.5, -p.z); }',
  fragmentShader: 'varying vec3 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 3.0); gl_FragColor = vec4(vC * a * ' + (IS_LITE ? '0.85' : '0.38') + ', 1.0); }' });
quality.hooks.push(() => { haloMat.uniforms.uH.value = renderer.domElement.height * 0.78; });
const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffffff }), DEF_BULBS = [0xffb45a, 0xff4030, 0x5a9cff, 0x58d070, 0xffc878];
// ghirlande e lucine ferme: tante file diverse diventano pochi disegni, divisi per zona
function fondiIstanze(group, zona, luci = zona, tanti = 460) {
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert(), M = new THREE.Matrix4(), A = new THREE.Matrix4(), v = new V3(), q = new Q(), s = new V3(), c = new THREE.Color(), fixed = o => { for (let p = o; p && p !== group; p = p.parent) if (p.userData.dynamic || p.userData.solo || p.userData.target) return false; return true; }, B = new Map(), get = (k, d) => { if (!B.has(k)) B.set(k, d()); return B.get(k); }, gone = [];
  group.traverse(o => {
    if (!o.isInstancedMesh || !fixed(o)) return; if (o.geometry === BRANCH_GEO && (o.material === NEEDLE || o.material === NEEDLE_SNOW) && o.count < tanti) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, A); M.multiplyMatrices(inv, o.matrixWorld).multiply(A); v.setFromMatrixPosition(M); if (o.instanceColor) o.getColorAt(i, c); else c.setRGB(1, 1, 1); const b = get('r' + (o.material === NEEDLE ? 0 : 1) + zona(v.x, v.z), () => ({ m: o.material, L: [] })); b.L.push([M.clone(), c.getHex(THREE.LinearSRGBColorSpace)]); } gone.push(o); }
    else if (o.material === bulbMat && o.parent && o.parent.userData.k) { const h = o.parent.children[1], hc = h.geometry.attributes.color, hs = h.geometry.attributes.size; const R = o.geometry.parameters.radius; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, A); M.multiplyMatrices(inv, o.matrixWorld).multiply(A); M.decompose(v, q, s); const b = get('l' + luci(v.x, v.z), () => ({ l: [] })); o.getColorAt(i, c); b.l.push([v.x, v.y, v.z, R * s.x, c.r, c.g, c.b, hc.getX(i), hc.getY(i), hc.getZ(i), hs.getX(i)]); } gone.push(o, h); }
  });
  if (LITE) { const P = new Map(); group.traverse(o => { if (!o.isInstancedMesh || !o.userData.palla || !fixed(o) || o.count > 120) return; const k = o.material === MAT.gold ? 'cap' : 'orn'; if (!P.has(k)) P.set(k, []); P.get(k).push(o); }); for (const L of P.values()) { if (L.length < 2) continue; const n = L.reduce((a, o) => a + o.count, 0), r0 = L[0].userData.palla, I = new THREE.InstancedMesh(L[0].geometry, L[0].material, n); let j = 0; for (const o of L) for (let i = 0; i < o.count; i++, j++) { o.getMatrixAt(i, A); M.multiplyMatrices(inv, o.matrixWorld).multiply(A); v.setScalar(o.userData.palla / r0); M.scale(v); I.setMatrixAt(j, M); if (o.instanceColor) { o.getColorAt(i, c); I.setColorAt(j, c); } } I.userData.noBake = true; I.raycast = () => {}; group.add(I); gone.push(...L); } }
  gone.forEach(o => o.parent.remove(o)); for (const b of B.values()) {
    if (b.L) { const o = new THREE.InstancedMesh(BRANCH_GEO, b.m, b.L.length); b.L.forEach(([m, k], i) => { o.setMatrixAt(i, m); o.setColorAt(i, c.setHex(k, THREE.LinearSRGBColorSpace)); }); o.userData.noBake = true; o.raycast = () => {}; group.add(o); continue; }
    const n = b.l.length, o = new THREE.InstancedMesh(new THREE.SphereGeometry(1, ...(IS_LITE ? [6, 3] : [9, 7])), bulbMat, n), hg = new THREE.BufferGeometry(), p = new Float32Array(n * 3), k = new Float32Array(n * 3), z = new Float32Array(n); b.l.forEach((l, i) => { M.makeScale(l[3], l[3] * 1.35, l[3]).setPosition(l[0], l[1], l[2]); o.setMatrixAt(i, M); o.setColorAt(i, c.setRGB(l[4], l[5], l[6])); p.set(l.slice(0, 3), i * 3); k.set(l.slice(7, 10), i * 3); z[i] = l[10]; }); o.userData.noBake = true; o.raycast = () => {}; hg.setAttribute('position', new THREE.BufferAttribute(p, 3)); hg.setAttribute('color', new THREE.BufferAttribute(k, 3)); hg.setAttribute('size', new THREE.BufferAttribute(z, 1)); const h = new THREE.Points(hg, haloMat); h.renderOrder = 3; h.userData.noBake = true; h.raycast = () => {}; group.add(o, h);
  }
}
function bulbs(P, size, cols = DEF_BULBS) {
  const g = new THREE.Group(), n = P.length, geo = new THREE.SphereGeometry(size, ...(IS_LITE ? [6, 4] : [10, 8])), b = new THREE.InstancedMesh(geo, bulbMat, n), m4 = new THREE.Matrix4(), c = new THREE.Color(), pc = [], ps = [], pp = [];
  P.forEach(([x, y, z], i) => { m4.makeScale(1, 1.35, 1).setPosition(x, y, z); b.setMatrixAt(i, m4); c.setHex(cols[i % cols.length]); pp.push(x, y, z); pc.push(c.r, c.g, c.b); ps.push(size * (IS_LITE ? 21 : 10)); b.setColorAt(i, c.multiplyScalar(IS_LITE ? 1.8 : 5)); });
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(pc, 3)); hg.setAttribute('size', new THREE.Float32BufferAttribute(ps, 1)); const hm = haloMat.clone(); hm.uniforms = { uH: haloMat.uniforms.uH, uTime: G.uTime, uK: { value: 1 } }; const h = new THREE.Points(hg, hm); h.renderOrder = 3; g.userData.k = hm.uniforms.uK; g.userData.set = v => { if (b.material === bulbMat) b.material = bulbMat.clone(); b.material.color.setScalar(v * v + 0.018); hm.uniforms.uK.value = v; h.visible = v > 0.02; }; h.userData.noBake = b.userData.noBake = true; h.raycast = () => {}; g.add(b, h); return g;
}
// filo di lucine istanziate lungo una curva
function stringLights(points, n, cols, size = 0.013) {
  const curve = new THREE.CatmullRomCurve3(points), P = []; for (let i = 0; i < n; i++) { const p = curve.getPointAt(i / (n - 1)); P.push([p.x, p.y - size * 1.6, p.z]); }
  const g = bulbs(P, size, cols); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, n * 2, 0.004, 4, false), MAT.black)); return g;
}
// ghirlanda di abete morbida
function garland(points, r = 0.06) {
  const seed0 = _seed; srand(points.length * 97 + (r * 1e4 | 0));
  const curve = new THREE.CatmullRomCurve3(points), L = curve.getLength(), n = Math.round(L / r * (IS_LITE ? 2.6 : 5)), g = new THREE.Group(), I = new THREE.InstancedMesh(BRANCH_GEO, NEEDLE, n), m4 = new THREE.Matrix4(), c = new THREE.Color(), up = new V3(), q = new Q(), z = new V3(0, 0, 1);
  for (let i = 0; i < n; i++) { const p = curve.getPointAt((i + 0.5) / n), t = curve.getTangentAt((i + 0.5) / n); up.set(srr(-1, 1), srr(-1, 1), srr(-1, 1)).normalize().addScaledVector(t, 0.9).normalize(); q.setFromUnitVectors(z, up); const s = r * srr(1.7, 2.7); m4.compose(p, q, new V3(s, s, s)); I.setMatrixAt(i, m4); const k = srr(0.6, 1.1); I.setColorAt(i, c.setRGB(k, k, k)); }
  I.userData.noBake = true; g.add(I); g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, points.length * 6, r * 0.3, 6, false), MAT.holly)); _seed = seed0; return g;
}
// coroncina d'abete con bacche
function wreath(parent, x, y, z, R, ry = 0) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); const pts = []; for (let k = 0; k <= 16; k++) { const a = k / 16 * TAU; pts.push(new V3(Math.cos(a) * R, Math.sin(a) * R, 0)); } g.add(garland(pts, R * 0.22)); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.2; for (let j = 0; j < 2; j++) addMesh(g, new THREE.SphereGeometry(R * 0.055, 12, 10), MAT.berry, Math.cos(a + j * 0.13) * R * 1.02, Math.sin(a + j * 0.13) * R * 1.02, R * 0.2); } return g; }
function blobAt(parent, x, y, z, sx, sz) { const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), MAT.blob); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.004, z); m.renderOrder = 1; parent.add(m); return m; }
// facce per la roba che sta ferma: le stesse in tutte le qualità, sennò la luce precalcolata non combacia
const FERMO = n => Math.max(6, Math.round(n * 0.6));
// La luce è scritta nei vertici: un lato lungo otto metri (colonne, zoccoli, cornicioni) ne avrebbe solo agli estremi,
// e verrebbe scuro in mezzo alla stanza illuminata. Qui i lati più lunghi di L si spezzano a metà finché bastano.
// La scelta dipende solo dal lato, quindi due triangoli vicini lo spezzano nello stesso punto e non si aprono fessure.
function spezza(g, L) {
  const names = Object.keys(g.attributes), A = names.map(k => ({ n: g.attributes[k].itemSize, v: Array.from(g.attributes[k].array) })), P = A[names.indexOf('position')].v; let ix = Array.from(g.index.array), nv = P.length / 3, L2 = L * L, toccato = false;
  const lungo = (a, b) => (P[a * 3] - P[b * 3]) ** 2 + (P[a * 3 + 1] - P[b * 3 + 1]) ** 2 + (P[a * 3 + 2] - P[b * 3 + 2]) ** 2 > L2;
  for (let giro = 0; giro < 7; giro++) {
    const M = new Map(), mid = (a, b) => { const k = a < b ? a * 4194304 + b : b * 4194304 + a; let m = M.get(k); if (m === undefined) { m = nv++; M.set(k, m); for (const q of A) for (let j = 0; j < q.n; j++) q.v.push((q.v[a * q.n + j] + q.v[b * q.n + j]) / 2); } return m; }, out = []; let n = 0;
    for (let i = 0; i < ix.length; i += 3) {
      let a = ix[i], b = ix[i + 1], c = ix[i + 2], x = lungo(a, b), y = lungo(b, c), z = lungo(c, a); const s = x + y + z; if (!s) { out.push(a, b, c); continue; } n++;
      if (s === 3) { const p = mid(a, b), q = mid(b, c), r = mid(c, a); out.push(a, p, r, p, b, q, r, q, c, p, q, r); continue; }
      if (s === 1) { while (!x) { [a, b, c] = [b, c, a]; [x, y, z] = [y, z, x]; } const p = mid(a, b); out.push(a, p, c, p, b, c); continue; }
      while (x) { [a, b, c] = [b, c, a]; [x, y, z] = [y, z, x]; } const q = mid(b, c), r = mid(c, a); out.push(c, r, q, r, a, q, a, b, q); // lunghi bc e ca
    }
    ix = out; if (!n) break; toccato = true;
  }
  if (!toccato) return g; const h = new THREE.BufferGeometry(); names.forEach((k, i) => h.setAttribute(k, new THREE.BufferAttribute(new Float32Array(A[i].v), A[i].n))); h.setIndex(new THREE.BufferAttribute(new Uint32Array(ix), 1)); return h;
}
// fusione delle geometrie statiche di un gruppo (meno chiamate di disegno = più fluidità sul Quest).
// Restituisce l'elenco di chi riceve la luce precalcolata: i piani grandi (mappa di luce) e il resto (luce per vertice).
// spicchio(x, z): se c'è, i materiali più pesanti si dividono in spicchi, così quello che sta alle spalle non si disegna
function bakeStatic(group, spicchio, L = 1.05, R = 1e9) {
  group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), buckets = new Map(), out = [];
  const dyn = o => { for (let p = o; p && p !== group; p = p.parent) if (p.userData.dynamic || p.userData.noBake || p.userData.target) return true; return false; };
  const list = []; group.traverse(o => { if (o.isMesh) list.push(o); });
  // file di oggetti uguali (libri, lettere): diventano geometria normale, così prendono anche loro la luce vera
  for (const o of list) if (o.isInstancedMesh && o.userData.expand) {
    const m4 = new THREE.Matrix4(), c = new THREE.Color(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m4); if (o.instanceColor) o.getColorAt(i, c); const g = o.geometry.clone(), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let k = 0; k < n; k++) c.toArray(a, k * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const mm = new THREE.Mesh(g, o.material); mm.applyMatrix4(m4); o.parent.add(mm); mm.updateMatrixWorld(true); list.push(mm); }
    o.parent.remove(o); o.userData.gone = true;
  }
  // famiglie: metalli lucidi, smalti e zucchero diventano un materiale solo, con il colore nei vertici
  const FAM = m => [MAT.gold, MAT.brass, MAT.silver, MAT.copper].includes(m) ? 'metallo' : m === TOY_MAT || RIBBONS.includes(m) || [MAT.red, MAT.darkRed, MAT.green, MAT.lightGreen, MAT.blue, MAT.white, MAT.berry].includes(m) ? 'smalto' : m === MAT.candyM ? 'zucchero' : m === MAT.candy ? 'zucchero' : null;
  const FMAT = { metallo: () => new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 1, roughnessMap: MAT.gold.roughnessMap, vertexColors: true }), smalto: () => new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.75, clearcoatRoughness: 0.14, vertexColors: true }), zucchero: () => MAT.candy };
  const plain = m => m.type === 'MeshStandardMaterial' && !m.map && !m.normalMap && !m.roughnessMap && !m.userData.fx && !FUR_KIND(m) && m.side === THREE.FrontSide;
  for (const o of list) {
    const m = o.material; if (o.userData.gone || o.isInstancedMesh || o.children.length || dyn(o) || Array.isArray(m) || !m.isMeshStandardMaterial && m !== MAT.blob || m.emissiveIntensity > 0 && m.emissive && m.emissive.getHex() || (m.transparent && m !== MAT.blob) || o.geometry.morphAttributes.position) continue;
    if (o.userData.plane) { out.push(o); continue; }
    const g = o.geometry, fam = spicchio && FAM(m), pl = fam ? fam !== 'zucchero' : plain(m), hasC = !!g.attributes.color && m.vertexColors, key = fam ? fam : pl ? 'tinta' + Math.round(m.roughness * 5) + Math.round(m.metalness * 2) : m.uuid + hasC; if (!buckets.has(key)) { let mat = m; if (fam) mat = FMAT[fam](); else if (pl) mat = std(0xffffff, Math.round(m.roughness * 5) / 5 || 0.1, { metalness: Math.round(m.metalness * 2) / 2, vertexColors: true }); else if (hasC) { mat = m.clone(); mat.vertexColors = true; } buckets.set(key, { mat, geos: [], meshes: [] }); }
    let gg = g.clone(); for (const k of Object.keys(gg.attributes)) if (!['position', 'normal', 'uv'].includes(k) && !(k === 'color')) gg.deleteAttribute(k);
    if (pl) { const n = gg.attributes.position.count, a = new Float32Array(n * 3), old = gg.attributes.color; for (let i = 0; i < n; i++) { const k = old && m.vertexColors; a[i * 3] = m.color.r * (k ? old.getX(i) : 1); a[i * 3 + 1] = m.color.g * (k ? old.getY(i) : 1); a[i * 3 + 2] = m.color.b * (k ? old.getZ(i) : 1); } gg.setAttribute('color', new THREE.BufferAttribute(a, 3)); }
    if (fam === 'zucchero' && m === MAT.candyM && gg.attributes.uv) { const u = gg.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2.2, u.getY(i) * 2.2); }
    if (!gg.index) { const n = gg.attributes.position.count, ix = new Uint32Array(n); for (let i = 0; i < n; i++) ix[i] = i; gg.setIndex(new THREE.BufferAttribute(ix, 1)); }
    const mw = new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld); gg.applyMatrix4(mw); if (mw.determinant() < 0) { const ix = gg.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 2]; ix[i + 2] = t; } }
    if (m !== MAT.blob) { gg.computeBoundingBox(); const q = gg.boundingBox, d = [q.max.x - q.min.x, q.max.y - q.min.y, q.max.z - q.min.z].sort((x, y) => y - x); if (d[0] > L && d[1] > 0.045 && Math.hypot((q.max.x + q.min.x) / 2, (q.max.z + q.min.z) / 2) < R) gg = spezza(gg, L); }
    const b = buckets.get(key); b.geos.push(gg); b.meshes.push(o);
  }
  if (spicchio) for (const [key, b] of [...buckets]) { if (b.mat === MAT.blob || b.geos.reduce((a, g) => a + g.index.count / 3, 0) < 12000) continue; buckets.delete(key); b.geos.forEach((g, i) => { g.computeBoundingBox(); const c = g.boundingBox.getCenter(new V3()), k = key + '|' + spicchio(c.x, c.z, g.boundingBox); if (!buckets.has(k)) buckets.set(k, { mat: b.mat, geos: [], meshes: [], sp: true }); const q = buckets.get(k); q.zona = k.split('|')[1]; q.geos.push(g); q.meshes.push(b.meshes[i]); }); }
  for (const b of buckets.values()) {
    // chi non ha le coordinate della trama o il colore li riceve neutri, così si fonde con gli altri
    for (const [k, n, v] of [['uv', 2, 0], ['color', 3, 1]]) if (b.geos.some(g => g.attributes[k])) for (const g of b.geos) if (!g.attributes[k]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * n).fill(v), n));
    const merged = mergeGeometries(b.geos, false); if (!merged) { console.warn('fusione non riuscita'); continue; } b.meshes.forEach(m => m.parent.remove(m));
    const mm = new THREE.Mesh(spicchio ? weld(merged) : merged, b.mat); mm.userData.sp = !!b.sp; mm.userData.zona = b.zona; if (b.mat === MAT.blob) mm.renderOrder = 1; else out.push(mm); group.add(mm);
  }
  return out;
}
// fusione dei soli figli diretti di un nodo dello scheletro (personaggi), con la pelliccia dove serve
function bakeNode(node) {
  const buckets = new Map();
  for (const o of [...node.children]) {
    if (!o.isMesh || o.isInstancedMesh || o.children.length || o.userData.keep || Array.isArray(o.material)) continue;
    const g = o.geometry, key = o.material.uuid + '|' + (g.index ? 'i' : 'n') + '|' + Object.keys(g.attributes).sort().join(',');
    if (!buckets.has(key)) buckets.set(key, { mat: o.material, list: [] }); buckets.get(key).list.push(o);
  }
  for (const b of buckets.values()) {
    const fk = FUR_KIND(b.mat); if (b.list.length < 2 && !fk) continue;
    const geos = b.list.map(o => { o.updateMatrix(); return o.geometry.clone().applyMatrix4(o.matrix); }), merged = mergeGeometries(geos, false); if (!merged) continue;
    b.list.forEach(o => node.remove(o)); const m = new THREE.Mesh(merged, b.mat); node.add(m); if (fk) addFur(m, fk);
  }
}
function addMesh(parent, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scale.set(sx, sy, sz); parent.add(m); return m; }
function textSign(lines, w, h, opts) { return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTex(lines, opts), roughness: 0.6 })); }
