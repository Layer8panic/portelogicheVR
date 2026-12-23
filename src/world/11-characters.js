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
  if (EYES.has(iris)) return EYES.get(iris); const m = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.4, clearcoat: 1, clearcoatRoughness: 0.02 });
  m.onBeforeCompile = sh => { sh.uniforms.tI = { value: TEX.iris }; sh.uniforms.uI = { value: new THREE.Color(iris) }; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vN0;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vN0 = normal;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vN0; uniform sampler2D tI; uniform vec3 uI;').replace('#include <map_fragment>', `{ vec3 n0 = normalize(vN0); float r = length(n0.xy) / 0.68; vec3 sc = mix(vec3(0.80, 0.77, 0.73), vec3(0.72, 0.42, 0.36), smoothstep(1.05, 1.75, r) * 0.55); float k = n0.z > 0.0 ? smoothstep(1.03, 0.94, r) : 0.0; vec3 tx = texture2D(tI, n0.xy / 1.36 + 0.5).rgb; vec3 ic = (uI * 1.5 + 0.03) * tx * 1.6; ic *= 0.55 + 0.7 * smoothstep(0.5, -0.6, n0.y); diffuseColor.rgb = mix(sc, ic, k); }`); };
  m.customProgramCacheKey = () => 'eye'; EYES.set(iris, m); return m;
}
function makeEye(parent, x, y, z, r, iris, lidMat) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); const e = addMesh(g, new THREE.SphereGeometry(r, 32, 24), iris === 0x1a0e08 ? DEER_EYE : eyeMat(iris)); e.rotation.y = -Math.sign(x) * 0.03;
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.09, 32, 16, 0, TAU, 0, Math.PI / 2), lidMat); lid.userData.keep = true; g.add(lid);
  const low = new THREE.Mesh(new THREE.SphereGeometry(r * 1.07, 32, 12, 0, TAU, Math.PI * 0.66, Math.PI * 0.34), lidMat); low.rotation.x = -0.12; g.add(low);
  return lid;
}
// pieghe della stoffa: creste orizzontali irregolari, più fitte dove il tessuto si accartoccia
function crease(g, amp, fy = 26, fx = 7, where = null) { const p = g.attributes.position, n = g.attributes.normal, v = new V3(), m = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i); const k = (ridged(v.x * fx, v.y * fy, v.z * fx, 3) - 0.55) * amp * 2 * (where ? where(v) : 1); p.setXYZ(i, v.x + m.x * k, v.y + m.y * k * 0.3, v.z + m.z * k); } g.computeVertexNormals(); return g; }
// mano con dita vere, leggermente chiuse
function handOn(el, mat, side, y, s) {
  const g = new THREE.Group(); g.position.set(0, y, 0.004); g.scale.setScalar(s); addMesh(el, new THREE.SphereGeometry(0.5, 20, 14), mat, 0, y - 0.03 * s, 0.004, 0, 0, 0, 0.052 * s, 0.075 * s, 0.085 * s);
  for (let k = 0; k < 4; k++) { const z = 0.03 - k * 0.0185, L = [0.05, 0.056, 0.052, 0.04][k]; const t = taperTube([new V3(side * 0.004, -0.05, z), new V3(side * 0.006, -0.05 - L * 0.55, z * 1.08), new V3(-side * 0.012, -0.05 - L, z * 1.05)], 0.0112, 0.0088, 12, 10); addMesh(el, t, mat, 0, y, 0.004, 0, 0, 0, s); addMesh(el, new THREE.SphereGeometry(0.0089, 12, 10), mat, -side * 0.012 * s, y + (-0.05 - L) * s, 0.004 + z * 1.05 * s, 0, 0, 0, s); }
  addMesh(el, taperTube([new V3(0, -0.012, 0.034), new V3(-side * 0.012, -0.034, 0.058), new V3(-side * 0.02, -0.062, 0.062)], 0.0135, 0.0098, 12, 10), mat, 0, y, 0.004, 0, 0, 0, s); addMesh(el, new THREE.SphereGeometry(0.0099, 12, 10), mat, -side * 0.02 * s, y - 0.062 * s, 0.004 + 0.062 * s, 0, 0, 0, s);
}
function profileR(pts, y) { for (let i = 0; i < pts.length - 1; i++) { const [r0, y0] = pts[i], [r1, y1] = pts[i + 1]; if (y >= y0 && y <= y1) return lerp(r0, r1, (y - y0) / (y1 - y0 || 1)); } return pts[pts.length - 1][0]; }

// Fumetto dei dialoghi: carta chiara, testo grande e scuro, nome del personaggio in una
// targhetta colorata e una barra che mostra quanto manca. Resta sempre alla stessa distanza
// di lettura (0,9–1,6 m) e alla stessa grandezza apparente, ovunque sia chi parla.
const BUBBLE_W = 2048, BUBBLE_H = 1024;
class Bubble {
  constructor() {
    this.c = mkCanvas(BUBBLE_W, BUBBLE_H); this.g = this.c.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8;
    this.sprite = new THREE.Group(); this.sprite.visible = false; this.sprite.userData.dynamic = true; scene.add(this.sprite);
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false });
    this.card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.mat); this.card.renderOrder = 990; this.card.raycast = () => {}; this.sprite.add(this.card);
    this.barMat = new THREE.MeshBasicMaterial({ color: 0xc8202c, transparent: true, opacity: 0.9, depthTest: false, depthWrite: false, toneMapped: false });
    this.bar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), this.barMat); this.bar.renderOrder = 991; this.bar.raycast = () => {}; this.sprite.add(this.bar);
    this.aspect = 2; this.pop = 1; this.frac = 1;
  }
  set(name, text, color) {
    const g = this.g, W = BUBBLE_W, PAD = 96, TW = W - PAD * 2; g.clearRect(0, 0, W, BUBBLE_H);
    // misura del testo: carattere grande, al massimo 4 righe
    let fs = 96, lines; const wrap = () => { g.font = `800 ${fs}px ${FONT}`; const out = []; let line = ''; for (const w of String(text).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > TW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; };
    lines = wrap(); while (lines.length > 4 && fs > 66) { fs -= 6; lines = wrap(); }
    const lh = Math.round(fs * 1.2), top = 122, bodyH = Math.max(1, lines.length) * lh, cardH = top + bodyH + 96, H = cardH + 74;
    // ombra, carta, bordo colorato e codina verso chi parla
    g.fillStyle = 'rgba(0,0,0,0.28)'; roundRect(g, 22, 30, W - 36, cardH, 70); g.fill();
    g.fillStyle = '#fffdf6'; roundRect(g, 10, 14, W - 36, cardH, 70); g.fill(); g.lineWidth = 14; g.strokeStyle = color; g.stroke();
    g.beginPath(); g.moveTo(W / 2 - 70, cardH + 6); g.lineTo(W / 2 - 8, H - 4); g.lineTo(W / 2 + 54, cardH + 6); g.closePath(); g.fillStyle = '#fffdf6'; g.fill(); g.stroke();
    g.fillStyle = '#fffdf6'; g.fillRect(W / 2 - 62, cardH - 8, 110, 22);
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
  // pos = punto sopra la testa di chi parla, eye = testa del giocatore
  place(pos, eye, dt, frac) {
    const S = this.sprite; S.position.copy(pos);
    if (eye) {
      // direzione orizzontale: sopra chi parla, ma mai oltre 22° dal centro dello sguardo
      const dx = pos.x - eye.x, dz = pos.z - eye.z, hd0 = Math.hypot(dx, dz) || 1, fw = camera.getWorldDirection(_v7);
      const af = Math.atan2(fw.x, fw.z), ad = Math.atan2(dx, dz); let dl = ad - af; dl = Math.atan2(Math.sin(dl), Math.cos(dl));
      const want = af + clamp(dl, -0.38, 0.38); if (this.ang === undefined || this.pop < 0.05) this.ang = want;
      let da = want - this.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); this.ang += da * Math.min(1, dt * 3.5);
      const dist = Math.hypot(hd0, pos.y - eye.y), d = clamp(dist, 1.1, 1.6), hor = d * hd0 / dist;
      // altezza comoda: tra 12° sotto e 16° sopra l'orizzonte degli occhi
      const el = clamp(Math.atan2(pos.y - eye.y, hd0), -0.21, 0.28);
      S.position.set(eye.x + Math.sin(this.ang) * hor, eye.y + Math.tan(el) * hor, eye.z + Math.cos(this.ang) * hor); S.lookAt(eye.x, eye.y, eye.z);
      this.pop = Math.min(1, this.pop + dt * 7); const w = 0.74 * d * (0.9 + 0.1 * easeOutBack(this.pop)), h = w / this.aspect;
      this.card.scale.set(w, h, 1); this.mat.opacity = this.pop;
      this.frac += (frac - this.frac) * Math.min(1, dt * 8); const full = w * 0.86, bw = full * clamp(this.frac, 0, 1), by = h / 2 - h * this.barFrac;
      this.bar.scale.set(Math.max(0.0001, bw), w * 0.0085, 1); this.bar.position.set(-full / 2 + bw / 2 - w * 0.008, by, 0.001); this.barMat.opacity = 0.8 * this.pop;
    }
  }
}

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
  // da lontano, nel visore: un'istantanea al posto di tutto il corpo
  setFar(f) { if (f === !!this.far) return; this.far = f; if (f && !this.lod) { this.lod = lodSnapshot(this.root, 0.014); this.root.add(this.lod); } this.hips.visible = !f; this.lod.visible = f; }
  headWorld(out) { return this.head.localToWorld(out.set(0, this.topY, 0)); }
  say(text, dur) { if (this.far) this.setFar(false); this.bubble.set(this.name, text, this.color); this.bubble.sprite.visible = true; this.talking = dur; this.talkDur = dur || 1; this.useBlips = !voice.speak(this, text); this.blipN = 0; this.blipT = 0; this.gestT = 0; if (/oh oh oh|ho ho|ah ah|ih ih/i.test(text)) this.laughT = 1.8; }
  hush() { if (this.bubble.sprite.visible) voice.stop(); this.bubble.sprite.visible = false; this.talking = 0; }
  placeAt(x, z, yaw) { this.root.position.set(x, 0, z); if (yaw !== undefined) this.root.rotation.y = yaw; this.walk = null; }
  walkTo(x, z, speed = 1.0, cb = null) { this.walk = { x, z, speed, cb }; this.mode = 'walk'; }
  setMode(m, dur = 0) { if (m === 'dance' && this.mode !== 'dance') this.danceStyle = (Math.random() * 3) | 0; this.mode = m; this.modeT = dur; this.fid = null; }
  // molla smorzata: il cappello e le orecchie seguono il corpo con un attimo di ritardo
  addJiggle(obj, gain = 1, k = 60, c = 7) { this.jiggles.push({ obj, bx: obj.rotation.x, bz: obj.rotation.z, x: 0, z: 0, vx: 0, vz: 0, gain, k, c }); }
  update(dt, t, head) {
    if (this.far) return;
    const P = this.p, s = this.scale, T = t + this.phase; let target = {};
    // camminata verso un punto
    if (this.walk) {
      const w = this.walk, dx = w.x - this.root.position.x, dz = w.z - this.root.position.z, d = Math.hypot(dx, dz);
      if (d < 0.05) { this.walk = null; this.mode = 'idle'; if (w.cb) w.cb(); }
      else { const yaw = Math.atan2(dx, dz); let dy = yaw - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.root.rotation.y += dy * (1 - Math.exp(-dt * 6)); const st = Math.min(d, w.speed * dt); this.root.position.x += dx / d * st; this.root.position.z += dz / d * st; const p0 = this.walkPh || 0; this.walkPh = p0 + dt * w.speed * 6.2 / s; if (Math.floor(p0 / Math.PI) !== Math.floor(this.walkPh / Math.PI)) footstep(this.root.position, this.kind === 'santa' ? 0.5 : 0.28); }
    }
    if (this.modeT > 0) { this.modeT -= dt; if (this.modeT <= 0 && this.mode !== 'walk' && this.mode !== 'sit') this.mode = 'idle'; }
    const m = this.mode;
    // posa di base
    target = { y: 0, yaw: 0, sway: 0.03 * Math.sin(T * 0.8), lean: 0.02 * Math.sin(T * 2), hy: 0, hp: 0, sLx: 0.05 * Math.sin(T * 1.1), sLz: 0.13, eL: -0.25, sRx: 0.05 * Math.sin(T * 1.2), sRz: -0.13, eR: -0.25, lLx: 0, kL: 0, lRx: 0, kR: 0, mouth: 0 };
    target.twist = 0; target.breath = 1 + 0.014 * Math.sin(T * 1.7);
    if (m === 'walk') { const ph = this.walkPh || 0; Object.assign(target, { y: Math.abs(Math.cos(ph)) * 0.03 * s, lLx: 0.6 * Math.sin(ph), lRx: -0.6 * Math.sin(ph), kL: Math.max(0, -Math.sin(ph)) * 1.0 + 0.1, kR: Math.max(0, Math.sin(ph)) * 1.0 + 0.1, sLx: -0.5 * Math.sin(ph), sRx: 0.5 * Math.sin(ph), eL: -0.45, eR: -0.45, lean: 0.08, twist: 0.12 * Math.sin(ph), sway: 0.04 * Math.cos(ph), hp: -0.03 * Math.abs(Math.cos(ph)) }); }
    else if (m === 'dance' && this.danceStyle === 1) {
      // twist: anche che ruotano, braccia piegate, ginocchia morbide
      const w = Math.sin(T * 6); Object.assign(target, { y: -0.03 * s + 0.02 * Math.abs(w) * s, yaw: 0.5 * w, twist: -0.6 * w, sLz: 0.9, sRz: -0.9, sLx: -0.6, sRx: -0.6, eL: -1.6, eR: -1.6, kL: 0.35 + 0.2 * w, kR: 0.35 - 0.2 * w, lLx: -0.2, lRx: -0.2, hp: 0.08 * Math.sin(T * 12), mouth: 0.4 });
      if (Math.abs(w) > 0.98 && this.jingleT <= 0 && this.kind === 'elf') { this.jingleT = 0.4; synth.play('jingle', 0.1, rnd(0.9, 1.2), this.headWorld(_v4)); }
    } else if (m === 'dance' && this.danceStyle === 2) {
      // calcetti alternati con le mani sui fianchi
      const ph = T * 4.5, kick = Math.max(0, Math.sin(ph)), kick2 = Math.max(0, -Math.sin(ph)), b = Math.abs(Math.sin(ph));
      Object.assign(target, { y: b * 0.06 * s, sLz: 0.75, sRz: -0.75, sLx: 0.25, sRx: 0.25, eL: -2.0, eR: -2.0, lLx: -1.0 * kick, kL: 0.2 * kick, lRx: -1.0 * kick2, kR: 0.2 * kick2, hy: 0.3 * Math.sin(ph * 0.5), sway: 0.08 * Math.sin(ph), mouth: 0.5 });
      if (b < 0.1 && this.hopPrev >= 0.1 && this.kind === 'elf' && this.jingleT <= 0) { this.jingleT = 0.3; synth.play('jingle', 0.1, rnd(0.9, 1.2), this.headWorld(_v4)); } this.hopPrev = b;
    }
    else if (m === 'dance') {
      const b = Math.abs(Math.sin(T * 5.5)); Object.assign(target, { y: b * 0.08 * s, yaw: Math.sin(T * 2.75) * 0.6, sLz: 2.3 + 0.5 * Math.sin(T * 5.5), sRz: -2.3 - 0.5 * Math.sin(T * 5.5 + Math.PI), eL: -0.6 - 0.4 * Math.sin(T * 5.5), eR: -0.6 - 0.4 * Math.cos(T * 5.5), lLx: -0.35 * Math.max(0, Math.sin(T * 5.5)), kL: 0.7 * Math.max(0, Math.sin(T * 5.5)), lRx: -0.35 * Math.max(0, -Math.sin(T * 5.5)), kR: 0.7 * Math.max(0, -Math.sin(T * 5.5)), mouth: 0.5 });
      if (this.spin <= 0 && Math.random() < dt * 0.25) this.spin = TAU;
      if (b < 0.15 && this.hopPrev >= 0.15 && this.kind === 'elf' && this.jingleT <= 0) { this.jingleT = 0.3; synth.play('jingle', 0.12, rnd(0.9, 1.2), this.headWorld(_v4)); }
      this.hopPrev = b;
    } else if (m === 'cheer') { const b = Math.abs(Math.sin(T * 6)); Object.assign(target, { y: b * 0.12 * s, sLz: 2.7, sRz: -2.7, eL: -0.3 + 0.3 * Math.sin(T * 12), eR: -0.3 + 0.3 * Math.cos(T * 12), kL: b * 0.4, kR: b * 0.4, mouth: 0.6 }); }
    else if (m === 'wave') { Object.assign(target, { sRz: -2.5, sRx: -0.2, eR: -0.5 + 0.45 * Math.sin(T * 9), sway: 0.06 * Math.sin(T * 4.5) }); }
    else if (m === 'work') { Object.assign(target, { sRx: -1.0 - 0.6 * Math.max(0, Math.sin(T * 6)), eR: -0.9, lean: 0.12, sLx: -0.6, eL: -1.0 }); }
    else if (m === 'eat') { const k = this.eatK || 0; Object.assign(target, { sRx: -0.35 - 1.0 * k, eR: -0.5 - 1.5 * k, sRz: -0.13 + 0.45 * k, hp: 0.12 * k }); }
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
    if (this.talking > 0) { this.talking -= dt; { const lv = voice.level(this); target.mouth = lv >= 0 ? lv : Math.max(target.mouth, 0.35 + 0.65 * Math.abs(Math.sin(T * 13) * Math.sin(T * 5.3))); } if (m === 'idle' || m === 'talk') {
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
    if (head && m !== 'walk') {
      this.root.updateMatrixWorld(); const l = this.root.worldToLocal(_v5.copy(head)); l.y -= this.headY; const yawT = Math.atan2(l.x, l.z);
      if (this.turnToPlayer && (m === 'idle' || m === 'wave' || m === 'cheer') && Math.abs(yawT) > 0.55 && !this.seat) this.root.rotation.y += clamp(yawT * 2.2, -1.6, 1.6) * dt;
      target.hy = clamp(yawT - target.yaw, -1.0, 1.0); target.hp += clamp(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -0.45, 0.45);
    }
    if (this.laughT > 0) { this.laughT -= dt; const k = Math.min(1, this.laughT); target.lean -= 0.18 * k; target.hp -= 0.22 * k; target.breath += 0.05 * k * Math.sin(T * 26); target.mouth = Math.max(target.mouth, 0.9 * k); if (m === 'idle' || m === 'talk') { target.sLx = -0.7 * k; target.sRx = -0.7 * k; target.eL = -1.2 * k; target.eR = -1.2 * k; } }
    if (this.spin > 0) { const st = Math.min(this.spin, dt * 8); this.spin -= st; this.root.rotation.y += st; }
    this.jingleT -= dt;
    if (target.hyOff) target.hy = clamp(target.hy + target.hyOff, -1.2, 1.2);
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
    this.shL.rotation.set(P.sLx, 0, P.sLz); this.shR.rotation.set(P.sRx, 0, P.sRz); this.elL.rotation.x = P.eL; this.elR.rotation.x = P.eR;
    this.hipL.rotation.x = P.lLx; this.hipR.rotation.x = P.lRx; this.knL.rotation.x = P.kL; this.knR.rotation.x = P.kR;
    if (this.mouth) this.mouth.scale.y = this.mouthBase * (0.4 + clamp(P.mouth, 0, 1.2) * 1.6);
    // battito delle palpebre
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 1; this.blinkT = rnd(2, 5); }
    this.blink = Math.max(0, this.blink - dt * 7); const lidA = lerp(this.lidOpen, this.lidClosed, this.blink > 0.5 ? (1 - this.blink) * 2 : this.blink * 2);
    for (const l of this.lids) l.rotation.x = lidA;
    if (this.blob) this.blob.visible = !this.seat;
    // fumetto sopra la testa
    if (this.bubble.sprite.visible) { const bp = this.headWorld(_v6.set(0, 0, 0)); bp.y += 0.34 * this.scale; this.bubble.place(bp, head || camera.position, dt, this.talking / (this.talkDur || 1)); }
  }
}
// barba scolpita: un corpo solo che scende dalle basette al petto, a ciocche ondulate che finiscono a punta
function beardGeo() {
  const W = IS_LITE ? 80 : 112, H = IS_LITE ? 52 : 72, g = new THREE.SphereGeometry(1, W, H), p = g.attributes.position, n = new V3();
  for (let i = 0; i < p.count; i++) { n.fromBufferAttribute(p, i); const t = Math.acos(clamp(n.y, -1, 1)) / Math.PI, a = Math.atan2(n.x, n.z), ring = Math.pow(Math.sin(Math.PI * clamp(t, 0, 1)), 0.55);
    const f = Math.abs(Math.sin(a)), top = lerp(0.056, 0.165, smooth((f - 0.35) / 0.6)), y = lerp(top, -0.30, Math.pow(t, 1.05)), v = clamp((top - y) / 0.35, 0, 1);
    // davanti segue il petto: la barba ci si appoggia sopra, non ci entra dentro
    const w = lerp(0.158, 0.185, smooth(v / 0.35)) * (1 - 0.66 * smooth((v - 0.35) / 0.65)), chest = y > -0.02 ? 0 : profileR([[0.445, -0.5], [0.43, -0.35], [0.37, -0.2], [0.27, -0.07], [0.15, 0.02]], y) + 0.07, d = lerp(0.112, 0.085, v), zc = Math.max(lerp(0.052, 0.12, smooth(v)), chest - d);
    const lock = Math.sin(a * 9 + 1.6 * Math.sin(v * 7 + a * 2)) * 0.5 + 0.5, fine = ridged(Math.sin(a) * 9 + Math.sin(v * 9) * 0.5, v * 2.2, Math.cos(a) * 9, 3), k = 1 + (lock - 0.5) * 0.085 * smooth(v * 3) + (fine - 0.5) * 0.07;
    p.setXYZ(i, Math.sin(a) * w * ring * k, y - 0.03 * lock * smooth((v - 0.55) / 0.45), zc + Math.cos(a) * d * ring * k); }
  g.computeVertexNormals(); return g;
}
function whiskerGeo(sx) { // baffo: grosso al centro, arricciato in punta
  const g = taperTube([new V3(sx * 0.004, 0.107, 0.158), new V3(sx * 0.045, 0.098, 0.163), new V3(sx * 0.092, 0.086, 0.14), new V3(sx * 0.13, 0.1, 0.108), new V3(sx * 0.145, 0.124, 0.098)], 0.0235, 0.006, IS_LITE ? 32 : 56, IS_LITE ? 14 : 24), p = g.attributes.position, m = g.attributes.normal, v = new V3(), q = new V3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); q.fromBufferAttribute(m, i); const k = (Math.sin(Math.atan2(q.y, q.z) * 6 + v.x * 34 * sx) * 0.5) * 0.0032; p.setXYZ(i, v.x + q.x * k, v.y + q.y * k, v.z + q.z * k); } g.computeVertexNormals(); return g;
}
function buildSanta(c) {
  const R = MAT.velvetRed, F = MAT.fur, S = SKIN_SANTA, BOOT = MAT.leather, GLOVE = MAT.leather, SF = SKIN_SANTA_F, BEARD = furry(0xf1ece2, { len: 0.011, den: 300, grav: 0.55, curl: 0.25 }), HAIRS = furry(0xf1ece2, { len: 0.012, den: 280, grav: 0.5, curl: 0.3 });
  c.scale = 1; c.hipY = 0.92; c.headY = 1.65; c.topY = 0.62; c.lidOpen = -0.42; c.lidClosed = 1.55; c.color = '#c8202c';
  c.hips = new THREE.Group(); c.hips.position.y = c.hipY; c.root.add(c.hips);
  c.torso = new THREE.Group(); c.hips.add(c.torso);
  const prof = [[0.001, -0.2], [0.36, -0.18], [0.42, -0.05], [0.445, 0.1], [0.43, 0.25], [0.37, 0.4], [0.27, 0.53], [0.15, 0.6], [0.001, 0.63]];
  addMesh(c.torso, crease(latheS(prof, 128, 110), 0.02, 8, 4, v => 0.35 + 0.9 * Math.exp(-Math.pow((v.y - 0.05) / 0.12, 2)) + 0.5 * smooth((v.y - 0.3) / 0.2)), R);
  addMesh(c.torso, fluffyTorus(0.365, 0.06, 0.45, 7), F, 0, -0.165, 0, Math.PI / 2);
  const strip = []; for (let y = -0.15; y <= 0.56; y += 0.04) strip.push(new V3(0, y, profileR(prof, y) + 0.012));
  addMesh(c.torso, taperTube(strip, 0.04, 0.032, 30, 10), F);
  const bR = profileR(prof, 0.05) + 0.006; addMesh(c.torso, new THREE.TorusGeometry(bR, 0.036, 12, 64), MAT.leather, 0, 0.05, 0, Math.PI / 2, 0, 0, 1, 1, 1.25);
  addMesh(c.torso, rbox(0.15, 0.11, 0.035, 0.015), MAT.gold, 0, 0.05, bR + 0.03); addMesh(c.torso, rbox(0.08, 0.05, 0.04, 0.01), std(0x1a1210, 0.35), 0, 0.05, bR + 0.04);
  for (const y of [0.22, 0.34, 0.46]) addMesh(c.torso, new THREE.SphereGeometry(0.018, 10, 8), MAT.gold, 0.04, y, profileR(prof, y) + 0.04);
  addMesh(c.torso, fluffyTorus(0.15, 0.05, 0.45, 8), F, 0, 0.58, 0, Math.PI / 2);
  bakeNode(c.torso);
  // braccia
  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.37, 0.44, 0); c.torso.add(sh);
    addMesh(sh, new THREE.SphereGeometry(0.1, 32, 24), R); addMesh(sh, crease(new THREE.CapsuleGeometry(0.09, 0.22, 24, 48).translate(0, 0, 0), 0.026, 15, 5), R, 0, -0.15, 0);
    const el = new THREE.Group(); el.position.y = -0.31; sh.add(el);
    addMesh(el, crease(new THREE.CapsuleGeometry(0.08, 0.18, 24, 48), 0.026, 18, 5), R, 0, -0.12, 0);
    addMesh(el, fluffyTorus(0.08, 0.035, 0.4, 7, 40, 10), F, 0, -0.25, 0, Math.PI / 2);
    handOn(el, GLOVE, side, -0.27, 1.35);
    bakeNode(sh); bakeNode(el); return [sh, el];
  };
  [c.shL, c.elL] = arm(1); [c.shR, c.elR] = arm(-1);
  // gambe e stivali
  const leg = (side) => {
    const hp = new THREE.Group(); hp.position.set(side * 0.16, -0.12, 0); c.hips.add(hp);
    addMesh(hp, crease(new THREE.CapsuleGeometry(0.108, 0.24, 24, 48), 0.028, 13, 5), R, 0, -0.18, 0);
    const kn = new THREE.Group(); kn.position.y = -0.4; hp.add(kn);
    addMesh(kn, crease(new THREE.CapsuleGeometry(0.095, 0.2, 24, 48), 0.009, 22, 5, v => smooth((0.02 - v.y) / 0.06)), BOOT, 0, -0.13, 0);
    addMesh(kn, fluffyTorus(0.1, 0.035, 0.4, 7, 40, 10), F, 0, -0.02, 0, Math.PI / 2);
    addMesh(kn, new THREE.SphereGeometry(0.1, 48, 32), BOOT, 0, -0.33, 0.06, 0, 0, 0, 0.95, 0.62, 1.55);
    addMesh(kn, rbox(0.17, 0.03, 0.32, 0.012), std(0x2a1a10, 0.6), 0, -0.375, 0.06);
    bakeNode(hp); bakeNode(kn); return [hp, kn];
  };
  [c.hipL, c.knL] = leg(1); [c.hipR, c.knR] = leg(-1);
  // testa
  const h = c.head = new THREE.Group(); h.position.y = 0.6; c.torso.add(h);
  addMesh(h, sculpt(0.158, [1, 1.04, 0.98], [
    [0, -0.004, 0.152, 0.034, 0.058, 1, [0, -0.12, 1]], [0, 0.045, 0.152, 0.022, 0.018, 1.7, [0, 0, 1]], [0.024, -0.014, 0.16, 0.018, 0.018, 1, [0.6, 0, 0.8]], [0.02, -0.022, 0.16, 0.007, -0.008], // naso
    [0.056, 0.046, 0.14, 0.030, -0.022], [0.056, 0.082, 0.135, 0.026, 0.011], [0.056, 0.010, 0.142, 0.013, 0.006, 0.7], [0.083, -0.022, 0.118, 0.042, 0.022], // orbite, arcate, borse, zigomi
    [0.052, -0.045, 0.145, 0.013, -0.008, 2.2], [0, 0.10, 0.12, 0.006, -0.003, 0.5], [0, 0.115, 0.11, 0.006, -0.003, 0.4], [0, 0.072, 0.15, 0.007, -0.004, 2]
  ], [[0, 0, 0.2, 0.045, 0.95], [0.083, -0.022, 0.13, 0.05, 0.85], [0.157, 0, 0, 0.04, 0.6]], 128, 96), SF, 0, 0.16, 0);
  for (const sx of [-1, 1]) { addMesh(h, new THREE.SphereGeometry(0.036, 24, 18), S, sx * 0.16, 0.16, -0.005, 0, sx * 0.35, 0, 0.45, 1.15, 0.8); addMesh(h, new THREE.TorusGeometry(0.026, 0.008, 10, 28), S, sx * 0.168, 0.164, 0, 0, sx * 1.15, 0, 0.8, 1.25, 1); }
  for (const sx of [-1, 1]) c.lids.push(makeEye(h, sx * 0.056, 0.203, 0.127, 0.0275, 0x3f6ea8, S));
  for (const sx of [-1, 1]) addMesh(h, taperTube([new V3(sx * 0.024, 0.244, 0.158), new V3(sx * 0.055, 0.258, 0.152), new V3(sx * 0.092, 0.246, 0.126)], 0.013, 0.007, 20, 10), HAIRS);
  const glasses = MAT.gold;
  for (const sx of [-1, 1]) addMesh(h, new THREE.TorusGeometry(0.036, 0.0026, 10, 48), glasses, sx * 0.054, 0.198, 0.176, 0, sx * 0.16, 0, 1, 0.88, 1);
  addMesh(h, new THREE.TorusGeometry(0.02, 0.0024, 8, 20, Math.PI), glasses, 0, 0.198, 0.181); for (const sx of [-1, 1]) addMesh(h, taperTube([new V3(sx * 0.09, 0.205, 0.168), new V3(sx * 0.14, 0.21, 0.09), new V3(sx * 0.163, 0.205, 0.0)], 0.0022, 0.0022, 16, 6), glasses);
  c.mouth = addMesh(h, new THREE.SphereGeometry(0.026, 20, 14), std(0x4a1614, 0.35), 0, 0.079, 0.139, 0.25, 0, 0, 1.15, 0.4, 0.6); c.mouth.userData.keep = true; c.mouthBase = 0.4;
  addMesh(h, beardGeo(), BEARD); for (const sx of [-1, 1]) addMesh(h, whiskerGeo(sx), BEARD);
  addMesh(h, fluffy(0.17, 0.07, 6, 72, 54, 9), HAIRS, 0, 0.13, -0.045, 0, 0, 0, 1.02, 0.86, 0.86);
  addMesh(h, fluffyTorus(0.158, 0.048, 0.45, 8), F, 0, 0.275, -0.01, Math.PI / 2 - 0.12);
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
function buildElf(c, o) {
  const L = ELF_LOOKS[o.look % ELF_LOOKS.length], S = SKINS[L.skin], s = o.scale || 1;
  const deep = c => new THREE.Color(c).multiplyScalar(0.62).getHex(), TUN = cloth(deep(L.tunic), { ds: 6 }), SF = SKINS_F[L.skin];
  const HAT = cloth(deep(L.hat), { ds: 6 }), HAIR = furry(deep(L.hair), { len: 0.026, den: 230, grav: 0.8, curl: 0.55 }), TIGHT = cloth(0xffffff, { ds: [6, 10], sheen: 0.2 }); TIGHT.map = L.tights === 'red' ? TEX.tightsRed : TEX.tightsGreen;
  const SHOE = MAT.leather.clone(); SHOE.userData = {}; patch(SHOE, {}); SHOE.color.setHex(deep(L.hat === 0xffffff || L.hat === 0xf2f2f2 ? 0xa0202a : L.hat));
  c.scale = s; c.hipY = 0.44; c.headY = 0.95; c.topY = 0.55; c.lidOpen = -0.5; c.lidClosed = 1.55; c.color = L.color;
  c.hips = new THREE.Group(); c.hips.position.y = c.hipY; c.root.add(c.hips);
  c.torso = new THREE.Group(); c.hips.add(c.torso);
  const tg = latheS([[0.001, -0.1], [0.175, -0.085], [0.165, 0.0], [0.155, 0.1], [0.14, 0.2], [0.105, 0.27], [0.05, 0.3], [0.001, 0.31]], 112, 72); crease(tg, 0.006, 16, 10, v => 0.4 + Math.exp(-Math.pow((v.y - 0.03) / 0.06, 2)));
  { const p = tg.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y < -0.06) { const a = Math.atan2(v.z, v.x), f = Math.abs(((a / TAU * 14) % 1 + 1) % 1 * 2 - 1); v.y -= 0.045 * f; } p.setXYZ(i, v.x, v.y, v.z); } tg.computeVertexNormals(); }
  addMesh(c.torso, tg, TUN);
  addMesh(c.torso, new THREE.TorusGeometry(0.158, 0.018, 10, 48), MAT.leather, 0, 0.03, 0, Math.PI / 2);
  addMesh(c.torso, rbox(0.06, 0.045, 0.02, 0.008), MAT.gold, 0, 0.03, 0.172);
  const col = new THREE.ExtrudeGeometry(starShape(0.15, 0.085, 8), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }); col.rotateX(-Math.PI / 2);
  addMesh(c.torso, col, HAT, 0, 0.285, 0);
  for (const y of [0.1, 0.18]) addMesh(c.torso, new THREE.SphereGeometry(0.013, 8, 6), MAT.gold, 0, y, profileR([[0.165, 0.0], [0.155, 0.1], [0.14, 0.2]], y) + 0.008);
  bakeNode(c.torso);
  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.145, 0.235, 0); c.torso.add(sh);
    addMesh(sh, crease(new THREE.CapsuleGeometry(0.038, 0.09, 16, 32), 0.008, 38, 14), TUN, 0, -0.065, 0);
    const el = new THREE.Group(); el.position.y = -0.14; sh.add(el);
    addMesh(el, crease(new THREE.CapsuleGeometry(0.034, 0.07, 16, 32), 0.008, 42, 14), TUN, 0, -0.05, 0);
    addMesh(el, fluffyTorus(0.036, 0.016, 0.35, 8, 32, 8), MAT.fur, 0, -0.1, 0, Math.PI / 2);
    handOn(el, S, side, -0.108, 0.72);
    bakeNode(sh); bakeNode(el); return [sh, el];
  };
  [c.shL, c.elL] = arm(1); [c.shR, c.elR] = arm(-1);
  const leg = (side) => {
    const hp = new THREE.Group(); hp.position.set(side * 0.075, -0.06, 0); c.hips.add(hp);
    addMesh(hp, new THREE.CapsuleGeometry(0.043, 0.1, 12, 28), TIGHT, 0, -0.08, 0);
    const kn = new THREE.Group(); kn.position.y = -0.17; hp.add(kn);
    addMesh(kn, new THREE.CapsuleGeometry(0.039, 0.09, 12, 28), TIGHT, 0, -0.07, 0);
    addMesh(kn, taperTube([new V3(0, -0.15, -0.035), new V3(0, -0.175, 0.03), new V3(0, -0.17, 0.1), new V3(0, -0.13, 0.15), new V3(0, -0.095, 0.135)], 0.048, 0.012, 28, 12), SHOE);
    addMesh(kn, new THREE.SphereGeometry(0.016, 10, 8), MAT.gold, 0, -0.088, 0.128);
    bakeNode(hp); bakeNode(kn); return [hp, kn];
  };
  [c.hipL, c.knL] = leg(1); [c.hipR, c.knR] = leg(-1);
  const BROW = furry(deep(L.hair), { len: 0.007, den: 420, grav: 0.4, curl: 0.2, k: 0.5 }); const h = c.head = new THREE.Group(); h.position.y = 0.3; c.torso.add(h);
  addMesh(h, sculpt(0.148, [1, 0.98, 0.95], [
    [0, -0.022, 0.138, 0.022, 0.034, 1, [0, 0.12, 1]], [0, 0.012, 0.138, 0.016, 0.010, 1.6, [0, 0, 1]], [0.014, -0.03, 0.142, 0.010, 0.008, 1, [0.7, 0, 0.7]],
    [0.055, 0.016, 0.125, 0.030, -0.020], [0.055, 0.058, 0.118, 0.022, 0.009], [0.055, -0.020, 0.125, 0.012, 0.005, 0.6], [0.082, -0.045, 0.105, 0.036, 0.020], [0, -0.115, 0.085, 0.032, 0.014],
    [0, -0.066, 0.13, 0.011, -0.007, 0.35], [0, -0.078, 0.128, 0.011, 0.006, 0.6], [0.036, -0.055, 0.125, 0.010, -0.006]
  ], [[0, -0.02, 0.165, 0.03, 0.6], [0.082, -0.045, 0.11, 0.038, 0.55], [0, -0.072, 0.135, 0.016, 0.5]], 96, 72), SF, 0, 0.15, 0);
  for (const sx of [-1, 1]) {
    const eg = taperTube([new V3(0, -0.055, 0), new V3(0, 0.0, 0.006), new V3(0, 0.055, 0.0), new V3(0, 0.105, -0.014)], 0.034, 0.004, 28, 22); { const p = eg.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), x = p.getX(i); if (p.getZ(i) > 0.004) p.setZ(i, p.getZ(i) - 0.03 * Math.exp(-(x * x) / 0.00022) * Math.exp(-((y - 0.0) ** 2) / 0.0022)); } eg.computeVertexNormals(); } const ear = addMesh(h, eg, S, sx * 0.165, 0.17, -0.01, 0.25, 0, sx * -1.2, 1, 1, 0.5); ear.userData.keep = true; c.earMeshes = (c.earMeshes || []).concat(ear);
    c.lids.push(makeEye(h, sx * 0.055, 0.165, 0.118, 0.036, L.eyes, S));
    addMesh(h, taperTube([new V3(sx * 0.03, 0.212, 0.137), new V3(sx * 0.056, 0.223, 0.13), new V3(sx * 0.085, 0.212, 0.108)], 0.006, 0.003, 14, 8), BROW);
  }
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0048, 10, 32, Math.PI), std(0x6e2420, 0.35)); smile.position.set(0, 0.09, 0.136); smile.rotation.x = 0.12; smile.rotation.z = Math.PI; smile.userData.keep = true; h.add(smile); c.mouth = smile; c.mouthBase = 1;
  for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) addMesh(h, fluffy(0.055, 0.3, 5, 28, 20, k * 3 + sx), HAIR, sx * (0.09 + k * 0.025), 0.2 - k * 0.04, -0.03 - k * 0.03);
  addMesh(h, fluffy(0.07, 0.3, 5, 32, 24, 11), HAIR, 0, 0.228, 0.075, 0, 0, 0, 1.3, 0.42, 0.7);
  addMesh(h, fluffyTorus(0.148, 0.03, 0.4, 9), MAT.fur, 0, 0.25, 0, Math.PI / 2 - 0.08);
  const bend = 0.18 + (o.look % 3) * 0.05;
  const hat = addMesh(h, crease(bentCone(0.154, 0.4, bend, 0.22, 72, 56), 0.012, 15, 8), HAT, 0, 0.255, 0, -0.08, 0, -0.1);
  addMesh(hat, new THREE.SphereGeometry(0.026, 14, 10), MAT.gold, bend, 0.4 - 0.22, 0);
  bakeNode(h); c.addJiggle(hat, 1.6, 38, 4); for (const e of c.earMeshes) { c.addJiggle(e, 0.5, 90, 8); c.jiggles[c.jiggles.length - 1].ear = true; }
  c.root.scale.setScalar(s);
}
