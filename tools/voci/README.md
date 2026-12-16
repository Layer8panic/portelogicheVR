# Doppiaggio dei personaggi

Le battute del gioco sono doppiate in anticipo: ogni battuta è un file `assets/audio/voci/<voce>_<hash>.mp3`, e `index.json` ne riporta la durata. Il gioco calcola lo stesso hash (FNV-1a a 32 bit di `voce|testo`) e, se il file esiste, lo suona in 3D dalla testa del personaggio. Se il file non c'è, usa i "blip" cantilenati.

## Voci
| Personaggio | Voce |
|---|---|
| Babbo Natale (`santa`) | *im_nicola* + un po' di *em_santa* e *pm_santa*, più lenta e più grave |
| Elfi `elf0`…`elf8` (Zenzero, Bottoncino, Fischietto, Fiocco, Brina, Pesetta, Tastino, Neve, Pino) | miscele di *if_sara* e *im_nicola*, ciascuna con altezza e velocità sue (vedi `voices_cfg.py`) |

Modello: **Kokoro-82M** (Apache 2.0), pacchetto ONNX `kokoro-multi-lang-v1_0` di sherpa-onnx (release GitHub `k2-fsa/sherpa-onnx`, tag `tts-models`).

## Rigenerare le voci (dopo aver cambiato un testo)
1. Scarica ed estrai `kokoro-multi-lang-v1_0.tar.bz2` e imposta `KOKORO_DIR` sulla cartella.
2. Aggiorna `battute.json` (coppie `[voce, testo]`).
3. `pip install onnxruntime numpy` e serve `ffmpeg` con `rubberband`.
4. `python3 gen_all.py`: crea solo i file che mancano e aggiorna `index.json`.

`g2p_it.py` trascrive l'italiano in fonemi IPA (accento, c/g dolci, gn, gli, sc, z, s sonora, dittonghi). Le parole sdrucciole sono nell'elenco `ACCENTED`: se una parola viene accentata male, aggiungila lì.
