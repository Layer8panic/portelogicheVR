#!/usr/bin/env python3
"""Colonna sonora: brani natalizi di pubblico dominio, arrangiati per il gioco. Ogni reparto ha il suo.
Uso: python3 tools/musica.py CARTELLA_TEMP MuseScore_General_Full.sf3 [brano ...]
Con PROVA=1 non scrive niente: dice quanto si sente la melodia rispetto all'accompagnamento."""
from orchestra import *
ONLY = sys.argv[3:]; os.makedirs(A + 'music', exist_ok=True)
LOOP = json.load(open(A + 'music/giri.json')) if os.path.exists(A + 'music/giri.json') else {}
def prova(name, song):
    """con PROVA=1: livello della melodia rispetto all'accompagnamento, tra 250 e 5000 Hz, a pezzi di un secondo"""
    if not song.mel: return
    ev = song.ev; song.ev = [e for i, e in enumerate(ev) if i in song.mel]; a = render(song, name + '-m', dry=True); song.ev = [e for i, e in enumerate(ev) if i not in song.mel]; b = render(song, name + '-r', dry=True); song.ev = ev
    n = min(len(a), len(b)) // SR; q = [np.sqrt((filt(x[:n * SR], 'band', [250, 5000]).mean(1).reshape(n, SR) ** 2).mean(1)) for x in (a, b)]; d = 20 * np.log10((q[0] + 1e-6) / (q[1] + 1e-6)); print(name.ljust(12), 'melodia - resto (dB): media %.1f' % d.mean(), ' '.join('%d' % x for x in [np.median(d[k:k + 8]) for k in range(0, n, 8)]), flush=True)
def track(name, song, beats, lufs=-19, **k):
    """la battuta 0 parte a 0.1 battiti; dopo il corpo resta la coda, che il gioco sovrappone all'inizio del giro dopo"""
    if os.environ.get('PROVA'): return prova(name, song)
    a = render(song, name, **k); L = beats * 60 / song.bpm; n = int((L + 3.0) * SR); a = np.pad(a, ((0, max(0, n - len(a))), (0, 0)))[:n]; f = int(1.4 * SR); a[-f:] *= np.linspace(1, 0, f)[:, None] ** 2; sf.write(f'{T}/{name}.wav', a * .7 / np.abs(a).max(), SR)
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-i', f'{T}/{name}.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{T}/{name}.wav', '-af', f'volume={lufs - I:.2f}dB,alimiter=limit=0.84:attack=5:release=120:level=false', '-ar', str(SR), '-b:a', '112k' if name.endswith('_a') else '128k', f'{A}music/{name}.mp3'], check=True); LOOP[name] = round(L, 4); print(name, round(L, 1), 's', os.path.getsize(f'{A}music/{name}.mp3') // 1024, 'KB', flush=True)
def want(n): return not ONLY or n in ONLY
def sub(m, a, b): return [(t - a, d, n) for t, d, n in m if a - 1e-6 <= t < b - 1e-6]
def x2(m, k): return [(t * k, d * k, n) for t, d, n in m]
V_ = 'D4:1 B4:1 A4:1 G4:1 | D4:3 D4:.5 D4:.5 | D4:1 B4:1 A4:1 G4:1 | E4:4 | E4:1 C5:1 B4:1 A4:1 | F#4:4 | D5:1 D5:1 C5:1 A4:1 | B4:4 | D4:1 B4:1 A4:1 G4:1 | D4:4 | D4:1 B4:1 A4:1 G4:1 | E4:3 E4:1 | E4:1 C5:1 B4:1 A4:1 | D5:1 D5:1 D5:1 D5:1 | E5:1 D5:1 C5:1 A4:1 | G4:2 D5:2'
C_ = 'B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4 | C5:1 C5:1 C5:1.5 C5:.5 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | B4:1 A4:1 A4:1 B4:1 | A4:2 D5:2 | B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4 | C5:1 C5:1 C5:1.5 C5:.5 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | D5:1 D5:1 C5:1 A4:1 | G4:4'
VC = ['G', 'G', 'G', 'C', 'C', 'D7', 'D7', 'G', 'G', 'G', 'G', 'C', 'C', 'D7', 'D7', 'G/D7']; CC = ['G', 'G', 'G', 'G', 'C', 'G', 'A7', 'D7', 'G', 'G', 'G', 'G', 'C', 'G', 'D7', 'G']
# Ogni reparto ha il suo brano in due vesti: _a, sommessa, quando la macchina è ferma; _b, piena, dopo il riavvio.
# Stesso tempo e stessa durata: il gioco passa dall'una all'altra senza perdere la battuta.

# ---------- 1. Jingle Bells
if want('r1'):
    V, _ = mel(V_); C, _ = mel(C_); bpm = 184
    q = Song(bpm, 4); q.melody(0, V, ['box'], 80, 12); q.arp(0, VC, 'harp', 44, 1, 43, 24)
    q.melody(64, C, ['cel', 'box'], 78, 12); q.oom(64, CC, 52); q.pad(64, CC, 'slow', 34, 60)
    q.melody(128, C, ['cl', 'cel'], 72); q.oom(128, CC, 58); q.pad(128, CC, ['vla', 'vc', 'vl2'], 40, 62); q.perc(128, 16, 'sleigh', 40); q.gliss(188, 3.6, 62, 91, 'harp', 40, key=7)
    f = Song(bpm, 4); f.tn = (43, 38)
    f.melody(0, V, ['cl', 'xyl'], 86); f.melody(0, V, 'ob', 62, 12); f.second(0, V, VC, 'fg', 66); f.oom(0, VC, 66); f.stacc(0, VC, 'fl', 42, 2, 1); f.perc(0, 16, 'sleigh tamb', 62); f.bass(0, VC, ['fg'], 54)
    f.melody(64, C, ['vl1', 'vl2'], 84, 12); f.melody(64, C, ['glk', 'cl'], 78); f.second(64, C, CC, 'hn', 70); f.oom(64, CC, 70); f.pad(64, CC, ['vc', 'vla', 'vla'], 50, 57); f.bass(64, CC, ['tuba'], 58); f.perc(64, 16, 'sleigh snare', 66); f.arp(64, CC, 'fl', 44, .5, 74, 14)
    f.melody(128, C, ['tp', 'vl1'], 90); f.melody(128, C, ['vl2', 'glk'], 80, 12); f.second(128, C, CC, 'hn', 82); f.second(128, C, CC, 'tb', 72, -12); f.oom(128, CC, 74); f.pad(128, CC, 'choir', 54, 64); f.bass(128, CC, ['tuba', 'cb'], 68); f.arp(128, CC, 'picc', 48, .5, 79, 14); f.perc(128, 16, 'sleigh snare tamb gran cym', 72); f.gliss(188, 3.6, 55, 91, 'harp', 62, key=7); f.perc(188, 1, 'roll', 70)
    track('r1_a', q, 192, -21); track('r1_b', f, 192, -18.5)

# ---------- 2. Marcia, dallo Schiaccianoci (Čajkovskij, 1892)
if want('r2'):
    bpm = 138; TR = {'G': ('D5', 'B4', 'G4'), 'Am': ('E5', 'C5', 'A4'), 'Bm': ('F#5', 'D5', 'B4'), 'Em': ('E5', 'B4', 'G4')}
    FAN = [(0, .45, 'G'), (1, .3, 'G'), (4 / 3, .3, 'G'), (5 / 3, .3, 'G'), (2, .45, 'Am'), (3, .45, 'Am'), (4, .45, 'Bm'), (5, .45, 'G'), (6, 1.9, 'Em')]; FB = [(0, 43), (2, 48), (3, 45), (4, 50), (5, 47), (6, 40), (7, 52)]
    a = 'C5:.5 r:.25 D5:.25 C5:.5 r:.25 B4:.25 A4:.5 r:.25 G4:.25 F#4:.5 r:.25 '
    L1, _ = mel('E4:.25 ' + a + 'D4:.25 | B4:.5 r:.25 C5:.25 B4:.5 r:.25 A4:.25 G4:.5 r:.25 F#4:.25 E4:.5 r:.25 G4:.25 | F#4:.5 r:.25 E4:.25 D#4:.5 r:.25 A4:.25 G4:.5 r:.25 F#4:.25 E4:.5 r:.25 B4:.25 | C5:.5 r:.25 B4:.25 A4:.5 r:.25 G4:.25 D5:.5')
    L2, _ = mel('E4:.25 ' + a + 'A4:.25 | D5:.5 r:.25 E5:.25 D5:.5 r:.25 C5:.25 B4:.5 r:.25 A4:.25 G4:.5 r:.25 B4:.25 | E5:.5 r:.25 D5:.25 C5:.5 r:.25 E5:.25 F#5:.5 r:.25 E5:.25 D5:.5 r:.25 F#5:.25 | G5:.5 r:.25 F#5:.25 E5:.5 r:.25 F#5:.25 D#5:.5')
    L1 = [(t - .25, d, n) for t, d, n in L1]; L2 = [(t - .25, d, n) for t, d, n in L2]; H1 = ['Am/D7', 'G/Em', 'B7/Em', 'Am/D']; H2 = ['Am/D7', 'G/Em', 'C/D', 'Em/B']
    def fan(s, t0, ins, v, bass, vb, tr=0):
        for t, d, c in FAN:
            for j, n in enumerate(TR[c]):
                for i in (ins[j] if isinstance(ins[j], tuple) else (ins[j],)): s.note(i, t0 + t, d, p(n) + tr, v + (10 if t in (0, 6) else 2 if t == int(t) else -8) - j * 3)
        for t, n in FB:
            for i in bass: s.note(i, t0 + t, .6 if t < 6 else .9, n - (12 if i in ('pcb', 'cb', 'tuba') and n > 44 else 0), vb)
    def run(s, t, ns, ins, v):
        for i in ins:
            for k, n in enumerate(ns): s.note(i, t + (k - len(ns) + 1) * .125, .12 if k < len(ns) - 1 else .5, p(n), v - (len(ns) - 1 - k) * 4 + (8 if k == len(ns) - 1 else 0))
    R1 = ['A5', 'B5', 'C6', 'C#6', 'D6']; R2 = ['F#5', 'G5', 'A5', 'A#5', 'B5']
    q = Song(bpm, 4); f = Song(bpm, 4); f.tn = (43, 38)
    for r in range(2):
        t = r * 64
        for h, (Ln, Hn, Rn) in enumerate(((L1, H1, R1), (L2, H2, R2))):
            b = t + h * 32
            for k in (0, 8):
                fan(q, b + k, [('cel', 'pvl'), ('cel', 'pvla'), ('cel', 'pvla')] if r == 0 else [('cel', 'cl'), ('box', 'pvl'), ('pvla', 'fg')], 58, ['pvc'], 54, 0)
                fan(f, b + k, [('tp', 'cl', 'ob'), ('hn', 'cl'), ('tb', 'hn')], 80, ['pvc', 'pcb', 'fg'], 74); f.perc(b + k + 6, 1, 'gran', 66); f.note('drum', b + k + 6, 2, 59, 58)
                for x, vv in ((0, 62), (1, 58), (4 / 3, 50), (5 / 3, 54), (2, 64), (3, 58), (4, 64), (5, 58), (6, 74)): f.note('drum', b + k + x, .2, 38, vv)
                for x in (5.5, 5.75): f.note('drum', b + k + x, .2, 38, 44)
            q.melody(b + 16, Ln, ['cl'] if r == 0 else ['cel', 'cl'], 64); q.oom(b + 16, Hn, 48); run(q, b + 31, Rn, ['cel'], 62)
            f.melody(b + 16, Ln, ['vl1', 'vl2'], 88, 0, .9); f.melody(b + 16, Ln, ['fl'] if r == 0 else ['fl', 'xyl'], 66, 12, .8); f.oom(b + 16, Hn, 72); f.second(b + 16, Ln, Hn, 'vla', 62); f.perc(b + 16, 4, 'tamb tri', 50); run(f, b + 31, Rn, ['fl', 'picc', 'vl1'], 86); f.note('timp', b + 31, .8, 38 if h == 0 else 47, 74); f.note('drum', b + 31, 2, 59, 60); f.bass(b + 16, Hn, ['vc'], 54)
            if r == 1: f.pad(b + 16, Hn, ['hn', 'hn', 'tb'], 50, 57); q.pad(b + 16, Hn, 'slow', 32, 58)
    track('r2_a', q, 128, -21); track('r2_b', f, 128, -18.5)

# ---------- 3. Deck the Halls, al ritmo del treno
a = 'C5:1.5 Bb4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 | F4:1 E4:1 F4:2 |'
D_, _ = mel(a + a + 'G4:1.5 A4:.5 Bb4:1 G4:1 | A4:1.5 Bb4:.5 C5:1 G4:1 | A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1 | E5:1 D5:1 C5:2 | C5:1.5 Bb4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 | A4:1 G4:1 F4:2'); DC = ['F', 'F', 'C7/F', 'C7/F'] * 2 + ['C7', 'F/C', 'F', 'G7/C', 'F', 'F', 'Bb/F', 'C7/F']
if want('r3'):
    bpm = 164; q = Song(bpm, 4); f = Song(bpm, 4); f.tn = (41, 36)
    q.melody(0, D_, ['mar'], 80, 12); q.oom(0, DC, 48, ('pvc',), ('pvla', 'pvl')); q.perc(0, 16, 'wood', 40)
    q.melody(64, D_, ['cel', 'cl'], 74, 0); q.melody(64, D_, ['box'], 60, 12); q.second(64, D_, DC, 'fg', 54); q.oom(64, DC, 56); q.pad(64, DC, 'slow', 34, 60); q.perc(64, 16, 'wood tri', 44)
    f.melody(0, D_, ['fl', 'cl'], 82, 12); f.melody(0, D_, ['vl1'], 76); f.oom(0, DC, 78, ('pcb', 'tuba', 'pvc'), ('acc', 'pvla')); f.perc(0, 16, 'train wood', 60); f.counter(0, DC, 'vc', 60, 57, 48, 64)
    f.melody(64, D_, ['tp', 'vl1'], 88); f.melody(64, D_, ['vl2', 'glk', 'fl'], 78, 12); f.second(64, D_, DC, 'hn', 78); f.second(64, D_, DC, 'tb', 66, -12); f.oom(64, DC, 82, ('pcb', 'tuba', 'pvc'), ('acc', 'pvl')); f.pad(64, DC, ['vla', 'vc', 'vla'], 56, 58); f.perc(64, 16, 'train wood tamb sleigh gran cym', 64); f.gliss(124, 3.6, 53, 89, 'harp', 60, key=5)
    for t in (28, 60, 92, 124): [f.note(i, t + o, d, n, v) for o, d in ((2, .3), (2.5, 1.2)) for i, n, v in (('rec', 77, 62), ('rec', 81, 58), ('acc', 72, 52))]
    track('r3_a', q, 128, -21); track('r3_b', f, 128, -18.5)

# ---------- 4. Danza della Fata Confetto (Čajkovskij, 1892); l'unità è la croma
if want('r4'):
    bpm = 134; F1 = 'r:.5 G6:.25 E6:.25 G6:.5 F#6:.5 | D#6:.5 E6:.5 D6:.25 D6:.25 D6:.5 | C#6:.25 C#6:.25 C#6:.5 C6:.25 C6:.25 C6:.5 | B5:.25 E6:.25 C6:.25 E6:.25 B5:.5 r:.5 |'
    F, _ = mel(F1 + 'r:.5 G5:.25 E5:.25 G5:.5 F#5:.5 | C6:.5 B5:.5 G6:.25 G6:.25 G6:.5 | F#6:.25 F#6:.25 F#6:.5 E6:.25 E6:.25 E6:.5 | D#6:.25 F#6:.25 E6:.25 F#6:.25 D#6:.5 r:.5 |' + F1 + 'r:.5 E6:.25 C#6:.25 E6:.5 D#6:.5 | r:.5 D6:.25 B5:.25 D6:.5 C#6:.5 | r:.5 C6:.25 A5:.25 C6:.5 B5:.5 | r:.5 B5:.125 D#6:.125 F#6:.125 B6:.125 E6:.5 r:.5'); F = x2(F, 2)
    FC = ['Em', 'Em/G', 'A/Am', 'Em', 'Em', 'B7/Em', 'D/C', 'B7', 'Em', 'Em/G', 'A/Am', 'Em', 'F#7/F#7/F#7/B', 'E7/E7/E7/A', 'D7/D7/D7/G', 'B7/B7/Em/Em']; IN = ['Em'] * 4
    def scende(s, t, ns, v, i='fg'):
        for k, n in enumerate(ns): s.note(i, t + k * .25, .24 if k < len(ns) - 1 else .9, p(n), v + (6 if k == len(ns) - 1 else 0))
    q = Song(bpm, 4); f = Song(bpm, 4); f.tn = (40, 47); q.oom(0, IN, 50); f.oom(0, IN, 66); f.perc(0, 4, 'tri', 52); f.stacc(0, IN, 'pvl', 46, 2, 1, 71, 84)
    for r in range(2):
        t = 16 + r * 64; q.melody(t, F, ['cel'], 84, 0, 1); q.oom(t, FC, 48 + 6 * r); f.melody(t, F, ['cel', 'glk'], 90, 0, 1); f.melody(t, F, ['box'] if r == 0 else ['box', 'fl'], 62, 0 if r == 0 else -12, .8); f.oom(t, FC, 70); f.pad(t, FC, 'trem', 34 + 8 * r, 74); f.perc(t, 16, 'tri' if r == 0 else 'tri tamb sleigh', 50)
        for b in (3, 7, 11): (q if r else f).ev and scende(f, t + b * 4 + 3, ['B3', 'A3', 'G3', 'F#3', 'E3'] if b != 7 else ['F#3', 'E3', 'D#3', 'C#3', 'B2'], 78); (scende(q, t + b * 4 + 3, ['B3', 'A3', 'G3', 'F#3', 'E3'] if b != 7 else ['F#3', 'E3', 'D#3', 'C#3', 'B2'], 58) if r else None)
        if r: q.pad(t, FC, 'slow', 32, 62); f.arp(t, FC, 'harp', 50, 1, 52, 26); f.pad(t, FC, 'ooh', 46, 67); f.bass(t, FC, ['vc'], 48); f.counter(t, FC, 'cl', 48, 64, 57, 72)
    track('r4_a', q, 144, -21.5); track('r4_b', f, 144, -19.5)

# ---------- 5. Tu scendi dalle stelle (Alfonso Maria de' Liguori, 1754), con le zampogne; l'unità è la croma
if want('r5'):
    bpm = 172; T5 = 'C5:2 D5:1 C5:2 Bb4:1 | Bb4:1 A4:4 G4:1 | A4:1 Bb4:1 C5:1 C5:1 Bb4:1 A4:1 | G4:5 A4:1 | G4:2 A4:1 Bb4:2 A4:1 | G4:3 D5:3 | C5:1 D5:1 C5:1 Bb4:1 A4:1 G4:1 | A4:5 A4:1 | G4:2 A4:1 Bb4:2 A4:1 | G4:3 D5:3 | C5:1 D5:1 C5:1 Bb4:1 A4:1 G4:1 | F4:3 A4:1 Bb4:1 C5:1 | Bb4:2 Bb4:1 G4:1 A4:1 Bb4:1 | A4:2 A4:1 A4:1 Bb4:1 C5:1 | Bb4:2 Bb4:1 G4:1 A4:1 Bb4:1 | A4:5 G4:1 | A4:1 Bb4:1 C5:1 C5:1 Bb4:1 A4:1 | G4:5 A4:1 | G4:2 A4:1 Bb4:2 A4:1 | G4:3 D5:3 | C5:1 D5:1 C5:1 Bb4:1 A4:1 G4:1 | A4:5 A4:1 | G4:2 A4:1 Bb4:2 A4:1 | G4:3 D5:3 | C5:1 D5:1 C5:1 Bb4:1 A4:1 G4:1 | F4:5 C5:1'
    X, L = mel(T5); SC = ['F', 'F', 'F', 'C7', 'C7', 'C7/Gm', 'C7', 'F', 'C7', 'C7/Gm', 'C7', 'F', 'C7', 'F', 'C7', 'F', 'F', 'C7', 'C7', 'C7/Gm', 'C7', 'F', 'C7', 'C7/Gm', 'C7', 'F']; assert L == 156
    q = Song(bpm, 6); q.melody(0, X, ['cel'], 80, 12); q.melody(0, sub(X, 0, 72), ['box'], 56, 24); q.arp(0, SC, 'harp', 48, 1, 41, 27); q.pad(0, SC, 'slow', 34, 62); q.melody(72, sub(X, 72, 156), ['fl'], 58, 12); q.pad(96, SC[16:], 'ooh', 34, 67)
    f = Song(bpm, 6); f.tn = (41, 36)
    for b in range(26):
        for n, v in ((53, 44), (60, 40), (41, 40)): f.note('reed', b * 6, 6.2, n, v)
        for o, v in ((0, 54), (3, 46)): f.note('drum', b * 6 + o, .3, 83, v)
        f.note('drum', b * 6, 1, 81, 50)
        for o in (0, 3): f.note('pvc', b * 6 + o, 1, 41 if SC[b].split('/')[0] == 'F' else 48 if o == 0 or 'Gm' not in SC[b] else 43, 66)
    f.melody(0, sub(X, 0, 72), ['ob'], 84, 0); f.second(0, sub(X, 0, 72), SC, 'cl', 70); f.arp(0, SC[:12], 'harp', 50, 1, 41, 27); f.pad(0, SC[:12], ['vla', 'vc', 'vl2'], 44, 60)
    f.melody(72, sub(X, 72, 156), ['vl1', 'ob'], 84, 0); f.melody(72, sub(X, 72, 156), ['vl2', 'fl'], 70, 12); f.second(72, sub(X, 72, 156), SC[12:], 'cl', 70); f.pad(72, SC[12:], ['hn', 'vla', 'vla'], 54, 58); f.arp(72, SC[12:], 'harp', 58, 1, 41, 27); f.arp(72, SC[12:], 'cel', 46, 1, 77, 16); f.pad(96, SC[16:], 'choir', 56, 65); f.bass(72, SC[12:], ['vc', 'cb'], 58); f.note('drum', 72, 3, 59, 46); f.gliss(68, 4, 53, 89, 'harp', 48, key=5); f.gliss(150, 5.5, 53, 96, 'cel', 40, (0, 2, 4, 7, 9), 5)
    track('r5_a', q, 156, -21.5, sec=2.6); track('r5_b', f, 156, -19, sec=2.4)

# ---------- 6. Carol of the Bells (Leontovyč, 1916)
if want('r6'):
    bpm = 186; O = [(0, 1), (1, .5), (1.5, .5), (2, 1)]; tn = [p('Bb4'), p('A4'), p('Bb4'), p('G4')]; q = Song(bpm, 3); f = Song(bpm, 3); f.tn = (43, 38); B3 = {'G': 'Bb3', 'F': 'A3', 'Eb': 'G3', 'D': 'F#3'}
    def ost(s, t, ins, v, tr=0):
        for (o, d), n in zip(O, tn):
            for i in ins: s.note(i, t + o, d * .92, n + tr, v + (9 if o == 0 else 0))
    for b in range(64):
        t = b * 3; sec = b // 8; c = ['G', 'F', 'Eb', 'D'][b % 4]; lo = p(c + '3'); up = p(B3[c]); arc = 6 * np.sin(np.pi * (b % 8) / 8)
        ost(q, t, ['cel'] if sec not in (4,) else ['box'], 74, 12); (ost(q, t, ['pvl'], 44, 0) if sec in (2, 3, 5, 6) else None)
        if sec in (1, 2, 3, 5, 6, 7): q.note('pvc', t, 1, lo - 12 if lo > 52 else lo, 52)
        if sec in (2, 3, 5, 6): q.note('slow', t, 3, lo, 36); q.note('slow', t, 3, up, 34)
        if sec == 4: q.arp(t, [{'G': 'Gm', 'F': 'Bb', 'Eb': 'Eb', 'D': 'D7'}[c]], 'harp', 44, .5, 50, 24)
        # piena
        ost(f, t, ['cel', 'glk'] if sec in (0, 4) else ['cel', 'pvl', 'glk'] if sec < 3 else ['vl1', 'cel', 'glk'], 78 + arc, 12); (ost(f, t, ['vl2', 'cl'], 74 + arc, 0) if sec in (2, 3, 5, 6) else None); (ost(f, t, ['xyl', 'picc'], 58, 12) if sec in (3, 6) else None)
        if sec: f.note('pcb', t, 1, lo - 12, 78); f.note('vc', t, 2.95, lo, 66 + arc); f.note('vla', t, 2.95, up, 60 + arc)
        ch = {'G': ('G4', 'Bb4', 'D5'), 'F': ('F4', 'Bb4', 'D5'), 'Eb': ('Eb4', 'G4', 'C5'), 'D': ('D4', 'F#4', 'C5')}[c]
        if sec in (3, 5, 6): [f.note('choir', t, 3, p(n), 62 + arc) for n in ch]
        if sec in (2, 3, 5, 6): [f.note('hn', t, 2.9, p(n) - 12, 58 + arc) for n in ch[:2]]; f.note('timp', t, 1.2, 43 if c in ('G', 'Eb') else 38, 66)
        if sec in (5, 6): [f.note('tp', t, .5, p(n), 66) for n in ch[1:]]; [f.note('tb', t, 2.8, p(n) - 12, 64) for n in ch[:1]]; f.note('tuba', t, 2.8, lo - 12, 66); (f.note('bells', t, 3, 67 if b % 4 == 0 else 62, 74) if b % 2 == 0 else None)
        if sec == 4: f.arp(t, [{'G': 'Gm', 'F': 'Bb', 'Eb': 'Eb', 'D': 'D7'}[c]], 'harp', 58, .5, 50, 24); f.note('ooh', t, 3, p(ch[1]), 50); f.note('ooh', t, 3, p(ch[2]), 48)
        if sec in (1, 2, 3, 5, 6): f.perc(t, 1, 'sleigh', 52 + 4 * (sec > 2))
        if b % 8 == 0 and sec in (2, 3, 5, 6): f.note('drum', t, 4, 59, 66); f.note('gran', t, 1, 41, 74)
        if sec in (4,) and b % 8 == 7: f.perc(t - 1, 1, 'roll', 60)
    track('r6_a', q, 192, -21.5); track('r6_b', f, 192, -18.5)

# ---------- 7. Joy to the World (Mason, 1839); due movimenti per battuta
if want('r7'):
    bpm = 116; J, L = mel('D5:1 C#5:.75 B4:.25 | A4:1.5 G4:.5 | F#4:1 E4:1 | D4:1.5 A4:.5 | B4:1.5 B4:.5 | C#5:1.5 C#5:.5 | D5:1.5 D5:.5 | D5:.5 C#5:.5 B4:.5 A4:.5 | A4:.75 G4:.25 F#4:.5 D5:.5 | D5:.5 C#5:.5 B4:.5 A4:.5 | A4:.75 G4:.25 F#4:.5 F#4:.5 | F#4:.5 F#4:.5 F#4:.5 F#4:.25 G4:.25 | A4:1.5 G4:.25 F#4:.25 | E4:.5 E4:.5 E4:.5 E4:.25 F#4:.25 | G4:1.5 F#4:.25 E4:.25 | D4:.5 D5:1 B4:.5 | A4:.75 G4:.25 F#4:.5 G4:.5 | F#4:1 E4:1 | D4:4'); assert L == 40
    JC = ['D', 'D', 'D/A7', 'D', 'G', 'A7', 'D', 'D', 'D', 'D', 'D', 'D', 'D', 'A7', 'A7', 'D/G', 'D', 'D/A7', 'D', 'D']; q = Song(bpm, 2); f = Song(bpm, 2); f.tn = (38, 45)
    q.melody(0, J, ['cel', 'box'], 78, 12); q.arp(0, JC, 'harp', 48, .5, 45, 24); q.melody(40, J, ['cl'], 74); q.second(40, J, JC, 'fg', 58); q.oom(40, JC, 54); q.pad(40, JC, 'slow', 34, 60); q.melody(80, J, ['fl', 'cel'], 74, 12); q.second(80, J, JC, 'cl', 60); q.oom(80, JC, 58); q.pad(80, JC, ['vla', 'vc', 'vl2'], 42, 60); q.arp(80, JC, 'harp', 44, .5, 45, 24)
    for r in range(3):
        t = r * 40; big = r == 2; f.melody(t, J, [['tp', 'vl1'], ['vl1', 'cl'], ['tp', 'vl1', 'hn']][r], [86, 82, 92][r]); f.melody(t, J, [['glk'], ['vl2', 'fl'], ['vl2', 'glk', 'fl']][r], 76, 12); f.second(t, J, JC, ['hn', 'vla', 'tb'][r], 74); f.oom(t, JC, 76 + 4 * big, ('pcb', 'pvc') if r == 1 else ('pcb', 'tuba')); f.pad(t, JC, ['choir', ['vc', 'vla', 'vla'], 'choir'][r], [52, 58, 66][r], 62); f.perc(t, 20, ['sleigh', 'sleigh tamb', 'sleigh tamb timp gran cym'][r], 64); (f.arp(t, JC, 'harp', 60, .5, 45, 30), f.bass(t, JC, ['vc', 'cb'], 62))
        if big: f.second(t, J, JC, 'hn', 80); f.arp(t, JC, 'picc', 46, .25, 81, 13); [f.note('bells', t + b * 4, 4, 62 if b % 2 == 0 else 57, 78) for b in range(10)]; [f.note('drum', t + k * .5, .2, 38, 60 if k % 2 == 0 else 46) for k in range(80)]
        f.gliss(t + 37, 2.8, 50, 90, 'harp', 60, key=2); (f.perc(t + 38, 1, 'cym', 50) if r == 1 else None)
    track('r7_a', q, 120, -21); track('r7_b', f, 120, -18.5)

# ---------- O Tannenbaum: sotto l'albero (prima e dopo la stella)
if want('albero'):
    aa = 'F4:.75 F4:.25 F4:1 G4:1 | A4:.75 A4:.25 A4:1.5 A4:.5 | G4:.5 A4:.5 Bb4:1 E4:1 | G4:1 F4:1'
    X, L = mel(aa + ' C4:1 | ' + aa + ' C5:.5 C5:.5 | A4:1 D5:1.5 C5:.5 | C5:.5 Bb4:.5 Bb4:1 Bb4:.5 Bb4:.5 | G4:1 C5:1.5 Bb4:.5 | Bb4:.5 A4:.5 A4:1 C4:1 | ' + aa + ' C4:1'); XC = ['F', 'F', 'C7', 'F'] * 2 + ['F', 'C7', 'C7', 'F', 'F', 'F', 'C7', 'F']; assert L == 48; bpm = 106; q = Song(bpm, 3); f = Song(bpm, 3); f.tn = (41, 36)
    q.melody(0, X, ['hn'], 74); q.arp(0, XC, 'harp', 54, .5, 41, 27); q.pad(0, XC, ['vla', 'vc', 'vl2'], 44, 58); q.melody(48, X, ['cel', 'ob'], 72, 12); q.second(48, X, XC, 'cl', 60, 12); q.arp(48, XC, 'harp', 56, .5, 41, 27); q.pad(48, XC, 'ooh', 46, 65); q.pad(48, XC, 'slow', 42, 58); q.bass(48, XC, ['pvc'], 58)
    f.melody(0, X, ['vl1', 'vl2', 'hn'], 86); f.melody(0, X, ['fl', 'glk'], 70, 12); f.second(0, X, XC, 'hn', 72); f.pad(0, XC, 'choir', 64, 65); f.pad(0, XC, ['tb', 'vla', 'vla'], 60, 57); f.arp(0, XC, 'harp', 66, .5, 41, 34); f.bass(0, XC, ['vc', 'cb', 'tuba'], 68); f.perc(0, 16, 'sleigh timp cym', 62); [f.note('bells', b * 6, 5, 65 if b % 2 == 0 else 60, 74) for b in range(8)]; f.gliss(44, 3.8, 53, 89, 'harp', 66, key=5)
    f.melody(48, X, ['tp', 'vl1', 'choir'], 90, 0); f.melody(48, X, ['vl2', 'glk', 'fl'], 82, 12); f.second(48, X, XC, 'hn', 84); f.second(48, X, XC, 'tb', 74, -12); f.pad(48, XC, 'choir', 72, 65); f.pad(48, XC, ['vla', 'vc', 'vla'], 66, 57); f.arp(48, XC, 'harp', 70, .5, 41, 34); f.bass(48, XC, ['cb', 'tuba', 'organ'], 74); f.perc(48, 16, 'sleigh timp cym gran', 70); [f.note('bells', 48 + b * 3, 3, [65, 67, 69, 72][b % 4], 78) for b in range(16)]; f.gliss(92, 3.8, 53, 89, 'harp', 70, key=5)
    track('albero_a', q, 96, -20, sec=2.6); track('albero_b', f, 96, -17.5, sec=2.6)

# ---------- Astro del ciel, in salotto
if want('silent'):
    Y, _ = mel('G4:1.5 A4:.5 G4:1 | E4:3 | G4:1.5 A4:.5 G4:1 | E4:3 | D5:2 D5:1 | B4:3 | C5:2 C5:1 | G4:3 | A4:2 A4:1 | C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 | E4:3 | A4:2 A4:1 | C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 | E4:3 | D5:2 D5:1 | F5:1.5 D5:.5 B4:1 | C5:3 | E5:3 | C5:1.5 G4:.5 E4:1 | G4:1.5 F4:.5 D4:1 | C4:3 | r:3'); YC = ['C', 'C', 'C', 'C', 'G7', 'G7', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G7', 'G7', 'C', 'C', 'C', 'G7', 'C', 'C']; s = Song(100, 3)
    s.arp(0, YC, 'gtr', 45, .5, 40, 27); s.melody(0, Y, ['box'], 74, 12); s.pad(0, YC, 'slow', 32, 58); s.arp(72, YC, 'gtr', 50, .5, 40, 27); s.arp(72, YC, 'harp', 40, 1, 48, 24); s.melody(72, Y, ['fl'], 72); s.melody(72, Y, ['cel'], 58, 12); s.second(72, Y, YC, 'cl', 58); s.pad(72, YC, ['vla', 'vc', 'vl2'], 44, 58); s.pad(72, YC, 'ooh', 40, 64); s.bass(72, YC, ['vc'], 46)
    track('silent', s, 144, -21, sec=2.2)

# ---------- We Wish You a Merry Christmas: piano in ufficio, al galoppo sulla slitta
W, wl = mel('D4:1 | G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 | E4:1 E4:1 E4:1 | A4:1 A4:.5 B4:.5 A4:.5 G4:.5 | F#4:1 D4:1 D4:1 | B4:1 B4:.5 C5:.5 B4:.5 A4:.5 | G4:1 E4:1 D4:.5 D4:.5 | E4:1 A4:1 F#4:1 | G4:2 D4:1 | G4:1 G4:1 G4:1 | F#4:2 F#4:1 | G4:1 F#4:1 E4:1 | D4:2 A4:1 | B4:1 A4:1 G4:1 | D5:1 D4:1 D4:.5 D4:.5 | E4:1 A4:1 F#4:1 | G4:2'); W = [(t - 1, d, n) for t, d, n in W if t >= 1] + [(47, 1, p('D4'))]; WC = ['G', 'C', 'A7', 'D', 'B7', 'Em', 'Am/D7' if 0 else 'D7', 'G', 'G', 'D', 'A7', 'D', 'G', 'G', 'D7', 'G']
if want('ufficio'):
    s = Song(128, 3); s.melody(0, W, ['cel', 'box'], 76, 12); s.arp(0, WC, 'harp', 50, .5, 43, 24); s.pad(0, WC, 'slow', 32, 60); s.melody(48, W, ['cl'], 76); s.second(48, W, WC, 'fg', 58); s.oom(48, WC, 58); s.pad(48, WC, ['vla', 'vc', 'vl2'], 40, 60); s.perc(48, 16, 'tri', 44); s.melody(96, W, ['vl1', 'fl'], 74, 0); s.melody(96, W, ['cel', 'glk'], 64, 12); s.second(96, W, WC, 'cl', 62); s.oom(96, WC, 64); s.pad(96, WC, ['vla', 'vc', 'vla'], 46, 58); s.counter(96, WC, 'vc', 56, 59, 48, 64, 3); s.perc(96, 16, 'tri sleigh', 46)
    track('ufficio', s, 144, -20.5)
if want('slitta'):
    s = Song(186, 3); s.tn = (43, 38)
    for r in range(4):
        t = r * 48; s.melody(t, W, [['fl', 'vl1'], ['tp', 'vl1'], ['cl', 'ob', 'xyl'], ['tp', 'hn', 'vl1']][r], [84, 90, 82, 94][r]); s.melody(t, W, [['glk'], ['vl2', 'glk'], ['picc'], ['vl2', 'fl', 'glk']][r], [74, 80, 58, 84][r], 12); s.second(t, W, WC, ['cl', 'hn', 'fg', 'tb'][r], 74); s.oom(t, WC, 80, ('pcb', 'tuba') if r % 2 else ('pcb', 'pvc'), ('pvl', 'pvla')); s.pad(t, WC, ['vla' if 1 else 0, 'vc', 'vla'], 56 + 6 * (r % 2), 58); s.perc(t, 16, ['sleigh tamb', 'sleigh tamb timp gran cym', 'sleigh wood', 'sleigh tamb timp gran cym'][r], 68)
        for b in range(16): [s.note('drum', t + b * 3 + o, .2, 38, v) for o, v in ((0, 60), (1, 46), (1.5, 40), (2, 52), (2.5, 42))] if r != 2 else None  # il galoppo delle renne
        if r % 2: s.pad(t, WC, 'choir', 62, 65); s.arp(t, WC, 'picc', 46, .5, 79, 14); s.bass(t, WC, ['tuba', 'cb'], 70)
        s.gliss(t + 45, 2.8, 55, 91, 'harp', 62, key=7)
    track('slitta', s, 192, -18)

# ---------- Laboratorio: Deck the Halls per vibrafono, piano, contrabbasso e spazzole
if want('laboratorio'):
    s = Song(142, 4); sw = lambda t: np.floor(t) + (2 / 3 if abs(t % 1 - .5) < .01 else t % 1); M = [(sw(t), max(.3, sw(t + d) - sw(t)), n) for t, d, n in D_]; r = random.Random(3)
    J7 = [c.replace('F', 'Fmaj7').replace('Bb', 'Bbmaj7') if c in ('F', 'Bb') else c for c in DC]; J7 = ['/'.join({'F': 'Fmaj7', 'Bb': 'Bbmaj7', 'C': 'C7', 'G7': 'Gm7' if k % 2 else 'G7'}.get(x, x) for x in c.split('/')) for k, c in enumerate(DC)]
    for r_ in range(2):
        t0 = r_ * 64; s.melody(t0, M, ['vib'] if r_ == 0 else ['vib', 'cl'], 80, 12 if r_ == 0 else 0, .95); (s.second(t0, M, DC, 'vib', 58, 12) if r_ == 0 else s.melody(t0, M, ['cel'], 50, 12))
        prev = 41
        for t, L, rt, iv in s.spans(DC):  # contrabbasso che cammina
            root = 40 + (rt - 4) % 12; tones = sorted({x for x in range(36, 56) if (x - rt) % 12 in iv[:3]}); x = min((n for n in tones if (n - rt) % 12 == 0), key=lambda n: abs(n - prev))
            for q in range(int(L)): s.note('abass', t0 + t + q, .9, x, 78 if q % 2 == 0 else 72); prev = x; c = [n for n in tones if n != x and abs(n - x) <= 5]; x = r.choice(c) if c else x
        for t, L, rt, iv in s.spans(J7):  # accordi di piano, sincopati
            v = sorted(x for x in range(55, 72) if (x - rt) % 12 in iv and (x - rt) % 12 != 0)[:3]
            for o in ((0, 1 + 2 / 3) if L >= 2 else (0,)):
                if r.random() < .82: [s.note('jpno', t0 + t + o, .35 if o else .8, x, 50 + r.randint(-5, 5)) for x in v]
        for b in range(16):
            for o, n, v in ((0, 51, 56), (1, 51, 62), (1 + 2 / 3, 51, 44), (2, 51, 56), (3, 51, 62), (3 + 2 / 3, 51, 44), (1, 44, 48), (3, 44, 48), (0, 40, 34), (2, 40, 34)): s.note('brush', t0 + b * 4 + o, .3, n, v)
    track('laboratorio', s, 128, -20.5, sec=1.2)
if not os.environ.get('PROVA'): json.dump(LOOP, open(A + 'music/giri.json', 'w'))
