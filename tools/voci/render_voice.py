import subprocess, os, numpy as np, wave
from kokoro_it import speak, save, f0, SR
from voices_cfg import CHARS
def render(cid, text, out_mp3, keep_wav=None):
    c = CHARS[cid]; a = speak(text, c['mix'], c['speed']); tmp = out_mp3 + '.wav'; save(a, tmp)
    af = f"rubberband=pitch={c['pitch']}:formant=shifted:pitchq=quality,highpass=f=70" + (',' + c['eq'] if c.get('eq') else '') + ',dynaudnorm=f=150:g=7,volume=0.95'
    subprocess.run(['ffmpeg', '-y', '-nostdin', '-v', 'error', '-i', tmp, '-af', af, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k', out_mp3], check=True)
    if keep_wav: subprocess.run(['ffmpeg', '-y', '-nostdin', '-v', 'error', '-i', out_mp3, keep_wav], check=True)
    os.remove(tmp)
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out_mp3], capture_output=True, text=True).stdout)
if __name__ == '__main__':
    t = 'Ciao! Per imbottire gli orsetti servono l\'imbottitura e il filo. Gira tutte e due le ruote!'
    for cid in CHARS:
        d = render(cid, t if cid != 'santa' else 'Oh oh oh! Benvenuto nel mio ufficio al Polo Nord!', f'/tmp/v_{cid}.mp3', f'/tmp/v_{cid}.wav')
        w = wave.open(f'/tmp/v_{cid}.wav'); a = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
        print(cid, round(d, 1), 's  f0', round(f0(a, w.getframerate())))
