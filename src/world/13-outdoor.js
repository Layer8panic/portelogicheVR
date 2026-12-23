'use strict';
/* =========================================================
   AMBIENTI: cielo stellato, neve, paesaggio esterno, casa
   ========================================================= */
const AREAS = { house: null, factory: null, yard: null };
const houseGroup = new THREE.Group(), houseExt = new THREE.Group(), yardGroup = new THREE.Group(), factoryGroup = new THREE.Group(), outdoor = new THREE.Group();
scene.add(houseGroup, houseExt, yardGroup, factoryGroup, outdoor);
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: G.uTime },
  vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `
    uniform float uTime; varying vec3 vDir;
    float h1(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
    float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
    float fb(vec3 p){ return n3(p)*.5 + n3(p*2.1)*.27 + n3(p*4.3)*.14; }
    vec3 stars(vec3 d, float k, float dens){ vec3 p = d * k, i = floor(p), f = fract(p) - .5; float h = h1(i); if (h > dens) return vec3(0.); vec3 o = (vec3(h1(i+3.1),h1(i+7.7),h1(i+1.9)) - .5) * .6; float r = length(f - o), w = fwidth(r) * .7 + .05; float tw = .75 + .25*sin(uTime*(1.5+h*900.) + h*6e3); vec3 c = mix(vec3(.65,.78,1.), vec3(1.,.82,.6), h1(i+11.)); return c * smoothstep(w, 0., r) * pow(h1(i+5.), 4.) * tw; }
    void main(){
      vec3 d = normalize(vDir); float h = max(d.y, 0.0), up = smoothstep(0.02, 0.3, d.y);
      vec3 col = mix(vec3(0.030,0.046,0.095), vec3(0.0022,0.0042,0.016), pow(h, 0.42));
      float mw = exp(-pow(dot(d, normalize(vec3(.75,.35,-.55)))*3.2, 2.)); float mn = fb(d*5.);
      col += vec3(.020,.022,.034) * mw * mn * mn * 3.4 * up;
      col += (stars(d, 150., .10) * 3.2 + stars(d, 70., .035) * 6. + stars(d, 260., .10 + .25*mw) * 1.2) * up;
      if (d.y > 0.02) { vec3 au = vec3(0.); vec2 q = d.xz / (d.y + 0.16);
        for (int k = 0; k < 5; k++) { float fk = float(k), s = 1. + fk * .11; vec2 p = q * s; float warp = fb(vec3(p*.5, uTime*.02)) * 2.6; float line = p.y*.75 + p.x*.32 + warp; float cur = exp(-pow(abs(fract(line*.42 + .3) - .5) * (7.5 - fk*.5), 2.)); float ray = .35 + .65*n3(vec3(p.x*9. + warp*3., p.y*2.2, uTime*.16));
          au += mix(vec3(.05,.95,.42), vec3(.46,.14,.80), fk/4.5) * cur * ray * (1. - fk*.15); }
        col += au * .060 * smoothstep(.04,.26,d.y) * smoothstep(1.,.45,d.y); }
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
});
const skyDome = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 20), skyMat); skyDome.frustumCulled = false; { const g = new THREE.Group(); g.renderOrder = 4; scene.add(g); g.add(skyDome); } // il cielo per ultimo: si disegna solo dove non c'è altro davanti
const moon = new THREE.Sprite(new THREE.SpriteMaterial({ color: new THREE.Color(3, 2.9, 2.7), map: canvasTex(512, 512, g => { const gr = g.createRadialGradient(256, 256, 60, 256, 256, 256); gr.addColorStop(0, 'rgba(190,205,240,0.30)'); gr.addColorStop(0.35, 'rgba(150,175,230,0.10)'); gr.addColorStop(1, 'rgba(120,150,220,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 512); g.save(); g.beginPath(); g.arc(256, 256, 62, 0, TAU); g.clip(); g.fillStyle = '#e8e4d8'; g.fillRect(180, 180, 152, 152); srand(8); for (let k = 0; k < 60; k++) { const r = srr(3, 20); g.fillStyle = `rgba(${sr() < 0.6 ? '120,120,125' : '255,252,240'},${srr(0.05, 0.2)})`; g.beginPath(); g.arc(srr(195, 317), srr(195, 317), r, 0, TAU); g.fill(); } const sh = g.createRadialGradient(236, 240, 20, 256, 256, 64); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(30,36,60,0.35)'); g.fillStyle = sh; g.fillRect(180, 180, 152, 152); g.restore(); }), transparent: true, fog: false, depthWrite: false }));
moon.scale.set(56, 56, 1); moon.renderOrder = -9; moon.position.set(-90, 120, 160); scene.add(moon);
// neve che cade intorno al giocatore, esclusa dentro gli edifici
const BUILDINGS = [{ x0: -4.4, x1: 4.4, z0: -4.4, z1: 4.4, y: 6 }, { x0: -12.4, x1: 12.4, z0: -50.4, z1: -29.6, y: 9 }];
const snowfall = { n: 1800 };
{
  const p = new Float32Array(snowfall.n * 3); snowfall.sp = new Float32Array(snowfall.n);
  for (let i = 0; i < snowfall.n; i++) { snowfall.sp[i] = rnd(0.5, 1.2); p[i * 3] = rnd(-16, 16); p[i * 3 + 1] = rnd(0, 12); p[i * 3 + 2] = rnd(-16, 16); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  snowfall.points = new THREE.Points(g, new THREE.PointsMaterial({ map: TEX.soft, size: 0.036, transparent: true, depthWrite: false, opacity: 0.85, color: 0xdfe8ff }));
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
  srand(71); const e = new THREE.Euler(), q0 = new Q(), M = new THREE.Matrix4(), NB = 130;
  for (let i = 0; i < NB; i++) { const t = 1 - Math.sqrt(1 - (i + 0.5) / NB * 0.98), R = treeR(t, 1.75), a = i * 2.39996, len = R * 0.72 + 0.34; e.set(-lerp(-0.25, 0.7, t), a, srr(-0.3, 0.3), 'YXZ'); q0.setFromEuler(e); const st = Math.max(0, R - len * 0.95); M.compose(new V3(Math.sin(a) * st, 0.45 + t * 5.35, Math.cos(a) * st), q0, new V3(len * 1.15, len, len)); const g = card.clone().applyMatrix4(M), n = g.attributes.normal, p = g.attributes.position; for (let k = 0; k < n.count; k++) { const v = new V3(p.getX(k), 0.9, p.getZ(k)).normalize(); n.setXYZ(k, v.x, v.y, v.z); } const s = srr(0.75, 1.1); parts.push(col(g, s, s, s)); }
  const forest = new THREE.InstancedMesh(mergeGeometries(parts), (() => { const m = needleMat(true, 0xdfe8ea); m.vertexColors = true; return m; })(), 190), trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.15, 5.5, 7).translate(0, 2.75, 0), MAT.darkWood, 190), m4 = new THREE.Matrix4(), qq = new Q(), sc = new V3(), P = new V3(); let n = 0; srand(7);
  while (n < 190) {
    const x = srr(-95, 95), z = srr(-75, 95);
    if (Math.abs(x) < 8.5 && z > -7 && z < 34) continue; if (Math.abs(x) < 15 && z < -27 && z > -66) continue; if (Math.hypot(x + 3, z - 10) < 9.5) continue; if (x > -16 && x < 6 && z > 26 && z < 62) continue;
    const s = srr(0.75, 1.9), r = Math.hypot(x, z - 12); qq.setFromEuler(new THREE.Euler(0, sr() * TAU, 0)); sc.set(s, s * srr(0.95, 1.3), s); m4.compose(P.set(x, r > 26 ? groundH(x, z) * 0.9 - 0.2 + (fbm(x * 0.02, z * 0.02, 1, 4) - 0.36) * smooth((r - 26) / 70) * 20 : groundH(x, z) - 0.1, z), qq, sc); forest.setMatrixAt(n, m4); trunks.setMatrixAt(n++, m4);
  }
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
  // cumulo di neve per fare palle di neve
  addMesh(yardGroup, fluffy(0.9, 0.08, 2, 28, 18, 4), MAT.snow, -5.6, -0.45, 16.0, 0, 0, 0, 1, 0.75, 1);
  for (let k = 0; k < 18; k++) { addMesh(yardGroup, rbox(0.1, 1.0, 0.1, 0.02), MAT.beam, -7.6, 0.45, 4.6 + k * 1.4, 0, srr(-0.1, 0.1), srr(-0.04, 0.04)); addMesh(yardGroup, rbox(0.15, 0.08, 0.15, 0.04), MAT.snow, -7.6, 0.98, 4.6 + k * 1.4); if (k) for (const y of [0.4, 0.75]) { addMesh(yardGroup, rbox(0.04, 0.09, 1.5, 0.015), MAT.beam, -7.56, y, 3.9 + k * 1.4); addMesh(yardGroup, rbox(0.07, 0.04, 1.42, 0.02), MAT.snow, -7.56, y + 0.06, 3.9 + k * 1.4); } }
}
