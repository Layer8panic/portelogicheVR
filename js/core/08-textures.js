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
// parquet in legno di larice
function plankDraw(g, w, h, tones) {
  const n = 8, pw = w / n;
  for (let k = 0; k < n; k++) {
    let y = -rnd(0, h);
    while (y < h) {
      const len = rnd(h * 0.5, h * 1.2), c = tones[Math.random() * tones.length | 0];
      g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`; g.fillRect(k * pw, y, pw, len);
      for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(60,34,16,${rnd(0.06, 0.2)})`; g.lineWidth = rnd(0.5, 1.5); const xx = k * pw + rnd(4, pw - 4); g.beginPath(); g.moveTo(xx, y); g.bezierCurveTo(xx + rnd(-5, 5), y + len * 0.3, xx + rnd(-5, 5), y + len * 0.6, xx + rnd(-3, 3), y + len); g.stroke(); }
      g.fillStyle = 'rgba(40,24,10,0.8)'; g.fillRect(k * pw, y, pw, 2); y += len;
    }
    g.fillStyle = 'rgba(30,18,8,0.9)'; g.fillRect(k * pw, 0, 2, h);
  }
}
const TEX = {};
{
  const c = mkCanvas(512, 512); plankDraw(c.getContext('2d'), 512, 512, [[176, 118, 70], [164, 106, 62], [186, 128, 78], [154, 100, 58]]);
  TEX.floor = toTex(c, [6, 6]);
  const hc = mkCanvas(512, 512), hg = hc.getContext('2d'); hg.fillStyle = '#ccc'; hg.fillRect(0, 0, 512, 512); hg.fillStyle = '#222'; for (let k = 0; k < 8; k++) hg.fillRect(k * 64, 0, 3, 512);
  TEX.floorN = normalFromCanvas(hc, 2, [6, 6]);
  const c2 = mkCanvas(512, 512); plankDraw(c2.getContext('2d'), 512, 512, [[120, 74, 42], [108, 66, 38], [130, 82, 48]]); TEX.factoryFloor = toTex(c2, [14, 12]);
  TEX.factoryFloorN = normalFromCanvas(hc, 2, [14, 12]);
}
// carta da parati: righe e decori calcolati con funzioni trigonometriche
TEX.wallpaper = fnTex(256, 256, (u, v) => {
  const stripe = Math.abs(Math.sin(u * Math.PI * 4)) > 0.92 ? 1 : 0;
  const dot = Math.hypot(((u * 8) % 1) - 0.5, ((v * 8 + (Math.floor(u * 8) % 2) * 0.5) % 1) - 0.5) < 0.12 ? 1 : 0;
  const n = fbm(u * 12, v * 12, 3, 3) * 18;
  if (stripe) return [70 + n, 120 + n, 80 + n];
  if (dot) return [190 + n, 60, 60];
  return [238 + n * 0.5 - 12, 226 + n * 0.5 - 12, 196 + n * 0.5 - 12];
}, [6, 2]);
TEX.wood = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7a4a26'; g.fillRect(0, 0, w, h); for (let k = 0; k < 70; k++) { g.strokeStyle = `rgba(30,15,5,${rnd(0.1, 0.3)})`; g.lineWidth = rnd(1, 2.5); const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd(-8, 8), w * 0.6, y + rnd(-8, 8), w, y + rnd(-5, 5)); g.stroke(); } });
TEX.darkWood = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4a2a14'; g.fillRect(0, 0, w, h); for (let k = 0; k < 70; k++) { g.strokeStyle = `rgba(10,5,0,${rnd(0.15, 0.35)})`; g.lineWidth = rnd(1, 2.5); const y = Math.random() * h; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rnd(-8, 8), w * 0.6, y + rnd(-8, 8), w, y + rnd(-5, 5)); g.stroke(); } });
// mattoni della fabbrica con malta e variazioni di colore
TEX.brick = fnTex(512, 512, (u, v) => {
  const rows = 16, cols = 8, ry = v * rows, row = Math.floor(ry), rx = u * cols + (row % 2) * 0.5, col = Math.floor(rx);
  const fx = rx - col, fy = ry - row, mortar = fx < 0.04 || fy < 0.08;
  const k = hash3(col, row, 7), n = fbm(u * 30, v * 30, 1, 3);
  if (mortar) return [214 - n * 30, 204 - n * 30, 188 - n * 30];
  return [150 + k * 40 - n * 40, 62 + k * 20 - n * 20, 48 + k * 14 - n * 14];
}, [6, 3]);
TEX.brickN = fnNormal(256, 256, (u, v) => { const ry = v * 16, row = Math.floor(ry), rx = u * 8 + (row % 2) * 0.5, fx = rx - Math.floor(rx), fy = ry - row; return (fx < 0.04 || fy < 0.08 ? 0 : 1) * 0.8 + fbm(u * 40, v * 40, 2, 2) * 0.2; }, 3, [6, 3]);
// strisce di zucchero filato (bastoncini e colonne)
TEX.candy = fnTex(256, 256, (u, v) => { const s = ((u + v * 1.0) * 4) % 1; return s < 0.5 ? [228, 30, 42] : (s < 0.56 ? [255, 255, 255] : [252, 248, 244]); }, [1, 1]);
TEX.candyGreen = fnTex(256, 256, (u, v) => { const s = ((u + v) * 4) % 1; return s < 0.45 ? [40, 150, 70] : [252, 248, 244]; }, [1, 1]);
TEX.tightsRed = fnTex(64, 64, (u, v) => (Math.floor(v * 6) % 2 ? [230, 40, 50] : [250, 246, 240]), [1, 2]);
TEX.tightsGreen = fnTex(64, 64, (u, v) => (Math.floor(v * 6) % 2 ? [40, 140, 70] : [250, 246, 240]), [1, 2]);
// carte da regalo: stelle, pois, righe, fiocchi
const PAPERS = [
  ['#c8202c', '#ffd34d', 'star'], ['#1f6a3a', '#ffffff', 'dot'], ['#2b4fa0', '#f4f0ff', 'flake'], ['#f2c45a', '#c8202c', 'stripe'], ['#7a2a8c', '#ffd34d', 'dot'], ['#ffffff', '#d92a3a', 'stripe']
].map(([bg, fg, kind]) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.strokeStyle = fg;
  if (kind === 'stripe') { g.lineWidth = 18; for (let x = -h; x < w + h; x += 48) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); } }
  else for (let y = 16; y < h; y += 42) for (let x = 16 + ((y / 42) % 2) * 21; x < w; x += 42) {
    if (kind === 'dot') { g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill(); }
    else if (kind === 'star') { g.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 4 : 10, a = k / 10 * TAU - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }
    else { g.lineWidth = 2; for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI; g.beginPath(); g.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9); g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.stroke(); } }
  }
}, [1, 1]));
// biscotto con gocce di cioccolato e glassa
TEX.cookie = canvasTex(256, 256, (g, w, h) => {
  const gr = g.createRadialGradient(128, 128, 20, 128, 128, 128); gr.addColorStop(0, '#d79a52'); gr.addColorStop(0.85, '#b9742f'); gr.addColorStop(1, '#8a521c'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
  noiseFill(g, w, h, 1500, r => r > 0.5 ? '#e8b46a' : '#7a4416', 0.2, 0.5, 3);
  for (let k = 0; k < 11; k++) { const a = Math.random() * TAU, r = rnd(10, 95); g.fillStyle = '#3a1a0a'; g.beginPath(); g.ellipse(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rnd(7, 12), rnd(5, 9), Math.random() * 3, 0, TAU); g.fill(); }
});
TEX.gingerbread = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a5622e'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 4000, r => r > 0.5 ? '#c07a3e' : '#7e4520', 0.2, 0.5, 2); }, [2, 2]);
// pergamena della Lista dei Buoni
TEX.list = canvasTex(512, 1024, (g, w, h) => {
  g.fillStyle = '#f3e4bf'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, 3000, () => '#c9ad74', 0.05, 0.2, 3);
  g.fillStyle = '#7a1a14'; g.font = `italic 800 46px ${SERIF}`; g.textAlign = 'center'; g.fillText('Lista dei Buoni', w / 2, 70);
  const names = ['Giulia', 'Marco', 'Sofia', 'Luca', 'Aurora', 'Matteo', 'Emma', 'Leonardo', 'Alice', 'Tommaso', 'Ginevra', 'Riccardo', 'Beatrice', 'Lorenzo', 'Chiara', 'Andrea', 'Martina', 'Pietro', 'Anna', 'Davide', 'Viola', 'Samuele', 'Nina', 'Elia', 'Greta', 'Diego'];
  g.textAlign = 'left'; g.font = `italic 600 30px ${SERIF}`;
  names.forEach((n, k) => { g.fillStyle = '#2a1a4b'; g.fillText(n, 50, 140 + k * 34); g.fillStyle = '#1f6a3a'; g.fillText('✓', w - 90, 140 + k * 34); });
});
// mappamondo: continenti generati con rumore frattale
TEX.globe = fnTex(512, 256, (u, v) => {
  const lon = u * TAU, lat = (v - 0.5) * Math.PI, x = Math.cos(lat) * Math.cos(lon), y = Math.sin(lat), z = Math.cos(lat) * Math.sin(lon);
  const n = fbm(x * 2.2 + 5, y * 2.2, z * 2.2, 5); const polar = Math.abs(y) > 0.86;
  if (polar) return [240, 244, 250];
  if (n > 0.52) { const m = fbm(x * 6, y * 6, z * 6, 3); return [120 + m * 60, 150 + m * 30, 80 + m * 20]; }
  return [40 + n * 40, 90 + n * 60, 150 + n * 60];
});
// tappeto intrecciato circolare
TEX.rugRound = fnTex(256, 256, (u, v) => { const r = Math.hypot(u - 0.5, v - 0.5) * 2; const ring = Math.floor(r * 9); const cols = [[170, 30, 40], [240, 228, 200], [40, 110, 60], [240, 228, 200], [170, 30, 40], [210, 170, 70], [40, 110, 60], [240, 228, 200], [170, 30, 40]]; const c = cols[ring % cols.length]; const braid = 0.85 + 0.15 * Math.sin((Math.atan2(v - 0.5, u - 0.5) * 40) + r * 60); return c.map(x => x * braid); });
TEX.rug = canvasTex(512, 384, (g, w, h) => { g.fillStyle = '#8c1f22'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8d6b0'; g.fillRect(16, 16, w - 32, h - 32); g.fillStyle = '#8c1f22'; g.fillRect(32, 32, w - 64, h - 64); for (let x = 60; x < w - 40; x += 64) for (let y = 60; y < h - 40; y += 64) { g.fillStyle = (x + y) % 128 ? '#d9a441' : '#1f5a3a'; g.beginPath(); g.moveTo(x + 16, y); g.lineTo(x + 32, y + 16); g.lineTo(x + 16, y + 32); g.lineTo(x, y + 16); g.fill(); } });
// maglia a punto calza (calze della Befana sul camino, sciarpe)
TEX.knit = fnTex(128, 128, (u, v) => { const cx = (u * 16) % 1, cy = (v * 12) % 1; const vv = Math.abs(cx - 0.5) * 2 - cy; const s = 0.75 + 0.25 * Math.sin(vv * 6); const band = Math.floor(v * 6) % 3 === 1; return band ? [250 * s, 246 * s, 240 * s] : [200 * s, 30 * s, 40 * s]; }, [2, 2]);
// pelliccia bianca (rifiniture e barba): normal map da rumore frattale
TEX.furN = fnNormal(256, 256, (u, v) => fbm(u * 24, v * 24, 0, 4) * 0.7 + ridged(u * 40, v * 40, 3, 2) * 0.3, 4, [3, 3]);
TEX.snowN = fnNormal(256, 256, (u, v) => fbm(u * 10, v * 10, 5, 5), 3, [20, 20]);
TEX.stone = (() => { const st = []; for (let k = 0; k < 46; k++) st.push({ x: Math.random() * 512, y: Math.random() * 512, rx: rnd(28, 52), ry: rnd(20, 36), r: rnd(-0.4, 0.4), c: rnd(0.85, 1.15) }); return canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#857a6c'; g.fillRect(0, 0, w, h); for (const s of st) for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) { const gr = g.createRadialGradient(s.x + ox - 8, s.y + oy - 8, 4, s.x + ox, s.y + oy, s.rx); const b = 150 * s.c; gr.addColorStop(0, `rgb(${b | 0},${b * 0.94 | 0},${b * 0.86 | 0})`); gr.addColorStop(1, `rgb(${b * 0.6 | 0},${b * 0.55 | 0},${b * 0.5 | 0})`); g.fillStyle = gr; g.beginPath(); g.ellipse(s.x + ox, s.y + oy, s.rx, s.ry, s.r, 0, TAU); g.fill(); } }, [1, 1]); })();
TEX.flame = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 36, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.3, 'rgba(255,190,80,0.9)'); gr.addColorStop(0.6, 'rgba(255,90,20,0.45)'); gr.addColorStop(1, 'rgba(255,40,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
TEX.soft = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 1, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
TEX.sparkle = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.2, 'rgba(255,220,120,0.8)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(255,255,240,0.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 2); g.lineTo(32, 62); g.moveTo(2, 32); g.lineTo(62, 32); g.stroke(); });
TEX.flake = canvasTex(64, 64, g => { g.strokeStyle = '#fff'; g.lineWidth = 3; g.lineCap = 'round'; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.beginPath(); g.moveTo(32, 32); g.lineTo(32 + Math.cos(a) * 26, 32 + Math.sin(a) * 26); g.stroke(); g.beginPath(); g.moveTo(32 + Math.cos(a) * 15, 32 + Math.sin(a) * 15); g.lineTo(32 + Math.cos(a + 0.5) * 22, 32 + Math.sin(a + 0.5) * 22); g.stroke(); } const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
TEX.blob = canvasTex(64, 64, g => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgb(105,100,98)'); gr.addColorStop(0.55, 'rgb(188,184,180)'); gr.addColorStop(1, 'rgb(255,255,255)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
TEX.icing = canvasTex(256, 64, (g, w, h) => { g.fillStyle = 'rgba(0,0,0,0)'; g.clearRect(0, 0, w, h); g.fillStyle = '#fffaf2'; g.fillRect(0, 0, w, 18); for (let x = 0; x < w; x += 22) { const d = rnd(14, 40); g.beginPath(); g.ellipse(x + 11, 18, 9, d, 0, 0, Math.PI); g.fill(); } }, [4, 1]);
function signTex(lines, { w = 512, h = 128, bg = '#7a1218', fg = '#ffe08a', border = '#f2c45a', font = ROUNDF } = {}) {
  return canvasTex(w, h, g => {
    roundRect(g, 4, 4, w - 8, h - 8, h * 0.2); g.fillStyle = bg; g.fill(); if (border) { g.strokeStyle = border; g.lineWidth = 8; g.stroke(); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const lh = (h - 24) / lines.length;
    lines.forEach((l, k) => { let fs = lh * 0.64; g.font = `900 ${fs}px ${font}`; while (g.measureText(l).width > w - 40) { fs -= 2; g.font = `900 ${fs}px ${font}`; } g.fillText(l, w / 2, 12 + lh * (k + 0.5)); });
  });
}
