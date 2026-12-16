'use strict';
/* =========================================================
   LABORATORIO DELLE PORTE LOGICHE (gioco libero)
   Un banco vicino all'ingresso della fabbrica con tutte e sette le porte:
   NOT, AND, OR, NAND, NOR, XOR, XNOR. Si prende un blocco colorato, lo si
   infila nella presa, si provano gli interruttori A e B e si guarda la
   lampada (e l'alberello che si accende). Pino spiega ogni porta.
   ========================================================= */
const LAB_GATES = ['NOT', 'AND', 'OR', 'NAND', 'NOR', 'XOR', 'XNOR'];
const LAB_COL = { NOT: 0xff8a3a, AND: 0x3a8aff, OR: 0x2ecc71, NAND: 0xa55eea, NOR: 0xff4d5a, XOR: 0xf7c531, XNOR: 0x1abc9c };
const LAB_TALK = {
  NOT: 'La NOT ha un solo ingresso: usa solo l\'interruttore A. Se A = 0 la lampada si accende, se A = 1 si spegne. Rovescia tutto!',
  AND: 'L\'AND accende la lampada solo se A E B sono tutti e due a 1. Prova le quattro combinazioni con gli interruttori!',
  OR: 'L\'OR accende la lampada se ALMENO UNO tra A e B è a 1. Si spegne solo con A = 0 e B = 0.',
  NAND: 'La NAND è il contrario dell\'AND: si spegne solo quando A e B sono tutti e due a 1. Con sole NAND si costruiscono tutte le altre porte!',
  NOR: 'La NOR è il contrario dell\'OR: si accende solo quando A e B sono tutti e due a 0.',
  XOR: 'La XOR, "o l\'uno o l\'altro": si accende quando A e B sono DIVERSI.',
  XNOR: 'La XNOR è un comparatore: si accende quando A e B sono UGUALI.'
};
const lab = { autoSnap: true, frame: null, A: new InputNode('A', 0), B: new InputNode('B', 0), gate: null, blocks: [], tried: new Set(), ret: -1, key: '', allDone: false, y: false, near: null };
const labSlot = { locked: false, item: null, detach(p) { if (this.item === p) { this.item = null; lab.gate = null; lab.near = p; } p.state = 'free'; p.makeDynamic(); } };
const labY = () => !lab.gate ? false : lab.gate === 'NOT' ? !lab.A.value : GATE_FN[lab.gate](lab.A.value, lab.B.value);
function gateTopTex(type) {
  const c = mkCanvas(256, 256), g = c.getContext('2d'), col = '#' + LAB_COL[type].toString(16).padStart(6, '0');
  g.fillStyle = col; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#fff8e6'; g.lineWidth = 12; roundRect(g, 10, 10, 236, 236, 30); g.stroke();
  drawGateSymbol(g, type, 128, 108, 1300, '#ffffff', 'rgba(255,255,255,0.25)');
  g.fillStyle = '#ffffff'; g.font = `900 52px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(type, 128, 205);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function buildLab() {
  const F = lab.frame = new THREE.Group(); F.position.set(4.5, 0, -31.95); F.rotation.y = Math.PI; factoryGroup.add(F); F.updateMatrixWorld(true);
  const L = (x, y, z) => F.localToWorld(new V3(x, y, z));
  // banco da lavoro verde con piano di legno e profilo dorato
  addMesh(F, rbox(2.3, 0.06, 0.62, 0.03), MAT.wood, 0, 0.83, -0.8);
  addMesh(F, rbox(2.2, 0.78, 0.52, 0.05), std(0x1f5a3a, 0.55), 0, 0.4, -0.82);
  addMesh(F, rbox(2.3, 0.035, 0.03, 0.012), MAT.gold, 0, 0.83, -0.49);
  for (let k = 0; k < 4; k++) addMesh(F, rbox(0.46, 0.28, 0.02, 0.02), std(0x2a6a46, 0.5), -0.8 + k * 0.53, 0.42, -0.555);
  for (let k = 0; k < 4; k++) addMesh(F, new THREE.SphereGeometry(0.018, 10, 8), MAT.gold, -0.8 + k * 0.53, 0.47, -0.54);
  addStaticBox(4.5, 0.43, -31.17, 1.15, 0.43, 0.31); nav('factory', 3.35, 5.65, -31.47, -30.5);
  // insegna e lavagna luminosa
  const sign = textSign(['LABORATORIO DELLE PORTE LOGICHE'], 1.95, 0.2, { w: 1536, h: 158 }); sign.position.set(0, 2.62, -1.06); F.add(sign);
  addMesh(F, rbox(2.02, 1.08, 0.04, 0.03), MAT.gold, 0, 1.93, -1.09);
  lab.c = mkCanvas(1536, 800); lab.g = lab.c.getContext('2d'); lab.tex = new THREE.CanvasTexture(lab.c); lab.tex.colorSpace = THREE.SRGBColorSpace; lab.tex.anisotropy = 8;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.92, 1.0), new THREE.MeshBasicMaterial({ map: lab.tex, toneMapped: false })); scr.position.set(0, 1.93, -1.065); scr.userData.dynamic = true; F.add(scr);
  // interruttori A e B
  lab.swA = new ToggleButton(F, new V3(-0.85, 0.86, -0.62), lab.A, 'Interruttore A'); lab.swB = new ToggleButton(F, new V3(-0.55, 0.86, -0.62), lab.B, 'Interruttore B');
  lab.swA.group.userData.dynamic = lab.swB.group.userData.dynamic = true;
  // presa per la porta, con i fili che la collegano agli interruttori e alla lampada
  const slot = new THREE.Group(); slot.position.set(-0.12, 0.86, -0.72); slot.userData.dynamic = true; F.add(slot);
  addMesh(slot, new THREE.CylinderGeometry(0.105, 0.115, 0.02, 32), MAT.gold, 0, 0.01, 0); addMesh(slot, rbox(0.135, 0.012, 0.135, 0.01), MAT.black, 0, 0.022, 0);
  lab.slotRing = addMesh(slot, new THREE.TorusGeometry(0.1, 0.008, 8, 40), glowMat(0xffd34d, 1.5), 0, 0.03, 0, Math.PI / 2);
  lab.slotW = L(-0.12, 0.86 + 0.028 + 0.025, -0.72);
  lab.hint = new TextSprite('Metti qui una porta', { size: 0.045, w: 512, h: 96, color: '#ffe08a' }); lab.hint.sprite.position.set(-0.12, 1.06, -0.72); F.add(lab.hint.sprite);
  const wire = (pts, m) => addMesh(F, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V3(...p))), 30, 0.008, 6, false), m);
  lab.wireA = std(0x444444, 0.5); lab.wireB = std(0x444444, 0.5); lab.wireY = std(0x444444, 0.5);
  wire([[-0.85, 0.87, -0.72], [-0.6, 0.875, -0.8], [-0.19, 0.875, -0.78]], lab.wireA); wire([[-0.55, 0.87, -0.7], [-0.35, 0.875, -0.7], [-0.19, 0.875, -0.68]], lab.wireB); wire([[-0.05, 0.875, -0.72], [0.12, 0.875, -0.86], [0.3, 0.87, -0.9]], lab.wireY);
  // lampada a bulbo e alberello che si accendono quando Y = 1
  addMesh(F, new THREE.CylinderGeometry(0.04, 0.06, 0.2, 16), MAT.brass, 0.3, 0.96, -0.9); addMesh(F, new THREE.CylinderGeometry(0.045, 0.045, 0.05, 16), MAT.silver, 0.3, 1.08, -0.9);
  lab.bulbMat = new THREE.MeshStandardMaterial({ color: 0xfff6dd, emissive: 0x000000, emissiveIntensity: 2.4, transparent: true, opacity: 0.92, roughness: 0.1, toneMapped: false });
  lab.bulb = addMesh(F, new THREE.SphereGeometry(0.075, 24, 18), lab.bulbMat, 0.3, 1.17, -0.9); lab.bulb.userData.dynamic = true;
  srand(41); const tree = christmasTree(0.55, 0.2, { ornaments: 10, lights: 0 }); tree.position.set(0.95, 0.86, -0.92); F.add(tree);
  lab.treeMat = new THREE.MeshStandardMaterial({ color: 0x222222, emissive: 0xffd34d, emissiveIntensity: 0, toneMapped: false });
  for (let k = 0; k < 18; k++) { const u = k / 18, a = k * 2.4, r = 0.19 * (1 - u) + 0.02; const l = addMesh(F, new THREE.SphereGeometry(0.012, 8, 6), lab.treeMat, 0.95 + Math.cos(a) * r, 0.95 + u * 0.42, -0.92 + Math.sin(a) * r); l.userData.dynamic = true; }
  lab.yLabel = new TextSprite('Y = 0', { size: 0.06, w: 256, h: 96, color: CSS_FALSE }); lab.yLabel.sprite.position.set(0.3, 1.36, -0.9); F.add(lab.yLabel.sprite);
  // vassoio con i sette blocchi-porta
  addMesh(F, rbox(0.7, 0.014, 0.44, 0.01), MAT.darkWood, 0.6 - 0.02, 0.865, -0.66 + 0.0);
  LAB_GATES.forEach((type, k) => {
    const row = k < 4 ? 0 : 1, x = row ? 0.38 + (k - 4) * 0.16 + 0.08 : 0.34 + k * 0.16, z = row ? -0.8 : -0.56;
    const m = new THREE.Group(); addMesh(m, rbox(0.12, 0.05, 0.12, 0.014), std(LAB_COL[type], 0.4), 0, 0, 0);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(0.108, 0.108), new THREE.MeshStandardMaterial({ map: gateTopTex(type), roughness: 0.5 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.0256; m.add(top);
    const p = new Prop({ name: 'Porta ' + type, kind: 'gate', mesh: m, half: [0.06, 0.025, 0.06], mass: 0.12, sound: 'wood', area: 'factory', home: { pos: L(x, 0.9, z), quat: F.getWorldQuaternion(new Q()) }, respawn: 5 });
    p.gateType = type; p.onClick = () => labInsert(p); lab.blocks.push(p);
  });
}
function labInsert(p) {
  if (labSlot.item === p) return;
  let old = null; if (labSlot.item) { old = labSlot.item; labSlot.detach(old); old.respawnHome(true); }
  if (p.holder) { p.holder.held = null; p.holder = null; }
  p.state = 'socket'; p.socketOwner = labSlot; const b = p.body; b.type = CANNON.Body.KINEMATIC; b.collisionResponse = false; b.velocity.setZero(); b.angularVelocity.setZero();
  b.position.set(lab.slotW.x, lab.slotW.y, lab.slotW.z); const q = lab.frame.getWorldQuaternion(_q2); b.quaternion.set(q.x, q.y, q.z, q.w);
  labSlot.item = p; lab.gate = p.gateType; lab.near = old; synth.play('plug', 1, 1, lab.slotW); synth.play('magic', 0.45, 1.2, lab.slotW); sparkBurst(lab.slotW.clone(), 12, LAB_COL[p.gateType]);
  const first = !lab.tried.has(p.gateType); lab.tried.add(p.gateType); labExplain(p.gateType, first);
}
function labExplain(type, first) {
  const pino = elves[8], near = pino && pino.root.visible && pino.root.position.distanceTo(lab.frame.position) < 4;
  lab.msg = LAB_TALK[type];
  if (near) { pino.say((first ? '' : 'Di nuovo la ' + type + '! ') + LAB_TALK[type], 8); pino.setMode('wave', 1.2); }
  if (lab.tried.size === LAB_GATES.length && !lab.allDone) {
    lab.allDone = true; synth.play('confetti', 0.9, 1, lab.slotW); setTimeout(() => synth.play('applause', 0.6, 1, lab.slotW), 300);
    for (let k = 0; k < 5; k++) setTimeout(() => sparkBurst(lab.frame.localToWorld(new V3(rnd(-0.9, 0.9), 1.6, -0.9)), 20, [0xffe08a, 0xff6a5a, 0x8ad0ff, 0xb8ff9a][k % 4]), k * 250);
    if (near) setTimeout(() => { pino.say('Le hai provate tutte e sette! Sei un vero Mago delle Porte Logiche!', 6); pino.setMode('dance', 5); }, 8500);
  }
}
function labDrawBoard() {
  const g = lab.g, W = 1536, H = 800, A = lab.A.value, B = lab.B.value, gate = lab.gate, y = labY();
  const key = [gate, A, B, [...lab.tried].join(',')].join('|'); if (key === lab.key) return; lab.key = key;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#16382a'); gr.addColorStop(1, '#0d2219'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  g.textBaseline = 'middle'; g.textAlign = 'left';
  if (!gate) {
    g.fillStyle = '#ffe08a'; g.font = `900 70px ${ROUNDF}`; g.fillText('Scegli una porta logica', 50, 90);
    g.fillStyle = '#ffffff'; g.font = `700 44px ${FONT}`;
    ['1. Prendi un blocco colorato dal vassoio', '2. Infilalo nella presa dorata al centro', '3. Usa gli interruttori A e B', '4. Guarda quando si accende la lampada'].forEach((t, k) => g.fillText(t, 60, 200 + k * 70));
  } else {
    const col = '#' + LAB_COL[gate].toString(16).padStart(6, '0');
    g.fillStyle = col; g.font = `900 84px ${ROUNDF}`; g.fillText('Porta ' + gate, 50, 80);
    drawGateSymbol(g, gate, 210, 290, 2600, col, 'rgba(255,255,255,0.12)');
    g.fillStyle = '#ffffff'; g.font = `700 36px ${FONT}`; let yy = 160; const words = GATE_INFO[gate].split(' '); let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > 380) { g.fillText(line, 420, yy); yy += 46; line = w; } else line = t; } if (line) g.fillText(line, 420, yy);
    g.fillStyle = '#cfe0d5'; g.font = `800 44px ${FONT}`; g.fillText(gate === 'NOT' ? 'Y = NOT A' : `Y = A ${gate} B`, 60, 470);
    g.fillStyle = y ? CSS_TRUE : CSS_FALSE; g.font = `900 64px ${FONT}`; g.fillText(gate === 'NOT' ? `A = ${+A}  →  Y = ${+y}` : `A = ${+A}, B = ${+B}  →  Y = ${+y}`, 60, 550);
    // tabella di verità
    const rows = gate === 'NOT' ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]], cols = gate === 'NOT' ? ['A', 'Y'] : ['A', 'B', 'Y'], TX = 900, TW = 560, rh = 82, cw = TW / cols.length;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(TX, 130, TW, rh); g.textAlign = 'center';
    cols.forEach((c, i) => { g.fillStyle = c === 'Y' ? '#ffe08a' : '#ffffff'; g.font = `900 48px ${FONT}`; g.fillText(c, TX + cw * (i + 0.5), 130 + rh / 2); });
    rows.forEach((r, k) => {
      const yy2 = 130 + rh * (k + 1), out = gate === 'NOT' ? !r[0] : GATE_FN[gate](!!r[0], !!r[1]), cur = gate === 'NOT' ? r[0] === +A : (r[0] === +A && r[1] === +B);
      g.fillStyle = cur ? 'rgba(255,224,138,0.25)' : k % 2 ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.06)'; g.fillRect(TX, yy2, TW, rh);
      if (cur) { g.lineWidth = 6; g.strokeStyle = '#ffe08a'; g.strokeRect(TX + 3, yy2 + 3, TW - 6, rh - 6); g.fillStyle = '#ffe08a'; g.font = `900 40px ${FONT}`; g.textAlign = 'right'; g.fillText('ORA ▶', TX - 12, yy2 + rh / 2); g.textAlign = 'center'; }
      [...r, +out].forEach((v, i) => { g.fillStyle = v ? CSS_TRUE : CSS_FALSE; g.font = `900 56px ${FONT}`; g.fillText(String(v), TX + cw * (i + 0.5), yy2 + rh / 2 + 2); });
    });
    g.textAlign = 'left';
  }
  // porte già provate
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, H - 120, W, 120); g.fillStyle = '#ffe08a'; g.font = `800 34px ${FONT}`; g.fillText(`Porte provate: ${lab.tried.size} / 7`, 40, H - 60);
  LAB_GATES.forEach((t, k) => { const x = 470 + k * 150, done = lab.tried.has(t); g.fillStyle = done ? '#' + LAB_COL[t].toString(16).padStart(6, '0') : 'rgba(255,255,255,0.12)'; roundRect(g, x, H - 95, 136, 70, 18); g.fill(); g.fillStyle = '#fff'; g.font = `900 30px ${FONT}`; g.textAlign = 'center'; g.fillText((done ? '✓ ' : '') + t, x + 68, H - 59); g.textAlign = 'left'; });
  lab.tex.needsUpdate = true;
}
function updateLab(dt, t) {
  if (!lab.frame || game.area !== 'factory') return;
  // un blocco lasciato vicino alla presa ci entra da solo (ma non subito dopo averlo tolto)
  if (lab.autoSnap) for (const p of lab.blocks) {
    if (p.state !== 'free' && p.state !== 'held') continue; const b = p.body; _v4.set(b.position.x, b.position.y, b.position.z); const d = _v4.distanceTo(lab.slotW);
    if (lab.near === p) { if (d > 0.16) lab.near = null; continue; }
    if (d < 0.075) { labInsert(p); break; }
  }
  if (labSlot.item) { const b = labSlot.item.body; b.position.set(lab.slotW.x, lab.slotW.y, lab.slotW.z); b.velocity.setZero(); }
  const y = labY(); if (y !== lab.y) { lab.y = y; if (y) synth.play('ding', 0.5, 1.2, lab.bulb.getWorldPosition(_v4)); }
  lab.bulbMat.emissive.setHex(y ? 0xffd34d : 0x000000); lab.treeMat.emissiveIntensity = y ? 2.2 + 0.4 * Math.sin(t * 6) : 0;
  lab.wireA.emissive.setHex(lab.gate && lab.A.value ? COL_TRUE : 0x000000); lab.wireB.emissive.setHex(lab.gate && lab.gate !== 'NOT' && lab.B.value ? COL_TRUE : 0x000000); lab.wireY.emissive.setHex(y ? COL_TRUE : 0x000000);
  lab.slotRing.material.emissiveIntensity = lab.gate ? 0.6 : 1 + 0.8 * Math.sin(t * 4); lab.hint.sprite.visible = !lab.gate;
  lab.yLabel.set(lab.gate ? `Y = ${+y}` : 'Y = ?', lab.gate ? (y ? CSS_TRUE : CSS_FALSE) : CSS_WAIT);
  labDrawBoard();
}
// ingresso nel laboratorio (dal menu del docente, dal pulsante finale o dal visore)
function goLab() {
  hideAllBubbles(); lab.ret = game.endShown || game.phase === 'end' ? -2 : game.stIdx; game.phase = 'travel';
  const P = lab.frame.localToWorld(new V3(0, 0, 0.1));
  travel('factory', P.x, P.z, lab.frame.rotation.y, () => {
    game.phase = 'lab'; game.stIdx = -1; board.group.visible = false; santa.root.visible = false; elves.forEach(e => { e.root.visible = false; });
    const pp = lab.frame.localToWorld(new V3(-1.45, 0, -0.3)); placeElf(8, pp, Math.atan2(P.x - pp.x, P.z - pp.z)); music.play('deck', 0.22);
    runSeq([[8, 'Benvenuto nel mio Laboratorio! Qui ci sono tutte e sette le porte logiche: NOT, AND, OR, NAND, NOR, XOR e XNOR.'], [8, 'Prendi un blocco colorato dal vassoio e infilalo nella presa dorata. Poi gioca con gli interruttori A e B e guarda la lampada!']], null);
  });
}
function leaveLab() { if (lab.ret >= 0) goStation(lab.ret); else startIntro(); }
window.addEventListener('keydown', e => {
  if (game.phase !== 'lab') return; const k = e.key.toUpperCase();
  if (k === 'A') lab.swA.btn.press(); else if (k === 'B') lab.swB.btn.press();
  else if (k >= '1' && k <= '7') labInsert(lab.blocks[+k - 1]);
});
