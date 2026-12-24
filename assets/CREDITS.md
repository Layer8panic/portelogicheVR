# Crediti delle risorse

Le risorse esterne sono in pubblico dominio (CC0 1.0), tranne dove è scritto diversamente. Le citiamo comunque tutte.

## Musiche (`assets/audio/music/`)
Brani di pubblico dominio, arrangiati e suonati per questo gioco da `tools/musica.py` con FluidSynth e il banco di suoni **MuseScore General HQ** di S. Christian Collins, derivato da FluidR3 GM di Frank Wen (licenza MIT). I brani dei reparti hanno due versioni: `_a` sommessa, `_b` piena.

| File | Brano | Dove si sente |
|---|---|---|
| `ufficio.mp3` | *We Wish You a Merry Christmas* (tradizionale inglese) | Ufficio |
| `r1_a`, `r1_b` | *Jingle Bells* (J. L. Pierpont, 1857) | Reparto 1, Nastri |
| `r2_a`, `r2_b` | *Marcia* dallo *Schiaccianoci* (P. I. Čajkovskij, 1892) | Reparto 2, Officina |
| `r3_a`, `r3_b` | *Deck the Halls* (tradizionale gallese) | Reparto 3, Stazione |
| `r4_a`, `r4_b` | *Danza della Fata Confetto* dallo *Schiaccianoci* (P. I. Čajkovskij, 1892) | Reparto 4, Dolci |
| `r5_a`, `r5_b` | *Tu scendi dalle stelle* (A. M. de' Liguori, 1754) | Reparto 5, Polvere di stelle |
| `r6_a`, `r6_b` | *Carol of the Bells* (M. Leontovyč, 1916) | Reparto 6, Incarto |
| `r7_a`, `r7_b` | *Joy to the World* (L. Mason, 1839) | Reparto 7, Spedizioni |
| `albero_a`, `albero_b` | *O Tannenbaum* (tradizionale tedesco) | Sotto l'albero, prima e dopo la stella |
| `silent.mp3` | *Silent Night* (F. X. Gruber, 1818) | Salotto |
| `slitta.mp3` | *We Wish You a Merry Christmas*, versione grande | Cortile e volo |
| `laboratorio.mp3` | *Deck the Halls*, versione per vibrafono e trio | Laboratorio |

## Effetti sonori (`assets/audio/sfx/`)
Quasi tutti escono da `tools/suoni.py`:
- martelletti, cremagliere, incudini, sonagli, campanelle, alberi di campanelle e legni sono registrazioni vere della [**Versilian Community Sample Library**](https://github.com/sgossner/VCSL) (CC0 1.0);
- fanfare, note della tabella, arpa e carillon sono suonati con MuseScore General HQ (MIT);
- biscotti, latte, motori, vapore, fuoco, vento, neve e magia sono costruiti con piccoli modelli fisici;
- il brusio degli elfi e gli "Evviva!" sono voci sintetiche di Kokoro (Apache 2.0).

`click`, `on`, `off`, `clang`, `thud`, `soft`, `tap`, `paper`, `whoosh`, `glass`, `boing`, `applause`, `fireworks` e `clocktick` vengono da [**sfx-kit** di wyzowl](https://github.com/wyzowl/sfx-kit) (CC0 1.0).

## Voci (`assets/audio/voce/`)
Voci sintetiche italiane generate con [Kokoro 82M](https://github.com/thewh1teagle/kokoro-onnx) (licenza Apache 2.0), poi trattate con ffmpeg. Nessuna persona reale è stata imitata.

## Texture (`assets/tex/`)
- Foto di partenza di [Poly Haven](https://polyhaven.com) (CC0), in `tools/foto/`: `herringbone_parquet`, `wood_floor_worn`, `fine_grained_wood`, `weathered_plank_siding`, `dark_wood`, `red_brick_03`, `rock_wall_08`.
- *Leather05*, *Metal08* e *Marble01* di [ambientCG](https://ambientcg.com) (CC0).
- Contorni dei continenti del mappamondo: [Natural Earth](https://www.naturalearthdata.com) (pubblico dominio).
- Carta da parati, tappeti, maglia, rami d'abete, iride, biscotti e grana fine: disegnati dal codice in `tools/textures.py`.

## Librerie
- [three.js](https://threejs.org) r170 – licenza MIT
- [cannon-es](https://github.com/pmndrs/cannon-es) 0.20 – licenza MIT
- [meshoptimizer](https://github.com/zeux/meshoptimizer) 1.3 – licenza MIT

- Modelli di mani e controller in `app/xr/`: [WebXR Input Profiles](https://github.com/immersive-web/webxr-input-profiles) – licenza MIT

Incluse in `app/app.js`, insieme al decodificatore Basis Universal (Apache 2.0) in `app/basis/`.

## Personaggi
Babbo Natale, gli elfi e le renne sono modelli originali creati con il codice (nessun personaggio protetto da copyright). La renna capofila, *Stella*, porta una lanterna a forma di stella dorata.

## Video
`media/gameplay.mp4` è girato dentro il gioco, fotogramma per fotogramma, con i suoni che il gioco fa in quel momento.
