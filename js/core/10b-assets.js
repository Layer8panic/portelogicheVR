'use strict';
/* =========================================================
   RISORSE ESTERNE (tutte CC0, vedi assets/CREDITS.md)
   - texture fotografiche Poly Haven per pavimenti, muri, pietra, velluto
   - effetti sonori registrati (sfx-kit, OpenGameArt)
   Il gioco parte subito con texture e suoni procedurali; quando i file
   arrivano li sostituiscono. Se mancano, resta tutto procedurale.
   ========================================================= */
const ASSETS = {
  base: 'assets/',
  status: { tex: 0, texTotal: 0, sfx: 0, sfxTotal: 0 },
  // effetti sonori: nome usato nel codice → file in assets/audio/sfx
  sfx: ['click', 'on', 'off', 'relay', 'error', 'snap', 'pop', 'success', 'fanfare', 'clang', 'thud', 'soft', 'tap', 'paper', 'rattle', 'ding', 'chime', 'whoosh', 'latch',
    'glass', 'keyturn', 'plug', 'spark', 'puff', 'boing', 'magic', 'cheer', 'applause', 'confetti', 'fireworks', 'tape', 'scissors', 'boxopen', 'pageturn', 'bell',
    'woodtap', 'clocktick', 'slider', 'shimmer', 'crunch1', 'crunch2', 'crunch3'],
  // volume relativo dei campioni (i file hanno livelli diversi dai suoni sintetizzati)
  gain: { applause: 0.55, fireworks: 0.6, cheer: 0.7, clocktick: 0.6, fanfare: 0.8, success: 0.8, magic: 0.7, shimmer: 0.6, bell: 0.7, error: 0.7, whoosh: 0.7 },
  variants: { crunch: ['crunch1', 'crunch2', 'crunch3'] },
  loaded: new Set(),
  texLoader: null,
  tex(name, { srgb = true, repeat = [1, 1] } = {}) {
    if (!this.texLoader) this.texLoader = new THREE.TextureLoader();
    this.status.texTotal++;
    return new Promise(res => {
      this.texLoader.load(this.base + 'textures/' + name + '.jpg', t => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); this.status.tex++; res(t);
      }, undefined, () => res(null));
    });
  },
  // applica una texture fotografica a uno o più materiali (diffusa, rilievo, ruvidezza)
  async dress(mats, name, { repeat = [1, 1], color = null, normalOnly = false, rough = false, normalScale = 1 } = {}) {
    mats = mats.filter(Boolean); if (!mats.length) return;
    const [d, n, r] = await Promise.all([normalOnly ? null : this.tex(name + '_diff', { repeat }), this.tex(name + '_nor', { srgb: false, repeat }), rough ? this.tex(name + '_rough', { srgb: false, repeat }) : null]);
    for (const m of mats) {
      if (d) m.map = d; if (n) { m.normalMap = n; m.normalScale = new THREE.Vector2(normalScale, normalScale); } if (r) { m.roughnessMap = r; m.roughness = 1; }
      if (color !== null) m.color.setHex(color); m.needsUpdate = true;
    }
  },
  // luce ambiente fotografica (HDRI Poly Haven): riflessi veri su oro, metallo, vetro e vernici
  env: { base: null },
  loadEnv() {
    if (typeof RGBELoader === 'undefined') return;
    this.env.base = scene.environment; const ld = new RGBELoader();
    for (const [k, f] of [['house', 'fireplace_1k'], ['factory', 'carpentry_shop_01_1k']]) {
      ld.load(this.base + 'env/' + f + '.hdr', t => { t.mapping = THREE.EquirectangularReflectionMapping; this.env[k] = pmrem.fromEquirectangular(t).texture; t.dispose(); this.envFor(game.area); }, undefined, () => {});
    }
  },
  envFor(area) {
    const e = this.env, t = area === 'factory' ? e.factory : area === 'yard' ? null : e.house;
    scene.environment = t || e.base || scene.environment; scene.environmentIntensity = t ? (area === 'factory' ? 0.55 : 0.6) : 0.3;
  },
  applyTextures() {
    this.dress([MAT.wood], 'fine_grained_wood', { repeat: [1, 1], rough: true, color: 0xfff4e6 });
    this.dress([MAT.floor], 'herringbone_parquet', { repeat: [4, 4], rough: true, color: 0xffffff });
    this.dress([MAT.factoryFloor], 'wood_floor_worn', { repeat: [8, 7], rough: true, color: 0xfff2e0 });
    this.dress([factoryFx.brickMat], 'red_brick_03', { repeat: [0.5, 0.5], color: 0xffffff });
    this.dress([MAT_EXTWALL], 'weathered_plank_siding', { repeat: [0.45, 0.45], color: 0xff7468 });
    this.dress([MAT.stone], 'rock_wall_08', { repeat: [1, 1], color: 0xe8ddd2 });
    this.dress([MAT.darkWood, MAT.beam], 'dark_wood', { repeat: [1, 1], color: 0xffffff });
    this.dress([MAT_GROUND], 'snow_02', { repeat: [120, 120], normalOnly: true, normalScale: 0.8 });
    this.dress([MAT.snow], 'snow_02', { repeat: [1.5, 1.5], normalOnly: true, normalScale: 0.6 });
    this.dress([MAT.velvetRed, MAT.velvetGreen], 'velour_velvet', { repeat: [3, 3], normalOnly: true, normalScale: 0.5 });
    this.dress([MAT.knit], 'knitted_fleece', { repeat: [2, 2], normalOnly: true, normalScale: 0.8 });
  },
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
  // varianti casuali (tre morsi diversi) e livello giusto per i campioni registrati
  hookSynth() {
    const play0 = Synth.prototype.play;
    synth.play = function (name, vol = 1, rate = 1, pos = null) {
      const v = ASSETS.variants[name]; if (v && v.every(n => ASSETS.loaded.has(n))) name = v[(Math.random() * v.length) | 0];
      if (ASSETS.loaded.has(name)) vol *= ASSETS.gain[name] ?? 0.85;
      return play0.call(this, name, vol, rate, pos);
    };
  }
};
