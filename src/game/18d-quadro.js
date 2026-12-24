'use strict';
/* =========================================================
   IL QUADRO DI COMANDO
   Ogni macchina ragiona con una porta logica, e la porta è un pezzo vero: si prende
   dal vassoio e si infila nella presa dorata. Gli ingressi arrivano da sinistra, l'uscita Y
   esce a destra e va alla macchina. Le prime macchine hanno una presa sola; poi la porta
   si costruisce: AND e poi NOT fanno una NAND, OR e poi NOT una NOR, XOR e poi NOT una XNOR.
   ========================================================= */
const PIECE = { s: 0.115, h: 0.034 };
// un foglio solo con le facce di tutte e sette le porte
const PIECE_CELL = { NOT: 0, AND: 1, OR: 2, XOR: 3, NAND: 4, NOR: 5, XNOR: 6 };
const PIECE_MAT = (() => {
  const S = 512, t = canvasTex(S * 4, S * 2, (g, W, H) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    for (const [type, k] of Object.entries(PIECE_CELL)) {
      const x = (k % 4) * S, y = (k / 4 | 0) * S, c = new THREE.Color(GATE_COL[type]), css = f => '#' + c.clone().multiplyScalar(f).getHexString(), n = type === 'NOT' ? 1 : 2; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, S, S); g.clip();
      const gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, css(1.05)); gr.addColorStop(1, css(0.62)); g.fillStyle = gr; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(255,244,214,0.95)'; g.lineWidth = 16; roundRect(g, 20, 20, S - 40, S - 40, 54); g.stroke();
      // i contatti: ingressi a sinistra, uscita a destra
      g.lineCap = 'round'; g.lineWidth = 15; g.strokeStyle = '#ffe9a8'; for (const q of n === 1 ? [0] : [-1, 1]) { g.beginPath(); g.moveTo(0, 214 + q * 62); g.lineTo(170, 214 + q * 62); g.stroke(); } g.beginPath(); g.moveTo(340, 214); g.lineTo(S, 214); g.stroke();
      drawGateSymbol(g, type, 256, 214, 2350, '#ffffff', css(0.45)); g.fillStyle = '#fff'; g.font = `900 104px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 10; g.fillText(type, 256, 416); g.restore();
    }
  }); t.anisotropy = 8; return new THREE.MeshPhysicalMaterial({ map: t, vertexColors: true, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.2 });
})();
function pieceGeo(type) {
  const { s, h } = PIECE, k = PIECE_CELL[type], c = new THREE.Color(), L = []; const add = (g0, hex, cell) => { const g = g0.index ? g0.toNonIndexed() : g0, n = g.attributes.position.count, a = new Float32Array(n * 3), u = new Float32Array(n * 2), p = g.attributes.position; c.setHex(hex); for (let i = 0; i < n; i++) { c.toArray(a, i * 3); if (cell) { u[i * 2] = ((k % 4) + 0.012 + 0.976 * (p.getX(i) / s + 0.5)) / 4; u[i * 2 + 1] = 1 - ((k / 4 | 0) + 0.012 + 0.976 * (p.getZ(i) / s + 0.5)) / 2; } else { u[i * 2] = 0.985; u[i * 2 + 1] = 0.02; } } for (const q of Object.keys(g.attributes)) if (q !== 'position' && q !== 'normal') g.deleteAttribute(q); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); L.push(g); };
  const G = 0xd9a441, dark = new THREE.Color(GATE_COL[type]).multiplyScalar(0.32).getHex(); add(rbox(s, h, s, 0.009), dark); add(new THREE.PlaneGeometry(s - 0.012, s - 0.012).rotateX(-Math.PI / 2).translate(0, h / 2 + 0.0006, 0), 0xffffff, true);
  for (const q of [-1, 1]) { add(rbox(s + 0.002, 0.006, 0.006, 0.0025).translate(0, h / 2, q * (s / 2 - 0.004)), G); add(rbox(0.006, 0.006, s + 0.002, 0.0025).translate(q * (s / 2 - 0.004), h / 2, 0), G); for (const w of [-1, 1]) add(new THREE.SphereGeometry(0.0055, 8, 6).translate(q * (s / 2 - 0.005), h / 2 + 0.001, w * (s / 2 - 0.005)), G); }
  const pin = (x, z) => add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.018, 10).rotateZ(Math.PI / 2).translate(x, 0, z), G); for (const z of type === 'NOT' ? [0] : [-0.028, 0.028]) pin(-s / 2 - 0.004, z); pin(s / 2 + 0.004, 0); const g = mergeGeometries(L); g.userData.keep = true; return g;
}
const PIECE_GEO = {}; const pieceMesh = type => { const g = new THREE.Group(); g.add(new THREE.Mesh(PIECE_GEO[type] || (PIECE_GEO[type] = pieceGeo(type)), PIECE_MAT)); return g; };
// colori dei fili e delle palline: verde acceso = 1, rosso spento = 0, grigio = ancora niente
const WIRE_M = { 1: new THREE.MeshStandardMaterial({ color: 0x0c5a2c, emissive: 0x20ff80, emissiveIntensity: 1.5 }), 0: new THREE.MeshStandardMaterial({ color: 0x6a1a18, emissive: 0xff2018, emissiveIntensity: 0.16, roughness: 0.5 }), n: new THREE.MeshStandardMaterial({ color: 0x3a3a38, roughness: 0.5 }) };
const DIGIT_M = Object.fromEntries([['1', 1], ['0', 0], ['n', 2]].map(([k, v]) => [k, new THREE.MeshBasicMaterial({ transparent: true, color: 0xf0ece4, map: canvasTex(192, 192, g => { if (v < 2) { drawBall(g, 96, 104, 74, v); return; } g.fillStyle = '#5c5a56'; g.beginPath(); g.arc(96, 104, 74, 0, TAU); g.fill(); g.lineWidth = 7; g.strokeStyle = '#8a8478'; g.stroke(); g.fillStyle = '#e8e2d4'; g.font = `900 92px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 96, 110); }) })]));
const SLOT_M = { wait: new THREE.MeshBasicMaterial({ color: 0xffc040 }), ok: new THREE.MeshBasicMaterial({ color: 0x38f088 }), bad: new THREE.MeshBasicMaterial({ color: 0xff3020 }), off: new THREE.MeshBasicMaterial({ color: 0x5a3a12 }) };
// piccoli lampi che corrono lungo i fili accesi, sempre dagli ingressi verso l'uscita
const sparks = { n: 26, m: null, build(p) { this.m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0072, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 2.6, 1.9) }), this.n); this.m.userData.dynamic = true; this.m.frustumCulled = false; this.m.raycast = () => {}; p.add(this.m); } };
class Quadro {
  constructor(st) {
    const C = st.cfg.quadro, F = st.frame, two = C.slots.length > 1; this.st = st; this.C = C; this.done = false; this.why = ''; this.bad = 0; this.items = C.slots.map(() => null); this.near = null; this.flash = 0;
    // il pannello inclinato; u = da sinistra a destra, v = dall'alto verso chi gioca
    const P = this.P = new THREE.Group(); P.position.set(0, 0.985, -0.62); P.rotation.x = 0.72; F.add(P); this.W = 0.7; this.D = 0.27; const at = (u, v, h = 0.019) => { P.updateMatrix(); return new V3(u, h, v).applyMatrix4(P.matrix); };
    addMesh(P, rbox(0.75, 0.034, 0.32, 0.014, 3), MAT.gold, 0, -0.006, 0); addMesh(P, rbox(0.715, 0.034, 0.285, 0.008), MAT.black, 0, 0, 0); const uA = two ? -0.285 : -0.25, uY = two ? 0.25 : 0.215, S = this.S = two ? [-0.105, 0.105] : [0], one = st.names.length === 1, vs = one ? [0] : [-0.05, 0.05], pin = one ? [0] : [-0.028, 0.028];
    addMesh(P, new THREE.PlaneGeometry(this.W, this.D), new THREE.MeshStandardMaterial({ map: this.plate(uA, uY, vs, two), roughness: 0.42 }), 0, 0.0176, 0, -Math.PI / 2).userData.dynamic = true; for (const x of [-1, 1]) for (const z of [-1, 1]) addMesh(P, new THREE.SphereGeometry(0.008, 12, 8), MAT.gold, x * 0.362, 0.012, z * 0.147, 0, 0, 0, 1, 0.6, 1);
    for (const x of [-0.33, 0.33]) addMesh(F, rbox(0.04, 0.2, 0.05, 0.012), MAT.gold, x, 0.955, -0.74); addMesh(F, rbox(0.66, 0.19, 0.025, 0.01), MAT.green, 0, 0.955, -0.752);
    this.dyn = new THREE.Group(); this.dyn.userData.dynamic = true; F.add(this.dyn);
    // le prese: cornice d'oro, fondo nero, bordo luminoso
    this.slots = S.map((u, k) => { const s2 = PIECE.s / 2 + 0.006, ring = [], b = (x, z, w, d) => ring.push(new THREE.BoxGeometry(w, 0.004, d).translate(x, 0, z)); b(0, -s2, s2 * 2 + 0.007, 0.007); b(0, s2, s2 * 2 + 0.007, 0.007); b(-s2, 0, 0.007, s2 * 2); b(s2, 0, 0.007, s2 * 2); const g = new THREE.Group(); g.position.copy(at(u, 0, 0.0195)); g.rotation.x = P.rotation.x; this.dyn.add(g); const r = addMesh(g, mergeGeometries(ring), SLOT_M.wait); r.raycast = () => {}; addMesh(g, new THREE.PlaneGeometry(s2 * 2, s2 * 2), MAT.black, 0, -0.0012, 0, -Math.PI / 2); return { g, r, u, w: new V3(), q: new Q(), locked: false }; });
    F.updateMatrixWorld(true); const tq = F.getWorldQuaternion(new Q()).multiply(new Q().setFromEuler(P.rotation)); this.slots.forEach(s => { F.localToWorld(s.w.copy(at(s.u, 0, 0.018 + PIECE.h / 2 + 0.001))); s.q.copy(tq); s.owner = { get locked() { return s.locked; }, detach: p => this.detach(p) }; });
    // fili e palline con i valori
    const wire = (pts, r = 0.0048) => { const c = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i])); const m = addMesh(this.dyn, new THREE.TubeGeometry(c, Math.max(12, pts.length * 8), r, 6), WIRE_M.n); m.raycast = () => {}; return { m, c, L: c.getLength() }; }, digit = (u, v) => { const g = addMesh(this.dyn, new THREE.PlaneGeometry(0.066, 0.066), DIGIT_M.n); g.position.copy(at(u, v, 0.03)); g.rotation.x = P.rotation.x - Math.PI / 2; g.raycast = () => {}; return g; };
    const h2 = PIECE.s / 2, x0 = S[0] - h2 - 0.004, xe = two ? -0.21 : -0.13; this.wires = [];
    this.wires.push({ ...wire([...(C.fromA || [[-0.47, 0.876, -0.5], [-0.41, 0.876, -0.6], [-0.375, 0.93, -0.64]]).map(p => new V3(...p)), at(-0.355, vs[0]), at(uA, vs[0]), at(xe, vs[0]), at(xe, pin[0]), at(x0, pin[0])]), v: () => this.val('A') });
    if (!one) this.wires.push({ ...wire([...(C.fromB || [[0.47, 0.876, -0.5], [0.41, 0.876, -0.55], [0.375, 0.9, -0.555]]).map(p => new V3(...p)), at(0.355, 0.112), at(-0.33, 0.112), at(-0.33, vs[1]), at(uA, vs[1]), at(xe, vs[1]), at(xe, pin[1]), at(x0, pin[1])]), v: () => this.val('B') });
    if (two) this.wires.push({ ...wire([at(S[0] + h2 + 0.004, 0), at(S[1] - h2 - 0.004, 0)]), v: () => this.val(0) });
    this.wires.push({ ...wire([at(S[S.length - 1] + h2 + 0.004, 0), at(uY, 0), at(0.315, 0), at(0.315, -0.135), at(0.315, -0.16, -0.01), new V3(0.315, 1.02, -0.86), new V3(0.315, 0.9, -1.02), new V3(0.315, 0.78, -1.14)], 0.0062), v: () => this.val('Y') });
    this.digits = [...vs.map((v, k) => ({ m: digit(uA, v), v: () => this.val(st.names[k]) })), ...(two ? [{ m: digit(0, 0), v: () => this.val(0) }] : []), { m: digit(uY, 0), v: () => this.val('Y'), y: true }];
    // i pezzi: quelli sul vassoio e quelli rimasti nel quadro
    const T = C.tray, n = T.length, pitch = 0.133, tz = -0.435, yaw = F.getWorldQuaternion(new Q()); this.trayX = T.map((_, k) => (k - (n - 1) / 2) * pitch); const w = n * pitch + 0.02;
    // il vassoio si ribalta: sotto c'è il pulsantone per riavviare il reparto
    { const G0 = this.flip = new THREE.Group(); G0.position.set(0, 0.874, tz); this.dyn.add(G0); const T0 = [[rbox(w, 0.012, 0.142, 0.005), 0x3a2012]]; for (const q of [-1, 1]) T0.push([rbox(w + 0.008, 0.013, 0.008, 0.003).translate(0, 0.005, q * 0.072), 0xd9a441], [rbox(0.008, 0.013, 0.15, 0.003).translate(q * w / 2, 0.005, 0), 0xd9a441]);
      const D = [[new THREE.CylinderGeometry(0.069, 0.073, 0.016, sg(40)).translate(0, -0.013, 0), 0xd9a441], [new THREE.TorusGeometry(0.0665, 0.004, 8, sg(48)).rotateX(Math.PI / 2).translate(0, -0.021, 0), 0xf4ece0]]; for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; D.push([rbox(0.016, 0.003, 0.011, 0.001).rotateY(-a).translate(Math.cos(a) * 0.0595, -0.0215, Math.sin(a) * 0.0595), k % 2 ? 0xb01a22 : 0xf4ece0]); } addMesh(G0, tinted([...T0, ...D]), TOY_MAT).raycast = () => {};
      this.capM = new THREE.MeshPhysicalMaterial({ color: 0xa00d14, emissive: 0xff2018, emissiveIntensity: 0.1, roughness: 0.25, clearcoat: 1 }); const c = this.cap = new THREE.Group(); G0.add(c); addMesh(c, new THREE.SphereGeometry(0.05, sg(36), sg(16), 0, TAU, 0, Math.PI / 2).scale(1, 0.62, 1).rotateX(Math.PI), this.capM, 0, -0.022, 0); addMesh(c, starGeo(0.021, 0.005).rotateX(Math.PI / 2), MAT.gold, 0, -0.0525, 0);
      const bt = this.btn = { radius: 0.064, wasInside: false, cool: 0, center: new V3(), getCenter: () => c.localToWorld(bt.center.set(0, -0.045, 0)), press: () => { if (this.fk < 0.98 || bt.cool > 0 || !this.live()) return false; bt.cool = 0.6; this.push = 1; synth.play('click', 1, 0.6, bt.getCenter()); quadroRiavvia(st); return true; }, click: () => bt.press() }; tagTargets(c, bt); pokeables.push(bt);
      this.tag = new TextSprite('RIAVVIA', { size: 0.045, w: 512, h: 112, color: '#ffe08a' }); this.tag.sprite.position.set(0, 1.03, tz); this.tag.sprite.visible = false; this.dyn.add(this.tag.sprite); this.fk = 0; this.push = 0; }
    const mk = (type, home) => { const p = new Prop({ name: 'Porta ' + type, kind: 'gate', noPush: true, mesh: pieceMesh(type), half: [PIECE.s / 2, PIECE.h / 2, PIECE.s / 2], mass: 0.12, sound: 'wood', area: 'factory', respawn: 2.5, home: { pos: home, quat: yaw } }); p.gateType = type; p.quadro = this; p.onClick = () => this.click(p); return p; };
    this.pieces = T.map((type, k) => mk(type, st.L(this.trayX[k], 0.88 + PIECE.h / 2, tz))); this.fixed = (C.fixed || []).map((type, k) => type ? mk(type, st.L(n * pitch / 2 + 0.09 + k * 0.1, 0.88 + PIECE.h / 2, tz)) : null); this.all = [...this.pieces, ...this.fixed.filter(Boolean)];
    { const b = addStaticBox(0, 0, 0, 0.36, 0.014, 0.15), p = st.L(0, 0.985, -0.62); b.position.set(p.x, p.y, p.z); b.quaternion.set(tq.x, tq.y, tq.z, tq.w); b.updateAABB(); }
    F.updateMatrixWorld(true); this.path = this.wires.map(w => { const N = 40, P2 = []; for (let i = 0; i <= N; i++) P2.push(F.localToWorld(w.c.getPointAt(i / N))); return P2; });
  }
  // la targa stampata: ingressi a sinistra, uscita a destra, con i nomi delle cose
  plate(uA, uY, vs, two) {
    const st = this.st, C = st.cfg, K = 2000; return canvasTex(this.W * K, this.D * K, (g, W, H) => { const X = u => (u + this.W / 2) * K, Y = v => (v + this.D / 2) * K, gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#0e4a30'); gr.addColorStop(1, '#07281b'); g.fillStyle = gr; g.fillRect(0, 0, W, H); srand(st.idx + 3); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,240,200,${srr(0.01, 0.05)})`; g.beginPath(); g.arc(sr() * W, sr() * H, srr(1, 5), 0, TAU); g.fill(); }
      g.strokeStyle = '#d9a441'; g.lineWidth = 5; roundRect(g, 14, 14, W - 28, H - 28, 30); g.stroke(); g.lineWidth = 2; roundRect(g, 25, 25, W - 50, H - 50, 22); g.stroke(); g.lineWidth = 3; for (const [x, y] of [[58, 58], [W - 58, 58], [58, H - 58], [W - 58, H - 58]]) for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(x - Math.cos(a) * 15, y - Math.sin(a) * 15); g.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 15); g.stroke(); }
      const txt = (t, x, y, s, c = '#ffe6b0', al = 'center', mw = 400) => { g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = c; let f = s; do { g.font = `900 ${f}px ${ROUNDF}`; f -= 2; } while (g.measureText(t).width > mw && f > 14); g.fillText(t, x, y); };
      // il solco dei fili
      st.names.forEach((n, k) => { const y = Y(vs[k]), up = k === 0; txt(`${n} · ${C.names[n]}`, two && !up ? X(-0.318) : X(uA) + (two ? 6 : 0), y + (st.names.length === 1 ? 74 : up ? -62 : 60), 40, '#ffffff', two && !up ? 'left' : 'center', two ? (up ? 250 : 215) : 330); }); txt(`Y · ${C.yName}`, X(uY) + 4, Y(0) + 72, 40, '#ffd98a', 'center', two ? 200 : 260); if (two) { txt('prima risposta', X(0), Y(0) + 104, 24, '#bfe0c8', 'center', 200); }
      txt('INGRESSI', X(uA), 44, 24, '#bfe0c8'); txt('USCITA', X(uY), 44, 24, '#bfe0c8'); });
  }
  // il valore che corre in un filo: null = la porta manca ancora
  val(k) { const I = this.st.inputs, a = I.A.value, b = I.B && I.B.value; if (k === 'A') return a; if (k === 'B') return b; const g = i => this.items[i] && !this.items[i].wrong ? this.items[i].gateType : null; if (k === 'Y' && this.S.length > 1) { const m = this.val(0), t = g(1); return m === null || !t ? null : GATE_FN[t](m); } const t = g(0); return !t ? null : t === 'NOT' ? !a : GATE_FN[t](a, b); }
  want(k) { return this.C.slots[k]; }
  inputsOf(k) { return k === 0 ? this.st.names.length : 1; }
  // prende posto nella presa k; se è la porta sbagliata lo dice e torna sul vassoio
  insert(p, k, quiet) {
    const s = this.slots[k]; if (s.locked || this.items[k] === p) return false; const old = this.items[k]; if (old) { this.detach(old); old.respawnHome(!quiet); this.near = old; }
    if (p.state === 'socket' && p.socketOwner) p.socketOwner.detach(p); if (p.holder) { hapticPulse(p.holder.i, 0.7, 60); p.holder.held = null; p.holder = null; } p.state = 'socket'; p.socketOwner = s.owner; const b = p.body; b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.velocity.setZero(); b.angularVelocity.setZero(); p.slot = k; p.fromP = quiet ? null : p.mesh.position.clone(); p.fromQ = p.mesh.quaternion.clone(); p.snapT = 0; p.wrong = !quiet && p.gateType !== this.want(k); p.wrongT = 0; this.items[k] = p; if (quiet) this.settle(p); if (p.gateType === this.want(k)) s.locked = true;
    if (!quiet) { synth.play('plug', 0.9, p.wrong ? 0.8 : 1, s.w); if (p.wrong) { this.bad++; intona('riprova', 1, s.w); quadroSbagliato(this.st, p, k, this.inputsOf(k)); } else { synth.play('magic', 0.7, 1.1, s.w); sparkBurst(s.w.clone(), 12, GATE_COL[p.gateType]); } } if (!p.wrong) this.check(quiet); return true;
  }
  settle(p) { const s = this.slots[p.slot], b = p.body; p.snapT = 1; b.position.set(s.w.x, s.w.y, s.w.z); b.quaternion.set(s.q.x, s.q.y, s.q.z, s.q.w); p.syncMesh(); }
  detach(p) { const k = this.items.indexOf(p); if (k >= 0) this.items[k] = null; p.state = 'free'; p.wrong = false; p.makeDynamic(); this.near = p; this.done = this.done && k < 0; }
  check(quiet) { const ok = this.items.every((p, k) => p && !p.wrong && p.gateType === this.want(k)); if (!ok) { if (!quiet && this.items.length > 1 && this.items[0] && !this.items[0].wrong && this.items[0].gateType === this.want(0) && !this.items[1]) quadroMeta(this.st); return; } this.done = true; this.power = quiet ? 1 : 0; this.slots.forEach(s => { s.locked = true; }); if (!quiet) quadroMontato(this.st); }
  // clic al PC: il pezzo va da solo nella prima presa che lo aspetta
  click(p) { if (this.done || !this.open()) return; if (p.state === 'socket') { p.socketOwner.detach(p); p.respawnHome(true); return; } const free = this.slots.findIndex((s, k) => !s.locked && (!this.items[k] || this.items[k].gateType !== this.want(k))); if (free >= 0) this.insert(p, free); }
  // il pulsante si può premere quando la regola è stata scoperta
  live() { return game.phase === 'play' && game.stIdx === this.st.idx && this.st.stage === 'accendi'; }
  open() { return game.phase === 'play' && game.stIdx === this.st.idx && this.st.stage === 'monta'; }
  // monta tutto da solo (salto del docente, aiuto dell'elfo)
  solve(quiet) { const used = new Set(); this.C.slots.forEach((t, k) => { if (this.items[k] && this.items[k].gateType === t) { used.add(this.items[k]); return; } const p = this.all.find(q => q.gateType === t && !used.has(q) && q.state !== 'socket') || this.all.find(q => q.gateType === t && !used.has(q)); if (p) { used.add(p); this.insert(p, k, quiet); } }); }
  // i pezzi avanzati spariscono, il vassoio si gira
  turn(on, quick) { this.turned = on; if (on) this.pieces.forEach(p => { if (p.state !== 'socket' && p.state !== 'hidden') { if (!quick) { synth.play('pop', 0.3, 1.2, p.mesh.position); sparkBurst(p.mesh.position.clone(), 5); } p.hide(true); } }); if (quick) this.fk = on ? 1 : 0; }
  reset() { this.turn(false, true); this.done = false; this.power = 0; this.bad = 0; this.near = null; this.slots.forEach(s => { s.locked = false; }); this.all.forEach(p => { if (p.state === 'socket') this.detach(p); p.wrong = false; if (p.state === 'hidden') p.hide(false); else p.respawnHome(false); }); this.near = null; this.fixed.forEach((p, k) => { if (p) this.insert(p, k, true); }); }
  show(v) { for (const p of this.all) if (p.state !== 'hidden') p.mesh.visible = v && game.area === 'factory'; }
  update(dt, t, me) {
    this.power += ((this.done ? 1 : 0) - this.power) * (1 - Math.exp(-dt * 2.2));
    // il vassoio si alza, si ribalta e torna giù
    { const g = this.turned ? 1 : 0, f0 = this.fk; if (this.fk !== g) { this.fk += Math.sign(g - this.fk) * Math.min(Math.abs(g - this.fk), dt * 1.5); if (me && f0 < 0.95 && this.fk >= 0.95) synth.play('tonfo', 0.35, 1.5, this.btn.getCenter()); } const k = smooth(this.fk); this.flip.rotation.x = Math.PI * k; this.flip.position.y = 0.874 + 0.085 * Math.sin(k * Math.PI) + 0.004 * k; const b = this.btn; b.cool = Math.max(0, b.cool - dt); this.push = Math.max(0, this.push - dt * 2.5); this.cap.position.y = 0.017 * Math.sin(Math.min(1, this.push * 1.6) * Math.PI / 2); const ok = this.live() && this.st.output.value === this.st.want; this.capM.emissiveIntensity = !this.live() ? 0.08 : ok ? 1 + 0.8 * Math.sin(t * 6) : 0.18; this.tag.sprite.visible = me && this.live() && this.fk > 0.98; }
    for (const p of this.all) { if (p.state === 'hidden') continue;
      if (p.state === 'socket') { const s = this.slots[p.slot]; if (p.snapT < 1) { p.snapT = Math.min(1, p.snapT + dt * 6); const k = smooth(p.snapT); _v4.lerpVectors(p.fromP || s.w, s.w, k); _v4.y += Math.sin(k * Math.PI) * 0.03; p.body.position.set(_v4.x, _v4.y, _v4.z); _q1.copy(p.fromQ).slerp(s.q, k); p.body.quaternion.set(_q1.x, _q1.y, _q1.z, _q1.w); } else { this.settle(p); if (p.wrong) { p.wrongT += dt; p.body.position.x += 0.0016 * Math.sin(t * 70) * Math.max(0, 1 - p.wrongT); if (p.wrongT > 1.05) { this.detach(p); p.respawnHome(true); } } } p.body.velocity.setZero(); continue; }
      if (!me || !this.open() || (p.state !== 'free' && p.state !== 'held')) continue; const b = p.body.position; _v4.set(b.x, b.y, b.z); let best = -1, bd = 0.088; this.slots.forEach((s, k) => { if (s.locked) return; const d = _v4.distanceTo(s.w); if (d < bd) { bd = d; best = k; } }); if (this.near === p) { if (best < 0) this.near = null; continue; } if (best >= 0) { this.insert(p, best); break; } }
    if (!me) return; SLOT_M.wait.color.setScalar(1).setHex(0xffc040).multiplyScalar(0.75 + 0.9 * (0.5 + 0.5 * Math.sin(t * 5)));
    const s3 = v => v === null || v === undefined ? 'n' : v ? 1 : 0; this.slots.forEach((s, k) => { const p = this.items[k]; s.r.material = !p ? SLOT_M.wait : p.wrong ? SLOT_M.bad : p.gateType === this.want(k) ? SLOT_M.ok : SLOT_M.wait; }); this.wires.forEach(w => { w.m.material = WIRE_M[s3(w.v())]; }); this.digits.forEach(d => { d.m.material = DIGIT_M[s3(d.v())]; });
    // i lampi: uno ogni tot centimetri di filo acceso
    let i = 0; this.wires.forEach((w, j) => { if (w.v() !== true || i >= sparks.n) return; const P2 = this.path[j], N = P2.length - 1, m = Math.max(1, Math.round(w.L / 0.11)); for (let q = 0; q < m && i < sparks.n; q++) { const u = ((t * 0.5 / w.L + q / m) % 1) * N, a = Math.min(N - 1, u | 0); _v4.lerpVectors(P2[a], P2[a + 1], u - a); _bm.makeTranslation(_v4.x, _v4.y, _v4.z); sparks.m.setMatrixAt(i++, _bm); } }); sparks.m.count = i; sparks.m.instanceMatrix.needsUpdate = true; sparks.m.visible = i > 0;
  }
}
