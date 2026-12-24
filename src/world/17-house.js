'use strict';
/* =========================================================
   CASA DI BABBO NATALE: ufficio + salotto
   ========================================================= */
const NAV = { house: [], factory: [], yard: [] };
const WALK = { house: { x0: -3.7, x1: 3.7, z0: -3.7, z1: 3.7 }, factory: { x0: -11.5, x1: 11.5, z0: -49.5, z1: -30.5 }, yard: { x0: -12, x1: 12, z0: 4.7, z1: 30 } };
const nav = (area, x0, x1, z0, z1) => NAV[area].push({ x0, x1, z0, z1 });
const houseLights = [], factoryLights = [], yardLights = [];
// ogni luce serve due volte: in tempo reale per personaggi e oggetti, e nel calcolo della luce fissa (raggio = quanto è grande, quindi quanto sono morbide le ombre)
const BAKE_LIGHTS = [];
function bakeLight(area, color, I, r, x, y, z) { BAKE_LIGHTS.push({ area, c: new THREE.Color(color).multiplyScalar(I).toArray(), r, p: [x, y, z] }); }
function addLight(list, color, intensity, dist, x, y, z, r = 0.07) { const l = new THREE.PointLight(color, intensity, dist, 2); l.userData.r = r; l.position.set(x, y, z); l.userData.base = intensity; list.push(l); return l; }
const LIGHT_POOL = []; for (let k = 0; k < quality.q.lights; k++) { const l = new THREE.PointLight(0xffffff, 0, 1, 1.5); scene.add(l); LIGHT_POOL.push(l); }
let activeLights = []; const RT_GAIN = 0.5; // gli oggetti mobili non hanno le ombre di tutte le luci: si compensa
function assignLights(list, near) { activeLights = (near ? list.slice().sort((a, b) => a.position.distanceToSquared(near) / a.userData.base - b.position.distanceToSquared(near) / b.userData.base) : list).slice(0, LIGHT_POOL.length); LIGHT_POOL.forEach((p, k) => { const s = activeLights[k]; if (!s) { p.intensity = 0; return; } p.position.copy(s.position); p.color.copy(s.color); p.distance = s.distance; p.decay = s.decay; p.intensity = s.intensity * RT_GAIN * (AREA_LOOK[game.area].rt || 1); }); }
function syncLights() { LIGHT_POOL.forEach((p, k) => { const s = activeLights[k]; p.intensity = s ? s.intensity * RT_GAIN * (AREA_LOOK[game.area].rt || 1) : 0; }); }
const houseFire = { parts: [], level: 1 };
// fiamme disegnate da uno shader: lingue che salgono, cuore quasi bianco, bordi arancio scuro
const fireMat = seed => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uTime: G.uTime, uS: { value: seed } },
  vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uTime, uS; varying vec2 vU; float h(vec2 p){ p = fract(p * vec2(.1031,.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); } float n(vec2 x){ vec2 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); } float fb(vec2 p){ return n(p)*.55 + n(p*2.1+3.)*.28 + n(p*4.3+7.)*.17; }
    void main(){ vec2 u = vU; float t = uTime * 1.5 + uS; float x = (u.x - .5) * 2.; x += (fb(vec2(u.x*3.+uS, u.y*2.2 - t)) - .5) * 1.1 * u.y; float tong = fb(vec2(u.x*4.5 + uS*3., u.y*1.7 - t*1.35)); float env = (1. - smoothstep(.45, 1., abs(x))) ; float hgt = u.y / (.34 + .75*tong*env); float v = env * (1. - smoothstep(.25, 1., hgt)) * smoothstep(0., .07, u.y); v *= .65 + .6*fb(vec2(u.x*9., u.y*5. - t*2.6));
      vec3 c = mix(vec3(1.,.16,.02), vec3(1.,.55,.14), smoothstep(.12,.5,v)); c = mix(c, vec3(1.,.86,.55), smoothstep(.5,.95,v)); gl_FragColor = vec4(c * pow(v, 1.3) * 1.7, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
const emberMat = new THREE.MeshStandardMaterial({ color: 0x120a08, roughness: 1, emissive: 0xff3a08, emissiveIntensity: 3 }); emberMat.onBeforeCompile = sh => { sh.uniforms.uTime = G.uTime; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vP = position;'); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vP; uniform float uTime;').replace('#include <emissivemap_fragment>', 'float eg = sin(vP.x*90.+uTime)*sin(vP.y*110.)*sin(vP.z*70.+uTime*.7); totalEmissiveRadiance *= .25 + 1.1*smoothstep(-.4,.7,eg);'); };
let magicDoor = null, houseTree = null;
function gearGeo(r, teeth, depth) { const s = new THREE.Shape(), n = teeth * 4; for (let k = 0; k < n; k++) { const a = k / n * TAU, rr = (k % 4 < 2) ? r : r * 0.82; if (k === 0) s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } s.closePath(); const h = new THREE.Path(); h.absarc(0, 0, r * 0.22, 0, TAU, true); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.2, bevelSize: r * 0.02, bevelSegments: 2, curveSegments: 6 }); g.translate(0, 0, -depth / 2); return g; }
function stocking(parent, x, y, z, ry, name) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g);
  addMesh(g, new THREE.CapsuleGeometry(0.075, 0.22, 6, 14), MAT.knit, 0, -0.17, 0);
  addMesh(g, new THREE.SphereGeometry(0.085, 14, 10), MAT.knit, 0.06, -0.31, 0, 0, 0, 0, 1.25, 0.8, 0.9);
  addMesh(g, fluffyTorus(0.08, 0.035, 0.4, 8, 32, 8), MAT.fur, 0, -0.02, 0, Math.PI / 2);
  const t = textSign([name], 0.15, 0.05, { w: 256, h: 84, bg: '#fffaf0', fg: '#7a1218', border: '#c8202c' }); t.position.set(0, -0.1, 0.08); g.add(t);
}
// buste: un foglio di figure con otto lettere diverse (indirizzo, francobollo, timbro) e il retro con la ceralacca
const ENV_ATLAS = canvasTex(2048, 2048, (g, W) => {
  const cw = W / 4, ch = 340, paper = ['#f6ecd2', '#e2ecf2', '#f5dcd8', '#dcc7a0', '#e0ecd8', '#fbf6ea', '#efe0f0', '#f3e2b8'], ink = ['#1d2f6a', '#a3141d', '#1d6a3a', '#3a1a12', '#7a2a8c', '#1d2f6a', '#c0601a', '#1f6a7a'], who = ['Giulia', 'Marco', 'Sofia', 'Luca', 'Amina', 'Pietro', 'Chiara', 'Tommaso'], city = ['Palermo', 'Torino', 'Bari', 'Roma', 'Trento', 'Napoli', 'Cagliari', 'Lecce']; srand(9);
  for (let k = 0; k < 16; k++) { const c = k % 8, back = k >= 8, x0 = (c % 4) * cw, y0 = ((c / 4) | 0) * ch + (back ? 2 * ch : 0); g.save(); g.beginPath(); g.rect(x0, y0, cw, ch); g.clip(); g.translate(x0, y0); g.fillStyle = paper[c]; g.fillRect(0, 0, cw, ch); for (let j = 0; j < 160; j++) { g.fillStyle = `rgba(90,60,30,${srr(0.01, 0.05)})`; g.fillRect(sr() * cw, sr() * ch, srr(4, 50), 1.5); }
    if (back) { g.strokeStyle = 'rgba(70,45,25,0.45)'; g.lineWidth = 3; for (const [a, b, d, e] of [[0, ch, cw / 2, ch * 0.45], [cw, ch, cw / 2, ch * 0.45]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); } g.fillStyle = 'rgba(80,50,30,0.16)'; g.beginPath(); g.moveTo(0, 6); g.lineTo(cw / 2, ch * 0.64); g.lineTo(cw, 6); g.fill(); g.fillStyle = paper[c]; g.beginPath(); g.moveTo(0, 0); g.lineTo(cw / 2, ch * 0.6); g.lineTo(cw, 0); g.fill(); g.stroke(); const gr = g.createRadialGradient(cw / 2 - 10, ch * 0.57 - 12, 4, cw / 2, ch * 0.57, 44); gr.addColorStop(0, '#e0525a'); gr.addColorStop(1, '#7a0c14'); g.fillStyle = gr; g.beginPath(); for (let j = 0; j <= 40; j++) { const a = j / 40 * TAU, r = 38 + 4 * Math.sin(a * 5) + 3 * Math.sin(a * 9 + c); g.lineTo(cw / 2 + Math.cos(a) * r, ch * 0.57 + Math.sin(a) * r); } g.fill(); g.fillStyle = 'rgba(60,0,6,0.55)'; g.beginPath(); for (let j = 0; j < 10; j++) { const a = j / 10 * TAU - Math.PI / 2, r = j % 2 ? 9 : 22; g.lineTo(cw / 2 + Math.cos(a) * r, ch * 0.57 + Math.sin(a) * r); } g.fill(); }
    else { if (c === 0 || c === 5) { g.lineWidth = 14; for (let j = -2; j < 34; j++) { g.strokeStyle = j % 2 ? '#b3202a' : '#27509a'; for (const [x, y] of [[j * 40, 5], [j * 40, ch - 5]]) { g.beginPath(); g.moveTo(x, y); g.lineTo(x + 20, y); g.stroke(); } } }
      const sx = cw - 118, sy = 22; g.fillStyle = '#fff'; g.fillRect(sx, sy, 92, 108); g.fillStyle = ['#1d6a3a', '#a3141d', '#27509a', '#c8923a'][c % 4]; g.fillRect(sx + 8, sy + 8, 76, 92); g.fillStyle = '#fff'; if (c % 3 === 0) { for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(sx + 46, sy + 18 + j * 16); g.lineTo(sx + 22 - j * 3, sy + 48 + j * 18); g.lineTo(sx + 70 + j * 3, sy + 48 + j * 18); g.fill(); } } else if (c % 3 === 1) { g.beginPath(); for (let j = 0; j < 10; j++) { const a = j / 10 * TAU - Math.PI / 2, r = j % 2 ? 13 : 30; g.lineTo(sx + 46 + Math.cos(a) * r, sy + 54 + Math.sin(a) * r); } g.fill(); } else { g.beginPath(); g.arc(sx + 46, sy + 68, 20, 0, TAU); g.arc(sx + 46, sy + 38, 13, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(30,30,40,0.5)'; g.lineWidth = 3; g.beginPath(); g.arc(sx - 34, sy + 52, 40, 0, TAU); g.moveTo(sx - 4, sy + 52); g.arc(sx - 34, sy + 52, 30, 0, TAU); g.stroke(); for (let j = 0; j < 4; j++) { g.beginPath(); for (let x = 0; x < 100; x += 6) g.lineTo(sx + x, sy + 34 + j * 13 + 4 * Math.sin(x * 0.13)); g.stroke(); } g.font = `800 14px ${FONT}`; g.fillStyle = 'rgba(30,30,40,0.6)'; g.textAlign = 'center'; g.fillText('DIC', sx - 34, sy + 57);
      g.fillStyle = ink[c]; g.textAlign = 'left'; const line = (t, x, y, f) => { g.font = `800 ${f}px ${ROUNDF}`; let cx = x; for (const ch2 of t) { g.save(); g.translate(cx, y + srr(-3, 3)); g.rotate(srr(-0.09, 0.09)); g.fillText(ch2, 0, 0); g.restore(); cx += g.measureText(ch2).width + 1; } }; line('A Babbo Natale', 70, 190, 46); line('Polo Nord', 120, 246, 42); line('da ' + who[c] + ', ' + city[c], 24, ch - 30, 25); }
    g.restore(); }
}); ENV_ATLAS.anisotropy = 8;
const ENV_MAT = patch(new THREE.MeshStandardMaterial({ map: ENV_ATLAS, roughness: 0.85 }), { detail: TEX.d_stone, ds: 2, dc: 0.12, dn: 0.08 });
function envelopeGeo(c, w = 0.165, h = 0.11, t = 0.0036) { // fronte sopra, retro sotto
  const uvs = (g, k, pad = 3) => { const U = g.attributes.uv, x0 = (k % 4) * 512 + pad, y0 = ((k % 8) / 4 | 0) * 340 + (k >= 8 ? 680 : 0) + pad; for (let i = 0; i < U.count; i++) U.setXY(i, (x0 + U.getX(i) * (512 - pad * 2)) / 2048, 1 - (y0 + (1 - U.getY(i)) * (340 - pad * 2)) / 2048); return g; };
  const flip = c > 5, a = uvs(new THREE.PlaneGeometry(w, h, 2, 2).rotateX(-Math.PI / 2).translate(0, t / 2 + 0.0002, 0), flip ? c + 8 : c), b = uvs(new THREE.PlaneGeometry(w, h, 2, 2).rotateX(Math.PI / 2).translate(0, -t / 2 - 0.0002, 0), flip ? c : c + 8), s = new THREE.BoxGeometry(w, t, h); { const U = s.attributes.uv; for (let i = 0; i < U.count; i++) U.setXY(i, ((c % 4) * 512 + 20 + U.getX(i) * 20) / 2048, 1 - ((c / 4 | 0) * 340 + 150) / 2048); } return mergeGeometries([a, b, s]);
}
const LETTER_MAT = patch(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.88, map: canvasTex(1024, 1382, (g, w, h) => { g.fillStyle = '#fbf4e0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(60,110,180,0.25)'; g.lineWidth = 3; for (let y = 200; y < 960; y += 84) { g.beginPath(); g.moveTo(60, y + 16); g.lineTo(w - 60, y + 16); g.stroke(); } srand(12); g.textBaseline = 'alphabetic'; const T = [['Caro Babbo Natale,', '#a3141d'], ['quest\'anno sono stata buona', '#1d2f6a'], ['quasi sempre. Vorrei un', '#1d2f6a'], ['cavallino a dondolo, e una', '#1d2f6a'], ['sciarpa per la nonna.', '#1d2f6a'], ['Il latte e i biscotti sono', '#1d2f6a'], ['sul tavolo. Saluta Stella!', '#1d2f6a'], ['           Giulia', '#a3141d']]; T.forEach(([t, c], k) => { g.fillStyle = c; g.font = `800 60px ${ROUNDF}`; let x = 76; for (const q of t) { g.save(); g.translate(x, 206 + k * 84 + srr(-4, 4)); g.rotate(srr(-0.08, 0.08)); g.fillText(q, 0, 0); g.restore(); x += g.measureText(q).width + 1; } });
  g.lineCap = g.lineJoin = 'round'; g.lineWidth = 13; g.strokeStyle = '#1d6a3a'; g.beginPath(); for (const y of [0, 70, 150]) { g.moveTo(230, 950 + y); g.lineTo(150 - y * 0.3, 1050 + y); g.lineTo(310 + y * 0.3, 1050 + y); g.closePath(); } g.stroke(); g.strokeStyle = '#7a4a20'; g.strokeRect(212, 1205, 36, 50); g.strokeStyle = '#a3141d'; g.strokeRect(470, 1090, 150, 110); g.strokeRect(500, 1030, 70, 60); g.strokeRect(660, 1110, 120, 90); g.strokeRect(820, 1110, 120, 90); g.strokeStyle = '#3a1a12'; for (const x of [500, 585, 690, 750, 850, 910]) { g.beginPath(); g.arc(x, 1222, 22, 0, TAU); g.stroke(); } g.strokeStyle = '#e0a020'; g.beginPath(); for (let j = 0; j <= 10; j++) { const a = j / 10 * TAU - Math.PI / 2, r = j % 2 ? 14 : 34; g.lineTo(230 + Math.cos(a) * r, 916 + Math.sin(a) * r); } g.stroke(); }) }), { detail: TEX.d_stone, ds: 2, dc: 0.12, dn: 0.08 });
const DRAPE = MAT.velvetRed.clone(); DRAPE.side = THREE.DoubleSide; DRAPE.userData = {}; patch(DRAPE, MAT.velvetRed.userData.fx);
function buildHouseInterior() {
  const G = houseGroup, W = 4, H = HOUSE.h;
  const fl = flag(new THREE.Mesh(planeM(8, 8), MAT.floor), 95); fl.rotation.x = -Math.PI / 2; G.add(fl);
  const ce = flag(new THREE.Mesh(planeM(8, 8), MAT.wood), 40); ce.rotation.x = Math.PI / 2; ce.position.y = H; G.add(ce);
  const back = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.back.map(([cx, w, a, b]) => [-cx, w, a, b])), MAT_INTWALL); back.position.z = W; back.rotation.y = Math.PI; G.add(flag(back, 80));
  const front = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.front), MAT_INTWALL); front.position.z = -W; G.add(flag(front, 80));
  const left = new THREE.Mesh(wallShape(-W, W, H, H_OPEN.left.map(([cz, w, a, b]) => [-cz, w, a, b])), MAT_INTWALL); left.position.x = -W; left.rotation.y = Math.PI / 2; G.add(flag(left, 80));
  const right = new THREE.Mesh(wallShape(-W, W, H, []), MAT_INTWALL); right.position.x = W; right.rotation.y = -Math.PI / 2; G.add(flag(right, 80));
  // spallette delle aperture, zoccolini, cornici, travi
  const reveal = (x, z, ry, w, y0, y1) => { const f = new THREE.Group(); f.position.set(x, 0, z); f.rotation.y = ry; G.add(f); addMesh(f, rbox(w + 0.04, 0.05, 0.17, 0.01), MAT.white, 0, y0 + 0.025, 0); addMesh(f, rbox(w + 0.04, 0.05, 0.17, 0.01), MAT.white, 0, y1 - 0.025, 0); for (const s of [-1, 1]) addMesh(f, rbox(0.05, y1 - y0, 0.17, 0.01), MAT.white, s * (w / 2 + 0.01), (y0 + y1) / 2, 0); if (y0 > 0.1) addMesh(f, rbox(w + 0.2, 0.05, 0.28, 0.02), MAT.white, 0, y0, 0.06); };
  reveal(-1.2, W + 0.075, Math.PI, 1.0, 0.95, 2.05); reveal(1.8, W + 0.075, Math.PI, 1.0, 0.0, 2.2); reveal(-W - 0.075, 1.6, -Math.PI / 2, 1.0, 0.95, 2.05); reveal(0, -W - 0.075, 0, 1.2, 1.4, 2.4);
  for (const [x, z, w, ry] of [[0, W - 0.01, 8, Math.PI], [0, -W + 0.01, 8, 0], [-W + 0.01, 0, 8, Math.PI / 2], [W - 0.01, 0, 8, -Math.PI / 2]]) { addMesh(G, rbox(w, 0.12, 0.03, 0.01), MAT.darkWood, x, 0.06, z, 0, ry); addMesh(G, rbox(w, 0.14, 0.09, 0.03), MAT.darkWood, x, H - 0.07, z, 0, ry); addMesh(G, rbox(w, 0.05, 0.13, 0.02), MAT.darkWood, x, H - 0.16, z, 0, ry); }
  { // boiserie: pannelli di quercia alti un metro, interrotti dove ci sono porte e camino
    const run = (x0, z0, ry, a, b) => { const g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = ry; G.add(g); const L = b - a, n = Math.max(1, Math.round(L / 0.55)), w = L / n; addMesh(g, rbox(L, 0.96, 0.02, 0.004), MAT.wood, (a + b) / 2, 0.5, 0.01); addMesh(g, rbox(L, 0.05, 0.07, 0.015), MAT.wood, (a + b) / 2, 1.0, 0.03); addMesh(g, rbox(L, 0.14, 0.035, 0.01), MAT.wood, (a + b) / 2, 0.07, 0.018);
      for (let k = 0; k < n; k++) { const c = a + (k + 0.5) * w; addMesh(g, rbox(w - 0.12, 0.6, 0.03, 0.013), MAT.wood, c, 0.55, 0.02); for (const s of [-1, 1]) addMesh(g, rbox(0.05, 0.84, 0.032, 0.008), MAT.wood, c + s * w / 2, 0.54, 0.018); } };
    run(0, W, Math.PI, -4, -2.38); run(0, W, Math.PI, -1.22, 4); run(0, -W, 0, -4, 4); run(-W, 0, Math.PI / 2, -4, 1.1); run(-W, 0, Math.PI / 2, 2.72, 4); run(W, 0, -Math.PI / 2, -4, 0.75); run(W, 0, -Math.PI / 2, 3.05, 4);
    // tende di velluto con le pieghe
    const drape = (x0, z0, ry, x, y0, y1, w) => { const g = new THREE.Group(); g.position.set(x0, 0, z0); g.rotation.y = ry; G.add(g); addMesh(g, new THREE.CylinderGeometry(0.014, 0.014, w + 0.75, 12), MAT.brass, x, y1 + 0.16, 0.12, 0, 0, Math.PI / 2); for (const s of [-1, 1]) { addMesh(g, new THREE.SphereGeometry(0.028, 16, 12), MAT.brass, x + s * (w / 2 + 0.38), y1 + 0.16, 0.12);
        const hh = y1 - y0 + 0.36, geo = planeM(0.36, hh, 64, 24), p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / 0.36 + 0.5, v = 0.5 - p.getY(i) / hh, tie = 1 - 0.42 * Math.exp(-Math.pow((v - 0.62) / 0.16, 2)); p.setX(i, ((u - 0.5) * tie + (tie - 1) * -0.42 * -s) * 0.36); p.setZ(i, 0.03 * Math.sin(u * TAU * 6 + Math.sin(v * 3 + u * 5) * 0.6) * (0.55 + 0.6 * v) * tie + 0.006 * Math.sin(v * 30 + u * 9)); } geo.computeVertexNormals(); const m = addMesh(g, geo, DRAPE, x + s * (w / 2 + 0.16), (y0 + y1) / 2 + 0.02, 0.12); addMesh(g, new THREE.TorusGeometry(0.09, 0.012, 8, 24), MAT.gold, x + s * (w / 2 + 0.2), y1 + 0.18 - hh * 0.62, 0.12, Math.PI / 2, 0, 0, 1.15, 0.5, 1); } };
    drape(0, W, Math.PI, 1.2, 0.95, 2.05, 1.0); drape(-W, 0, Math.PI / 2, -1.6, 0.95, 2.05, 1.0); drape(0, -W, 0, 0, 1.4, 2.4, 1.2);
    // lampadario di ferro battuto con le candele
    const C = new THREE.Group(); C.position.set(0, 2.45, 0.2); G.add(C); addMesh(C, new THREE.TorusGeometry(0.42, 0.018, 10, 64), MAT.iron, 0, 0, 0, Math.PI / 2); addMesh(C, new THREE.TorusGeometry(0.2, 0.012, 8, 40), MAT.iron, 0, 0.12, 0, Math.PI / 2); addMesh(C, new THREE.CylinderGeometry(0.012, 0.012, 0.75, 10), MAT.iron, 0, 0.42, 0);
    const F = []; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, x = Math.cos(a) * 0.42, z = Math.sin(a) * 0.42; addMesh(C, taperTube([new V3(0, 0.22, 0), new V3(x * 0.5, 0.2, z * 0.5), new V3(x, 0.0, z)], 0.008, 0.008, 16, 6), MAT.iron); addMesh(C, new THREE.CylinderGeometry(0.035, 0.02, 0.02, 18), MAT.iron, x, 0.02, z); addMesh(C, new THREE.CylinderGeometry(0.014, 0.015, 0.11, 14), MAT.cream, x, 0.08, z); addMesh(C, new THREE.SphereGeometry(0.011, 10, 8), glowMat(0xffa040, 10), x, 0.155, z, 0, 0, 0, 0.8, 1.9, 0.8); F.push([x, 0.16, z]); } C.add(bulbs(F, 0.009, [0xffb060]));
  }
  for (const z of [-2.6, -0.8, 1.0, 2.8]) addMesh(G, rbox(8, 0.2, 0.18, 0.03), MAT.beam, 0, H - 0.1, z);
  // porta d'ingresso (lato interno) e ghirlanda sulla finestra
  const door = addMesh(G, rbox(0.96, 2.16, 0.06, 0.02), MAT.green, 1.8, 1.08, W + 0.02); for (const [dx, y, h] of [[-0.21, 0.5, 0.62], [0.21, 0.5, 0.62], [-0.21, 1.42, 0.95], [0.21, 1.42, 0.95]]) addMesh(G, rbox(0.32, h, 0.05, 0.018), MAT.green, 1.8 + dx, y, W + 0.005);
  addMesh(G, new THREE.SphereGeometry(0.035, 12, 8), MAT.gold, 1.45, 1.05, W - 0.03);
  wreath(G, 1.8, 1.6, W - 0.06, 0.2, Math.PI);
  // ======= UFFICIO =======
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.2, 1, 1), MAT.rug); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.008, -1.75); G.add(flag(rug, 70)); for (const s of [-1, 1]) { const fr = []; for (let k = 0; k < 110; k++) fr.push(new THREE.BoxGeometry(0.05, 0.004, 0.008).rotateY(srr(-0.3, 0.3)).translate(s * 1.62, 0.006, -1.75 - 1.08 + k * 0.0197)); G.add(new THREE.Mesh(mergeGeometries(fr), MAT.cream)); }
  // scrivania intagliata
  addMesh(G, rbox(2.1, 0.08, 0.95, 0.04), MAT.darkWood, 0, 0.8, -2.35); addMesh(G, rbox(1.7, 0.012, 0.7, 0.005), MAT.leather, 0, 0.845, -2.35);
  for (const sx of [-1, 1]) { addMesh(G, rbox(0.55, 0.76, 0.85, 0.05), MAT.darkWood, sx * 0.72, 0.38, -2.35); for (const y of [0.2, 0.5]) { addMesh(G, rbox(0.45, 0.22, 0.02, 0.01), MAT.wood, sx * 0.72, y, -1.92); addMesh(G, new THREE.SphereGeometry(0.02, 10, 8), MAT.gold, sx * 0.72, y, -1.9); } }
  addStaticBox(0, 0.8, -2.35, 1.05, 0.04, 0.475); for (const sx of [-1, 1]) addStaticBox(sx * 0.72, 0.38, -2.35, 0.275, 0.38, 0.425); nav('house', -1.1, 1.1, -2.85, -1.85);
  // poltrona di Babbo Natale
  addMesh(G, rbox(1.0, 0.5, 0.8, 0.12), MAT.velvetRed, 0, 0.3, -3.55); addMesh(G, rbox(1.05, 1.3, 0.25, 0.12), MAT.velvetRed, 0, 0.85, -3.85); for (const sx of [-1, 1]) addMesh(G, rbox(0.18, 0.7, 0.8, 0.08), MAT.velvetRed, sx * 0.55, 0.45, -3.55);
  addMesh(G, rbox(1.12, 0.1, 0.3, 0.05), MAT.gold, 0, 1.52, -3.85); nav('house', -0.7, 0.7, -4, -3.1);
  // lista dei buoni che scende dalla scrivania fino al pavimento
  { // percorso nel piano y-z: piano della scrivania → bordo arrotondato → caduta verticale → pavimento
    const TOP = 0.858, EDGE = -1.872, R1 = 0.03, FY = 0.024, R2 = 0.05, Z0 = -2.66;
    const segs = [['L', Z0, TOP, EDGE - 0.01, TOP], ['A', EDGE - 0.01, TOP - R1, R1, Math.PI / 2, 0], ['L', EDGE - 0.01 + R1, TOP - R1, EDGE - 0.01 + R1, FY + R2], ['A', EDGE - 0.01 + R1 + R2, FY + R2, R2, Math.PI, 3 * Math.PI / 2], ['L', EDGE - 0.01 + R1 + R2, FY, EDGE + 0.62, FY]];
    const lens = segs.map(q => q[0] === 'L' ? Math.hypot(q[3] - q[1], q[4] - q[2]) : q[3] * Math.abs(q[5] - q[4])), tot = lens.reduce((u, v) => u + v, 0);
    const at = u => { let d = u * tot; for (let k = 0; k < segs.length; k++) { const q = segs[k]; if (d <= lens[k] || k === segs.length - 1) { const f = Math.min(1, d / lens[k]); if (q[0] === 'L') return [lerp(q[1], q[3], f), lerp(q[2], q[4], f)]; const a = lerp(q[4], q[5], f); return [q[1] + Math.cos(a) * q[3], q[2] + Math.sin(a) * q[3]]; } d -= lens[k]; } };
    const N = 140, geo = new THREE.PlaneGeometry(0.34, 1, 1, N), p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) { const u = 1 - uv.getY(i), [z, y] = at(u); const wob = u > 0.72 ? (Math.sin(u * 46) * 0.5 + 0.5) * 0.007 : 0; p.setXYZ(i, p.getX(i), y + Math.max(0, wob), z); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, MAT.list); m.userData.noBake = true; G.add(m);
    addMesh(G, new THREE.CylinderGeometry(0.028, 0.028, 0.38, 16), MAT.darkWood, 0, TOP + 0.028, Z0 - 0.02, 0, 0, Math.PI / 2);
    for (const sx of [-1, 1]) addMesh(G, new THREE.SphereGeometry(0.022, 12, 8), MAT.gold, sx * 0.2, TOP + 0.028, Z0 - 0.02);
    // estremità arrotolata sul pavimento
    addMesh(G, new THREE.CylinderGeometry(0.03, 0.03, 0.345, 24), std(0xe9d6ac, 0.9), 0, FY + 0.031, EDGE + 0.645, 0, 0, Math.PI / 2);
  }
  // lettere dei bambini
  { const E = [], put = (x, y, z, ry, cell, rx = 0, rz = 0) => E.push(envelopeGeo(cell).applyMatrix4(new THREE.Matrix4().compose(new V3(x, y, z), new Q().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(1, 1, 1)))), D = 0.8525, ST = 0.0046; srand(3);
    // tre mazzi legati con il nastro
    const bundle = (x, z, ry, n) => { for (let k = 0; k < n; k++) put(x + srr(-0.004, 0.004), D + ST * (k + 0.5), z + srr(-0.004, 0.004), ry + srr(-0.05, 0.05), (sr() * 8) | 0); const h = n * ST, g = new THREE.Group(); g.position.set(x, D, z); g.rotation.y = ry; G.add(g); addMesh(g, rbox(0.014, h + 0.004, 0.124, 0.002), MAT.red, 0.01, h / 2 + 0.001, 0); addMesh(g, rbox(0.176, h + 0.004, 0.014, 0.002), MAT.red, 0, h / 2 + 0.001, 0.005); for (const q of [-1, 1]) addMesh(g, new THREE.TorusGeometry(0.017, 0.0045, 8, 24), MAT.red, 0.01 + q * 0.019, h + 0.009, 0.005, Math.PI / 2 - 0.35, 0, q * 0.5, 1.2, 0.7, 1); addMesh(g, new THREE.SphereGeometry(0.007, 12, 10), MAT.red, 0.01, h + 0.007, 0.005); };
    bundle(-0.86, -2.6, 0.12, 26); bundle(-0.62, -2.63, -0.16, 17); bundle(-0.88, -2.38, -0.1, 10);
    // cassetta di legno con le buste in piedi, divise per paese
    { const X = 0.42, Z = -2.6; for (const q of [-1, 1]) { addMesh(G, rbox(0.012, 0.075, 0.24, 0.003), MAT.wood, X + q * 0.093, D + 0.038, Z); addMesh(G, rbox(0.198, 0.075 + (q < 0 ? 0.02 : 0), 0.012, 0.003), MAT.wood, X, D + 0.038 + (q < 0 ? 0.01 : 0), Z + q * 0.117); } addMesh(G, rbox(0.19, 0.008, 0.235, 0.002), MAT.wood, X, D + 0.004, Z); for (let k = 0; k < 17; k++) put(X + srr(-0.006, 0.006), D + 0.064 + srr(-0.003, 0.004), Z - 0.092 + k * 0.0112, srr(-0.03, 0.03), (sr() * 8) | 0, Math.PI / 2 - srr(0.12, 0.2)); const t = textSign(['POSTA IN ARRIVO'], 0.15, 0.032, { w: 512, h: 110, bg: '#f4e6c4', fg: '#7a1218', border: '#b98a3c' }); t.position.set(X, D + 0.036, Z + 0.1245); G.add(t); }
    // lettere sparse a ventaglio, ancora da leggere
    for (let k = 0; k < 9; k++) put(0.62 + k * 0.028, D + ST * (k + 0.5) * 0.9, -2.28 + Math.sin(k * 1.1) * 0.02 - k * 0.003, -0.55 + k * 0.13, k % 8); for (let k = 0; k < 6; k++) put(-0.6 + srr(-0.05, 0.05), D + ST * (k + 0.5), -2.33 + srr(-0.03, 0.03), srr(-0.7, 0.7), (k * 3 + 1) % 8);
    // quelle che traboccano dai sacchi
    for (let k = 0; k < 34; k++) { const a = srr(-0.5, 1.9), r = srr(0.36, 0.74), c = k % 2 ? [-3.25, -3.25] : [-2.55, -3.35]; put(c[0] + Math.sin(a) * r, 0.006 + (k % 9) * 0.0052, c[1] + Math.cos(a) * r, srr(0, TAU), (sr() * 8) | 0); } for (let k = 0; k < 16; k++) { const c = k % 2 ? [-3.3, -3.3] : [-2.6, -3.5], a = srr(0, TAU); put(c[0] + Math.sin(a) * srr(0.02, 0.09), 0.755 + srr(0, 0.05), c[1] + Math.cos(a) * srr(0.02, 0.09), srr(0, TAU), (sr() * 8) | 0, srr(0.7, 1.3), srr(-0.3, 0.3)); }
    G.add(new THREE.Mesh(mergeGeometries(E), ENV_MAT));
    // la lettera aperta che Babbo Natale stava leggendo
    const L0 = new THREE.PlaneGeometry(0.2, 0.27, 6, 14); { const p = L0.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / 0.135; p.setZ(i, 0.004 + 0.012 * Math.pow(Math.abs(v), 3) + 0.0035 * Math.cos(v * Math.PI * 1.5)); } L0.computeVertexNormals(); } addMesh(G, L0, LETTER_MAT, 0.34, D + 0.003, -2.22, -Math.PI / 2, 0, 0.18);
  }
  for (const [x, z] of [[-3.3, -3.3], [-2.6, -3.5]]) { addMesh(G, fluffy(0.38, 0.16, 5, 72, 54, x), MAT.sack, x, 0.36, z, 0, 0, 0, 1, 1.05, 0.9); addMesh(G, fluffyTorus(0.12, 0.03, 0.3, 8), std(0xc8202c, 0.6), x, 0.74, z, Math.PI / 2); }
  nav('house', -3.8, -2.2, -3.9, -2.9);
  // lampada da scrivania, calamaio e piuma
  addMesh(G, new THREE.CylinderGeometry(0.08, 0.1, 0.03, 20), MAT.brass, 0.75, 0.855, -2.6); addMesh(G, new THREE.CylinderGeometry(0.01, 0.01, 0.35, 8), MAT.brass, 0.75, 1.02, -2.6);
  addMesh(G, new THREE.CylinderGeometry(0.06, 0.16, 0.14, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: 0x0e4a28, emissive: 0x2a8a44, emissiveIntensity: 0.5, side: THREE.DoubleSide, roughness: 0.15, clearcoat: 1 }), 0.75, 1.2, -2.6);
  addLight(houseLights, 0xffd8a4, 3.2, 6, 0.75, 1.12, -2.5, 0.05); addMesh(G, new THREE.SphereGeometry(0.035, 16, 12), glowMat(0xffc080, 8), 0.75, 1.17, -2.6);
  addMesh(G, new THREE.CylinderGeometry(0.035, 0.04, 0.06, 14), std(0x14143a, 0.1), -0.25, 0.875, -2.15); addMesh(G, new THREE.ConeGeometry(0.02, 0.32, 8), MAT.white, -0.2, 1.0, -2.15, 0, 0, -0.35);
  // librerie con libri istanziati
  for (const sx of [-1, 1]) {
    const cx = sx * 2.75; addMesh(G, rbox(1.5, 2.5, 0.03, 0.005), MAT.darkWood, cx, 1.3, -3.96); for (const q of [-1, 1]) addMesh(G, rbox(0.06, 2.6, 0.42, 0.012), MAT.darkWood, cx + q * 0.73, 1.3, -3.78); addMesh(G, rbox(1.6, 0.09, 0.5, 0.02), MAT.darkWood, cx, 2.6, -3.76); addMesh(G, rbox(1.5, 0.38, 0.42, 0.012), MAT.darkWood, cx, 0.19, -3.78); addMesh(G, rbox(1.54, 0.1, 0.46, 0.015), MAT.darkWood, cx, 0.05, -3.77); for (const y of [0.4, 0.9, 1.4, 1.9]) addMesh(G, rbox(1.42, 0.03, 0.38, 0.006), MAT.darkWood, cx, y, -3.78);
    const bk = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1, 1, 3, 1), MAT.book, 80), m4 = new THREE.Matrix4(), c = new THREE.Color(), cols = [0x7a2018, 0x24405e, 0x2f4a28, 0x8a5a22, 0x4a2440, 0x9a7a44, 0x3a2418]; let n = 0; srand(20 + sx);
    for (const y of [0.4, 0.9, 1.4, 1.9]) { let x = cx - 0.66; while (x < cx + 0.62 && n < 80) { const bw = srr(0.03, 0.06), bh = srr(0.26, 0.4); m4.compose(new V3(x + bw / 2, y + 0.015 + bh / 2, -3.72), new Q(), new V3(bw, bh, 0.22)); bk.setMatrixAt(n, m4); bk.setColorAt(n++, c.setHex(cols[(sr() * cols.length) | 0])); x += bw + 0.004; } }
    bk.count = n; bk.userData.expand = true; G.add(bk); nav('house', cx - 0.8, cx + 0.8, -4, -3.5); addStaticBox(cx, 1.3, -3.8, 0.75, 1.3, 0.2);
  }
  // mappamondo su piedistallo (si fa girare con un dito!)
  addMesh(G, new THREE.CylinderGeometry(0.18, 0.24, 0.08, 20), MAT.darkWood, -2.9, 0.04, -1.4); addMesh(G, new THREE.CylinderGeometry(0.03, 0.04, 0.85, 12), MAT.darkWood, -2.9, 0.47, -1.4);
  addMesh(G, new THREE.TorusGeometry(0.32, 0.012, 8, 40, Math.PI * 1.2), MAT.brass, -2.9, 1.2, -1.4, 0, Math.PI / 2, -0.4);
  const globe = new THREE.Mesh(new THREE.SphereGeometry(0.3, 40, 28), MAT.globe); globe.position.set(-2.9, 1.2, -1.4); globe.rotation.z = 0.41; globe.userData.dynamic = true; G.add(globe);
  globeSpin.mesh = globe; nav('house', -3.3, -2.5, -1.8, -1.0);
  // orologio e quadri
  { const c = new THREE.Group(); c.position.set(-1.6, 2.35, -3.98); G.add(c); addMesh(c, new THREE.CircleGeometry(0.22, 40), MAT.cream); addMesh(c, new THREE.TorusGeometry(0.22, 0.025, 10, 40), MAT.gold); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; addMesh(c, rbox(0.012, 0.035, 0.005, 0.002), MAT.black, Math.sin(a) * 0.18, Math.cos(a) * 0.18, 0.01, 0, 0, -a); } const hand = (len, w, z, mat) => { const g = new THREE.BoxGeometry(w, len, 0.004); g.translate(0, len / 2 - 0.02, 0); const m = new THREE.Mesh(g, mat); m.position.z = z; m.userData.dynamic = true; c.add(m); return m; }; clockHands.h = hand(0.11, 0.014, 0.03, MAT.black); clockHands.m = hand(0.16, 0.009, 0.036, MAT.black); clockHands.s = hand(0.17, 0.004, 0.042, MAT.red); addMesh(c, new THREE.SphereGeometry(0.014, 12, 8), MAT.gold, 0, 0, 0.045); c.userData.dynamic = true; }
  const pic = (x, y, z, ry, w, h, seed) => { const f = new THREE.Group(); f.position.set(x, y, z); f.rotation.y = ry; G.add(f); addMesh(f, rbox(w + 0.08, h + 0.08, 0.04, 0.02), MAT.gold); addMesh(f, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: winterScene(seed), roughness: 0.8 }), 0, 0, 0.022); };
  pic(1.6, 2.2, -3.97, 0, 0.7, 0.5, 1); pic(-3.97, 2.0, -0.4, Math.PI / 2, 0.8, 0.55, 2); pic(3.97, 2.1, -2.4, -Math.PI / 2, 0.6, 0.8, 3);
  // porta magica verso la fabbrica
  magicDoor = buildMagicDoor(G, -W + 0.02, -1.9, Math.PI / 2);
  // ======= SALOTTO =======
  const rr = new THREE.Mesh(new THREE.CircleGeometry(1.5, 48), MAT.rugRound); rr.rotation.x = -Math.PI / 2; rr.position.set(1.1, 0.008, 1.9); G.add(flag(rr, 70));
  // camino in pietra con calze e ghirlanda
  { const fx = W - 0.28, fz = 1.9;
    addMesh(G, rbox(0.56, 0.22, 2.0, 0.04), MAT.stone, fx, 0.11, fz); addMesh(G, rbox(0.56, 0.9, 0.5, 0.04), MAT.stone, fx, 0.66, fz - 0.75); addMesh(G, rbox(0.56, 0.9, 0.5, 0.04), MAT.stone, fx, 0.66, fz + 0.75);
    addMesh(G, rbox(0.56, 0.3, 2.0, 0.04), MAT.stone, fx, 1.25, fz); addMesh(G, rbox(0.45, 1.9, 1.5, 0.04), MAT.stone, fx + 0.06, 2.35, fz); addMesh(G, rbox(0.05, 0.85, 1.0, 0.01), std(0x0a0706, 1), W - 0.03, 0.66, fz);
    addMesh(G, rbox(0.4, 0.06, 2.2, 0.03), MAT.stone, fx - 0.42, 0.03, fz); addMesh(G, rbox(0.3, 0.1, 2.3, 0.04), MAT.darkWood, fx - 0.2, 1.43, fz);
    for (const [y, rz] of [[0.3, 0], [0.38, 0.2]]) addMesh(G, new THREE.CylinderGeometry(0.06, 0.07, 0.65, 10), MAT.darkWood, fx + 0.02, y, fz, Math.PI / 2, 0.2, rz);
    const gl = []; for (let k = 0; k <= 8; k++) gl.push(new V3(fx - 0.32, 1.42 - Math.sin(k / 8 * Math.PI) * 0.12, fz - 1.1 + k * 0.275)); G.add(garland(gl, 0.06)); G.add(stringLights(gl.map(p => p.clone().add(new V3(-0.04, -0.02, 0))), 18));
    ['Giulia', 'Marco', 'Sofia', 'Luca'].forEach((nm, k) => stocking(G, fx - 0.36, 1.36, fz - 0.75 + k * 0.5, -Math.PI / 2, nm));
    for (const z of [fz - 0.95, fz + 0.95]) { addMesh(G, new THREE.CylinderGeometry(0.03, 0.03, 0.2, 12), MAT.cream, fx - 0.2, 1.58, z); candleFlames.push(flameAt(G, fx - 0.2, 1.71, z)); }
    addStaticBox(fx, 0.66, fz, 0.28, 0.66, 1.0); nav('house', 3.3, 4, 0.8, 3.0);
    houseFire.pos = new V3(fx + 0.02, 0.32, fz);
    for (let k = 0; k < 3; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.8), fireMat(k * 7.3)); f.position.set(fx + 0.06 - k * 0.09, 0.66, fz); f.rotation.y = -Math.PI / 2; f.scale.setScalar(1 - k * 0.16); f.position.y -= k * 0.05; f.renderOrder = 2; f.userData.noBake = true; f.raycast = () => {}; G.add(f); }
    const coal = []; srand(6); for (let k = 0; k < 40; k++) coal.push(fluffy(srr(0.02, 0.045), 0.5, 5, 10, 8, k).translate(fx + srr(-0.14, 0.14), 0.245 + srr(0, 0.03), fz + srr(-0.36, 0.36))); const cm = new THREE.Mesh(mergeGeometries(coal), emberMat); cm.userData.noBake = true; G.add(cm);
    for (const z of [-0.4, 0.4]) { addMesh(G, new THREE.CylinderGeometry(0.012, 0.012, 0.34, 10), MAT.iron, fx - 0.2, 0.37, fz + z); addMesh(G, new THREE.SphereGeometry(0.03, 16, 12), MAT.brass, fx - 0.2, 0.56, fz + z); }
    houseFire.light = addLight(houseLights, 0xff9850, 13, 11, fx - 0.42, 0.5, fz, 0.16); houseFire.light.userData.bake = 11;
  }
  // albero di Natale con regali
  srand(11); houseTree = christmasTree(2.6, 0.95, { ornaments: 85, lights: 170 }); houseTree.position.set(-2.8, 0, 2.8); G.add(houseTree);
  for (let k = 0; k < 7; k++) { const b = giftBox(srr(0.25, 0.45), srr(0.18, 0.35), srr(0.25, 0.45), k, k + 2); const a = k / 7 * TAU; b.position.set(-2.85 + Math.cos(a) * 0.95, 0.12, 2.85 + Math.sin(a) * 0.8); b.position.y = b.children[0].geometry.parameters ? 0.1 : 0.1; b.rotation.y = a; G.add(b); }
  addLight(houseLights, 0xffc488, 3.0, 6, -2.0, 1.3, 1.95, 0.35);
  nav('house', -3.9, -1.9, 1.9, 3.9);
  // divano e poltrona di velluto
  addMesh(G, rbox(2.0, 0.42, 0.85, 0.12), MAT.velvetGreen, -0.7, 0.27, 3.5); addMesh(G, rbox(2.1, 0.75, 0.25, 0.12), MAT.velvetGreen, -0.7, 0.62, 3.85); for (const sx of [-1, 1]) addMesh(G, rbox(0.22, 0.6, 0.85, 0.1), MAT.velvetGreen, -0.7 + sx * 1.0, 0.38, 3.5);
  for (const x of [-1.22, -0.18]) { addMesh(G, rbox(0.98, 0.16, 0.66, 0.06, 4), MAT.velvetGreen, x, 0.52, 3.44); addMesh(G, rbox(0.98, 0.46, 0.18, 0.08, 4), MAT.velvetGreen, x, 0.82, 3.72, -0.16); } for (const [x, r] of [[-1.45, 0.25], [0.02, -0.3]]) addMesh(G, rbox(0.4, 0.38, 0.15, 0.07, 4), MAT.knit, x, 0.79, 3.52, -0.3, r, r * 0.4); for (const sx of [-1.6, 0.2]) for (const z of [3.2, 3.85]) addMesh(G, new THREE.CylinderGeometry(0.03, 0.02, 0.1, 12), MAT.darkWood, sx, 0.05, z);
  addStaticBox(-0.7, 0.27, 3.5, 1.05, 0.27, 0.42); nav('house', -1.8, 0.4, 3.0, 4);
  { const ac = new THREE.Group(); ac.position.set(2.75, 0, 3.25); ac.rotation.y = -2.4; G.add(ac); addMesh(ac, rbox(0.85, 0.42, 0.8, 0.12), MAT.velvetRed, 0, 0.27, 0); addMesh(ac, rbox(0.9, 0.85, 0.22, 0.12), MAT.velvetRed, 0, 0.68, -0.35); for (const sx of [-1, 1]) addMesh(ac, rbox(0.18, 0.55, 0.8, 0.08), MAT.velvetRed, sx * 0.42, 0.38, 0); addMesh(ac, rbox(0.5, 0.06, 0.7, 0.03), MAT.knit, 0.1, 0.5, 0.05, 0, 0.2, 0.1); nav('house', 2.2, 3.4, 2.7, 3.8); }
  // tavolino rotondo per latte e biscotti
  addMesh(G, new THREE.CylinderGeometry(0.48, 0.48, 0.05, 40), MAT.darkWood, 1.2, 0.5, 2.0); addMesh(G, new THREE.CylinderGeometry(0.05, 0.08, 0.48, 14), MAT.darkWood, 1.2, 0.24, 2.0); addMesh(G, new THREE.CylinderGeometry(0.25, 0.28, 0.03, 24), MAT.darkWood, 1.2, 0.015, 2.0);
  addMesh(G, new THREE.CylinderGeometry(0.2, 0.17, 0.02, 32), MAT.white, 1.15, 0.535, 1.95); addMesh(G, new THREE.TorusGeometry(0.2, 0.008, 8, 40), MAT.gold, 1.15, 0.545, 1.95, Math.PI / 2);
  addStaticBox(1.2, 0.5, 2.0, 0.34, 0.025, 0.34); addStaticBox(1.15, 0.54, 1.95, 0.18, 0.01, 0.18); nav('house', 0.7, 1.7, 1.5, 2.5);
  // lucine lungo le travi
  for (const z of [-0.8, 1.0, 2.8]) G.add(stringLights([new V3(-3.9, 3.1, z + 0.1), new V3(0, 2.95, z + 0.1), new V3(3.9, 3.1, z + 0.1)], 40));
  addLight(houseLights, 0xffd49c, 15, 12, 0, 2.5, 0.2, 0.3); for (const z of [1.9 - 0.95, 1.9 + 0.95]) bakeLight('house', 0xffc080, 0.7, 0.02, W - 0.5, 1.75, z);
  floorPick(G, 0, 0, 7.8, 7.8);
}
const globeSpin = { mesh: null, w: 0.2, wasInside: false, radius: 0.33, center: new V3(-2.9, 1.2, -1.4) };
const clockHands = {};
function winterScene(seed) { return canvasTex(1024, 768, (g, w, h) => { g.scale(4, 4); w /= 4; h /= 4; srand(seed * 31); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, seed % 2 ? '#1b2a5a' : '#2a3a7a'); gr.addColorStop(1, '#9ab0d8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; for (let k = 0; k < 40; k++) g.fillRect(sr() * w, sr() * h * 0.6, 2, 2); g.fillStyle = '#dfe8f5'; g.beginPath(); g.moveTo(0, h * 0.7); for (let x = 0; x <= w; x += 16) g.lineTo(x, h * (0.6 + 0.1 * Math.sin(x * 0.03 + seed))); g.lineTo(w, h); g.lineTo(0, h); g.fill(); g.fillStyle = '#1f4a32'; for (let k = 0; k < 6; k++) { const x = sr() * w, y = h * 0.75; g.beginPath(); g.moveTo(x, y - 40); g.lineTo(x - 14, y); g.lineTo(x + 14, y); g.fill(); } g.fillStyle = '#a3261c'; g.fillRect(w * 0.6, h * 0.62, 40, 28); g.fillStyle = '#ffd77a'; g.fillRect(w * 0.6 + 14, h * 0.62 + 10, 10, 10); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.6 - 6, h * 0.62); g.lineTo(w * 0.6 + 20, h * 0.62 - 18); g.lineTo(w * 0.6 + 46, h * 0.62); g.fill(); }); }
const candleFlames = [];
function flameAt(parent, x, y, z) { const f = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.flame, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, color: 0xffc070 })); f.scale.set(0.035, 0.06, 1); f.position.set(x, y, z); parent.add(f); return f; }
function buildMagicDoor(G, x, z, ry, viva = true) {
  const d = new THREE.Group(); d.position.set(x, 0, z); d.rotation.y = ry; d.userData.dynamic = true; G.add(d);
  const arch = new THREE.Shape(); arch.moveTo(-0.75, 0); arch.lineTo(0.75, 0); arch.lineTo(0.75, 1.8); arch.absarc(0, 1.8, 0.75, 0, Math.PI, false); arch.lineTo(-0.75, 0);
  const hole = new THREE.Path(); hole.moveTo(-0.6, 0); hole.lineTo(-0.6, 1.8); hole.absarc(0, 1.8, 0.6, Math.PI, 0, true); hole.lineTo(0.6, 0); hole.lineTo(-0.6, 0); arch.holes.push(hole);
  const fr = new THREE.ExtrudeGeometry(arch, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
  const glow = MAT.gold.clone(); glow.emissive.setHex(0xff8a28); addMesh(d, fr, glow, 0, 0, 0); addMesh(d, fr, MAT.gold, 0, 0, -0.012, 0, 0, 0, 1.03, 1.012, 1);
  const leafShape = new THREE.Shape(); leafShape.moveTo(-0.6, 0); leafShape.lineTo(0.6, 0); leafShape.lineTo(0.6, 1.8); leafShape.absarc(0, 1.8, 0.6, 0, Math.PI, false); leafShape.lineTo(-0.6, 0);
  addMesh(d, new THREE.ExtrudeGeometry(leafShape, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 }), MAT.blue, 0, 0, -0.01);
  addMesh(d, starGeo(0.22, 0.04), MAT.gold, 0, 1.6, 0.06);
  addMesh(d, mergeGeometries(Array.from({ length: 14 }, (_, k) => { const a = k / 14 * Math.PI; return new THREE.SphereGeometry(0.02, 8, 6).translate(Math.cos(a) * 0.5, 1.8 + Math.sin(a) * 0.5, 0.06); })), glowMat(0xfff0b0, 2));
  const sign = textSign(['FABBRICA DEI GIOCATTOLI'], 1.4, 0.24, { w: 768, h: 132 }); sign.position.set(0, 2.85, 0.03); d.add(sign);
  const sp = []; const smat = new THREE.SpriteMaterial({ map: TEX.sparkle, color: 0xfff0b0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let k = 0; k < (viva ? 24 : 0); k++) { const s = new THREE.Sprite(smat); s.userData.ph = k / 24; s.scale.setScalar(0.08); d.add(s); sp.push(s); }
  return { group: d, glow, sp, power: 0.3, target: 0.3 };
}
