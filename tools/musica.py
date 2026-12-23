#!/usr/bin/env python3
"""Arrangia e suona i brani natalizi (tutti di pubblico dominio) e gli effetti musicali con FluidSynth e il font FluidR3 GM (MIT).
Uso: python3 tools/musica.py CARTELLA_TEMP [FluidR3_GM.sf2]"""
import sys, os, json, random, subprocess, numpy as np, soundfile as sf, mido
T = sys.argv[1]; SF = sys.argv[2] if len(sys.argv) > 2 else '/usr/share/sounds/sf2/FluidR3_GM.sf2'; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/audio/')
SR = 44100; N = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
def p(n): return 12 * (int(n[-1]) + 1) + N[n[0]] + n.count('#') - n[1:].count('b')
def mel(s):
    """'G4:1 A4:.5 r:1' -> [(inizio, durata, nota)]"""
    t, o = 0, []
    for w in s.replace('|', ' ').split():
        n, d = w.split(':'); d = float(d)
        if n != 'r': o.append((t, d, p(n)))
        t += d
    return o, t
CH = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10)}
def chord(c):
    r = c[0] + (c[1] if len(c) > 1 and c[1] in '#b' else ''); return N[r[0]] + r.count('#') - r[1:].count('b'), CH[c[len(r):]]
GM = dict(celesta=8, glock=9, box=10, vibes=11, marimba=12, organ=19, reed=20, guitar=24, pizz=45, harp=46, timp=47, strings=48, slow=49, choir=52, trumpet=56, horn=60, brass=61, oboe=68, clar=71, picc=72, flute=73, bass=43, bells=14)
class Song:
    def __init__(s, bpm, beats): s.bpm, s.beats, s.ev, s.end = bpm, beats, [], 0; s.r = random.Random(5)
    def note(s, ins, t, d, n, v): s.ev.append((ins, t + s.r.uniform(-.008, .008), d, n, int(max(1, min(127, v + s.r.randint(-5, 5))))))
    def melody(s, t0, m, ins, v, tr=0, leg=.95, third=0):
        for t, d, n in m:
            acc = 7 if t % s.beats == 0 else 0
            for q in (ins if isinstance(ins, (list, tuple)) else [ins]): s.note(q, t0 + t, d * leg, n + tr, v + acc)
    def comp(s, t0, chords, style, v):
        """accompagnamento: un accordo (o due separati da /) per battuta"""
        for k, bar in enumerate(chords):
            cs = bar.split('/'); L = s.beats / len(cs)
            for j, c in enumerate(cs):
                r, iv = chord(c); t = t0 + k * s.beats + j * L; root = 36 + (r + 12 if r < 4 else r); mid = [48 + ((r + i) % 12) + (12 if (r + i) % 12 < 5 else 0) for i in iv]; mid.sort()
                if 'pad' in style:
                    for n in mid: s.note('slow', t, L * .98, n, v - 12)
                if 'choir' in style:
                    for n in mid: s.note('choir', t, L * .98, n + 12, v - 14)
                if 'harp' in style:
                    seq = [root + 12, *mid, *[m + 12 for m in mid], root + 36]; st = .5
                    for q in range(int(L / st)): s.note('harp', t + q * st, 1.2, seq[(q if q < len(seq) else 2 * len(seq) - q - 2) % len(seq)], v - 4)
                if 'oom' in style:
                    s.note('pizz', t, .5, root + 12, v + 4); s.note('bass', t, .7, root, v)
                    for q in range(1, int(L)):
                        if s.beats == 4 and q == 2: s.note('pizz', t + q, .5, root + 19 if 7 in iv else root + 12, v - 2); continue
                        for n in mid: s.note('pizz', t + q, .3, n + 12, v - 14)
                if 'bass' in style: s.note('bass', t, L * .9, root, v)
                if 'guitar' in style:
                    seq = [root + 12, mid[1], mid[2] if len(mid) > 2 else mid[0], mid[0] + 12, mid[2 % len(mid)], mid[1]]
                    for q in range(int(L * 2)): s.note('guitar', t + q * .5, 1.4, seq[q % 6], v - (0 if q == 0 else 10))
                if 'brass' in style:
                    for n in mid: s.note('horn', t, L * .95, n, v - 6)
    def perc(s, t0, bars, style, v):
        for b in range(bars):
            t = t0 + b * s.beats
            if 'sleigh' in style:
                for q in range(int(s.beats * 2)): s.note('drum', t + q * .5, .2, 83, v + (8 if q % 2 == 0 else -10))
            if 'tri' in style: s.note('drum', t, .4, 81, v - 18)
            if 'brush' in style:
                for q in range(int(s.beats)): s.note('drum', t + q, .2, 42 if q % 2 else 37, v - 22)
            if 'timp' in style: s.note('timp', t, .9, 43, v - 6)
            if 'cym' in style and b == 0: s.note('drum', t, 3, 49, v - 14)
    def midi(s, f, start=0):
        mf = mido.MidiFile(ticks_per_beat=480); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm))); ch = {}; m = []
        pan = dict(harp=36, pizz=52, celesta=82, glock=90, flute=50, clar=76, oboe=70, horn=40, trumpet=78, guitar=48, box=66, choir=64, slow=64, strings=58, picc=54)
        for i in sorted({e[0] for e in s.ev}):
            c = 9 if i == 'drum' else [x for x in range(16) if x != 9 and x not in ch.values()][0]; ch[i] = c
            if i != 'drum': m += [(0, 0, mido.Message('program_change', channel=c, program=GM[i]))]
            m += [(0, 0, mido.Message('control_change', channel=c, control=10, value=pan.get(i, 64))), (0, 0, mido.Message('control_change', channel=c, control=91, value=70))]
        for i, t, d, n, v in s.ev: t = max(0, t + start); m += [(t, 2, mido.Message('note_on', channel=ch[i], note=n, velocity=v)), (t + d, 1, mido.Message('note_off', channel=ch[i], note=n))]
        m.sort(key=lambda x: (x[0], x[1])); last = 0
        for t, _, x in m: tk = round(t * 480); x.time = tk - last; last = tk; tr.append(x)
        mf.save(f)
def fluid(song, name, start=.0):
    song.midi(f'{T}/{name}.mid', start); subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.55', '-r', str(SR), '-o', 'synth.reverb.room-size=0.72', '-o', 'synth.reverb.level=0.75', '-o', 'synth.reverb.damp=0.35', '-o', 'synth.chorus.active=0', '-F', f'{T}/{name}.wav', SF, f'{T}/{name}.mid'], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); return sf.read(f'{T}/{name}.wav')[0]
LOOP = {}
def track(name, song, beats, lufs=-20):
    """la battuta 0 parte a 0.05 s; dopo il corpo resta la coda, che il gioco sovrappone all'inizio del giro dopo"""
    a = fluid(song, name, .05 * song.bpm / 60); L = beats * 60 / song.bpm; n = int((L + 2.6) * SR); a = np.pad(a, ((0, max(0, n - len(a))), (0, 0)))[:n]; f = int(1.2 * SR); a[-f:] *= np.linspace(1, 0, f)[:, None] ** 2; sf.write(f'{T}/{name}.wav', a, SR)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{T}/{name}.wav', '-af', f'loudnorm=I={lufs}:TP=-2:LRA=14:linear=true,aresample={SR}', '-ar', str(SR), '-b:a', '128k', f'{A}music/{name}.mp3'], check=True); LOOP[name] = round(L, 4); print(name, round(L, 1), 's')
os.makedirs(A + 'music', exist_ok=True)

# ---------- We Wish You a Merry Christmas (3/4)
W, wl = mel('D4:1 | G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 | E4:1 E4:1 E4:1 | A4:1 A4:.5 B4:.5 A4:.5 G4:.5 | F#4:1 D4:1 D4:1 | B4:1 B4:.5 C5:.5 B4:.5 A4:.5 | G4:1 E4:1 D4:.5 D4:.5 | E4:1 A4:1 F#4:1 | G4:2 D4:1 | G4:1 G4:1 G4:1 | F#4:2 F#4:1 | G4:1 F#4:1 E4:1 | D4:2 A4:1 | B4:1 A4:1 G4:1 | D5:1 D4:1 D4:.5 D4:.5 | E4:1 A4:1 F#4:1 | G4:2')
WC = ['G', 'C', 'A7', 'D', 'B7', 'Em', 'Am/D7' if 0 else 'D7', 'G', 'G', 'D', 'A7', 'D', 'G', 'G', 'D7', 'G']
def wish(bpm, grand):
    s = Song(bpm, 3); m = [(t - 1, d, n) for t, d, n in W]
    for k in range(4 if grand else 3):
        t = 1 + k * 48 - 1 + (0); t0 = k * 48
        mm = [(a, d, n) for a, d, n in m if a >= 0] + [(47, 1, p('D4'))]  # l'anacrusi sta in fondo al giro
        if grand: s.melody(t0, mm, [['flute', 'glock'], ['strings', 'trumpet'], ['clar', 'celesta'], ['strings', 'brass', 'glock']][k], 88, 12 if k in (0, 2) else 0); s.comp(t0, WC, 'pad oom' if k % 2 == 0 else 'pad oom brass', 74); s.perc(t0, 16, 'sleigh tri' if k % 2 == 0 else 'sleigh tri timp cym', 74)
        else: s.melody(t0, mm, [['celesta'], ['flute'], ['box', 'celesta']][k], 78, 12); s.comp(t0, WC, 'harp' if k == 0 else 'harp pad', 62); (s.perc(t0, 16, 'tri', 66) if k else None)
    return s, (4 if grand else 3) * 48
track('ufficio', *wish(116, False)); track('slitta', *wish(168, True), lufs=-18)

# ---------- Jingle Bells (4/4)
V, _ = mel('D4:1 B4:1 A4:1 G4:1 | D4:3 D4:.5 D4:.5 | D4:1 B4:1 A4:1 G4:1 | E4:4 | E4:1 C5:1 B4:1 A4:1 | F#4:4 | D5:1 D5:1 C5:1 A4:1 | B4:4 | D4:1 B4:1 A4:1 G4:1 | D4:4 | D4:1 B4:1 A4:1 G4:1 | E4:3 E4:1 | E4:1 C5:1 B4:1 A4:1 | D5:1 D5:1 D5:1 D5:1 | E5:1 D5:1 C5:1 A4:1 | G4:2 D5:2')
C, _ = mel('B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4 | C5:1 C5:1 C5:1.5 C5:.5 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | B4:1 A4:1 A4:1 B4:1 | A4:2 D5:2 | B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4 | C5:1 C5:1 C5:1.5 C5:.5 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | D5:1 D5:1 C5:1 A4:1 | G4:4')
VC = ['G', 'G', 'G', 'C', 'C', 'D7', 'D7', 'G', 'G', 'G', 'G', 'C', 'C', 'D7', 'D7', 'G']; CC = ['G', 'G', 'G', 'G', 'C', 'G', 'A7', 'D7', 'G', 'G', 'G', 'G', 'C', 'G', 'D7', 'G']
s = Song(176, 4)
for k, (m, c, ins, tr, st) in enumerate([(V, VC, ['clar'], 0, 'oom'), (C, CC, ['celesta', 'flute'], 12, 'oom'), (V, VC, ['pizz', 'glock'], 12, 'oom pad'), (C, CC, ['strings', 'glock'], 0, 'oom pad')]): s.melody(k * 64, m, ins, 82, tr); s.comp(k * 64, c, st, 66); s.perc(k * 64, 16, 'sleigh', 62)
track('jingle', s, 256)

# ---------- Deck the Halls (4/4)
a = 'C5:1.5 Bb4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 | F4:1 E4:1 F4:2 |'
D, _ = mel(a + a + 'G4:1.5 A4:.5 Bb4:1 G4:1 | A4:1.5 Bb4:.5 C5:1 G4:1 | A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1 | E5:1 D5:1 C5:2 | C5:1.5 Bb4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 | A4:1 G4:1 F4:2')
DC = ['F', 'F', 'C7/F', 'C7/F'] * 2 + ['C7', 'F/C', 'F', 'G7/C', 'F', 'F', 'Bb/F', 'C7/F']; s = Song(152, 4)
for k, (ins, tr, st) in enumerate([(['flute'], 12, 'oom'), (['marimba', 'glock'], 12, 'oom'), (['oboe', 'celesta'], 0, 'oom harp'), (['strings', 'horn'], 0, 'oom pad')]): s.melody(k * 64, D, ins, 82, tr); s.comp(k * 64, DC, st, 66); s.perc(k * 64, 16, 'tri sleigh' if k > 1 else 'tri', 62)
track('deck', s, 256)

# ---------- Carol of the Bells (3/4), Leontovyč
s = Song(168, 3); O = [(0, 1), (1, .5), (1.5, .5), (2, 1)]; tn = [p('Bb4'), p('A4'), p('Bb4'), p('G4')]
for b in range(64):
    t = b * 3; sec = b // 8
    for (o, d), n in zip(O, tn): [s.note(i, t + o, d * .95, n + (12 if i != 'pizz' else 0), 74 + (8 if o == 0 else 0)) for i in (['celesta'] if sec == 0 else ['celesta', 'pizz'] if sec in (1, 4) else ['celesta', 'glock', 'pizz'] if sec % 2 else ['celesta', 'strings'])]
    if sec >= 1:
        q = ['G', 'F', 'Eb', 'D'][b % 4]; n = p(q + '3'); s.note('bass', t, 2.9, n - 12, 72); s.note('slow', t, 3, n, 62); s.note('slow', t, 3, p({'G': 'Bb3', 'F': 'A3', 'Eb': 'G3', 'D': 'G3'}[q]), 58)
        if sec in (3, 5, 6): s.note('choir', t, 3, p({'G': 'D4', 'F': 'D4', 'Eb': 'C4', 'D': 'Bb3'}[q]) + 12, 60); s.note('choir', t, 3, p({'G': 'G4', 'F': 'F4', 'Eb': 'Eb4', 'D': 'D4'}[q]), 60)
    if sec in (2, 3, 5, 6): s.note('drum', t, .3, 81, 50); [s.note('drum', t + k, .2, 83, 50 - 8 * (k > 0)) for k in range(3)]
    if sec in (5, 6) and b % 2 == 0: s.note('timp', t, 1.5, 43, 60)
    if sec == 7: s.ev = [e for e in s.ev if not (e[1] >= t - .1 and e[0] in ('bass',))]
track('carol', s, 192)

# ---------- O Tannenbaum (3/4): il gran finale dell'albero
aa = 'F4:.75 F4:.25 F4:1 G4:1 | A4:.75 A4:.25 A4:1.5 A4:.5 | G4:.5 A4:.5 Bb4:1 E4:1 | G4:1 F4:1'
X, _ = mel(aa + ' C4:1 | ' + aa + ' C5:.5 C5:.5 | A4:1 D5:1.5 C5:.5 | C5:.5 Bb4:.5 Bb4:1 Bb4:.5 Bb4:.5 | G4:1 C5:1.5 Bb4:.5 | Bb4:.5 A4:.5 A4:1 C4:1 | ' + aa + ' C4:1'); XC = ['F', 'F', 'Gm/C7' if 0 else 'C7', 'F'] * 2 + ['F', 'C7', 'C7', 'F', 'F', 'F', 'C7', 'F']; s = Song(104, 3)
for k, (ins, tr, st, pc) in enumerate([(['strings', 'horn'], 0, 'harp pad bass', 'tri'), (['choir', 'strings', 'glock'], 12, 'harp pad bass brass', 'tri timp cym')]): s.melody(k * 48, X, ins, 88, tr); s.comp(k * 48, XC, st, 72); s.perc(k * 48, 16, pc, 72)
track('albero', s, 96, -18)

# ---------- Silent Night (6/8 sentito in 3)
Y, _ = mel('G4:1.5 A4:.5 G4:1 | E4:3 | G4:1.5 A4:.5 G4:1 | E4:3 | D5:2 D5:1 | B4:3 | C5:2 C5:1 | G4:3 | A4:2 A4:1 | C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 | E4:3 | A4:2 A4:1 | C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 | E4:3 | D5:2 D5:1 | F5:1.5 D5:.5 B4:1 | C5:3 | E5:3 | C5:1.5 G4:.5 E4:1 | G4:1.5 F4:.5 D4:1 | C4:3 | r:3'); YC = ['C', 'C', 'C', 'C', 'G7', 'G7', 'C', 'C', 'F', 'F', 'C', 'C', 'F', 'F', 'C', 'C', 'G7', 'G7', 'C', 'C', 'C', 'G7', 'C', 'C']; s = Song(96, 3)
for k, (ins, tr, st) in enumerate([(['box'], 12, 'guitar'), (['flute', 'celesta'], 0, 'guitar pad')]): s.melody(k * 72, Y, ins, 76, tr); s.comp(k * 72, YC, st, 60)
track('silent', s, 144, -21)
json.dump(LOOP, open(A + 'music/giri.json', 'w'))

# ================= effetti
os.makedirs(A + 'sfx', exist_ok=True)
def save(name, a, peak=.8, br='96k'):
    a = np.asarray(a, np.float64); a = a / (np.abs(a).max() + 1e-9) * peak; sf.write(f'{T}/x.wav', a, SR); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{T}/x.wav', '-ac', '1', '-ar', str(SR), '-b:a', br, f'{A}sfx/{name}.mp3'], check=True)
def snd(name, bpm, notes, dur, peak=.8):
    s = Song(bpm, 4); s.r.uniform = lambda a, b: 0
    for i, t, d, n, v in notes: s.ev.append((i, t, d, n if isinstance(n, int) else p(n), v))
    a = fluid(s, 'fx').mean(1); n = int(dur * SR); a = np.pad(a, (0, max(0, n - len(a))))[:n]; f = min(n, int(.15 * SR)); a[-f:] *= np.linspace(1, 0, f); save(name, a, peak)
rg = np.random.default_rng(3)
def nz(n): return rg.standard_normal(n)
def lp(x, fc):  # passa-basso morbido nel dominio delle frequenze
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F / (1 + (f / fc) ** 4), len(x))
def bp(x, a, b): F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F * np.exp(-((np.log(f + 1) - np.log((a * b) ** .5)) / (np.log(b / a) * .5)) ** 2), len(x))
tt = lambda d: np.arange(int(d * SR)) / SR
def loopable(x, d=.25): n = int(d * SR); w = np.linspace(0, 1, n); y = x[:-n].copy(); y[:n] = x[:n] * w ** .5 + x[-n:] * (1 - w) ** .5; return y
snd('riga1', 120, [('celesta', 0, 1, 'C5', 100), ('glock', 0, 1, 'C6', 70)], 1.2); snd('riga2', 120, [('celesta', 0, 1, 'E5', 100), ('glock', 0, 1, 'E6', 70)], 1.2); snd('riga3', 120, [('celesta', 0, 1, 'G5', 100), ('glock', 0, 1, 'G6', 70)], 1.2); snd('riga4', 120, [('celesta', 0, 1, 'C6', 105), ('glock', 0, 1, 'C7', 80), ('celesta', .15, 1, 'E6', 90), ('celesta', .3, 1, 'G6', 90)], 1.8)
snd('giusto', 140, [('glock', k * .25, .6, n, 100) for k, n in enumerate(['G5', 'C6', 'E6', 'G6'])] + [('harp', 1, 1, 'C5', 90), ('harp', 1, 1, 'E5', 90), ('harp', 1, 1, 'G5', 90)], 2)
snd('riprova', 140, [('clar', 0, .4, 'E4', 80), ('clar', .5, .9, 'C4', 80), ('pizz', 0, .4, 'E3', 90), ('pizz', .5, .4, 'C3', 90)], 1.3)
snd('anello', 200, [('harp', k * .16, 1.5, n, 70 + k * 2) for k, n in enumerate([p(x + str(o)) for o in (4, 5, 6) for x in 'CDEGA'])] + [('glock', 2.5, 2, 'C7', 90), ('glock', 2.5, 2, 'G6', 80)], 2.6)
snd('stazione', 150, [(i, t, d, n, v) for i, v in (('trumpet', 88), ('brass', 80)) for t, d, n in ((0, .33, 'G4'), (.33, .33, 'C5'), (.66, .33, 'E5'), (1, .8, 'G5'), (1.8, .3, 'E5'), (2.1, 1.6, 'G5'))] + [('timp', 0, .5, 43, 80), ('timp', 1, .5, 48, 90), ('drum', 1, 2, 49, 80), ('glock', 2.1, 1, 'G6', 90), ('glock', 2.3, 1, 'C7', 90)], 3)
snd('stella', 100, [('timp', k * .125, .13, 43, 40 + k * 3) for k in range(20)] + [('drum', 2.5, 4, 49, 110)] + [(i, 2.5, 5, n, v) for i, v in (('choir', 100), ('strings', 92), ('brass', 84)) for n in ('C4', 'E4', 'G4', 'C5', 'E5')] + [('harp', 1 + k * .1, 2, n, 60 + k * 3) for k, n in enumerate([p(x + str(o)) for o in (4, 5, 6) for x in 'CDEGA'])] + [('bells', 2.5, 4, 'C5', 100), ('bells', 3.5, 4, 'G4', 90), ('bells', 4.5, 4, 'C5', 90)], 6.5, .85)
snd('trombetta', 132, [('trumpet', t, d, n, 96) for t, d, n in ((0, .4, 'G4'), (.5, .25, 'C5'), (.75, .25, 'C5'), (1, .5, 'E5'), (1.5, .4, 'C5'), (2, .9, 'G5'), (3, .4, 'E5'), (3.5, .4, 'C5'))], 4 * 60 / 132, .6)
snd('tamburo', 132, [('drum', k * .25, .2, 38, v) for k, v in enumerate([100, 40, 60, 80, 90, 40, 70, 40, 100, 60, 60, 80, 90, 80, 90, 100])] + [('drum', k, .3, 36, 90) for k in range(4)], 4 * 60 / 132, .6)
W3 = [('reed', t, d, n, 78) for t, d, n in ((0, 1, 'E5'), (1, .5, 'D5'), (1.5, .5, 'E5'), (2, 1, 'F5'), (3, 2, 'G5'), (5, 1, 'E5'), (6, 1, 'D5'), (7, .5, 'C5'), (7.5, .5, 'D5'), (8, 1, 'E5'), (9, 3, 'C5'))] + [('reed', b * 3, .5, n, 74) for b, n in enumerate(('C3', 'C3', 'G2', 'C3'))] + [('reed', b * 3 + q, .4, n, 58) for b, c in enumerate((('E4', 'G4'), ('E4', 'G4'), ('F4', 'B4'), ('E4', 'G4'))) for q in (1, 2) for n in c] + [('glock', b * 3, .5, 'C6', 60) for b in range(4)]
snd('giostra', 168, W3, 12 * 60 / 168, .6)
snd('ninna', 72, [('box', t, 1.5, n, 80) for t, n in ((0, 'E5'), (.5, 'E5'), (1, 'G5'), (2.5, 'E5'), (3, 'E5'), (3.5, 'G5'), (4.5, 'E5'), (5, 'G5'), (5.5, 'C6'), (6, 'B5'), (7, 'A5'), (7.5, 'G5'))], 8 * 60 / 72, .5)
snd('campana', 120, [('bells', 0, 2, 'E5', 110), ('glock', 0, 1, 'E6', 90), ('bells', .5, 2, 'E5', 90)], 2)
t = tt(3.25); g = lp(nz(len(t)), 900) * .6; blub = sum(np.sin(2 * np.pi * (300 + 260 * k + 60 * np.sin(2 * np.pi * (3 + k) * t + k)) * t) * (.5 + .5 * np.sin(2 * np.pi * (5.3 + 2.1 * k) * t + k)) ** 6 for k in range(5)) * .16; save('versa', loopable(bp(g * 6, 350, 2200) + blub), .5)
t = tt(3.4); b = np.where(t < 1.5, np.sin(np.pi * np.clip(t / 1.5, 0, 1)) ** 1.3, 0); f = 62 + 10 * np.sin(np.pi * t / 1.5); saw = sum(np.sin(2 * np.pi * h * np.cumsum(f) / SR) / h ** .7 for h in range(1, 18)); u = np.where(t > 1.75, np.sin(np.pi * np.clip((t - 1.75) / 1.5, 0, 1)) ** 1.5, 0); save('russa', lp(saw * b, 420) * .5 + bp(nz(len(t)), 900, 2600) * u * .5 + bp(nz(len(t)), 300, 900) * b * .35, .45)
t = tt(1.0); chug = sum(np.where((t % .25) < .13, np.exp(-(t % .25) / .035), 0) for _ in [0]) * (1 + .6 * ((t % 1) < .25)); save('ciuf', bp(nz(len(t)), 250, 2400) * chug, .6)
for k in range(3): t = tt(.22); x = lp(nz(len(t)), 500 + 90 * k) * np.exp(-t / .03) * 2 + np.sin(2 * np.pi * (95 + 12 * k) * t) * np.exp(-t / .045); save(f'passo{k + 1}', x, .5)
t = tt(1.6); save('spegni', np.sin(2 * np.pi * np.cumsum(620 * np.exp(-t * 1.6) + 60) / SR) * np.exp(-t * 2) * .7 + lp(nz(len(t)), 700) * np.exp(-t * 5) * .5, .5)
t = tt(.9); save('tonfo', np.sin(2 * np.pi * np.cumsum(70 + 90 * np.exp(-t / .03)) / SR) * np.exp(-t / .1) + lp(nz(len(t)), 1300) * np.exp(-t / .05) * .8, .7)
t = tt(6.25); x = lp(nz(len(t)), 260) * 2.2 * (.8 + .2 * np.sin(2 * np.pi * t / 6)); cr = np.zeros(len(t))
for _ in range(110): i = rg.integers(0, len(t) - 900); L = rg.integers(60, 700); cr[i:i + L] += nz(L) * np.exp(-np.arange(L) / (L / 5)) * rg.uniform(.2, 1.4) ** 2
save('camino', loopable(x * .35 + bp(cr, 700, 6000) * 1.6), .7)
t = tt(8.25); save('vento', loopable(sum(bp(nz(len(t)), a, a * 1.9) * (.55 + .45 * np.sin(2 * np.pi * t * r + a)) for a, r in ((160, .125), (330, .25), (620, .375)))), .5)
print('effetti fatti')
