# Crediti delle risorse

Le risorse esterne sono in pubblico dominio (CC0 1.0), tranne dove è scritto diversamente. Le citiamo comunque tutte.

## Musiche (`assets/audio/music/`)
Canti di Natale di pubblico dominio, arrangiati e suonati per questo gioco da `tools/musica.py` con FluidSynth e il banco di suoni **FluidR3 GM** di Frank Wen (licenza MIT).

| File | Brano | Dove si sente |
|---|---|---|
| `ufficio.mp3` | *We Wish You a Merry Christmas* (tradizionale inglese) | Ufficio |
| `jingle.mp3` | *Jingle Bells* (J. L. Pierpont, 1857) | Stazioni 1 e 2 |
| `deck.mp3` | *Deck the Halls* (tradizionale gallese) | Stazioni 3 e 4, Laboratorio |
| `carol.mp3` | *Carol of the Bells* (M. Leontovyč, 1916) | Stazioni da 5 a 7 |
| `albero.mp3` | *O Tannenbaum* (tradizionale tedesco) | Sotto l'albero |
| `silent.mp3` | *Silent Night* (F. X. Gruber, 1818) | Salotto |
| `slitta.mp3` | *We Wish You a Merry Christmas*, versione grande | Cortile e volo |

## Effetti sonori (`assets/audio/sfx/`)
- Effetti da [**sfx-kit** di wyzowl](https://github.com/wyzowl/sfx-kit), licenza CC0 1.0, e `crunch1-3` da *58 random sound effects* su OpenGameArt, CC0.
- Tamburo, trombetta, giostra, carillon, trenino, note della tabella, vento, camino, passi e altri: prodotti da `tools/musica.py` (sintesi e FluidR3 GM, MIT).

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

## Video di presentazione
`media/presentazione.mp4` è girato dentro il gioco, fotogramma per fotogramma. Voci: Kokoro (Apache 2.0). Musica ed effetti: quelli della versione 5 (CC0).
