'use strict';
/* =========================================================
   REGISTRO: com'è andata ogni partita
   Serve al docente: tempo, aiuti e previsione per ogni macchina, stelle delle
   missioni. Resta solo in questa pagina finché è aperta: niente viene salvato
   nel visore né inviato da qualche parte.
   ========================================================= */
const registro = {
  list: [], cur: null,
  nome() { const e = document.getElementById('nome'); return e ? e.value.trim().slice(0, 40) : ''; },
  apri() { if (!this.cur || this.cur.usata) { this.cur = { nome: this.nome(), quando: new Date(), st: STATIONS_CFG.map(() => null), mis: null, finita: false, usata: false }; this.list.push(this.cur); } else { this.cur.nome = this.nome(); this.cur.quando = new Date(); } this.mostra(); return this.cur; },
  dentro(i) { const c = this.cur || this.apri(); this.t0 = clock.elapsedTime; this.i = i; return c; },
  fatta(st) { const c = this.cur || this.apri(); c.usata = true; c.st[st.idx] = { sec: Math.round(clock.elapsedTime - (this.i === st.idx ? this.t0 : clock.elapsedTime)), aiuti: st.aiuti || 0, previsione: st.previsione || '' }; this.mostra(); },
  missioni(m) { const c = this.cur || this.apri(); if (m.stars.length) c.usata = true; c.mis = { fatte: m.stars.length, stelle: m.stars.filter(Boolean).length }; this.mostra(); },
  finita() { const c = this.cur || this.apri(); c.usata = true; c.finita = true; this.mostra(); },
  // riga riassuntiva: quante macchine, quante previsioni giuste, aiuti, tempo
  conta(c) { const S = c.st.filter(Boolean); return { macchine: S.length, giuste: S.filter(s => s.previsione === 'giusto').length, chieste: S.filter(s => s.previsione === 'giusto' || s.previsione === 'sbagliato').length, aiuti: S.reduce((a, s) => a + s.aiuti, 0), sec: S.reduce((a, s) => a + s.sec, 0) }; },
  mostra() {
    const box = document.getElementById('risultati'); if (!box) return; const L = this.list.filter(c => c.usata); document.getElementById('csvBtn').disabled = document.getElementById('attBtn').disabled = !L.length; box.textContent = ''; if (!L.length) { box.textContent = 'Ancora nessuna partita.'; return; }
    const T = document.createElement('table'), row = (cells, h) => { const r = T.insertRow(); cells.forEach(x => { const d = document.createElement(h ? 'th' : 'td'); d.textContent = x; r.appendChild(d); }); }; row(['Nome', 'Macchine', 'Previsioni', 'Aiuti', 'Tempo', 'Missioni'], true);
    L.forEach((c, k) => { const q = this.conta(c); row([c.nome || `Giocatore ${k + 1}`, `${q.macchine}/7`, q.chieste ? `${q.giuste}/${q.chieste}` : '-', q.aiuti, mmss(q.sec), c.mis ? `${c.mis.stelle}/${c.mis.fatte} ★` : '-']); }); box.appendChild(T);
  },
  csv() {
    const L = this.list.filter(c => c.usata), q = v => { let s = String(v); if (/^[=+\-@\t]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; }, H = ['Nome', 'Data', 'Ora', 'Storia finita', 'Previsioni giuste', 'Previsioni chieste', 'Aiuti', 'Tempo totale (s)', 'Missioni fatte', 'Stelle', ...STATIONS_CFG.flatMap(s => [s.gate + ' secondi', s.gate + ' aiuti', s.gate + ' previsione'])];
    const R = L.map((c, k) => { const t = this.conta(c); return [c.nome || `Giocatore ${k + 1}`, c.quando.toLocaleDateString('it-IT'), c.quando.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }), c.finita ? 'sì' : 'no', t.giuste, t.chieste, t.aiuti, t.sec, c.mis ? c.mis.fatte : 0, c.mis ? c.mis.stelle : 0, ...c.st.flatMap(s => s ? [s.sec, s.aiuti, s.previsione] : ['', '', ''])]; }); return '\ufeff' + [H, ...R].map(r => r.map(q).join(';')).join('\r\n');
  },
  attestato(c) {
    const W = 1754, H = 1240, k = mkCanvas(W, H), g = k.getContext('2d'), t = this.conta(c), tx = (s, y, f, col, w = 900, fam = ROUNDF) => { let z = f; do { g.font = `${w} ${z}px ${fam}`; z -= 2; } while (g.measureText(s).width > W - 420); g.fillStyle = col; g.fillText(s, W / 2, y); }; g.fillStyle = B_PAPER; g.fillRect(0, 0, W, H);
    g.save(); g.beginPath(); g.rect(0, 0, W, H); g.rect(W - 46, 46, -(W - 92), H - 92); g.clip('evenodd'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.strokeStyle = B_RED; g.lineWidth = 32; for (let x = -H; x < W + H; x += 92) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + H, H); g.stroke(); } g.restore(); g.strokeStyle = B_GOLD; g.lineWidth = 7; g.strokeRect(62, 62, W - 124, H - 124); g.textAlign = 'center'; g.textBaseline = 'middle';
    tx('Fabbrica di Babbo Natale, Polo Nord', 165, 40, B_SOFT, 800); tx('Attestato', 280, 128, B_RED); tx('di Mago delle Porte Logiche', 385, 62, B_RED); tx('si conferma che', 480, 36, B_SOFT, 700); tx(c.nome || 'un bravissimo aiutante', 575, 96, B_GREEN);
    tx(`ha rimesso in moto ${t.macchine === 7 ? 'tutte e sette le macchine' : t.macchine === 1 ? 'una macchina' : t.macchine + ' macchine'} della fabbrica`, 672, 40, B_INK, 800); STATIONS_CFG.forEach((s, i) => { const x = W / 2 + (i - 3) * 205, on = !!c.st[i], col = '#' + GATE_COL[s.gate].toString(16).padStart(6, '0'); g.fillStyle = on ? '#fff' : 'rgba(120,80,50,0.08)'; roundRect(g, x - 92, 730, 184, 170, 24); g.fill(); g.lineWidth = 6; g.strokeStyle = on ? col : 'rgba(120,80,50,0.25)'; g.stroke(); g.globalAlpha = on ? 1 : 0.25; drawGateSymbol(g, s.gate, x, 797, 880, col, '#fffdf6'); g.fillStyle = B_INK; g.font = `900 36px ${ROUNDF}`; g.fillText(s.gate, x, 868); g.globalAlpha = 1; });
    const bits = []; if (t.chieste) bits.push(`Previsioni giuste: ${t.giuste} su ${t.chieste}`); if (c.mis && c.mis.fatte) bits.push(`Missioni al primo colpo: ${c.mis.stelle} su ${c.mis.fatte}`); if (bits.length) tx(bits.join('     '), 965, 42, B_INK, 800); g.textAlign = 'left'; g.fillStyle = B_INK; g.font = `800 34px ${ROUNDF}`; g.fillText(c.quando.toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' }), 170, 1100); g.textAlign = 'right'; g.font = 'italic 700 60px Georgia, serif'; g.fillStyle = B_RED; g.fillText('Babbo Natale', W - 170, 1092); return k;
  },
  scarica(blob, nome) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
};
const mmss = s => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
{ const on = (id, ev, fn) => { const e = document.getElementById(id); if (e) e.addEventListener(ev, fn); };
  on('nome', 'input', () => { if (registro.cur) { registro.cur.nome = registro.nome(); registro.mostra(); } });
  on('csvBtn', 'click', () => registro.scarica(new Blob([registro.csv()], { type: 'text/csv;charset=utf-8' }), 'porte-logiche-risultati.csv'));
  on('attBtn', 'click', () => { const L = registro.list.filter(c => c.usata), c = L[L.length - 1]; if (c) registro.attestato(c).toBlob(b => registro.scarica(b, `attestato-${(c.nome || 'mago').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mago'}.png`)); });
  on('nuovoBtn', 'click', () => { const e = document.getElementById('nome'); if (registro.cur && registro.cur.usata) registro.cur = null; if (e) { e.value = ''; e.focus(); } });
}
