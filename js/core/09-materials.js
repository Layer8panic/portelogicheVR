'use strict';
/* =========================================================
   MATERIALI (palette fiabesca, morbida e calda)
   ========================================================= */
const std = (color, rough = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const MAT = {
  floor: new THREE.MeshStandardMaterial({ map: TEX.floor, normalMap: TEX.floorN, roughness: 0.55 }),
  factoryFloor: new THREE.MeshStandardMaterial({ map: TEX.factoryFloor, normalMap: TEX.factoryFloorN, roughness: 0.6 }),
  wallpaper: new THREE.MeshStandardMaterial({ map: TEX.wallpaper, roughness: 0.9 }),
  brick: new THREE.MeshStandardMaterial({ map: TEX.brick, normalMap: TEX.brickN, roughness: 0.9 }),
  wood: new THREE.MeshStandardMaterial({ map: TEX.wood, roughness: 0.55 }),
  darkWood: new THREE.MeshStandardMaterial({ map: TEX.darkWood, roughness: 0.5 }),
  beam: new THREE.MeshStandardMaterial({ map: TEX.darkWood, roughness: 0.8 }),
  stone: new THREE.MeshStandardMaterial({ map: TEX.stone, roughness: 0.92 }),
  candy: new THREE.MeshStandardMaterial({ map: TEX.candy, roughness: 0.25 }),
  candyGreen: new THREE.MeshStandardMaterial({ map: TEX.candyGreen, roughness: 0.25 }),
  gold: std(0xf2c45a, 0.28, { metalness: 0.95 }), brass: std(0xc9a25a, 0.3, { metalness: 0.9 }), silver: std(0xdfe6ee, 0.18, { metalness: 1 }),
  iron: std(0x2a2a2e, 0.55, { metalness: 0.7 }), red: std(0xc8202c, 0.45), darkRed: std(0x7a1218, 0.5), green: std(0x1f6a3a, 0.5), lightGreen: std(0x4fae5a, 0.5),
  blue: std(0x2b4fa0, 0.45), cream: std(0xf3e9d2, 0.6), white: std(0xfaf7f2, 0.5), black: std(0x1a1a1e, 0.4), pink: std(0xf2a0b0, 0.5),
  snow: new THREE.MeshStandardMaterial({ color: 0xeef4ff, roughness: 0.75, normalMap: TEX.snowN }),
  ice: new THREE.MeshStandardMaterial({ color: 0xcfe8ff, roughness: 0.05, transparent: true, opacity: 0.6 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xdfefff, transparent: true, opacity: 0.18, roughness: 0.03, depthWrite: false }),
  fur: new THREE.MeshStandardMaterial({ color: 0xfaf6ee, roughness: 1, normalMap: TEX.furN, normalScale: new THREE.Vector2(0.8, 0.8) }),
  velvetRed: new THREE.MeshPhysicalMaterial({ color: 0xc4161c, roughness: 0.7, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(0xff9a9a) }),
  velvetGreen: new THREE.MeshPhysicalMaterial({ color: 0x1d7a3e, roughness: 0.7, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(0x9affb0) }),
  rug: new THREE.MeshStandardMaterial({ map: TEX.rug, roughness: 1 }), rugRound: new THREE.MeshStandardMaterial({ map: TEX.rugRound, roughness: 1 }),
  knit: new THREE.MeshStandardMaterial({ map: TEX.knit, roughness: 1 }), gingerbread: new THREE.MeshStandardMaterial({ map: TEX.gingerbread, roughness: 0.8 }),
  cookie: new THREE.MeshStandardMaterial({ map: TEX.cookie, roughness: 0.8 }), list: new THREE.MeshStandardMaterial({ map: TEX.list, roughness: 0.9, side: THREE.DoubleSide }),
  globe: new THREE.MeshStandardMaterial({ map: TEX.globe, roughness: 0.4 }), milk: std(0xfbfbf6, 0.3),
  icing: new THREE.MeshStandardMaterial({ map: TEX.icing, transparent: true, alphaTest: 0.5, roughness: 0.6, side: THREE.DoubleSide }),
  blob: new THREE.MeshBasicMaterial({ map: TEX.blob, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  leaf: std(0x2f7a3a, 0.7), holly: std(0x1f5a2a, 0.4), berry: std(0xd8202a, 0.25)
};
const PAPER_MATS = PAPERS.map(t => new THREE.MeshStandardMaterial({ map: t, roughness: 0.45 }));
const RIBBONS = [0xffd34d, 0xd8202a, 0xffffff, 0x1f6a3a, 0x7fc8ff].map(c => std(c, 0.3, { metalness: 0.2 }));
const glowMat = (color, intensity = 2) => { const m = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity, toneMapped: false }); return m; };
