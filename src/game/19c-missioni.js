'use strict';
/* =========================================================
   LE MISSIONI DI PINO (nel Laboratorio)
   Nella storia la porta è già montata e si scopre che cosa fa. Qui è il
   contrario: c'è un bisogno, e bisogna scegliere la porta giusta. Messo il
   blocco, il banco prova da solo tutte le righe della tabella.
   Le prime sette missioni cambiano ordine a ogni partita, così chi gioca
   accanto non può copiare; nelle ultime tre c'è una NOT fissa in fondo.
   ========================================================= */
const MISSIONS = [
  { gate: 'AND', names: ['Chiave', 'Parola d\'ordine'], out: 'Porta aperta', req: 'L\'ufficio di Babbo Natale si apre solo se hai la chiave e sai anche la parola d\'ordine.', hint: 'Servono tutte e due le cose. Quale porta vuole tutto?', ok: 'Giusto! Una cosa e anche l\'altra: è una AND.' },
  { gate: 'OR', names: ['Davanti', 'Dietro'], out: 'Suona', req: 'Il campanello della fabbrica deve suonare se premono davanti, se premono dietro, o tutti e due insieme.', hint: 'Qui basta un 1, uno qualsiasi. Quale porta è così generosa?', ok: 'Esatto! Ne basta uno, e con due va bene lo stesso: è una OR.' },
  { gate: 'NOT', names: ['Sole'], out: 'Lanterna', req: 'La lanterna fuori dalla porta si accende quando il sole non c\'è, e si spegne quando c\'è.', hint: 'C\'è un ingresso solo, e l\'uscita fa il contrario.', ok: 'Bravo! Fa il contrario: è una NOT.' },
  { gate: 'NOR', names: ['Luce', 'Rumore'], out: 'Dormono', req: 'Le renne si addormentano solo se non c\'è né luce né rumore.', hint: 'Deve dare 1 soltanto quando sono tutti e due a 0.', ok: 'Shhh, dormono! Né uno né l\'altro: è una NOR.' },
  { gate: 'NAND', names: ['Porta chiusa', 'Finestra chiusa'], out: 'Allarme', req: 'L\'allarme sta zitto solo quando la porta e la finestra sono chiuse tutte e due. In tutti gli altri casi suona.', hint: 'Deve dare 0 in un caso solo: quando sono tutti e due a 1.', ok: 'Perfetto! Zero solo con due 1: è una NAND.' },
  { gate: 'XOR', names: ['Interruttore giù', 'Interruttore su'], out: 'Luce scale', req: 'Sulle scale ci sono due interruttori. La luce si accende quando sono in posizioni diverse, e si spegne quando sono uguali.', hint: 'Quale porta cerca le differenze?', ok: 'Proprio così! È lo stesso trucco delle scale di casa: una XOR.' },
  { gate: 'XNOR', names: ['Termometro 1', 'Termometro 2'], out: 'Forno', req: 'Il forno dei biscotti parte solo se i due termometri dicono la stessa cosa, che sia 0 oppure 1.', hint: 'Quale porta cerca le coppie uguali?', ok: 'Sfornati! Tutti e due uguali: è una XNOR.' },
  { gate: 'NAND', tail: true, goal: 'AND', names: ['Guanti', 'Sciarpa'], out: 'Si esce', req: 'Attento, adesso in fondo c\'è una NOT fissa! Si può uscire sulla neve solo con i guanti e con la sciarpa, tutti e due.', hint: 'La NOT in fondo ribalta tutto. Quindi nella presa ci vuole una AND al contrario.', ok: 'Ragionamento da mago! Una NAND ribaltata torna a essere una AND.' },
  { gate: 'NOR', tail: true, goal: 'OR', names: ['Latte', 'Biscotti'], out: 'Merenda', req: 'C\'è ancora la NOT in fondo. La merenda si fa se c\'è almeno una cosa buona: il latte, i biscotti, o tutti e due.', hint: 'Ti serve una OR, ma la NOT la ribalta. Quindi cerca la OR al contrario.', ok: 'Gnam! Una NOR più una NOT fa di nuovo una OR.' },
  { gate: 'XNOR', tail: true, goal: 'XOR', names: ['Calzino sinistro', 'Calzino destro'], out: 'Spaiati', req: 'Sempre con la NOT in fondo: la spia si accende quando i miei due calzini sono diversi.', hint: 'Chi cerca le differenze? E chi è il suo contrario?', ok: 'Li metto spaiati lo stesso! Una XNOR ribaltata diventa una XOR.' }
];
const MIS_TALK = {
  start: 'Facciamo sul serio! Io ti dico che cosa serve, e tu scegli la porta giusta. Il banco poi la prova da solo.',
  wrong: 'Alt! Guarda la riga rossa sulla lavagna: lì la lampada non fa quello che serve. Prova con un\'altra porta!',
  one: 'Conta gli ingressi! La NOT ne ha uno solo, tutte le altre ne hanno due.',
  end: 'Missioni finite! Guarda le stelle sulla lavagna: ne prendi una ogni volta che ci riesci al primo colpo.',
  perfect: 'Dieci su dieci al primo colpo! Io mi mangio il cappello. Anzi no, un biscotto.'
};
const mis = {
  on: false, order: [], n: 0, tries: 0, stars: [], stage: '', row: 0, bad: -1, seen: 0, t: 0, btn: null, tail: null,
  get m() { return this.order[this.n]; }, get tailOn() { return this.on && !!(this.m && this.m.tail); },
  rows(m) { return m.gate === 'NOT' ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]]; },
  want(m, r) { const g = m.goal || m.gate; return g === 'NOT' ? !r[0] : GATE_FN[g](!!r[0], !!r[1]); },
  build() {
    this.btn = new FloatButton('MISSIONI', 0xffb030, () => this.start()); this.btn.hide();
    // la NOT fissa in fondo al circuito: si vede solo nelle ultime missioni
    const g = this.tail = new THREE.Group(); g.userData.dynamic = true; g.position.set(0.13, 0.905, -0.86); g.scale.setScalar(0.8); g.visible = false; lab.frame.add(g); addMesh(g, rbox(0.12, 0.05, 0.12, 0.014), std(LAB_COL.NOT, 0.4)); const top = new THREE.Mesh(new THREE.PlaneGeometry(0.108, 0.108), new THREE.MeshStandardMaterial({ map: gateTopTex('NOT'), roughness: 0.5 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.0256; g.add(top);
  },
  showButton(on) { const b = this.btn; if (!on) { b.hide(); return; } lab.frame.localToWorld(b.group.position.set(-1.12, 1.02, -0.36)); b.group.rotation.set(0, lab.frame.rotation.y + 0.5, 0); b.group.visible = true; b.shownT = 0; },
  start() { const a = MISSIONS.slice(0, 7); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } this.order = [...a, ...MISSIONS.slice(7)]; this.on = true; this.n = -1; this.stars = []; this.showButton(false); registro.missioni(this); this.next([[8, MIS_TALK.start, 'cheer']]); },
  stop() { this.on = false; this.stage = ''; if (this.tail) { this.tail.visible = false; this.btn.hide(); } lab.locked = false; lab.key = ''; },
  next(before = []) {
    this.n++; this.tries = 0; this.bad = -1; this.seen = 0; this.clear(); lab.key = ''; if (this.n >= this.order.length) return this.finish();
    this.stage = 'scegli'; this.tail.visible = this.tailOn; if (this.tailOn) sparkBurst(this.tail.getWorldPosition(new V3()), 10, LAB_COL.NOT); runSeq([...before, [8, this.m.req]], null);
  },
  clear() { const p = labSlot.item; if (p) { labSlot.detach(p); p.respawnHome(true); lab.near = null; } lab.A.value = lab.B.value = false; },
  // il blocco è entrato nella presa: si prova riga per riga
  test() { this.bad = -1; this.seen = 0; lab.key = ''; if ((this.m.gate === 'NOT') !== (lab.gate === 'NOT')) { this.stage = 'prova'; this.fail(true); return; } this.stage = 'prova'; this.row = 0; this.t = 0; lab.locked = true; this.apply(); },
  apply() { const r = this.rows(this.m)[this.row]; lab.A.value = !!r[0]; lab.B.value = !!r[1]; },
  fail(one) { this.stage = 'scegli'; this.tries++; lab.locked = false; lab.key = ''; synth.play('riprova', 0.6, 1, lab.slotW); const L = [[8, one ? MIS_TALK.one : MIS_TALK.wrong]]; if (this.tries >= 2) L.push([8, this.m.hint]); runSeq(L, null); },
  win() { const first = this.tries === 0; this.stage = 'fatto'; lab.locked = false; this.stars[this.n] = first; lab.key = ''; registro.missioni(this); synth.play(first ? 'stazione' : 'giusto', 0.6, 1, lab.slotW); for (let k = 0; k < (first ? 4 : 1); k++) later(k * 0.2, () => sparkBurst(lab.frame.localToWorld(new V3(rnd(-0.8, 0.8), 1.5, -0.9)), 18, [0xffe08a, 0x8ad0ff, 0xb8ff9a][k % 3])); if (elves[8].root.visible) elves[8].setMode('cheer', 2.5); runSeq([[8, this.m.ok], { wait: 0.4 }], () => { if (this.on && game.phase === 'lab') this.next(); }); },
  finish() { this.stage = 'fine'; this.tail.visible = false; const n = this.stars.filter(Boolean).length; registro.missioni(this); synth.play('fanfare', 0.5); later(0.5, () => synth.play('applause', 0.5)); for (let k = 0; k < 8; k++) later(k * 0.25, () => sparkBurst(lab.frame.localToWorld(new V3(rnd(-1.2, 1.2), rnd(1.4, 2.2), -1)), 22, [0xffe08a, 0xff6a5a, 0x8ad0ff, 0xb8ff9a][k % 4])); runSeq([[8, n === 10 ? MIS_TALK.perfect : MIS_TALK.end, 'dance']], () => { if (this.stage === 'fine') this.showButton(true); }); },
  update(dt) {
    if (this.btn && this.btn.group.visible) this.btn.still(dt); if (!this.on || this.stage !== 'prova' || !lab.gate) return; this.t += dt; if (this.t < 0.85) return; this.t = 0; const m = this.m, R = this.rows(m), good = labY() === this.want(m, R[this.row]);
    if (!good) { this.bad = this.row; this.fail(); return; } this.seen = this.row + 1; lab.key = ''; synth.play('riga' + (R.length === 2 ? this.seen * 2 : this.seen), 0.5, 1, lab.slotW); if (++this.row >= R.length) this.win(); else this.apply();
  },
  draw(g, W, H) { // la stessa lavagna di carta: a sinistra che cosa serve, a destra la tabella da ottenere
    const gold = B_GOLD, txt = (t, x, y, s, c, al = 'left', w = 900) => { g.fillStyle = c; g.textAlign = al; g.font = `${w} ${s}px ${ROUNDF}`; g.fillText(t, x, y); }, star = (x, y, r, on) => { g.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = on ? '#f0b020' : 'rgba(120,80,50,0.16)'; g.fill(); if (on) { g.strokeStyle = '#8a5a10'; g.lineWidth = 3; g.stroke(); } };
    if (this.stage === 'fine') { const n = this.stars.filter(Boolean).length; txt('Missioni completate!', W / 2, 150, 92, B_RED, 'center'); for (let k = 0; k < 10; k++) star(218 + (k % 5) * 275, 330 + (k > 4 ? 210 : 0), 82, this.stars[k]); txt(`${n} ${n === 1 ? 'stella' : 'stelle'} su 10`, W / 2, 700, 84, B_GREEN, 'center'); txt(n === 10 ? 'Più bravo di così non si può' : 'Una stella = giusto al primo colpo', W / 2, 800, 50, B_SOFT, 'center'); return; }
    const m = this.m, R = this.rows(m), one = m.gate === 'NOT', X0 = 830, TW = 626; g.fillStyle = B_RED; roundRect(g, 66, 62, W - 132, 106, 26); g.fill(); txt(`Missione ${this.n + 1} di 10`, 100, 118, 62, '#fff'); for (let k = 0; k < 10; k++) star(W - 660 + k * 58, 114, 24, this.stars[k]);
    // il bisogno, a parole
    { let f = 47, lines; do { f--; g.font = `800 ${f}px ${ROUNDF}`; lines = ['']; for (const w of m.req.replace('Attento, adesso in fondo c\'è una NOT fissa! ', '').replace('C\'è ancora la NOT in fondo. ', '').replace('Sempre con la NOT in fondo: la', 'La').split(' ')) { const q = lines[lines.length - 1]; if (g.measureText(q + ' ' + w).width > 700) lines.push(w); else lines[lines.length - 1] = q ? q + ' ' + w : w; } } while (lines.length * f * 1.24 > 300); lines.forEach((l, k) => txt(l, 84, 232 + k * f * 1.24, f, B_INK, 'left', 800)); }
    // il circuito con il posto vuoto
    const vals = one ? [lab.A.value] : [lab.A.value, lab.B.value], gy = 668, ys = one ? [gy] : [gy - 72, gy + 72], full = !!lab.gate, wire = (x0, y0, x1, y1, on) => { g.lineCap = 'round'; for (const [lw, c] of [[15, on ? '#1f9a4a' : '#c9b79a'], [6, on ? '#a8ffc0' : '#e4d8c0']]) { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); } }, base = full && labBase(), y = full && labY(), xq = m.tail ? 330 : 420;
    ys.forEach((yy, k) => wire(130, yy, xq - 60, one ? gy : gy + (k ? 30 : -30), vals[k])); if (m.tail) { wire(xq + 60, gy, 510, gy, base); wire(570, gy, 680, gy, y); } else wire(xq + 60, gy, 660, gy, y); ys.forEach((yy, k) => drawBall(g, 122, yy, 44, vals[k], 'AB'[k])); if (full) drawGateSymbol(g, lab.gate, xq, gy, 1700, '#' + LAB_COL[lab.gate].toString(16).padStart(6, '0'), '#fffdf6'); else { g.setLineDash([16, 12]); g.lineWidth = 7; g.strokeStyle = gold; roundRect(g, xq - 70, gy - 70, 140, 140, 24); g.stroke(); g.setLineDash([]); txt('?', xq, gy + 6, 100, gold, 'center'); } if (m.tail) drawGateSymbol(g, 'NOT', 540, gy, 1200, '#' + LAB_COL.NOT.toString(16).padStart(6, '0'), '#fffdf6'); if (full) drawBall(g, 715, gy, 50, y); else drawBall(g, 715, gy, 50, 0, 'Y');
    // la tabella che serve
    const cols = [...(one ? ['A'] : ['A', 'B']), 'serve', 'lampada'], cw = TW / cols.length, rh = one ? 130 : 108, T0 = 190; g.fillStyle = B_GREEN; roundRect(g, X0, T0, TW, 96, 20); g.fill(); cols.forEach((c, i) => { const nm = i < cols.length - 2 ? m.names[i] : ''; txt(c, X0 + cw * (i + 0.5), T0 + (nm ? 34 : 50), nm ? 44 : 36, i === cols.length - 2 ? '#ffd98a' : '#fff', 'center'); if (nm) { let f = 27; do { g.font = `800 ${f}px ${ROUNDF}`; f--; } while (g.measureText(nm).width > cw - 10 && f > 15); g.fillText(nm, X0 + cw * (i + 0.5), T0 + 73); } });
    R.forEach((r, k) => { const yy = T0 + 106 + k * rh, bad = this.bad === k, cur = this.stage === 'prova' && this.row === k; g.fillStyle = bad ? 'rgba(210,40,40,0.38)' : cur ? 'rgba(255,205,90,0.55)' : k % 2 ? 'rgba(120,80,50,0.10)' : 'rgba(120,80,50,0.04)'; roundRect(g, X0, yy, TW, rh - 8, 18); g.fill(); if (bad || cur) { g.strokeStyle = bad ? B_RED : gold; g.lineWidth = 7; g.stroke(); } [...r, +this.want(m, r)].forEach((v, i) => drawBall(g, X0 + cw * (i + 0.5), yy + rh / 2 + 2, rh * 0.31, v)); const xl = X0 + cw * (cols.length - 0.5); if (bad) drawBall(g, xl, yy + rh / 2 + 2, rh * 0.31, !this.want(m, r)); else if (k < this.seen) drawBall(g, xl, yy + rh / 2 + 2, rh * 0.31, this.want(m, r)); else txt('–', xl, yy + rh / 2, 50, B_SOFT, 'center'); });
    const F = this.stage === 'fatto' ? [this.tries ? 'Giusto!' : 'Giusto al primo colpo!', B_GREEN] : this.stage === 'prova' ? ['Il banco sta provando…', gold] : this.bad >= 0 ? ['Riga rossa: cambia porta', B_RED] : this.tries ? ['Conta gli ingressi e cambia porta', B_RED] : ['Scegli il blocco e mettilo nella presa', B_RED]; g.fillStyle = F[1]; roundRect(g, 66, H - 152, W - 132, 92, 26); g.fill(); txt(F[0], W / 2, H - 103, 56, '#fff', 'center');
  }
};
