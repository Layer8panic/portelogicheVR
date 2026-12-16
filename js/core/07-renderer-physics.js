'use strict';
/* =========================================================
   RENDERER, SCENA, RIG DEL GIOCATORE, LUCI
   ========================================================= */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor');
if (renderer.xr.setFoveation) renderer.xr.setFoveation(1);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const BG = new THREE.Color(0x0b1024); scene.background = BG;
const fogRef = new THREE.Fog(0x1b2440, 25, 140); scene.fog = fogRef;
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.35;
const rig = new THREE.Group(); scene.add(rig);
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.02, 400);
camera.position.set(0, 1.6, 0); rig.add(camera);
const controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.maxDistance = 3; controls.enablePan = false;
const hemi = new THREE.HemisphereLight(0xaab8e8, 0x3a2a22, 0.45); scene.add(hemi);
const moonLight = new THREE.DirectionalLight(0xb8c8ff, 0.55); moonLight.position.set(-30, 50, 20); scene.add(moonLight);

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
