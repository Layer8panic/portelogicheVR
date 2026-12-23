#!/usr/bin/env python3
"""Genera le texture del gioco e le comprime in KTX2 (restano compresse anche nella memoria della GPU).
Uso: python3 tools/textures.py tools/foto CARTELLA_AMBIENTCG tools/foto/terre-emerse.json TOKTX assets/tex [nomi]
Le foto di partenza sono di Poly Haven e ambientCG (CC0); il resto è disegnato qui."""
import sys, os, json, math, subprocess, tempfile
import numpy as np, cv2, cairocffi as cairo
PH, ACG, LAND, TOKTX, OUT = sys.argv[1:6]
ONLY = set(sys.argv[6:])
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)

def noise(n, beta, lo=1, hi=None, ax=1.0, ay=1.0, seed=0, w=None):
    """rumore periodico con spettro 1/f^beta (quindi si ripete senza giunture)"""
    w = w or n; r = np.random.default_rng(seed)
    fy = np.fft.fftfreq(n)[:, None] * n * ay; fx = np.fft.rfftfreq(w)[None, :] * w * ax
    f = np.hypot(fx, fy); f[0, 0] = 1; amp = f ** (-beta); amp[f < lo] = 0
    if hi: amp *= np.exp(-(f / hi) ** 2)
    s = np.fft.irfft2(amp * np.exp(2j * np.pi * r.random(f.shape)), s=(n, w)); s -= s.mean(); return (s / s.std()).astype(np.float32)
def u8(a): return np.clip(a, 0, 255).astype(np.uint8)
def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, 1, 0) - np.roll(h, -1, 0)) * k
    l = np.sqrt(dx * dx + dy * dy + 1); return np.stack([-dx / l, -dy / l, 1 / l], -1)
def nimg(n): return u8((n * .5 + .5) * 255)
def save(name, rgb, srgb=True, mode='etc1s', q=200):
    if ONLY and name not in ONLY: return
    """rgb: matrice RGB(A) uint8, riga 0 in alto"""
    im = rgb[::-1]  # il gioco legge la riga 0 in basso
    with tempfile.TemporaryDirectory() as d:
        p = d + '/a.png'; cv2.imwrite(p, cv2.cvtColor(im, cv2.COLOR_RGBA2BGRA if im.shape[2] == 4 else cv2.COLOR_RGB2BGR))
        a = [TOKTX, '--t2', '--genmipmap', '--assign_oetf', 'srgb' if srgb else 'linear', '--assign_primaries', 'bt709' if srgb else 'none', '--threads', '2']
        a += ['--encode', 'etc1s', '--clevel', '2', '--qlevel', str(q)] if mode == 'etc1s' else ['--encode', 'uastc', '--uastc_quality', '1', '--uastc_rdo_l', '1.5', '--zcmp', '18']
        subprocess.run(a + [f'{OUT}/{name}.ktx2', p], check=True)
    print(name, im.shape, os.path.getsize(f'{OUT}/{name}.ktx2') // 1024, 'KB', flush=True)
def photo(f): return cv2.cvtColor(cv2.imread(f), cv2.COLOR_BGR2RGB)
def up(a, n): return cv2.resize(cv2.copyMakeBorder(a, 32, 32, 32, 32, cv2.BORDER_WRAP), None, fx=n / a.shape[1], fy=n / a.shape[0], interpolation=cv2.INTER_LANCZOS4)[32 * n // a.shape[0]:, 32 * n // a.shape[1]:][:n, :n]
def grade(a, sat=1., gain=(1, 1, 1), gamma=1.):
    f = (a / 255.) ** gamma; g = f.mean(-1, keepdims=True); return u8((g + (f - g) * sat) * np.array(gain) * 255)

# ---------------------------------------------------------------- foto (colore + rilievo)
def photoset(name, src, sat=1., gain=(1, 1, 1), gamma=1., strength=1., n=2048):
    d = grade(up(photo(f'{PH}/{src}_diff.jpg'), n), sat, gain, gamma)
    # rilievo fine ricavato dalla foto stessa, sommato a quello originale
    g = cv2.cvtColor(d, cv2.COLOR_RGB2GRAY).astype(np.float32) / 255; g -= cv2.GaussianBlur(g, (0, 0), 24)
    nf = normal(g, 2.2 * strength); no = up(photo(f'{PH}/{src}_nor.jpg'), n).astype(np.float32) / 127.5 - 1
    m = np.stack([no[..., 0] + nf[..., 0] * .6, no[..., 1] + nf[..., 1] * .6, no[..., 2]], -1); m /= np.linalg.norm(m, axis=-1, keepdims=True)
    save(name, d); save(name + '_n', nimg(m)[:, :, :], False, 'uastc') if False else save(name + '_n', cv2.resize(nimg(m), (1024, 1024), interpolation=cv2.INTER_AREA), False, 'uastc')
photoset('parquet', 'herringbone_parquet', .95, (.92, .86, .8), 1.12)
photoset('floor', 'wood_floor_worn', .72, (.86, .8, .74), 1.15)
photoset('oak', 'fine_grained_wood', .62, (1.95, 1.75, 1.5), .98)
photoset('walnut', 'dark_wood', .62, (.82, .84, .86), 1.05)
photoset('brick', 'red_brick_03', .92, (1.08, 1.03, 1.0), 1.0)
photoset('stone', 'rock_wall_08', .85, (1.6, 1.5, 1.4), .95)
photoset('siding', 'weathered_plank_siding', .5, (1.75, .42, .36), .95)

# ---------------------------------------------------------------- dettaglio fine (R = tono, GB = rilievo): si ripete ogni 20-30 cm
def detail(name, h, tone, k):
    n = normal(h, k); save(name, np.dstack([u8(128 + tone * 127), nimg(n)[..., 0], nimg(n)[..., 1]]), False, 'uastc')
N = 1024
g = noise(N, .7, 6, 300, 1, .06, 1); p = noise(N, .4, 40, 420, 1, .1, 2); pores = np.where(p > 1.7, -1., 0)
detail('d_wood', g * .5 + pores * 1.4, np.clip(g * .13 + pores * .22, -.9, .9), .9)
y, x = np.mgrid[0:N, 0:N] / N
c = 96; a = (x * c) % 1 - .5; b = (y * c) % 1 - .5; over = ((np.floor(x * c) + np.floor(y * c)) % 2) == 0
hw = np.where(over, np.sqrt(np.maximum(0, .25 - a * a)) * (1 - b * b), np.sqrt(np.maximum(0, .25 - b * b)) * (1 - a * a)); fz = noise(N, .3, 60, None, 1, 1, 3)
detail('d_cloth', hw * 5 + fz * .25, (hw - hw.mean()) * .9 + fz * .05, .8)
g = noise(N, 1.0, 4, None, 1, 1, 4); detail('d_stone', g, np.clip(g * .11, -.9, .9), 1.6)
g = noise(N, .75, 6, 380, 1, 1, 5); detail('d_snow', g, np.clip(g * .03, -.5, .5), 1.0)
# pelle: pori a celle e grana
pts = rng.random((9000, 2)); im = np.zeros((N, N), np.float32)
for (px, py), s in zip(pts, rng.random(9000)):
    for ox in (0, -1, 1):
        for oy in (0, -1, 1):
            X, Y = (px + ox) * N, (py + oy) * N
            if -9 < X < N + 9 and -9 < Y < N + 9: cv2.circle(im, (int(X * 8), int(Y * 8)), int((1.3 + s * 1.7) * 8), -.5 - s * .5, -1, cv2.LINE_AA, 3)
im = cv2.GaussianBlur(im, (0, 0), 1.1, borderType=cv2.BORDER_WRAP if False else cv2.BORDER_REFLECT); g = noise(N, 1.1, 5, None, 1, 1, 6)
detail('d_skin', im * 2.4 + g * .35, np.clip(im * .1 + noise(N, 1.5, 2, 40, 1, 1, 8) * .09, -.9, .9), 1.1)

# ---------------------------------------------------------------- cuoio, velluto, marmo, metallo (ambientCG)
def acg(d, m): return photo(f'{ACG}/[2K]{d}/{m}.jpg')
l = acg('Leather05', 'Leather05_nrm').astype(np.float32); l[..., 1] = 255 - l[..., 1]; save('leather_n', cv2.resize(u8(l), (1024, 1024), interpolation=cv2.INTER_AREA), False, 'uastc')
m = acg('Metal08', 'Metal08_rgh'); save('metal_r', cv2.resize(m, (1024, 1024), interpolation=cv2.INTER_AREA), False)
save('marble', cv2.resize(acg('Marble01', 'Marble01_col'), (1024, 1024), interpolation=cv2.INTER_AREA))

# ---------------------------------------------------------------- disegni vettoriali (cairo)
def surf(w, h, draw, bg=None):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h); c = cairo.Context(s)
    if bg: c.set_source_rgb(*bg); c.paint()
    draw(c); s.flush(); a = np.frombuffer(s.get_data(), np.uint8).reshape(h, w, 4).copy()
    al = a[..., 3:4].astype(np.float32); rgb = np.where(al > 0, a[..., :3] * 255. / np.maximum(al, 1), 0)
    return np.dstack([u8(rgb[..., ::-1]), a[..., 3]])
# carta da parati damascata: maschera del motivo
S = 2048
def damask(c):
    c.set_source_rgb(1, 1, 1)
    def motif(cx, cy, s):
        c.save(); c.translate(cx, cy); c.scale(s, s)
        for m in (1, -1):
            c.save(); c.scale(m, 1)
            for (r0, l0, a0, y0) in ((.10, .34, -1.45, -.1), (.09, .32, -1.0, .0), (.08, .28, -.55, .08), (.07, .22, -.1, .14), (.06, .17, .4, .19)):
                c.save(); c.translate(.015, y0); c.rotate(a0); c.move_to(0, 0); c.curve_to(l0 * .3, -r0, l0 * .8, -r0 * .9, l0, 0); c.curve_to(l0 * .75, r0 * .25, l0 * .35, r0 * .5, 0, 0); c.fill(); c.restore()
            c.set_line_width(.012); c.move_to(.03, .2); c.curve_to(.3, .26, .4, .06, .3, -.05); c.curve_to(.24, -.1, .18, -.03, .23, .02); c.stroke()
            c.arc(.4, -.2, .018, 0, 7); c.fill(); c.arc(.36, -.27, .013, 0, 7); c.fill()
            c.restore()
        c.move_to(0, -.46); c.curve_to(.09, -.36, .07, -.2, 0, -.12); c.curve_to(-.07, -.2, -.09, -.36, 0, -.46); c.fill()
        c.arc(0, .27, .03, 0, 7); c.fill(); c.arc(0, .35, .02, 0, 7); c.fill(); c.arc(0, .41, .012, 0, 7); c.fill(); c.restore()
    for i in range(-1, 5):
        for j in range(-1, 5): motif((i + .5 * (j % 2)) * S / 4 + S / 8, j * S / 4 + S / 8, S / 4 * .98)
dm = surf(S, S, damask)[..., 3].astype(np.float32) / 255
fib = noise(S, .5, 20, 700, 1, .15, 11); mot = noise(S, 1.6, 1, 14, 1, 1, 12)
base = np.array([34, 62, 48.])[None, None] * (1 + fib[..., None] * .045 + mot[..., None] * .035); gold = np.array([176, 142, 82.])[None, None] * (1 + fib[..., None] * .06 + mot[..., None] * .05)
save('wallpaper', u8(base * (1 - dm[..., None]) + gold * dm[..., None]))
save('wallpaper_n', cv2.resize(nimg(normal(cv2.GaussianBlur(dm, (0, 0), 1.6) * 1.6 + fib * .1, .7)), (1024, 1024), interpolation=cv2.INTER_AREA), False, 'uastc')
# tappeto persiano (disegno originale)
def rug(c, W=2048, H=1408):
    R = (.36, .035, .045); D = (.05, .07, .15); I = (.78, .68, .5); G = (.62, .42, .16); V = (.10, .2, .14)
    def rect(m, col): c.set_source_rgb(*col); c.rectangle(m, m, W - 2 * m, H - 2 * m); c.fill()
    for m, col in ((0, D), (26, I), (40, R), (56, D), (210, I), (224, G), (240, D), (254, R)): rect(m, col)
    def flower(x, y, r, a, b, n=8):
        c.set_source_rgb(*a)
        for k in range(n): t = k / n * math.tau; c.arc(x + math.cos(t) * r * .62, y + math.sin(t) * r * .62, r * .36, 0, 7); c.fill()
        c.set_source_rgb(*b); c.arc(x, y, r * .42, 0, 7); c.fill(); c.set_source_rgb(*a); c.arc(x, y, r * .16, 0, 7); c.fill()
    def leaf(x, y, l, t, col): c.save(); c.translate(x, y); c.rotate(t); c.set_source_rgb(*col); c.move_to(0, 0); c.curve_to(l * .3, -l * .28, l * .8, -l * .2, l, 0); c.curve_to(l * .8, l * .2, l * .3, l * .28, 0, 0); c.fill(); c.restore()
    nx, ny = 14, 9
    for i in range(nx + 1):
        for yy in (133, H - 133): x = 133 + i * (W - 266) / nx; flower(x, yy, 44 if i % 2 else 34, I if i % 2 else G, R)
        if i < nx:
            for yy in (133, H - 133): x = 133 + (i + .5) * (W - 266) / nx; leaf(x, yy, 30, .8, V); leaf(x, yy, 30, .8 + math.pi, V)
    for j in range(1, ny):
        for xx in (133, W - 133): y = 133 + j * (H - 266) / ny; flower(xx, y, 44 if j % 2 else 34, I if j % 2 else G, R)
    # campo: tralci simmetrici
    r = np.random.default_rng(4)
    for k in range(120):
        x, y = r.uniform(300, W / 2), r.uniform(300, H / 2)
        if ((x - W / 2) / 480) ** 2 + ((y - H / 2) / 330) ** 2 < 1: continue
        s, col, t = r.uniform(12, 25), [I, G, D, V][r.integers(4)], r.uniform(0, 6.3); f = r.random() < .5
        for sx in (1, -1):
            for sy in (1, -1):
                X = x if sx > 0 else W - x; Y = y if sy > 0 else H - y
                if f: flower(X, Y, s, col, R if col != R else I, 6)
                else: leaf(X, Y, s * 1.8, math.atan2(math.sin(t) * sy, math.cos(t) * sx), col)
    # medaglione
    for a, b, col in ((470, 320, D), (450, 303, I), (438, 292, R), (330, 215, G), (318, 205, D)):
        c.set_source_rgb(*col); n = 16
        for k in range(361): t = k / 360 * math.tau; q = 1 + .055 * abs(math.cos(t * n / 2)); (c.line_to if k else c.move_to)(W / 2 + math.cos(t) * a * q, H / 2 + math.sin(t) * b * q)
        c.fill()
    for k in range(16): t = k / 16 * math.tau; flower(W / 2 + math.cos(t) * 385, H / 2 + math.sin(t) * 252, 28, I if k % 2 else G, D)
    for k in range(12): t = k / 12 * math.tau; leaf(W / 2 + math.cos(t) * 90, H / 2 + math.sin(t) * 60, 130, math.atan2(math.sin(t) * .66, math.cos(t)), I if k % 2 else R)
    flower(W / 2, H / 2, 74, G, R, 12)
rg = surf(2048, 1408, rug)[..., :3].astype(np.float32); yy, xx = np.mgrid[0:1408, 0:2048]
kn = (np.sin(xx * math.pi / 3) * np.sin(yy * math.pi / 3)) * .07 + rng.normal(0, .05, (1408, 2048)); st = cv2.GaussianBlur(rng.normal(0, 1, (1408, 1)), (1, 41), 0) * .25
save('rug', u8(cv2.GaussianBlur(rg, (0, 0), 1.1) * (1 + kn + st)[..., None] * .95))
# tappeto tondo intrecciato
n = 2048; Y, X = (np.mgrid[0:n, 0:n] + .5) / n * 2 - 1; r = np.hypot(X, Y); t = np.arctan2(Y, X); ring = r * 26; k = np.floor(ring).astype(int); f = ring - k
pal = np.array([[118, 20, 24], [205, 186, 150], [38, 74, 48], [205, 186, 150], [118, 20, 24], [150, 104, 48]], np.float32); cid = (k // 2 * 7 + k % 2 * 3) % 6
ph = t * (k + 1) * 6 + k; br = np.sin(np.pi * f) ** .6 * (.72 + .28 * np.abs(np.sin(ph + f * 2.4))); col = pal[cid] * (br * (1 + rng.normal(0, .07, r.shape)))[..., None]; save('rug_round', u8(col))
save('rug_round_n', cv2.resize(nimg(normal(cv2.GaussianBlur(br.astype(np.float32), (0, 0), 1.2), 2.6)), (1024, 1024), interpolation=cv2.INTER_AREA), False, 'uastc')
# maglia a punto calza (rosso/panna)
n = 1024; Y, X = (np.mgrid[0:n, 0:n] + .5) / n; cx = (X * 20) % 1; s = np.where(cx < .5, cx, 1 - cx) * 2; v = (Y * 26 + s * .55) % 1
hh = np.sin(np.pi * np.clip(v, 0, 1)) ** .7 * np.sin(np.pi * np.clip(s * .9 + .05, 0, 1)) ** .5; row = np.floor(Y * 26 + s * .55).astype(int) % 26; cl = np.where(np.isin(row, [5, 6, 7, 18, 19, 20])[..., None], [226, 214, 192], [140, 18, 24]).astype(np.float32)
save('knit', u8(cl * (.42 + .62 * hh)[..., None] * (1 + noise(n, .2, 80, None, 1, 1, 21) * .05)[..., None])); save('knit_n', nimg(normal(hh.astype(np.float32) + noise(n, .3, 60, None, 1, .3, 22) * .05, 2.6)), False, 'uastc')

# ---------------------------------------------------------------- rametto d'abete (colore + trasparenza, con e senza neve)
def branch(snow):
    W = 1024; r = np.random.default_rng(3)
    def d(c):
        c.set_line_cap(cairo.LINE_CAP_ROUND)
        def needle(x, y, a, l, w, col): c.set_source_rgb(*col); c.set_line_width(w); c.move_to(x, y); c.curve_to(x + math.cos(a) * l * .5, y + math.sin(a) * l * .5, x + math.cos(a + .06) * l * .8, y + math.sin(a + .06) * l * .8, x + math.cos(a + .12) * l, y + math.sin(a + .12) * l); c.stroke()
        def twig(x0, y0, a, L, w):
            n = int(L / 3.1)
            c.set_source_rgb(.24, .15, .09); c.set_line_width(w); c.move_to(x0, y0); c.line_to(x0 + math.cos(a) * L, y0 + math.sin(a) * L); c.stroke()
            for lay in range(3):
                for k in range(n):
                    u = (k + r.random()) / n; x, y = x0 + math.cos(a) * L * u, y0 + math.sin(a) * L * u
                    for s in (1, -1):
                        g = r.uniform(.55, 1.1) * (.55 + .28 * lay); col = (.10 * g, .235 * g, .115 * g) if r.random() > .1 else (.17 * g, .28 * g, .10 * g)
                        needle(x, y, a + s * r.uniform(.35, 1.05) * (1 - .25 * u), r.uniform(26, 44) * (1 - .35 * u), r.uniform(1.9, 3.1), col)
        twig(512, 1015, -math.pi / 2, 900, 9)
        for k in range(9):
            u = k / 9; y = 930 - u * 740; L = 440 * (1 - u) ** .75 + 70
            for s in (1, -1):
                a = -math.pi / 2 + s * (1.02 - .25 * u + r.uniform(-.07, .07)); twig(512, y + s * 14, a, L, 5)
                if L > 190: twig(512 + math.cos(a) * L * .45, y + s * 14 + math.sin(a) * L * .45, a - s * .62, L * .42, 3.5)
        if snow:
            for k in range(900):
                u = r.random(); y = 960 - u * 850; hw = 330 * (1 - u) ** .8 + 20; x = 512 + r.normal(0, .42) * hw; q = r.uniform(.8, 1); c.set_source_rgba(.86 * q, .9 * q, .97 * q, r.uniform(.5, .95)); c.arc(x, y - abs(x - 512) * .35, r.uniform(3, 15) * (1 - .5 * u), 0, 7); c.fill()
    return surf(W, W, d)
for nm, s in (('branch', 0), ('branch_snow', 1)):
    b = branch(s); al = b[..., 3:].astype(np.float32) / 255; c = b[..., :3].astype(np.float32); acc, w = c * al, al.copy()  # colore esteso oltre il bordo: niente aloni scuri nelle mipmap
    for q in (3, 9, 30): bl = cv2.GaussianBlur(acc, (0, 0), q); bw = cv2.GaussianBlur(w, (0, 0), q)[..., None]; c = np.where(al > .02, c, np.where(bw > 1e-3, bl / np.maximum(bw, 1e-3), c)) if q == 30 else c
    save(nm, np.dstack([u8(c), u8(al[..., 0] * 255)]))

# ---------------------------------------------------------------- iride, biscotto, pan di zenzero, mappamondo, dorsi dei libri
n = 512; Y, X = (np.mgrid[0:n, 0:n] + .5) / n * 2 - 1; r = np.hypot(X, Y); t = np.arctan2(Y, X); fb = np.zeros((n, n))
for q in range(1, 9): fb += np.sin(t * (17 * q % 97 + 9) + q * 2.1 + np.sin(r * 9 + q) * .9) / (1 + q * .25)
fb /= 4; i = .55 + .3 * fb * np.clip((r - .3) * 3, 0, 1) + .35 * np.exp(-((r - .46) / .1) ** 2); i *= 1 - .8 * np.clip((r - .8) / .17, 0, 1); i *= np.clip((r - .3) / .05, 0, 1); save('iris', np.repeat(u8(i * 255)[..., None], 3, 2))
n = 1024; Y, X = (np.mgrid[0:n, 0:n] + .5) / n * 2 - 1; r = np.hypot(X, Y); cr = noise(n, 1.2, 4, None, 1, 1, 31); rd = -np.abs(noise(n, 1.0, 5, 60, 1, 1, 32)); crack = np.exp(-(rd / .045) ** 2)
h = cr * .28 - crack * .5; ck = np.array([196, 134, 72.]) * (1 + cr[..., None] * .1 - crack[..., None] * .28) * (1.05 - .45 * np.clip(r - .55, 0, 1)[..., None] ** 1.2 * 1.5); q = np.random.default_rng(5)
for k in range(17):
    a, d = q.uniform(0, 6.28), math.sqrt(q.random()) * .8; e = (X - math.cos(a) * d) ** 2 + (Y - math.sin(a) * d) ** 2; sz = q.uniform(.075, .12); m = np.clip(1.5 - e / sz ** 2 + cr * .12, 0, 1)[..., None]; m = np.clip(m * 3, 0, 1); ck = ck * (1 - m) + np.array([46, 24, 15.]) * (1 + .5 * np.clip(1 - e / sz ** 2, 0, 1)[..., None]) * m; h += np.clip(1 - e / sz ** 2, 0, 1) * 1.2
save('cookie', u8(ck)); save('cookie_n', nimg(normal(h.astype(np.float32), 2.2)), False, 'uastc')
c1 = noise(n, 1.1, 3, None, 1, 1, 41); c2 = noise(n, .5, 50, None, 1, 1, 42); save('ginger', u8(np.array([132, 74, 36.]) * (1 + c1 * .1 + c2 * .07)[..., None])); save('ginger_n', nimg(normal(c1 * .4 + c2 * .25, 1.6)), False, 'uastc')
W, H = 2048, 1024; land = json.load(open(LAND))
def world(c):
    c.set_source_rgb(1, 1, 1); c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD)
    for poly in land:
        for ringp in poly:
            for k, (lo, la) in enumerate(ringp): (c.line_to if k else c.move_to)((lo + 180) / 360 * W, (90 - la) / 180 * H)
            c.close_path()
        c.fill()
lm = surf(W, H, world)[..., 3].astype(np.float32) / 255; sh = cv2.GaussianBlur(lm, (0, 0), 9); pn = noise(H, 1.4, 2, None, .5, 1, 51, W)
sea = np.array([92, 112, 104.]); la = np.array([186, 150, 92.]); g = sea * (1 + pn * .06 + sh * .35)[..., None] * (1 - lm[..., None]) + la * (1 + pn * .1 - (1 - sh) * .35)[..., None] * lm[..., None]
ed = cv2.Canny(u8(lm * 255), 60, 160).astype(np.float32) / 255; g *= (1 - .55 * cv2.GaussianBlur(ed, (0, 0), .8) * 1.6).clip(0, 1)[..., None]
for k in range(24): g[:, max(0, k * W // 24 - 1):k * W // 24 + 1] *= .8
for k in range(1, 12): g[k * H // 12 - 1:k * H // 12 + 1] *= .8
save('globe', u8(g))
n = 512; Y, X = (np.mgrid[0:n, 0:n] + .5) / n; lt = 1 + noise(n, .9, 6, None, 1, 1, 61) * .09; b = np.repeat((190 * lt * (1 - .35 * (2 * X - 1) ** 4))[..., None], 3, 2)
for y0, h0 in ((.06, .012), (.09, .005), (.2, .008), (.46, .008), (.8, .008), (.91, .005), (.94, .012)): m = np.exp(-((Y - y0) / h0) ** 4)[..., None]; b = b * (1 - m) + np.array([255, 214, 128.]) * m * lt[..., None]
for y0 in np.linspace(.24, .42, 5): m = (np.abs(Y - y0) < .012) * (np.abs(X - .5) < .28 * (1 - abs(y0 - .33) * 3)); b = np.where(m[..., None], [250, 208, 120], b)
save('book', u8(b))
