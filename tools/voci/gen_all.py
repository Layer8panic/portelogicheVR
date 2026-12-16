import json, os, sys
from render_voice import render
OUT = __import__('os').path.join(__import__('os').path.dirname(__file__), '../../assets/audio/voci'); os.makedirs(OUT, exist_ok=True)
def fnv(s):
    h = 0x811c9dc5
    for b in s.encode('utf-8'): h ^= b; h = (h * 0x01000193) & 0xffffffff
    return f'{h:08x}'
L = json.load(open(__import__('os').path.join(__import__('os').path.dirname(__file__), 'battute.json'))); idx = {}
ip = OUT + '/index.json'
if os.path.exists(ip): idx = json.load(open(ip))
for n, (cid, text) in enumerate(L):
    key = fnv(cid + '|' + text.strip()); f = f'{OUT}/{cid}_{key}.mp3'
    if f'{cid}_{key}' in idx and os.path.exists(f): continue
    idx[f'{cid}_{key}'] = round(render(cid, text, f), 2)
    if n % 10 == 0: json.dump(idx, open(ip, 'w')); print(n, len(L), flush=True)
json.dump(idx, open(ip, 'w'), separators=(',', ':')); print('DONE', len(idx))
