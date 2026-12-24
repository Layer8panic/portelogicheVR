'use strict';
/* =========================================================
   PERSONAGGI E OGGETTI DI SCENA
   ========================================================= */
let santa = null; const elves = [];
function buildCharacters() {
  santa = new Character('santa');
  ELF_NAMES.forEach((n, k) => elves.push(new Character('elf', { name: n, look: k, scale: 0.95 + (k % 3) * 0.05, pitch: 0.85 + (k % 4) * 0.12 })));
}
function buildProps() {
  merenda.build();
  // ufficio: lettere, palla di vetro con neve, bastoncini di zucchero
  // ognuna ha il suo posto sulla scrivania, senza toccare le altre: così non si compenetrano e non scivolano
  [[0, -0.9, -2.08, 0.16], [6, -0.67, -2.04, -0.22], [2, -0.44, -2.1, 0.1], [3, 0.88, -2.05, 0.28]].forEach(([c, x, z, r]) => new Prop({ name: 'Lettera', mesh: new THREE.Mesh(envelopeGeo(c), ENV_MAT), half: [0.0825, 0.003, 0.055], mass: 0.03, sound: 'paper', area: 'house', home: homeAt(x, 0.8565, z, r) }));
  for (let k = 0; k < 2; k++) new Prop({ name: 'Bastoncino', mesh: new THREE.Mesh(candyCaneGeo(0.22, 0.012), MAT.candy), half: [0.03, 0.11, 0.012], mass: 0.05, sound: 'plastic', area: 'house', home: homeAt(0.42 + k * 0.03, 0.867, -2.04 + k * 0.09, 1.57) });
  // fabbrica: giocattoli sul tavolo all'ingresso
  const blockTex = ch => canvasTex(128, 128, (g, w, h) => { g.fillStyle = ['#f2c45a', '#c8202c', '#2b6fd0', '#1f8a3a'][ch.charCodeAt(0) % 4]; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 10; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#fff'; g.font = `900 80px ${ROUNDF}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ch, w / 2, h / 2 + 4); });
  ['N', 'O', 'E', 'L'].forEach((ch, k) => new Prop({ name: 'Cubo', mesh: new THREE.Mesh(rbox(0.1, 0.1, 0.1, 0.012), new THREE.MeshStandardMaterial({ map: blockTex(ch), roughness: 0.5 })), half: [0.05, 0.05, 0.05], mass: 0.15, sound: 'wood', area: 'factory', home: homeAt(-3.25 + k * 0.13, 0.83, -30.72) }));
  { const t = canvasTex(256, 128, (g, w, h) => { const c = ['#c8202c', '#fff', '#2b6fd0', '#fff', '#f2c45a', '#fff']; for (let k = 0; k < 6; k++) { g.fillStyle = c[k]; g.fillRect(k * w / 6, 0, w / 6, h); } }); new Prop({ name: 'Palla', mesh: new THREE.Mesh(new THREE.SphereGeometry(0.09, 28, 18), new THREE.MeshStandardMaterial({ map: t, roughness: 0.3 })), sphere: 0.09, mass: 0.12, sound: 'soft', area: 'factory', home: homeAt(-2.45, 0.87, -30.72) }); }
  { const g = new THREE.Group(); addMesh(g, new THREE.CylinderGeometry(0.09, 0.09, 0.11, 24), MAT.red); for (const y of [-0.055, 0.055]) addMesh(g, new THREE.TorusGeometry(0.09, 0.01, 8, 24), MAT.gold, 0, y, 0, Math.PI / 2); addMesh(g, new THREE.CylinderGeometry(0.088, 0.088, 0.005, 24), MAT.cream, 0, 0.057, 0); new Prop({ name: 'Tamburo', mesh: g, half: [0.09, 0.06, 0.09], mass: 0.3, sound: 'wood', area: 'factory', home: homeAt(-2.2, 0.84, -30.72) }); }
  // cortile: palle di neve
  for (let k = 0; k < 4; k++) new Prop({ name: 'Palla di neve', mesh: new THREE.Mesh(fluffy(0.06, 0.1, 4, 16, 12, k), MAT.snow), sphere: 0.06, mass: 0.15, sound: 'snow', area: 'yard', home: homeAt(-5.2 + k * 0.15, 0.06, 15.0 + (k % 2) * 0.12), respawn: 4,
    init: p => { p.onCollideOrig = p.onCollide; }, behave: (p, dt) => { if (p.state === 'free' && p.body.velocity.length() > 3) p.flying = true; if (p.flying && p.body.velocity.length() < 0.6) { p.flying = false; bursts.spawn(p.mesh.position, new V3(0, 1, 0), 0xffffff); p.respawnHome(true); } } });
}
