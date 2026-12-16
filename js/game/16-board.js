'use strict';
/* =========================================================
   LAVAGNA DELLA STAZIONE: consegna, espressione, circuito vivo,
   tabella di verità (si sposta di macchina in macchina)
   ========================================================= */
class Board {
  constructor() {
    this.W = 2048; this.H = 1152; this.c = mkCanvas(this.W, this.H); this.g = this.c.getContext('2d');
    this.bg = mkCanvas(this.W, this.H); const b = this.bg.getContext('2d');
    const gr = b.createRadialGradient(this.W / 2, this.H / 2, 100, this.W / 2, this.H / 2, this.W * 0.7); gr.addColorStop(0, '#244a36'); gr.addColorStop(1, '#14301f'); b.fillStyle = gr; b.fillRect(0, 0, this.W, this.H);
    for (let k = 0; k < 14; k++) { b.fillStyle = `rgba(255,255,255,${rnd(0.008, 0.016)})`; b.beginPath(); b.ellipse(rnd(0, this.W), rnd(0, this.H), rnd(80, 300), rnd(20, 80), rnd(0, 3), 0, TAU); b.fill(); }
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;
    this.group = new THREE.Group(); this.group.userData.dynamic = true; factoryGroup.add(this.group);
    addMesh(this.group, rbox(2.22, 1.34, 0.06, 0.04), MAT.red, 0, 0, -0.03); addMesh(this.group, rbox(2.12, 1.24, 0.07, 0.03), MAT.gold, 0, 0, -0.035);
    for (const [x, y] of [[-1.08, 0.64], [1.08, 0.64]]) { addMesh(this.group, fluffyTorus(0.12, 0.04, 0.4, 7), MAT.holly, x, y, 0.02); for (let k = 0; k < 3; k++) addMesh(this.group, new THREE.SphereGeometry(0.022, 8, 6), MAT.berry, x + (k - 1) * 0.03, y - 0.1, 0.06); }
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.15), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); screen.position.z = 0.012; this.group.add(screen);
    for (const x of [-0.9, 0.9]) addMesh(this.group, new THREE.CylinderGeometry(0.008, 0.008, 3, 6), MAT.gold, x, 2.1, -0.03);
    this.key = '';
  }
  place(st) { const p = st.boardPose; st.frame.updateMatrixWorld(true); st.frame.localToWorld(this.group.position.copy(p.pos)); this.group.rotation.y = st.frame.rotation.y + p.ry; this.group.scale.setScalar(p.scale || 1.15); this.key = ''; }
  wrap(text, x, y, maxW, lh, maxLines = 99) { const g = this.g, words = text.split(' '); let line = '', yy = y, n = 0; for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, yy); line = w; yy += lh; if (++n >= maxLines) return yy; } else line = t; } if (line) g.fillText(line, x, yy); return yy + lh; }
  drawExpression(tokens, x, y, maxW) {
    const g = this.g; let fs = 84, total; const measure = () => { total = 0; for (const tk of tokens) { g.font = `900 ${fs}px ${FONT}`; if (tk.isVar) { total += g.measureText(tk.t).width; g.font = `900 ${fs * 0.5}px ${FONT}`; total += g.measureText('0').width + 8; } else total += g.measureText(tk.t).width; } };
    measure(); while (total > maxW && fs > 26) { fs -= 4; measure(); }
    let cx = x + (maxW - total) / 2; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; const blink = (performance.now() % 800) < 400;
    for (const tk of tokens) { g.font = `900 ${fs}px ${FONT}`; if (tk.isVar) { const col = tk.v ? CSS_TRUE : CSS_FALSE; g.fillStyle = col; g.fillText(tk.t, cx, y); cx += g.measureText(tk.t).width + 4; g.font = `900 ${fs * 0.5}px ${FONT}`; g.fillText(tk.v ? '1' : '0', cx, y + fs * 0.12); cx += g.measureText('0').width + 4; } else { g.fillStyle = tk.missing ? (blink ? CSS_WAIT : '#7a5a10') : tk.op ? '#fff7e0' : '#a9c4b4'; g.fillText(tk.t, cx, y); cx += g.measureText(tk.t).width; } }
  }
  drawCircuit(st, x0, y0, w, h) {
    const g = this.g, names = st.names, depth = new Map(), gates = [];
    const visit = n => { if (depth.has(n)) return depth.get(n); let d = 0; if (!n.isInput) { d = 1 + Math.max(...n.inputs.map(visit)); gates.push(n); } depth.set(n, d); return d; };
    const D = visit(st.root), pos = new Map(), colX = d => x0 + 70 + d * (w - 200) / Math.max(1, D);
    names.forEach((n, k) => pos.set(st.inputs[n], { x: colX(0), y: y0 + h * (k + 0.5) / names.length }));
    for (let d = 1; d <= D; d++) { const layer = gates.filter(n => depth.get(n) === d); layer.forEach(n => { n._y = n.inputs.reduce((a, c) => a + pos.get(c).y, 0) / n.inputs.length; }); layer.sort((a, b) => a._y - b._y); for (let k = 1; k < layer.length; k++) if (layer[k]._y < layer[k - 1]._y + 120) layer[k]._y = layer[k - 1]._y + 120; layer.forEach(n => pos.set(n, { x: colX(d), y: clamp(n._y, y0 + 50, y0 + h - 50) })); }
    const sc = 620, outPt = n => { const p = pos.get(n); return n.isInput ? { x: p.x + 34, y: p.y } : { x: p.x + 0.075 * sc, y: p.y }; };
    g.lineWidth = 7; g.lineCap = 'round';
    for (const n of gates) { const p = pos.get(n); n.inputs.forEach((c, k) => { const a = outPt(c), by = n.inputs.length === 2 ? p.y + (k === 0 ? -0.025 : 0.025) * sc : p.y, bx = p.x - 0.05 * sc, mx = (a.x + bx) / 2; g.strokeStyle = c.value ? CSS_TRUE : CSS_FALSE; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(mx, a.y); g.lineTo(mx, by); g.lineTo(bx, by); g.stroke(); }); }
    for (const n of gates) { const p = pos.get(n), type = n.type === 'SOCKET' ? (n.chipType || null) : n.type; if (type) drawGateSymbol(g, type, p.x, p.y, sc, n.value ? CSS_TRUE : CSS_FALSE, 'rgba(255,255,255,0.1)'); else { g.setLineDash([12, 8]); g.strokeStyle = CSS_WAIT; g.strokeRect(p.x - 40, p.y - 35, 80, 70); g.setLineDash([]); g.fillStyle = CSS_WAIT; g.font = `900 50px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', p.x, p.y); } }
    for (const n of names) { const p = pos.get(st.inputs[n]), v = st.inputs[n].value; g.fillStyle = v ? CSS_TRUE : CSS_FALSE; g.beginPath(); g.arc(p.x, p.y, 30, 0, TAU); g.fill(); g.fillStyle = '#10201a'; g.font = `900 36px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, p.x, p.y + 2); }
    const a = outPt(st.root), yv = st.output.value; g.strokeStyle = yv ? CSS_TRUE : CSS_FALSE; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(x0 + w - 60, a.y); g.stroke();
    g.fillStyle = yv ? CSS_TRUE : CSS_FALSE; g.beginPath(); g.arc(x0 + w - 36, a.y, 30, 0, TAU); g.fill(); g.fillStyle = '#10201a'; g.fillText('Y', x0 + w - 36, a.y + 2);
  }
  // lavagna semplice e leggibile: a sinistra cosa fare e lo stato, a destra la tabella di verità
  update(st, game, force) {
    const key = [st.idx, st.names.map(n => st.inputs[n].value ? 1 : 0).join(''), st.output.value, st.solved, Math.floor(st.holdT * 10), st.root.chipType || '-', st.msg ? st.msg[0] : '', game.phase].join('|');
    if (key === this.key && !force) return; this.key = key;
    const g = this.g, W = this.W, H = this.H, C = st.cfg; g.drawImage(this.bg, 0, 0);
    const plugMissing = C.plug && !st.root.chipType, yv = st.output.value;
    // intestazione
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#ffe08a'; g.font = `900 64px ${ROUNDF}`; g.fillText(`${st.idx + 1}. ${C.title}`, 44, 66);
    g.font = `800 40px ${FONT}`; g.fillStyle = '#ffffff'; g.textAlign = 'right'; g.fillText(`porta ${C.gate}`, W - 470, 68);
    for (let k = 0; k < 7; k++) { const done = stations[k] && stations[k].solved; g.fillStyle = done ? CSS_TRUE : k === st.idx ? CSS_WAIT : 'rgba(255,255,255,0.2)'; g.beginPath(); g.arc(W - 400 + k * 58, 66, 24, 0, TAU); g.fill(); g.fillStyle = '#10201a'; g.font = `900 24px ${FONT}`; g.textAlign = 'center'; g.fillText(String(k + 1), W - 400 + k * 58, 68); }
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(40, 120, W - 80, 4);
    // ---- colonna sinistra
    const LX = 44, LW = 1060; let y = 170;
    g.textAlign = 'left'; g.fillStyle = '#ffe08a'; g.font = `900 50px ${ROUNDF}`; g.fillText('COSA DEVI FARE', LX, y); y += 58;
    const steps = C.steps || [C.task];
    steps.forEach((t, k) => { g.fillStyle = '#ffe08a'; g.beginPath(); g.arc(LX + 24, y + 4, 24, 0, TAU); g.fill(); g.fillStyle = '#10201a'; g.font = `900 32px ${FONT}`; g.textAlign = 'center'; g.fillText(String(k + 1), LX + 24, y + 6); g.textAlign = 'left'; g.fillStyle = '#ffffff'; g.font = `700 40px ${FONT}`; y = this.wrap(t, LX + 66, y + 4, LW - 70, 46, 2) + 8; });
    y += 6;
    if (C.key === 'gate') {
      const A = st.inputs.A.value, B = st.inputs.B.value, Cc = st.inputs.C.value, D = st.inputs.D.value;
      [[A !== B, 'A e B diversi (solo uno dei due)'], [Cc || D, 'almeno uno tra C e D'], [!(A && D), 'MAI A e D insieme']].forEach(([ok, txt]) => { g.fillStyle = ok ? CSS_TRUE : CSS_FALSE; g.font = `900 44px ${FONT}`; g.fillText(ok ? '✓' : '✗', LX + 10, y); g.fillStyle = '#ffffff'; g.font = `700 40px ${FONT}`; g.fillText(txt, LX + 66, y); y += 52; });
      y += 4;
    }
    // ingressi come grandi gettoni colorati
    const n = st.names.length, cw = Math.min(250, (LW - 20) / n);
    st.names.forEach((nm, k) => { const v = st.inputs[nm].value, x = LX + k * cw; g.fillStyle = v ? 'rgba(0,255,127,0.18)' : 'rgba(255,30,30,0.18)'; roundRect(g, x, y, cw - 16, 124, 22); g.fill(); g.lineWidth = 6; g.strokeStyle = v ? CSS_TRUE : CSS_FALSE; g.stroke(); g.fillStyle = v ? CSS_TRUE : CSS_FALSE; g.textAlign = 'center'; g.font = `900 62px ${FONT}`; g.fillText(`${nm} = ${v ? 1 : 0}`, x + (cw - 16) / 2, y + 48); g.fillStyle = '#e8f0ea'; g.font = `700 26px ${FONT}`; g.fillText(C.desc[nm].slice(0, 22), x + (cw - 16) / 2, y + 100); });
    y += 146; g.textAlign = 'left';
    // risultato
    const col = plugMissing ? CSS_WAIT : yv ? CSS_TRUE : CSS_FALSE; g.lineWidth = 10; g.strokeStyle = col; g.fillStyle = 'rgba(0,0,0,0.25)'; roundRect(g, LX, y, LW - 20, 150, 28); g.fill(); g.stroke();
    g.fillStyle = col; g.textAlign = 'center'; g.font = `900 100px ${FONT}`; g.fillText(plugMissing ? 'Y = ?' : yv ? 'Y = 1  ✓' : 'Y = 0  ✗', LX + (LW - 20) / 2, y + 80); y += 172;
    g.font = `800 44px ${FONT}`; g.fillStyle = '#cfe0d5'; g.fillText('Y = ' + st.output.tokens().map(t => t.t).join('').replace(/\s+/g, ' ').trim(), LX + (LW - 20) / 2, y); y += 56;
    if (C.hold) { const p = Math.min(1, st.holdT / C.hold); g.fillStyle = 'rgba(0,0,0,0.3)'; roundRect(g, LX, y, LW - 20, 52, 26); g.fill(); if (p > 0) { g.fillStyle = CSS_TRUE; roundRect(g, LX, y, Math.max(52, (LW - 20) * p), 52, 26); g.fill(); } g.fillStyle = '#fff'; g.font = `800 34px ${FONT}`; g.fillText(`Serratura: ${Math.min(st.holdT, C.hold).toFixed(1)} / ${C.hold.toFixed(1)} s`, LX + (LW - 20) / 2, y + 28); y += 66; }
    if (st.msg && y < H - 30) { g.fillStyle = st.msg[1]; g.font = `900 46px ${ROUNDF}`; this.wrap(st.msg[0], LX + (LW - 20) / 2, Math.min(H - 40, y + 10), LW - 40, 50, 2); }
    // ---- colonna destra: tabella di verità
    const RX = 1150, RW = W - RX - 44; g.textAlign = 'left'; g.fillStyle = '#ffe08a'; g.font = `900 50px ${ROUNDF}`; g.fillText('TABELLA DI VERITÀ', RX, 170);
    g.fillStyle = '#ffffff'; g.font = `700 36px ${FONT}`; const ty = this.wrap(GATE_INFO[C.gate], RX, 222, RW, 42, 2) + 4;
    const rows = st.truthRows(), cols = [...st.names, 'Y']; if (C.target) cols.push('OBIETTIVO', 'OK');
    const rh = Math.min(84, (H - ty - 24) / (rows.length + 1)), cwid = RW / cols.length, cur = st.names.map(nm => st.inputs[nm].value ? 1 : 0).join('');
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(RX, ty, RW, rh); g.textAlign = 'center';
    cols.forEach((c, i) => { g.fillStyle = c === 'Y' ? '#ffe08a' : '#ffffff'; g.font = `900 ${Math.min(44, rh * 0.55, cwid * (c.length > 3 ? 0.17 : 0.4))}px ${FONT}`; g.fillText(c, RX + cwid * (i + 0.5), ty + rh / 2); });
    rows.forEach((r, k) => {
      const yy = ty + rh * (k + 1), active = r.bits.join('') === cur; g.fillStyle = active ? 'rgba(255,224,138,0.22)' : (k % 2 ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.05)'); g.fillRect(RX, yy, RW, rh);
      if (active) { g.lineWidth = 6; g.strokeStyle = '#ffe08a'; g.strokeRect(RX + 3, yy + 3, RW - 6, rh - 6); g.fillStyle = '#ffe08a'; g.font = `900 ${rh * 0.5}px ${FONT}`; g.textAlign = 'right'; g.fillText('ORA ▶', RX - 10, yy + rh / 2); g.textAlign = 'center'; }
      const cells = r.bits.map(b => ({ s: String(b), c: b ? CSS_TRUE : CSS_FALSE })); cells.push(plugMissing ? { s: '?', c: CSS_WAIT } : { s: r.y ? '1' : '0', c: r.y ? CSS_TRUE : CSS_FALSE });
      if (C.target) { cells.push({ s: r.tgt ? '1' : '0', c: r.tgt ? CSS_TRUE : CSS_FALSE }); cells.push(plugMissing ? { s: '–', c: '#99a' } : r.y === r.tgt ? { s: '✓', c: CSS_TRUE } : { s: '✗', c: CSS_FALSE }); }
      g.font = `900 ${Math.min(56, rh * 0.68)}px ${FONT}`; cells.forEach((cell, i) => { g.fillStyle = cell.c; g.fillText(cell.s, RX + cwid * (i + 0.5), yy + rh / 2 + 2); });
    });
    this.tex.needsUpdate = true;
  }
}
