'use strict';
/* =========================================================
   MATERIALI
   Ogni materiale è uno standard PBR di three.js arricchito qui con:
   - dettaglio fine (pori del legno, trama della stoffa, grana della neve) che si vede da vicino
   - luce precalcolata (rimbalzi e ombre morbide) al posto del calcolo in tempo reale
   - pelle, neve e pelliccia con il loro comportamento alla luce
   ========================================================= */
const std = (color, rough = 0.6, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...extra });
const GLSL_TBN = `
  mat3 dTBN(vec3 p, vec3 N, vec2 uv){ vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, N), b = cross(N, q0); vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y; float d = max(dot(T,T), dot(B,B)); float s = d == 0.0 ? 0.0 : inversesqrt(d); return mat3(T * s, B * s, N); }`;
// opzioni: detail (texture), ds (ripetizioni per unità di uv), dc (forza del tono), dn (forza del rilievo), skin, snow, lm (0 no, 1 per vertice, 2 mappa)
function patch(m, o) {
  o = m.userData.fx = { ...(m.userData.fx || {}), ...o };
  m.defines = { ...(m.defines || {}) }; if (o.detail) m.defines.FX_DETAIL = ''; else delete m.defines.FX_DETAIL; if (o.skin) m.defines.FX_SKIN = ''; if (o.snow) m.defines.FX_SNOW = ''; if (o.lm === 1) m.defines.LM_VERT = ''; if (o.lm === 2) m.defines.LM_MAP = ''; if (o.lm2) m.defines.LM_TWO = '';
  const ds = Array.isArray(o.ds) ? o.ds : [o.ds || 4, o.ds || 4];
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tDet: { value: o.detail || null }, uDet: { value: new THREE.Vector4(ds[0], ds[1], o.dc ?? 0.6, o.dn ?? 0.5) }, uTime: G.uTime, uKeyPos: G.uKeyPos, uKeyCol: G.uKeyCol, uLmGain: G.uLmGain, tLm: { value: o.lmTex || null }, tLm2: { value: o.lmTex2 || null }, uTree: G.uTree });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      varying vec2 vDuv; varying vec3 vWp;
      #ifdef LM_VERT
        attribute vec3 lmv; varying vec3 vLm;
        #ifdef LM_TWO
          attribute vec3 lmw; uniform float uTree;
        #endif
      #endif
      #ifdef LM_MAP
        attribute vec2 uv1; varying vec2 vLuv;
      #endif`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vDuv = uv; { vec4 w0 = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        w0 = instanceMatrix * w0;
      #endif
      vWp = (modelMatrix * w0).xyz; }
      #ifdef LM_VERT
        vLm = lmv * lmv;
        #ifdef LM_TWO
          vLm += lmw * lmw * uTree;
        #endif
      #endif
      #ifdef LM_MAP
        vLuv = uv1;
      #endif`);
    let f = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vDuv; varying vec3 vWp; uniform sampler2D tDet; uniform vec4 uDet; uniform float uTime, uLmGain; uniform vec3 uKeyPos, uKeyCol;
      #ifdef LM_VERT
        varying vec3 vLm;
      #endif
      #ifdef LM_MAP
        varying vec2 vLuv; uniform sampler2D tLm, tLm2; uniform float uTree;
      #endif
      vec3 gDet; vec3 gIrr;
      float h31(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
      ${GLSL_TBN}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      gDet = vec3(0.5);
      #ifdef FX_DETAIL
        gDet = texture2D(tDet, vDuv * uDet.xy).rgb; diffuseColor.rgb *= 1.0 + (gDet.r - 0.5) * 2.0 * uDet.z;
      #endif`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      #ifdef FX_DETAIL
        { mat3 dt = dTBN(-vViewPosition, normal, vDuv); normal = normalize(normal + (dt[0] * (gDet.g - 0.502) + dt[1] * (gDet.b - 0.502)) * 2.0 * uDet.w); roughnessFactor = clamp(roughnessFactor - (gDet.r - 0.5) * 0.25, 0.04, 1.0); }
      #endif`);
    if (o.lm) f = f.replace('#include <lights_fragment_begin>', `
      vec3 geometryPosition = -vViewPosition, geometryNormal = normal, geometryViewDir = normalize(vViewPosition), geometryClearcoatNormal = vec3(0.0);
      #ifdef USE_CLEARCOAT
        geometryClearcoatNormal = clearcoatNormal;
      #endif
      #ifdef LM_VERT
        vec3 lmE = vLm;
      #else
        vec3 lmE = texture2D(tLm, vLuv).rgb; lmE *= lmE;
        #ifdef LM_TWO
          vec3 lmT = texture2D(tLm2, vLuv).rgb; lmE += lmT * lmT * uTree;
        #endif
      #endif
      lmE = lmE * 6.0 * uLmGain; lmE /= 1.0 + dot(lmE, vec3(0.3, 0.55, 0.15)) * 0.11;
      vec3 kv = (viewMatrix * vec4(uKeyPos, 1.0)).xyz - geometryPosition; float kd2 = dot(kv, kv); kv *= inversesqrt(kd2);
      lmE *= clamp(1.0 + (dot(normal, kv) - dot(nonPerturbedNormal, kv)) * 0.85, 0.35, 1.7);
      float shd = 1.0;
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        if (receiveShadow) shd = getShadow(directionalShadowMap[0], directionalLightShadows[0].shadowMapSize, 1.0, directionalLightShadows[0].shadowBias, directionalLightShadows[0].shadowRadius, vDirectionalShadowCoord[0]);
      #endif
      lmE *= mix(0.42, 1.0, shd); gIrr = lmE;
      float lmL = dot(lmE, vec3(0.3, 0.55, 0.15));
      IncidentLight directLight; directLight.direction = kv; directLight.visible = true; directLight.color = uKeyCol * min(lmL, 2.5) * 1.1;
      RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); reflectedLight.directDiffuse = vec3(0.0); reflectedLight.directSpecular = min(reflectedLight.directSpecular, vec3(0.9));
      vec3 irradiance = lmE, iblIrradiance = vec3(0.0), radiance = vec3(0.0), clearcoatRadiance = vec3(0.0); float lmO = smoothstep(0.0, 0.55, lmL);
      #ifdef USE_ENVMAP
        radiance += getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) * lmO;
        #ifdef USE_CLEARCOAT
          clearcoatRadiance += getIBLRadiance(geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness) * lmO;
        #endif
      #endif`).replace('#include <lights_fragment_maps>', '');
    if (o.skin) f = f.replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { float nv = saturate(dot(normal, normalize(vViewPosition))); vec3 amb = reflectedLight.indirectDiffuse + reflectedLight.directDiffuse; float am = dot(amb, vec3(0.4));
        reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(0.42, 0.10, 0.045) * am * (0.35 + pow(1.0 - nv, 2.0) * 1.1); }`);
    if (o.snow) f = f.replace('#include <opaque_fragment>', `
      { vec3 vd = normalize(cameraPosition - vWp); float dist = length(cameraPosition - vWp); vec3 c = floor(vWp * 170.0); float h = h31(c); vec3 nn = normalize(vec3(h31(c + 7.0), h31(c + 13.0), h31(c + 29.0)) - 0.5);
        float gl = pow(max(0.0, dot(nn, normalize(vd + vec3(0.2, 0.8, 0.3)))), 60.0) * step(0.965, h) * smoothstep(9.0, 0.8, dist);
        vec3 E = reflectedLight.indirectDiffuse + reflectedLight.directDiffuse; outgoingLight += E * gl * 26.0; outgoingLight += E * vec3(0.0, 0.015, 0.05); }
      #include <opaque_fragment>`);
    sh.fragmentShader = f; m.userData.shader = sh;
  };
  const key = 'fx' + [!!o.detail, !!o.skin, !!o.snow, o.lm || 0, !!o.lm2].join(''); m.customProgramCacheKey = () => key; m.needsUpdate = true; return m;
}
const tx = (t, x = 1, y = x) => { if (!t) return null; const c = t.clone(); c.repeat.set(x, y); return c; };
// materiale fotografico: le uv sono in metri, "size" è il lato in metri coperto da una ripetizione
function photoMat(name, size, rough, { det = TEX.d_wood, ds = 4, dc = 0.55, dn = 0.45, color = 0xffffff, ns = 1, ...extra } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: tx(TEX[name], 1 / size), normalMap: tx(TEX[name + '_n'], 1 / size), normalScale: new THREE.Vector2(ns, ns), roughness: rough, color, ...extra });
  return patch(m, { detail: det, ds, dc, dn });
}
const cloth = (color, { ds = 9, sheen = 0.8, sc = color, rough = 0.85, dn = 0.5, dc = 0.35 } = {}) => patch(new THREE.MeshPhysicalMaterial({ color, roughness: rough, sheen: sheen * 0.55, sheenRoughness: 0.38, sheenColor: new THREE.Color(sc).lerp(new THREE.Color(0xffffff), 0.12) }), { detail: TEX.d_cloth, ds, dc, dn });
const lacquer = (color, rough = 0.32) => patch(new THREE.MeshPhysicalMaterial({ color, roughness: rough + 0.15, clearcoat: 0.7, clearcoatRoughness: 0.12 }), { detail: TEX.d_wood, ds: 3, dc: 0.12, dn: 0.1 });
const metal = (color, rough) => new THREE.MeshStandardMaterial({ color, roughness: rough * 1.7, metalness: 1, roughnessMap: tx(TEX.metal_r, 2) });
const MAT = {
  floor: photoMat('parquet', 2.0, 0.42, { ds: 5, dc: 0.3, dn: 0.16 }), factoryFloor: photoMat('floor', 2.0, 0.46, { ds: 5, dc: 0.35, dn: 0.2 }),
  wallpaper: photoMat('wallpaper', 1.7, 0.8, { det: TEX.d_cloth, ds: 7, dc: 0.12, dn: 0.12, ns: 0.8 }), brick: photoMat('brick', 1.6, 0.9, { det: TEX.d_stone, ds: 5, dc: 0.45, dn: 0.4, ns: 1.3 }),
  wood: photoMat('oak', 1.1, 0.5, { dc: 0.5 }), darkWood: photoMat('walnut', 0.95, 0.38, { dc: 0.45 }), beam: photoMat('walnut', 1.4, 0.75, { dc: 0.8, dn: 0.8, color: 0xc9b8a8 }),
  stone: photoMat('stone', 1.7, 0.88, { det: TEX.d_stone, ds: 4, dc: 0.6, dn: 0.6, ns: 1.5 }), siding: photoMat('siding', 2.4, 0.72, { dc: 0.5, dn: 0.4, ns: 1.2 }),
  candy: new THREE.MeshPhysicalMaterial({ map: TEX.candy, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.08 }), candyGreen: new THREE.MeshPhysicalMaterial({ map: TEX.candyGreen, roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.08 }),
  candyM: new THREE.MeshPhysicalMaterial({ map: tx(TEX.candy, 2.2), roughness: 0.22, clearcoat: 0.8, clearcoatRoughness: 0.08 }),
  gold: metal(0xe0aa50, 0.24), brass: metal(0xb98d4c, 0.3), silver: metal(0xd5d8dc, 0.2), iron: metal(0x3a3a3e, 0.45), copper: metal(0xc27448, 0.26),
  red: lacquer(0x9c141c), darkRed: lacquer(0x5c0d12), green: lacquer(0x164a2a), lightGreen: lacquer(0x3a8a48), blue: lacquer(0x1f3b78),
  cream: std(0xeadfc6, 0.55), white: lacquer(0xe9e3d6, 0.38), black: std(0x141416, 0.42), pink: std(0xe29aa8, 0.5),
  snow: patch(new THREE.MeshStandardMaterial({ color: 0xe9eff8, roughness: 0.82 }), { detail: TEX.d_snow, ds: 2, dc: 0.3, dn: 0.7, snow: true }),
  ice: new THREE.MeshPhysicalMaterial({ color: 0xd9ecff, roughness: 0.04, transparent: true, opacity: 0.55, clearcoat: 1, specularIntensity: 1 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0xe8f2ff, transparent: true, opacity: 0.12, roughness: 0.02, depthWrite: false, clearcoat: 1, clearcoatRoughness: 0.02 }),
  fur: new THREE.MeshStandardMaterial({ color: 0xefe8da, roughness: 1 }),
  velvetRed: cloth(0x7d0a11, { ds: 7, sheen: 1, sc: 0xd8382e, dn: 0.45, dc: 0.5 }), velvetGreen: cloth(0x0f4224, { ds: 7, sheen: 1, sc: 0x4a9c68, dn: 0.45, dc: 0.5 }),
  rug: patch(new THREE.MeshStandardMaterial({ map: TEX.rug, roughness: 1 }), { detail: TEX.d_cloth, ds: [9, 6], dc: 0.6, dn: 0.7 }), rugRound: patch(new THREE.MeshStandardMaterial({ map: TEX.rug_round, normalMap: TEX.rug_round_n, roughness: 1 }), { detail: TEX.d_cloth, ds: 10, dc: 0.4, dn: 0.4 }),
  knit: new THREE.MeshPhysicalMaterial({ map: tx(TEX.knit, 2), normalMap: tx(TEX.knit_n, 2), roughness: 0.95, sheen: 0.4, sheenColor: new THREE.Color(0xffb0a0) }),
  gingerbread: patch(new THREE.MeshStandardMaterial({ map: tx(TEX.ginger, 1.6), normalMap: tx(TEX.ginger_n, 1.6), roughness: 0.82 }), { detail: TEX.d_stone, ds: 4, dc: 0.25, dn: 0.2 }),
  cookie: new THREE.MeshStandardMaterial({ map: TEX.cookie, normalMap: TEX.cookie_n, roughness: 0.78 }), list: patch(new THREE.MeshStandardMaterial({ map: TEX.list, roughness: 0.9, side: THREE.DoubleSide }), { detail: TEX.d_stone, ds: [1, 3], dc: 0.25, dn: 0.12 }),
  globe: new THREE.MeshPhysicalMaterial({ map: TEX.globe, roughness: 0.5, clearcoat: 0.7, clearcoatRoughness: 0.2 }), milk: std(0xf7f5ee, 0.25), book: new THREE.MeshStandardMaterial({ map: TEX.book, roughness: 0.6 }),
  icing: new THREE.MeshStandardMaterial({ map: TEX.icing, transparent: true, alphaTest: 0.5, roughness: 0.45, side: THREE.DoubleSide }), marble: photoMat('ginger', 1, 0.3),
  blob: new THREE.MeshBasicMaterial({ map: TEX.blob, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  leaf: std(0x24592c, 0.7), holly: std(0x173f20, 0.8), berry: new THREE.MeshPhysicalMaterial({ color: 0xa80f18, roughness: 0.2, clearcoat: 1 }), sack: cloth(0x7d5c38, { ds: 5, sheen: 0.2, dn: 1, dc: 0.7 }), felt: cloth(0x1f4a30, { ds: 8, sheen: 0.4 }),
  leather: patch(new THREE.MeshPhysicalMaterial({ color: 0x1c120d, roughness: 0.42, normalMap: tx(TEX.leather_n, 2), clearcoat: 0.25, clearcoatRoughness: 0.4 }), {})
};
const PAPER_MATS = PAPERS.map(t => new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }));
const RIBBONS = [0xd6a64a, 0xa3121c, 0xe8e0d2, 0x1a5530, 0x5b86ad].map(c => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.34, sheen: 1, sheenRoughness: 0.25, sheenColor: new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.5) }));
const glowMat = (color, intensity = 2) => new THREE.MeshStandardMaterial({ color: 0x111111, emissive: color, emissiveIntensity: intensity });
// copia di un materiale che riceve la luce precalcolata
const LM_CLONES = new Map();
function lmClone(m, kind, tex, two, tex2) {
  const k = m.uuid + kind + (tex ? tex.uuid : '') + !!two; if (LM_CLONES.has(k)) return LM_CLONES.get(k);
  const c = m.clone(); c.userData = {}; patch(c, { ...(m.userData.fx || {}), lm: kind, lmTex: tex, lm2: two, lmTex2: tex2 }); LM_CLONES.set(k, c); return c;
}

/* ---------- pelliccia a strati: tante copie sottili della superficie, ognuna con ciuffi più corti ---------- */
const FURS = [];
const FUR_KIND = m => m.userData.fur || (m === MAT.fur ? { len: 0.022, den: 330, grav: 0.35, curl: 0.35 } : null);
function furMat(base, k, lm) {
  const m = new THREE.MeshStandardMaterial({ color: base.color, roughness: 1, vertexColors: base.vertexColors, map: null }); m.userData.isFur = true; if (lm) m.defines = { LM_VERT: '' };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uN: k.u, uFur: { value: new THREE.Vector4(k.len, k.den, k.grav, k.curl) }, uLmGain: G.uLmGain, uTime: G.uTime });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform float uN, uTime; uniform vec4 uFur; varying float vL; varying vec3 vB;
      #ifdef LM_VERT
        attribute vec3 lmv; varying vec3 vLm;
      #endif`).replace('#include <begin_vertex>', `#include <begin_vertex>
      float L = (float(gl_InstanceID) + 1.0) / uN; vL = L; vB = position * uFur.y;
      vec3 cu = sin(position.yzx * 95.0 + 1.3) * uFur.w + sin(position.zxy * 41.0) * uFur.w * 0.7;
      transformed += (normal + cu * L) * uFur.x * L; transformed.y -= uFur.z * uFur.x * L * L;
      #ifdef LM_VERT
        vLm = lmv;
      #endif`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      varying float vL; varying vec3 vB; uniform float uLmGain;
      #ifdef LM_VERT
        varying vec3 vLm;
      #endif
      vec3 h33(vec3 p){ p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }`)
      .replace('#include <map_fragment>', `
      { vec3 id = floor(vB), fr = fract(vB) - 0.5, r = h33(id); float w = length(fwidth(vB)); float d = length(fr - (r - 0.5) * 0.35); float R = 0.62 * (1.0 - vL * (0.72 + 0.5 * r.x)); float far = smoothstep(0.9, 2.2, w);
        if (mix(d, 0.36, far) > R) discard; diffuseColor.rgb *= mix(0.34, 1.12, pow(vL, 0.8)) * (0.86 + 0.28 * r.y); }`);
    if (lm) sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', 'vec3 irradiance = vLm * vLm * 6.0 * uLmGain, iblIrradiance = vec3(0.0), radiance = vec3(0.0), clearcoatRadiance = vec3(0.0), geometryPosition = -vViewPosition, geometryNormal = normal, geometryViewDir = normalize(vViewPosition), geometryClearcoatNormal = vec3(0.0);').replace('#include <lights_fragment_maps>', '');
  };
  m.customProgramCacheKey = () => 'fur' + !!lm; return m;
}
function addFur(mesh, kind, lm = false) {
  const k = { ...kind, u: { value: quality.q.shells } }, mm = furMat(mesh.material, k, lm), I = new THREE.InstancedMesh(mesh.geometry, mm, 24), id = new THREE.Matrix4(); for (let i = 0; i < 24; i++) I.setMatrixAt(i, id);
  const mul = k.k || 1, cnt = Math.max(2, Math.round(quality.q.shells * mul)); I.count = k.u.value = cnt; I.position.copy(mesh.position); I.quaternion.copy(mesh.quaternion); I.scale.copy(mesh.scale); I.raycast = () => {}; I.userData.fur = k; I.userData.noBake = true; I.receiveShadow = false; mesh.parent.add(I); FURS.push(I); mesh.material = mesh.material.clone(); mesh.material.color.multiplyScalar(0.45); mesh.userData.furred = true; return I;
}
// quanti strati servono davvero: tanti da vicino, due o tre da lontano (si aggiorna a ogni fotogramma)
function furLOD(eye) {
  const q = quality.q.shells; for (const I of FURS) { const f = I.userData.fur, e = I.matrixWorld.elements, d = Math.hypot(e[12] - eye.x, e[13] - eye.y, e[14] - eye.z), w = clamp(1.9 / Math.max(d - 0.3, 0.1), 0.12, 1), n = Math.min(24, Math.max(2, Math.round(q * (f.k || 1) * w))); if (I.count !== n) { I.count = n; f.u.value = n; } }
}
const furry = (color, fur) => { const m = std(color, 1); m.userData.fur = { len: 0.02, den: 300, grav: 0.3, curl: 0.3, ...fur }; return m; };
