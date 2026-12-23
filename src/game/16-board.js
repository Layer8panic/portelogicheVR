'use strict';
/* =========================================================
   LAVAGNA DELLA STAZIONE
   Pensata per essere letta nel visore da 3 metri: pochi elementi, caratteri
   molto grandi e colori sempre uguali (verde = 1, rosso = 0, arancio = manca).
     in alto     numero, nome della macchina e porta logica
     a sinistra  COSA FARE (3 passi) e lo stato attuale: ingressi → uscita Y
     a destra    la regola della porta in parole semplici e la tabella di verità
     in basso    il messaggio del momento (o la barra della serratura)
   ========================================================= */
const GATE_RULE = {
  NOT: 'Y è il CONTRARIO di A',
  AND: 'Y = 1 solo se A = 1 E B = 1',
  OR: 'Y = 1 se A = 1 OPPURE B = 1',
  XOR: 'Y = 1 se A e B sono DIVERSI',
  NOR: 'Y = 1 solo se A = 0 E B = 0',
  XNOR: 'Y = 1 se A e B sono UGUALI',
  NAND: 'Y = 0 solo se sono TUTTI a 1'
};
const BOARD_BG = '#10241a', BOARD_INK = '#ffffff', BOARD_SOFT = '#b9d3c3', BOARD_GOLD = '#ffd75e';

class Board {
  constructor() {
    this.W = 2048; this.H = 1152; this.c = mkCanvas(this.W, this.H); this.g = this.c.getContext('2d');
    // sfondo preparato una volta: ardesia verde scuro, uniforme (niente macchie che disturbano la lettura)
    this.bg = mkCanvas(this.W, this.H); const b = this.bg.getContext('2d');
    const gr = b.createLinearGradient(0, 0, 0, this.H); gr.addColorStop(0, '#163222'); gr.addColorStop(1, BOARD_BG); b.fillStyle = gr; b.fillRect(0, 0, this.W, this.H);
    b.fillStyle = 'rgba(0,0,0,0.28)'; b.fillRect(0, 0, this.W, 150);
    b.fillStyle = 'rgba(255,255,255,0.10)'; b.fillRect(1120, 180, 4, this.H - 220);
    this.tex = new THREE.CanvasTexture(this.c); this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = renderer.capabilities.getMaxAnisotropy ? renderer.capabilities.getMaxAnisotropy() : 8;
    this.group = new THREE.Group(); this.group.userData.dynamic = true; factoryGroup.add(this.group);
    // cornice rossa e oro con agrifoglio
    addMesh(this.group, rbox(2.22, 1.34, 0.06, 0.04), MAT.red, 0, 0, -0.03); addMesh(this.group, rbox(2.12, 1.24, 0.07, 0.03), MAT.gold, 0, 0, -0.035);
    for (const [x, y] of [[-1.08, 0.64], [1.08, 0.64]]) { addMesh(this.group, fluffyTorus(0.12, 0.04, 0.4, 7), MAT.holly, x, y, 0.02); for (let k = 0; k < 3; k++) addMesh(this.group, new THREE.SphereGeometry(0.022, 8, 6), MAT.berry, x + (k - 1) * 0.03, y - 0.1, 0.06); }
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.04, 1.15), new THREE.MeshBasicMaterial({ map: this.tex, toneMapped: false })); screen.position.z = 0.012; this.group.add(screen);
    for (const x of [-0.9, 0.9]) addMesh(this.group, new THREE.CylinderGeometry(0.008, 0.008, 3, 6), MAT.gold, x, 2.1, -0.03);
    this.key = '';
  }
  // la lavagna è un po' più grande di prima (1,4×) perché si legge da circa 3 metri
  place(st) { const p = st.boardPose; st.frame.updateMatrixWorld(true); st.frame.localToWorld(this.group.position.copy(p.pos)); this.group.rotation.y = st.frame.rotation.y + p.ry; this.group.scale.setScalar(p.scale || 1.4); this.key = ''; }

  // testo a capo; restituisce la y dopo l'ultima riga
  wrap(text, x, y, maxW, lh, maxLines = 99) {
    const g = this.g, words = String(text).split(/\s+/); let line = '', n = 0;
    for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { if (n === maxLines - 1) { line += '…'; break; } g.fillText(line, x, y); y += lh; n++; line = w; } else line = t; }
    if (line) { g.fillText(line, x, y); y += lh; } return y;
  }
  // riduce il carattere finché il testo non sta nelle righe date
  fit(text, maxW, maxLines, size, min, weight = 800) {
    const g = this.g; for (let fs = size; fs >= min; fs -= 4) { g.font = `${weight} ${fs}px ${FONT}`; let n = 1, line = ''; for (const w of String(text).split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { n++; line = w; } else line = t; } if (n <= maxLines) return fs; } return min;
  }
  pill(x, y, w, h, r, fill, stroke, lw = 8) { const g = this.g; roundRect(g, x, y, w, h, r); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } }
  bit(v) { return v ? CSS_TRUE : CSS_FALSE; }

  update(st, game, force) {
    const key = [st.idx, st.names.map(n => st.inputs[n].value ? 1 : 0).join(''), st.output.value, st.solved, Math.floor(st.holdT * 10), st.root.chipType || '-', st.msg ? st.msg[0] : '', game.phase].join('|');
    if (key === this.key && !force) return; this.key = key;
    const g = this.g, W = this.W, H = this.H, C = st.cfg; g.drawImage(this.bg, 0, 0);
    const plugMissing = C.plug && !st.root.chipType, yv = st.output.value, many = st.names.length > 2;
    g.textBaseline = 'middle';

    // ---------- intestazione
    const gc = '#' + (GATE_COL[C.gate] || 0xffb020).toString(16).padStart(6, '0');
    g.font = `900 80px ${FONT}`; const bw = g.measureText(C.gate).width + 70;
    this.pill(36, 22, bw, 106, 30, gc); g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.fillText(C.gate, 36 + bw / 2, 78);
    g.textAlign = 'left'; g.fillStyle = BOARD_INK; g.font = `900 ${this.fit(C.title, 1200 - bw, 1, 80, 52, 900)}px ${FONT}`; g.fillText(`${st.idx + 1}. ${C.title}`, 36 + bw + 34, 78);
    for (let k = 0; k < 7; k++) {
      const x = W - 430 + k * 60, done = stations[k] && stations[k].solved, now = k === st.idx;
      g.fillStyle = done ? CSS_TRUE : now ? BOARD_GOLD : 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(x, 76, now ? 27 : 22, 0, TAU); g.fill();
      g.fillStyle = '#0c1a12'; g.font = `900 28px ${FONT}`; g.textAlign = 'center'; g.fillText(done ? '✓' : String(k + 1), x, 78);
    }

    // ---------- sinistra: COSA FARE
    const LX = 48, LW = 1040; let y = 210;
    g.textAlign = 'left'; g.fillStyle = BOARD_GOLD; g.font = `900 54px ${FONT}`; g.fillText('COSA FARE', LX, y); y += 74;
    const steps = (C.steps || [C.task]).slice(0, 3), sfs = Math.min(...steps.map(t => this.fit(t, LW - 110, 2, 58, 44)));
    steps.forEach((t, k) => {
      g.fillStyle = BOARD_GOLD; g.beginPath(); g.arc(LX + 34, y, 34, 0, TAU); g.fill();
      g.fillStyle = '#0c1a12'; g.font = `900 44px ${FONT}`; g.textAlign = 'center'; g.fillText(String(k + 1), LX + 34, y + 2);
      g.textAlign = 'left'; g.fillStyle = BOARD_INK; g.font = `800 ${sfs}px ${FONT}`; y = this.wrap(t, LX + 96, y, LW - 110, sfs * 1.16, 2) + 22;
    });

    // ---------- sinistra: stato attuale  [A] [B] → [Y]
    const SY = 716, SH = 176, yW = 300, arrowW = 90, n = st.names.length, cw = Math.min(250, (LW - yW - arrowW) / n);
    st.names.forEach((nm, k) => {
      const v = st.inputs[nm].value, x = LX + k * cw, w = cw - 18, col = this.bit(v);
      this.pill(x, SY, w, SH, 30, v ? 'rgba(0,255,127,0.16)' : 'rgba(255,30,30,0.16)', col, 8);
      g.textAlign = 'center'; g.fillStyle = BOARD_INK; g.font = `900 50px ${FONT}`; g.fillText(many ? String(C.desc[nm]).replace(/^Nota\s+/, '') : nm, x + w / 2, SY + 44);
      g.fillStyle = col; g.font = `900 96px ${FONT}`; g.fillText(v ? '1' : '0', x + w / 2, SY + 118);
      const ds = many ? String(C.desc[nm]).replace(/^Nota\s+/, '') : C.desc[nm];
      if (!many) { g.fillStyle = BOARD_SOFT; const fs = this.fit(ds, w - 26, 2, 34, 26, 800); g.font = `800 ${fs}px ${FONT}`; const two = g.measureText(ds).width > w - 26; this.wrap(ds, x + w / 2, SY + SH + (two ? 30 : 34), w - 20, fs * 1.1, 2); }
    });
    const ax = LX + n * cw; g.fillStyle = BOARD_INK; g.font = `900 80px ${FONT}`; g.textAlign = 'center'; g.fillText('→', ax + arrowW / 2 - 6, SY + SH / 2);
    const ycol = plugMissing ? CSS_WAIT : this.bit(yv), yx = ax + arrowW;
    this.pill(yx, SY - 10, yW, SH + 20, 34, plugMissing ? 'rgba(255,176,32,0.2)' : yv ? 'rgba(0,255,127,0.24)' : 'rgba(255,30,30,0.22)', ycol, 12);
    g.fillStyle = BOARD_INK; g.font = `900 50px ${FONT}`; g.fillText('Y', yx + yW / 2, SY + 36);
    g.fillStyle = ycol; g.font = `900 104px ${FONT}`; g.fillText(plugMissing ? '?' : yv ? '1 ✓' : '0', yx + yW / 2, SY + 110);
    g.fillStyle = BOARD_SOFT; g.font = `800 32px ${FONT}`; g.fillText(plugMissing ? 'manca la porta' : yv ? 'FUNZIONA!' : 'FERMA', yx + yW / 2, SY + SH - 14);

    // ---------- in basso: messaggio o serratura
    const MY = 1000, MH = 134;
    if (C.hold && !st.solved && !st.msg) {
      const p = Math.min(1, st.holdT / C.hold); this.pill(LX, MY + 30, LW, 90, 45, 'rgba(0,0,0,0.35)');
      if (p > 0) this.pill(LX, MY + 30, Math.max(90, LW * p), 90, 45, CSS_TRUE);
      g.fillStyle = BOARD_INK; g.font = `900 48px ${FONT}`; g.textAlign = 'center'; g.fillText(p > 0 ? `Serratura: tieni Y = 1… ${Math.max(0, C.hold - st.holdT).toFixed(1)} s` : 'Serratura: serve Y = 1 per 2 secondi', LX + LW / 2, MY + 76);
    } else if (!st.msg && !st.solved) {
      g.fillStyle = BOARD_SOFT; g.font = `800 46px ${FONT}`; g.textAlign = 'center'; g.fillText(C.key === 'gate' ? 'Fai diventare verdi le 3 regole' : 'Prova le righe della tabella e guarda Y', LX + LW / 2, MY + MH / 2 + 20);
    } else if (st.msg) {
      const col = st.msg[1] || BOARD_GOLD; this.pill(LX, MY, LW, MH, 36, 'rgba(0,0,0,0.38)', col, 8);
      g.fillStyle = col; g.textAlign = 'center'; const fs = this.fit(st.msg[0], LW - 60, 2, 60, 40, 900); g.font = `900 ${fs}px ${FONT}`;
      const lines = g.measureText(st.msg[0]).width > LW - 60 ? 2 : 1; this.wrap(st.msg[0], LX + LW / 2, MY + MH / 2 - (lines - 1) * fs * 0.56, LW - 60, fs * 1.12, 2);
    }

    // ---------- destra
    const RX = 1170, RW = W - RX - 48;
    g.textAlign = 'left'; g.fillStyle = BOARD_GOLD; g.font = `900 54px ${FONT}`;
    if (C.key === 'gate') {
      // 4 ingressi = 16 righe: al posto della tabella le 3 regole del portone, con la spunta
      g.fillText('LE 3 REGOLE', RX, 210);
      const A = st.inputs.A.value, B = st.inputs.B.value, Cc = st.inputs.C.value, D = st.inputs.D.value;
      [[A !== B, 'La e Si: UNO SOLO dei due'], [Cc || D, 'Do o Re: ALMENO UNO'], [!(A && D), 'MAI La e Re insieme']].forEach(([ok, txt], k) => {
        const yy = 300 + k * 190; this.pill(RX, yy, RW, 160, 30, ok ? 'rgba(0,255,127,0.14)' : 'rgba(255,30,30,0.14)', this.bit(ok), 8);
        g.fillStyle = this.bit(ok); g.font = `900 90px ${FONT}`; g.textAlign = 'center'; g.fillText(ok ? '✓' : '✗', RX + 80, yy + 84);
        g.textAlign = 'left'; g.fillStyle = BOARD_INK; g.font = `800 ${this.fit(txt, RW - 190, 2, 54, 40)}px ${FONT}`; this.wrap(txt, RX + 160, yy + 80 - (g.measureText(txt).width > RW - 190 ? 30 : 0), RW - 190, 60, 2);
      });
      g.fillStyle = BOARD_SOFT; g.font = `800 44px ${FONT}`; g.fillText('Tutte verdi  →  il portone si apre', RX, 900);
      g.fillStyle = BOARD_SOFT; g.font = `700 40px ${FONT}`; g.fillText('Tasto abbassato = 1, alzato = 0', RX, 970);
    } else {
      g.fillText('TABELLA DI VERITÀ', RX, 210);
      g.fillStyle = BOARD_INK; g.font = `900 ${this.fit(GATE_RULE[C.gate], RW, 1, 58, 40, 900)}px ${FONT}`; g.fillText(GATE_RULE[C.gate], RX, 290);
      const rows = st.truthRows(), cols = [...st.names, 'Y']; if (C.target) cols.push('SERVE', 'OK');
      const ty = 350, rh = Math.min(140, (H - 40 - ty) / (rows.length + 1)), cwid = RW / cols.length, cur = st.names.map(nm => st.inputs[nm].value ? 1 : 0).join('');
      this.pill(RX, ty, RW, rh, 20, 'rgba(0,0,0,0.4)'); g.textAlign = 'center';
      cols.forEach((c, i) => { g.fillStyle = c === 'Y' ? BOARD_GOLD : BOARD_INK; g.font = `900 ${c.length > 2 ? 46 : Math.round(rh * 0.5)}px ${FONT}`; g.fillText(c, RX + cwid * (i + 0.5), ty + rh / 2 + 2); });
      rows.forEach((r, k) => {
        const yy = ty + rh * (k + 1), active = r.bits.join('') === cur;
        g.fillStyle = active ? 'rgba(255,215,94,0.26)' : (k % 2 ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)'); g.fillRect(RX, yy, RW, rh);
        if (active) { g.lineWidth = 8; g.strokeStyle = BOARD_GOLD; g.strokeRect(RX + 4, yy + 4, RW - 8, rh - 8); g.fillStyle = BOARD_GOLD; g.font = `900 ${Math.round(rh * 0.5)}px ${FONT}`; g.fillText('▶', RX - 30, yy + rh / 2); }
        const cells = r.bits.map(b => ({ s: String(b), c: this.bit(b) })); cells.push(plugMissing ? { s: '?', c: CSS_WAIT } : { s: r.y ? '1' : '0', c: this.bit(r.y) });
        if (C.target) { cells.push({ s: r.tgt ? '1' : '0', c: this.bit(r.tgt) }); cells.push(plugMissing ? { s: '–', c: '#8aa' } : r.y === r.tgt ? { s: '✓', c: CSS_TRUE } : { s: '✗', c: CSS_FALSE }); }
        g.font = `900 ${Math.round(rh * 0.66)}px ${FONT}`; cells.forEach((cell, i) => { g.fillStyle = cell.c; g.fillText(cell.s, RX + cwid * (i + 0.5), yy + rh / 2 + 4); });
      });
      if (C.target) { g.fillStyle = BOARD_SOFT; g.font = `700 36px ${FONT}`; g.textAlign = 'left'; g.fillText('SERVE = come deve funzionare la bilancia', RX, ty + rh * (rows.length + 1) + 44); }
    }
    this.tex.needsUpdate = true;
  }
}
