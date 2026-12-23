# Crediti delle risorse

Tutte le risorse esterne usate nel progetto sono rilasciate in **pubblico dominio (CC0 1.0)**: si possono usare, modificare e ridistribuire anche a scopo commerciale, senza obbligo di attribuzione. Le citiamo comunque per correttezza.

## Musiche (`assets/audio/music/`)
Fonte: [OpenGameArt.org](https://opengameart.org), brani con licenza CC0 (copiati dai mirror CC0 di *zuujis-cc0* su GitHub). Volume normalizzato con ffmpeg.

| File | Brano | Autore | Dove si sente |
|---|---|---|---|
| `office.mp3` | *Bells of Winter* (Fantasy Song Pack Vol. 1) | troubadour | Ufficio di Babbo Natale |
| `factory_a.mp3` | *Cheerful Christmas Time* | Tarush Singhal | Fabbrica (prime stazioni) |
| `factory_b.mp3` | *Every Xmas Merry Xmas* | congusbongus | Fabbrica (ultime stazioni) e Laboratorio |
| `living.mp3` | *Calm fireplace guitar song* | ShggothSlave | Salotto con latte e biscotti |
| `finale.mp3` | *Merry Early Christmas* | Pro Sensory | Cortile e partenza della slitta |
| `wind.mp3` | *Winter Wind* (ambiente) | wipics | Vento all'esterno |

Se un file non si carica, il gioco usa un carillon sintetizzato in tempo reale (melodie tradizionali di pubblico dominio).

## Effetti sonori (`assets/audio/sfx/`)
- 39 effetti da [**sfx-kit** di wyzowl](https://github.com/wyzowl/sfx-kit) – licenza CC0 1.0.
- `crunch1-3.mp3` (passi sulla neve) da *58 random sound effects* su OpenGameArt – CC0.

Se un file non si carica, viene usato il suono sintetizzato equivalente.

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

Incluse in `app/app.js`, insieme al decodificatore Basis Universal (Apache 2.0) in `app/basis/`.

## Personaggi
Babbo Natale, gli elfi e le renne sono modelli originali creati con il codice (nessun personaggio protetto da copyright). La renna capofila, *Stella*, porta una lanterna a forma di stella dorata.

## Video di presentazione
`media/presentazione.mp4` è girato dentro il gioco, fotogramma per fotogramma. Voci: Kokoro (Apache 2.0). Musica ed effetti: quelli del gioco (CC0).
