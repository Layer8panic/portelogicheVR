'use strict';
/* =========================================================
   PERSONAGGI: Babbo Natale ed elfi (stile fiabesco, scheletro animato)
   ========================================================= */
const SKIN_SANTA = std(0xf4c3a4, 0.55);
const SKINS = [0xf7d2b6, 0xeebc98, 0xd59a70, 0x9a6440].map(c => std(c, 0.55));
const EYE_W = std(0xffffff, 0.15), PUPIL = std(0x0e0e12, 0.1), HILITE = new THREE.MeshBasicMaterial({ color: 0xffffff });
function makeEye(parent, x, y, z, r, iris, lidMat) {
  const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
  addMesh(g, new THREE.SphereGeometry(r, 20, 14), EYE_W);
  addMesh(g, new THREE.SphereGeometry(r * 0.58, 16, 12), std(iris, 0.25), 0, 0, r * 0.8, 0, 0, 0, 1, 1, 0.4);
  addMesh(g, new THREE.SphereGeometry(r * 0.3, 12, 10), PUPIL, 0, 0, r * 0.93, 0, 0, 0, 1, 1, 0.45);
  addMesh(g, new THREE.SphereGeometry(r * 0.13, 8, 6), HILITE, r * 0.22, r * 0.25, r * 0.98);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(r * 1.1, 18, 10, 0, TAU, 0, Math.PI / 2), lidMat); lid.userData.keep = true; g.add(lid);
  return lid;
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
    this.kind = kind; this.voiceId = o.voice || (kind === 'santa' ? 'santa' : 'elf0'); this.name = o.name || 'Babbo Natale'; this.pitch = o.pitch || 1; this.color = o.color || '#c8202c';
    this.root = new THREE.Group(); this.root.userData.dynamic = true; scene.add(this.root);
    this.mode = 'idle'; this.modeT = 0; this.talking = 0; this.blink = 0; this.blinkT = rnd(1, 4); this.lids = []; this.phase = Math.random() * 10;
    this.walk = null; this.spin = 0; this.hopPrev = 0; this.jingleT = 0; this.blipT = 0; this.turnToPlayer = true; this.seat = null;
    this.p = { y: 0, yaw: 0, sway: 0, lean: 0, hy: 0, hp: 0, sLx: 0, sLz: 0.12, eL: -0.2, sRx: 0, sRz: -0.12, eR: -0.2, lLx: 0, kL: 0, lRx: 0, kR: 0, mouth: 0 };
    this.jiggles = []; this.fid = null; this.fidT = rnd(3, 7); this.gest = 0; this.gestT = 0; this.danceStyle = 0; this.laughT = 0;
    this.prevPos = new V3(); this.vel = new V3(); this.acc = new V3(); this.hadPrev = false;
    if (kind === 'santa') buildSanta(this); else buildElf(this, o);
    this.bubble = new Bubble();
  }
  headWorld(out) { return this.head.localToWorld(out.set(0, this.topY, 0)); }
  say(text, dur) { const vd = voice.duration(this, text); if (vd) dur = Math.max(dur || 0, vd + 0.6); this.bubble.set(this.name, text, this.color); this.bubble.sprite.visible = true; this.talking = dur; this.talkDur = dur || 1; this.dubbed = voice.speak(this, text); this.useBlips = !this.dubbed; this.blipN = 0; this.blipT = 0; this.gestT = 0; if (/oh oh oh|ho ho|ah ah|ih ih/i.test(text)) this.laughT = 1.8; }
  hush() { this.bubble.sprite.visible = false; this.talking = 0; voice.stop(this); this.dubbed = false; }
  placeAt(x, z, yaw) { this.root.position.set(x, 0, z); if (yaw !== undefined) this.root.rotation.y = yaw; this.walk = null; }
  walkTo(x, z, speed = 1.0, cb = null) { this.walk = { x, z, speed, cb }; this.mode = 'walk'; }
  setMode(m, dur = 0) { if (m === 'dance' && this.mode !== 'dance') this.danceStyle = (Math.random() * 3) | 0; this.mode = m; this.modeT = dur; this.fid = null; }
  // molla smorzata: il cappello e le orecchie seguono il corpo con un attimo di ritardo
  addJiggle(obj, gain = 1, k = 60, c = 7) { this.jiggles.push({ obj, bx: obj.rotation.x, bz: obj.rotation.z, x: 0, z: 0, vx: 0, vz: 0, gain, k, c }); }
  update(dt, t, head) {
    const P = this.p, s = this.scale, T = t + this.phase; let target = {};
    // camminata verso un punto
    if (this.walk) {
      const w = this.walk, dx = w.x - this.root.position.x, dz = w.z - this.root.position.z, d = Math.hypot(dx, dz);
      if (d < 0.05) { this.walk = null; this.mode = 'idle'; if (w.cb) w.cb(); }
      else { const yaw = Math.atan2(dx, dz); let dy = yaw - this.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); this.root.rotation.y += clamp(dy, -dt * 5, dt * 5); const st = Math.min(d, w.speed * dt); this.root.position.x += dx / d * st; this.root.position.z += dz / d * st; this.walkPh = (this.walkPh || 0) + dt * w.speed * 7 / s; }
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
    if (this.talking > 0) { this.talking -= dt; if (this.dubbed) { const lv = voice.level(this); this.mouthLv = lerp(this.mouthLv || 0, lv < 0 ? 0 : clamp(lv * 7, 0, 1), Math.min(1, dt * 25)); target.mouth = Math.max(target.mouth, this.mouthLv); } else target.mouth = Math.max(target.mouth, 0.35 + 0.65 * Math.abs(Math.sin(T * 17))); if (m === 'idle' || m === 'talk') {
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
      if (this.turnToPlayer && (m === 'idle' || m === 'wave' || m === 'cheer') && Math.abs(yawT) > 0.55 && !this.seat) this.root.rotation.y += clamp(yawT, -dt * 1.8, dt * 1.8);
      target.hy = clamp(yawT - target.yaw, -1.0, 1.0); target.hp += clamp(-Math.atan2(l.y, Math.hypot(l.x, l.z)), -0.45, 0.45);
    }
    if (this.laughT > 0) { this.laughT -= dt; const k = Math.min(1, this.laughT); target.lean -= 0.18 * k; target.hp -= 0.22 * k; target.breath += 0.05 * k * Math.sin(T * 26); target.mouth = Math.max(target.mouth, 0.9 * k); if (m === 'idle' || m === 'talk') { target.sLx = -0.7 * k; target.sRx = -0.7 * k; target.eL = -1.2 * k; target.eR = -1.2 * k; } }
    if (this.spin > 0) { const st = Math.min(this.spin, dt * 8); this.spin -= st; this.root.rotation.y += st; }
    this.jingleT -= dt;
    if (target.hyOff) target.hy = clamp(target.hy + target.hyOff, -1.2, 1.2);
    const k = Math.min(1, dt * 10); for (const key in target) { if (key === 'hyOff') continue; if (P[key] === undefined) P[key] = target[key]; P[key] += (target[key] - P[key]) * k; }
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
    if (this.mouth) this.mouth.scale.y = this.mouthBase * (0.4 + P.mouth * 1.6);
    // battito delle palpebre
    this.blinkT -= dt; if (this.blinkT <= 0) { this.blink = 1; this.blinkT = rnd(2, 5); }
    this.blink = Math.max(0, this.blink - dt * 7); const lidA = lerp(this.lidOpen, this.lidClosed, this.blink > 0.5 ? (1 - this.blink) * 2 : this.blink * 2);
    for (const l of this.lids) l.rotation.x = lidA;
    // fumetto sopra la testa
    if (this.bubble.sprite.visible) { const bp = this.headWorld(_v6.set(0, 0, 0)); bp.y += 0.34 * this.scale; this.bubble.place(bp, head || camera.position, dt, this.talking / (this.talkDur || 1)); }
  }
}
function buildSanta(c) {
  const R = MAT.velvetRed, F = MAT.fur, S = SKIN_SANTA, BOOT = std(0x16161a, 0.25), GLOVE = std(0xf7f2e8, 0.7);
  c.scale = 1; c.hipY = 0.92; c.headY = 1.65; c.topY = 0.62; c.lidOpen = -0.75; c.lidClosed = 1.55; c.color = '#c8202c';
  c.hips = new THREE.Group(); c.hips.position.y = c.hipY; c.root.add(c.hips);
  c.torso = new THREE.Group(); c.hips.add(c.torso);
  const prof = [[0.001, -0.2], [0.36, -0.18], [0.42, -0.05], [0.445, 0.1], [0.43, 0.25], [0.37, 0.4], [0.27, 0.53], [0.15, 0.6], [0.001, 0.63]];
  addMesh(c.torso, latheS(prof, 48, 44), R);
  addMesh(c.torso, fluffyTorus(0.365, 0.06, 0.45, 7), F, 0, -0.165, 0, Math.PI / 2);
  const strip = []; for (let y = -0.15; y <= 0.56; y += 0.04) strip.push(new V3(0, y, profileR(prof, y) + 0.012));
  addMesh(c.torso, taperTube(strip, 0.04, 0.032, 30, 10), F);
  const bR = profileR(prof, 0.05) + 0.006; addMesh(c.torso, new THREE.TorusGeometry(bR, 0.036, 12, 64), std(0x1a1210, 0.35), 0, 0.05, 0, Math.PI / 2);
  addMesh(c.torso, rbox(0.15, 0.11, 0.035, 0.015), MAT.gold, 0, 0.05, bR + 0.03); addMesh(c.torso, rbox(0.08, 0.05, 0.04, 0.01), std(0x1a1210, 0.35), 0, 0.05, bR + 0.04);
  for (const y of [0.22, 0.34, 0.46]) addMesh(c.torso, new THREE.SphereGeometry(0.018, 10, 8), MAT.gold, 0.04, y, profileR(prof, y) + 0.04);
  addMesh(c.torso, fluffyTorus(0.15, 0.05, 0.45, 8), F, 0, 0.58, 0, Math.PI / 2);
  bakeNode(c.torso);
  // braccia
  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.37, 0.44, 0); c.torso.add(sh);
    addMesh(sh, new THREE.SphereGeometry(0.1, 16, 12), R); addMesh(sh, new THREE.CapsuleGeometry(0.088, 0.22, 6, 14), R, 0, -0.15, 0);
    const el = new THREE.Group(); el.position.y = -0.31; sh.add(el);
    addMesh(el, new THREE.CapsuleGeometry(0.078, 0.18, 6, 14), R, 0, -0.12, 0);
    addMesh(el, fluffyTorus(0.08, 0.035, 0.4, 7, 40, 10), F, 0, -0.25, 0, Math.PI / 2);
    addMesh(el, new THREE.SphereGeometry(0.068, 16, 12), GLOVE, 0, -0.32, 0.01, 0, 0, 0, 1, 1.15, 0.85);
    addMesh(el, new THREE.SphereGeometry(0.028, 10, 8), GLOVE, side * -0.045, -0.29, 0.05);
    bakeNode(sh); bakeNode(el); return [sh, el];
  };
  [c.shL, c.elL] = arm(1); [c.shR, c.elR] = arm(-1);
  // gambe e stivali
  const leg = (side) => {
    const hp = new THREE.Group(); hp.position.set(side * 0.16, -0.12, 0); c.hips.add(hp);
    addMesh(hp, new THREE.CapsuleGeometry(0.105, 0.24, 6, 14), R, 0, -0.18, 0);
    const kn = new THREE.Group(); kn.position.y = -0.4; hp.add(kn);
    addMesh(kn, new THREE.CapsuleGeometry(0.095, 0.2, 6, 14), BOOT, 0, -0.13, 0);
    addMesh(kn, fluffyTorus(0.1, 0.035, 0.4, 7, 40, 10), F, 0, -0.02, 0, Math.PI / 2);
    addMesh(kn, new THREE.SphereGeometry(0.1, 18, 12), BOOT, 0, -0.33, 0.06, 0, 0, 0, 0.95, 0.62, 1.55);
    addMesh(kn, rbox(0.17, 0.03, 0.32, 0.012), std(0x2a1a10, 0.6), 0, -0.375, 0.06);
    bakeNode(hp); bakeNode(kn); return [hp, kn];
  };
  [c.hipL, c.knL] = leg(1); [c.hipR, c.knR] = leg(-1);
  // testa
  const h = c.head = new THREE.Group(); h.position.y = 0.6; c.torso.add(h);
  addMesh(h, new THREE.SphereGeometry(0.16, 32, 24), S, 0, 0.16, 0);
  for (const sx of [-1, 1]) { addMesh(h, new THREE.SphereGeometry(0.048, 14, 10), std(0xf29a90, 0.6), sx * 0.085, 0.13, 0.115); addMesh(h, new THREE.SphereGeometry(0.035, 12, 10), S, sx * 0.158, 0.16, 0); }
  addMesh(h, new THREE.SphereGeometry(0.042, 16, 12), std(0xeb9c88, 0.5), 0, 0.155, 0.158, 0, 0, 0, 1, 0.88, 1);
  for (const sx of [-1, 1]) c.lids.push(makeEye(h, sx * 0.056, 0.205, 0.128, 0.03, 0x3d74d0, S));
  for (const sx of [-1, 1]) addMesh(h, new THREE.CapsuleGeometry(0.017, 0.05, 4, 8), F, sx * 0.062, 0.252, 0.135, 0, 0, sx * 1.35);
  const glasses = std(0xd9b04a, 0.25, { metalness: 0.9 });
  for (const sx of [-1, 1]) addMesh(h, new THREE.TorusGeometry(0.036, 0.004, 8, 28), glasses, sx * 0.056, 0.205, 0.158);
  addMesh(h, new THREE.CylinderGeometry(0.003, 0.003, 0.04, 6), glasses, 0, 0.21, 0.162, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) addMesh(h, taperTube([new V3(sx * 0.008, 0.115, 0.168), new V3(sx * 0.06, 0.1, 0.16), new V3(sx * 0.12, 0.115, 0.12), new V3(sx * 0.155, 0.165, 0.075)], 0.036, 0.008, 24, 10), F);
  c.mouth = addMesh(h, new THREE.SphereGeometry(0.03, 14, 10), std(0x7a2a2a, 0.5), 0, 0.088, 0.17, 0, 0, 0, 1.25, 0.35, 0.5); c.mouth.userData.keep = true; c.mouthBase = 0.35;
  addMesh(h, fluffy(0.2, 0.2, 5, 40, 28, 3), F, 0, -0.08, 0.065, 0, 0, 0, 0.95, 1.18, 0.7);
  addMesh(h, fluffy(0.17, 0.15, 5, 32, 24, 9), F, 0, 0.12, -0.045, 0, 0, 0, 1.06, 0.82, 0.95);
  addMesh(h, fluffyTorus(0.158, 0.048, 0.45, 8), F, 0, 0.275, -0.01, Math.PI / 2 - 0.12);
  const hat = addMesh(h, bentCone(0.165, 0.44, 0.2, 0.16), R, 0, 0.28, -0.02, -0.12, 0, -0.12);
  addMesh(hat, fluffy(0.058, 0.25, 6, 20, 16, 5), F, 0.2, 0.44 - 0.16, 0);
  bakeNode(h); c.addJiggle(hat, 1.2, 45, 5);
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
  const TUN = new THREE.MeshPhysicalMaterial({ color: L.tunic, roughness: 0.7, sheen: 0.8, sheenRoughness: 0.5, sheenColor: new THREE.Color(0xffffff) });
  const HAT = std(L.hat, 0.65), HAIR = std(L.hair, 0.8), TIGHT = new THREE.MeshStandardMaterial({ map: L.tights === 'red' ? TEX.tightsRed : TEX.tightsGreen, roughness: 0.7 });
  const SHOE = std(L.hat === 0xffffff || L.hat === 0xf2f2f2 ? 0xc8202c : L.hat, 0.5);
  c.scale = s; c.hipY = 0.44; c.headY = 0.95; c.topY = 0.55; c.lidOpen = -0.7; c.lidClosed = 1.55; c.color = L.color;
  c.hips = new THREE.Group(); c.hips.position.y = c.hipY; c.root.add(c.hips);
  c.torso = new THREE.Group(); c.hips.add(c.torso);
  const tg = latheS([[0.001, -0.1], [0.175, -0.085], [0.165, 0.0], [0.155, 0.1], [0.14, 0.2], [0.105, 0.27], [0.05, 0.3], [0.001, 0.31]], 48, 36);
  { const p = tg.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y < -0.06) { const a = Math.atan2(v.z, v.x), f = Math.abs(((a / TAU * 14) % 1 + 1) % 1 * 2 - 1); v.y -= 0.045 * f; } p.setXYZ(i, v.x, v.y, v.z); } tg.computeVertexNormals(); }
  addMesh(c.torso, tg, TUN);
  addMesh(c.torso, new THREE.TorusGeometry(0.158, 0.018, 10, 48), std(0x3a2414, 0.5), 0, 0.03, 0, Math.PI / 2);
  addMesh(c.torso, rbox(0.06, 0.045, 0.02, 0.008), MAT.gold, 0, 0.03, 0.172);
  const col = new THREE.ExtrudeGeometry(starShape(0.15, 0.085, 8), { depth: 0.02, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 }); col.rotateX(-Math.PI / 2);
  addMesh(c.torso, col, HAT, 0, 0.285, 0);
  for (const y of [0.1, 0.18]) addMesh(c.torso, new THREE.SphereGeometry(0.013, 8, 6), MAT.gold, 0, y, profileR([[0.165, 0.0], [0.155, 0.1], [0.14, 0.2]], y) + 0.008);
  bakeNode(c.torso);
  const arm = (side) => {
    const sh = new THREE.Group(); sh.position.set(side * 0.145, 0.235, 0); c.torso.add(sh);
    addMesh(sh, new THREE.CapsuleGeometry(0.037, 0.09, 4, 10), TUN, 0, -0.065, 0);
    const el = new THREE.Group(); el.position.y = -0.14; sh.add(el);
    addMesh(el, new THREE.CapsuleGeometry(0.033, 0.07, 4, 10), TUN, 0, -0.05, 0);
    addMesh(el, fluffyTorus(0.036, 0.016, 0.35, 8, 32, 8), MAT.fur, 0, -0.1, 0, Math.PI / 2);
    addMesh(el, new THREE.SphereGeometry(0.036, 14, 10), S, 0, -0.14, 0.008, 0, 0, 0, 1, 1.1, 0.85);
    addMesh(el, new THREE.SphereGeometry(0.014, 8, 6), S, side * -0.026, -0.125, 0.03);
    bakeNode(sh); bakeNode(el); return [sh, el];
  };
  [c.shL, c.elL] = arm(1); [c.shR, c.elR] = arm(-1);
  const leg = (side) => {
    const hp = new THREE.Group(); hp.position.set(side * 0.075, -0.06, 0); c.hips.add(hp);
    addMesh(hp, new THREE.CapsuleGeometry(0.043, 0.1, 4, 10), TIGHT, 0, -0.08, 0);
    const kn = new THREE.Group(); kn.position.y = -0.17; hp.add(kn);
    addMesh(kn, new THREE.CapsuleGeometry(0.039, 0.09, 4, 10), TIGHT, 0, -0.07, 0);
    addMesh(kn, taperTube([new V3(0, -0.15, -0.035), new V3(0, -0.175, 0.03), new V3(0, -0.17, 0.1), new V3(0, -0.13, 0.15), new V3(0, -0.095, 0.135)], 0.048, 0.012, 28, 12), SHOE);
    addMesh(kn, new THREE.SphereGeometry(0.016, 10, 8), MAT.gold, 0, -0.088, 0.128);
    bakeNode(hp); bakeNode(kn); return [hp, kn];
  };
  [c.hipL, c.knL] = leg(1); [c.hipR, c.knR] = leg(-1);
  const h = c.head = new THREE.Group(); h.position.y = 0.3; c.torso.add(h);
  addMesh(h, new THREE.SphereGeometry(0.15, 32, 24), S, 0, 0.15, 0, 0, 0, 0, 1, 0.97, 0.95);
  for (const sx of [-1, 1]) {
    addMesh(h, new THREE.SphereGeometry(0.033, 12, 10), std(0xf2a0a0, 0.6), sx * 0.085, 0.1, 0.115);
    const ear = addMesh(h, new THREE.ConeGeometry(0.04, 0.13, 12), S, sx * 0.165, 0.17, -0.01, 0.25, 0, sx * -1.2, 1, 1, 0.42); ear.userData.keep = true; c.earMeshes = (c.earMeshes || []).concat(ear);
    c.lids.push(makeEye(h, sx * 0.055, 0.165, 0.118, 0.036, L.eyes, S));
    addMesh(h, new THREE.CapsuleGeometry(0.009, 0.035, 4, 8), HAIR, sx * 0.058, 0.215, 0.13, 0, 0, sx * 1.4);
  }
  addMesh(h, new THREE.SphereGeometry(0.027, 14, 10), std(0xf0a890, 0.5), 0, 0.125, 0.15);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.007, 8, 18, Math.PI), std(0x7a2a2a, 0.5)); smile.position.set(0, 0.085, 0.132); smile.rotation.z = Math.PI; smile.userData.keep = true; h.add(smile); c.mouth = smile; c.mouthBase = 1;
  for (let k = 0; k < 3; k++) addMesh(h, new THREE.SphereGeometry(0.004, 6, 4), std(0xb06a4a, 0.8), -0.07 + k * 0.012, 0.115 - k * 0.004, 0.13);
  for (let k = 0; k < 3; k++) for (const sx of [-1, 1]) addMesh(h, fluffy(0.055, 0.3, 5, 16, 12, k * 3 + sx), HAIR, sx * (0.09 + k * 0.025), 0.2 - k * 0.04, -0.03 - k * 0.03);
  addMesh(h, fluffy(0.07, 0.3, 5, 18, 14, 11), HAIR, 0, 0.22, 0.08, 0, 0, 0, 1.3, 0.5, 0.7);
  addMesh(h, fluffyTorus(0.148, 0.03, 0.4, 9), MAT.fur, 0, 0.25, 0, Math.PI / 2 - 0.08);
  const bend = 0.18 + (o.look % 3) * 0.05;
  const hat = addMesh(h, bentCone(0.152, 0.4, bend, 0.22), HAT, 0, 0.255, 0, -0.08, 0, -0.1);
  addMesh(hat, new THREE.SphereGeometry(0.026, 14, 10), MAT.gold, bend, 0.4 - 0.22, 0);
  bakeNode(h); c.addJiggle(hat, 1.6, 38, 4); for (const e of c.earMeshes) { c.addJiggle(e, 0.5, 90, 8); c.jiggles[c.jiggles.length - 1].ear = true; }
  c.root.scale.setScalar(s);
}
