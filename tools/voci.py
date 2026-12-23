#!/usr/bin/env python3
"""Registra le battute del copione con Kokoro (voci italiane, licenza Apache 2.0).
Uso: python3 tools/voci.py battute.json kokoro-v1.0.onnx voices-v1.0.bin   (battute.json = [[chi, testo], ...]; chi: "S" o numero dell'elfo)"""
import sys, json, os, hashlib, re, subprocess, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/audio/voce'); os.makedirs(out, exist_ok=True)
k = Kokoro(sys.argv[2], sys.argv[3]); idx = {}
SAY = [('XNOR', 'ics nor'), ('NAND', 'nend'), ('AND', 'end'), ('XOR', 'ics or'), ('NOR', 'nor'), ('NOT', 'not'), ('OR', 'or')]
def spoken(t):
    for a, b in SAY: t = re.sub(rf'\b{a}\b', b, t)
    for a in ('OPPURE', 'DIVERSI', 'UGUALI'): t = t.replace(a, a.lower())
    t = t.replace('Ciuf ciuf', 'Ciùf ciùf').replace('Oh oh oh', 'Oh, oh, oh').replace('Shhh', 'Sss').replace('legno E la', 'legno e la').replace('vuol dire E:', 'vuol dire e:').replace('…', '...').replace('Uhm', 'Ehm')
    return re.sub(r'\bB\b', 'bi', re.sub(r'\bY\b', 'ìpsilon', t))
for who, text in json.load(open(sys.argv[1])):
    key = hashlib.md5(f'{who}|{text}'.encode()).hexdigest()[:10]; f = f'{out}/{key}.mp3'; santa = who == 'S'; p = 0.86 if santa else 1.13 + (int(who) % 4) * .05
    if not os.path.exists(f):
        a, sr = k.create(spoken(text), voice='im_nicola' if santa else 'if_sara', speed=(.98 if santa else 1.06) / p, lang='it'); a = a / (np.abs(a).max() + 1e-6) * .9; sf.write('/tmp/v.wav', a, sr)
        fx = f'asetrate={int(sr * p)},aresample=44100,' + ('bass=g=4:f=130,aecho=0.8:0.5:28:0.10' if santa else 'highpass=f=140,treble=g=2:f=5000') + ',silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-17:TP=-1.5'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '/tmp/v.wav', '-af', fx, '-ar', '44100', '-ac', '1', '-b:a', '64k', f], check=True)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], capture_output=True, text=True).stdout); idx[f'{who}|{text}'] = [key, round(d, 2)]
json.dump(idx, open(f'{out}/indice.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(idx), 'battute', round(sum(v[1] for v in idx.values())), 'secondi')
