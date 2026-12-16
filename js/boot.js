// Avvio: carica three.js e cannon-es come moduli ES dal CDN, li rende globali
// e poi esegue in ordine gli script del gioco (vedi js/load-order.txt).
import * as THREE from 'three';
import * as CANNON from 'cannon-es';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { XRHandModelFactory } from 'three/addons/webxr/XRHandModelFactory.js';
import { XRControllerModelFactory } from 'three/addons/webxr/XRControllerModelFactory.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';

Object.assign(window, { THREE, CANNON, OrbitControls, XRHandModelFactory, XRControllerModelFactory, RoomEnvironment, mergeGeometries, RoundedBoxGeometry, GLTFLoader, RGBELoader });

const VERSION = '4.1.0';
const bar = document.querySelector('#progress i'), label = document.getElementById('loading');
const loadScript = src => new Promise((ok, ko) => {
  const s = document.createElement('script'); s.src = src + '?v=' + VERSION; s.async = false;
  s.onload = ok; s.onerror = () => ko(new Error('Impossibile caricare ' + src)); document.head.appendChild(s);
});
const list = (await (await fetch('js/load-order.txt?v=' + VERSION)).text()).split('\n').map(s => s.trim()).filter(Boolean);
for (let i = 0; i < list.length; i++) {
  if (label) label.textContent = `Preparo il Polo Nord… ${Math.round(i / list.length * 100)}%`;
  if (bar) bar.style.width = (i / list.length * 100) + '%';
  await loadScript('js/' + list[i]);
}
if (bar) bar.style.width = '100%';
