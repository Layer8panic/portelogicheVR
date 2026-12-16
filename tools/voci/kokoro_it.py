"""Voci italiane con Kokoro-82M (Apache 2.0) eseguito da onnxruntime, fonetica da g2p_it."""
import re, numpy as np, onnxruntime as ort
from g2p_it import phonemize

D = '' + __import__('os').environ.get('KOKORO_DIR', 'kokoro-multi-lang-v1_0') + '/'
NAMES = 'af_alloy,af_aoede,af_bella,af_heart,af_jessica,af_kore,af_nicole,af_nova,af_river,af_sarah,af_sky,am_adam,am_echo,am_eric,am_fenrir,am_liam,am_michael,am_onyx,am_puck,am_santa,bf_alice,bf_emma,bf_isabella,bf_lily,bm_daniel,bm_fable,bm_george,bm_lewis,ef_dora,em_alex,ff_siwis,hf_alpha,hf_beta,hm_omega,hm_psi,if_sara,im_nicola,jf_alpha,jf_gongitsune,jf_nezumi,jf_tebukuro,jm_kumo,pf_dora,pm_alex,pm_santa,zf_xiaobei,zf_xiaoni,zf_xiaoxiao,zf_xiaoyi,zm_yunjian,zm_yunxi,zm_yunxia,zm_yunyang,em_santa'.split(',')
SR = 24000
VOC = {}
for line in open(D + 'tokens.txt', encoding='utf-8'):
    line = line.rstrip('\n')
    if not line: continue
    tok, idx = line[:-len(line.split(' ')[-1]) - 1], int(line.split(' ')[-1])
    VOC[tok] = idx
VOICES = np.fromfile(D + 'voices.bin', dtype=np.float32).reshape(54, 510, 256)
_o = ort.SessionOptions(); _o.intra_op_num_threads = 2
SESS = ort.InferenceSession(D + 'model.onnx', _o)


def kok_phon(text):
    """IPA in stile espeak -> simboli di Kokoro (affricate come un solo simbolo, r singola = ɾ)"""
    p = phonemize(text)
    p = p.replace('tʃ', 'ʧ').replace('dʒ', 'ʤ').replace('ts', 'ʦ').replace('dz', 'ʣ')
    p = re.sub(r'(?<!r)r(?!r)', 'ɾ', p)
    return p


def style(mix, n):
    v = sum(w * VOICES[NAMES.index(name)] for name, w in mix.items()) / sum(mix.values())
    return v[min(n, 509)][None, :]


def speak(text, mix, speed=1.0):
    parts = [p for p in re.split(r'(?<=[.!?…])\s+', text.strip()) if p.strip()]
    out = []
    for p in parts:
        ph = kok_phon(p)
        ids = [VOC[c] for c in ph if c in VOC][:500]
        if not ids: continue
        toks = np.array([[0] + ids + [0]], dtype=np.int64)
        a = SESS.run(None, {'tokens': toks, 'style': style(mix, len(ids)), 'speed': np.array([speed], dtype=np.float32)})[0].reshape(-1)
        out += [a, np.zeros(int(SR * 0.16), np.float32)]
    a = np.concatenate(out) if out else np.zeros(10, np.float32)
    return a


def f0(a, sr=SR):
    """altezza media della voce (Hz) con autocorrelazione sui tratti sonori"""
    fr = int(sr * 0.04); hop = fr // 2; vals = []
    for i in range(0, len(a) - fr, hop):
        x = a[i:i + fr] - a[i:i + fr].mean()
        if np.sqrt((x * x).mean()) < 0.02: continue
        c = np.correlate(x, x, 'full')[fr - 1:]; lo, hi = int(sr / 400), int(sr / 60)
        k = lo + np.argmax(c[lo:hi])
        if c[k] > 0.45 * c[0]: vals.append(sr / k)
    return float(np.median(vals)) if vals else 0.0


def save(a, path):
    import wave
    a = a / max(0.01, np.abs(a).max()) * 0.9
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((a * 32767).astype(np.int16).tobytes())
