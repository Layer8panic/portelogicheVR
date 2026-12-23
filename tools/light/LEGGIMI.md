# Ricalcolare la luce
Serve solo se cambiano geometrie fisse o luci.
1. Compila la versione di prova: `node tools/build.mjs --dev app/app.dev.js` e aprila (una copia di `index.html` che carica `app.dev.js`) con `?bake`.
2. In console esegui il contenuto di `export.js` con `__ev(...)`: restituisce, per *home* e *factory*, `json`, `scene`+`tris`, `points` e `index` (base64). Salvali in una cartella come `home.json`, `home.scene` (scene seguito da tris), `home.points`, `home.index`, e lo stesso per `factory`.
3. `python3 tools/light/bake.py CARTELLA percorso/toktx` (servono gcc, numpy, opencv e [KTX-Software](https://github.com/KhronosGroup/KTX-Software)).

Se i file non corrispondono alla geometria il gioco se ne accorge, usa le luci in tempo reale e lo scrive in console.
