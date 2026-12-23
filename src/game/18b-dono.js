'use strict';
/* =========================================================
   IL REGALO DI GIULIA E IL NASTRO CHE UNISCE LE MACCHINE
   Un regalo solo attraversa tutta la fabbrica: ceppo di legno → cavallino →
   vagone → scatola con i dolci → controllo → incarto → etichetta → slitta.
   Il nastro gira intorno all'albero; davanti, dove finisce la storia, è aperto.
   ========================================================= */
const BELT = { r: 6.55, w: 0.52, y: 0.74, a0: -0.47, a1: -5.3, v: 0, t: 0, items: [] };
const stAng = i => { const [x, z] = STATIONS_CFG[i].pos, a = Math.atan2(x - TREE_C[0], z - TREE_C[1]); return a > -0.3 ? a - TAU : a; }; // le macchine si susseguono ad angoli decrescenti
const beltPos = (a, y = 0, out = new V3()) => out.set(TREE_C[0] + Math.sin(a) * BELT.r, BELT.y + y, TREE_C[1] + Math.cos(a) * BELT.r);
// pezzi colorati fusi in una sola geometria: tanti dettagli, un disegno solo
function tinted(list) {
  const c = new THREE.Color(); return mergeGeometries(list.map(([g0, h]) => { const g = g0.index ? g0.toNonIndexed() : g0; for (const q of Object.keys(g.attributes)) if (q !== 'position' && q !== 'normal') g.deleteAttribute(q); const n = g.attributes.position.count, a = new Float32Array(n * 3); c.setHex(h); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }));
}
const TOY_MAT = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.2 }), LOG_MAT = std(0xffffff, 0.85); LOG_MAT.vertexColors = true;
const PLAIN_LITE = IS_LITE ? 0.6 : 1, sg = n => Math.max(6, Math.round(n * PLAIN_LITE));
function logGeo(tag) { // ceppo sdraiato, con la corteccia rugosa e gli anelli del legno sulle teste
  const b = new THREE.CylinderGeometry(0.095, 0.1, 0.36, sg(40), 10, true), p = b.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (ridged(x * 16, y * 4, z * 16, 3) - 0.5) * 0.12; p.setXYZ(i, x * k, y, z * k); } b.computeVertexNormals();
  const L = [[b.rotateZ(Math.PI / 2), 0x5a3a20]]; for (const s of [-1, 1]) [0.093, 0.068, 0.045, 0.022].forEach((r, k) => L.push([new THREE.CylinderGeometry(r, r, 0.004, sg(32)).rotateZ(Math.PI / 2).translate(s * (0.18 + k * 0.0015), 0, 0), k % 2 ? 0xb98a50 : 0xdcb880]));
  if (tag) { L.push([new THREE.TorusGeometry(0.101, 0.012, 8, sg(40)).rotateY(Math.PI / 2), 0xb01a22]); for (const q of [-1, 1]) L.push([new THREE.TorusGeometry(0.034, 0.01, 8, sg(20)).scale(1, 0.7, 0.8).rotateZ(q * 0.5).translate(q * 0.032, 0.125, 0), 0xb01a22]); L.push([new THREE.SphereGeometry(0.016, 12, 8).translate(0, 0.108, 0), 0xb01a22]); }
  return tinted(L).translate(0, 0.1, 0);
}
// cavallino a dondolo: corpo e testa separati, così la testa può saltare sulla molla
const HNECK = new V3(0.085, 0.215, 0);
function horseBody() {
  const R = 0xa8121c, G = 0xd9a441, L = []; const tube = (P, r0, r1, c, s = 16) => L.push([taperTube(P.map(p => new V3(...p)), r0, r1, s, sg(12)), c]);
  L.push([new THREE.CapsuleGeometry(0.058, 0.12, sg(12), sg(24)).rotateZ(Math.PI / 2).translate(0, 0.185, 0), R]);
  for (const z of [-0.036, 0.036]) { tube([[0.07, 0.17, z], [0.1, 0.11, z * 1.25], [0.115, 0.045, z * 1.5]], 0.024, 0.014, R); tube([[-0.07, 0.17, z], [-0.095, 0.11, z * 1.25], [-0.115, 0.045, z * 1.5]], 0.028, 0.014, R); for (const x of [0.115, -0.115]) L.push([new THREE.CylinderGeometry(0.017, 0.02, 0.022, sg(14)).translate(x, 0.043, z * 1.5), G]); }
  for (const z of [-0.058, 0.058]) { const P = []; for (let k = 0; k <= 12; k++) { const u = k / 6 - 1; P.push(new V3(u * 0.21, 0.013 + u * u * 0.05, z)); } L.push([taperTube(P, 0.0135, 0.0135, 28, 8), G]); }
  for (const x of [-0.1, 0.1]) L.push([new THREE.CylinderGeometry(0.008, 0.008, 0.116, 8).rotateX(Math.PI / 2).translate(x, 0.028, 0), G]);
  L.push([rbox(0.1, 0.022, 0.1, 0.01).translate(-0.01, 0.246, 0), 0x17552c], [rbox(0.03, 0.045, 0.09, 0.012).translate(-0.06, 0.262, 0), 0x17552c], [new THREE.TorusGeometry(0.0595, 0.006, 8, sg(32)).rotateY(Math.PI / 2).translate(-0.01, 0.185, 0), G]);
  tube([[-0.115, 0.2, 0], [-0.165, 0.2, 0], [-0.185, 0.13, 0], [-0.175, 0.085, 0]], 0.02, 0.008, 0xf0e2c0);
  return tinted(L);
}
function horseHead() { // origine alla base del collo
  const R = 0xa8121c, G = 0xd9a441, C = 0xf0e2c0, L = []; L.push([taperTube([new V3(-0.015, -0.03, 0), new V3(0.025, 0.05, 0), new V3(0.05, 0.105, 0)], 0.045, 0.031, 18, sg(16)), R], [new THREE.CapsuleGeometry(0.029, 0.062, sg(10), sg(18)).rotateZ(1.05).translate(0.082, 0.098, 0), R], [new THREE.SphereGeometry(0.0285, sg(16), sg(12)).translate(0.118, 0.076, 0), C]);
  for (const q of [-1, 1]) L.push([new THREE.ConeGeometry(0.012, 0.038, 10).rotateX(q * 0.25).translate(0.043, 0.152, q * 0.018), R], [new THREE.SphereGeometry(0.0075, 12, 8).translate(0.082, 0.118, q * 0.0265), 0x0a0a0a], [new THREE.SphereGeometry(0.0042, 8, 6).translate(0.138, 0.078, q * 0.013), 0x3a1a12]);
  for (let k = 0; k < 6; k++) { const u = k / 5; L.push([new THREE.SphereGeometry(0.021 - 0.005 * Math.abs(u - 0.4), sg(12), sg(9)).translate(lerp(-0.045, 0.042, u), lerp(0.02, 0.15, u), 0), C]); }
  L.push([new THREE.TorusGeometry(0.031, 0.0045, 6, sg(28)).rotateY(Math.PI / 2 - 0.5).translate(0.094, 0.092, 0), G], [new THREE.TorusGeometry(0.0445, 0.006, 6, sg(28)).rotateX(Math.PI / 2).rotateZ(-0.5).translate(0.008, 0.015, 0), G]); return tinted(L);
}
function sweetsGeo() { const L = [], cols = [0xb01a22, 0xe8b84a, 0x1f7a3a, 0xf0e2c0, 0x2a5a9a, 0xd8602a]; srand(8); for (let k = 0; k < sg(54); k++) { const x = srr(-0.18, 0.18), z = srr(-0.13, 0.13), y = srr(-0.015, 0.02), c = cols[k % 6], a = srr(0, TAU); L.push([new THREE.SphereGeometry(0.02, 9, 7).translate(x, y, z), c]); for (const q of [-1, 1]) L.push([new THREE.ConeGeometry(0.013, 0.02, 7).rotateZ(q * Math.PI / 2).translate(q * 0.026, 0, 0).rotateY(a).translate(x, y, z), c]); } L.push([new THREE.BoxGeometry(0.41, 0.02, 0.31).translate(0, -0.03, 0), 0x6b2a1a]); return tinted(L); }
const DONO = { w: 0.46, d: 0.36, h: 0.13, H: 0.43 };
const paperTex = canvasTex(512, 512, (g, w) => { g.fillStyle = '#efe3c8'; g.fillRect(0, 0, w, w); srand(5); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = (i + (j % 2) * 0.5 + 0.25) * w / 4 % w, y = (j + 0.5) * w / 4; g.save(); g.translate(x, y); g.strokeStyle = (i + j) % 2 ? '#c08a30' : '#a3202a'; g.lineWidth = 5; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 34); g.moveTo(-9, 22); g.lineTo(0, 14); g.lineTo(9, 22); g.stroke(); } g.restore(); } });
const PAPER_M = new THREE.MeshPhysicalMaterial({ map: paperTex, roughness: 0.5, clearcoat: 0.25 });
const RIB_COL = [RIBBONS[1], RIBBONS[3]];
// nastro con il fiocco, della misura del pacco
function ribbonGeo() { const { w, d, H } = DONO, L = [rbox(0.055, H + 0.006, d + 0.008, 0.004), rbox(w + 0.008, H + 0.006, 0.055, 0.004)].map(g => g.translate(0, H / 2, 0)); for (const q of [-1, 1]) { L.push(new THREE.TorusGeometry(0.058, 0.017, 10, 28).scale(1.15, 0.8, 1.5).rotateZ(q * 0.55).translate(q * 0.06, H + 0.045, 0)); L.push(taperTube([new V3(0, H + 0.02, 0.01), new V3(q * 0.05, H + 0.03, 0.05), new V3(q * 0.09, H + 0.008, 0.1)], 0.018, 0.013, 14, 8)); } L.push(new THREE.SphereGeometry(0.027, 16, 12).translate(0, H + 0.03, 0)); return mergeGeometries(L.map(g => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; })); }
// simboli delle etichette: 0 = stella, 1 = cuore
function drawSymbol(g, v, x, y, r) { g.save(); g.translate(x, y); g.beginPath(); if (!v) { for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fillStyle = '#e0a020'; } else { g.moveTo(0, r * 0.85); g.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.75, -r * 1.15, 0, -r * 0.4); g.bezierCurveTo(r * 0.75, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.85); g.fillStyle = '#c01a28'; } g.fill(); g.lineWidth = r * 0.08; g.strokeStyle = '#5a1a10'; g.stroke(); g.restore(); }
const TAG_TEX = [0, 1].map(v => canvasTex(512, 320, (g, w, h) => { g.fillStyle = '#fbf4e0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#a3141d'; g.lineWidth = 14; g.strokeRect(14, 14, w - 28, h - 28); drawSymbol(g, v, 128, h / 2, 78); g.fillStyle = '#1d2f6a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 40px ${ROUNDF}`; g.fillText('per', 352, 104); g.font = `900 92px ${ROUNDF}`; g.fillText('Giulia', 352, 190); }));
const dono = {
  build(parent) {
    const g = this.g = new THREE.Group(); g.userData.dynamic = true; parent.add(g); this.v = {}; const add = (geo, m) => { const o = new THREE.Mesh(geo, m); g.add(o); o.castShadow = o.receiveShadow = true; o.raycast = () => {}; return o; };
    this.log = add(logGeo(true), LOG_MAT); const H = this.horse = new THREE.Group(); g.add(H); this.body = new THREE.Mesh(horseBody(), TOY_MAT); this.head = new THREE.Group(); this.head.position.copy(HNECK); this.head.add(new THREE.Mesh(horseHead(), TOY_MAT)); H.add(this.body, this.head);
    { const P = []; for (let k = 0; k <= 70; k++) { const a = k / 70 * TAU * 5; P.push(new V3(Math.cos(a) * 0.022, k / 70, Math.sin(a) * 0.022)); } this.spring = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 110, 0.0045, 6), MAT.silver); this.spring.position.copy(HNECK); H.add(this.spring); }
    { const L = []; srand(21); for (const [x, y, z, r] of [[0.02, 0.215, 0.05, 0.03], [-0.05, 0.19, 0.055, 0.022], [0.07, 0.17, 0.05, 0.02], [-0.03, 0.17, -0.056, 0.03], [0.05, 0.2, -0.052, 0.024], [0.0, 0.244, 0.02, 0.026], [-0.1, 0.09, 0.05, 0.018], [0.105, 0.08, 0.052, 0.018]]) { L.push([fluffy(r, 0.4, 3, 14, 10, r * 100).scale(1.25, 1, 0.5).translate(x, y, z), 0x2e1c0e]); L.push([new THREE.SphereGeometry(r * 0.35, 8, 6).translate(x + srr(-0.03, 0.03), y - r * 1.1, z), 0x3a2414]); } this.mud = new THREE.Mesh(tinted(L), std(0xffffff, 0.75)); this.mud.material.vertexColors = true; H.add(this.mud); const h = new THREE.Mesh(tinted([[new THREE.SphereGeometry(0.018, 12, 9).scale(1.2, 1, 0.5).translate(0.07, 0.09, 0.028), 0x2e1c0e], [new THREE.SphereGeometry(0.014, 12, 9).scale(1.2, 1, 0.5).translate(0.1, 0.1, -0.026), 0x2e1c0e]]), this.mud.material); this.mudH = h; this.head.add(h); }
    const { w, d, h, H: HH } = DONO, wall = (a, b, c, x, y, z) => { const q = rbox(a, b, c, 0.004); q.translate(x, y, z); return q; }; this.box = add(mergeGeometries([wall(w, 0.012, d, 0, 0.006, 0), wall(w, h, 0.012, 0, h / 2, d / 2 - 0.006), wall(w, h, 0.012, 0, h / 2, -d / 2 + 0.006), wall(0.012, h, d, w / 2 - 0.006, h / 2, 0), wall(0.012, h, d, -w / 2 + 0.006, h / 2, 0)]), PAPER_M);
    this.sweets = add(sweetsGeo(), TOY_MAT); this.lid = add(rbox(w + 0.004, HH, d + 0.004, 0.01), PAPER_M); this.rib = add(ribbonGeo(), RIB_COL[0]);
    { const L = [[], []]; srand(33); for (let k = 0; k < 6; k++) { const P = [], f = srr(0, TAU), r = srr(1.4, 2.6); for (let j = 0; j < 9; j++) { const a = f + j * r; P.push(new V3(Math.cos(a) * srr(0.15, 0.31), srr(0.04, 0.42), Math.sin(a) * srr(0.14, 0.27))); } const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), 90, 0.012, 6, true); L[k % 2].push(t); } this.tangle = new THREE.Group(); L.forEach((l, k) => this.tangle.add(new THREE.Mesh(mergeGeometries(l), RIB_COL[k]))); g.add(this.tangle); }
    this.tag = add(new THREE.PlaneGeometry(0.17, 0.106), new THREE.MeshStandardMaterial({ map: TAG_TEX[0], roughness: 0.7, side: THREE.DoubleSide })); this.tag.position.set(0.11, 0.17, d / 2 + 0.012); this.tag.rotation.z = -0.08; this.color = 0; this.sym = 0; this.stage(0); this.mode = 'via'; g.visible = false;
  },
  // com'è il regalo quando entra nella macchina n
  stage(n) { this.show({ log: n < 2 ? 1 : 0, horse: n >= 2 ? 1 : 0, box: n >= 3 ? 1 : 0, sweets: n >= 4 ? 1 : 0, broken: 0, mud: 0, lid: n >= 6 ? 1 : 0, bow: n >= 6 ? 1 : 0, tangle: 0, tag: n >= 7 ? 1 : 0 }); },
  show(o) {
    const v = Object.assign(this.v, o), S = (m, k) => { m.visible = k > 0.02; m.scale.setScalar(Math.max(0.001, k)); }; S(this.log, v.log); S(this.horse, v.horse); S(this.box, v.box); S(this.tangle, v.tangle); this.horse.position.y = 0.02 * v.box;
    this.sweets.visible = v.sweets > 0.02; this.sweets.position.y = 0.045 + 0.055 * v.sweets; const covered = v.lid > 0.97; this.horse.visible = v.horse > 0.02 && !covered; if (covered) this.sweets.visible = false;
    this.lid.visible = v.lid > 0.02; this.lid.position.y = DONO.H / 2 + (1 - v.lid) * 0.62; const b = v.bow; this.rib.visible = b > 0.03; this.rib.scale.set(1, Math.max(0.01, b), 1); this.rib.material = RIB_COL[this.color];
    this.spring.visible = v.broken > 0.03; const k = v.broken; this.head.position.set(HNECK.x + 0.012 * k, HNECK.y + 0.1 * k, HNECK.z); this.spring.scale.set(1, 0.105 * k + 0.001, 1); this.mud.visible = this.mudH.visible = v.mud > 0.03; this.mud.scale.setScalar(1); this.mudH.scale.setScalar(Math.max(0.01, v.mud));
    this.tag.visible = v.tag > 0.02; this.tag.scale.setScalar(Math.max(0.01, v.tag)); this.tag.material.map = TAG_TEX[this.sym];
  },
  hide() { this.mode = 'via'; this.g.visible = false; },
  // dalla cinghia dentro la macchina, dalla macchina alla cinghia
  enter(st) { this.st = st; this.mode = 'entra'; this.k = 0; this.stage(st.idx); this.g.visible = true; this.a = stAng(st.idx) + (st.idx ? 0.42 : 0); if (!st.idx) this.mode = 'dentro'; },
  leave() { if (this.mode !== 'dentro') return; this.mode = 'esce'; this.k = 0; this.from = this.g.position.clone(); this.fs = this.g.scale.x; this.a = stAng(this.st.idx) - 0.02; synth.play('whoosh', 0.4, 1, this.g.position); },
  update(dt, t) {
    if (this.mode === 'via' || !this.g.visible) return; const st = this.st, g = this.g, home = o => { const h = st.hold; st.frame.localToWorld(o.copy(h.p)); return h; };
    if (this.mode === 'dentro') { const h = home(g.position); g.rotation.set(h.rx || 0, st.yaw + (h.ry || 0), h.rz || 0); g.scale.setScalar(h.s || 1); return; }
    if (this.mode === 'entra') { this.k += dt; const T = 1.7, a1 = stAng(st.idx); if (this.k < T) { const a = lerp(a1 + 0.42, a1, smooth(this.k / T)); beltPos(a, 0.02, g.position); g.rotation.set(0, a, 0); g.scale.setScalar(1); } else { const u = Math.min(1, (this.k - T) / 0.8), k = smooth(u), h = home(_v4); beltPos(a1, 0.02, _v5); g.position.lerpVectors(_v5, _v4, k); g.position.y += Math.sin(u * Math.PI) * 0.75; g.rotation.set(0, st.yaw + (h.ry || 0) * k, 0); g.scale.setScalar(lerp(1, h.s || 1, k)); if (u >= 1) { this.mode = 'dentro'; synth.play('tonfo', 0.5, 1.2, g.position); sparkBurst(g.position.clone(), 8); } } return; }
    if (this.mode === 'esce') { this.k += dt; const u = Math.min(1, this.k / 0.9), k = smooth(u); beltPos(this.a, 0.02, _v4); if (u < 1) { g.position.lerpVectors(this.from, _v4, k); g.position.y += Math.sin(u * Math.PI) * 0.7; g.scale.setScalar(lerp(this.fs, 1, k)); } else { if (this.st.idx === 6 && this.a < BELT.a1 + 0.05) { const q = Math.min(1, (this.k2 = (this.k2 || 0) + dt) / 0.7); beltPos(this.a, 0, g.position); g.position.y += Math.sin(q * Math.PI) * 0.4 - q * 0.35; g.scale.setScalar(1 - 0.6 * q); if (q >= 1) { this.k2 = 0; this.hide(); } return; } this.a -= dt * 0.11; g.position.copy(_v4); g.scale.setScalar(1); } g.rotation.set(0, this.a, 0); }
  }
};
function buildMainBelt(G) {
  const { r, w, y, a0, a1 } = BELT, len = a0 - a1, seg = 120;
  // arco a sezione rettangolare: (r interno, r esterno, y basso, y alto)
  const arc = (ri, ro, yb, yt, uvN) => { const pos = [], uv = [], ix = []; for (let k = 0; k <= seg; k++) { const a = a0 - len * k / seg, s = Math.sin(a), c = Math.cos(a); for (const [q, h, v] of [[ri, yt, 0], [ro, yt, 1], [ro, yt, 0], [ro, yb, 1], [ro, yb, 0], [ri, yb, 1], [ri, yb, 0], [ri, yt, 1]]) { pos.push(s * q, h, -40 + c * q); uv.push(k / seg * uvN, v); } } for (let k = 0; k < seg; k++) for (let j = 0; j < 4; j++) { const a = k * 8 + j * 2, b = a + 1, c = a + 8, d = a + 9; ix.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
  const beltT = canvasTex(256, 256, (g, W) => { g.fillStyle = '#2c2622'; g.fillRect(0, 0, W, W); for (let k = 0; k < 4; k++) { g.fillStyle = '#191512'; g.fillRect(k * 64, 0, 7, W); g.fillStyle = '#4a4038'; g.fillRect(k * 64 + 7, 0, 3, W); } g.fillStyle = '#c08a30'; g.fillRect(0, 14, W, 8); g.fillRect(0, W - 22, W, 8); }); beltT.wrapS = beltT.wrapT = THREE.RepeatWrapping; BELT.tex = beltT; BELT.mat = new THREE.MeshStandardMaterial({ map: beltT, roughness: 0.8 });
  addMesh(G, arc(r - w / 2, r + w / 2, y - 0.05, y, len * r / 0.5), BELT.mat); for (const s of [-1, 1]) { const q = r + s * (w / 2 + 0.035); addMesh(G, arc(q - 0.035, q + 0.035, y - 0.14, y + 0.035, 1), MAT.red); addMesh(G, arc(q - 0.04, q + 0.04, y + 0.037, y + 0.05, 1), MAT.gold); }
  for (const a of [a0, a1]) { const p = beltPos(a, -0.055); addMesh(G, new THREE.CylinderGeometry(0.055, 0.055, w, 24), MAT.brass, p.x, p.y, p.z, Math.PI / 2, 0, 0).rotation.set(Math.PI / 2, 0, -(a + Math.PI / 2) + Math.PI / 2); }
  const lights = [], n = 15; for (let k = 0; k <= n; k++) { const a = a0 - 0.05 - (len - 0.1) * k / n; for (const s of [-1, 1]) { const q = r + s * 0.24; addMesh(G, new THREE.CylinderGeometry(0.026, 0.03, y - 0.1, 14, 14), MAT.candy, Math.sin(a) * q, (y - 0.1) / 2, -40 + Math.cos(a) * q); } const c = beltPos(a); addStaticBox(c.x, y / 2, c.z, w / 2 + 0.05, y / 2, len * r / n / 2, a); NAV.factory.push({ obb: true, cx: c.x, cz: c.z, hx: w / 2 + 0.05, hz: len * r / n / 2, yaw: a }); }
  for (let k = 0; k < 130; k++) { const a = a0 - len * (k + 0.5) / 130, q = r + w / 2 + 0.078; lights.push([Math.sin(a) * q, y - 0.05, -40 + Math.cos(a) * q]); } G.add(bulbs(lights, 0.012, [0xffb45a, 0xffc070]));
  // il sacco di Babbo Natale in fondo al nastro
  { const p = beltPos(a1 - 0.075), s = latheS([[0.001, 0], [0.36, 0.01], [0.43, 0.25], [0.34, 0.55], [0.36, 0.66], [0.33, 0.62], [0.3, 0.55], [0.36, 0.25], [0.001, 0.2]], 64, 70); crease(s, 0.05, 4, 6); const m = MAT.velvetRed.clone(); m.userData = {}; patch(m, MAT.velvetRed.userData.fx); m.side = THREE.DoubleSide; addMesh(G, s, m, p.x, 0, p.z); addMesh(G, new THREE.TorusGeometry(0.345, 0.018, 10, 56), MAT.gold, p.x, 0.56, p.z, Math.PI / 2); NAV.factory.push({ obb: true, cx: p.x, cz: p.z, hx: 0.4, hz: 0.4, yaw: 0 }); addStaticBox(p.x, 0.3, p.z, 0.36, 0.3, 0.36); }
  // gli altri regali in lavorazione: ceppi, cavallini, scatole aperte, pacchi finiti
  const N = BELT.n = 18, hb = horseBody(), hh = horseHead().translate(HNECK.x, HNECK.y, 0), horse = mergeGeometries([hb, hh]), tray = tinted([[rbox(0.46, 0.13, 0.36, 0.006).translate(0, 0.065, 0), 0x17552c]]), open = mergeGeometries([horse.clone().translate(0, 0.05, 0), tray]), pack = tinted([[rbox(0.42, 0.34, 0.34, 0.01).translate(0, 0.17, 0), 0x22406f], [rbox(0.06, 0.345, 0.346, 0.004).translate(0, 0.17, 0), 0xd9a441], [rbox(0.426, 0.345, 0.06, 0.004).translate(0, 0.17, 0), 0xd9a441], [new THREE.SphereGeometry(0.035, 12, 8).translate(0, 0.36, 0), 0xd9a441], ...[-1, 1].map(q => [new THREE.TorusGeometry(0.05, 0.016, 8, 18).rotateZ(q * 0.5).translate(q * 0.05, 0.37, 0), 0xd9a441])]);
  BELT.kinds = [[logGeo(false), LOG_MAT], [horse, TOY_MAT], [open, TOY_MAT], [pack, TOY_MAT]].map(([g, m]) => { const o = new THREE.InstancedMesh(g, m, N); o.userData.dynamic = true; o.frustumCulled = false; o.raycast = () => {}; G.add(o); return o; }); BELT.items = Array.from({ length: N }, (_, k) => ({ u: (k + 0.5) / N })); moveBelt(0);
  dono.build(G);
}
const _bm = new THREE.Matrix4(), _bq = new Q(), _be = new THREE.Euler(), _bs = new V3();
function moveBelt(dt) {
  const { a0, a1 } = BELT, len = a0 - a1, w = -dt * BELT.v * 0.11; BELT.t += w; if (BELT.tex) BELT.tex.offset.x += w * BELT.r / 0.5; const B = [stAng(1), stAng(3), stAng(5)], cnt = [0, 0, 0, 0];
  for (const it of BELT.items) { it.u = (it.u - w / len) % 1; const a = a0 - len * it.u, d = dono.mode === 'esce' || dono.mode === 'entra' ? Math.abs(a - dono.a) : 9, k = a > B[0] ? 0 : a > B[1] ? 1 : a > B[2] ? 2 : 3, near = Math.min(...B.map(b => Math.abs(a - b))), s = Math.max(0.001, Math.min(1, near / 0.05, it.u / 0.015, (1 - it.u) / 0.015)) * (d < 0.1 ? 0.001 : 1); beltPos(a, 0, _v1); _bm.compose(_v1, _bq.setFromEuler(_be.set(0, a, 0)), _bs.setScalar(s)); BELT.kinds[k].setMatrixAt(cnt[k]++, _bm); }
  BELT.kinds.forEach((o, k) => { o.count = cnt[k]; o.instanceMatrix.needsUpdate = true; });
}
function updateBelt(dt, t) { if (game.area !== 'factory') return; const on = tree.lit > 0 || game.phase === 'lab'; BELT.v += ((on ? 1 : 0) - BELT.v) * (1 - Math.exp(-dt * 1.2)); moveBelt(dt); dono.update(dt, t); }
/* ---------------------------------------------------------
   IN CORTILE: è il giocatore a mettere il regalo nel sacco
   --------------------------------------------------------- */
const consegna = {
  P: poseLook0(-6.3, 6.4, 27.6), on: false, done: false,
  build() {
    const g = this.g = new THREE.Group(), K0 = this.crate = new THREE.Group(); g.userData.dynamic = true; g.visible = false; scene.add(g); g.add(K0); K0.rotation.y = this.P.a; this.c = this.at(24, 0.62); this.s = this.at(66, 0.64);
    addMesh(K0, rbox(0.52, 0.66, 0.42, 0.012), MAT.darkWood, 0, 0.33, 0); for (const y of [0.12, 0.33, 0.54]) addMesh(K0, rbox(0.55, 0.09, 0.45, 0.012), MAT.wood, 0, y, 0); addMesh(K0, rbox(0.57, 0.04, 0.47, 0.018), MAT.snow, 0, 0.67, 0); this.body = addStaticBox(this.c.x, 0.345, this.c.z, 0.28, 0.345, 0.23, this.P.a);
    const G2 = latheS([[0.001, 0], [0.25, 0.01], [0.3, 0.22], [0.26, 0.48], [0.29, 0.62], [0.27, 0.6], [0.23, 0.48], [0.25, 0.22], [0.001, 0.16]], 64, 70); crease(G2, 0.04, 5, 8); const m = MAT.velvetRed.clone(); m.userData = {}; patch(m, MAT.velvetRed.userData.fx); m.side = THREE.DoubleSide; this.sack = new THREE.Group(); g.add(this.sack); addMesh(this.sack, G2, m); addMesh(this.sack, new THREE.TorusGeometry(0.255, 0.014, 10, 48), MAT.gold, 0, 0.5, 0, Math.PI / 2);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.soft, color: 0xffd070, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); this.halo.raycast = () => {}; this.halo.position.y = 0.66; this.halo.scale.setScalar(0.8); this.sack.add(this.halo);
    // il pacco finito, in versione da tenere in mano
    const S = 0.62, K = () => { const q = new THREE.Group(), w = new THREE.Group(); w.scale.setScalar(S); w.position.y = -DONO.H * S / 2; q.add(w); for (const o of [dono.lid, dono.rib, dono.tag]) { const c2 = new THREE.Mesh(o.geometry, o === dono.tag ? dono.tag.material : o.material); c2.position.copy(o === dono.lid ? new V3(0, DONO.H / 2, 0) : o.position); c2.rotation.copy(o.rotation); w.add(c2); if (o === dono.rib) this.ribs.push(c2); } return q; }; this.ribs = [];
    this.p = new Prop({ name: 'Regalo di Giulia', noPush: true, mesh: K(), half: [DONO.w * S / 2, DONO.H * S / 2, DONO.d * S / 2], mass: 0.3, sound: 'paper', area: 'yard', respawn: 2.5, hidden: true, home: { pos: new V3(this.c.x, 0.69 + DONO.H * S / 2 + 0.004, this.c.z), quat: new Q().setFromEuler(new THREE.Euler(0, this.P.a, 0)) } }); this.p.onClick = () => this.finish();
    this.onSleigh = K(); this.onSleigh.position.set(0, 1.42, -0.85); this.onSleigh.visible = false; team.sleigh.add(this.onSleigh);
  },
  at(deg, r) { const a = (27.6 + deg) * Math.PI / 180; return new V3(-6.3 + Math.sin(a) * r, 0, 6.4 + Math.cos(a) * r); },
  // nel visore tutto a portata di mano; sul PC un po' più avanti, così si vede sullo schermo
  arm() { const vr = renderer.xr.isPresenting; this.c.copy(this.at(vr ? 24 : 16, vr ? 0.62 : 1.45)); this.s.copy(this.at(vr ? 66 : 40, vr ? 0.64 : 1.6)); this.crate.position.copy(this.c); this.sack.position.copy(this.s); const b = this.body.body || this.body; b.position.x = this.c.x; b.position.z = this.c.z; if (b.updateAABB) b.updateAABB(); this.p.home.pos.x = this.c.x; this.p.home.pos.z = this.c.z; this.g.visible = true; this.sack.visible = this.crate.visible = true; this.on = false; this.done = false; this.onSleigh.visible = false; this.ribs.forEach(r => { r.material = RIB_COL[dono.color]; }); this.p.hide(false); this.p.respawnHome(false); },
  start() { this.on = true; this.gt = 0; this.look(0.42, -0.4); },
  look(yaw, pit) { if (renderer.xr.isPresenting) return; const f = camera.getWorldDirection(new V3()), y0 = Math.atan2(f.x, f.z), p0 = Math.asin(f.y), y1 = 27.6 * Math.PI / 180 + yaw; tween(0.9, u => { const k = smooth(u), y = lerp(y0, y1, k), p = lerp(p0, pit, k), w = headPos(new V3()); controls.target.copy(rig.worldToLocal(new V3(w.x + Math.sin(y) * Math.cos(p) * 0.05, w.y + Math.sin(p) * 0.05, w.z + Math.cos(y) * Math.cos(p) * 0.05))); }); },
  off() { this.g.visible = false; this.on = false; this.p.hide(true); },
  finish() {
    if (!this.on || this.done) return; this.done = true; this.look(0, 0.06); const p = this.p; if (p.holder) { p.holder.held = null; p.holder = null; } p.hide(true); const a = this.s.clone().setY(0.7), b = team.sleigh.localToWorld(new V3(0, 1.42, -0.85)); synth.play('tonfo', 0.8, 1, a); synth.play('jingle', 0.5, 1, a); sparkBurst(a, 22);
    later(0.7, () => { this.sack.visible = this.crate.visible = false; synth.play('magic', 0.6, 1.1, a); tween(1.5, u => { const k = smooth(u); _v4.lerpVectors(a, b, k); _v4.y += Math.sin(k * Math.PI) * 1.4; for (let j = 0; j < 3; j++) bursts.spawn(_v4, new V3(rnd(-0.3, 0.3), rnd(-0.1, 0.3), rnd(-0.3, 0.3)), 0xffd890, 0.4, 0.1, 0.9); }, () => { this.onSleigh.visible = true; sparkBurst(b, 26); synth.play('ding', 0.6, 1, b); elves.forEach((e, k) => later(k * 0.1, () => e.setMode('cheer', 2.4))); }); });
  },
  update(dt, t) { if (!this.g || !this.g.visible) return; this.halo.material.opacity = this.on && !this.done ? 0.3 + 0.2 * Math.sin(t * 4) : 0; if (!this.on || this.done) return; const b = this.p.body.position, d = Math.hypot(b.x - this.s.x, b.z - this.s.z); if ((this.p.state === 'free' || this.p.state === 'held') && d < 0.24 && b.y > 0.3 && b.y < (this.p.state === 'held' ? 0.82 : 1.1)) this.finish(); }
};
function poseLook0(x, z, deg) { return { x, z, a: deg * Math.PI / 180 + Math.PI }; }
