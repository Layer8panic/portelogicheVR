'use strict';
/* =========================================================
   LA LANTERNA DELL'UFFICIO
   Il primo gesto del gioco: un pulsante e una luce. Accesa vale 1, spenta
   vale 0. Compare quando Neve ha spiegato che cosa vogliono dire.
   ========================================================= */
const lanterna = {
  g: null, node: new InputNode('A', 0), on: false, done: false, k: 0,
  build() {
    const g = this.g = new THREE.Group(); g.userData.dynamic = true; g.visible = false; scene.add(g);
    addMesh(g, latheS([[0.001, -0.4], [0.19, -0.4], [0.19, 0.04], [0.1, 0.1], [0.07, 0.4], [0.09, 0.7], [0.2, 0.8], [0.2, 0.83], [0.001, 0.835]], 48, 60), MAT.candyM); addMesh(g, new THREE.TorusGeometry(0.2, 0.012, 10, 56), MAT.gold, 0, 0.818, 0, Math.PI / 2);
    this.dev = new ToggleButton(g, new V3(0, 0.835, 0.06), this.node, 'Lanterna'); this.dev.lbl && this.dev.lbl.sprite && (this.dev.lbl.sprite.position.y = 0.5);
    // lanterna appesa a un ricciolo di ottone, dietro il pulsante
    const c = [new V3(0, 0.82, -0.14), new V3(0, 1.25, -0.17), new V3(0.04, 1.42, -0.15), new V3(0.12, 1.44, -0.13), new V3(0.15, 1.38, -0.12)]; addMesh(g, taperTube(c, 0.012, 0.008, 40, 12), MAT.brass);
    const L = this.l = new THREE.Group(); L.position.set(0.15, 1.37, -0.12); g.add(L); addMesh(L, new THREE.TorusGeometry(0.022, 0.004, 8, 24), MAT.gold, 0, -0.02, 0); addMesh(L, new THREE.ConeGeometry(0.075, 0.06, 6), MAT.red, 0, -0.07, 0); addMesh(L, new THREE.CylinderGeometry(0.072, 0.072, 0.012, 6), MAT.gold, 0, -0.103, 0); addMesh(L, new THREE.CylinderGeometry(0.075, 0.08, 0.02, 6), MAT.gold, 0, -0.262, 0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6; addMesh(L, new THREE.CylinderGeometry(0.005, 0.005, 0.15, 8), MAT.gold, Math.sin(a) * 0.064, -0.18, Math.cos(a) * 0.064); }
    this.m = new THREE.MeshStandardMaterial({ color: 0xfff0d0, emissive: 0xffa030, emissiveIntensity: 0, transparent: true, opacity: 0.75, roughness: 0.25, toneMapped: false }); addMesh(L, new THREE.CylinderGeometry(0.056, 0.056, 0.146, 6), this.m, 0, -0.18, 0);
    this.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.soft, color: 0xffb050, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); this.halo.raycast = () => {}; this.halo.position.y = -0.18; this.halo.scale.setScalar(0.75); L.add(this.halo);
  },
  start() {
    const vr = renderer.xr.isPresenting, P = game.pose, f = vr ? 0.62 : 1.25, r = vr ? 0.17 : 0.42, up = vr ? clamp(headPos(_v4).y - 0.55 - 0.86, 0.02, 0.36) : 0.06, s = Math.sin(P.yaw), c = Math.cos(P.yaw); this.g.position.set(P.x - s * f + c * r, up, P.z - c * f - s * r); this.g.rotation.y = P.yaw - (vr ? 0.26 : 0.2);
    this.node.value = false; this.done = false; this.vista = false; this.n = 0; this.k = 0; this.last = false; this.on = true; this.g.visible = true; this.g.scale.setScalar(0.01); tween(0.5, u => { this.g.scale.setScalar(Math.max(0.01, smooth(u))); }); const p = this.g.position.clone().setY(1.1 + up); synth.play('magic', 0.8, 1.1, p); sparkBurst(p, 18); sayLine(elves[7], SCRIPT.lantern.ask, 'wave');
  },
  off() { this.on = false; if (this.g) this.g.visible = false; },
  update(dt, t) {
    if (!this.g || !this.g.visible) return; const v = this.node.value; this.dev.update(dt); this.k += ((v ? 1 : 0) - this.k) * (1 - Math.exp(-dt * 9)); this.m.emissiveIntensity = this.k * (2.1 + 0.25 * Math.sin(t * 11) * Math.sin(t * 7.3)); this.halo.material.opacity = 0.55 * this.k; this.l.rotation.z = 0.05 * Math.sin(t * 1.7);
    // Neve commenta ogni gesto, ma prima finisce la frase che sta dicendo
    if (this.on && !this.done && elves[7].talking <= 0) { if (this.n === 0 && this.vista) { this.n = 1; sayLine(elves[7], SCRIPT.lantern.on, 'cheer'); } else if (this.n === 1 && !v) { this.n = 2; sayLine(elves[7], SCRIPT.lantern.off, 'cheer'); } else if (this.n === 2) this.done = true; }
    if (!this.on || v === this.last) return; if (v) this.vista = true; this.last = v; synth.play(v ? 'on' : 'off', 0.7, 1, this.g.position); const p = this.l.getWorldPosition(new V3()); if (v) sparkBurst(p, 12);
  }
};
