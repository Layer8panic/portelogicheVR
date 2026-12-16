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

## Texture (`assets/textures/`)
Fonte: [Poly Haven](https://polyhaven.com) – tutte CC0 (copiate dai mirror CC0 di *zuujis-cc0*), ridimensionate a 1024 px (alcune normal map a 512 px).

`herringbone_parquet`, `wood_floor_worn`, `fine_grained_wood` (mobili e banchi), `weathered_plank_siding`, `dark_wood`, `red_brick_03`, `rock_wall_08`, `snow_02`, `velour_velvet`, `knitted_fleece`.

## Luce ambiente (`assets/env/`)
HDRI di [Poly Haven](https://polyhaven.com) (CC0), 1k: *fireplace* (casa) e *carpentry_shop_01* (fabbrica). Servono solo per i riflessi su oro, metallo, vetro e vernici.

## Librerie
- [three.js](https://threejs.org) r170 – licenza MIT
- [cannon-es](https://github.com/pmndrs/cannon-es) 0.20 – licenza MIT

Caricate dal CDN jsDelivr, nessuna installazione richiesta.

## Personaggi
Babbo Natale, gli elfi e le renne sono modelli originali creati con il codice (nessun personaggio protetto da copyright). La renna capofila, *Stella*, porta una lanterna a forma di stella dorata.

## Video di presentazione
`media/presentazione.mp4` è stato registrato direttamente dal gioco (Chrome senza schermo, 30 fps a passo fisso). L'audio è quello del gioco: voci doppiate, effetti e brani registrati nei tempi in cui il gioco li suona (tutti CC0 o Apache 2.0, vedi sopra). Caratteri dei titoli: Poppins (SIL Open Font License).
