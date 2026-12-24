// Avvio: tutto il gioco sta in un solo modulo (vedi tools/build.mjs).
// Gli script di src/ condividono questo ambito, nell'ordine di load-order.txt.
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { MeshoptSimplifier } from 'meshoptimizer/simplifier';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const VERSION = '8.1.0';

const progress = u => { const b = document.querySelector("#progress i"), l = document.getElementById("loading"); if (b) b.style.width = u * 100 + "%"; if (l) l.textContent = `Preparo il Polo Nord… ${Math.round(u * 100)}%`; };
/*__GIOCO__*/
