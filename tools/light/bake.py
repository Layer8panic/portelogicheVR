#!/usr/bin/env python3
"""Calcola la luce fissa. Uso: python3 tools/light/bake.py CARTELLA_ESPORTATA TOKTX [qualità]
La cartella contiene, per ogni ambiente, geometria e punti esportati dal gioco (vedi tools/light/export.js)."""
import sys, json, os, struct, subprocess, zlib
import numpy as np, cv2
D, TOKTX = sys.argv[1:3]; Q = float(sys.argv[3]) if len(sys.argv) > 3 else 1
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '../..'); exe = D + '/tracer'
subprocess.run(['gcc', '-O3', '-march=native', '-ffast-math', '-pthread', here + '/tracer.c', '-lm', '-o', exe], check=True, stderr=subprocess.DEVNULL)
SCENE = {}
def trace(a, P, sd, si):
    a = SCENE.get('n', a)
    with open(f'{D}/p.bin', 'wb') as f: f.write(struct.pack('i', len(P))); f.write(P.astype('<f4').tobytes())
    subprocess.run([exe, f'{D}/{a}.scene', f'{D}/p.bin', f'{D}/o.bin', str(max(sd and 1, int(sd * Q))), str(max(si and 1, int(si * Q)))], check=True); return np.fromfile(f'{D}/o.bin', '<f4').reshape(-1, 4)
head, blob = {}, b''
for a, nome, scena in (('home', 'home', 'home'), ('factory', 'factory', 'factory'), ('factory', 'albero', 'factory2')):
    SCENE['n'] = scena
    M = json.load(open(f'{D}/{a}.json')); S = M['size']; img = np.zeros((S, S, 3), np.float32); wt = np.zeros((S, S), np.float32)
    for p in M['planes']:
        m = np.array(p['m']).reshape(4, 4).T; w, h = p['PW'], p['PH']; n = m[:3, 2] / np.linalg.norm(m[:3, 2])
        def grid(gw, gh, pad):
            u = (np.arange(-pad, gw + pad) + .5) / gw; v = (np.arange(-pad, gh + pad) + .5) / gh; U, V = np.meshgrid(u.clip(.001, .999), v.clip(.001, .999)); X = p['x0'] + U * p['w']; Y = p['y0'] + V * p['h']
            Z = np.zeros_like(X); N0 = np.broadcast_to(n, (*X.shape, 3))
            if p.get('hf'):  # terreno mosso: quota e pendenza vere
                hf = np.array(p['hf'], np.float32).reshape(121, 181); Z = cv2.remap(hf, (U.clip(0, 1) * 180).astype(np.float32), (V.clip(0, 1) * 120).astype(np.float32), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); dy, dx = np.gradient(Z, p['h'] / gh, p['w'] / gw); L = np.stack([-dx, -dy, np.ones_like(dx)], -1); L /= np.linalg.norm(L, axis=-1, keepdims=True); N0 = L @ (m[:3, :3] / np.linalg.norm(m[:3, 2])).T; Z = Z + .03
            W = np.stack([X, Y, Z, np.ones_like(X)], -1) @ m.T; return np.concatenate([W[..., :3], N0], -1).reshape(-1, 6), U.shape
        P, sh = grid(w, h, 0); d = trace(a, P, 40, 0)[:, :3].reshape(*sh, 3)
        k = 5; gw, gh = max(4, w // k), max(4, h // k); P, sh = grid(gw, gh, 0); o = trace(a, P, 0, 420).reshape(*sh, 4); g = o[..., :3].copy(); bad = o[..., 3] > .3  # punti finiti dentro un mobile: si riempiono con i vicini
        g[bad] = 0; ww = (~bad).astype(np.float32)
        for s in (1, 2, 4, 8): gb = cv2.GaussianBlur(g, (0, 0), s); wb = cv2.GaussianBlur(ww, (0, 0), s); fill = (ww < .5) & (wb > .02); g[fill] = gb[fill] / wb[fill][:, None]; ww[fill] = 1
        lg = np.log(g + .01); lg = cv2.bilateralFilter(lg, 7, .35, 2.0); g = np.exp(lg) - .01
        d = cv2.bilateralFilter(np.sqrt(d), 5, .06, 1.4) ** 2; full = d + cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC).clip(0)
        y, x = p['Y'], p['X']; img[y:y + h, x:x + w] = full; wt[y:y + h, x:x + w] = 1; print(a, p['name'], w, h, 'media', full.mean((0, 1)).round(2), flush=True)
    for s in (1, 2): b = cv2.GaussianBlur(img, (0, 0), s); wb = cv2.GaussianBlur(wt, (0, 0), s); f = (wt < .5) & (wb > .01); img[f] = b[f] / wb[f][:, None]; wt[f] = 1
    e = np.sqrt((img / 6).clip(0, 1)); e = (e * 255 + np.random.default_rng(1).uniform(-.5, .5, e.shape)).clip(0, 255).round().astype(np.uint8)
    cv2.imwrite(f'{D}/{nome}.png', e[..., ::-1]); subprocess.run([TOKTX, '--t2', '--genmipmap', '--assign_oetf', 'linear', '--assign_primaries', 'none', '--encode', 'uastc', '--uastc_quality', '2', '--zcmp', '19', f'{root}/assets/light/{nome}.ktx2', f'{D}/{nome}.png'], check=True)
    P = np.fromfile(f'{D}/{a}.points', '<f4').reshape(-1, 6); o = trace(a, P, 24, 360); E = o[:, :3].copy(); bad = o[:, 3] > .35; idx = np.fromfile(f'{D}/{a}.index', '<u4').reshape(-1, 3)
    # vertici nascosti dentro altri oggetti: prendono la luce dei vicini visibili
    key = np.unique((P[:, :3] * 2000).round().astype(np.int64), axis=0, return_inverse=True)[1].reshape(-1)
    for it in range(6):
        ok = ~bad; acc = np.zeros_like(E); cnt = np.zeros(len(E))
        for i, j in ((0, 1), (1, 2), (2, 0)):
            for s, t in ((i, j), (j, i)): src, dst = idx[:, s], idx[:, t]; g = ok[src]; np.add.at(acc, dst[g], E[src[g]]); np.add.at(cnt, dst[g], 1)
        f = bad & (cnt > 0); E[f] = acc[f] / cnt[f][:, None]; bad[f] = False
        if not f.any(): break
    q = np.zeros((len(E), 4), np.uint8); q[:, :3] = (np.sqrt((E / 6).clip(0, 1)) * 255).round(); (head.__setitem__(a, {'n': M['counts'], 'off': len(blob)}) if nome == a else head[a].__setitem__('off2', len(blob))); blob += q.tobytes(); print(a, 'vertici', len(E), 'media', E.mean(0).round(2), 'coperti', int(bad.sum()))
h = json.dumps(head, separators=(',', ':')).encode(); open(f'{root}/assets/light/luce.bin', 'wb').write(zlib.compress(struct.pack('<I', len(h)) + h + blob, 9))
