'use strict';
/* =========================================================
   LABORATORIO DELLE PORTE LOGICHE (gioco libero)
   Un banco spalle al muro, con l'albero davanti, con tutte e sette le porte:
   NOT, AND, OR, NAND, NOR, XOR, XNOR. Si prende un blocco colorato, lo si
   infila nella presa, si provano gli interruttori A e B e si guarda la
   lampada (e l'alberello che si accende). Pino spiega ogni porta.
   ========================================================= */
const LAB_GATES = ['NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
const LAB_COL = GATE_COL;
const LAB_TALK = {
  NOT: 'La NOT ha un ingresso solo, e fa sempre il contrario: con A a 1 la lampada si spegne, con A a 0 si accende.',
  AND: 'La AND vuole tutto: la lampada si accende solo con A e B tutti e due a 1.',
  OR: 'Alla OR basta un 1, uno qualsiasi. Si spegne solo quando sono tutti e due a 0.',
  NAND: 'La NAND è una AND rovesciata: si spegne solo quando A e B sono tutti e due a 1.',
  NOR: 'La NOR è una OR rovesciata: si accende solo quando A e B sono tutti e due a 0.',
  XOR: 'La XOR cerca le differenze: si accende quando A e B sono diversi.',
  XNOR: 'La XNOR cerca le coppie: si accende quando A e B sono uguali.'
};
const LAB_DONE = 'Le hai provate tutte e sette! Sei un vero Mago delle Porte Logiche!';
const lab = { locked: false, autoSnap: true, again: null, frame: null, A: new InputNode('A', 0), B: new InputNode('B', 0), gate: null, blocks: [], tried: new Set(), key: '', allDone: false, y: false, near: null };
const labSlot = { locked: false, item: null, detach(p) { if (this.item === p) { this.item = null; lab.gate = null; lab.near = p; } p.state = 'free'; p.makeDynamic(); } };
const labBase = () => !lab.gate ? false : lab.gate === 'NOT' ? !lab.A.value : GATE_FN[lab.gate](lab.A.value, lab.B.value);
const labY = () => lab.gate && mis.tailOn ? !labBase() : labBase(); // nelle ultime missioni c'è una NOT fissa in fondo
function gateTopTex(type) {
  const c = mkCanvas(256, 256), g = c.getContext('2d'), col = '#' + LAB_COL[type].toString(16).padStart(6, '0');
  g.fillStyle = col; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff8e6'; g.lineWidth = 12; roundRect(g, 10, 10, 236, 236, 30); g.stroke();
  drawGateSymbol(g, type, 128, 108, 1300, '#ffffff', 'rgba(255,255,255,0.25)');
  g.fillStyle = '#ffffff'; g.font = `900 52px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(type, 128, 205);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function buildLab() {
  const F = lab.frame = new THREE.Group(); F.position.set(LAB_POS[0], 0, LAB_POS[1]); F.rotation.y = Math.atan2(LAB_POS[0] - TREE_C[0], LAB_POS[1] - TREE_C[1]); factoryGroup.add(F); F.updateMatrixWorld(true);
  const L = (x, y, z) => F.localToWorld(new V3(x, y, z)); STATIC_FOOT.on = true; STATIC_FOOT.list = [];
  // banco da lavoro verde con piano di legno, profilo dorato e pannelli a bastoncino di zucchero
  addMesh(F, rbox(2.3, 0.06, 0.62, 0.03), MAT.wood, 0, 0.83, -0.8); addMesh(F, rbox(2.2, 0.78, 0.52, 0.05), MAT.green, 0, 0.4, -0.82); addMesh(F, rbox(2.32, 0.02, 0.64, 0.009), MAT.gold, 0, 0.795, -0.8);
  for (let k = 0; k < 4; k++) { addMesh(F, rbox(0.46, 0.34, 0.02, 0.02), k % 2 ? MAT.red : MAT.candyM, -0.8 + k * 0.533, 0.42, -0.555); addMesh(F, new THREE.SphereGeometry(0.018, 10, 8), MAT.gold, -0.8 + k * 0.533, 0.52, -0.54); }
  addStaticLocal(F, 0, 0.43, -0.8, 1.15, 0.43, 0.31);
  // lavagna di lato, come nelle stazioni: dietro il banco si vede l'albero
  const P = new THREE.Group(); P.position.set(-1.78, 1.78, -1.62); P.rotation.y = 0.8; F.add(P); addMesh(P, rbox(1.62, 1.0, 0.05, 0.03), MAT.darkWood, 0, 0, -0.035); addMesh(P, rbox(1.7, 0.07, 0.12, 0.034), MAT.snow, 0, 0.52, -0.02); for (const x of [-0.72, 0.72]) addMesh(P, new THREE.CylinderGeometry(0.03, 0.034, 1.75, 16, 30), MAT.candy, x, -0.95, -0.075);
  { const pts = []; for (let k = 0; k <= 10; k++) pts.push(new V3(-0.82 + k * 0.164, 0.5 - Math.sin(k / 10 * Math.PI * 3) ** 2 * 0.05, 0.03)); P.add(garland(pts, 0.036)); P.add(stringLights(pts.map(p => p.clone().add(new V3(0, -0.03, 0.03))), 22, [0xffb45a, 0xff4030, 0x58d070], 0.008)); }
  const sign = textSign(['LABORATORIO'], 1.0, 0.17, { w: 1024, h: 174 }); sign.position.set(0, 0.68, 0); P.add(sign); addStaticLocal(F, -1.83, 0.8, -1.68, 0.75, 0.8, 0.04, 0.8);
  lab.c = mkCanvas(1536, 928); lab.g = lab.c.getContext('2d'); lab.tex = new THREE.CanvasTexture(lab.c); lab.tex.colorSpace = THREE.SRGBColorSpace; lab.tex.anisotropy = 8;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 0.918), new THREE.MeshBasicMaterial({ map: lab.tex, color: 0xd8d2c8 })); scr.position.z = 0.002; scr.userData.dynamic = true; P.add(scr); STATIC_FOOT.on = false; for (const b of STATIC_FOOT.list) NAV.factory.push({ obb: true, ...b });
  // interruttori A e B
  lab.swA = new ToggleButton(F, new V3(-0.85, 0.86, -0.62), lab.A, 'Ingresso'); lab.swB = new ToggleButton(F, new V3(-0.47, 0.86, -0.62), lab.B, 'Ingresso');
  for (const d of [lab.swA, lab.swB]) { const f = d.btn.press; d.btn.press = () => !lab.locked && f(); }
  lab.swA.group.userData.dynamic = lab.swB.group.userData.dynamic = true;
  // presa per la porta, con i fili che la collegano agli interruttori e alla lampada
  const slot = new THREE.Group(); slot.position.set(-0.12, 0.86, -0.72); slot.userData.dynamic = true; F.add(slot);
  addMesh(slot, new THREE.CylinderGeometry(0.105, 0.115, 0.02, 32), MAT.gold, 0, 0.01, 0); addMesh(slot, rbox(0.135, 0.012, 0.135, 0.01), MAT.black, 0, 0.022, 0);
  lab.slotRing = addMesh(slot, new THREE.TorusGeometry(0.1, 0.008, 8, 40), glowMat(0xffd34d, 1.5), 0, 0.03, 0, Math.PI / 2);
  lab.slotW = L(-0.12, 0.86 + 0.028 + 0.025, -0.72);
  lab.hint = new TextSprite('Metti qui una porta', { size: 0.045, w: 512, h: 96, color: '#ffe08a' }); lab.hint.sprite.position.set(-0.12, 1.06, -0.72); F.add(lab.hint.sprite);
  const wire = (pts, m) => addMesh(F, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), 30, 0.008, 6, false), m);
  lab.wireA = std(0x444444, 0.5); lab.wireB = std(0x444444, 0.5); lab.wireY = std(0x444444, 0.5);
  wire([[-0.85, 0.87, -0.72], [-0.6, 0.875, -0.8], [-0.19, 0.875, -0.78]], lab.wireA); wire([[-0.47, 0.87, -0.7], [-0.33, 0.875, -0.7], [-0.19, 0.875, -0.68]], lab.wireB); wire([[-0.05, 0.875, -0.72], [0.12, 0.875, -0.86], [0.3, 0.87, -0.9]], lab.wireY);
  // lampada a bulbo e alberello che si accendono quando Y = 1
  addMesh(F, new THREE.CylinderGeometry(0.04, 0.06, 0.2, 16), MAT.brass, 0.3, 0.96, -0.9); addMesh(F, new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), MAT.silver, 0.3, 1.08, -0.9);
  lab.bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0x000000, emissiveIntensity: 2.4, transparent: true, opacity: 0.92, roughness: 0.1, toneMapped: false });
  lab.bulb = addMesh(F, new THREE.SphereGeometry(0.075, 24, 18), lab.bulbMat, 0.3, 1.17, -0.9); lab.bulb.userData.dynamic = true;
  srand(41); const tree = christmasTree(0.55, 0.2, { ornaments: 10, lights: 0 }); tree.position.set(-1.0, 0.86, -0.93); F.add(tree);
  lab.treeMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd34d, emissiveIntensity: 0, toneMapped: false });
  for (let k = 0; k < 18; k++) { const u = k / 18, a = k * 2.4, r = 0.19 * (1 - u) + 0.02; const l = addMesh(F, new THREE.SphereGeometry(0.012, 8, 6), lab.treeMat, -1.0 + Math.cos(a) * r, 0.95 + u * 0.42, -0.92 + Math.sin(a) * r); l.userData.dynamic = true; }
  lab.yLabel = new TextSprite('Y = 0', { size: 0.06, w: 256, h: 96, color: CSS_FALSE }); lab.yLabel.sprite.position.set(0.3, 1.36, -0.9); F.add(lab.yLabel.sprite);
  // vassoio con i sette blocchi-porta
  addMesh(F, rbox(0.7, 0.014, 0.44, 0.01), MAT.darkWood, 0.6 - 0.02, 0.865, -0.66 + 0.0);
  LAB_GATES.forEach((type, k) => {
    const row = k < 4 ? 0 : 1, x = row ? 0.38 + (k - 4) * 0.16 + 0.08 : 0.34 + k * 0.16, z = row ? -0.8 : -0.56;
    const m = new THREE.Group(); addMesh(m, rbox(0.12, 0.05, 0.12, 0.014), std(LAB_COL[type], 0.4), 0, 0, 0);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.108, 0.108), new THREE.MeshStandardMaterial({ map: gateTopTex(type), roughness: 0.5 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.0256; m.add(top);
    const p = new Prop({ name: 'Porta ' + type, kind: 'gate', noPush: true, mesh: m, half: [0.06, 0.025, 0.06], mass: 0.12, sound: 'wood', area: 'factory', home: { pos: L(x, 0.9, z), quat: F.getWorldQuaternion(new Q()) }, respawn: 5 });
    p.gateType = type; p.onClick = () => labInsert(p); lab.blocks.push(p);
  });
}
lab.split = function () { this.live = new THREE.Group(); for (const c of [...this.frame.children]) this.live.add(c); this.frame.add(this.live); };
lab.setFar = function (f) { if (f === !!this.far) return; this.far = f; this.live.visible = !f; this.blocks.forEach(p => { if (p.state !== 'hidden') p.mesh.visible = !f; }); };
function labInsert(p) {
  if (labSlot.item === p || lab.locked || (mis.on && mis.stage === 'fatto')) return;
  let old = null; if (labSlot.item) { old = labSlot.item; labSlot.detach(old); old.respawnHome(true); }
  if (p.holder) { p.holder.held = null; p.holder = null; }
  p.state = 'socket'; p.socketOwner = labSlot; const b = p.body; b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.velocity.setZero(); b.angularVelocity.setZero();
  b.position.set(lab.slotW.x, lab.slotW.y, lab.slotW.z); const q = lab.frame.getWorldQuaternion(_q2); b.quaternion.set(q.x, q.y, q.z, q.w);
  labSlot.item = p; lab.gate = p.gateType; lab.near = old; synth.play('plug', 1, 1, lab.slotW); synth.play('magic', 0.45, 1.2, lab.slotW); sparkBurst(lab.slotW.clone(), 12, LAB_COL[p.gateType]);
  const first = !lab.tried.has(p.gateType); lab.tried.add(p.gateType); labExplain(p.gateType, first);
}
function labExplain(type, first) {
  const pino = elves[8], near = pino && pino.root.visible && pino.root.position.distanceTo(lab.frame.position) < 4;
  if (mis.on) { if (mis.stage !== 'fatto' && mis.stage !== 'fine') mis.test(); return; }
  if (near) { runSeq([[8, LAB_TALK[type], 'wave']], null); }
  if (lab.tried.size === LAB_GATES.length && !lab.allDone) {
    lab.allDone = true; synth.play('confetti', 0.9, 1, lab.slotW); setTimeout(() => synth.play('applause', 0.6, 1, lab.slotW), 300);
    for (let k = 0; k < 5; k++) setTimeout(() => sparkBurst(lab.frame.localToWorld(new V3(rnd(-0.9, 0.9), 1.6, -0.9)), 20, [0xffe08a, 0xff6a5a, 0x8ad0ff, 0xb8ff9a][k % 4]), k * 250);
    if (near) runSeq([[8, LAB_TALK[type], 'wave'], [8, LAB_DONE, 'dance']], null);
  }
}
function labDrawBoard() {
  const g = lab.g, W = 1536, H = 928, A = lab.A.value, B = lab.B.value, gate = lab.gate, y = labY(), hex = t => '#' + LAB_COL[t].toString(16).padStart(6, '0');
  const key = [gate, A, B, [...lab.tried].join(','), mis.on, mis.n, mis.stage, mis.seen, mis.bad, mis.row].join('|'); if (key === lab.key) return; lab.key = key;
  g.fillStyle = B_PAPER; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(W - 30, 30, -(W - 60), H - 60); g.clip('evenodd'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.strokeStyle = B_RED; g.lineWidth = 24; for (let x = -H; x < W + H; x += 68) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke(); } g.restore(); g.strokeStyle = B_GOLD; g.lineWidth = 5; g.strokeRect(36, 36, W - 72, H - 72); g.textBaseline = 'middle'; g.textAlign = 'left';
  if (mis.on) { mis.draw(g, W, H); lab.tex.needsUpdate = true; return; }
  if (!gate) {
    g.fillStyle = B_RED; g.font = `900 84px ${ROUNDF}`; g.fillText('Scegli una porta logica', 90, 130); g.font = `900 54px ${ROUNDF}`;
    ['Prendi un blocco colorato dal vassoio', 'Infilalo nella presa dorata', 'Premi gli ingressi A e B', 'Guarda quando si accende la lampada'].forEach((t, k) => { drawBall(g, 134, 260 + k * 118, 42, k % 2, String(k + 1)); g.fillStyle = B_INK; g.textAlign = 'left'; g.fillText(t, 220, 264 + k * 118); });
  } else {
    const col = hex(gate), one = gate === 'NOT', rows = one ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]], cols = one ? ['A', 'Y'] : ['A', 'B', 'Y'], X0 = 900, TW = 556, cw = TW / cols.length, rh = Math.min(140, 520 / rows.length);
    g.fillStyle = col; roundRect(g, 70, 70, 780, 120, 28); g.fill(); g.fillStyle = '#fff'; g.font = `900 84px ${ROUNDF}`; g.fillText('Porta ' + gate, 110, 134);
    const vals = one ? [A] : [A, B], ys = one ? [380] : [300, 480]; g.lineCap = 'round'; const wire = (x0, y0, x1, y1, on) => { for (const [lw, c] of [[18, on ? '#1f9a4a' : '#c9b79a'], [7, on ? '#a8ffc0' : '#e4d8c0']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } };
    ys.forEach((yy, k) => wire(170, yy, 390, one ? 380 : 380 + (k ? 40 : -40), vals[k])); wire(540, 380, 690, 380, y); ys.forEach((yy, k) => { drawBall(g, 150, yy, 58, vals[k]); g.fillStyle = B_INK; g.textAlign = 'center'; g.font = `900 46px ${ROUNDF}`; g.fillText('AB'[k], 150, yy + 88); }); drawGateSymbol(g, gate, 460, 380, 2300, col, '#fffdf6'); drawBall(g, 740, 380, 74, y); g.fillStyle = B_INK; g.font = `900 46px ${ROUNDF}`; g.fillText('Y', 740, 380 + 112);
    g.fillStyle = col; roundRect(g, 70, 610, 780, 130, 28); g.fill(); g.fillStyle = '#fff'; const r = STATIONS_CFG.find(c => c.gate === gate).rule; let f = 62; do { g.font = `900 ${f}px ${ROUNDF}`; f -= 3; } while (g.measureText(r).width > 730); g.fillText(r, 460, 678);
    g.fillStyle = B_GREEN; roundRect(g, X0, 70, TW, 76, 20); g.fill(); cols.forEach((c, i) => { g.fillStyle = c === 'Y' ? '#ffd98a' : '#fff'; g.font = `900 50px ${ROUNDF}`; g.fillText(c, X0 + cw * (i + 0.5), 111); });
    rows.forEach((q, k) => { const yy = 158 + k * rh, out = one ? !q[0] : GATE_FN[gate](!!q[0], !!q[1]), cur = q.every((v, i) => v === +vals[i]); g.fillStyle = cur ? 'rgba(255,205,90,0.55)' : k % 2 ? 'rgba(120,80,50,0.10)' : 'rgba(120,80,50,0.04)'; roundRect(g, X0, yy, TW, rh - 8, 20); g.fill(); if (cur) { g.strokeStyle = B_GOLD; g.lineWidth = 7; g.stroke(); } [...q, +out].forEach((v, i) => drawBall(g, X0 + cw * (i + 0.5), yy + rh / 2 + 3, rh * 0.31, v)); }); g.textAlign = 'left';
  }
  LAB_GATES.forEach((t, k) => { const x = 70 + k * 201, done = lab.tried.has(t); g.fillStyle = done ? hex(t) : 'rgba(120,80,50,0.14)'; roundRect(g, x, H - 158, 188, 84, 22); g.fill(); g.fillStyle = done ? '#fff' : B_SOFT; g.font = `900 42px ${ROUNDF}`; g.textAlign = 'center'; g.fillText(t, x + 94, H - 114); g.textAlign = 'left'; }); lab.tex.needsUpdate = true;
}
function updateLab(dt, t) {
  if (!lab.frame || game.area !== 'factory' || lab.far) return;
  // un blocco lasciato vicino alla presa ci entra da solo (ma non subito dopo averlo tolto)
  if (lab.autoSnap) for (const p of lab.blocks) {
    if (p.state !== 'free' && p.state !== 'held') continue; const b = p.body; _v4.set(b.position.x, b.position.y, b.position.z); const d = _v4.distanceTo(lab.slotW);
    if (lab.near === p) { if (d > 0.16) lab.near = null; continue; }
    if (d < 0.075) { labInsert(p); break; }
  }
  if (labSlot.item) { const b = labSlot.item.body; b.position.set(lab.slotW.x, lab.slotW.y, lab.slotW.z); b.velocity.setZero(); }
  for (const [d, x] of [[lab.swA, 'A'], [lab.swB, 'B']]) d.group.visible = x === 'A' || (mis.on && mis.m ? mis.m.gate !== 'NOT' : lab.gate !== 'NOT'); mis.update(dt); const y = labY(); if (y !== lab.y) { lab.y = y; if (y) synth.play('ding', 0.5, 1.2, lab.bulb.getWorldPosition(_v4)); }
  lab.bulbMat.emissive.setHex(y ? 0xffd34d : 0x000000); lab.treeMat.emissiveIntensity = y ? 2.2 + 0.4 * Math.sin(t * 6) : 0;
  lab.wireA.emissive.setHex(lab.gate && lab.A.value ? COL_TRUE : 0x000000); lab.wireB.emissive.setHex(lab.gate && lab.gate !== 'NOT' && lab.B.value ? COL_TRUE : 0x000000); lab.wireY.emissive.setHex((mis.tailOn ? labBase() : y) ? COL_TRUE : 0x000000);
  lab.slotRing.material.emissiveIntensity = lab.gate ? 0.6 : 1 + 0.8 * Math.sin(t * 4); lab.hint.sprite.visible = !lab.gate;
  lab.yLabel.set(lab.gate ? `Y = ${+y}` : 'Y = ?', lab.gate ? (y ? CSS_TRUE : CSS_FALSE) : CSS_WAIT);
  labDrawBoard();
}
// ingresso nel laboratorio (dal menu del docente o dal pulsante finale)
const LAB_LINES = ['Benvenuto nel mio Laboratorio! Qui ci sono tutte e sette le porte logiche, e nessuna macchina da salvare.', 'Prendi un blocco colorato e infilalo nella presa dorata. Poi premi A e B e guarda la lampada!', 'Quando ti senti pronto premi il pulsante Missioni: ne ho dieci per te!'];
function goLab() {
  hideAllBubbles(); hideButtons(); lab.setFar(false); game.phase = 'travel'; endPanel.visible = false; consegna.off(); dono.hide(); mis.stop(); const P = lab.frame.localToWorld(new V3(0, 0, 0.1));
  if (!lab.again) { lab.again = new FloatButton('RICOMINCIA', 0xff6a5a, () => startIntro()); }
  travel('factory', P.x, P.z, lab.frame.rotation.y, () => {
    game.phase = 'lab'; game.stIdx = -1; board.group.visible = false; santa.root.visible = false; elves.forEach(e => { e.root.visible = false; }); tree.set(7, true); tree.star(1); lab.blocks.forEach(p => { if (p.state === 'socket') labSlot.detach(p); p.respawnHome(false); }); lab.A.value = lab.B.value = false; lab.tried.clear(); lab.allDone = false; lab.key = '';
    const pp = lab.frame.localToWorld(new V3(1.5, 0, -1.5)); placeElf(8, pp, faceTo(pp.x, pp.z, P)); music.play('deck', 0.2);
    lab.frame.localToWorld(lab.again.group.position.set(1.0, 0.98, -0.42)); lab.again.group.rotation.set(0, lab.frame.rotation.y - 0.5, 0); lab.again.group.visible = true; lab.again.shownT = 0; mis.showButton(true); runSeq([{ wait: 0.6 }, ...LAB_LINES.map(t => [8, t])], null);
  }, { back: 0.62, side: 0.2 });
}
window.addEventListener('keydown', e => {
  if (game.phase !== 'lab') return; const k = e.key.toUpperCase();
  if (lab.locked) return; if (k === 'A') lab.swA.btn.press(); else if (k === 'B') lab.swB.btn.press();
  else if (k >= '1' && k <= '7') labInsert(lab.blocks[+k - 1]);
});
