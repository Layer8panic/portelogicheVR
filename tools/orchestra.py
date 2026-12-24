#!/usr/bin/env python3
"""L'orchestra: scrive le parti, le fa suonare a FluidSynth con il font MuseScore General HQ (licenza MIT)
e le mixa. Ogni famiglia di strumenti si suona da sola; poi si mettono insieme in una sala vera
(riverbero a convoluzione), con equalizzazione e compressione leggera. La usano musica.py e suoni.py."""
import sys, os, re, json, random, subprocess, numpy as np, soundfile as sf, mido
from scipy.signal import fftconvolve, butter, sosfilt
T = sys.argv[1]; SF = sys.argv[2]; A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/audio/'); os.makedirs(T, exist_ok=True); os.makedirs(A + 'music', exist_ok=True)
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
CH = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), 'dim': (0, 3, 6, 9)}
def chord(c):
    r = c[0] + (c[1] if len(c) > 1 and c[1] in '#b' else ''); return N[r[0]] + r.count('#') - r[1:].count('b'), CH[c[len(r):]]
# strumento: (banco, programma, famiglia, volume, posizione da -1 a 1, è un suono tenuto?)
I = dict(
    vl1=(20, 48, 'archi', 1.0, -.45, 1), vl2=(25, 48, 'archi', .85, -.2, 1), vla=(30, 48, 'archi', .85, .2, 1), vc=(40, 48, 'archi', .95, .4, 1), cb=(50, 48, 'archi', .95, .5, 1), slow=(0, 49, 'archi', .8, 0, 1), trem=(20, 44, 'archi', .7, -.3, 1),
    pvl=(20, 45, 'archi', 1.0, -.4, 0), pvla=(30, 45, 'archi', .95, .15, 0), pvc=(40, 45, 'archi', 1.0, .4, 0), pcb=(50, 45, 'archi', 1.1, .5, 0),
    fl=(0, 73, 'fiati', .95, -.2, 1), picc=(0, 72, 'fiati', .55, -.25, 1), ob=(0, 68, 'fiati', .75, .05, 1), cl=(0, 71, 'fiati', .95, .22, 1), fg=(0, 70, 'fiati', .95, .3, 1), rec=(0, 74, 'fiati', .7, -.3, 1), acc=(8, 21, 'fiati', .5, .35, 1), organ=(0, 19, 'fiati', .42, 0, 1), reed=(0, 20, 'fiati', .5, .2, 1),
    hn=(0, 60, 'ottoni', .8, -.35, 1), tp=(0, 56, 'ottoni', .62, .25, 1), tb=(0, 57, 'ottoni', .7, .35, 1), tuba=(0, 58, 'ottoni', .75, .4, 1), mute=(0, 59, 'ottoni', .5, .25, 1),
    cel=(0, 8, 'tasti', .95, .3, 0), glk=(0, 9, 'tasti', .55, -.3, 0), box=(0, 10, 'tasti', 1.25, .1, 0), xyl=(0, 13, 'tasti', .6, -.35, 0), mar=(0, 12, 'tasti', .8, .3, 0), bells=(0, 14, 'tasti', .55, .45, 0), harp=(0, 46, 'tasti', .95, -.5, 0), gtr=(0, 24, 'tasti', .9, -.2, 0), pno=(8, 0, 'tasti', .7, .1, 0),
    choir=(0, 52, 'coro', .75, 0, 1), ooh=(0, 53, 'coro', .7, 0, 1), timp=(0, 47, 'colpi', .8, .1, 0), gran=(8, 116, 'colpi', .7, 0, 0), wood=(0, 115, 'colpi', .5, .3, 0), drum=(128, 48, 'colpi', .8, 0, 0), brush=(128, 40, 'colpi', .8, .1, 0),
    vib=(0, 11, 'tasti', .8, -.25, 0), abass=(0, 32, 'archi', .62, .05, 0), jpno=(0, 0, 'tasti', .55, .3, 0))
SEND = dict(archi=.30, fiati=.26, ottoni=.34, tasti=.34, coro=.45, colpi=.22)
class Song:
    def __init__(s, bpm, beats): s.bpm, s.beats, s.ev, s.mel = bpm, beats, [], set(); s.r = random.Random(7)
    def note(s, i, t, d, n, v): s.ev.append((i, max(0, t + s.r.gauss(0, .0045) * s.bpm / 60), d, int(n), int(max(8, min(127, v + s.r.randint(-4, 4))))))
    def melody(s, t0, m, ins, v, tr=0, leg=.97, alt=0):
        """frase cantata: cresce verso il centro e respira alla fine; alt = seconda voce (terze o seste sotto, sulle note dell'accordo)"""
        if not m: return
        k0 = len(s.ev)
        for t, d, n in m:
            u = (t % (s.beats * 4)) / (s.beats * 4); arc = 9 * np.sin(np.pi * u) - 3; acc = 8 if t % s.beats == 0 else 3 if t % 1 == 0 else 0
            for q in (ins if isinstance(ins, (list, tuple)) else [ins]):
                o = 12 if q in ('glk', 'picc') and n + tr < 72 else 0; L = d * leg if I[q][5] else min(d * 1.6, d + 1.5); s.note(q, t0 + t, L, n + tr + o, v + arc + acc)
        s.mel.update(range(k0, len(s.ev)))
    def second(s, t0, m, chords, ins, v, tr=0):
        """seconda voce: la nota dell'accordo più vicina, da tre a nove semitoni sotto la melodia"""
        for t, d, n in m:
            r, iv = s.at(chords, t); c = [x for x in range(n - 9, n - 2) if (x - r) % 12 in iv]
            if c: s.note(ins, t0 + t, d * .95, max(c) + tr, v + (5 if t % s.beats == 0 else 0))
    def at(s, chords, t): b = chords[min(len(chords) - 1, int(t // s.beats))].split('/'); return chord(b[min(len(b) - 1, int((t % s.beats) / (s.beats / len(b))))])
    def spans(s, chords):
        for k, bar in enumerate(chords):
            cs = bar.split('/'); L = s.beats / len(cs)
            for j, c in enumerate(cs): yield k * s.beats + j * L, L, *chord(c)
    def pad(s, t0, chords, ins, v, center=60, parts=3, swell=0):
        """accordi tenuti a parti strette, ogni voce si muove il meno possibile"""
        prev = None; out = []
        for t, L, r, iv in s.spans(chords):
            pool = [x for x in range(center - 14, center + 15) if (x - r) % 12 in iv]; best = None
            for a in range(len(pool) - parts + 1):
                vo = pool[a:a + parts]; cost = sum(abs(x - y) for x, y in zip(vo, prev)) if prev else abs(sum(vo) / parts - center) * 2; cost += abs(sum(vo) / parts - center) * .35 + (4 if len({(x - r) % 12 for x in vo}) < 3 else 0)
                if best is None or cost < best[0]: best = (cost, vo)
            prev = best[1]; out.append((t, L, prev))
        L0 = ins if isinstance(ins, (list, tuple)) else [ins]
        for t, L, vo in out:
            for j, x in enumerate(vo): s.note(L0[j % len(L0)] if len(L0) > 1 else L0[0], t0 + t, L * .99, x, v + swell * np.sin(np.pi * ((t / s.beats) % 4) / 4))
        return out
    def oom(s, t0, chords, v, bass=('pcb', 'pvc'), up=('pvl', 'pvla'), pat=None):
        """basso sul battere, accordi in levare"""
        for t, L, r, iv in s.spans(chords):
            root = 40 + (r - 4) % 12; fifth = root + 7 if root + 7 < 52 else root - 5; mid = sorted(x for x in range(58, 74) if (x - r) % 12 in iv)[:3]
            for q in range(int(L)):
                b = s.beats == 3 and q == 0 or s.beats != 3 and q % 2 == 0
                if b:
                    n = root if q % 4 == 0 else fifth
                    for i in bass: s.note(i, t0 + t + q, .6, n - (12 if i in ('pcb', 'cb', 'tuba') and n >= 40 + 12 else 0), v + 6)
                else:
                    for j, x in enumerate(mid): s.note(up[j % len(up)], t0 + t + q + j * .012, .4, x, v - 10)
    def stacc(s, t0, chords, ins, v, step=.5, off=.5, lo=62, hi=79):
        for t, L, r, iv in s.spans(chords):
            mid = sorted(x for x in range(lo, hi) if (x - r) % 12 in iv)[:3]; q = off
            while q < L - .01:
                for x in mid: s.note(ins, t0 + t + q, .22, x, v)
                q += step
    def arp(s, t0, chords, ins, v, step=.5, lo=48, width=26, down=True):
        for t, L, r, iv in s.spans(chords):
            seq = [x for x in range(lo + (r - lo) % 12, lo + width) if (x - r) % 12 in iv]; path = seq + (seq[-2:0:-1] if down else []); k = 0; q = 0
            while q < L - .01: s.note(ins, t0 + t + q, 1.6, path[k % len(path)], v + (8 if q == 0 else 0) - k % 2 * 4); q += step; k += 1
    def bass(s, t0, chords, ins, v, walk=False):
        for t, L, r, iv in s.spans(chords):
            root = 40 + (r - 4) % 12
            for i in ins: s.note(i, t0 + t, L * .96, root - (12 if i in ('cb', 'tuba') and root > 45 else 0), v)
    def counter(s, t0, chords, ins, v, start, lo, hi, step=2):
        """controcanto: una linea che scende e risale per gradi sulle note dell'accordo"""
        x = start; di = -1
        for t, L, r, iv in s.spans(chords):
            q = 0
            while q < L - .01:
                c = [y for y in range(lo, hi + 1) if (y - r) % 12 in iv]; w = [y for y in c if (y - x) * di > 0 and abs(y - x) <= 5]; y = min(w, key=lambda y: abs(y - x)) if w else min(c, key=lambda y: abs(y - x)); di = -di if not w else di; x = y; s.note(ins, t0 + t + q, min(step, L - q) * .97, x, v); q += step
    def gliss(s, t, dur, lo, hi, ins='harp', v=70, scale=(0, 2, 4, 5, 7, 9, 11), key=0):
        ns = [x for x in range(lo, hi + 1) if (x - key) % 12 in scale]
        for k, x in enumerate(ns): s.note(ins, t + dur * k / len(ns), 1.2, x, v + 22 * k / len(ns))
    def perc(s, t0, bars, style, v):
        D = lambda t, n, vv, d=.3: s.note('drum', t, d, n, vv); B = s.beats
        for b in range(bars):
            t = t0 + b * B
            if 'sleigh' in style:
                for q in range(B * 2): D(t + q * .5, 83, v + (10 if q % 2 == 0 else -12))
            if 'tamb' in style:
                for q in range(1, B, 2): D(t + q, 54, v - 4)
            if 'tri' in style: D(t, 81, v - 14, 1)
            if 'snare' in style:
                for q, a in ((1, 0), (1.5, -22), (3, 2), (3.5, -20), (3.75, -24)) if B == 4 else ((1, -8), (2, -4), (2.5, -22)): D(t + q, 38, v - 16 + a)
            if 'train' in style:
                for q in range(B * 4): D(t + q * .25, 27 if q % 4 == 2 else 38, v - (12 if q % 4 == 0 else 26 if q % 2 else 20), .1)
            if 'wood' in style:
                for q, n in ((0, 72), (.5, 67), (1, 72), (1.5, 72), (2, 67), (2.5, 72), (3, 72), (3.5, 67)) if B == 4 else ((0, 67), (1, 72), (2, 72)): s.note('wood', t + q, .2, n, v - 8 - (0 if q % 1 == 0 else 10))
            if 'clap' in style:
                for q in range(1, B, 2): D(t + q, 39, v - 4)
            if 'gran' in style: s.note('gran', t, 1, 41, v - 4)
            if 'timp' in style: s.note('timp', t, .9, s.tn[0], v - 2); (B == 4 and s.note('timp', t + 2, .9, s.tn[1], v - 10))
        if 'cym' in style: D(t0, 59, v - 4, 4)
        if 'roll' in style:
            for q in range(16): s.note('timp', t0 + bars * B - 4 + q * .25, .3, s.tn[1], 34 + q * 3.6)
    def midi(s, fam, f):
        mf = mido.MidiFile(ticks_per_beat=960); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(s.bpm))); m = []; ch = {}
        for i in sorted({e[0] for e in s.ev if I[e[0]][2] == fam}):
            c = 9 if i in ('drum', 'brush') else [x for x in range(16) if x != 9 and x not in ch.values()][0]; ch[i] = c; bk, pr, _, vol, pan, _ = I[i]
            if c != 9: m.append((0, 0, mido.Message('control_change', channel=c, control=0, value=bk)))
            m += [(0, .1, mido.Message('program_change', channel=c, program=pr)), (0, .2, mido.Message('control_change', channel=c, control=7, value=int(min(127, 100 * vol)))), (0, .2, mido.Message('control_change', channel=c, control=10, value=int(64 + 60 * pan)))]
        for i, t, d, n, v in s.ev:
            if I[i][2] == fam: t += .1; m += [(t, 2, mido.Message('note_on', channel=ch[i], note=max(0, min(127, n)), velocity=v)), (t + max(.05, d), 1, mido.Message('note_off', channel=ch[i], note=max(0, min(127, n))))]
        m.sort(key=lambda x: (x[0], x[1])); last = 0
        for t, _, x in m: tk = round(t * 960); x.time = tk - last; last = tk; tr.append(x)
        mf.save(f)
def fluid(mid, wav, gain=.5): subprocess.run(['fluidsynth', '-ni', '-q', '-g', str(gain), '-r', str(SR), '-o', 'synth.reverb.active=0', '-o', 'synth.chorus.active=0', '-o', 'synth.dynamic-sample-loading=1', '-o', 'synth.polyphony=512', '-T', 'wav', '-O', 'float', '-F', wav, SF, mid], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); return sf.read(wav, always_2d=True)[0]
def hall(sec, damp, seed=4, pre=.018):
    """risposta di una sala: primi rimbalzi sulle pareti e coda che perde gli acuti"""
    g = np.random.default_rng(seed); n = int(sec * 1.5 * SR); t = np.arange(n) / SR; out = np.zeros((n + int(pre * SR), 2))
    for c in range(2):
        x = np.zeros(n)
        for f0, f1, k in ((60, 300, 1.05), (300, 1200, 1), (1200, 4000, damp), (4000, 11000, damp * .55)): x += sosfilt(butter(2, [f0, f1], 'band', fs=SR, output='sos'), g.standard_normal(n)) * np.exp(-6.9 * t / (sec * k)) * (1 if f0 < 1200 else .8)
        for _ in range(14): i = int(g.uniform(.004, .075) * SR); x[i] += g.choice([-1, 1]) * g.uniform(2, 5) * np.exp(-i / SR / .05)
        out[int(pre * SR):, c] = x
    return out / np.sqrt((out ** 2).sum(0)).max()
def filt(x, kind, f, order=2): return sosfilt(butter(order, f, kind, fs=SR, output='sos'), x, axis=0)
def comp(x, thr=-20, ratio=2.2, att=.012, rel=.18):
    """compressore dolce: tiene insieme l'orchestra senza schiacciarla"""
    e = np.abs(x).max(1); k = 64; m = len(e) // k; e = e[:m * k].reshape(m, k).max(1); g = np.zeros(m); y = 0; aa, ar = np.exp(-k / SR / att), np.exp(-k / SR / rel)
    for i in range(m): y = (aa if e[i] > y else ar) * y + (1 - (aa if e[i] > y else ar)) * e[i]; db = 20 * np.log10(y + 1e-9); g[i] = -(db - thr) * (1 - 1 / ratio) if db > thr else 0
    return x * 10 ** (np.interp(np.arange(len(x)), np.arange(m) * k + k / 2, g) / 20)[:, None]
IR = {}
def render(s, name, sec=2.0, mix={}, bright=0, dry=False):
    out = None; wet = None
    for fam in SEND:
        if not any(I[e[0]][2] == fam for e in s.ev): continue
        s.midi(fam, f'{T}/{name}-{fam}.mid'); x = fluid(f'{T}/{name}-{fam}.mid', f'{T}/{name}-{fam}.wav')
        if fam in ('tasti', 'colpi'): x = filt(x, 'high', 70)
        if fam == 'archi': x = x + .25 * filt(x, 'high', 3200, 1) + .12 * filt(x, 'low', 180, 1)
        if fam == 'fiati': x = x + .18 * filt(x, 'high', 2600, 1)
        g = mix.get(fam, 1); x = x * g; w = x * SEND[fam]
        if out is None: out, wet = x, w
        else:
            n = max(len(out), len(x)); out, wet = [np.pad(a, ((0, n - len(a)), (0, 0))) + np.pad(b, ((0, n - len(b)), (0, 0))) for a, b in ((out, x), (wet, w))]
    if dry: return out
    if sec not in IR: IR[sec] = hall(sec, .62)
    r = np.stack([fftconvolve(wet[:, c], IR[sec][:, c]) for c in range(2)], 1); out = np.pad(out, ((0, len(r) - len(out)), (0, 0))) + r * 1.15
    out = filt(out, 'high', 34); mid, side = out.mean(1, keepdims=True), (out[:, :1] - out[:, 1:]) / 2; out = np.hstack([mid + side * .9, mid - side * .9]); out = out / (np.sqrt((out ** 2).mean()) + 1e-9) * .1
    if bright: out = out + bright * filt(out, 'high', 5000, 1)
    return comp(out)
