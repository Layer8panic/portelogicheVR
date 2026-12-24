'use strict';
/* =========================================================
   PERSONAGGI: Babbo Natale ed elfi (stile fiabesco, scheletro animato)
   ========================================================= */
const skinMat = (c, vc = false) => patch(new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.52, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffb090), clearcoat: 0.12, clearcoatRoughness: 0.45, vertexColors: vc }), { detail: TEX.d_skin, ds: [7, 4], dc: 0.3, dn: 0.4, skin: true });
const SKIN_C = { santa: 0xe0a07e, elf: [0xe8b08c, 0xd29468, 0xb06e42, 0x6e3e22] };
const SKIN_SANTA = skinMat(SKIN_C.santa), SKIN_SANTA_F = skinMat(SKIN_C.santa, true), SKINS = SKIN_C.elf.map(c => skinMat(c)), SKINS_F = SKIN_C.elf.map(c => skinMat(c, true));
// testa modellata: una sfera fitta spinta e tirata da "pollici" gaussiani, con il rossore dipinto sui vertici
function sculpt(R, sc, bumps, blush, W = 96, H = 72) {
  const g = new THREE.SphereGeometry(1, W, H), p = g.attributes.position, v = new V3(), n = new V3(), c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    n.fromBufferAttribute(p, i); v.set(n.x * R * sc[0], n.y * R * sc[1], n.z * R * sc[2]); let dx = 0, dy = 0, dz = 0;
    for (const [x, y, z, r, a, sy = 1, dir] of bumps) for (const s of x ? [-1, 1] : [1]) { const ex = v.x - s * x, ey = (v.y - y) / sy, ez = v.z - z, w = a * Math.exp(-(ex * ex + ey * ey + ez * ez) / (r * r)); if (dir) { dx += w * dir[0] * s; dy += w * dir[1]; dz += w * dir[2]; } else { dx += w * n.x * 0.5; dy += w * n.y * 0.5; dz += w * (0.5 * n.z + 0.5); } }
    const q = (fbm(v.x * 60, v.y * 60, v.z * 60, 3) - 0.5) * R * 0.008; let bl = 0; for (const [x, y, z, r, a] of blush) for (const s of x ? [-1, 1] : [1]) bl += a * Math.exp(-((v.x - s * x) ** 2 + (v.y - y) ** 2 + (v.z - z) ** 2) / (r * r)); bl += (fbm(v.x * 22, v.y * 22, v.z * 22, 3) - 0.5) * 0.25; bl = clamp(bl, 0, 1);
    p.setXYZ(i, v.x + dx + n.x * q, v.y + dy + n.y * q, v.z + dz + n.z * q); c[i * 3] = lerp(1, 0.98, bl); c[i * 3 + 1] = lerp(1, 0.56, bl); c[i * 3 + 2] = lerp(1, 0.5, bl);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
// occhio: iride fotografata sotto una cornea lucida
const EYES = new Map(), DEER_EYE = new THREE.MeshPhysicalMaterial({ color: 0x150b06, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.02 });
function eyeMat(iris) {
  if (EYES.has(iris)) return EYES.get(iris); const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.02 }); m.userData.iris = iris;
  m.onBeforeCompile = sh => { sh.uniforms.tI = { value: TEX.iris }; sh.uniforms.uI = { value: new THREE.Color(iris) }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vN0 = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vN0; uniform sampler2D tI; uniform vec3 uI;').replace('#include <map_fragment>', `{ vec3 n0 = normalize(vN0); float r = length(n0.xy) / 0.68; vec3 sc = mix(vec3(0.80, 0.77, 0.73), vec3(0.72, 0.42, 0.36), smoothstep(1.05, 1.75, r) * 0.55); float k = n0.z > 0.0 ? smoothstep(1.03, 0.94, r) : 0.0; vec3 tx = texture2D(tI, n0.xy / 1.36 + 0.5).rgb; vec3 ic = (uI * 1.5 + 0.03) * tx * 1.6; ic *= 0.55 + 0.7 * smoothstep(0.5, -0.6, n0.y); diffuseColor.rgb = mix(sc, ic, k); }`); };
  m.customProgramCacheKey = () => 'eye'; EYES.set(iris, m); return m;
}
function makeEye(parent, x, y, z, r, iris, lidMat) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const e = addMesh(g, new THREE.SphereGeometry(r, 32, 24), iris === 0x1a0e08 ? DEER_EYE : eyeMat(iris)); e.rotation.y = -Math.sign(x) * 0.03;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 32, 16, 0, TAU, 0, Math.PI / 2), lidMat); lid.userData.keep = true; g.add(lid);
  const low = new THREE.Mesh(new THREE.SphereGeometry(r * 1.07, 32, 10, 0, TAU, Math.PI * 0.74, Math.PI * 0.26), lidMat); low.rotation.x = 0.06; g.add(low);
  addMesh(g, new THREE.SphereGeometry(r * 0.13, 10, 8), EYE_GLINT, -r * 0.28, r * 0.335, r * 0.835).userData.keep = true;
  return lid;
}
const EYE_GLINT = new THREE.MeshBasicMaterial({ color: 0xfff4e0 });
/* La bocca: una linea che sorride e, quando si parla, si apre davvero, con denti e lingua.
   L'apertura è una forma sola che si deforma, da chiusa (0) a spalancata (1). */
const MOUTH_MAT = new THREE.MeshStandardMaterial({ roughness: 0.45, side: THREE.DoubleSide, map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#4a1012'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4ece0'; roundRect(g, w * 0.17, -20, w * 0.66, 20 + h * 0.3, 14); g.fill(); g.fillStyle = '#c8545c'; g.beginPath(); g.ellipse(w / 2, h * 1.02, w * 0.27, h * 0.4, 0, 0, TAU); g.fill(); }) }), LIP_MAT = std(0x7a2f26, 0.5);
function makeMouth(parent, y0, z0, w, curl, depth, face) {
  const N = 20, M = 6, T = x => curl * ((x / w) ** 2 - 0.55), Z = x => z0 - x * x / (2 * face), D = x => depth * Math.pow(Math.max(0, 1 - (x / w) ** 2), 0.7), pos = [], mo = [], uv = [], ix = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const x = (i / N * 2 - 1) * w * 0.97, t = j / M; pos.push(x, y0 + T(x), Z(x)); mo.push(0, -D(x) * t, -0.35 * D(x) * t); uv.push(i / N, 1 - t); if (i < N && j < M) { const k = j * (N + 1) + i; ix.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, k) => k % 3 === 2 ? 1 : 0), 3)); g.setIndex(ix); g.morphAttributes.position = [new THREE.Float32BufferAttribute(mo, 3)]; g.morphTargetsRelative = true;
  const lip = (low) => { const P = []; for (let k = 0; k <= 12; k++) { const x = (k / 6 - 1) * w; P.push(new V3(x, y0 + T(x), Z(x) + 0.0012)); } const q = taperTube(P, 0.0034, 0.0034, 26, 7), a = q.attributes.position, d = new Float32Array(a.count * 3); if (low) for (let i = 0; i < a.count; i++) { const e = D(clamp(a.getX(i), -w, w)); d[i * 3 + 1] = -e; d[i * 3 + 2] = -0.35 * e; } q.morphAttributes.position = [new THREE.BufferAttribute(d, 3)]; q.morphTargetsRelative = true; return q; };
  const up = new THREE.Mesh(lip(false), LIP_MAT), lo = new THREE.Mesh(lip(true), LIP_MAT), inn = new THREE.Mesh(g, MOUTH_MAT); for (const m of [up, lo, inn]) { m.userData.keep = true; m.raycast = () => {}; parent.add(m); } up.visible = true; for (const sx of [-1, 1]) addMesh(parent, new THREE.SphereGeometry(0.0046, 10, 8), LIP_MAT, sx * w, y0 + T(w), Z(w) + 0.0006);
  return k => { k = clamp(k, 0, 1); inn.visible = k > 0.03; inn.morphTargetInfluences[0] = lo.morphTargetInfluences[0] = k; };
}
// ciocca di capelli: sottile alla radice, piena al centro, a punta in fondo
function lock(P, r, seg = 14, rad = 8, root = 0.55) { const c = new THREE.CatmullRomCurve3(P.map(p => new V3(...p))), g = new THREE.TubeGeometry(c, IS_LITE ? Math.max(6, seg - 4) : seg, r, IS_LITE ? 6 : rad, false), a = g.attributes.position, S = g.parameters.tubularSegments, Rn = g.parameters.radialSegments, v = new V3(), q = new V3(); for (let i = 0; i <= S; i++) { const t = i / S, k = t < 0.45 ? lerp(root, 1, smooth(t / 0.45)) : Math.pow(Math.max(0, 1 - Math.pow((t - 0.45) / 0.55, 1.5)), 0.85) * 0.98 + 0.02; c.getPointAt(t, q); for (let j = 0; j <= Rn; j++) { const n = i * (Rn + 1) + j; v.fromBufferAttribute(a, n).sub(q).multiplyScalar(k).add(q); a.setXYZ(n, v.x, v.y, v.z); } } g.computeVertexNormals(); return g; }
const hairMat = c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.5, sheen: 0.45, sheenRoughness: 0.35, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.3), clearcoat: 0.3, clearcoatRoughness: 0.45 });
// calza a righe: la trama si misura in metri, così le righe sono tutte uguali
function stripeLimb(g) { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, Math.atan2(p.getZ(i), p.getX(i)) / TAU, p.getY(i) * 3.6 + 0.04); return g; }
// pieghe della stoffa: creste orizzontali irregolari, più fitte dove il tessuto si accartoccia
function crease(g, amp, fy = 26, fx = 7, where = null) { const p = g.attributes.position, n = g.attributes.normal, v = new V3(), m = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i); const k = (ridged(v.x * fx, v.y * fy, v.z * fx, 3) - 0.55) * amp * 2 * (where ? where(v) : 1); p.setXYZ(i, v.x + m.x * k, v.y + m.y * k * 0.3, v.z + m.z * k); } g.computeVertexNormals(); return g; }
// mano con dita vere, leggermente chiuse
function handOn(el, mat, side, y, s) {
  const g = new THREE.Group(); g.position.set(0, y, 0.004); g.scale.setScalar(s); addMesh(el, new THREE.SphereGeometry(0.5, 20, 14), mat, 0, y - 0.03 * s, 0.004, 0, 0, 0, 0.052 * s, 0.075 * s, 0.085 * s);
  for (let k = 0; k < 4; k++) { const z = 0.03 - k * 0.0185, L = [0.05, 0.056, 0.052, 0.04][k]; const t = taperTube([new V3(side * 0.004, -0.05, z), new V3(side * 0.006, -0.05 - L * 0.55, z * 1.08), new V3(-side * 0.012, -0.05 - L, z * 1.05)], 0.0112, 0.0088, 12, 10); addMesh(el, t, mat, 0, y, 0.004, 0, 0, 0, s); addMesh(el, new THREE.SphereGeometry(0.0089, 12, 10), mat, -side * 0.012 * s, y + (-0.05 - L) * s, 0.004 + z * 1.05 * s, 0, 0, 0, s); }
  addMesh(el, taperTube([new V3(0, -0.012, 0.034), new V3(-side * 0.012, -0.034, 0.058), new V3(-side * 0.02, -0.062, 0.062)], 0.0135, 0.0098, 12, 10), mat, 0, y, 0.004, 0, 0, 0, s); addMesh(el, new THREE.SphereGeometry(0.0099, 12, 10), mat, -side * 0.02 * s, y - 0.062 * s, 0.004 + 0.062 * s, 0, 0, 0, s);
}
// arto tornito: spalla e gomito tondi, larghezza che cambia lungo la manica. L'origine è l'articolazione in alto
function limb(r0, rm, r1, len, seg = 40, rings = 34) { const P = []; for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; P.push([Math.max(0.0005, r1 * Math.sin(a)), -len - r1 * Math.cos(a)]); } for (const [t, q] of [[0.75, lerp(rm, r1, 0.55)], [0.5, rm], [0.25, lerp(rm, r0, 0.55)]]) P.push([q, -len * t]); for (let k = 0; k <= 8; k++) { const a = k / 8 * Math.PI / 2; P.push([Math.max(0.0005, r0 * Math.cos(a)), r0 * Math.sin(a)]); } return latheS(P, IS_LITE ? Math.round(seg * 0.7) : seg, IS_LITE ? Math.round(rings * 0.8) : rings); }
function profileR(pts, y) { for (let i = 0; i < pts.length - 1; i++) { const [r0, y0] = pts[i], [r1, y1] = pts[i + 1]; if (y >= y0 && y <= y1) return lerp(r0, r1, (y - y0) / (y1 - y0 || 1)); } return pts[pts.length - 1][0]; }

// Fumetto dei dialoghi: carta chiara, testo grande e scuro, nome del personaggio in una
// targhetta colorata e una barra che mostra quanto manca. Resta fermo sopra
// la testa di chi parla, grande quanto basta per leggerlo da dove si trova chi gioca.
const BUBBLE_W = 1536, BUBBLE_H = 1024;
class Bubble {
  constructor() {
    this.c = mkCanvas(BUBBLE_W, BUBBLE_H); this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.sprite = new THREE.Group(); this.sprite.visible = false; this.sprite.userData.dynamic = true; scene.add(this.sprite);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    this.card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat); this.card.renderOrder = 990; this.card.raycast = () => {}; this.sprite.add(this.card);
    this.barMat = new THREE.MeshBasicMaterial({ color: 0xc8202c, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, toneMapped: false });
    this.bar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.barMat); this.bar.renderOrder = 991; this.bar.raycast = () => {}; this.sprite.add(this.bar);
    this.aspect = 2; this.pop = 1; this.frac = 1; this.an = new V3(); this.w = 1; this.go = false; this.off = 0; // off = quanto il fumetto sporge di lato rispetto a chi parla
  }
  set(name, text, color) {
    const g = this.g, W = BUBBLE_W, PAD = 78, TW = W - PAD * 2; g.clearRect(0, 0, W, BUBBLE_H);
    // misura del testo: carattere grande, al massimo 5 righe
    let fs = 94, lines; const wrap = () => { g.font = `800 ${fs}px ${FONT}`; const out = []; let line = ''; for (const w of String(text).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > TW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; };
    lines = wrap(); while (lines.length > 5 && fs > 60) { fs -= 6; lines = wrap(); }
    const lh = Math.round(fs * 1.2), top = 122, bodyH = Math.max(1, lines.length) * lh, cardH = top + bodyH + 96, H = cardH + 74;
    // ombra, carta, bordo colorato e codina verso chi parla
    g.fillStyle = 'rgba(0,0,0,0.28)'; roundRect(g, 22, 30, W - 36, cardH, 70); g.fill();
    g.fillStyle = '#fffdf6'; roundRect(g, 10, 14, W - 36, cardH, 70); g.fill(); g.lineWidth = 14; g.strokeStyle = color; g.stroke();
    const tx = W * (0.5 - this.off); g.beginPath(); g.moveTo(tx - 70, cardH + 6); g.lineTo(tx - 8, H - 4); g.lineTo(tx + 54, cardH + 6); g.closePath(); g.fillStyle = '#fffdf6'; g.fill(); g.stroke();
    g.fillStyle = '#fffdf6'; g.fillRect(tx - 62, cardH - 8, 110, 22);
    // targhetta col nome
    g.font = `900 64px ${ROUNDF}`; const nw = g.measureText(name).width + 90; g.fillStyle = color; roundRect(g, 54, 40, nw, 92, 46); g.fill();
    g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(name, 54 + 45, 88);
    // testo
    g.fillStyle = '#1d1410'; g.font = `800 ${fs}px ${FONT}`; g.textBaseline = 'top';
    lines.forEach((l, k) => g.fillText(l, PAD, top + 40 + k * lh));
    // si usa solo la parte di tela occupata
    const v = H / BUBBLE_H; this.tex.repeat.set(1, v); this.tex.offset.set(0, 1 - v); this.tex.needsUpdate = true;
    this.aspect = W / H; this.barFrac = (cardH - 26) / H; this.barMat.color.set(color); this.pop = 0; this.frac = 1;
  }
  // Il fumetto sta fermo sopra chi parla: non segue lo sguardo e non balla con la testa. Si sposta solo
  // se il personaggio cammina. Sullo schermo, se chi parla è fuori dall'inquadratura, si appoggia al bordo.
  place(pos, eye, dt, frac) {
    const S = this.sprite, vr = renderer.xr.isPresenting, new_ = this.pop < 0.01; if (!eye) return;
    if (new_) { this.an.copy(pos); this.go = false; } else { const q = this.an.distanceTo(pos); if (q > 0.24) this.go = true; if (this.go) { this.an.lerp(pos, 1 - Math.exp(-dt * 5)); if (q < 0.05) this.go = false; } }
    const dx = this.an.x - eye.x, dz = this.an.z - eye.z, d = Math.hypot(dx, dz) || 1; let a = Math.atan2(dx, dz), x = this.an.x, z = this.an.z;
    if (new_) this.w = clamp(0.5 * d, 0.85, 1.75);
    let w = this.w; const hx = vr ? 1 : Math.tan(camera.fov * Math.PI / 360) * camera.aspect; if (!vr) w = Math.min(w, 1.7 * d * hx); const h = w / this.aspect; let y = this.an.y + h / 2, top = eye.y + 0.44 * d;
    if (!vr) { const fw = camera.getWorldDirection(_v7), af = Math.atan2(fw.x, fw.z), lim = Math.max(0, Math.atan(hx) - Math.atan(w / 2 / d) - 0.02); let dl = a - af; dl = Math.atan2(Math.sin(dl), Math.cos(dl)); if (Math.abs(dl) > lim) { a = af + clamp(dl, -lim, lim); x = eye.x + Math.sin(a) * d; z = eye.z + Math.cos(a) * d; } const pit = Math.asin(clamp(fw.y, -1, 1)), vf = camera.fov * Math.PI / 360; top = eye.y + Math.tan(clamp(pit + vf - 0.05, -1.2, 1.2)) * d; y = Math.max(y, eye.y + Math.tan(clamp(pit - vf + 0.08, -1.2, 1.2)) * d + h / 2); }
    y = Math.min(y, top - h / 2); const so = this.off * w; S.position.set(x - Math.cos(a) * so, y, z + Math.sin(a) * so); S.rotation.set(0, a + Math.PI, 0);
    this.pop = Math.min(1, this.pop + dt * 7); const k = 0.9 + 0.1 * easeOutBack(this.pop); this.card.scale.set(w * k, h * k, 1); this.mat.opacity = this.pop;
    this.frac += (frac - this.frac) * Math.min(1, dt * 8); const full = w * 0.86, bw = full * clamp(this.frac, 0, 1), by = h / 2 - h * this.barFrac;
    this.bar.scale.set(Math.max(0.0001, bw), w * 0.0085, 1); this.bar.position.set(-full / 2 + bw / 2 - w * 0.008, by, 0.001); this.barMat.opacity = 0.8 * this.pop;
  }
}

const _bm1 = new THREE.Matrix4(), _bm2 = new THREE.Matrix4();
class Character {
  constructor(kind, o = {}) {
    this.kind = kind; this.name = o.name || 'Babbo Natale'; this.pitch = o.pitch || 1; this.color = o.color || '#c8202c';
    this.root = new THREE.Group(); this.root.userData.dynamic = true; scene.add(this.root);
    this.mode = 'idle'; this.modeT = 0; this.talking = 0; this.blink = 0; this.blinkT = rnd(1, 4); this.lids = []; this.phase = Math.random() * 10;
    this.walk = null; this.spin = 0; this.hopPrev = 0; this.jingleT = 0; this.blipT = 0; this.turnToPlayer = true; this.seat = null;
    this.p = { y: 0, yaw: 0, sway: 0, lean: 0, hy: 0, hp: 0, sLx: 0, sLz: 0.12, eL: -0.2, sRx: 0, sRz: -0.12, eR: -0.2, lLx: 0, kL: 0, lRx: 0, kR: 0, mouth: 0 };
    this.jiggles = []; this.fid = null; this.fidT = rnd(3, 7); this.gest = 0; this.gestT = 0; this.danceStyle = 0; this.laughT = 0;
    this.prevPos = new V3(); this.vel = new V3(); this.acc = new V3(); this.hadPrev = false;
    if (kind === 'santa') buildSanta(this); else buildElf(this, o);
    this.bubble = new Bubble();
    // ombra morbida di contatto sotto i piedi
    this.blob = blobAt(this.root, 0, 0.008, 0.02, kind === 'santa' ? 1.0 : 0.62, kind === 'santa' ? 0.9 : 0.56);
  }
  // da lontano, nel visore: una pelle sola e leggera al posto di tutto il corpo, mossa dalle stesse ossa
  setFar(f) { if (f === !!this.far || !this.lontana) return; this.far = f; this.hips.visible = !f; this.pelle.forEach(o => { o.visible = !f; }); this.lontana.forEach(o => { o.visible = f; }); }
  headWorld(out) { return this.head.localToWorld(out.set(0, this.topY, 0)); }
  say(text, dur) { if (this.far) this.setFar(false); this.bubble.set(this.name, text, this.color); this.bubble.sprite.visible = true; this.talking = dur; this.talkDur = dur || 1; this.useBlips = !voice.speak(this, text); this.blipN = 0; this.blipT = 0; this.gestT = 0; if (/oh oh oh|ho ho|ah ah|ih ih/i.test(text)) this.laughT = 1.8; }
  hush() { if (this.bubble.sprite.visible) voice.stop(); this.bubble.sprite.visible = false; this.talking = 0; }
  placeAt(x, z, yaw) { this.root.position.set(x, 0, z); if (yaw !== undefined) this.root.rotation.y = yaw; this.walk = null; }
  walkTo(x, z, speed = 1.0, cb = null) { this.walk = { x, z, speed, cb }; this.mode = 'walk'; }
  setMode(m, dur = 0) { if (m === 'dance' && this.mode !== 'dance') this.danceStyle = (Math.random() * 3) | 0; this.mode = m; this.modeT = dur; this.fid = null; }
  // molla smorzata: il cappello e le orecchie seguono il corpo con un attimo di ritardo
  addJiggle(obj, gain = 1, k = 60, c = 7) { this.jiggles.push({ obj, bx: obj.rotation.x, bz: obj.rotation.z, x: 0, z: 0, vx: 0, vz: 0, gain, k, c }); }
  update(dt, t, head) {
    if (this.far) { if ((this.salta = !this.salta)) { this.resto = dt; return; } dt += this.resto || 0; } // da lontano basta un fotogramma sì e uno no
    const P = this.p, s = this.scale, T = t + this.phase; let target = {};
    // camminata verso un punto
    if (this.walk) {
      const w = this.walk, dx = w.x - this.root.position.x, dz = w.z - this.root.position.z, d = Math.hypot(dx, dz);
      if (d < 0.05) { this.walk = null; this.mode = 'idle'; if (w.cb) w.cb(); }
      else { const yaw = Math.atan2(dx, dz); let dy = yaw - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.root.rotation.y += dy * (1 - Math.exp(-dt * 6)); const st = Math.min(d, w.speed * dt); this.root.position.x += dx / d * st; this.root.position.z += dz / d * st; const p0 = this.walkPh || 0; this.walkPh = p0 + dt * w.speed * 6.2 / s; if (Math.floor(p0 / Math.PI) !== Math.floor(this.walkPh / Math.PI)) footstep(this.root.position, this.kind === 'santa' ? 0.5 : 0.28); }
    }
    if (this.holdMode && this.mode === 'idle') this.mode = this.holdMode;
    if (this.modeT > 0) { this.modeT -= dt; if (this.modeT <= 0 && this.mode !== 'walk' && this.mode !== 'sit') this.mode = 'idle'; }
    const m = this.mode;
    // posa di base
    target = { y: 0, yaw: 0, sway: 0.03 * Math.sin(T * 0.8), lean: 0.02 * Math.sin(T * 2), hy: 0, hp: 0, sLx: 0.05 * Math.sin(T * 1.1), sLz: 0.13, eL: -0.25, sRx: 0.05 * Math.sin(T * 1.2), sRz: -0.13, eR: -0.25, lLx: 0, kL: 0, lRx: 0, kR: 0, mouth: 0 };
    target.twist = 0; target.breath = 1 + 0.014 * Math.sin(T * 1.7);
    if (m === 'walk') { const ph = this.walkPh || 0; Object.assign(target, { y: Math.abs(Math.cos(ph)) * 0.03 * s, lLx: 0.6 * Math.sin(ph), lRx: -0.6 * Math.sin(ph), kL: Math.max(0, -Math.sin(ph)) * 1.0 + 0.1, kR: Math.max(0, Math.sin(ph)) * 1.0 + 0.1, sLx: -0.5 * Math.sin(ph), sRx: 0.5 * Math.sin(ph), eL: -0.45, eR: -0.45, lean: 0.08, twist: 0.12 * Math.sin(ph), sway: 0.04 * Math.cos(ph), hp: -0.03 * Math.abs(Math.cos(ph)) }); }
    else if (m === 'dance' && this.danceStyle === 1) {
      // twist: anche che ruotano, braccia piegate, ginocchia morbide
      const w = Math.sin(T * 6); Object.assign(target, { y: -0.03 * s + 0.02 * Math.abs(w) * s, yaw: 0.5 * w, twist: -0.6 * w, sLz: 0.9, sRz: -0.9, sLx: -0.6, sRx: -0.6, eL: -1.6, eR: -1.6, kL: 0.35 + 0.2 * w, kR: 0.35 - 0.2 * w, lLx: -0.2, lRx: -0.2, hp: 0.08 * Math.sin(T * 12), mouth: 0.4 });
      if (Math.abs(w) > 0.98 && this.jingleT <= 0 && this.kind === 'elf') { this.jingleT = 0.4; synth.play('jingle', 0.28, rnd(0.9, 1.2), this.headWorld(_v4)); }
    } else if (m === 'dance' && this.danceStyle === 2) {
      // calcetti alternati con le mani sui fianchi
      const ph = T * 4.5, kick = Math.max(0, Math.sin(ph)), kick2 = Math.max(0, -Math.sin(ph)), b = Math.abs(Math.sin(ph));
      Object.assign(target, { y: b * 0.06 * s, sLz: 0.75, sRz: -0.75, sLx: 0.25, sRx: 0.25, eL: -2.0, eR: -2.0, lLx: -1.0 * kick, kL: 0.2 * kick, lRx: -1.0 * kick2, kR: 0.2 * kick2, hy: 0.3 * Math.sin(ph * 0.5), sway: 0.08 * Math.sin(ph), mouth: 0.5 });
      if (b < 0.1 && this.hopPrev >= 0.1 && this.kind === 'elf' && this.jingleT <= 0) { this.jingleT = 0.3; synth.play('jingle', 0.28, rnd(0.9, 1.2), this.headWorld(_v4)); } this.hopPrev = b;
    }
    else if (m === 'dance') {
      const b = Math.abs(Math.sin(T * 5.5)); Object.assign(target, { y: b * 0.08 * s, yaw: Math.sin(T * 2.75) * 0.6, sLz: 2.3 + 0.5 * Math.sin(T * 5.5), sRz: -2.3 - 0.5 * Math.sin(T * 5.5 + Math.PI), eL: -0.6 - 0.4 * Math.sin(T * 5.5), eR: -0.6 - 0.4 * Math.cos(T * 5.5), lLx: -0.35 * Math.max(0, Math.sin(T * 5.5)), kL: 0.7 * Math.max(0, Math.sin(T * 5.5)), lRx: -0.35 * Math.max(0, -Math.sin(T * 5.5)), kR: 0.7 * Math.max(0, -Math.sin(T * 5.5)), mouth: 0.5 });
      if (this.spin <= 0 && Math.random() < dt * 0.25) this.spin = TAU;
      if (b < 0.15 && this.hopPrev >= 0.15 && this.kind === 'elf' && this.jingleT <= 0) { this.jingleT = 0.3; synth.play('jingle', 0.32, rnd(0.9, 1.2), this.headWorld(_v4)); }
      this.hopPrev = b;
    } else if (m === 'cheer') { const b = Math.abs(Math.sin(T * 6)); Object.assign(target, { y: b * 0.12 * s, sLz: 2.7, sRz: -2.7, eL: -0.3 + 0.3 * Math.sin(T * 12), eR: -0.3 + 0.3 * Math.cos(T * 12), kL: b * 0.4, kR: b * 0.4, mouth: 0.6 }); }
    else if (m === 'wave') { Object.assign(target, { sRz: -2.5, sRx: -0.2, eR: -0.5 + 0.45 * Math.sin(T * 9), sway: 0.06 * Math.sin(T * 4.5) }); }
    else if (m === 'work') { Object.assign(target, { sRx: -1.0 - 0.6 * Math.max(0, Math.sin(T * 6)), eR: -0.9, lean: 0.12, sLx: -0.6, eL: -1.0 }); }
    else if (m === 'sad') { // il suo reparto è fermo: testa bassa, un sospiro, una grattatina al cappello
      const q = (T * 0.19 + this.phase) % 1, sg2 = smooth(clamp(q / 0.12, 0, 1)) * (1 - smooth(clamp((q - 0.16) / 0.14, 0, 1))), gr = smooth(clamp((q - 0.55) / 0.06, 0, 1)) * (1 - smooth(clamp((q - 0.78) / 0.06, 0, 1)));
      Object.assign(target, { hpAdd: 0.42 - 0.3 * sg2, hyOff: 0.34 * Math.sin(T * 0.55), lean: 0.13 - 0.12 * sg2, sLx: 0.1, sLz: 0.06, eL: -0.12, sRx: 0.1 - 0.1 * gr, sRz: -0.06 - 2.45 * gr, eR: -0.12 - 1.5 * gr + 0.25 * gr * Math.sin(T * 17), kL: 0.12, kR: 0.12, y: -0.012 * s, sway: 0.03 * Math.sin(T * 0.6) }); target.breath = 1 + 0.012 * Math.sin(T * 1.2) + 0.05 * sg2; }
    else if (m === 'hold' || m === 'sithold') { // tiene una tazza o un biscotto davanti al petto; toast = lo alza per brindare
      const k = this.toast || 0, talk = this.talking > 0 ? 1 : 0; Object.assign(target, { sRx: -0.42 - 0.8 * k, eR: -1.22 + 0.3 * k, sRz: -0.1 - 0.1 * k }); if (this.twoHands) Object.assign(target, { sLx: -0.42 - 0.8 * k, eL: -1.22 + 0.3 * k, sLz: 0.1 + 0.1 * k }); else if (talk) Object.assign(target, { sLx: -0.5 + 0.2 * Math.sin(T * 2.3), eL: -0.95 + 0.25 * Math.sin(T * 3.1), sLz: 0.32 }); else if (m === 'sithold') Object.assign(target, { sLx: -0.42, eL: -0.75, sLz: 0.2 });
      if (m === 'sithold') Object.assign(target, { lLx: -1.45, lRx: -1.45, kL: 1.45, kR: 1.45, y: -this.hipY * 0.42 });
    }
    else if (m === 'sit') { Object.assign(target, { lLx: -1.45, lRx: -1.45, kL: 1.45, kR: 1.45, y: -this.hipY * 0.42, sLx: -0.4, sRx: -0.4, eL: -0.6, eR: -0.6 }); }
    else if (m === 'sitwave') { Object.assign(target, { lLx: -1.45, lRx: -1.45, kL: 1.45, kR: 1.45, y: -this.hipY * 0.42, sLx: -0.5, eL: -0.9, sRz: -2.6, sRx: -0.3, eR: -0.5 + 0.5 * Math.sin(T * 8), sway: 0.05 * Math.sin(T * 4), lean: -0.08 }); }
    // piccoli gesti spontanei quando è fermo e non parla: si guarda intorno, si sistema, si stiracchia
    if (m === 'idle' && !(this.talking > 0)) {
      this.fidT -= dt; if (!this.fid && this.fidT <= 0) { const opts = this.kind === 'santa' ? ['look', 'belly', 'beard', 'shift'] : ['look', 'hips', 'scratch', 'hop', 'shift']; this.fid = { type: opts[(Math.random() * opts.length) | 0], t: 0, dur: rnd(1.6, 2.8), dir: Math.random() < 0.5 ? -1 : 1 }; }
      if (this.fid) { const f = this.fid; f.t += dt; const e = Math.sin(Math.PI * clamp(f.t / f.dur, 0, 1)), u = e * e * (3 - 2 * e);
        if (f.type === 'look') { target.hyOff = 0.7 * f.dir * u; }
        else if (f.type === 'belly') { Object.assign(target, { sLx: -0.75 * u, sRx: -0.75 * u, eL: -0.25 - 1.0 * u, eR: -0.25 - 1.0 * u, sLz: 0.13 + 0.15 * u, sRz: -0.13 - 0.15 * u }); target.breath += 0.02 * u * Math.sin(T * 14); }
        else if (f.type === 'beard') { Object.assign(target, { sRx: -1.0 * u, eR: -0.25 - 1.6 * u, sRz: -0.13 + 0.35 * u, hp: 0.08 * u }); }
        else if (f.type === 'hips') { Object.assign(target, { sLz: 0.13 + 0.6 * u, sRz: -0.13 - 0.6 * u, eL: -0.25 - 1.7 * u, eR: -0.25 - 1.7 * u, sLx: 0.3 * u, sRx: 0.3 * u }); }
        else if (f.type === 'scratch') { Object.assign(target, { sRz: -0.13 - 2.3 * u, eR: -0.25 - 1.4 * u + 0.25 * Math.sin(T * 18) * u, hy: -0.15 * u }); }
        else if (f.type === 'hop') { const b = Math.max(0, Math.sin(f.t * 9)) * u; target.y = b * 0.05 * s; target.kL = target.kR = 0.25 * u; }
        else if (f.type === 'shift') { target.sway = 0.07 * f.dir * u; target.lLx = 0.08 * u * f.dir; target.kR = 0.15 * u; }
        if (f.t >= f.dur) { this.fid = null; this.fidT = rnd(3, 8); } }
    } else this.fid = null;
    if (this.talking > 0) { if (voice.busy(this)) this.talking = Math.max(this.talking - dt, 0.5); else this.talking -= dt; { const lv = voice.level(this); target.mouth = lv >= 0 ? lv : Math.max(target.mouth, 0.35 + 0.65 * Math.abs(Math.sin(T * 13) * Math.sin(T * 5.3))); } if (m === 'idle' || m === 'talk') {
        this.gestT -= dt; if (this.gestT <= 0) { this.gest = (this.gest + 1 + ((Math.random() * 3) | 0)) % 4; this.gestT = rnd(1.2, 2.2); }
        const gw = Math.sin(T * 2.3);
        if (this.gest === 0) { target.sRx = -0.55 + 0.3 * gw; target.eR = -0.9 + 0.3 * Math.sin(T * 3.1); }
        else if (this.gest === 1) { Object.assign(target, { sLx: -0.5, sRx: -0.5, sLz: 0.55 + 0.1 * gw, sRz: -0.55 - 0.1 * gw, eL: -0.7, eR: -0.7 }); }
        else if (this.gest === 2) { Object.assign(target, { sRx: -1.25 + 0.08 * gw, eR: -0.25, sRz: -0.2 }); }
        else { Object.assign(target, { sLx: -0.55, sRx: -0.55, eL: -1.5, eR: -1.5, sLz: -0.05, sRz: 0.05 }); }
        target.hp += 0.06 * Math.sin(T * 5.2); target.sway += 0.03 * Math.sin(T * 2.1); }
      this.blipT -= dt; if (this.useBlips && this.blipT <= 0 && this.blipN < (this.kind === 'santa' ? 3 : 4)) { this.blipT = this.kind === 'santa' ? 0.24 : 0.13; this.blipN++; voice.blip(this); }
      if (this.talking <= 0) this.hush(); }
    // sguardo verso il giocatore
    if (head && m !== 'walk' && m !== 'sad') {
      this.root.updateMatrixWorld(); const l = this.root.worldToLocal(_v5.copy(head)); l.y -= this.headY; const yawT = Math.atan2(l.x, l.z);
      if (this.turnToPlayer && (m === 'idle' || m === 'wave' || m === 'cheer') && Math.abs(yawT) > 0.55 && !this.seat) this.root.rotation.y += clamp(yawT * 2.2, -1.6, 1.6) * dt;
      target.hy = clamp(yawT - target.yaw, -1.0, 1.0); target.hp += clamp(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -0.45, 0.45);
    }
    if (this.laughT > 0) { this.laughT -= dt; const k = Math.min(1, this.laughT); target.lean -= 0.18 * k; target.hp -= 0.22 * k; target.breath += 0.05 * k * Math.sin(T * 26); target.mouth = Math.max(target.mouth, 0.9 * k); if (m === 'idle' || m === 'talk') { target.sLx = -0.7 * k; target.sRx = -0.7 * k; target.eL = -1.2 * k; target.eR = -1.2 * k; } }
    if (this.spin > 0) { const st = Math.min(this.spin, dt * 8); this.spin -= st; this.root.rotation.y += st; }
    this.jingleT -= dt;
    if (target.hyOff) target.hy = clamp(target.hy + target.hyOff, -1.2, 1.2); if (target.hpAdd) { target.hp += target.hpAdd; delete target.hpAdd; }
    // ogni giunto è una molla smorzata: parte e si ferma con dolcezza, senza scatti quando cambia gesto
    const S1 = this.sv || (this.sv = {}), n = dt > 0.024 ? 3 : 2, hh = dt / n; for (const key in target) { if (key === 'hyOff') continue; if (P[key] === undefined) P[key] = target[key]; const w = key === 'mouth' ? 38 : key === 'y' || key === 'breath' ? 26 : key[0] === 'h' ? 9 : m === 'walk' || m === 'dance' || m === 'cheer' ? 19 : 11.5; let v = S1[key] || 0, x = P[key]; for (let q = 0; q < n; q++) { v = (v + w * w * (target[key] - x) * hh) / (1 + 2 * w * hh + w * w * hh * hh); x += v * hh; } S1[key] = v; P[key] = x; }
    // applicazione allo scheletro
    this.hips.position.y = this.hipY + P.y; this.hips.rotation.y = P.yaw; this.hips.rotation.z = P.sway; this.torso.rotation.x = P.lean; this.torso.rotation.y = P.twist || 0;
    this.torso.scale.set(1 + ((P.breath || 1) - 1) * 0.5, P.breath || 1, 1 + ((P.breath || 1) - 1) * 0.5);
    // movimento secondario: accelerazione del corpo → molle del cappello e delle orecchie
    if (this.jiggles.length && dt > 0) {
      this.hips.getWorldPosition(_v4); if (!this.hadPrev) { this.prevPos.copy(_v4); this.hadPrev = true; }
      _v5.subVectors(_v4, this.prevPos).divideScalar(dt); this.acc.subVectors(_v5, this.vel).divideScalar(dt).clampLength(0, 30); this.vel.copy(_v5); this.prevPos.copy(_v4);
      this.root.getWorldQuaternion(_q1).invert(); const a = _v5.copy(this.acc).applyQuaternion(_q1); const yawRate = (this.root.rotation.y - (this.prevYaw ?? this.root.rotation.y)) / dt; this.prevYaw = this.root.rotation.y;
      for (const j of this.jiggles) { const tx = clamp(a.z * 0.02 - a.y * 0.008, -0.5, 0.5) * j.gain, tz = clamp(-a.x * 0.02 + yawRate * 0.04, -0.5, 0.5) * j.gain;
        j.vx += (-(j.x - tx) * j.k - j.vx * j.c) * dt; j.vz += (-(j.z - tz) * j.k - j.vz * j.c) * dt; j.x += j.vx * dt; j.z += j.vz * dt;
        j.obj.rotation.x = j.bx + j.x; j.obj.rotation.z = j.bz + j.z + (this.kind === 'elf' && j.ear ? 0.08 * Math.sin(T * 9) * ((this.talking > 0 || m === 'dance') ? 1 : 0) : 0); }
    }
    this.head.rotation.set(P.hp, P.hy, 0);
    // la parte bassa della barba resta sul petto e segue solo in parte la testa che gira
    if (this.beard) { this.head.updateMatrix(); this.beard.value.copy(this.head.matrix).invert().multiply(_bm1.makeRotationY(P.hy * 0.72)).multiply(_bm2.makeTranslation(0, this.head.position.y, 0)); }
    this.shL.rotation.set(P.sLx, 0, P.sLz); this.shR.rotation.set(P.sRx, 0, P.sRz); this.elL.rotation.x = P.eL; this.elR.rotation.x = P.eR;
    this.hipL.rotation.x = P.lLx; this.hipR.rotation.x = P.lRx; this.knL.rotation.x = P.kL; this.knR.rotation.x = P.kR;
    if (this.setMouth) this.setMouth(P.mouth * 0.9);
    // battito delle palpebre
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 1; this.blinkT = rnd(2, 5); }
    this.blink = Math.max(0, this.blink - dt * 7); const lidA = lerp(this.lidOpen, this.lidClosed, this.blink > 0.5 ? (1 - this.blink) * 2 : this.blink * 2);
    for (const l of this.lids) l.rotation.x = lidA;
    if (this.blob) this.blob.visible = !this.seat;
    // fumetto sopra la testa
    if (this.bubble.sprite.visible) { const bp = this.headWorld(_v6.set(0, 0, 0)); bp.y += (this.kind === 'santa' ? 0.2 : 0.16) * this.scale; this.bubble.place(bp, head || camera.position, dt, this.talking / (this.talkDur || 1)); }
  }
}
// raggio del busto a ogni altezza, letto dalla stessa curva con cui è tornito
function profileCurve(pts) { const c = new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(160); return y => { for (let i = 0; i < c.length - 1; i++) { const a = c[i], b = c[i + 1]; if (y >= a.y && y <= b.y) return lerp(a.x, b.x, (y - a.y) / (b.y - a.y || 1)); } return y < c[0].y ? c[0].x : 0; }; }
/* La barba. Sopra è attaccata al mento e segue la testa; sotto è appoggiata alla giacca e gira
   intorno al busto, che è tondo: così resta sempre fuori dalla pancia, comunque si muova la testa.
   In mezzo si piega. bw = quanto ogni punto segue il petto (0 = testa, 1 = petto). */
function beardGeo(chest) {
  const W = IS_LITE ? 84 : 132, H = IS_LITE ? 54 : 84, pos = [], uv = [], bw = [], ix = [], col = [];
  const head = y => 0.157 * Math.sqrt(Math.max(0, 1 - ((y - 0.16) / 0.165) ** 2)), base = y => y > 0.04 ? head(y) + 0.002 : y > -0.07 ? lerp(chest(0.53) + 0.004, head(0.04) + 0.002, smooth((y + 0.07) / 0.11)) : chest(y + 0.6) + 0.004;
  const out = profileCurve([[0.522, -0.44], [0.508, -0.33], [0.474, -0.22], [0.412, -0.12], [0.338, -0.04], [0.262, 0.02], [0.2, 0.065], [0.177, 0.11], [0.164, 0.19]]);
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) {
    const s = i / W * 2 - 1, v = j / H, q = Math.abs(s), lock = 0.5 + 0.5 * Math.cos(s * Math.PI * 6 + 1.9 * Math.sin(v * 6.5 + s * 3)), fine = 0.5 + 0.5 * Math.cos(s * Math.PI * 21 + 2.6 * Math.sin(v * 8 + s * 5));
    const wide = lerp(1.52, 0.74, smooth(v / 0.42)) * lerp(1, 0.46, smooth((v - 0.42) / 0.58)), f = s * wide;
    const top = 0.056 + 0.118 * Math.pow(smooth((q - 0.16) / 0.84), 1.1), bot = -0.375 + 0.315 * Math.pow(q, 2.1) - 0.035 * lock * (1 - q), y = lerp(top, bot, Math.pow(v, 0.96));
    const e = Math.pow(1 - Math.pow(q, 3.2), 0.5) * smooth(v / 0.07 + 0.12) * Math.sqrt(Math.max(0, 1 - Math.pow(v, 9))), b = base(y), r = b + Math.max(0, out(y) - b) * e * (0.8 + 0.33 * Math.sqrt(lock) * smooth(v * 5) + 0.1 * (fine - 0.5) * smooth(v * 4));
    pos.push(Math.sin(f) * r, y, Math.cos(f) * r); uv.push(s, v); { const k = lerp(1, 0.52 + 0.48 * Math.pow(lock, 0.5), smooth(v * 5)) * (0.93 + 0.26 * (fine - 0.5)); col.push(k, k * 0.985, k * 0.96); } bw.push(Math.max(smooth((0.01 - y) / 0.12), smooth((r - 0.17) / 0.075) * smooth((0.075 - y) / 0.05)));
    if (i < W && j < H) { const k = j * (W + 1) + i; ix.push(k, k + W + 1, k + 1, k + 1, k + W + 1, k + W + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('bw', new THREE.Float32BufferAttribute(bw, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// piega un materiale (e la sua pelliccia) tra testa e petto
function beardBend(m, U) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : ''; m.onBeforeCompile = (sh, r) => { if (before) before.call(m, sh, r); sh.uniforms.uBeard = U; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n attribute float bw; uniform mat4 uBeard;').replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = normalize(mix(objectNormal, mat3(uBeard) * objectNormal, bw));').replace('#include <project_vertex>', 'transformed = mix(transformed, (uBeard * vec4(transformed, 1.0)).xyz, bw);\n#include <project_vertex>'); };
  m.customProgramCacheKey = () => 'barba' + key; m.needsUpdate = true;
}
function whiskerGeo(sx) { // baffo: grosso al centro, arricciato in punta
  const g = taperTube([new V3(-sx * 0.01, 0.104, 0.156), new V3(sx * 0.012, 0.108, 0.161), new V3(sx * 0.045, 0.098, 0.163), new V3(sx * 0.092, 0.086, 0.14), new V3(sx * 0.13, 0.1, 0.108), new V3(sx * 0.145, 0.124, 0.098)], 0.0235, 0.006, IS_LITE ? 32 : 56, IS_LITE ? 14 : 24), p = g.attributes.position, m = g.attributes.normal, v = new V3(), q = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.fromBufferAttribute(m, i); const k = (Math.sin(Math.atan2(q.y, q.z) * 6 + v.x * 34 * sx) * 0.5) * 0.0032; p.setXYZ(i, v.x + q.x * k, v.y + q.y * k, v.z + q.z * k); } g.computeVertexNormals(); return g;
}
function buildSanta(c) {
  const R = MAT.velvetRed, F = MAT.fur, S = SKIN_SANTA, BOOT = MAT.leather, GLOVE = cloth(0x1c5a34, { ds: 9 }), SF = SKIN_SANTA_F, BEARD = furry(0xf4efe6, { len: 0.015, den: 260, grav: 0.9, curl: 0.2 }), HAIRS = furry(0xf1ece2, { len: 0.012, den: 280, grav: 0.5, curl: 0.3 });
  c.scale = 1; c.hipY = 0.92; c.headY = 1.65; c.topY = 0.62; c.lidOpen = -0.6; c.lidClosed = 1.55; c.color = '#c8202c';
  c.hips = new THREE.Group(); c.hips.position.y = c.hipY; c.root.add(c.hips);
  c.torso = new THREE.Group(); c.hips.add(c.torso);
  const prof = [[0.001, -0.2], [0.36, -0.18], [0.42, -0.05], [0.445, 0.1], [0.43, 0.25], [0.37, 0.4], [0.27, 0.53], [0.15, 0.6], [0.001, 0.63]];
  addMesh(c.torso, crease(latheS(prof, 128, 110), 0.02, 8, 4, v => 0.35 + 0.9 * Math.exp(-Math.pow((v.y - 0.05) / 0.12, 2)) + 0.5 * smooth((v.y - 0.3) / 0.2)), R);
  addMesh(c.torso, pelliccia(0.365, 0.06, 0.45, 7), F, 0, -0.165, 0, Math.PI / 2);
  const strip = []; for (let y = -0.15; y <= 0.56; y += 0.04) strip.push(new V3(0, y, profileR(prof, y) - 0.004));
  addMesh(c.torso, taperTube(strip, 0.04, 0.032, 30, 10), F);
  const bR = profileR(prof, 0.05) + 0.006; addMesh(c.torso, new THREE.TorusGeometry(bR, 0.036, 12, 64), MAT.leather, 0, 0.05, 0, Math.PI / 2, 0, 0, 1, 1, 1.25);
  addMesh(c.torso, rbox(0.15, 0.11, 0.035, 0.015), MAT.gold, 0, 0.05, bR + 0.03); addMesh(c.torso, rbox(0.08, 0.05, 0.04, 0.01), std(0x1a1210, 0.35), 0, 0.05, bR + 0.04);
  for (const y of [0.22, 0.34, 0.46]) addMesh(c.torso, new THREE.SphereGeometry(0.018, 10, 8), MAT.gold, 0.042, y, profileR(prof, y) + 0.018);
  addMesh(c.torso, pelliccia(0.15, 0.05, 0.45, 8), F, 0, 0.58, 0, Math.PI / 2);
  // braccia: le spalle partono dal busto, le maniche si stringono al gomito e si allargano al polso
  const arm = (side) => {
    addMesh(c.torso, new THREE.SphereGeometry(1, 40, 28), R, side * 0.285, 0.44, 0, 0, 0, side * -0.5, 0.15, 0.125, 0.155);
    const sh = new THREE.Group(); sh.position.set(side * 0.372, 0.435, 0); c.torso.add(sh);
    addMesh(sh, crease(limb(0.116, 0.104, 0.092, 0.31, 48, 44), 0.016, 15, 5, v => smooth((-0.14 - v.y) / 0.1)), R);
    const el = new THREE.Group(); el.position.y = -0.31; sh.add(el);
    addMesh(el, crease(limb(0.092, 0.092, 0.099, 0.21, 48, 40), 0.016, 18, 5, v => smooth((-0.02 - v.y) / 0.06)), R);
    addMesh(el, pelliccia(0.092, 0.04, 0.4, 7, 40, 10), F, 0, -0.245, 0, Math.PI / 2);
    handOn(el, GLOVE, side, -0.272, 1.45);
    bakeNode(sh); bakeNode(el); return [sh, el];
  };
  [c.shL, c.elL] = arm(1); [c.shR, c.elR] = arm(-1); bakeNode(c.torso);
  // gambe e stivali
  const leg = (side) => {
    const hp = new THREE.Group(); hp.position.set(side * 0.16, -0.12, 0); c.hips.add(hp);
    addMesh(hp, crease(new THREE.CapsuleGeometry(0.108, 0.24, 24, 48), 0.028, 13, 5), R, 0, -0.18, 0);
    const kn = new THREE.Group(); kn.position.y = -0.4; hp.add(kn);
    addMesh(kn, crease(new THREE.CapsuleGeometry(0.095, 0.2, 24, 48), 0.009, 22, 5, v => smooth((0.02 - v.y) / 0.06)), BOOT, 0, -0.13, 0);
    addMesh(kn, pelliccia(0.1, 0.035, 0.4, 7, 40, 10), F, 0, -0.02, 0, Math.PI / 2);
    addMesh(kn, new THREE.SphereGeometry(0.1, 48, 32), BOOT, 0, -0.33, 0.06, 0, 0, 0, 0.95, 0.62, 1.55);
    addMesh(kn, rbox(0.17, 0.03, 0.32, 0.012), std(0x2a1a10, 0.6), 0, -0.375, 0.06);
    bakeNode(hp); bakeNode(kn); return [hp, kn];
  };
  [c.hipL, c.knL] = leg(1); [c.hipR, c.knR] = leg(-1);
  // testa
  const h = c.head = new THREE.Group(); h.position.y = 0.6; c.torso.add(h);
  addMesh(h, sculpt(0.158, [1, 1.04, 0.98], [
    [0, -0.004, 0.152, 0.034, 0.058, 1, [0, -0.12, 1]], [0, 0.045, 0.152, 0.022, 0.018, 1.7, [0, 0, 1]], [0.024, -0.014, 0.16, 0.018, 0.018, 1, [0.6, 0, 0.8]], [0.02, -0.022, 0.16, 0.007, -0.008], // naso
    [0.056, 0.046, 0.14, 0.030, -0.022], [0.056, 0.082, 0.135, 0.026, 0.011], [0.056, 0.010, 0.142, 0.013, 0.006, 0.7], [0.083, -0.02, 0.118, 0.044, 0.030], // orbite, arcate, borse, zigomi
    [0.052, -0.045, 0.145, 0.013, -0.008, 2.2], [0, 0.10, 0.12, 0.006, -0.003, 0.5], [0, 0.115, 0.11, 0.006, -0.003, 0.4], [0, 0.072, 0.15, 0.007, -0.004, 2]
  ], [[0, 0, 0.2, 0.045, 0.95], [0.085, -0.02, 0.13, 0.048, 1.05], [0.157, 0, 0, 0.04, 0.6]], 128, 96), SF, 0, 0.16, 0);
  for (const sx of [-1, 1]) { addMesh(h, new THREE.SphereGeometry(0.036, 24, 18), S, sx * 0.16, 0.16, -0.005, 0, sx * 0.35, 0, 0.45, 1.15, 0.8); addMesh(h, new THREE.TorusGeometry(0.026, 0.008, 10, 28), S, sx * 0.168, 0.164, 0, 0, sx * 1.15, 0, 0.8, 1.25, 1); }
  for (const sx of [-1, 1]) c.lids.push(makeEye(h, sx * 0.056, 0.2, 0.1255, 0.031, 0x4a80c0, S));
  for (const sx of [-1, 1]) addMesh(h, taperTube([new V3(sx * 0.024, 0.246, 0.158), new V3(sx * 0.054, 0.264, 0.153), new V3(sx * 0.094, 0.25, 0.126)], 0.0155, 0.008, 20, 10), HAIRS);
  const glasses = MAT.gold;
  for (const sx of [-1, 1]) addMesh(h, new THREE.TorusGeometry(0.036, 0.0026, 10, 48), glasses, sx * 0.054, 0.198, 0.176, 0, sx * 0.16, 0, 1, 0.88, 1);
  addMesh(h, new THREE.TorusGeometry(0.02, 0.0024, 8, 20, Math.PI), glasses, 0, 0.198, 0.181); for (const sx of [-1, 1]) addMesh(h, taperTube([new V3(sx * 0.09, 0.205, 0.168), new V3(sx * 0.14, 0.21, 0.09), new V3(sx * 0.163, 0.205, 0.0)], 0.0022, 0.0022, 16, 6), glasses);
  c.setMouth = makeMouth(h, 0.0775, 0.1475, 0.034, 0.012, 0.034, 0.12);
  { const m = addMesh(h, beardGeo(profileCurve(prof)), BEARD.clone()); m.material.userData = { fur: BEARD.userData.fur }; m.material.vertexColors = true; m.userData.keep = true; c.beard = { value: new THREE.Matrix4() }; const fur = addFur(m, BEARD.userData.fur); beardBend(m.material, c.beard); beardBend(fur.material, c.beard); m.material.side = THREE.DoubleSide; }
  for (const sx of [-1, 1]) addMesh(h, whiskerGeo(sx), BEARD);
  addMesh(h, fluffy(0.17, 0.07, 6, 72, 54, 9), HAIRS, 0, 0.13, -0.045, 0, 0, 0, 1.02, 0.86, 0.86);
  addMesh(h, pelliccia(0.158, 0.048, 0.45, 8), F, 0, 0.275, -0.01, Math.PI / 2 - 0.12);
  const hat = addMesh(h, crease(bentCone(0.168, 0.44, 0.2, 0.16, 96, 72), 0.022, 11, 6), R, 0, 0.28, -0.02, -0.12, 0, -0.12);
  addMesh(hat, fluffy(0.058, 0.25, 6, 20, 16, 5), F, 0.2, 0.44 - 0.16, 0);
  bakeNode(hat); bakeNode(h); c.addJiggle(hat, 1.2, 45, 5);
  c.root.scale.setScalar(0.94);
}
const ELF_LOOKS = [
  { tunic: 0x1d7a3e, hat: 0xc8202c, tights: 'red', hair: 0xb5531c, eyes: 0x3a7a3a, skin: 0, color: '#1d7a3e' },
  { tunic: 0xc8202c, hat: 0x1d7a3e, tights: 'green', hair: 0x3a2414, eyes: 0x6b4a2a, skin: 1, color: '#c8202c' },
  { tunic: 0x2b5fb0, hat: 0xf2f2f2, tights: 'red', hair: 0xe8c070, eyes: 0x3d74d0, skin: 0, color: '#2b5fb0' },
  { tunic: 0x7a2a8c, hat: 0xf2c45a, tights: 'green', hair: 0x1a1210, eyes: 0x5a3a1a, skin: 3, color: '#7a2a8c' },
  { tunic: 0x2aa6a6, hat: 0xffffff, tights: 'red', hair: 0xf0f0f6, eyes: 0x6ab8e8, skin: 0, color: '#1f8a8a' },
  { tunic: 0xe07a1a, hat: 0x1d7a3e, tights: 'green', hair: 0x7a3a14, eyes: 0x3a7a3a, skin: 2, color: '#c0601a' },
  { tunic: 0x1d7a3e, hat: 0x2b5fb0, tights: 'red', hair: 0x2a1a10, eyes: 0x4a3a2a, skin: 1, color: '#1d6a8a' },
  { tunic: 0xd84a7a, hat: 0xffffff, tights: 'green', hair: 0xd08a3a, eyes: 0x3d74d0, skin: 0, color: '#c03a6a' },
  { tunic: 0x3a8a2a, hat: 0xc8202c, tights: 'red', hair: 0x6b3a14, eyes: 0x6b4a2a, skin: 2, color: '#2a7a2a' }
];
const ELF_WORK = [ // mestiere: capelli, cappello e attrezzi
  { hair: 'corti', hat: 'punta', job: 'nastri' }, { hair: 'ciuffo', hat: 'punta', job: 'falegname' }, { hair: 'corti', hat: 'capotreno', job: 'treno' }, { hair: 'ricci', hat: 'cuoco', job: 'dolci' }, { hair: 'barbetta', hat: 'punta', job: 'controllo' },
  { hair: 'lunghi', hat: 'punta', job: 'incarto' }, { hair: 'ciuffo', hat: 'punta', job: 'posta' }, { hair: 'trecce', hat: 'punta', job: 'neve' }, { hair: 'corti', hat: 'punta', job: 'pino' }];
function elfHair(h, style, M) {
  const add = g => addMesh(h, g, M);
  if (style === 'ricci') { srand(4); for (let k = 0; k < 40; k++) { const a = k * 2.4, front = Math.cos(a) > 0.35, y = front ? srr(0.222, 0.25) : srr(0.1, 0.25), q = 0.148 * Math.sqrt(Math.max(0.1, 1 - ((y - 0.15) / 0.17) ** 2)) + 0.006; add(new THREE.SphereGeometry(srr(0.019, 0.028), 12, 9).translate(Math.sin(a) * q, y, Math.cos(a) * q * 0.97 - (front ? 0 : 0.006))); } return; }
  // frangia: ciocche che partono dal cappello e girano tutte da una parte
  const dir = style === 'ciuffo' ? 1 : -1, n = style === 'trecce' ? 8 : 7; for (let k = 0; k < n; k++) { const u = k / (n - 1) * 2 - 1, x = u * 0.105, z = 0.134 - x * x * 3.6, sw = style === 'trecce' ? Math.sign(u || 1) * 0.03 : dir * 0.03; add(lock([[x, 0.262, z - 0.012], [x + sw * 0.35, 0.244, z + 0.012], [x + sw, 0.222 - 0.012 * (1 - Math.abs(u)), z + 0.006], [x + sw * 1.35, 0.212 - 0.006 * (k % 2), z - 0.004]], 0.0165)); }
  if (style === 'ciuffo') for (let k = 0; k < 4; k++) add(lock([[-0.055 + k * 0.026, 0.25, 0.13], [-0.03 + k * 0.03, 0.226, 0.155], [0.012 + k * 0.026, 0.203 - k * 0.002, 0.152 - k * 0.006], [0.05 + k * 0.018, 0.2, 0.134 - k * 0.01]], 0.0145));
  const long = style === 'lunghi' ? 0.075 : style === 'barbetta' ? 0.03 : 0; for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) { const a = 1.15 + k * 0.42, R = 0.142, X = Math.sin(a) * R * sx, Z = Math.cos(a) * R; add(lock([[X * 0.96, 0.255, Z], [X * 1.1, 0.2, Z * 1.06], [X * 1.13, 0.142 - long * 0.5, Z * 1.05 - 0.004], [X * 1.08 + sx * 0.012, 0.098 - long, Z * 1.02 + 0.008]], 0.021 - k * 0.001, 14, 8, 0.8)); }
  for (let k = 0; k < 5; k++) { const x = (k - 2) * 0.052, z = -0.13 + x * x * 3; add(lock([[x, 0.25, z], [x * 1.1, 0.18, z - 0.022], [x * 1.12, 0.11 - long * 0.4, z - 0.014], [x * 1.05, 0.07 - long, z + 0.004]], 0.025, 14, 8, 0.8)); }
  if (style === 'trecce') for (const sx of [-1, 1]) { for (let k = 0; k < 7; k++) { const y = 0.1 - k * 0.03; for (const q of [-1, 1]) add(new THREE.SphereGeometry(0.02 - k * 0.0009, 12, 9).scale(0.85, 1.15, 0.8).rotateZ(q * 0.5).translate(sx * (0.142 + 0.004 * k) + q * 0.0085, y, 0.02 + 0.007 * k)); } add(lock([[sx * 0.168, -0.1, 0.062], [sx * 0.17, -0.122, 0.066], [sx * 0.172, -0.145, 0.064]], 0.015)); }
  if (style === 'barbetta') { for (let k = 0; k < 5; k++) { const x = (k - 2) * 0.017; add(lock([[x, 0.046, 0.118 - x * x * 6], [x * 1.1, 0.024, 0.132 - x * x * 6], [x * 0.7, 0.0 - 0.012 * (2 - Math.abs(k - 2)), 0.128]], 0.0125, 12, 8, 0.8)); } for (const sx of [-1, 1]) add(lock([[sx * 0.006, 0.103, 0.15], [sx * 0.028, 0.1, 0.15], [sx * 0.05, 0.107, 0.136]], 0.0085, 12, 8, 0.7)); }
}
// gli attrezzi del mestiere: un pezzo solo sulla testa e uno sul busto
function elfTools(job, T, H, hatY) {
  const G = 0xd9a441, W = 0xf2ead8, K = 0x15110f, L = 0x5a3218, RD = 0xb01a22, GR = 0x17552c, cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), ring = (R, q, n = 36) => new THREE.TorusGeometry(R, q, 8, n), sph = (q, n = 14) => new THREE.SphereGeometry(q, n, n * 0.7 | 0);
  // grembiule: un foglio curvo davanti alla tunica
  const apron = (col, trim, y0, y1, half) => { const N = 22, M = 14, pos = [], ix = []; for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const y = lerp(y0, y1, j / M), f = (i / N * 2 - 1) * half * (y > 0.06 ? lerp(1, 0.62, smooth((y - 0.06) / 0.1)) : 1), q = profileR([[0.179, -0.14], [0.177, -0.085], [0.168, 0.0], [0.158, 0.1], [0.144, 0.2], [0.11, 0.27]], y) + 0.0085; pos.push(Math.sin(f) * q, y, Math.cos(f) * q); if (i < N && j < M) { const k = j * (N + 1) + i; ix.push(k, k + 1, k + N + 1, k + 1, k + N + 2, k + N + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); T.push([g, col]); const e = (j0, i0, j1, i1) => { const P = []; for (let k = 0; k <= 10; k++) { const j = Math.round(lerp(j0, j1, k / 10)), i = Math.round(lerp(i0, i1, k / 10)), q = (j * (N + 1) + i) * 3; P.push(new V3(pos[q], pos[q + 1], pos[q + 2]).multiply(new V3(1.004, 1, 1.004))); } T.push([taperTube(P, 0.0035, 0.0035, 20, 6), trim]); }; e(0, 0, 0, N); e(0, 0, M, 0); e(0, N, M, N); e(M, 0, M, N); T.push([ring(0.166, 0.006).rotateX(Math.PI / 2).translate(0, 0.055, 0), trim]); for (const sx of [-1, 1]) T.push([taperTube([new V3(sx * 0.074, y1 - 0.004, 0.131), new V3(sx * 0.077, 0.225, 0.111), new V3(sx * 0.072, 0.262, 0.078)], 0.006, 0.006, 12, 6), trim]); };
  if (job === 'nastri') { for (const sx of [-1, 1]) { H.push([ring(0.034, 0.0085).rotateX(-0.45).translate(sx * 0.041, 0.292, 0.158), G], [sph(0.031, 18).scale(1, 1, 0.42).rotateX(-0.45).translate(sx * 0.041, 0.292, 0.157), 0x2a5a66]); } H.push([ring(0.163, 0.0085, 48).scale(1, 1, 1.5).rotateX(Math.PI / 2 - 0.12).translate(0, 0.285, 0), L]); T.push([rbox(0.016, 0.1, 0.007, 0.003).rotateZ(0.25).translate(0.135, 0.0, 0.105), 0x9aa0a6], [ring(0.014, 0.006, 20).translate(0.121, 0.055, 0.108), 0x9aa0a6]); }
  if (job === 'falegname') { apron(0x7a4a26, 0x3e2412, -0.115, 0.19, 0.95); T.push([rbox(0.1, 0.055, 0.012, 0.005).translate(0, -0.045, 0.186), 0x8a5a30], [cyl(0.004, 0.004, 0.075, 8).rotateZ(0.12).translate(0.018, -0.005, 0.188), 0xe8b84a], [rbox(0.012, 0.06, 0.006, 0.002).rotateZ(-0.15).translate(-0.02, -0.005, 0.188), 0x9aa0a6]); H.push([cyl(0.0055, 0.0055, 0.12, 6).rotateX(1.25).rotateY(0.25).translate(0.164, 0.212, 0.03), 0xf0b429], [cyl(0.0015, 0.0055, 0.016, 6).rotateX(1.25).rotateY(0.25).translate(0.18, 0.233, 0.095), W], [cyl(0.0058, 0.0058, 0.012, 6).rotateX(1.25).rotateY(0.25).translate(0.149, 0.192, -0.03), 0xd86a6a]); }
  if (job === 'treno') { T.push([ring(0.107, 0.02, 40).scale(1, 1, 0.8).rotateX(Math.PI / 2 + 0.12).translate(0, 0.262, 0.006), RD], [sph(0.02).translate(0.02, 0.244, 0.112), RD], [lock([[0.02, 0.244, 0.116], [0.012, 0.21, 0.146], [0.0, 0.17, 0.15]], 0.021), RD], [lock([[0.024, 0.244, 0.116], [0.05, 0.215, 0.14], [0.064, 0.18, 0.142]], 0.02), RD], [cyl(0.011, 0.011, 0.024, 14).rotateX(Math.PI / 2).translate(-0.045, 0.13, 0.172), G], [rbox(0.03, 0.011, 0.012, 0.003).translate(-0.062, 0.139, 0.17), G], [taperTube([new V3(-0.045, 0.142, 0.168), new V3(-0.06, 0.2, 0.146), new V3(-0.07, 0.262, 0.088)], 0.0025, 0.0025, 14, 5), W]); }
  if (job === 'dolci') { apron(0xf0e8da, RD, -0.115, 0.19, 0.95); for (const [x, y, c] of [[-0.03, -0.04, RD], [0.035, -0.055, GR], [0.0, 0.12, G]]) T.push([sph(0.011).scale(1, 1, 0.5).translate(x, y, y > 0 ? 0.167 : 0.187), c], [new THREE.ConeGeometry(0.008, 0.012, 10).rotateZ(Math.PI / 2).translate(x + 0.014, y, y > 0 ? 0.166 : 0.186), c], [new THREE.ConeGeometry(0.008, 0.012, 10).rotateZ(-Math.PI / 2).translate(x - 0.014, y, y > 0 ? 0.166 : 0.186), c]); }
  if (job === 'controllo') { for (const sx of [-1, 1]) H.push([ring(0.045, 0.0042, 40).scale(1, 0.95, 1).rotateY(sx * 0.22).translate(sx * 0.055, 0.165, 0.163), G], [taperTube([new V3(sx * 0.099, 0.17, 0.15), new V3(sx * 0.142, 0.18, 0.08), new V3(sx * 0.152, 0.178, 0.0)], 0.003, 0.003, 12, 6), G]); H.push([ring(0.013, 0.0035, 16).scale(1, 0.8, 1).translate(0, 0.17, 0.172), G]); T.push([rbox(0.085, 0.11, 0.008, 0.004).rotateY(0.55).translate(0.098, 0.02, 0.145), 0x6b4426], [rbox(0.072, 0.09, 0.004, 0.002).rotateY(0.55).translate(0.102, 0.018, 0.1505), W], [rbox(0.03, 0.012, 0.01, 0.003).rotateY(0.55).translate(0.102, 0.068, 0.151), G]); for (let k = 0; k < 4; k++) T.push([rbox(0.048, 0.004, 0.003, 0.001).rotateY(0.55).translate(0.1035, 0.045 - k * 0.018, 0.1535), k % 2 ? 0x4a6a9a : RD]); }
  if (job === 'incarto') { const P = []; for (let k = 0; k <= 16; k++) { const a = -2.5 + k / 16 * 5; P.push(new V3(Math.sin(a) * 0.1, 0.29, Math.cos(a) * -0.1 + 0.0)); } T.push([taperTube([new V3(0.07, 0.03, 0.16), new V3(0.075, 0.13, 0.152), new V3(0.082, 0.23, 0.118), new V3(0.075, 0.292, 0.04), new V3(0, 0.3, -0.075), new V3(-0.075, 0.292, 0.04), new V3(-0.082, 0.23, 0.118), new V3(-0.075, 0.14, 0.15), new V3(-0.066, 0.075, 0.16)], 0.0085, 0.0085, 60, 6), 0xe8b84a]); for (let k = 0; k < 6; k++) T.push([rbox(0.014, 0.002, 0.004, 0.0008).translate(0.074 + 0.001 * k, 0.05 + k * 0.025, 0.165 - k * 0.004), K]); for (const sx of [-1, 1]) H.push([ring(0.034, 0.0135, 26).scale(1.25, 0.85, 1).rotateZ(sx * 0.4).translate(sx * 0.044, 0.3, 0.152), RD], [lock([[sx * 0.006, 0.292, 0.158], [sx * 0.03, 0.262, 0.17], [sx * 0.048, 0.236, 0.166]], 0.013), RD]); H.push([sph(0.018).translate(0, 0.297, 0.158), RD]); T.push([cyl(0.026, 0.026, 0.022, 24).rotateZ(Math.PI / 2).translate(0.158, -0.005, 0.07), GR], [cyl(0.032, 0.032, 0.004, 24).rotateZ(Math.PI / 2).translate(0.172, -0.005, 0.07), 0x8a5a30], [cyl(0.032, 0.032, 0.004, 24).rotateZ(Math.PI / 2).translate(0.145, -0.005, 0.07), 0x8a5a30]); }
  if (job === 'posta') { { const sh = new THREE.Shape(), N = 28, A = 1.2, ro = a => 0.15 + 0.088 * Math.cos(a * 0.86) ** 0.8; for (let i = 0; i <= N; i++) { const a = (i / N * 2 - 1) * A; sh[i ? 'lineTo' : 'moveTo'](Math.sin(a) * ro(a), Math.cos(a) * ro(a)); } for (let i = N; i >= 0; i--) { const a = (i / N * 2 - 1) * A; sh.lineTo(Math.sin(a) * 0.146, Math.cos(a) * 0.146); }
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0018, bevelSize: 0.0018, bevelSegments: 2 }).rotateX(Math.PI / 2), p = g.attributes.position; const Y = q => 0.256 - 0.55 * Math.max(0, q - 0.146); const n = g.attributes.normal, cap = Array.from({ length: p.count }, (_, i) => Math.abs(n.getY(i)) > 0.95 ? Math.sign(n.getY(i)) : 0); for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + Y(Math.hypot(p.getX(i), p.getZ(i)))); g.computeVertexNormals(); cap.forEach((c, i) => { if (!c) return; const q = Math.hypot(p.getX(i), p.getZ(i)) || 1; n.setXYZ(i, c * 0.48 * p.getX(i) / q, c * 0.87, c * 0.48 * p.getZ(i) / q); }); H.push([g, 0x155a2a]); const P = []; for (let i = 0; i <= N; i++) { const a = (i / N * 2 - 1) * A, q = ro(a) + 0.001; P.push(new V3(Math.sin(a) * q, Y(q) - 0.002, Math.cos(a) * q)); } H.push([taperTube(P, 0.0042, 0.0042, 40, 7), G]); } T.push([taperTube([new V3(-0.09, 0.262, 0.07), new V3(-0.03, 0.17, 0.158), new V3(0.06, 0.07, 0.168), new V3(0.15, -0.02, 0.09)], 0.009, 0.009, 30, 6), L], [rbox(0.09, 0.075, 0.045, 0.012).rotateY(1.0).translate(0.17, -0.05, 0.075), 0x7a4a26], [rbox(0.094, 0.035, 0.049, 0.01).rotateY(1.0).translate(0.171, -0.03, 0.076), 0x5a3218], [sph(0.007).translate(0.192, -0.045, 0.092), G], [rbox(0.05, 0.05, 0.004, 0.001).rotateZ(0.2).rotateY(1.0).translate(0.165, 0.002, 0.068), W]); }
  if (job === 'neve') { for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; T.push([rbox(0.052, 0.006, 0.006, 0.002).rotateZ(a).translate(0, 0.2, 0.153), 0xe8f4fc]); for (const q of [-1, 1]) for (const w of [-1, 1]) T.push([rbox(0.015, 0.0045, 0.005, 0.0015).rotateZ(a + w * 0.8).translate(Math.cos(a) * q * 0.019 , 0.2 + Math.sin(a) * q * 0.019, 0.154), 0xe8f4fc]); } for (const sx of [-1, 1]) H.push([ring(0.011, 0.005, 16).translate(sx * 0.167, -0.096, 0.06), RD], [sph(0.0135).scale(1.5, 0.8, 0.8).translate(sx * 0.167 + 0.016, -0.09, 0.072), RD], [sph(0.0135).scale(1.5, 0.8, 0.8).translate(sx * 0.167 - 0.016, -0.09, 0.072), RD]); }
  if (job === 'pino') { for (const [x, a] of [[-0.022, 0.5], [0.024, -0.45]]) H.push([sph(0.03, 14).scale(0.42, 1.25, 0.2).rotateZ(a).translate(0.07 + x, 0.292, 0.146), GR]); for (const [x, y] of [[0.06, 0.272], [0.076, 0.264], [0.07, 0.282]]) H.push([sph(0.0105).translate(x, y, 0.166), RD]); T.push([rbox(0.075, 0.06, 0.014, 0.006).rotateY(-0.35).translate(-0.06, -0.035, 0.172), 0x2a6a22], [cyl(0.027, 0.027, 0.01, 22).rotateX(Math.PI / 2).rotateY(-0.35).translate(-0.062, 0.005, 0.172), 0xb06a2a]); for (const [x, y] of [[-0.07, 0.01], [-0.055, 0.016], [-0.062, 0.0]]) T.push([sph(0.0038, 8).translate(x, y, 0.1785), 0x3a2010]); }
}
// colletto a otto punte, di feltro spesso
function collarGeo() {
  const N = 128, M = 9, pos = [], ix = [], R = a => { const k = Math.abs(((a / TAU * 8) % 1 + 1) % 1 * 2 - 1); return lerp(0.103, 0.166, Math.pow(k, 1.15)); }, Y = q => 0.012 - 2.75 * q * q, row = N + 1;
  for (let j = 0; j <= M * 2 + 1; j++) for (let i = 0; i <= N; i++) { const a = i / N * TAU, top = j <= M, t = top ? j / M : (M * 2 + 1 - j) / M, q = lerp(0.045, R(a), t), e = 0.009 * (top ? 1 - 0.6 * t ** 8 : 0); pos.push(Math.sin(a) * q, Y(q) + e, Math.cos(a) * q); if (i < N && j <= M * 2) { const k = j * row + i; ix.push(k, k + row, k + 1, k + 1, k + row, k + row + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0).map((_, i) => i % 2 ? pos[(i >> 1) * 3 + 2] * 6 : pos[(i >> 1) * 3] * 6), 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
function buildElf(c, o) {
  const L = ELF_LOOKS[o.look % ELF_LOOKS.length], K = ELF_WORK[o.look % ELF_WORK.length], S = SKINS[L.skin], s = o.scale || 1, tl = [], hl = [];
  const deep = c => new THREE.Color(c).multiplyScalar(0.62).getHex(), TUN = cloth(deep(L.tunic), { ds: 6 }), SF = SKINS_F[L.skin];
  const HAT = cloth(deep(L.hat), { ds: 6 }), HAIR = hairMat(deep(L.hair)), TIGHT = cloth(0xffffff, { ds: [6, 10], sheen: 0.2 }); TIGHT.map = L.tights === 'red' ? TEX.tightsRed : TEX.tightsGreen;
  const SHOE = MAT.leather.clone(); SHOE.userData = {}; patch(SHOE, {}); SHOE.color.setHex(deep(L.hat === 0xffffff || L.hat === 0xf2f2f2 ? 0xa0202a : L.hat));
  c.scale = s; c.hipY = 0.44; c.headY = 0.95; c.topY = 0.55; c.lidOpen = -0.8; c.lidClosed = 1.55; c.color = L.color;
  c.hips = new THREE.Group(); c.hips.position.y = c.hipY; c.root.add(c.hips);
  c.torso = new THREE.Group(); c.hips.add(c.torso);
  const tg = latheS([[0.001, -0.1], [0.175, -0.085], [0.165, 0.0], [0.155, 0.1], [0.14, 0.2], [0.105, 0.27], [0.05, 0.3], [0.001, 0.31]], IS_LITE ? 84 : 112, IS_LITE ? 40 : 72); crease(tg, 0.006, 16, 10, v => 0.4 + Math.exp(-Math.pow((v.y - 0.03) / 0.06, 2)));
  const zig = a => Math.abs(((a / TAU * 14) % 1 + 1) % 1 * 2 - 1); { const p = tg.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y < -0.06) v.y -= 0.045 * zig(Math.atan2(v.z, v.x)); p.setXYZ(i, v.x, v.y, v.z); } tg.computeVertexNormals(); }
  addMesh(c.torso, tg, TUN);
  { const P = []; for (let k = 0; k < 112; k++) { const a = k / 112 * TAU; P.push(new V3(Math.cos(a) * 0.1755, -0.0875 - 0.045 * zig(a), Math.sin(a) * 0.1755)); } addMesh(c.torso, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P, true), IS_LITE ? 112 : 224, 0.0058, 6, true), HAT); } // orlo del colore del cappello
  addMesh(c.torso, new THREE.TorusGeometry(0.158, 0.018, 10, 48), MAT.leather, 0, 0.03, 0, Math.PI / 2);
  tl.push([rbox(0.06, 0.045, 0.02, 0.008).translate(0, 0.03, 0.172), 0xd9a441], [rbox(0.036, 0.024, 0.022, 0.004).translate(0, 0.03, 0.1725), 0x1a1210]);
  // colletto di feltro: le punte scendono sulle spalle e finiscono con un sonaglio
  if (K.job === 'neve') addMesh(c.torso, pelliccia(0.098, 0.034, 0.4, 7, 56, 14).scale(1, 1, 0.8), MAT.fur, 0, 0.274, 0.004, Math.PI / 2);
  else { addMesh(c.torso, collarGeo(), HAT, 0, 0.297, 0); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; tl.push([new THREE.SphereGeometry(0.0105, 12, 9).translate(Math.sin(a) * 0.163, 0.226, Math.cos(a) * 0.163), 0xd9a441]); } }
  if (!['falegname', 'dolci'].includes(K.job)) for (const y of [0.1, 0.16]) tl.push([new THREE.SphereGeometry(0.012, 12, 9).scale(1, 1, 0.6).translate(K.job === 'treno' ? 0.022 : 0, K.job === 'neve' ? y - 0.02 : y, profileR([[0.165, 0.0], [0.155, 0.1], [0.14, 0.2]], y) + 0.005), 0xd9a441]);
  const arm = (side) => {
    addMesh(c.torso, new THREE.SphereGeometry(1, 24, 18), TUN, side * 0.112, 0.222, 0, 0, 0, side * -0.55, 0.062, 0.05, 0.062);
    const sh = new THREE.Group(); sh.position.set(side * 0.147, 0.228, 0); c.torso.add(sh);
    addMesh(sh, crease(limb(0.054, 0.049, 0.036, 0.14, 32, 30), 0.005, 34, 14, v => smooth((-0.05 - v.y) / 0.04)), TUN);
    const el = new THREE.Group(); el.position.y = -0.14; sh.add(el);
    addMesh(el, crease(limb(0.036, 0.036, 0.042, 0.082, 32, 26), 0.005, 40, 14, v => smooth((-0.015 - v.y) / 0.03)), TUN);
    addMesh(el, pelliccia(0.037, 0.0165, 0.35, 8, 32, 8), MAT.fur, 0, -0.1, 0, Math.PI / 2);
    handOn(el, S, side, -0.108, 0.78);
    bakeNode(sh); bakeNode(el); return [sh, el];
  };
  [c.shL, c.elL] = arm(1); [c.shR, c.elR] = arm(-1);
  const leg = (side) => {
    const hp = new THREE.Group(); hp.position.set(side * 0.075, -0.06, 0); c.hips.add(hp);
    addMesh(hp, stripeLimb(limb(0.05, 0.047, 0.041, 0.17, 28, 26)), TIGHT);
    const kn = new THREE.Group(); kn.position.y = -0.17; hp.add(kn);
    addMesh(kn, stripeLimb(limb(0.041, 0.043, 0.034, 0.13, 28, 26).translate(0, -0.17, 0)).translate(0, 0.17, 0), TIGHT);
    addMesh(kn, taperTube([new V3(0, -0.15, -0.035), new V3(0, -0.175, 0.03), new V3(0, -0.17, 0.1), new V3(0, -0.13, 0.15), new V3(0, -0.095, 0.135)], 0.048, 0.012, 28, 12), SHOE); addMesh(kn, new THREE.TorusGeometry(0.041, 0.012, 10, 28), SHOE, 0, -0.118, -0.004, Math.PI / 2 - 0.1);
    addMesh(kn, new THREE.SphereGeometry(0.016, 10, 8), MAT.gold, 0, -0.088, 0.128);
    bakeNode(hp); bakeNode(kn); return [hp, kn];
  };
  [c.hipL, c.knL] = leg(1); [c.hipR, c.knR] = leg(-1);
  const h = c.head = new THREE.Group(); h.position.y = 0.3; c.torso.add(h);
  addMesh(h, sculpt(0.148, [1.01, 0.97, 0.95], [
    [0, -0.024, 0.138, 0.021, 0.036, 1, [0, 0.16, 1]], [0, 0.012, 0.138, 0.016, 0.008, 1.6, [0, 0, 1]], [0.014, -0.03, 0.142, 0.010, 0.007, 1, [0.7, 0, 0.7]],
    [0.055, 0.016, 0.125, 0.032, -0.021], [0.055, 0.06, 0.118, 0.022, 0.008], [0.08, -0.038, 0.108, 0.036, 0.030], [0, -0.118, 0.085, 0.030, 0.016],
    [0.043, -0.05, 0.122, 0.009, -0.006], [0.1, -0.1, 0.05, 0.05, -0.016]
  ], [[0, -0.022, 0.168, 0.028, 0.75], [0.08, -0.038, 0.115, 0.036, 0.85]], IS_LITE ? 72 : 96, IS_LITE ? 54 : 72), SF, 0, 0.15, 0);
  for (const sx of [-1, 1]) {
    const eg = taperTube([new V3(0, -0.055, 0), new V3(0, 0.0, 0.006), new V3(0, 0.055, 0.0), new V3(0, 0.105, -0.014)], 0.034, 0.004, 28, 22); { const p = eg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); if (p.getZ(i) > 0.004) p.setZ(i, p.getZ(i) - 0.03 * Math.exp(-(x * x) / 0.00022) * Math.exp(-((y - 0.0) ** 2) / 0.0022)); } eg.computeVertexNormals(); } const ear = addMesh(h, eg, S, sx * 0.165, 0.17, -0.01, 0.25, 0, sx * -1.2, 1, 1, 0.5); ear.userData.keep = true; c.earMeshes = (c.earMeshes || []).concat(ear);
    const lid = makeEye(h, sx * 0.0545, 0.166, 0.1165, 0.0385, L.eyes, S); c.lids.push(lid); if (K.job === 'neve') { const e = addMesh(lid, new THREE.TorusGeometry(0.0425, 0.0024, 6, 24, Math.PI * 0.8).rotateZ(Math.PI * 0.1).rotateX(Math.PI / 2), MAT.black); e.userData.keep = true; }
    addMesh(h, lock([[sx * 0.024, 0.216, 0.139], [sx * 0.054, 0.232, 0.134], [sx * 0.09, 0.216, 0.106]], K.job === 'neve' ? 0.0058 : 0.0088, 14, 8, 0.8), HAIR);
  }
  c.setMouth = makeMouth(h, K.hair === 'barbetta' ? 0.086 : 0.09, 0.1405, 0.036, 0.0165, 0.034, 0.13);
  elfHair(h, K.hair, HAIR); const bend = 0.18 + (o.look % 3) * 0.05; let hat;
  if (K.hat === 'capotreno') { hat = new THREE.Group(); hat.position.set(0, 0.25, 0); hat.rotation.x = -0.06; h.add(hat); const N = new THREE.MeshPhysicalMaterial({ color: 0x14264a, roughness: 0.7, sheen: 0.4 }); addMesh(hat, latheS([[0.156, -0.012], [0.16, 0.02], [0.158, 0.06], [0.178, 0.1], [0.182, 0.112], [0.17, 0.122], [0.08, 0.128], [0.001, 0.129]], 56, 40), N); { const vg = new THREE.CylinderGeometry(0.212, 0.212, 0.008, 40, 1, false, -1.05, 2.1), q = vg.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i); q.setY(i, q.getY(i) - 0.55 * Math.max(0, z - 0.13)); } vg.computeVertexNormals(); addMesh(hat, vg, MAT.black, 0, 0.0, 0.0); } addMesh(hat, tinted([[new THREE.TorusGeometry(0.161, 0.008, 8, 56).scale(1, 1, 1.6).rotateX(Math.PI / 2).translate(0, 0.028, 0), 0xd9a441], [new THREE.CylinderGeometry(0.026, 0.026, 0.01, 26).rotateX(Math.PI / 2).translate(0, 0.066, 0.162), 0xd9a441], [starGeo(0.018, 0.006).translate(0, 0.066, 0.17), 0xb01a22]]), TOY_MAT); }
  else if (K.hat === 'cuoco') { hat = new THREE.Group(); hat.position.set(0, 0.245, 0); hat.rotation.set(-0.08, 0, -0.06); h.add(hat); const W = cloth(0xeee6d8, { ds: 5, sheen: 0.4 }), puff = new THREE.SphereGeometry(1, 56, 30), q = puff.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x), k = 1 + 0.055 * Math.cos(a * 11) * (1 - y * y * 0.6); q.setXYZ(i, x * 0.19 * k, y * 0.105 + 0.03 * y * y, z * 0.19 * k); } puff.computeVertexNormals(); addMesh(hat, puff, W, 0, 0.165, 0); const band = new THREE.CylinderGeometry(0.157, 0.155, 0.1, 64, 4, true), b = band.attributes.position; for (let i = 0; i < b.count; i++) { const a = Math.atan2(b.getZ(i), b.getX(i)), k = 1 + 0.012 * Math.cos(a * 22); b.setX(i, b.getX(i) * k); b.setZ(i, b.getZ(i) * k); } band.computeVertexNormals(); addMesh(hat, band, W, 0, 0.045, 0); addMesh(hat, new THREE.TorusGeometry(0.157, 0.0065, 8, 56), MAT.red, 0, 0.02, 0, Math.PI / 2); }
  else { addMesh(h, pelliccia(0.148, 0.03, 0.4, 9), MAT.fur, 0, 0.25, 0, Math.PI / 2 - 0.08); hat = addMesh(h, crease(bentCone(0.154, 0.4, bend, 0.22, IS_LITE ? 48 : 72, IS_LITE ? 34 : 56), 0.012, 15, 8), HAT, 0, 0.255, 0, -0.08, 0, -0.1); addMesh(hat, new THREE.SphereGeometry(0.026, 14, 10), MAT.gold, bend, 0.4 - 0.22, 0); }
  elfTools(K.job, tl, hl); addMesh(c.torso, tinted(tl), TOY_MAT).userData.keep = true; if (hl.length) addMesh(h, tinted(hl), TOY_MAT).userData.keep = true;
  bakeNode(c.torso); bakeNode(h); if (hat.isGroup) bakeNode(hat); c.addJiggle(hat, hat.isGroup ? 0.35 : 1.6, 38, 4); for (const e of c.earMeshes) { c.addJiggle(e, 0.5, 90, 8); c.jiggles[c.jiggles.length - 1].ear = true; }
  c.root.scale.setScalar(s);
}
