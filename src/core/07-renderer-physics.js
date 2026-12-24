'use strict';
/* =========================================================
   MOTORE GRAFICO
   - tre livelli di qualità: "visore" (Quest), "alta" e "ultra" (PC), scelti da soli
     e corretti in corsa misurando la fluidità
   - sul PC la scena passa per HDR, bagliore delle luci e finitura fotografica
   - "Foto 8K": scatto vero da 7680 x 4320 pixel, disegnato a riquadri
   ========================================================= */
const IS_QUEST = /OculusBrowser|Quest|Android|iPhone|iPad/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 2 && /Mac/.test(navigator.platform || ''));
const QLEVELS = {
  visore: { ratio: 1, shells: 9, shadow: 1024, bloom: false, msaa: 0, lights: 3, tree: 0.6 },
  alta: { ratio: 1.25, shells: 16, shadow: 2048, bloom: true, msaa: 4, lights: 4, tree: 1 },
  ultra: { ratio: 2, shells: 24, shadow: 4096, bloom: true, msaa: 4, lights: 4, tree: 1 }
};
const quality = { name: 'alta', auto: true, get q() { return QLEVELS[this.name]; }, hooks: [] };
{ const u = new URLSearchParams(location.search).get('q'); if (QLEVELS[u]) { quality.name = u; quality.auto = false; } else if (IS_QUEST) quality.name = 'visore'; }
const IS_LITE = quality.name === 'visore';
// copiare un materiale con three.js riscrive in JSON anche le texture tenute in userData (e le ricodifica in PNG): qui si copiano solo i riferimenti
{ const copy = THREE.Material.prototype.copy; THREE.Material.prototype.copy = function (src) { const u = src.userData; src.userData = {}; try { copy.call(this, src); } finally { src.userData = u; } this.userData = { ...u }; return this; }; }
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
if (renderer.xr.setFramebufferScaleFactor) renderer.xr.setFramebufferScaleFactor(1.15);
document.body.appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextrestored', () => { if (!renderer.xr.isPresenting) location.reload(); }); // memoria grafica persa: si riparte puliti
const scene = new THREE.Scene();
const BG = new THREE.Color(0x05070f); renderer.setClearColor(BG, 1); // lo sfondo è la cupola del cielo
const fogRef = new THREE.FogExp2(0x141d33, 0.0065); scene.fog = fogRef;
const pmrem = new THREE.PMREMGenerator(renderer);
const rig = new THREE.Group(); scene.add(rig);
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.03, 700);
camera.position.set(0, 1.6, 0); rig.add(camera);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.enablePan = controls.enableZoom = false; controls.rotateSpeed = 0.45; controls.minDistance = controls.maxDistance = 0.05; // si guarda intorno da fermi, come con la testa
// luce chiave con ombre: la proiettano solo le cose che si muovono, le ombre di stanze e mobili sono già nella luce precalcolata
const keyLight = new THREE.DirectionalLight(0xffffff, 0.5); keyLight.castShadow = true; keyLight.shadow.radius = 4; keyLight.shadow.bias = -0.0006; keyLight.shadow.normalBias = 0.012;
{ const c = keyLight.shadow.camera; c.left = c.bottom = -4.5; c.right = c.top = 4.5; c.near = 0.5; c.far = 24; }
scene.add(keyLight, keyLight.target);
const KEY = { dir: new THREE.Vector3(0.25, 1, 0.2).normalize(), half: 4.5 };
const G = { uTime: { value: 0 }, uKeyPos: { value: new THREE.Vector3(0, 5, 0) }, uKeyCol: { value: new THREE.Color(1, 1, 1) }, uLmGain: { value: 1 }, uTree: { value: 0 }, uKeyView: { value: new THREE.Vector3() } };
function updateKeyLight(focus) {
  // la finestra delle ombre segue il giocatore a scatti di un texel, così i bordi non tremolano
  const st = KEY.half * 2 / quality.q.shadow * 4, fx = Math.round(focus.x / st) * st, fz = Math.round(focus.z / st) * st;
  keyLight.target.position.set(fx, 0, fz); keyLight.position.set(fx + KEY.dir.x * 12, KEY.dir.y * 12, fz + KEY.dir.z * 12);
}

// ---------- catena HDR per il PC
const post = { composer: null, bloom: null, final: null, w: 0, h: 0 };
const FINAL_SHADER = {
  uniforms: { tDiffuse: { value: null }, toneMappingExposure: { value: 1 }, uT: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uOff: { value: new THREE.Vector4(0, 0, 1, 1) }, uVig: { value: 0.32 }, uGrain: { value: 0.016 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uRes; uniform vec4 uOff; uniform float uT, uVig, uGrain; varying vec2 vUv;
    #include <tonemapping_pars_fragment>
    void main(){
      vec2 px = 1.0 / uRes; vec3 c = texture2D(tDiffuse, vUv).rgb;
      vec3 b = (texture2D(tDiffuse, vUv + vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv - vec2(px.x, 0.)).rgb + texture2D(tDiffuse, vUv + vec2(0., px.y)).rgb + texture2D(tDiffuse, vUv - vec2(0., px.y)).rgb) * 0.25;
      c = max(vec3(0.), mix(c, c + clamp(c - b, -0.12, 0.12), 0.35));
      vec2 q = (uOff.xy + vUv * uOff.zw) - 0.5; c *= 1.0 - uVig * smoothstep(0.12, 0.62, dot(q, q) * 1.6);
      c = ACESFilmicToneMapping(c);
      c = mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0031308)), vec3(1.0 / 2.4)) - 0.055, step(vec3(0.0031308), c));
      float n = fract(sin(dot(gl_FragCoord.xy + uT * 61.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
      gl_FragColor = vec4(c + n * uGrain, 1.0);
    }`
};
const DEPTH_ONLY = new THREE.MeshBasicMaterial({ colorWrite: false });
function buildPost(w, h) {
  if (post.composer) post.composer.dispose();
  const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: quality.q.msaa }), c = post.composer = new EffectComposer(renderer, rt); c.setPixelRatio(1); c.setSize(w, h);
  const sp = new RenderPass(scene, camera); sp.render = function (r, wb, rb) { // prima solo la profondità di muri e mobili, poi i colori: ogni pixel si calcola una volta
    const ac = r.autoClear; r.autoClear = false; r.setRenderTarget(rb); r.clear(); const su = r.shadowMap.autoUpdate, mask = camera.layers.mask; r.shadowMap.autoUpdate = false; camera.layers.set(1); scene.overrideMaterial = DEPTH_ONLY; r.render(scene, camera); scene.overrideMaterial = null; camera.layers.mask = mask; r.shadowMap.autoUpdate = su; r.render(scene, camera); r.autoClear = ac; };
  c.addPass(sp);
  post.bloom = new UnrealBloomPass(new THREE.Vector2(w / 2, h / 2), 0.32, 0.75, 1.0); post.bloom.enabled = quality.q.bloom; c.addPass(post.bloom);
  post.final = new ShaderPass(FINAL_SHADER); post.final.material.toneMapped = false; c.addPass(post.final); post.final.uniforms.uRes.value.set(w, h); post.w = w; post.h = h;
}
// su uno schermo in piedi (il telefono) si apre l'angolo, così la macchina ci sta tutta in larghezza
const fovFor = a => a >= 1.25 ? 70 : clamp(2 * Math.atan(Math.tan(0.72) / a) * 180 / Math.PI, 70, 110);
function sizeAll() {
  const w = window.innerWidth, h = window.innerHeight, r = Math.min(window.devicePixelRatio * (quality.name === 'ultra' && window.devicePixelRatio < 1.5 ? 1.5 : 1), quality.q.ratio);
  camera.aspect = w / h; if (!renderer.xr.isPresenting) camera.fov = fovFor(camera.aspect); camera.updateProjectionMatrix(); if (!renderer.xr.isPresenting) { renderer.setPixelRatio(r); renderer.setSize(w, h); }
  if (quality.name !== 'visore') buildPost(Math.round(w * r), Math.round(h * r)); else if (post.composer) { post.composer.dispose(); post.composer = null; }
}
function setQuality(name, auto = false) { quality.name = name; quality.auto = auto; const s = quality.q.shadow; if (keyLight.shadow.mapSize.x !== s) { keyLight.shadow.mapSize.set(s, s); if (keyLight.shadow.map) { keyLight.shadow.map.dispose(); keyLight.shadow.map = null; } } sizeAll(); quality.hooks.forEach(f => f(quality.q)); }
window.addEventListener('resize', sizeAll);
function renderFrame(t) {
  camera.updateMatrixWorld(); G.uTime.value = t; furLOD(headPosV);
  if (renderer.xr.isPresenting || !post.composer) { renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.render(scene, camera); return; }
  renderer.toneMapping = THREE.NoToneMapping; post.final.uniforms.toneMappingExposure.value = renderer.toneMappingExposure; post.final.uniforms.uT.value = t % 10; post.final.uniforms.uOff.value.set(0, 0, 1, 1); post.composer.render();
}
// controllo della fluidità: se il PC (o il visore) non ce la fa si scende di un gradino, senza chiedere niente a nessuno
const perf = { acc: 0, n: 0, bad: 0 };
function governor(dt) {
  if (!quality.auto || window.__cine || document.hidden) return; perf.acc += dt; perf.n++; if (perf.acc < 3) return;
  const fps = perf.n / perf.acc; perf.acc = perf.n = 0;
  if (renderer.xr.isPresenting) { const want = perf.hz || 72; if (fps < want * 0.88) { perf.bad = Math.min(2, perf.bad + 1); renderer.xr.setFoveation(1); QLEVELS.visore.shells = perf.bad > 1 ? 4 : 6; quality.hooks.forEach(f => f(quality.q)); } return; }
  if (fps < 34) { if (quality.name === 'ultra') setQuality('alta', true); else if (quality.name === 'alta') setQuality('visore', true); }
  else if (fps > 58 && quality.name === 'alta' && !perf.up) { perf.up = true; setQuality('ultra', true); }
}
// scatto a 7680 x 4320: 16 riquadri con un bordo in più, così il bagliore non lascia giunte
function photo8K(W = 7680, H = 4320) {
  const cols = 4, rows = 4, tw = W / cols, th = H / rows, M = 96, old = { q: quality.name, auto: quality.auto, a: camera.aspect }; const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d');
  if (quality.name === 'visore') setQuality('alta'); const pr = renderer.getPixelRatio(), sz = renderer.getSize(new THREE.Vector2()); quality.hooks.forEach(f => f(QLEVELS.ultra));
  renderer.setPixelRatio(1); renderer.setSize(tw + M * 2, th + M * 2, false); buildPost(tw + M * 2, th + M * 2); post.bloom.strength = 0.3; camera.aspect = W / H; renderer.toneMapping = THREE.NoToneMapping;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    camera.setViewOffset(W, H, x * tw - M, y * th - M, tw + M * 2, th + M * 2); camera.updateProjectionMatrix();
    post.final.uniforms.toneMappingExposure.value = renderer.toneMappingExposure; post.final.uniforms.uOff.value.set((x * tw - M) / W, 1 - ((y + 1) * th + M) / H, (tw + M * 2) / W, (th + M * 2) / H); post.composer.render();
    g.drawImage(renderer.domElement, M, M, tw, th, x * tw, y * th, tw, th);
  }
  camera.clearViewOffset(); renderer.setPixelRatio(pr); renderer.setSize(sz.x, sz.y); setQuality(old.q, old.auto); return out;
}

/* =========================================================
   FISICA
   ========================================================= */
const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) });
world.broadphase = new CANNON.SAPBroadphase(world); world.allowSleep = true; world.solver.iterations = 12;
world.defaultContactMaterial.friction = 0.55; world.defaultContactMaterial.restitution = 0.12;
const G_STATIC = 1, G_PROP = 2, G_HAND = 4, G_TRAY = 8;
const MASK_PROP = G_STATIC | G_PROP | G_HAND | G_TRAY;
function addStaticBox(cx, cy, cz, hx, hy, hz, rotY = 0) {
  const b = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, collisionFilterGroup: G_STATIC, collisionFilterMask: G_PROP });
  b.addShape(new CANNON.Box(new CANNON.Vec3(hx, hy, hz))); b.position.set(cx, cy, cz); if (rotY) b.quaternion.setFromEuler(0, rotY, 0); world.addBody(b); return b;
}
// collisore definito nel sistema locale di una stazione/stanza
const STATIC_FOOT = { on: false, list: [] };
function addStaticLocal(frame, x, y, z, hx, hy, hz, ry = 0) {
  frame.updateMatrixWorld(true); const p = frame.localToWorld(new V3(x, y, z)); const yaw = frame.rotation.y + ry;
  if (STATIC_FOOT.on && y - hy < 1.1) STATIC_FOOT.list.push({ cx: p.x, cz: p.z, hx, hz, yaw });
  return addStaticBox(p.x, p.y, p.z, hx, hy, hz, yaw);
}
{ const f = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, collisionFilterGroup: G_STATIC, collisionFilterMask: G_PROP }); f.addShape(new CANNON.Plane()); f.quaternion.setFromEuler(-Math.PI / 2, 0, 0); world.addBody(f); }
