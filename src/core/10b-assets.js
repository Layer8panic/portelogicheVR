'use strict';
/* =========================================================
   LUCE PRECALCOLATA, RIFLESSI E SUONI
   La luce delle stanze (rimbalzi, ombre morbide, colore del fuoco sui muri) è
   calcolata una volta sola da tools/light/ con un path tracer e salvata in
   assets/light/. Qui si rimette al suo posto: una mappa per pavimenti, muri e
   neve, un valore per vertice per mobili e macchine. Se i file mancano o non
   corrispondono, il gioco usa le luci in tempo reale e parte lo stesso.
   ========================================================= */
const LM = { on: false, areas: {}, tex: {}, exporting: /[?&]bake/.test(location.search) };
async function lmLoad() {
  if (LM.exporting) return;
  try {
    const buf = await new Response((await fetch('assets/light/luce.bin?v=' + VERSION)).body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(), n = new DataView(buf).getUint32(0, true);
    LM.head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); LM.data = new Uint8Array(buf, 4 + n); LM.on = true;
    const ld = KTX;
    await Promise.all([...Object.keys(LM.head), 'albero'].map(k => new Promise(ok => ld.load('assets/light/' + k + '.ktx2?v=' + VERSION, t => { t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; LM.tex[k] = t; ok(); }, undefined, ok))));
  } catch (e) { console.warn('luce precalcolata assente', e); LM.on = false; }
}
await lmLoad(); progress(0.7);
// disposizione dei piani nella mappa di luce (uguale per chi calcola e per chi mostra)
const LM_SIZE = 2048;
function lmPack(planes) {
  const P = planes.map(m => { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; return { m, x0: b.min.x, y0: b.min.y, w: b.max.x - b.min.x, h: b.max.y - b.min.y, d: m.userData.dens || 60 }; });
  for (let k = 1; k > 0.2; k *= 0.96) {
    const L = P.map(p => ({ p, W: Math.ceil(p.w * p.d * k) + 4, H: Math.ceil(p.h * p.d * k) + 4 })).sort((a, b) => b.H - a.H || b.W - a.W); let x = 0, y = 0, row = 0, ok = true;
    for (const r of L) { if (r.W > LM_SIZE) { ok = false; break; } if (x + r.W > LM_SIZE) { x = 0; y += row; row = 0; } if (y + r.H > LM_SIZE) { ok = false; break; } Object.assign(r.p, { X: x + 2, Y: y + 2, PW: r.W - 4, PH: r.H - 4 }); x += r.W; row = Math.max(row, r.H); }
    if (ok) return P;
  }
  return P;
}
function lmApply(area, recv) {
  const planes = recv.filter(m => m.userData.plane), verts = recv.filter(m => !m.userData.plane), P = lmPack(planes); LM.areas[area] = { P, verts };
  for (const p of P) { const g = p.m.geometry, a = g.attributes.position, u = new Float32Array(a.count * 2); for (let i = 0; i < a.count; i++) { u[i * 2] = (p.X + (a.getX(i) - p.x0) / p.w * p.PW) / LM_SIZE; u[i * 2 + 1] = (p.Y + (a.getY(i) - p.y0) / p.h * p.PH) / LM_SIZE; } g.setAttribute('uv1', new THREE.BufferAttribute(u, 2)); }
  const H = LM.on && LM.head[area], same = H && H.n.length === verts.length && H.n.every((n, i) => n === verts[i].geometry.attributes.position.count);
  if (!same && !LM.exporting) console.warn('luce precalcolata non allineata:', area, H && H.n.length, verts.length);
  const two = area === 'factory' && !!LM.tex.albero && H && H.off2; let o = H ? H.off : 0, o2 = two ? H.off2 : 0;
  for (const m of verts) {
    const fk = FUR_KIND(m.material); m.receiveShadow = true;
    if (same) { const n = m.geometry.attributes.position.count; m.geometry.setAttribute('lmv', new THREE.BufferAttribute(LM.data.slice(o, o + n * 4), 4, true)); o += n * 4; if (two) { m.geometry.setAttribute('lmw', new THREE.BufferAttribute(LM.data.slice(o2, o2 + n * 4), 4, true)); o2 += n * 4; } const base = m.material; m.material = lmClone(base, 1, null, two); if (fk) { m.material.color.copy(base.color); addFur(m, fk, true); } }
    else if (fk) addFur(m, fk);
  }
  for (const m of recv) if (m.material.side === THREE.FrontSide && !m.material.alphaTest) m.layers.enable(1);
  for (const p of P) { p.m.receiveShadow = true; if (same && LM.tex[area]) p.m.material = lmClone(p.m.material, 2, LM.tex[area], two, LM.tex.albero); }
}
// riflessi: una foto a 360 gradi scattata dentro ogni ambiente
const ENV = { tex: {}, pos: { house: new THREE.Vector3(0.3, 1.5, 0.4), factory: new THREE.Vector3(3.6, 1.9, -36.2), yard: new THREE.Vector3(-3.5, 1.7, 8.5) }, gain: { house: 1, factory: 1, yard: 1 } };
function captureEnv(area) {
  const rt = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), cam = new THREE.CubeCamera(0.05, 500, rt), old = renderer.toneMapping; cam.position.copy(ENV.pos[area]); scene.add(cam); renderer.toneMapping = THREE.NoToneMapping;
  scene.environment = ENV.tex[area] || null; cam.update(renderer, scene); const t = pmrem.fromCubemap(rt.texture).texture; rt.dispose(); scene.remove(cam); renderer.toneMapping = old; ENV.tex[area] = t; return t;
}

const ASSETS = {
  base: 'assets/', status: { sfx: 0, sfxTotal: 0 },
  // effetti sonori: nome usato nel codice → file in assets/audio/sfx
  sfx: ['click', 'on', 'off', 'relay1', 'relay2', 'relay3', 'tossisce', 'pop1', 'pop2', 'pop3', 'clang', 'thud', 'soft', 'tap', 'paper', 'rattle', 'ding', 'whoosh', 'latch', 'glass', 'keyturn', 'plug', 'boing', 'creak', 'squeak1', 'squeak2',
    'crunch1', 'crunch2', 'crunch3', 'crunch4', 'gulp1', 'gulp2', 'gulp3', 'magic1', 'magic2', 'magia', 'jingle1', 'jingle2', 'jingle3', 'sleighbell1', 'sleighbell2', 'cheer1', 'cheer2', 'applause', 'confetti', 'fireworks', 'bell', 'clocktick', 'whistle',
    'riga1', 'riga2', 'riga3', 'riga4', 'giusto', 'riprova', 'anello', 'stazioneG', 'stazioneF', 'stazioneBb', 'stazioneD', 'stella', 'fanfare', 'avvio', 'vapore', 'spegni', 'tonfo', 'pacco1', 'pacco2', 'pacco3', 'passo1', 'passo2', 'passo3', 'passo4', 'neve1', 'neve2', 'neve3',
    'versa', 'ciuf', 'giostra', 'beltLoop', 'stelline', 'camino', 'vento', 'fabbrica', 'salaferma', 'martello1', 'martello2', 'martello3', 'raganella1', 'raganella2', 'sega', 'gioco1', 'gioco2', 'gioco3', 'elfo1', 'elfo2', 'elfo3', 'elfo4', 'elfo5', 'elfo6', 'elfo7', 'elfo8'],
  // più registrazioni dello stesso suono: ne esce una a caso, mai due volte di fila la stessa
  variants: { crunch: 4, gulp: 3, magic: 2, jingle: 3, sleighbell: 2, relay: 3, pop: 3, squeak: 2, cheer: 2, pacco: 3, passo: 4, neve: 3, martello: 3, raganella: 2, gioco: 3, elfo: 8 },
  loaded: new Set(),
  envFor(area) { scene.environment = ENV.tex[area] || null; scene.environmentIntensity = ENV.gain[area]; },
  // scarica e decodifica i suoni registrati, poi sostituisce quelli sintetizzati con lo stesso nome
  async loadSfx() {
    if (!synth.ctx || this.sfxStarted) return; this.sfxStarted = true; this.status.sfxTotal = this.sfx.length; this.hookSynth();
    await Promise.all(this.sfx.map(async name => {
      try {
        const r = await fetch(this.base + 'audio/sfx/' + name + '.mp3'); if (!r.ok) return;
        const data = await r.arrayBuffer();
        const buf = await new Promise((ok, ko) => synth.ctx.decodeAudioData(data, ok, ko));
        synth.buffers[name] = buf; this.loaded.add(name); this.status.sfx++;
      } catch (e) { /* resta il suono sintetizzato */ }
    }));
    if (this.onSfx) this.onSfx();
  },
  hookSynth() {
    const play0 = Synth.prototype.play, last = {};
    synth.play = function (name, vol = 1, rate = 1, pos = null, ref = 0.8) {
      const n = ASSETS.variants[name]; if (n) { let k; do { k = 1 + ((Math.random() * n) | 0); } while (k === last[name]); last[name] = k; if (!ASSETS.loaded.has(name + k)) return; name += k; }
      return play0.call(this, name, vol, rate, pos, ref);
    };
  }
};
