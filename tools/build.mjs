// Costruisce app/app.js: unisce gli script di src/ (stesso ordine di load-order.txt),
// three.js e cannon-es in un solo file, così il gioco non dipende da nessun CDN.
//   npm install && npm run build        (versione finale, compressa)
//   node tools/build.mjs --dev out.js   (versione di prova, leggibile e ispezionabile)
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const root = path.resolve(import.meta.dirname, '..'), dev = process.argv.includes('--dev');
const out = dev ? path.resolve(process.argv[process.argv.indexOf('--dev') + 1] || 'app/app.dev.js') : path.join(root, 'app/app.js');
const list = readFileSync(path.join(root, 'src/load-order.txt'), 'utf8').split('\n').map(s => s.trim()).filter(Boolean);
const code = list.map(f => `// ---- ${f}\n` + readFileSync(path.join(root, 'src', f), 'utf8').replace(/^'use strict';\s*/, '')).join('\n');
const entry = path.join(root, 'src/.entry.mjs');
writeFileSync(entry, readFileSync(path.join(root, 'src/boot.js'), 'utf8').replace('/*__GIOCO__*/', () => code + (dev ? '\nwindow.THREE = THREE; window.__ev = s => eval(s);' : '')));
mkdirSync(path.dirname(out), { recursive: true });
const r = await build({ entryPoints: [entry], bundle: true, format: 'esm', target: 'es2022', minify: !dev, outfile: out, legalComments: 'none', logLevel: 'warning', metafile: true, nodePaths: (process.env.NODE_PATH || '').split(':').filter(Boolean),
  banner: { js: '/* Porte Logiche VR. Librerie incluse: three.js, cannon-es e meshoptimizer (licenza MIT). */' } });
rmSync(entry);
if (!dev) { const rq = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + '/x.js' : import.meta.url), b = path.join(path.dirname(rq.resolve('three')), '../examples/jsm/libs/basis/'); mkdirSync(path.join(root, 'app/basis'), { recursive: true }); for (const f of ['basis_transcoder.js', 'basis_transcoder.wasm']) copyFileSync(b + f, path.join(root, 'app/basis', f)); }
// elenco dei file con la loro impronta: serve a sw.js per giocare senza internet
if (!dev) { const { createHash } = await import('node:crypto'), { readdirSync } = await import('node:fs'), files = {}; for (const d of ['app', 'assets', 'css']) for (const f of readdirSync(path.join(root, d), { recursive: true, withFileTypes: true })) { const p = path.relative(root, path.join(f.parentPath, f.name)); if (f.isFile() && !/app\.dev\.js$|\.md$/.test(p)) files[p.split(path.sep).join('/')] = createHash('sha1').update(readFileSync(path.join(root, p))).digest('hex').slice(0, 16); } writeFileSync(path.join(root, 'offline.json'), JSON.stringify({ version: JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')).version, files })); }
console.log(out, (Object.values(r.metafile.outputs)[0].bytes / 1024 | 0) + ' KB');
