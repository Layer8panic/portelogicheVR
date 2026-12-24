#!/usr/bin/env python3
"""Effetti sonori del gioco. Tre provenienze: registrazioni vere della Versilian Community Sample Library (CC0),
strumenti suonati dall'orchestra (orchestra.py) e suoni costruiti qui con un piccolo modello fisico.
Le voci degli elfi in lontananza sono di Kokoro (Apache 2.0). Ogni file esce con lo stesso volume percepito
(vedi LIV): così nel codice il numero di synth.play dice davvero quanto si sente.
Uso: python3 tools/suoni.py CARTELLA_TEMP MuseScore_General_Full.sf3 CARTELLA_VCSL kokoro.onnx voices.bin [nome ...]"""
from orchestra import *
VC = sys.argv[3]; KO = sys.argv[4:6]; ONLY = sys.argv[6:]; os.makedirs(A + 'sfx', exist_ok=True); rg = np.random.default_rng(12)
def want(*n): return not ONLY or any(x in ONLY for x in n)
tt = lambda d: np.arange(int(d * SR)) / SR
nz = lambda n: rg.standard_normal(n)
def lp(x, fc, o=2): return sosfilt(butter(o, min(fc, SR * .45), 'low', fs=SR, output='sos'), x)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x)
def bp(x, a, b, o=2): return sosfilt(butter(o, [a, min(b, SR * .45)], 'band', fs=SR, output='sos'), x)
def env(n, *pts):
    """inviluppo a spezzata: (secondi, valore) ..."""
    return np.interp(np.arange(n) / SR, [q[0] for q in pts], [q[1] for q in pts])
def put(b, t, x, g=1.0):
    i = max(0, int(t * SR)); n = min(len(b) - i, len(x)); b[i:i + n] += x[:n] * g
def rate(x, r): return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)
def smp(f, t0=0, t1=None, r=1.0, fade=.03):
    """un campione vero: mono, portato a picco 1, tagliato e accordato"""
    x, sr = sf.read(f'{VC}/{f}', always_2d=True); x = x.mean(1); x = rate(x, r * sr / SR) if r * sr / SR != 1 else x; x = x[int(t0 * SR / r):int(t1 * SR / r) if t1 else None].copy(); n = int(fade * SR); x[-n:] *= np.linspace(1, 0, n); return x / (np.abs(x).max() + 1e-9)
ID = 'Idiophones/Struck Idiophones/'
def sala(x, sec=1.6, wet=.35, tail=None):
    r = fftconvolve(x, (IR.get(('m', sec)) if ('m', sec) in IR else IR.setdefault(('m', sec), hall(sec, .6)[:, 0]))); y = np.zeros(len(r)); y[:len(x)] = x; y += r * wet; return y[:int(tail * SR)] if tail else y
def forte(x):
    """volume percepito: filtro K e il decimo di secondo più forte"""
    y = hp(x, 60); y = y + .58 * hp(y, 1700, 1); k = int(.1 * SR); y = np.pad(y, (0, max(0, k - len(y)))); c = np.cumsum(np.r_[0, y ** 2]); return 10 * np.log10(((c[k:] - c[:-k]) / k).max() + 1e-12)
LIV = -17.0; LOG = []
def save(name, a, liv=0, br='96k', fade=.02, stereo=False):
    a = np.asarray(a, np.float64)
    if not stereo and a.ndim == 2: a = a.mean(1)
    m = a.mean(1) if a.ndim == 2 else a; a = a * 10 ** ((LIV + liv - forte(m)) / 20); n = min(int(fade * SR), len(a) // 2); a[-n:] = (a[-n:].T * np.linspace(1, 0, n)).T if fade else a[-n:]
    k = .89; w = np.abs(a) > k * .8; a = np.where(w, np.sign(a) * (k * .8 + k * .2 * np.tanh((np.abs(a) - k * .8) / (k * .2))), a)  # i picchi si arrotondano, non si tagliano
    sf.write(f'{T}/x.wav', a, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{T}/x.wav', '-ar', str(SR), '-b:a', br, f'{A}sfx/{name}.mp3'], check=True); print(f'{name:<14}{len(a) / SR:6.2f} s  forte {forte(a.mean(1) if a.ndim == 2 else a):6.1f}  picco {np.abs(a).max():.2f}', flush=True)
def giro(x, d):
    """anello senza stacchi: quello che esce in fondo rientra all'inizio"""
    n = int(d * SR); y = x[:n].copy(); r = x[n:]
    while len(r): k = min(n, len(r)); y[:k] += r[:k]; r = r[k:]
    return y
def cuci(x, d=.4): n = int(d * SR); w = np.linspace(0, 1, n); y = x[:-n].copy(); y[:n] = x[:n] * w ** .5 + x[-n:] * (1 - w) ** .5; return y
def orch(bpm, notes, dur, sec=1.8):
    s = Song(bpm, 4); s.r.gauss = lambda a, b: 0; s.ev = [(i, t, d, n if isinstance(n, int) else p(n), int(v)) for i, t, d, n, v in notes]; a = render(s, 'fx', sec=sec); n = int(dur * SR); a = np.pad(a, ((0, max(0, n - len(a))), (0, 0)))[:n]; f = min(n, int(.35 * SR)); a[-f:] *= np.linspace(1, 0, f)[:, None] ** 1.5; return a.mean(1)
def tr(notes, k): return [(i, t, d, (n if isinstance(n, int) else p(n)) + k, v) for i, t, d, n, v in notes]

# ---------- mangiare e bere
def frattura(dur, N, lo, hi, tau=(.0005, .0035), piu=1.5):
    """un biscotto che si spezza: tante piccole rotture, ognuna fa risuonare un istante la briciola"""
    b = np.zeros(int((dur + .06) * SR))
    for _ in range(N):
        t = dur * rg.random() ** piu; a = np.exp(rg.normal(0, .85)) * (1 - t / dur) ** .6; f = np.exp(rg.uniform(np.log(lo), np.log(hi))); d = rg.uniform(*tau); q = tt(7 * d + .0005); put(b, t, (np.sin(2 * np.pi * f * q + rg.uniform(0, 6)) + .5 * nz(len(q))) * np.exp(-q / d), a)
    return b
if want('crunch'):
    for k in range(4):
        b = np.zeros(int(1.12 * SR)); q = tt(.12); put(b, .0, frattura(.13, 130, 1100, 8500), 1.0); put(b, .0, np.sin(2 * np.pi * np.cumsum(150 + 190 * np.exp(-q / .012)) / SR) * np.exp(-q / .022), 2.6); put(b, .012, frattura(.02, 26, 700, 3500, (.001, .006)), 2.2)
        for j, t in enumerate((.31, .55, .78)):  # tre masticate a bocca chiusa: più scure e più morbide
            m = frattura(.15 + .02 * j, 85 - 16 * j, 420, 4600, (.0008, .0045), 1.2); put(b, t + rg.uniform(-.015, .015), lp(m, 3300 - 500 * j) * (1.15 - .2 * j), 1.0); q = tt(.13); put(b, t, lp(nz(len(q)), 420) * np.sin(np.pi * q / .13) ** 2, 1.6 - .3 * j)
        save(f'crunch{k + 1}', b, 1)
if want('gulp'):
    def glu(f, d, g=1):  # la deglutizione: il tono scende di colpo e risale, come una bolla
        q = tt(d); u = q / d; fr = f * np.where(u < .42, 1.9 - 2.5 * u, .85 + 1.05 * (u - .42) / .58); ph = 2 * np.pi * np.cumsum(fr) / SR; return g * lp((np.sin(ph) + .45 * np.sin(2 * ph + .4) + .16 * np.sin(3 * ph)) * np.sin(np.pi * u) ** .75 * (1 - .35 * np.exp(-((u - .42) / .06) ** 2)), 1500)
    for k in range(3):
        b = np.zeros(int(1.18 * SR)); n = int(.26 * SR); q = tt(.26); s = bp(nz(n), 700, 3600) * np.sin(np.pi * (q / .26) ** 1.6) * (.45 + .55 * np.abs(np.sin(2 * np.pi * (13 + 3 * k) * q + 1.5 * np.sin(2 * np.pi * 5 * q)))); put(b, 0, s, .42)
        for j in range(7): q = tt(.035); f = rg.uniform(650, 1500); put(b, rg.uniform(.04, .24), np.sin(2 * np.pi * f * (1 + 6 * q) * q) * np.sin(np.pi * q / .035) ** 2, .28)  # bollicine
        put(b, .30, glu(208 + 14 * k, .15), 1.5); put(b, .30, frattura(.006, 7, 900, 2600, (.0008, .002)), .5); put(b, .52, glu(182 + 12 * k, .17), 1.7); put(b, .52, frattura(.006, 6, 800, 2200, (.0008, .002)), .45)
        n = int(.34 * SR); q = tt(.34); a = nz(n); h = sum(g * bp(a, f * .86, f * 1.16) for f, g in ((760, 1), (1220, .8), (2650, .5))) * np.sin(np.pi * (q / .34) ** .6) ** 1.6; put(b, .78, h, .35)  # il sospiro di chi ha bevuto latte caldo
        save(f'gulp{k + 1}', b, 1)

# ---------- la macchina
def motore(d, f0, f1, k=1.7, rough=.3):
    """motore elettrico che prende (o perde) giri"""
    q = tt(d); u = q / d; f = f0 + (f1 - f0) * u ** k; ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(np.sin(h * ph + h) / h ** .85 for h in range(1, 14)) + 1.2 * np.sin(5.02 * ph) * .5; return x * (1 + rough * np.sin(ph * .25)) + lp(nz(len(q)), 2500) * .8
if want('avvio'):  # clac, la cremagliera che gira, il motore che sale, lo sbuffo e il campanello
    b = np.zeros(int(2.9 * SR)); put(b, 0, lp(smp(ID + 'Brake Drum/BrakeDrum1_Hammer_v3_rr1_Mid.wav', 0, .5, .55), 2600), .9); put(b, .01, smp(ID + 'Woodblock/wood_click_ff.wav', .015, .3, .6), .7); r = smp(ID + 'Ratchet/Ratchet1_Fast_rr1_Mid.wav', .02, 1.6); put(b, .12, r[:int(1.35 * SR)] * env(int(1.35 * SR), (0, .25), (1.0, .8), (1.35, 0)), .5)
    m = motore(2.3, 26, 104, 1.5); m = lp(m, 900) * env(len(m), (0, 0), (.25, .5), (1.4, 1), (1.7, .8), (2.3, 0)); put(b, .15, m, .22); st = bp(nz(int(1.1 * SR)), 1800, 9000) * env(int(1.1 * SR), (0, 0), (.02, 1), (.2, .55), (1.1, 0)); put(b, 1.5, st, .30)
    for t in (.45, .75, 1.0, 1.2, 1.36, 1.48): put(b, t, lp(smp(ID + 'Brake Drum/BrakeDrum2_Hammer1_v2_rr1_Mid.wav', .005, .25, .8), 5000), .22 + .1 * t)
    put(b, 1.53, smp(ID + 'Hand Bells, Nepalese/HB_2.wav', 0, .9, 1.5), .5); save('avvio', sala(b, 1.6, .25, 3.1), 2)
if want('vapore'):
    q = tt(1.5); x = bp(nz(len(q)), 1200, 9500) * env(len(q), (0, 0), (.012, 1), (.12, .7), (.7, .22), (1.5, 0)) + bp(nz(len(q)), 350, 1100) * env(len(q), (0, 0), (.02, .5), (.35, .1), (1.5, 0)); save('vapore', sala(x, 1.4, .25, 1.9), -2)
if want('tossisce'):  # il motore prova a partire e non ce la fa
    b = np.zeros(int(1.45 * SR)); m = motore(.75, 60, 34, 1.0, .8); q = np.arange(len(m)) / SR; m = lp(m, 700) * (np.sin(2 * np.pi * np.cumsum(17 - 9 * q / .75) / SR) > -.2) * env(len(m), (0, 0), (.04, 1), (.5, .8), (.75, 0)); put(b, .03, m, .3); put(b, 0, lp(smp(ID + 'Brake Drum/BrakeDrum1_Hammer_v2_rr1_Mid.wav', 0, .4, .5), 2200), .7)
    for t, g in ((.72, 1), (.93, .7)): n = int(.16 * SR); put(b, t, lp(nz(n), 900) * np.sin(np.pi * np.arange(n) / n) ** .7, 1.1 * g)
    n = int(.4 * SR); put(b, 1.0, bp(nz(n), 1500, 6000) * env(n, (0, 0), (.03, 1), (.4, 0)), .25); save('tossisce', b, -1)
if want('spegni'):
    b = np.zeros(int(1.9 * SR)); m = motore(1.5, 150, 14, .55, .4); put(b, .03, lp(m, 1100) * env(len(m), (0, .9), (.5, .6), (1.5, 0)), .28); q = tt(1.5); put(b, .02, np.sin(2 * np.pi * np.cumsum(560 * np.exp(-q * 1.9) + 45) / SR) * np.exp(-q * 2.1), .6); put(b, 0, lp(smp(ID + 'Brake Drum/BrakeDrum1_Hammer_v3_rr1_Mid.wav', 0, .5, .45), 1800), 1.0); save('spegni', sala(b, 1.6, .2, 2.2), 0)
if want('relay'):  # la lampada che si accende: clac
    for k, r in enumerate((1.0, 1.12, .92)): b = np.zeros(int(.34 * SR)); put(b, 0, smp(ID + 'Slapstick/slapstick_quiet_rr1.wav', .012, .09, 1.5 * r), .8); put(b, .002, smp(ID + 'Woodblock/wood_click3_vl2.wav', .012, .16, 1.3 * r), .6); put(b, .004, smp(ID + 'Brake Drum/BrakeDrum2_Hammer3_v2_rr1_Mid.wav', .008, .3, 1.7 * r), .35); save(f'relay{k + 1}', b, -4)
if want('plug'):  # la porta logica che entra nella presa d'oro: tac-clonc e un filo di risonanza
    b = np.zeros(int(.62 * SR)); put(b, 0, smp(ID + 'Woodblock/wood_click_f_rr1.wav', .014, .16, .8), .9); put(b, .045, smp(ID + 'Brake Drum/BrakeDrum2_Hammer1_v2_rr1_Mid.wav', .008, .36, 1.25), .75); q = tt(.12); put(b, .045, np.sin(2 * np.pi * np.cumsum(90 + 80 * np.exp(-q / .01)) / SR) * np.exp(-q / .03), 1.1)
    q = tt(.55); put(b, .05, sum(a * np.sin(2 * np.pi * f * q) * np.exp(-q / d) for f, a, d in ((1046, .10, .16), (1568, .08, .12), (2637, .04, .07))), 1.0); save('plug', b, 0)
if want('latch', 'keyturn', 'rattle'):
    b = np.zeros(int(.3 * SR)); put(b, 0, smp(ID + 'Brake Drum/BrakeDrum1_Hammer_v2_rr1_Mid.wav', .008, .25, .9), .7); put(b, .02, smp(ID + 'Woodblock/wood_click_f_rr2.wav', .02, .16, .7), .9); save('latch', b, -2)
    b = np.zeros(int(.5 * SR)); [put(b, t, smp(ID + 'Ratchet/Ratchet1_Crank_rr1_Mid.wav', .012, .2, 1.35), g) for t, g in ((0, .6), (.13, .8))]; put(b, .3, smp(ID + 'Brake Drum/BrakeDrum2_Hammer1_v2_rr1_Mid.wav', .008, .2, 1.8), .7); save('keyturn', b, -3)
    b = np.zeros(int(.55 * SR)); [put(b, t, smp(ID + f'Woodblock/wood_click_pp_rr{1 + k % 3}.wav', .02, .15, 1 + .12 * (k % 4)), .9 - .1 * k) for k, t in enumerate((0, .07, .15, .2, .29, .4))]; put(b, .02, smp(ID + 'Brake Drum/BrakeDrum2_Susp_v1_rr1_Mid.wav', .008, .4, 1.4), .3); save('rattle', b, -3)
if want('creak'):  # legno che scricchiola: attacca e scivola
    n = int(.95 * SR); b = np.zeros(n + SR // 5); t = .02
    while t < .85: u = t / .85; put(b, t, sum(np.sin(2 * np.pi * f * tt(.03) + rg.uniform(0, 6)) * np.exp(-tt(.03) / d) * a for f, a, d in ((410, 1, .006), (930, .8, .005), (1720, .6, .003), (2900, .3, .002))), (.4 + .6 * np.sin(np.pi * u)) * rg.uniform(.6, 1.1)); t += 1 / (34 + 46 * np.sin(np.pi * u) + rg.uniform(-5, 5))
    save('creak', b[:n], -4)
if want('squeak'):  # il cigolio di una ruota da oliare
    for k in range(2): q = tt(.42); f = 1050 + 330 * np.sin(np.pi * q / .42) + 90 * np.sin(2 * np.pi * 11 * q) + k * 160; ph = 2 * np.pi * np.cumsum(f) / SR; save(f'squeak{k + 1}', (np.sin(ph) + .5 * np.sin(2 * ph) + .22 * np.sin(3 * ph)) * np.sin(np.pi * q / .42) ** 1.4 * (1 + .25 * lp(nz(len(q)), 60) / .05 * .1), -6)

# ---------- pacchi, passi, legno
if want('pacco'):
    for k in range(3): b = np.zeros(int(.5 * SR)); q = tt(.2); put(b, 0, np.sin(2 * np.pi * np.cumsum(88 + 12 * k + 70 * np.exp(-q / .014)) / SR) * np.exp(-q / .045), 1.0); put(b, 0, lp(nz(int(.12 * SR)), 1100) * np.exp(-tt(.12) / .022), .9); put(b, .015, hp(frattura(.16, 70, 2200, 9000, (.0003, .0016), 1.1), 2000), .16); save(f'pacco{k + 1}', b, -2)
if want('pop'):
    for k in range(3): q = tt(.11); f = 330 + 60 * k + (900 + 150 * k) * (q / .11) ** 1.3; b = np.zeros(int(.2 * SR)); put(b, .002, np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * (q / .11) ** .5) ** 1.5, 1); put(b, 0, frattura(.004, 5, 900, 3000), .5); save(f'pop{k + 1}', b, -3)

# ---------- campanelli e magia
if want('jingle', 'sleighbell'):
    for k, (f, a, d, r) in enumerate((('Sleigh Bells/Sleighbells_Hit_rr1_Mid.wav', 0, .9, 1.0), ('Sleigh Bells/Sleighbells_Hit_rr2_Mid.wav', 0, .9, 1.06), ('Sleigh Bells/sleighbell2_hit_2.wav', .008, .9, 1.12))): save(f'jingle{k + 1}', smp(ID + f, a, d, r, .2), -5)
    for k, (t0, r) in enumerate(((.3, 1.0), (2.2, 1.04))): x = smp(ID + 'Sleigh Bells/sleighbell1_shake1.wav', t0, t0 + 1.5, r, .5); x[:int(.05 * SR)] *= np.linspace(0, 1, int(.05 * SR)); save(f'sleighbell{k + 1}', x, -4)
if want('magic'):  # scia di campanellini
    for k, (f, a, d, r) in enumerate((('Mark Trees/Legacy/windchimes_asc1.wav', .03, 2.4, 1.35), ('Mark Trees/Legacy/windchimes_desc1.wav', .04, 2.6, 1.3))): x = smp(ID + f, a, d, r, .5); save(f'magic{k + 1}', sala(x, 1.8, .3, 2.6), -4)
def vetro(f, d, a=1, dec=.9): q = tt(d); return a * sum(g * np.sin(2 * np.pi * f * m * q) * np.exp(-q / (dec / m ** .8)) for m, g in ((1, 1), (2.76, .35), (5.4, .14))) * np.minimum(1, q / .004)
if want('magia'):  # la polvere di stelle si risveglia (in fa, come la musica del reparto)
    b = np.zeros(int(4.0 * SR)); put(b, 0, smp(ID + 'Mark Trees/Legacy/windchimes_fastAsc1.wav', .05, 4.4, 1.1, .8), .8)
    for f, t in ((349.2, 0), (523.25, .1), (698.5, .22), (880, .36), (1046.5, .5), (1396.9, .66)): q = tt(3.2 - t); put(b, .15 + t, np.sin(2 * np.pi * f * q + .6 * np.sin(2 * np.pi * 5.2 * q)) * env(len(q), (0, 0), (.5, 1), (1.4, .6), (3.2 - t, 0)), .10); put(b, .4 + t * 1.6, vetro(f * 2, 1.6, 1, .7), .10)
    save('magia', sala(b, 2.4, .4, 4.2), 0)
if want('stelline'):  # tappeto della polvere di stelle: campanelline rade su un soffio luminoso
    D = 8.0; b = np.zeros(int((D + 3) * SR)); F5 = [1396.9, 1568, 1760, 2093, 2349.3, 2793.8, 3520]
    for k in range(30): put(b, (k + rg.uniform(.1, .9)) * D / 30, vetro(F5[rg.integers(0, 7)] * (1 if rg.random() < .7 else 2), 1.8, 1, rg.uniform(.5, 1.1)), rg.uniform(.15, .6))
    x = giro(sala(b, 2.4, .45), D); f = np.array([np.round(v * D) / D for v in (698.5, 1046.5, 1396.9, 1760)]); q = tt(D); pad = sum(np.sin(2 * np.pi * v * q + i) * (.55 + .45 * np.sin(2 * np.pi * q * (1 + i % 3) / D + i)) for i, v in enumerate(f)); save('stelline', x + .035 * pad[:len(x)] / 1, -2, fade=0)
if want('ding', 'bell'):
    b = np.zeros(int(1.9 * SR)); put(b, 0, smp(ID + 'Hand Bells, Nepalese/HB_1.wav', 0, 1.8, 1.25, .5), 1); save('ding', b, -3); b = np.zeros(int(2.4 * SR)); put(b, 0, smp(ID + 'Hand Bells, Nepalese/HB_1.wav', 0, 2.4, .84, .8), 1); put(b, .26, smp(ID + 'Hand Bells, Nepalese/HB_1.wav', 0, 2.1, .84, .8), .7); save('bell', b, -2)
if want('whistle'):  # il fischio del trenino: tu-tuuu
    def fis(d, g=1): q = tt(d); v = 1 + .006 * np.sin(2 * np.pi * 5.5 * q) - .05 * np.exp(-q / .03); e = env(len(q), (0, 0), (.035, 1), (d - .09, .92), (d, 0)); a = nz(len(q)); return g * e * sum(np.sin(2 * np.pi * np.cumsum(f * v) / SR) + .28 * np.sin(4 * np.pi * np.cumsum(f * v) / SR) + .1 * np.sin(6 * np.pi * np.cumsum(f * v) / SR) + .5 * bp(a, f * .94, f * 1.07) for f in (587.3, 740, 880))
    b = np.zeros(int(1.6 * SR)); put(b, 0, fis(.24), .9); put(b, .34, fis(.95), 1); save('whistle', sala(b, 1.8, .35, 2.4), -2)
if want('confetti'):
    b = np.zeros(int(1.5 * SR)); q = tt(.12); put(b, 0, np.sin(2 * np.pi * np.cumsum(120 + 300 * np.exp(-q / .01)) / SR) * np.exp(-q / .03), 1.2); put(b, 0, nz(int(.05 * SR)) * np.exp(-tt(.05) / .008), .8); put(b, .06, hp(frattura(1.2, 420, 2500, 10000, (.0003, .0014), .9), 2500), .2); save('confetti', b, 0)

# ---------- suonati dall'orchestra, nella tonalità del brano che si sente in quel momento
if want('riga'):
    for k, n in enumerate((['C5', 'C6'], ['E5', 'E6'], ['G5', 'G6'])): save(f'riga{k + 1}', orch(120, [('cel', 0, 1, n[0], 104), ('glk', 0, 1, n[1], 66), ('harp', 0, 1.5, n[0], 60)], 1.5), -3)
    save('riga4', orch(120, [('cel', 0, 1, 'C6', 105), ('glk', 0, 1, 'C7', 74), ('cel', .16, 1, 'E6', 92), ('cel', .32, 1, 'G6', 92), ('glk', .48, 1, 'C7', 80), ('harp', 0, 2, 'C5', 74), ('harp', .16, 2, 'E5', 70), ('harp', .32, 2, 'G5', 70)], 2.1), -2)
if want('giusto'): save('giusto', orch(140, [('glk', k * .25, .6, n, 96) for k, n in enumerate(['G5', 'C6', 'E6', 'G6'])] + [('cel', k * .25, .6, n, 90) for k, n in enumerate(['G5', 'C6', 'E6', 'G6'])] + [('harp', 1, 2, n, 92) for n in ('C4', 'G4', 'C5', 'E5', 'G5')] + [('pvl', 1, .5, n, 80) for n in ('C5', 'E5')], 2.4), -1)
if want('riprova'): save('riprova', orch(140, [('cl', 0, .4, 'E4', 84), ('fg', 0, .4, 'E3', 80), ('cl', .5, .35, 'D4', 80), ('fg', .5, .35, 'D3', 78), ('cl', 1, 1.1, 'C4', 84), ('fg', 1, 1.1, 'C3', 82), ('pvc', 1, .5, 'C3', 80), ('wood', 1.5, .2, 67, 60)], 1.7), -3)
if want('anello'): save('anello', orch(200, [('harp', k * .15, 1.8, n, 68 + k * 2.2) for k, n in enumerate([p(x + str(o)) for o in (4, 5, 6) for x in 'CDEGA'])] + [('glk', 2.4, 2, 'C7', 92), ('glk', 2.4, 2, 'G6', 80), ('cel', 2.4, 2, 'E6', 84), ('ooh', 1.4, 5, 'C5', 60), ('ooh', 1.4, 5, 'E5', 56), ('ooh', 1.4, 5, 'G5', 56)], 3.2, 2.2), -1)
if want('stazione'):  # la fanfara del riavvio, in quattro tonalità
    FA = [(i, t, d, n, v) for i, v in (('tp', 92), ('hn', 78)) for t, d, n in ((0, .33, 'G4'), (.33, .33, 'C5'), (.66, .33, 'E5'), (1, .85, 'G5'), (1.85, .3, 'E5'), (2.15, 2.2, 'G5'))] + [('tp', 2.15, 2.2, 'E5', 82), ('hn', 1, .85, 'E4', 80), ('hn', 2.15, 2.2, 'C5', 80), ('tb', 1, .85, 'C4', 80), ('tb', 2.15, 2.2, 'G3', 82), ('tuba', 1, .8, 'C3', 80), ('tuba', 2.15, 2.2, 'C3', 86)] + [('vl1', 2.15, 2.2, 'C6', 78), ('vl2', 2.15, 2.2, 'G5', 74), ('choir', 2.15, 2.2, 'E5', 70), ('choir', 2.15, 2.2, 'C5', 70)]
    PC = [('timp', 0, .4, 48, 74), ('timp', 1, .5, 48, 88), ('timp', 1.85, .3, 43, 76), ('timp', 2.15, 1, 48, 98), ('drum', 2.15, 3, 59, 92), ('gran', 2.15, 1, 41, 90), ('drum', 1, .2, 38, 74)] + [('glk', 2.15 + k * .16, 1, n, 84) for k, n in enumerate(('C6', 'E6', 'G6', 'C7'))]
    for nome, k in (('G', -5), ('F', -7), ('Bb', -2), ('D', 2)): save('stazione' + nome, orch(150, tr(FA, k) + [(i, t, d, n + (k if i == 'timp' else 0) if isinstance(n, int) else p(n) + k, v) for i, t, d, n, v in PC], 3.4, 2.2), 1)
if want('stella'):  # la stella in cima: rullo, colpo e coro, in fa
    save('stella', orch(100, [('timp', k * .125, .13, 36, 34 + k * 3) for k in range(20)] + [('drum', 2.5, 4, 59, 112), ('gran', 2.5, 2, 41, 105)] + [(i, 2.5, 5, n, v) for i, v in (('choir', 100), ('vl1', 88), ('hn', 84)) for n in ('F4', 'A4', 'C5', 'F5', 'A5')] + [(i, 2.5, 5, n, 88) for i in ('tb', 'tuba', 'cb') for n in ('F2',)] + [('tp', 2.5, 5, n, 84) for n in ('C5', 'F5')] + [('harp', 1 + k * .1, 2, n + 5, 60 + k * 3) for k, n in enumerate([p(x + str(o)) for o in (4, 5, 6) for x in 'CDEGA'])] + [('bells', 2.5, 4, 'F4', 104), ('bells', 3.5, 4, 'C5', 92), ('bells', 4.5, 4, 'F4', 92), ('glk', 2.5, 3, 'F6', 90), ('glk', 2.75, 3, 'A6', 86), ('glk', 3, 3, 'C7', 86)], 7.4, 2.8), 2, '112k')
if want('fanfare'): save('fanfare', orch(140, tr([('tp', t, d, n, 90) for t, d, n in ((0, .4, 'G4'), (.5, .4, 'C5'), (1, .4, 'E5'), (1.5, .4, 'C5'), (2, .4, 'E5'), (2.5, 2.5, 'G5'))] + [('hn', 2.5, 2.5, n, 80) for n in ('C4', 'E4', 'G4')] + [('tuba', 2.5, 2.5, 'C3', 82), ('timp', 2, .5, 43, 80), ('timp', 2.5, 1, 48, 92)] + [('glk', 2.5 + k * .25, 1, n, 80) for k, n in enumerate(('C6', 'E6', 'G6', 'C7'))], -5) + [('drum', 2.5, 3, 59, 84)], 3.2, 2.0), 0)
if want('giostra'):  # il carillon dell'incarto (in sol minore, come il brano di quel reparto)
    W = [('box', t, d, n, 86) for t, d, n in ((0, 1, 'D6'), (1, .5, 'C6'), (1.5, .5, 'D6'), (2, 1, 'Bb5'), (3, 2, 'G5'), (5, 1, 'A5'), (6, 1, 'Bb5'), (7, .5, 'A5'), (7.5, .5, 'G5'), (8, 1, 'F#5'), (9, 3, 'G5'))] + [('organ', b * 3, .6, n, 70) for b, n in enumerate(('G3', 'G3', 'D3', 'G3'))] + [('organ', b * 3 + q, .4, n, 52) for b, c in enumerate((('Bb4', 'D5'), ('Bb4', 'D5'), ('C5', 'F#4'), ('Bb4', 'D5'))) for q in (1, 2) for n in c]
    s = Song(186, 3); s.r.gauss = lambda a, b: 0; s.ev = [(i, t, d, p(n), v) for i, t, d, n, v in W]; x = render(s, 'fx').mean(1); save('giostra', giro(x[int(.1 * 60 / 186 * SR):], 12 * 60 / 186), -3, fade=0)

# ---------- suoni continui
if want('versa'): q = tt(3.25); g = lp(nz(len(q)), 900) * .6; bl = sum(np.sin(2 * np.pi * (300 + 260 * k + 60 * np.sin(2 * np.pi * (3 + k) * q + k)) * q) * (.5 + .5 * np.sin(2 * np.pi * (5.3 + 2.1 * k) * q + k)) ** 6 for k in range(5)) * .16; save('versa', cuci(bp(g * 6, 350, 2200) + bl, .25), -4, fade=0)
if want('ciuf'):  # il trenino che sbuffa: quattro colpi, il primo più forte
    D = 1.12; b = np.zeros(int((D + .6) * SR))
    for k in range(4): n = int(.2 * SR); q = tt(.2); put(b, k * D / 4, bp(nz(n), 260, 2600) * np.exp(-q / .045) * np.minimum(1, q / .006) + .5 * bp(nz(n), 3000, 8000) * np.exp(-q / .03), 1.25 if k == 0 else .85); put(b, k * D / 4 + .012, smp(ID + 'Brake Drum/BrakeDrum2_Hammer3_v1_rr1_Mid.wav', .008, .2, .8), .10); put(b, k * D / 4 + D / 8, smp(ID + 'Woodblock/wood_click_pp_rr2.wav', .03, .2, .6), .12)
    save('ciuf', giro(b, D), -3, fade=0)
if want('beltLoop'):  # il nastro: ronzio del motore, rulli, giunture che passano
    D = 4.0; q = tt(D); h = sum(np.sin(2 * np.pi * f * q + k) * a for k, (f, a) in enumerate(((50, 1), (100, .7), (150, .3), (200.25, .25), (300, .12)))); x = np.r_[lp(nz(int((D + .4) * SR)), 700)]; x = cuci(x, .4)[:len(q)] * 1.0; b = np.zeros(int((D + .6) * SR))
    for k in range(16): put(b, k * D / 16 + rg.uniform(-.006, .006), lp(smp(ID + f'Woodblock/wood_click_pp_rr{1 + k % 3}.wav', .02, .2, .7 + .1 * (k % 3)), 3000), .5 if k % 4 == 0 else .26)
    for k in range(4): put(b, k + .12, smp(ID + 'Ratchet/Ratchet1_Crank_rr1_Mid.wav', .012, .2, .8), .10)
    save('beltLoop', h * .10 + x * .7 + giro(b, D), -4, fade=0)
if want('camino'):
    q = tt(8.4); x = lp(nz(len(q)), 260) * 2.2 * (.8 + .2 * np.sin(2 * np.pi * q / 8)); cr = np.zeros(len(q))
    for _ in range(170): i = rg.integers(0, len(q) - 900); L = rg.integers(50, 700); cr[i:i + L] += nz(L) * np.exp(-np.arange(L) / (L / 5)) * rg.uniform(.2, 1.35) ** 2.4
    save('camino', cuci(x * .35 + bp(cr, 700, 6500) * 1.6, .4), -4, '80k', fade=0)
if want('vento'): q = tt(12.4); save('vento', cuci(sum(bp(nz(len(q)), a, a * 1.9) * (.5 + .5 * np.sin(2 * np.pi * q * r + a)) for a, r in ((160, 1 / 12), (330, 2 / 12), (620, 3 / 12), (1100, 1 / 12))), .4), -4, '80k', fade=0)
if want('passo'):
    for k in range(4): b = np.zeros(int(.24 * SR)); q = tt(.2); put(b, 0, lp(smp(ID + f'Woodblock/wood_click_{["mp", "pp_rr1", "pp_rr2", "pp_rr3"][k]}.wav', .02, .2, .38 + .04 * k), 1500), .7); put(b, .001, np.sin(2 * np.pi * (84 + 9 * k) * q) * np.exp(-q / .035), .9); put(b, .0, lp(nz(int(.05 * SR)), 900) * np.exp(-tt(.05) / .012), .5); save(f'passo{k + 1}', b, -4)
if want('neve'):  # passi nella neve: scricchiolano
    for k in range(3): b = frattura(.2, 260, 900, 5200, (.0004, .002), .8); b = b * env(len(b), (0, 0), (.03, 1), (.12, .7), (.26, 0)); save(f'neve{k + 1}', lp(b, 4200), -4)
if want('tonfo'): q = tt(.9); x = np.sin(2 * np.pi * np.cumsum(62 + 90 * np.exp(-q / .03)) / SR) * np.exp(-q / .1) + lp(nz(len(q)), 1300) * np.exp(-q / .05) * .8; save('tonfo', sala(x, 1.4, .15, 1.1), 0)

# ---------- la fabbrica viva: colpi di martello, cremagliere, seghe, giocattoli e voci di elfi
if want('martello'):
    for k, (L, r) in enumerate((((0, .2, .4), 1.0), ((0, .17, .5, .67), 1.15), ((0, .24), .85))): b = np.zeros(int(1.0 * SR)); [put(b, t + rg.uniform(-.01, .01), smp(ID + f'Woodblock/wood_click_f_rr{1 + j % 2}.wav', .015, .17, r * .75), 1 - .1 * j) for j, t in enumerate(L)]; [put(b, t + .002, smp(ID + 'Anvil/Anvil_Hit3_v2_rr1_Mid.wav', .008, .27, r * 1.2), .22) for t in L]; save(f'martello{k + 1}', sala(b, 1.8, .3, 1.8), -4)
    for k, f in enumerate(('Ratchet1_Fast', 'Ratchet2_Slow')): save(f'raganella{k + 1}', sala(smp(ID + f'Ratchet/{f}_rr1_Mid.wav', .3, 1.25, 1.1, .1), 1.8, .3, 1.9), -6)
    b = np.zeros(int(1.6 * SR))
    for j in range(4): d = .3; q = tt(d); put(b, j * .34, bp(nz(len(q)), 900 if j % 2 else 1300, 4200) * np.sin(np.pi * q / d) ** .8 * (.6 + .4 * np.sign(np.sin(2 * np.pi * 95 * q))), 1 if j % 2 else .7)
    save('sega', sala(b, 1.8, .3, 2.2), -7)
    for k in range(3):  # giocattoli: papera di gomma, molla, trombetta
        if k == 0: q = tt(.34); f = 880 + 420 * np.sin(np.pi * q / .34); ph = 2 * np.pi * np.cumsum(f) / SR; x = np.tanh(2.4 * np.sin(ph)) * np.sin(np.pi * q / .34) ** .7; x = np.r_[x, x * .8]
        if k == 1: q = tt(.8); x = np.sin(2 * np.pi * np.cumsum(240 + 60 * np.sin(2 * np.pi * 13 * q) * np.exp(-q * 3)) / SR) * np.exp(-q / .22) + .3 * np.sin(2 * np.pi * np.cumsum(720 + 180 * np.sin(2 * np.pi * 13 * q) * np.exp(-q * 3)) / SR) * np.exp(-q / .12)
        if k == 2: x = orch(200, [('mute', 0, .3, 'G5', 90), ('mute', .5, .3, 'G5', 84), ('mute', 1, .9, 'C6', 92)], 1.0)
        save(f'gioco{k + 1}', sala(x, 1.8, .3, 1.9), -7)
if want('folla') and len(KO) == 2:
    from kokoro_onnx import Kokoro
    ko = Kokoro(*KO); VV = ['if_sara', 'af_heart', 'am_puck', 'bf_emma', 'ff_siwis', 'im_nicola', 'af_bella', 'pf_dora', 'ef_dora', 'bm_fable', 'jf_alpha', 'af_nicole', 'hf_alpha', 'am_echo', 'af_sky', 'bf_lily']; memo = {}
    def elfo(txt, v, pit, sp=1.1):
        k = (txt, v)
        if k not in memo: a, sr = ko.create(txt, voice=v, speed=sp / 1.25, lang='it'); a = np.interp(np.arange(0, len(a) - 1, sr / SR), np.arange(len(a)), a); w = np.where(np.abs(a) > .02 * np.abs(a).max())[0]; a = a[w[0]:w[-1] + 800]; memo[k] = a / np.sqrt((a ** 2).mean()) * .1
        return hp(rate(memo[k], pit), 180)
    maschi = lambda v: v[1] == 'm'
    # "Evviva!": sedici elfi, ognuno con la sua voce e il suo attimo
    for n, frasi in enumerate((('Evviva!', 'Urrà!', 'Sììì!', 'Evviva!', 'È ripartita!', 'Evvivaaa!', 'Urrà!', 'Sì, sì, sì!'), ('Bravo!', 'Evviva!', 'Che bello!', 'Sììì!', 'Urrà!', 'Ce l\'abbiamo fatta!', 'Evvivaaa!', 'Urrà!'))):
        b = np.zeros((int(3.2 * SR), 2))
        for k in range(16):
            v = VV[(k * 5 + n * 3) % 16]; x = elfo(frasi[(k * 3 + n) % 8], v, (1.75 if maschi(v) else 1.38) * rg.uniform(.94, 1.1)); t = rg.uniform(0, .12) if k < 5 else rg.uniform(.05, .95); g = rg.uniform(.45, 1.0) * (1 if k < 5 else .75); w = rg.uniform(.2, .8); put(b[:, 0], t, x, g * w ** .5); put(b[:, 1], t, x, g * (1 - w) ** .5)
        save(f'cheer{n + 1}', sala(b.mean(1), 2.0, .4, 3.2), 0)
    # frasi isolate dalle balconate
    for k, (txt, v) in enumerate((('Ecco fatto!', 'if_sara'), ('Un altro pacco!', 'af_heart'), ('Passami il nastro!', 'am_puck'), ('Che bello!', 'ff_siwis'), ('Forza, forza!', 'im_nicola'), ('Attenti alle dita!', 'bf_emma'), ('Pronto!', 'pf_dora'), ('Ancora colla!', 'bm_fable'))): x = elfo(txt, v, 1.75 if maschi(v) else 1.4); save(f'elfo{k + 1}', sala(x, 2.0, .5, len(x) / SR + 1.2), -6)
    # il brusio: tante chiacchiere insieme, lontane
    FR = ['Hai visto la mia colla?', 'Questo va nella scatola rossa.', 'Quanti pacchi mancano?', 'Un altro cavallino a dondolo!', 'Mi passi le forbici, per favore?', 'Stringi bene il fiocco.', 'Che profumo di biscotti!', 'La ruota gira benissimo.', 'Attento al trenino!', 'Ne ho finiti altri tre.', 'Il blu è il mio preferito.', 'Quando si mangia?', 'Tieni fermo il nastro.', 'Ah ah ah, che buffo!', 'Prova a suonarla.', 'Perfetto, è pronto!']
    D = 16.0; b = np.zeros((int((D + 5) * SR), 2))
    for k in range(44): v = VV[rg.integers(0, 16)]; x = elfo(FR[k % 16], v, (1.7 if maschi(v) else 1.35) * rg.uniform(.94, 1.08)); t = (k + rg.random()) * D / 44; w = rg.uniform(.1, .9); g = rg.uniform(.25, 1) ** 1.5; put(b[:, 0], t, x, g * w ** .5); put(b[:, 1], t, x, g * (1 - w) ** .5)
    H = hall(2.2, .55, 9); r = np.stack([fftconvolve(b[:, c], H[:, c]) for c in range(2)], 1); y = np.zeros_like(r); y[:len(b)] = b * .35; y += r * .9; brusio = np.stack([giro(lp(y[:, c], 3600), D) for c in range(2)], 1); np.save(f'{T}/brusio.npy', brusio)
if want('fabbrica'):
    D = 16.0
    def colpi(n, f, r0, r1, g0, g1, a=0, b1=None, lpf=5000):
        B = np.zeros((int((D + 4) * SR), 2))
        for _ in range(n):
            t = rg.uniform(0, D); w = rg.uniform(.08, .92); r = rg.uniform(r0, r1); g = rg.uniform(g0, g1); x = lp(smp(ID + f[rg.integers(0, len(f))], a, b1, r), lpf); m = rg.integers(2, 6); dt = rg.uniform(.17, .3)
            for j in range(m): put(B[:, 0], t + j * dt, x, g * w ** .5 * (1 - .08 * j)); put(B[:, 1], t + j * dt, x, g * (1 - w) ** .5 * (1 - .08 * j))
        return B
    W = [f'Woodblock/wood_click_{x}.wav' for x in ('f_rr1', 'f_rr2', 'mp')]; B = colpi(13, W, .5, .85, .10, .4, .012, .2) + colpi(5, ['Anvil/Anvil_Hit3_v2_rr1_Mid.wav', 'Brake Drum/BrakeDrum2_Hammer1_v2_rr1_Mid.wav'], .8, 1.3, .05, .16, .008, .3, 4000) + colpi(4, ['Hand Bells, Nepalese/HB_1.wav', 'Hand Bells, Nepalese/HB_2.wav'], 1, 1.7, .04, .09, 0, .7)
    for _ in range(5): t = rg.uniform(0, D); x = lp(smp(ID + ['Ratchet/Ratchet1_Fast_rr1_Mid.wav', 'Ratchet/Ratchet2_Slow_rr1_Mid.wav'][rg.integers(0, 2)], .3, .3 + rg.uniform(.6, 1.6), rg.uniform(.8, 1.2), .15), 4500); w = rg.uniform(.1, .9); g = rg.uniform(.05, .14); put(B[:, 0], t, x, g * w ** .5); put(B[:, 1], t, x, g * (1 - w) ** .5)
    for _ in range(6): t = rg.uniform(0, D); n = int(.9 * SR); x = bp(nz(n), 900, 5000) * env(n, (0, 0), (.02, 1), (.9, 0)); w = rg.uniform(.1, .9); put(B[:, 0], t, x, .05 * w ** .5); put(B[:, 1], t, x, .05 * (1 - w) ** .5)
    H = hall(2.2, .5, 11); r = np.stack([fftconvolve(B[:, c], H[:, c]) for c in range(2)], 1); y = np.zeros_like(r); y[:len(B)] = B * .5; y += r * .9; y = np.stack([giro(y[:, c], D) for c in range(2)], 1); q = tt(D); hum = np.stack([sum(np.sin(2 * np.pi * f * q + i + c) * a for i, (f, a) in enumerate(((49, .5), (98, .35), (147, .15), (196.25, .1)))) for c in (0, .7)], 1)
    n2 = np.stack([cuci(lp(nz(int((D + .5) * SR)), 420), .5) for _ in range(2)], 1)[:len(q)]; y = y / np.sqrt((y ** 2).mean()) + hum * .28 + n2 * 1.2
    if os.path.exists(f'{T}/brusio.npy'): v = np.load(f'{T}/brusio.npy'); y = y + v / np.sqrt((v ** 2).mean()) * .85
    save('fabbrica', y, -3, '112k', fade=0, stereo=True)
    # la sala ferma: vento là fuori, una goccia, un legno che si assesta
    n = int((D + .5) * SR); q = np.arange(n) / SR; y = np.stack([cuci(sum(bp(nz(n), a, a * 1.7) * (.55 + .45 * np.sin(2 * np.pi * q * k / D + a + c)) for a, k in ((90, 1), (210, 2), (430, 3))), .5) for c in range(2)], 1); B = np.zeros((int((D + 4) * SR), 2))
    for t, w in ((2.1, .2), (6.4, .8), (11.2, .35), (14.0, .7)): x = vetro(rg.uniform(900, 1500), .4, 1, .05); put(B[:, 0], t, x, .5 * w); put(B[:, 1], t, x, .5 * (1 - w))
    H = hall(2.6, .5, 13); r = np.stack([fftconvolve(B[:, c], H[:, c]) for c in range(2)], 1); r = np.stack([giro(r[:, c], D) for c in range(2)], 1); save('salaferma', y / np.sqrt((y ** 2).mean()) + r / np.sqrt((r ** 2).mean()) * .25, -6, '80k', fade=0, stereo=True)
