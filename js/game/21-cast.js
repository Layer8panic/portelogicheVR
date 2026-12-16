'use strict';
/* =========================================================
   PERSONAGGI E OGGETTI DI SCENA
   ========================================================= */
let santa = null; const elves = [];
function buildCharacters() {
  santa = new Character('santa');
  ELF_NAMES.forEach((n, k) => elves.push(new Character('elf', { name: n, voice: 'elf' + k, look: k, scale: 0.95 + (k % 3) * 0.05, pitch: 0.85 + (k % 4) * 0.12 })));
}
function buildProps() {
  // salotto: biscotti e latte
  for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; makeCookie(new V3(1.15 + Math.cos(a) * 0.1, 0.56, 1.95 + Math.sin(a) * 0.1), 'house'); }
  for (const [x, z] of [[0.92, 1.8], [1.0, 2.25]]) {
    const g = new THREE.Group(); addMesh(g, new THREE.CylinderGeometry(0.038, 0.034, 0.13, 20, 1, true), MAT.glass).userData.noRay = false;
    const milk = addMesh(g, new THREE.CylinderGeometry(0.035, 0.032, 0.11, 20), MAT.milk, 0, -0.008, 0); addMesh(g, new THREE.CylinderGeometry(0.034, 0.034, 0.006, 20), MAT.glass, 0, -0.063, 0);
    new Prop({ name: 'Latte', mesh: g, half: [0.038, 0.065, 0.038], mass: 0.25, sound: 'glass', area: 'house', home: homeAt(x, 0.6, z),
      init: p => { p.level = 1; p.milk = milk; p.gulpT = 0; },
      behave: (p, dt) => {
        p.gulpT -= dt; const up = _v4.set(0, 1, 0).applyQuaternion(p.mesh.quaternion);
        if (p.state === 'held' && p.level > 0 && up.y < 0.75 && p.gulpT <= 0) { const m = _v5.copy(headPosV).add(_v3.set(0, -0.07, 0)); if (m.distanceTo(p.mesh.position) < 0.17) { p.gulpT = 0.55; p.level = Math.max(0, p.level - 0.25); synth.play('gulp', 0.8, rnd(0.9, 1.1), m); game.ate = true; } }
        p.milk.scale.y = Math.max(0.02, p.level); p.milk.position.y = -0.063 + 0.055 * p.level; p.milk.visible = p.level > 0.02;
      }, onRespawnHook: true });
  }
  props.filter(p => p.name === 'Latte').forEach(p => { p.onRespawn = q => { q.level = 1; }; });
  // ufficio: lettere, palla di vetro con neve, bastoncini di zucchero
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(rbox(0.18, 0.012, 0.12, 0.004), [std(0xfaf3e2, 0.8)]); m.material = std(0xfaf3e2, 0.8); addMesh(m, rbox(0.03, 0.004, 0.035, 0.002), MAT.red, 0.06, 0.008, -0.03); new Prop({ name: 'Lettera', mesh: m, half: [0.09, 0.006, 0.06], mass: 0.02, sound: 'paper', area: 'house', home: homeAt(-0.62 + k * 0.11, 0.87, -1.98, k * 0.4) }); }
  for (let k = 0; k < 2; k++) new Prop({ name: 'Bastoncino', mesh: new THREE.Mesh(candyCaneGeo(0.22, 0.012), MAT.candy), half: [0.03, 0.11, 0.012], mass: 0.05, sound: 'plastic', area: 'house', home: homeAt(0.42 + k * 0.08, 0.86, -2.02, 1.57) });
  // fabbrica: giocattoli sul tavolo all'ingresso
  const blockTex = ch => canvasTex(128, 128, (g, w, h) => { g.fillStyle = ['#f2c45a', '#c8202c', '#2b6fd0', '#1f8a3a'][ch.charCodeAt(0) % 4]; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#fff'; g.font = `900 80px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, w / 2, h / 2 + 4); });
  ['N', 'O', 'E', 'L'].forEach((ch, k) => new Prop({ name: 'Cubo', mesh: new THREE.Mesh(rbox(0.1, 0.1, 0.1, 0.012), new THREE.MeshStandardMaterial({ map: blockTex(ch), roughness: 0.5 })), half: [0.05, 0.05, 0.05], mass: 0.15, sound: 'wood', area: 'factory', home: homeAt(-0.55 + k * 0.13, 0.83, -32.4) }));
  { const t = canvasTex(256, 128, (g, w, h) => { const c = ['#c8202c', '#fff', '#2b6fd0', '#fff', '#f2c45a', '#fff']; for (let k = 0; k < 6; k++) { g.fillStyle = c[k]; g.fillRect(k * w / 6, 0, w / 6, h); } }); new Prop({ name: 'Palla', mesh: new THREE.Mesh(new THREE.SphereGeometry(0.09, 28, 18), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 })), sphere: 0.09, mass: 0.12, sound: 'soft', area: 'factory', home: homeAt(0.25, 0.87, -32.4) }); }
  { const g = new THREE.Group(); addMesh(g, new THREE.CylinderGeometry(0.09, 0.09, 0.11, 24), MAT.red); for (const y of [-0.055, 0.055]) addMesh(g, new THREE.TorusGeometry(0.09, 0.01, 8, 24), MAT.gold, 0, y, 0, Math.PI / 2); addMesh(g, new THREE.CylinderGeometry(0.088, 0.088, 0.005, 24), MAT.cream, 0, 0.057, 0); new Prop({ name: 'Tamburo', mesh: g, half: [0.09, 0.06, 0.09], mass: 0.3, sound: 'wood', area: 'factory', home: homeAt(0.5, 0.84, -32.4) }); }
  // cortile: palle di neve
  for (let k = 0; k < 4; k++) new Prop({ name: 'Palla di neve', mesh: new THREE.Mesh(fluffy(0.06, 0.1, 4, 16, 12, k), MAT.snow), sphere: 0.06, mass: 0.15, sound: 'snow', area: 'yard', home: homeAt(-5.2 + k * 0.15, 0.06, 15.0 + (k % 2) * 0.12), respawn: 4,
    init: p => { p.onCollideOrig = p.onCollide; }, behave: (p, dt) => { if (p.state === 'free' && p.body.velocity.length() > 3) p.flying = true; if (p.flying && p.body.velocity.length() < 0.6) { p.flying = false; bursts.spawn(p.mesh.position, new V3(0, 1, 0), 0xffffff); p.respawnHome(true); } } });
}
