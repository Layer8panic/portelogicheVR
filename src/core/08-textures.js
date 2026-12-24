'use strict';
/* =========================================================
   TEXTURE PROCEDURALI (canvas + normal map da funzioni d'altezza)
   ========================================================= */
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function toTex(c, repeat, srgb = true) { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t; }
function canvasTex(w, h, draw, repeat) { const c = mkCanvas(w, h); draw(c.getContext('2d'), w, h); return toTex(c, repeat); }
function noiseFill(g, w, h, n, col, aMin, aMax, size = 2) { for (let k = 0; k < n; k++) { g.fillStyle = col(Math.random()); g.globalAlpha = rnd(aMin, aMax); g.fillRect(Math.random() * w, Math.random() * h, size, size); } g.globalAlpha = 1; }
// texture calcolata pixel per pixel da una funzione matematica f(u,v) -> [r,g,b]
function fnTex(w, h, f, repeat, srgb = true) {
  const c = mkCanvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const [r, gg, b] = f(x / w, y / h); const i = (y * w + x) * 4; d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255; }
  g.putImageData(img, 0, 0); return toTex(c, repeat, srgb);
}
// normal map da funzione d'altezza h(u,v) con differenze centrali
function fnNormal(w, h, hf, strength, repeat) {
  const H = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) H[y * w + x] = hf(x / w, y / h);
  const at = (x, y) => H[(((y % h) + h) % h) * w + (((x % w) + w) % w)];
  const c = mkCanvas(w, h), g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
    d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0); return toTex(c, repeat, false);
}
function normalFromCanvas(hc, strength, repeat) {
  const w = hc.width, h = hc.height, src = hc.getContext('2d').getImageData(0, 0, w, h).data;
  return fnNormal(w, h, (u, v) => src[(Math.floor(v * h) * w + Math.floor(u * w)) * 4] / 255, strength, repeat);
}
// texture fotografiche e disegnate a mano, già compresse per la GPU (vedi tools/textures.py)
const TEX = {}, TEXN = ['parquet', 'floor', 'oak', 'walnut', 'brick', 'stone', 'siding', 'wallpaper', 'rug_round', 'knit', 'cookie', 'ginger'];
const KTX = new KTX2Loader().setTranscoderPath('app/basis/').detectSupport(renderer);
if (/[?&]raw/.test(location.search)) for (const k in KTX.workerConfig) KTX.workerConfig[k] = false; // solo per registrare i video senza scheda grafica
{
  const ld = KTX, aniso = Math.min(IS_QUEST ? 4 : 16, renderer.capabilities.getMaxAnisotropy());
  const names = [...TEXN.map(n => [n, 1]), ...TEXN.map(n => [n + '_n', 0]), ['rug', 1], ['branch', 1], ['branch_snow', 1], ['iris', 1], ['globe', 1], ['book', 1], ['marble', 1], ['metal_r', 0], ['leather_n', 0], ['d_wood', 0], ['d_cloth', 0], ['d_stone', 0], ['d_snow', 0], ['d_skin', 0]];
  let done = 0; await Promise.all(names.map(([n, srgb]) => new Promise(ok => ld.load('assets/tex/' + n + '.ktx2', t => {
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = aniso; TEX[n] = t; progress(0.05 + 0.6 * ++done / names.length); ok();
  }, undefined, () => { console.warn('texture mancante', n); TEX[n] = null; ok(); }))));
}
// strisce di zucchero filato (bastoncini e colonne)
const candyTex = (a, b) => canvasTex(512, 512, (g, w, h) => { g.fillStyle = b; g.fillRect(0, 0, w, h); for (let k = -8; k < 8; k++) { const x = k * 128; const band = (o, ww, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + o, 0); g.lineTo(x + o + ww, 0); g.lineTo(x + o + ww - h, h); g.lineTo(x + o - h, h); g.fill(); }; band(0, 58, a); band(76, 7, a); band(108, 7, a); } }, [1, 1]);
TEX.candy = candyTex('#b3121c', '#f6efe6');
TEX.candyGreen = candyTex('#1d6a36', '#f6efe6');
TEX.tightsRed = fnTex(64, 64, (u, v) => (Math.floor(v * 6) % 2 ? [230, 40, 50] : [250, 246, 240]), [1, 2]);
TEX.tightsGreen = fnTex(64, 64, (u, v) => (Math.floor(v * 6) % 2 ? [40, 140, 70] : [250, 246, 240]), [1, 2]);
// carte da regalo: stelle, pois, righe, fiocchi
const PAPERS = [
  ['#c8202c', '#ffd34d', 'star'], ['#1f6a3a', '#ffffff', 'dot'], ['#2b4fa0', '#f4f0ff', 'flake'], ['#f2c45a', '#c8202c', 'stripe'], ['#7a2a8c', '#ffd34d', 'dot'], ['#ffffff', '#d92a3a', 'stripe']
].map(([bg, fg, kind]) => canvasTex(512, 512, (g, w, h) => { g.scale(2, 2); w /= 2; h /= 2;
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.strokeStyle = fg;
  if (kind === 'stripe') { g.lineWidth = 18; for (let x = -h; x < w + h; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); } }
  else for (let y = 16; y < h; y += 42) for (let x = 16 + ((y / 42) % 2) * 21; x < w; x += 42) {
    if (kind === 'dot') { g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); }
    else if (kind === 'star') { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4 : 10, a = k / 10 * TAU - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }
    else { g.lineWidth = 2; for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI; g.beginPath(); g.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); } }
  }
}, [1, 1]));
// pergamena della Lista dei Buoni
TEX.list = canvasTex(1024, 2048, (g, w, h) => { g.scale(2, 2); w /= 2; h /= 2;
  g.fillStyle = '#f3e4bf'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 3000, () => '#c9ad74', 0.05, 0.2, 3);
  g.fillStyle = '#7a1a14'; g.font = `italic 800 46px ${SERIF}`; g.textAlign = 'center'; g.fillText('Lista dei Buoni', w / 2, 70);
  // tutti già pronti tranne l'ultima: il regalo di Giulia è quello che si prepara insieme
  const names = ['Marco', 'Sofia', 'Luca', 'Aurora', 'Matteo', 'Emma', 'Leonardo', 'Alice', 'Tommaso', 'Ginevra', 'Riccardo', 'Beatrice', 'Lorenzo', 'Chiara', 'Andrea', 'Martina', 'Pietro', 'Anna', 'Davide', 'Viola', 'Samuele', 'Nina', 'Greta', 'Giulia'];
  names.forEach((n, k) => { const last = k === names.length - 1, y = 130 + k * 34 + (last ? 10 : 0); g.textAlign = 'left'; g.font = `italic ${last ? 800 : 600} ${last ? 36 : 30}px ${SERIF}`; g.fillStyle = last ? '#a3141d' : '#2a1a4b'; g.fillText(n, 50, y); g.lineWidth = 2; g.strokeStyle = '#8a6a50'; g.strokeRect(w - 92, y - 22, 24, 24); if (!last) { g.fillStyle = '#1f6a3a'; g.fillText('✓', w - 92, y); } });
});
TEX.zeta = canvasTex(64, 64, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#fff'; g.font = `900 54px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Z', 32, 35); });
// due giocattoli disegnati, come li farebbe un bambino con i pennarelli: 0 = cavallino a dondolo, 1 = robot
function drawToy(g, v, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = g.lineJoin = 'round'; const L = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); }, B = (c, a, b, w, h, r) => { g.fillStyle = c; roundRect(g, a, b, w, h, r); g.fill(); }, O = (c, a, b, r) => { g.fillStyle = c; g.beginPath(); g.arc(a, b, r, 0, TAU); g.fill(); };
  if (!v) { g.strokeStyle = '#d29a2a'; g.lineWidth = 9; g.beginPath(); g.arc(0, -70, 150, Math.PI * 0.27, Math.PI * 0.73); g.stroke(); L('#b01a22', 15, [-38, 10], [-58, 62]); L('#b01a22', 15, [34, 10], [58, 62]); L('#e2c48a', 11, [-56, -8], [-82, 0], [-88, 34]); g.fillStyle = '#c8202c'; g.beginPath(); g.ellipse(0, 0, 60, 30, 0, 0, TAU); g.fill(); L('#c8202c', 30, [40, -10], [62, -62]); L('#c8202c', 27, [62, -64], [92, -46]); L('#e2c48a', 10, [30, -22], [40, -48], [50, -76]); L('#c8202c', 9, [58, -76], [58, -92]); O('#1a1210', 74, -64, 4.5); B('#1d6a3a', -24, -36, 42, 16, 6); }
  else { L('#7a8aa0', 7, [0, -84], [0, -104]); O('#c8202c', 0, -108, 8); B('#8fa3bd', -34, -86, 68, 50, 10); O('#ffd45e', -15, -62, 9); O('#ffd45e', 15, -62, 9); O('#1a1210', -15, -62, 4); O('#1a1210', 15, -62, 4); L('#1a1210', 4, [-12, -45], [12, -45]); B('#2b5fae', -42, -32, 84, 66, 10); O('#ffd45e', -16, -8, 7); O('#c8202c', 6, -8, 7); B('#dfe8f4', -24, 8, 48, 14, 4); L('#8fa3bd', 13, [-46, -22], [-70, 14]); L('#8fa3bd', 13, [46, -22], [70, 14]); L('#8fa3bd', 16, [-20, 38], [-20, 66]); L('#8fa3bd', 16, [20, 38], [20, 66]); B('#2b5fae', -38, 62, 32, 14, 6); B('#2b5fae', 6, 62, 32, 14, 6); }
  g.restore();
}
TEX.flame = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 36, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.3, 'rgba(255,190,80,0.9)'); gr.addColorStop(0.6, 'rgba(255,90,20,0.45)'); gr.addColorStop(1, 'rgba(255,40,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
TEX.soft = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
TEX.sparkle = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.2, 'rgba(255,220,120,0.8)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);  });
TEX.flake = canvasTex(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26); g.stroke(); g.beginPath(); g.moveTo(32 + Math.cos(a) * 15, 32 + Math.sin(a) * 15); g.lineTo(32 + Math.cos(a + 0.5) * 22, 32 + Math.sin(a + 0.5) * 22); g.stroke(); } const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
TEX.blob = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgb(105,100,98)'); gr.addColorStop(0.55, 'rgb(188,184,180)'); gr.addColorStop(1, 'rgb(255,255,255)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
TEX.icing = canvasTex(256, 64, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, 18); for (let x = 0; x < w; x += 22) { const d = rnd(14, 40); g.beginPath(); g.ellipse(x + 11, 18, 9, d, 0, 0, Math.PI); g.fill(); } }, [4, 1]);
function signTex(lines, { w = 512, h = 128, bg = '#5c1015', fg = '#f3d28a', border = '#c99a4c', font = ROUNDF } = {}) {
  return canvasTex(w * 2, h * 2, g => { g.scale(2, 2);
    roundRect(g, 4, 4, w - 8, h - 8, h * 0.2); g.fillStyle = bg; g.fill(); if (border) { g.strokeStyle = border; g.lineWidth = 8; g.stroke(); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const lh = (h - 24) / lines.length;
    lines.forEach((l, k) => { let fs = lh * 0.64; g.font = `900 ${fs}px ${font}`; while (g.measureText(l).width > w - 40) { fs -= 2; g.font = `900 ${fs}px ${font}`; } g.fillText(l, w / 2, 12 + lh * (k + 0.5)); });
  });
}
