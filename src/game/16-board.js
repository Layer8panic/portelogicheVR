'use strict';
/* =========================================================
   LAVAGNA DELLA STAZIONE
   Un biglietto di Natale gigante, con tre cose sole:
     a sinistra  il circuito dal vivo: gli ingressi, la porta, l'uscita Y
     a destra    la tabella di verità, che si riempie man mano che si prova
     in basso    una frase: che cosa fare adesso
   Gli 1 sono palline verdi accese, gli 0 palline rosse spente.
   ========================================================= */
const B_PAPER = '#fbf3df', B_INK = '#3a1a12', B_RED = '#a3141d', B_GREEN = '#1d6a3a', B_GOLD = '#c8923a', B_SOFT = '#8a6a50';
function drawBall(g, x, y, r, v, txt) { // pallina dell'albero con dentro il valore
  g.save(); g.fillStyle = '#b98a3c'; g.fillRect(x - r * 0.2, y - r * 1.2, r * 0.4, r * 0.3); g.strokeStyle = '#b98a3c'; g.lineWidth = r * 0.08; g.beginPath(); g.arc(x, y - r * 1.28, r * 0.13, 0, TAU); g.stroke();
  if (v) { g.shadowColor = 'rgba(60,220,110,0.9)'; g.shadowBlur = r * 0.7; }
  const gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r); const c = v ? ['#8ff0a8', '#22a850', '#0f6a30'] : ['#e8807a', '#b31a24', '#6a0c12']; gr.addColorStop(0, c[0]); gr.addColorStop(0.5, c[1]); gr.addColorStop(1, c[2]); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(x - r * 0.38, y - r * 0.45, r * 0.22, r * 0.13, -0.6, 0, TAU); g.fill();
  g.fillStyle = '#ffffff'; g.font = `900 ${r * 1.15}px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt ?? (v ? '1' : '0'), x, y + r * 0.08); g.restore();
}
function drawGift(g, x, y, s) { // pacchetto chiuso: risultato ancora da scoprire
  g.save(); g.fillStyle = B_GOLD; roundRect(g, x - s, y - s * 0.62, s * 2, s * 1.6, s * 0.16); g.fill(); g.fillStyle = B_RED; g.fillRect(x - s * 0.18, y - s * 0.62, s * 0.36, s * 1.6); g.fillRect(x - s, y - s * 0.1, s * 2, s * 0.3);
  g.strokeStyle = B_RED; g.lineWidth = s * 0.2; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(x + q * s * 0.36, y - s * 0.86, s * 0.34, s * 0.2, q * 0.5, 0, TAU); g.stroke(); }
  g.fillStyle = '#fff'; g.font = `900 ${s * 1.1}px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = s * 0.16; g.strokeStyle = B_INK; g.strokeText('?', x, y + s * 0.2); g.fillText('?', x, y + s * 0.2); g.restore();
}
class Board {
  constructor() {
    this.W = 1600; this.H = 1160; this.c = mkCanvas(this.W, this.H); this.g = this.c.getContext('2d'); this.bg = mkCanvas(this.W, this.H);
    { const g = this.bg.getContext('2d'), W = this.W, H = this.H; g.fillStyle = B_PAPER; g.fillRect(0, 0, W, H); srand(31); for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(160,110,60,${srr(0.01, 0.05)})`; g.beginPath(); g.arc(sr() * W, sr() * H, srr(2, 26), 0, TAU); g.fill(); }
      // bordo a bastoncino di zucchero
      g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(W - 34, 34, -(W - 68), H - 68); g.clip('evenodd'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.strokeStyle = B_RED; g.lineWidth = 26; for (let x = -H; x < W + H; x += 74) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke(); } g.restore();
      g.strokeStyle = B_GOLD; g.lineWidth = 6; g.strokeRect(40, 40, W - 80, H - 80);
      // agrifoglio negli angoli in basso
      for (const q of [0, 1]) { g.save(); g.translate(q ? W - 78 : 78, H - 78); g.scale(q ? -1 : 1, 1); for (const a of [-1.2, -0.35]) { g.save(); g.rotate(a); g.fillStyle = B_GREEN; g.beginPath(); g.moveTo(0, 0); for (let k = 0; k <= 4; k++) { g.quadraticCurveTo(14 + k * 17, -9, 20 + k * 17, -22 + Math.abs(k - 1.5) * 4); } g.lineTo(104, 0); for (let k = 4; k >= 0; k--) g.quadraticCurveTo(14 + k * 17, 9, 12 + k * 17, 22 - Math.abs(k - 1.5) * 4); g.fill(); g.restore(); } g.fillStyle = B_RED; for (const [x, y] of [[4, -4], [22, 4], [8, -24]]) { g.beginPath(); g.arc(x, y, 13, 0, TAU); g.fill(); } g.restore(); } }
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); this.tex.generateMipmaps = true;
    const G0 = this.group = new THREE.Group(); G0.userData.dynamic = true; factoryGroup.add(G0); const P = this.panel = new THREE.Group(); G0.add(P);
    // tavola di legno su due pali, con neve, ghirlanda e lucine
    addMesh(P, rbox(1.62, 1.2, 0.05, 0.03), MAT.darkWood, 0, 0, -0.035); addMesh(P, rbox(1.7, 0.07, 0.12, 0.034), MAT.snow, 0, 0.62, -0.02);
    this.poles = [-0.72, 0.72].map(x => addMesh(G0, new THREE.CylinderGeometry(0.03, 0.034, 1.75, 16), MAT.candy, x, -0.95, -0.075));
    const pts = []; for (let k = 0; k <= 10; k++) pts.push(new V3(-0.82 + k * 0.164, 0.6 - Math.sin(k / 10 * Math.PI * 3) ** 2 * 0.05, 0.03)); P.add(garland(pts, 0.036)); P.add(stringLights(pts.map(p => p.clone().add(new V3(0, -0.03, 0.03))), 22, [0xffb45a, 0xff4030, 0x58d070], 0.008));
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, color: 0xd8d2c8 }); const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.52, 1.102), this.mat); scr.position.z = 0.002; P.add(scr);
    this.key = ''; this.pop = 0;
  }
  tall(k) { this.poles.forEach(p => { p.scale.y = k; p.position.y = -0.075 - 0.875 * k; }); }
  place(st) { this.tall(1); const p = st.boardPose; st.frame.updateMatrixWorld(true); st.frame.localToWorld(this.group.position.copy(p.pos)); this.group.rotation.y = st.frame.rotation.y + p.ry; this.key = ''; }
  // sotto l'albero: tutte e sette le porte insieme, ognuna con il suo simbolo e la sua regola
  recap(P) {
    const g = this.g, W = this.W, H = this.H; g.drawImage(this.bg, 0, 0); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = B_RED; roundRect(g, 66, 66, W - 132, 118, 30); g.fill(); g.fillStyle = '#fff'; g.font = `900 72px ${ROUNDF}`; g.fillText('Le sette porte logiche', W / 2, 128);
    const tile = (t, x, y, w, h) => { const c = STATIONS_CFG.find(q => q.gate === t), col = '#' + GATE_COL[t].toString(16).padStart(6, '0'); g.fillStyle = '#fffdf6'; roundRect(g, x, y, w, h, 26); g.fill(); g.lineWidth = 7; g.strokeStyle = col; g.stroke(); drawGateSymbol(g, t, x + 105, y + h / 2, 1250, col, '#fffdf6'); g.textAlign = 'left'; g.fillStyle = col; g.font = `900 60px ${ROUNDF}`; g.fillText(t, x + 212, y + h * 0.32); g.fillStyle = B_INK; const s = this.fit(c.rule, w - 232, 40, 22); g.font = `900 ${s}px ${ROUNDF}`; g.fillText(c.rule, x + 212, y + h * 0.7); };
    tile('NOT', 470, 212, 660, 168); [['AND', 'NAND'], ['OR', 'NOR'], ['XOR', 'XNOR']].forEach(([a, b], k) => { const y = 410 + k * 196; tile(a, 84, y, 672, 172); tile(b, 844, y, 672, 172); g.fillStyle = '#' + GATE_COL.NOT.toString(16).padStart(6, '0'); g.beginPath(); g.moveTo(766, y + 66); g.lineTo(806, y + 66); g.lineTo(806, y + 44); g.lineTo(838, y + 86); g.lineTo(806, y + 128); g.lineTo(806, y + 106); g.lineTo(766, y + 106); g.fill(); });
    g.textAlign = 'center'; g.fillStyle = B_SOFT; g.font = `900 40px ${ROUNDF}`; g.fillText('Il pallino sulla punta è una NOT: ribalta la risposta', W / 2, 1040); this.tex.needsUpdate = true; this.key = '';
    const a = -0.5, G0 = this.group; G0.position.set(P.x + Math.sin(a) * 3.75, 2.9, P.z - Math.cos(a) * 3.75); G0.rotation.y = 0.5; G0.scale.setScalar(1.27); this.tall(1.34); G0.visible = true; this.bump(); synth.play('magic', 0.6, 1.1, G0.position);
  }
  bump() { this.pop = 1; }
  animate(dt) { this.pop = Math.max(0, this.pop - dt * 2.2); const s = 1 + Math.sin(this.pop * Math.PI) * 0.035; this.panel.scale.set(s, s, 1); }
  fit(t, w, size, min = 20, weight = 900, f = ROUNDF) { const g = this.g; for (let s = size; s >= min; s -= 2) { g.font = `${weight} ${s}px ${f}`; if (g.measureText(t).width <= w) return s; } return min; }
  footer(st) {
    if (st.stage === 'monta') return [st.q.bad ? 'Non è quella: provane un\'altra' : st.cfg.quadro.slots.length > 1 && st.names.length > 1 && st.cfg.quadro.tray.length > 2 ? 'Costruisci la porta giusta!' : st.cfg.quadro.slots.length > 1 ? 'Che cosa manca dopo la ' + st.cfg.quadro.slots[0] + '?' : st.cfg.quadro.tray.length > 1 ? 'Quale porta ci vuole?' : 'Infila la porta ' + st.cfg.gate + ' nella presa', B_RED];
    if (st.stage === 'fatto') return ['Fatto! Un altro anello acceso sull\'albero', B_GREEN];
    if (st.stage === 'accendi') return [st.output.value === st.want ? 'Premi il pulsante rosso: RIAVVIA!' : st.cfg.goal, st.output.value === st.want ? B_RED : B_GREEN];
    if (st.quiz === 'chiede') return ['Indovina: Y sarà 0 oppure 1?', B_GOLD];
    if (st.stage === 'scoperto') return ['Tabella completa: ecco la regola!', B_GREEN];
    const left = (1 << st.names.length) - st.seen.size; return [left === (1 << st.names.length) ? 'Prova tutte le combinazioni' : left === 1 ? 'Ne manca una: provala!' : `Prova ancora: ne mancano ${left}`, B_RED];
  }
  update(st, dt, force) {
    this.animate(dt); const vals = st.names.map(n => st.inputs[n].value ? 1 : 0), y = st.output.value, F = this.footer(st), solved = stations.filter(s => s.solved).length;
    const Q0 = st.q, two = Q0.S.length > 1, on = k => Q0.items[k] && !Q0.items[k].wrong ? Q0.items[k].gateType : null, inPlace = Q0.done; const key = [st.idx, vals.join(''), y, st.stage, st.quiz, st.seen.size, F[0], solved, on(0), on(1), inPlace].join('|'); if (key === this.key && !force) return; this.key = key;
    const g = this.g, W = this.W, H = this.H, C = st.cfg, gc = '#' + GATE_COL[C.gate].toString(16).padStart(6, '0'); g.drawImage(this.bg, 0, 0); g.textBaseline = 'middle';
    // intestazione: numero, nome, porta
    g.fillStyle = B_RED; roundRect(g, 66, 66, W - 132, 132, 30); g.fill(); g.fillStyle = gc; g.strokeStyle = '#fff'; g.lineWidth = 6; g.font = `900 84px ${ROUNDF}`; const nome = inPlace ? C.gate : '?'; if (!inPlace) g.fillStyle = B_SOFT; const bw = g.measureText(nome).width + 64; roundRect(g, 86, 82, bw, 100, 24); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(nome, 86 + bw / 2, 136); g.textAlign = 'left'; const ts = this.fit(C.title, W - 240 - bw - 330, 66, 40); g.font = `900 ${ts}px ${ROUNDF}`; g.fillText(C.title, 86 + bw + 34, 136);
    for (let k = 0; k < 7; k++) { const x = W - 372 + k * 44, on = stations[k].solved; g.fillStyle = on ? '#ffd45e' : 'rgba(0,0,0,0.28)'; if (on) { g.shadowColor = '#ffd45e'; g.shadowBlur = 16; } g.beginPath(); g.arc(x, 132, k === st.idx ? 19 : 14, 0, TAU); g.fill(); g.shadowBlur = 0; if (k === st.idx) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.stroke(); } }
    // circuito dal vivo
    const n = vals.length, gx = 480, gy = 470, ys = n === 1 ? [gy] : [gy - 118, gy + 118];
    const wire = (pts, on) => { g.lineCap = g.lineJoin = 'round'; for (const [lw, c] of [[20, on ? '#1f9a4a' : '#c9b79a'], [8, on ? '#a8ffc0' : '#e4d8c0']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); } };
    // finché la regola non è scoperta le porte composte si vedono fatte a pezzi: prima una, poi la NOT
    const split = two && (st.stage === 'monta' || st.stage === 'scopri'), hex = t => '#' + GATE_COL[t].toString(16).padStart(6, '0'), g1 = split ? 400 : gx, yv = inPlace ? y : null, vuota = (x, w) => { g.save(); g.setLineDash([16, 13]); g.lineWidth = 7; g.strokeStyle = B_GOLD; g.fillStyle = 'rgba(200,146,58,0.12)'; roundRect(g, x - w, gy - 74, w * 2, 148, 22); g.fill(); g.stroke(); g.restore(); g.fillStyle = B_GOLD; g.textAlign = 'center'; g.font = `900 104px ${ROUNDF}`; g.fillText('?', x, gy + 6); };
    ys.forEach((yy, k) => { const ty = n === 1 ? gy : gy + (k ? 44 : -44); wire([[190, yy], [split ? 270 : 300, yy], [split ? 270 : 300, ty], [g1 - 60, ty]], vals[k]); });
    if (split) { const m = Q0.val(0); wire([[g1 + 80, gy], [612, gy]], m === true); wire([[612, gy], [700, gy]], yv); if (on(0)) drawGateSymbol(g, on(0), g1, gy, 1900, hex(on(0)), '#fffdf6'); else vuota(g1, 66); if (on(1)) drawGateSymbol(g, on(1), 618, gy, 1500, hex(on(1)), '#fffdf6'); else vuota(618, 50); if (m !== null) drawBall(g, 515, gy, 36, m); }
    else { wire([[gx + 90, gy], [680, gy]], yv); if (inPlace) drawGateSymbol(g, C.gate, gx, gy, 2250, gc, '#fffdf6'); else if (on(0)) drawGateSymbol(g, on(0), gx, gy, 2250, hex(on(0)), '#fffdf6'); else vuota(gx, 80); }
    ys.forEach((yy, k) => { drawBall(g, split ? 150 : 170, yy, split ? 58 : 66, vals[k]); g.fillStyle = B_INK; g.textAlign = 'center'; const t = `${st.names[k]}  ${C.names[st.names[k]]}`, s = this.fit(t, 268, 44, 24); g.font = `900 ${s}px ${ROUNDF}`; g.fillText(t, 200, yy + 102); });
    const yx = split ? 772 : 740; if (yv === null) { g.fillStyle = 'rgba(120,80,50,0.25)'; g.beginPath(); g.arc(yx, gy, 70, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `900 92px ${ROUNDF}`; g.fillText('?', yx, gy + 6); } else drawBall(g, yx, gy, split ? 72 : 82, y);
    g.fillStyle = B_INK; g.textAlign = 'center'; g.font = `900 46px ${ROUNDF}`; g.fillText('Y', yx, gy - 142); if (yv !== null) { g.font = `900 ${this.fit(C.out[y ? 1 : 0], 230, 46, 28)}px ${ROUNDF}`; g.fillStyle = y ? B_GREEN : B_RED; g.fillText(C.out[y ? 1 : 0], yx - (split ? 22 : 0), gy + 122); }
    // la regola: compare quando la tabella è completa
    const known = st.stage !== 'scopri' && st.stage !== 'monta'; g.fillStyle = known ? gc : 'rgba(120,80,50,0.10)'; roundRect(g, 80, 752, 770, 150, 30); g.fill(); g.fillStyle = known ? '#fff' : B_SOFT; const ww = C.words || [' no', ' sì'], rt = known ? C.rule : !inPlace ? 'La macchina non sa che cosa fare' : st.names.map((q, k) => C.names[q] + ww[vals[k]]).join(', ') + ': ' + C.out[y ? 1 : 0]; g.font = `900 ${this.fit(rt, 720, 66, 34)}px ${ROUNDF}`; g.fillText(rt, 465, 828);
    // tabella
    const cols = [...st.names, 'Y'], X0 = 905, TW = W - 80 - X0, rows = st.rows, rh = Math.min(150, 610 / rows.length), cw = TW / cols.length, Y0 = 244; g.fillStyle = B_GREEN; roundRect(g, X0, Y0, TW, 74, 20); g.fill();
    cols.forEach((c, i) => { g.fillStyle = c === 'Y' ? '#ffd98a' : '#fff'; g.font = `900 50px ${ROUNDF}`; g.fillText(c, X0 + cw * (i + 0.5), Y0 + 40); });
    rows.forEach((r, k) => { const yy = Y0 + 84 + k * rh, cur = r.key === vals.join(''), seen = st.seen.has(r.key); g.fillStyle = cur ? 'rgba(255,205,90,0.55)' : k % 2 ? 'rgba(120,80,50,0.10)' : 'rgba(120,80,50,0.04)'; roundRect(g, X0, yy, TW, rh - 8, 20); g.fill(); if (cur) { g.strokeStyle = B_GOLD; g.lineWidth = 7; g.stroke(); g.fillStyle = B_GOLD; g.beginPath(); g.moveTo(X0 - 44, yy + rh / 2 - 34); g.lineTo(X0 - 8, yy + rh / 2 - 4); g.lineTo(X0 - 44, yy + rh / 2 + 26); g.fill(); }
      r.bits.forEach((b, i) => drawBall(g, X0 + cw * (i + 0.5), yy + rh / 2 + 4, rh * 0.31, b)); if (seen) drawBall(g, X0 + cw * (cols.length - 0.5), yy + rh / 2 + 4, rh * 0.33, r.y); else drawGift(g, X0 + cw * (cols.length - 0.5), yy + rh / 2 - 2, rh * 0.27); });
    // nastro in basso
    g.fillStyle = F[1]; g.beginPath(); g.moveTo(150, 960); g.lineTo(W - 150, 960); g.lineTo(W - 190, 1025); g.lineTo(W - 150, 1090); g.lineTo(150, 1090); g.lineTo(190, 1025); g.closePath(); g.fill(); g.fillStyle = '#fff'; g.font = `900 ${this.fit(F[0], W - 460, 68, 36)}px ${ROUNDF}`; g.fillText(F[0], W / 2, 1028);
    this.tex.needsUpdate = true;
  }
}
