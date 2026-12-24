'use strict';
/* =========================================================
   AMBIENTI: cielo stellato, neve, paesaggio esterno, casa
   ========================================================= */
const AREAS = { house: null, factory: null, yard: null };
const houseGroup = new THREE.Group(), houseExt = new THREE.Group(), yardGroup = new THREE.Group(), factoryGroup = new THREE.Group(), outdoor = new THREE.Group();
scene.add(houseGroup, houseExt, yardGroup, factoryGroup, outdoor);
// Cielo della notte polare, tutto geometria: una cupola sfumata, stelle vere (punti) e l'aurora
// fatta di grandi tende di luce che ondeggiano. Resta nitido e stabile anche nel visore.
const SKY_OUT = `
      #include <tonemapping_fragment>
      #include <colorspace_fragment>`;
const skyGroup = new THREE.Group(); skyGroup.renderOrder = 4; scene.add(skyGroup);
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec3 vDir;
    void main(){ vec3 d = normalize(vDir); float h = max(d.y, 0.0); vec3 col = mix(vec3(0.034, 0.060, 0.115), vec3(0.0035, 0.0075, 0.026), pow(h, 0.45));
      col += vec3(0.010, 0.050, 0.034) * exp(-pow((h - 0.30) * 3.2, 2.0)); // chiarore verde dell'aurora sull'orizzonte
      col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.0016; // toglie le righe nelle sfumature
      gl_FragColor = vec4(max(col, 0.0), 1.0);${SKY_OUT} }` });
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 48, 32), skyMat); skyDome.frustumCulled = false; skyDome.renderOrder = 0; skyGroup.add(skyDome);
const skyU = { uPx: { value: 1 }, uTime: G.uTime }; quality.hooks.push(() => { skyU.uPx.value = Math.max(1, renderer.domElement.height / 1080); });
{ // stelle: grandezza fissa in pixel, bordo morbido, un leggero tremolio
  const N = 2400, p = [], c = [], q = []; srand(1904);
  for (let i = 0; i < N; i++) { const y = Math.pow(sr(), 0.8) * 0.97 + 0.03, a = sr() * TAU, r = Math.sqrt(1 - y * y), m = Math.pow(sr(), 7), w = sr(); p.push(Math.cos(a) * r * 380, y * 380, Math.sin(a) * r * 380); const b = 0.16 + 1.5 * m; c.push(b * lerp(0.72, 1, w), b * lerp(0.84, 0.9, w), b * lerp(1.1, 0.72, w)); q.push(1.7 + 2.6 * m, sr() * TAU); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('q', new THREE.Float32BufferAttribute(q, 2));
  const st = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: skyU, vertexShader: 'attribute vec3 color; attribute vec2 q; uniform float uPx, uTime; varying vec3 vC; void main(){ vC = color * (0.84 + 0.16 * sin(uTime * (0.7 + fract(q.y * 7.0)) + q.y)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = q.x * 1.5 * uPx; }',
    fragmentShader: `varying vec3 vC; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.0, r); gl_FragColor = vec4(vC * a * a * 2.2, 1.0);${SKY_OUT} }` })); st.frustumCulled = false; st.renderOrder = 1; skyGroup.add(st);
}
// aurora: ogni tenda segue una linea nel cielo (da A a B), ondeggia lentamente e ha raggi verticali
const AURORA = [ // xA, zA, xB, zB, quota, altezza, forza, seme
  [-330, 190, 330, 235, 104, 150, 1.0, 1.3], [-250, 300, 290, 170, 150, 170, 0.7, 4.1], [-320, -240, 330, -180, 108, 165, 1.0, 7.7], [-240, -90, 260, -210, 170, 150, 0.75, 2.6], [-215, -280, -235, 290, 112, 150, 0.85, 5.2], [225, -290, 215, 270, 118, 150, 0.8, 9.4], [-190, 40, 210, -30, 205, 120, 0.6, 6.5]];
const auroraMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uTime: G.uTime },
  vertexShader: `attribute vec4 path; attribute vec4 par; varying vec2 vU; varying vec2 vS; uniform float uTime;
    void main(){ float u = uv.x, s = par.w, t = uTime; vec2 a = path.xy, b = path.zw, d = normalize(b - a), n = vec2(-d.y, d.x);
      float w = sin(u * 6.0 + s + t * 0.045) * 42.0 + sin(u * 13.0 - s * 2.0 + t * 0.07) * 20.0 + sin(u * 31.0 + s * 3.0 - t * 0.11) * 6.0;
      vec2 p = mix(a, b, u) + n * w + d * sin(u * 17.0 + s + t * 0.06) * 14.0; float H = par.y * (0.62 + 0.38 * sin(u * 9.0 + s * 1.7 + t * 0.05));
      float y = par.x + sin(u * 5.0 + s * 2.3 + t * 0.03) * 15.0 + uv.y * H; p += n * uv.y * 16.0; vU = uv; vS = vec2(s, par.z);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, y, p.y, 1.0); }`,
  fragmentShader: `varying vec2 vU; varying vec2 vS; uniform float uTime;
    float h(float n){ return fract(sin(n * 127.1) * 43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h(i), h(i + 1.0), f); }
    void main(){ float u = vU.x, v = vU.y, s = vS.x * 17.0, t = uTime;
      float ray = 0.45 * n1(u * 46.0 + s + t * 0.22) + 0.35 * n1(u * 118.0 - s - t * 0.33) + 0.20 * n1(u * 260.0 + s * 3.0 + t * 0.5);
      float glow = 0.35 + 0.65 * n1(u * 7.0 + s + t * 0.06); float len = 0.35 + 0.65 * ray;
      float prof = smoothstep(0.0, 0.055, v) * exp(-v * 2.6 / len) * smoothstep(1.0, 0.7, v);
      float e = smoothstep(0.0, 0.16, u) * smoothstep(1.0, 0.84, u);
      vec3 c = mix(vec3(0.06, 0.95, 0.42), vec3(0.08, 0.62, 0.78), smoothstep(0.08, 0.36, v)); c = mix(c, vec3(0.52, 0.16, 0.86), smoothstep(0.26, 0.66, v)); c += vec3(0.75, 0.10, 0.35) * smoothstep(0.05, 0.0, v) * 0.35;
      gl_FragColor = vec4(c * prof * e * glow * (0.35 + ray * 1.1) * vS.y * 0.40, 1.0);${SKY_OUT} }` });
{ const L = AURORA.map(A => { const g = new THREE.PlaneGeometry(1, 1, IS_LITE ? 120 : 220, IS_LITE ? 9 : 14), n = g.attributes.position.count, pa = new Float32Array(n * 4), pr = new Float32Array(n * 4); for (let i = 0; i < n; i++) { pa.set(A.slice(0, 4), i * 4); pr.set(A.slice(4), i * 4); } g.setAttribute('path', new THREE.BufferAttribute(pa, 4)); g.setAttribute('par', new THREE.BufferAttribute(pr, 4)); return g; }); const m = new THREE.Mesh(mergeGeometries(L), auroraMat); m.frustumCulled = false; m.renderOrder = 2; m.raycast = () => {}; skyGroup.add(m); }
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ color: new THREE.Color(3, 2.9, 2.7), map: canvasTex(512, 512, g => { const gr = g.createRadialGradient(256, 256, 60, 256, 256, 256); gr.addColorStop(0, 'rgba(190,205,240,0.30)'); gr.addColorStop(0.35, 'rgba(150,175,230,0.10)'); gr.addColorStop(1, 'rgba(120,150,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.save(); g.beginPath(); g.arc(256, 256, 62, 0, TAU); g.clip(); g.fillStyle = '#e8e4d8'; g.fillRect(180, 180, 152, 152); srand(8); for (let k = 0; k < 60; k++) { const r = srr(3, 20); g.fillStyle = `rgba(${sr() < 0.6 ? '120,120,125' : '255,252,240'},${srr(0.05, 0.2)})`; g.beginPath(); g.arc(srr(195, 317), srr(195, 317), r, 0, TAU); g.fill(); } const sh = g.createRadialGradient(236, 240, 20, 256, 256, 64); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(30,36,60,0.35)'); g.fillStyle = sh; g.fillRect(180, 180, 152, 152); g.restore(); }), transparent: true, fog: false, depthWrite: false }));
moon.scale.set(56, 56, 1); moon.renderOrder = -9; moon.position.set(150, 175, 250); moon.renderOrder = 3; skyGroup.add(moon);
// neve: la muove la scheda grafica. I fiocchi nascono alti 26 metri e scendono fino a terra (o sul tetto)
const snowfall = {}; {
  const N = 11000, p = new Float32Array(N * 3), q = new Float32Array(N * 3); srand(77); for (let i = 0; i < N; i++) { p[i * 3] = sr(); p[i * 3 + 1] = sr(); p[i * 3 + 2] = sr(); q[i * 3] = srr(0.55, 1.25); q[i * 3 + 1] = Math.pow(sr(), 2.5); q[i * 3 + 2] = sr() * TAU; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: G.uTime, uH: haloMat.uniforms.uH, uC: { value: new V3() } },
    vertexShader: `attribute vec3 q; uniform float uTime, uH; uniform vec3 uC; varying float vA;
      void main(){ vec3 B = vec3(30.0, 26.0, 30.0); float t = uTime; vec3 p = position * B; p.y -= t * q.x * 0.95; p.x += t * 0.32 + sin(t * 0.7 + q.z) * 0.45; p.z += cos(t * 0.55 + q.z * 1.7) * 0.40;
        vec3 o = vec3(uC.x - 15.0, 0.0, uC.z - 15.0); p = o + mod(p - o, B); vec3 e = abs(p - uC) / 15.0; float far = max(e.x, e.z);
        bool dentro = (abs(p.x) < 4.75 && abs(p.z) < 4.8 && p.y < 5.8) || (abs(p.x) < 12.3 && abs(p.z + 40.0) < 10.3 && p.y < 8.35) || (abs(p.x) < 2.8 && abs(p.z + 53.0) < 3.4);
        vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(0.05, -mv.z); vA = dentro ? 0.0 : smoothstep(1.0, 0.8, far) * smoothstep(26.0, 22.0, p.y) * smoothstep(0.25, 0.8, d);
        float s = (0.020 + 0.028 * q.y) * uH * 2.0 / d; vA *= min(1.0, s / 1.6); gl_PointSize = clamp(s, 1.6, uH * 0.05); gl_Position = vA <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv; }`,
    fragmentShader: `varying float vA; void main(){ float r = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.25, r); gl_FragColor = vec4(vec3(0.62, 0.70, 0.86), a * vA * 0.9);${SKY_OUT} }` });
  snowfall.points = new THREE.Points(g, m); snowfall.points.frustumCulled = false; snowfall.points.renderOrder = 5; scene.add(snowfall.points);
  snowfall.update = (dt, t, c) => { m.uniforms.uC.value.copy(c); }; snowfall.area = () => {};
  quality.hooks.push(() => { g.setDrawRange(0, quality.name === 'visore' ? 5500 : N); });
}
// paesaggio: neve, abeti, montagne, villaggio
const flag = (m, dens) => { m.userData.plane = true; m.userData.dens = dens; return m; };
const pathX = z => 1.8 + Math.sin(z * 0.22) * 0.25;
function groundH(x, z) { // dune basse e sentiero calpestato: solo per gli occhi, i piedi restano a quota zero
  const out = Math.max(Math.abs(x) - 4.6, 4.6 - z, 0), d = Math.abs(x - pathX(z)), path = smooth(1 - d / 1.0) * (z > 4 ? 1 : 0), far = smooth((Math.hypot(x, z - 12) - 10) / 16);
  const near = Math.hypot(Math.max(0, Math.abs(x + 0.5) - 6.5), Math.max(0, 5 - z, z - 30)); let h = (fbm(x * 0.35, z * 0.35, 3, 4) - 0.5) * 0.10 + (fbm(x * 1.7, z * 1.7, 9, 3) - 0.5) * 0.035; h += far * near * 0.02 + smooth(near / 6) * fbm(x * 0.12, z * 0.12, 5, 3) * 0.9;
  if (path > 0) { h -= path * 0.045; h += path * (vnoise(x * 5.5, 0, z * 4.2) - 0.5) * 0.06; } if (Math.abs(x) < 4.6 && z < 4.5) h = Math.min(h, -0.03); return h - 0.012; }
function buildOutdoor() {
  const NX = 60, NZ = 46, near = flag(new THREE.Mesh(planeM(NX, NZ, 200, 154), MAT.snow), 15); near.rotation.x = -Math.PI / 2; near.position.set(0, 0, 18); near.userData.hf = (x, y) => groundH(x, 18 - y);
  { const p = near.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = 18 - p.getY(i); p.setZ(i, groundH(x, z)); } near.geometry.computeVertexNormals(); } yardGroup.add(near);
  const S = 520, N = 130, far = new THREE.Mesh(planeM(S, S, N, N), MAT.snow); far.rotation.x = -Math.PI / 2;
  { const p = far.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = -p.getY(i), inN = Math.abs(x) < NX / 2 - 2.5 && z > 18 - NZ / 2 + 2.5 && z < 18 + NZ / 2 - 2.5, r = Math.hypot(x, z - 12), fd = Math.hypot(Math.max(0, Math.abs(x) - 15), Math.max(0, -54 - z, z + 26)); let h = groundH(x, z) * 0.9 - 0.06; if (r > 26) h += (fbm(x * 0.02, z * 0.02, 1, 4) - 0.36) * smooth((r - 26) / 70) * Math.min(1, fd / 25) * 20; if (inN || fd < 3) h = -0.9; p.setZ(i, h); } far.geometry.computeVertexNormals(); }
  outdoor.add(far); outdoor.userData.far = far;
  // bosco: abeti con rami veri, versione leggera
  const parts = [], card = new THREE.PlaneGeometry(0.85, 1, 1, 2); card.translate(0, 0.5, 0); { const p = card.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x, -0.2 * y * y - Math.abs(x) * 0.25, y); } }
  const col = (g, a, b, c) => { const n = g.attributes.position.count, arr = new Float32Array(n * 3); for (let i = 0; i < n; i++) { arr[i * 3] = a; arr[i * 3 + 1] = b; arr[i * 3 + 2] = c; } g.setAttribute('color', new THREE.BufferAttribute(arr, 3)); return g; };
  srand(71); const e = new THREE.Euler(), q0 = new Q(), M = new THREE.Matrix4(), NB = IS_LITE ? 86 : 130;
  for (let i = 0; i < NB; i++) { const t = 1 - Math.sqrt(1 - (i + 0.5) / NB * 0.98), R = treeR(t, 1.75), a = i * 2.39996, len = (R * 0.72 + 0.34) * (IS_LITE ? 1.14 : 1); e.set(-lerp(-0.25, 0.7, t), a, srr(-0.3, 0.3), 'YXZ'); q0.setFromEuler(e); const st = Math.max(0, R - len * 0.95); M.compose(new V3(Math.sin(a) * st, 0.45 + t * 5.35, Math.cos(a) * st), q0, new V3(len * 1.15, len, len)); const g = card.clone().applyMatrix4(M), n = g.attributes.normal, p = g.attributes.position; for (let k = 0; k < n.count; k++) { const v = new V3(p.getX(k), 0.9, p.getZ(k)).normalize(); n.setXYZ(k, v.x, v.y, v.z); } const s = srr(0.75, 1.1); parts.push(col(g, s, s, s)); }
  const forest = new THREE.InstancedMesh(mergeGeometries(parts), (() => { const m = needleMat(true, 0xdfe8ea); m.vertexColors = true; return m; })(), 190), trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.15, 5.5, 7).translate(0, 2.75, 0), MAT.darkWood, 190), m4 = new THREE.Matrix4(), qq = new Q(), sc = new V3(), P = new V3(); let n = 0; srand(7);
  while (n < 190) {
    const x = srr(-95, 95), z = srr(-75, 95);
    if (Math.abs(x) < 8.5 && z > -7 && z < 34) continue; if (Math.abs(x) < 15 && z < -27 && z > -66) continue; if (Math.hypot(x + 3, z - 10) < 9.5) continue; if (x > -16 && x < 6 && z > 26 && z < 62) continue;
    const s = srr(0.75, 1.9), r = Math.hypot(x, z - 12); qq.setFromEuler(new THREE.Euler(0, sr() * TAU, 0)); sc.set(s, s * srr(0.95, 1.3), s); m4.compose(P.set(x, r > 26 ? groundH(x, z) * 0.9 - 0.2 + (fbm(x * 0.02, z * 0.02, 1, 4) - 0.36) * smooth((r - 26) / 70) * 20 : groundH(x, z) - 0.1, z), qq, sc); forest.setMatrixAt(n, m4); trunks.setMatrixAt(n++, m4);
  }
  { const L = Array.from({ length: n }, (_, i) => { const a = new THREE.Matrix4(); forest.getMatrixAt(i, a); return a; }).sort((a, b) => Math.hypot(a.elements[12], a.elements[14] + 40) - Math.hypot(b.elements[12], b.elements[14] + 40)); L.forEach((a, i) => { forest.setMatrixAt(i, a); trunks.setMatrixAt(i, a); }); const vicini = L.filter(a => Math.hypot(a.elements[12], a.elements[14] + 40) < 46).length; outdoor.userData.dentro = f => { forest.count = trunks.count = f && IS_LITE ? vicini : n; far.visible = !(f && IS_LITE); }; } // dalla fabbrica si vedono solo le cime dalle finestre alte
  outdoor.add(forest, trunks);
  // montagne: rilievo a creste, roccia dove è ripido e neve dove si appoggia
  { const A = 260, Rn = 26, g = new THREE.BufferGeometry(), pos = [], uv = [], idx = []; for (let j = 0; j <= Rn; j++) for (let i = 0; i <= A; i++) { const a = i / A * TAU, r = 135 + j * 7.5, x = Math.cos(a) * r, z = Math.sin(a) * r, u = j / Rn, env = Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.62), pk = ridged(Math.cos(a) * 3.1 + 7, Math.sin(a) * 3.1, u * 1.6, 5); pos.push(x, -6 + env * (18 + 78 * Math.pow(pk, 1.7)) + (ridged(x * 0.05, z * 0.05, 2, 4) - 0.5) * 16 * u, z); uv.push(x * 0.02, z * 0.02); }
    for (let j = 0; j < Rn; j++) for (let i = 0; i < A; i++) { const p = j * (A + 1) + i; idx.push(p, p + 1, p + A + 1, p + 1, p + A + 2, p + A + 1); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const N2 = g.attributes.normal, c = new Float32Array(N2.count * 3); for (let i = 0; i < N2.count; i++) { const s = smooth((Math.abs(N2.getY(i)) - 0.34 + (vnoise(pos[i * 3] * 0.2, pos[i * 3 + 1] * 0.2, pos[i * 3 + 2] * 0.2) - 0.5) * 0.3) / 0.22); c[i * 3] = lerp(0.075, 0.72, s); c[i * 3 + 1] = lerp(0.085, 0.79, s); c[i * 3 + 2] = lerp(0.11, 0.92, s); } g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    const m = new THREE.Mesh(g, patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }), { detail: TEX.d_stone, ds: 6, dc: 0.5, dn: 1.2 })); m.userData.noBake = true; outdoor.add(m); }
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
const MAT_EXTWALL = MAT.siding, MAT_INTWALL = MAT.wallpaper;
function buildHouseExterior() {
  const G = houseExt, W = 4.15, H = HOUSE.h;
  const back = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.back.map(([cx, w, a, b]) => [cx, w, a, b])), MAT_EXTWALL); back.position.z = W; G.add(flag(back, 26));
  const front = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.front.map(([cx, w, a, b]) => [-cx, w, a, b])), MAT_EXTWALL); front.position.z = -W; front.rotation.y = Math.PI; G.add(flag(front, 26));
  const left = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.left.map(([cz, w, a, b]) => [cz, w, a, b])), MAT_EXTWALL); left.position.x = -W; left.rotation.y = -Math.PI / 2; G.add(flag(left, 26));
  const right = new THREE.Mesh(wallShape(-W, W, H, []), MAT_EXTWALL); right.position.x = W; right.rotation.y = Math.PI / 2; G.add(flag(right, 26));
  for (const [x, z] of [[-W, -W], [W, -W], [-W, W], [W, W]]) addMesh(G, rbox(0.3, H + 0.1, 0.3, 0.06), MAT.white, x, H / 2, z);
  // zoccolo di pietra: solo una cornice esterna, così non copre il pavimento interno
  for (const [x, z, sx, sz] of [[0, -W - 0.08, 2 * W + 0.4, 0.24], [0, W + 0.08, 2 * W + 0.4, 0.24], [-W - 0.08, 0, 0.24, 2 * W + 0.4], [W + 0.08, 0, 0.24, 2 * W + 0.4]]) addMesh(G, rbox(sx, 0.3, sz, 0.06), MAT.stone, x, 0.08, z);
  // tetto a capanna con neve spessa e ghiaccioli
  const ridge = 5.5, eave = H + 0.05, span = W + 0.55, slope = Math.atan2(ridge - eave, span), len = Math.hypot(ridge - eave, span) + 0.2;
  for (const s of [-1, 1]) {
    const roof = addMesh(G, rbox(2 * W + 1.0, 0.18, len, 0.06), MAT.beam, 0, (ridge + eave) / 2, s * span / 2, s * slope, 0, 0);
    const snowL = addMesh(G, rbox(2 * W + 1.1, 0.26, len + 0.05, 0.13), MAT.snow, 0, (ridge + eave) / 2 + 0.17, s * span / 2, s * slope);
  }
  for (const sx of [-1, 1]) { const tri = new THREE.Shape(); tri.moveTo(-W, 0); tri.lineTo(W, 0); tri.lineTo(0, ridge - eave + 0.05); tri.lineTo(-W, 0); const m = new THREE.Mesh(new THREE.ShapeGeometry(tri), MAT_EXTWALL); m.position.set(sx * W, eave, 0); m.rotation.y = sx * Math.PI / 2; G.add(flag(m, 20)); }
  const ice = new THREE.InstancedMesh(new THREE.ConeGeometry(0.035, 1, 6), MAT.ice, 80), m4 = new THREE.Matrix4(); let n = 0; srand(5);
  for (const s of [-1, 1]) for (let x = -W - 0.4; x < W + 0.4 && n < 80; x += 0.21) { const l = srr(0.12, 0.45); m4.compose(new V3(x, eave - 0.05 - l / 2, s * (span + 0.05)), new Q().setFromEuler(new THREE.Euler(Math.PI, 0, 0)), new V3(1, l, 1)); ice.setMatrixAt(n++, m4); }
  ice.count = n; G.add(ice);
  for (const s of [-1, 1]) G.add(stringLights([new V3(-W - 0.4, eave - 0.05, s * (span + 0.08)), new V3(0, eave - 0.2, s * (span + 0.1)), new V3(W + 0.4, eave - 0.05, s * (span + 0.08))], 40));
  // comignolo con fumo
  addMesh(G, rbox(0.7, 2.0, 0.7, 0.05), MAT.stone, 3.0, ridge - 0.3, 1.2); addMesh(G, rbox(0.8, 0.15, 0.8, 0.05), MAT.snow, 3.0, ridge + 0.75, 1.2);
  const smat = new THREE.SpriteMaterial({ map: TEX.soft, color: 0xcfd6e6, transparent: true, opacity: 0.35, depthWrite: false });
  for (let k = 0; k < 12; k++) { const sp = new THREE.Sprite(smat); sp.userData.ph = k / 12; G.add(sp); chimneySmoke.parts.push(sp); }
  // cornici delle finestre, porta con ghirlanda, lanterne
  const frameAt = (x, z, ry, w, y0, y1) => { const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = ry; G.add(f); addMesh(f, rbox(w + 0.2, 0.1, 0.12, 0.03), MAT.white, 0, y0 - 0.05, 0.03); addMesh(f, rbox(w + 0.2, 0.1, 0.1, 0.03), MAT.white, 0, y1 + 0.05, 0.03); for (const sx of [-1, 1]) addMesh(f, rbox(0.1, y1 - y0 + 0.2, 0.1, 0.03), MAT.white, sx * (w / 2 + 0.05), (y0 + y1) / 2, 0.03); if (y0 > 0.1) { addMesh(f, rbox(w + 0.3, 0.12, 0.3, 0.06), MAT.snow, 0, y0 - 0.02, 0.15); addMesh(f, new THREE.PlaneGeometry(w, y1 - y0), MAT.glass, 0, (y0 + y1) / 2, -0.06); for (const t of [-0.17, 0.17]) addMesh(f, rbox(0.03, y1 - y0, 0.04, 0.008), MAT.white, w * t, (y0 + y1) / 2, -0.06); addMesh(f, rbox(w, 0.03, 0.04, 0.008), MAT.white, 0, y0 + (y1 - y0) * 0.62, -0.06); const sl = addMesh(f, rbox(0.3, 1, 0.04, 0.015), MAT.green, w / 2 + 0.27, (y0 + y1) / 2, 0.06); sl.scale.y = y1 - y0 + 0.15; const s2 = addMesh(f, rbox(0.3, 1, 0.04, 0.015), MAT.green, -w / 2 - 0.27, (y0 + y1) / 2, 0.06); s2.scale.y = y1 - y0 + 0.15; } return f; };
  frameAt(-1.2, W, 0, 1.0, 0.95, 2.05); frameAt(1.8, W, 0, 1.0, 0.0, 2.2); frameAt(-W, 1.6, -Math.PI / 2, 1.0, 0.95, 2.05); frameAt(0, -W, Math.PI, 1.2, 1.4, 2.4);
  wreath(G, 1.8, 1.55, W + 0.1, 0.24);
  addMesh(G, rbox(1.4, 0.18, 0.8, 0.05), MAT.stone, 1.8, 0.09, W + 0.45);
  for (const dx of [-0.8, 0.8]) { lantern(G, 1.8 + dx, 1.86, W + 0.2, 0.9); addMesh(G, rbox(0.03, 0.03, 0.2, 0.008), MAT.iron, 1.8 + dx, 2.22, W + 0.1); }
}
// lanterna in ferro e vetro con la fiamma accesa
function lantern(p, x, y, z, s = 1) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g); addMesh(g, rbox(0.17, 0.02, 0.17, 0.006), MAT.iron, 0, 0, 0); addMesh(g, rbox(0.18, 0.02, 0.18, 0.006), MAT.iron, 0, 0.27, 0); addMesh(g, new THREE.ConeGeometry(0.12, 0.09, 4).rotateY(Math.PI / 4), MAT.iron, 0, 0.32, 0); addMesh(g, new THREE.TorusGeometry(0.03, 0.006, 8, 20), MAT.iron, 0, 0.39, 0);
  for (const a of [-1, 1]) for (const b of [-1, 1]) addMesh(g, new THREE.CylinderGeometry(0.006, 0.006, 0.27, 8), MAT.iron, a * 0.075, 0.135, b * 0.075); for (let k = 0; k < 4; k++) { const q = new THREE.Mesh(new THREE.PlaneGeometry(0.145, 0.24), MAT.glass); q.position.set(Math.sin(k * Math.PI / 2) * 0.075, 0.135, Math.cos(k * Math.PI / 2) * 0.075); q.rotation.y = k * Math.PI / 2; g.add(q); }
  addMesh(g, new THREE.CylinderGeometry(0.025, 0.027, 0.08, 16), MAT.cream, 0, 0.05, 0); addMesh(g, new THREE.SphereGeometry(0.02, 12, 10), glowMat(0xffa040, 9), 0, 0.125, 0, 0, 0, 0, 0.8, 1.7, 0.8); g.add(bulbs([[0, 0.13, 0]], 0.017, [0xffa850])); return g;
}
// --- cortile: sentiero, bastoni di zucchero, pupazzi di neve, lampioni
function snowman(x, z, s = 1, ry = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); yardGroup.add(g);
  addMesh(g, fluffy(0.42, 0.05, 5, 64, 48, 1), MAT.snow, 0, 0.36, 0); addMesh(g, fluffy(0.31, 0.05, 5, 56, 40, 2), MAT.snow, 0, 0.92, 0); addMesh(g, fluffy(0.22, 0.05, 5, 48, 36, 3), MAT.snow, 0, 1.34, 0);
  for (const sx of [-1, 1]) addMesh(g, new THREE.SphereGeometry(0.025, 8, 6), MAT.black, sx * 0.07, 1.4, 0.19);
  addMesh(g, new THREE.ConeGeometry(0.035, 0.22, 10), std(0xf07a1a, 0.5), 0, 1.33, 0.29, Math.PI / 2);
  for (let k = 0; k < 5; k++) { const a = -0.6 + k * 0.3; addMesh(g, new THREE.SphereGeometry(0.018, 6, 4), MAT.black, Math.sin(a) * 0.12, 1.26 - Math.cos(a) * 0.05 + 0.03, 0.19); }
  addMesh(g, fluffyTorus(0.2, 0.045, 0.3, 6), MAT.knit, 0, 1.16, 0, Math.PI / 2); addMesh(g, rbox(0.09, 0.32, 0.03, 0.01), MAT.knit, 0.12, 1.0, 0.18, 0, 0, 0.2);
  addMesh(g, new THREE.CylinderGeometry(0.14, 0.14, 0.2, 18), MAT.black, 0, 1.6, 0); addMesh(g, new THREE.CylinderGeometry(0.22, 0.22, 0.02, 20), MAT.black, 0, 1.5, 0);
  for (const sx of [-1, 1]) addMesh(g, taperTube([new V3(sx * 0.28, 0.95, 0), new V3(sx * 0.5, 1.15, 0.05), new V3(sx * 0.62, 1.3, 0)], 0.018, 0.008, 10, 6), MAT.darkWood);
}
function buildYard() {
  for (let z = 5.5; z < 30; z += 2.2) for (const sx of [-1, 1]) { const c = addMesh(yardGroup, candyCaneGeo(1.0, 0.04), MAT.candy, 1.8 + sx * 1.35, 0, z, 0, sx > 0 ? Math.PI : 0); }
  snowman(-6.2, 14.4, 1.1, 0.9); snowman(6.5, 12, 0.9, -0.8);
  for (const [x, z] of [[-1.5, 6.5], [5.2, 6.5], [-1.5, 14], [5.2, 14]]) { addMesh(yardGroup, new THREE.CylinderGeometry(0.04, 0.06, 2.6, 10), MAT.iron, x, 1.3, z); lantern(yardGroup, x, 2.6, z, 1.6); addMesh(yardGroup, rbox(0.34, 0.07, 0.34, 0.035), MAT.snow, x, 3.13, z); const w = []; for (let k = 0; k <= 10; k++) w.push(new V3(x + Math.cos(k * 1.3) * 0.06, 0.4 + k * 0.2, z + Math.sin(k * 1.3) * 0.06)); yardGroup.add(garland(w, 0.045)); addLight(yardLights, 0xffc58c, 9, 14, x, 2.8, z); }
  srand(42);
  for (let k = 0; k < 7; k++) { const t = christmasTree(srr(3.5, 5.5), srr(1.3, 1.8), { lights: 130, snow: true, ornaments: 0, star: k % 2 === 0 }); t.position.set(k % 2 ? srr(9, 14) : srr(-15, -10.5), -0.05, 6 + k * 3.4); yardGroup.add(t); }
  // pacchi pronti da caricare, su due slittini di legno
  for (const [x, z, ry, sd] of [[-1.8, 8.5, 0.5, 5], [-6.75, 11.3, -0.25, 12]]) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; yardGroup.add(g); srand(sd * 31); for (const q of [-1, 1]) addMesh(g, taperTube([new V3(q * 0.42, 0.05, -0.62), new V3(q * 0.42, 0.04, 0.4), new V3(q * 0.42, 0.1, 0.66), new V3(q * 0.42, 0.26, 0.74)], 0.024, 0.02, 22, 7), MAT.gold); for (let k = 0; k < 6; k++) addMesh(g, rbox(1.02, 0.035, 0.16, 0.01), MAT.wood, 0, 0.17, -0.5 + k * 0.19); for (const q of [-1, 1]) for (const zz of [-0.4, 0.3]) addMesh(g, rbox(0.05, 0.11, 0.05, 0.008), MAT.wood, q * 0.42, 0.1, zz);
    let k = sd; const S = (px, y, pz, w, h, d, snow) => { pacco(g, px, y, pz, w, h, d, srr(-0.12, 0.12), k++); if (snow) addMesh(g, fluffy(1, 0.12, 3, 18, 9, k).scale(w * 0.42, 0.035, d * 0.42), MAT.snow, px, y + h + 0.004, pz); };
    S(-0.27, 0.188, -0.3, 0.46, 0.36, 0.42); S(0.25, 0.188, -0.3, 0.42, 0.42, 0.44); S(-0.25, 0.188, 0.2, 0.44, 0.32, 0.4); S(0.26, 0.188, 0.2, 0.4, 0.3, 0.42); S(-0.24, 0.55, -0.28, 0.38, 0.3, 0.36, 1); S(0.24, 0.61, -0.28, 0.34, 0.28, 0.36, 1); S(-0.02, 0.51, 0.18, 0.44, 0.26, 0.34, 1); S(0.0, 0.86, -0.27, 0.3, 0.24, 0.28, 1); NAV.yard.push({ obb: true, cx: x, cz: z, hx: 0.65, hz: 0.75, yaw: ry }); }
  // cumulo di neve per fare palle di neve
  addMesh(yardGroup, fluffy(0.9, 0.08, 2, 28, 18, 4), MAT.snow, -5.6, -0.45, 16.0, 0, 0, 0, 1, 0.75, 1);
  for (let k = 0; k < 18; k++) { addMesh(yardGroup, rbox(0.1, 1.0, 0.1, 0.02), MAT.beam, -7.6, 0.45, 4.6 + k * 1.4, 0, srr(-0.1, 0.1), srr(-0.04, 0.04)); addMesh(yardGroup, rbox(0.15, 0.08, 0.15, 0.04), MAT.snow, -7.6, 0.98, 4.6 + k * 1.4); if (k) for (const y of [0.4, 0.75]) { addMesh(yardGroup, rbox(0.04, 0.09, 1.5, 0.015), MAT.beam, -7.56, y, 3.9 + k * 1.4); addMesh(yardGroup, rbox(0.07, 0.04, 1.42, 0.02), MAT.snow, -7.56, y + 0.06, 3.9 + k * 1.4); } }
}
