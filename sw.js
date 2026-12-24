/* Porte Logiche VR senza internet.
   Ogni file viene tenuto con la sua impronta (offline.json, scritto da tools/build.mjs):
   a ogni nuova versione si riscaricano solo i file cambiati, e un file vecchio non
   può mai finire accanto a uno nuovo. */
const CACHE = 'porte-logiche', BASE = new URL('./', self.location).href, LIST = BASE + 'offline.json'; let man = null, job = null;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
const key = (p, h) => `${BASE}${p}?h=${h}`;
async function manifest(fresh) {
  const c = await caches.open(CACHE); if (fresh) try { const r = await fetch(LIST, { cache: 'no-store' }); if (r.ok) { await c.put(LIST, r.clone()); man = await r.json(); return man; } } catch (e) { /* senza rete vale la copia */ }
  if (!man) { const r = await c.match(LIST); man = r ? await r.json() : null; } return man;
}
const hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-1', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 16);
// scarica un file e lo conserva solo se è davvero quello della versione in uso
async function keep(p, h, url) { const r = await fetch(url || BASE + p, { cache: 'no-cache' }); if (r.status !== 200) return [r, false]; const b = await r.clone().arrayBuffer(); if (await hex(b) !== h) return [r, false]; await (await caches.open(CACHE)).put(key(p, h), r.clone()); return [r, true]; }
async function page(req) {
  const c = await caches.open(CACHE); const net = (async () => { const r = await fetch(req, { cache: 'no-cache' }); if (r.ok) { await c.put(BASE, r.clone()); await manifest(true); } return r; })();
  try { return await Promise.race([net, new Promise((_, ko) => setTimeout(() => ko(new Error('rete lenta')), 6000))]); } catch (e) { net.catch(() => {}); return (await c.match(BASE)) || net; }
}
async function asset(req, u, p) {
  const m = await manifest(), h = m && m.files[p], v = u.searchParams.get('v'); if (!h || (v && v !== m.version)) return fetch(req);
  const hit = await (await caches.open(CACHE)).match(key(p, h)); if (hit) return hit; return (await keep(p, h, req.url))[0];
}
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url); if (r.method !== 'GET' || !u.href.startsWith(BASE) || r.headers.has('range')) return; const p = decodeURIComponent(u.href.slice(BASE.length).split(/[?#]/)[0]);
  if (p === '' || p === 'index.html') { if (r.mode === 'navigate') e.respondWith(page(r)); return; } if (p === 'sw.js' || p === 'offline.json') return; e.respondWith(asset(r, u, p));
});
// "scarica tutto": quattro file per volta, dicendo alla pagina a che punto siamo
async function all(tell) {
  const m = await manifest(true); if (!m) throw new Error('elenco non disponibile'); const c = await caches.open(CACHE), L = Object.entries(m.files), good = new Set(L.map(([p, h]) => key(p, h))); for (const k of await c.keys()) if (k.url !== BASE && k.url !== LIST && !good.has(k.url)) await c.delete(k);
  if (!await c.match(BASE)) await c.put(BASE, await fetch(BASE, { cache: 'no-cache' })); let done = 0, bad = 0, i = 0; const one = async () => { while (i < L.length) { const [p, h] = L[i++]; if (!await c.match(key(p, h))) { let ok = false; for (let k = 0; k < 2 && !ok; k++) try { ok = (await keep(p, h, k ? `${BASE}${p}?r=${Date.now()}` : null))[1]; } catch (e) { /* si riprova */ } if (!ok) bad++; } tell({ fatti: ++done, tutti: L.length }); } }; await Promise.all([one(), one(), one(), one()]); return { fatti: done - bad, tutti: L.length, pronto: !bad };
}
self.addEventListener('message', e => {
  const tell = m => e.source && e.source.postMessage({ offline: m });
  if (e.data === 'scarica') { job = job || all(tell).finally(() => { job = null; }); e.waitUntil(job.then(tell, x => tell({ errore: x.message }))); }
  if (e.data === 'stato') e.waitUntil((async () => { const m = await manifest(), c = await caches.open(CACHE), have = new Set((await c.keys()).map(k => k.url)), L = m ? Object.entries(m.files) : []; const n = L.filter(([p, h]) => have.has(key(p, h))).length; tell({ fatti: n, tutti: L.length, pronto: L.length > 0 && n === L.length && have.has(BASE), fermo: true }); })());
});
