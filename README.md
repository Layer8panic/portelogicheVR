# 🎄 Porte Logiche VR – La Fabbrica di Babbo Natale

Esperienza **WebXR** per **Meta Quest 3 / 3S** (funziona anche su PC) che insegna le **porte logiche** giocando: la tempesta ha spento il Grande Albero, e per riaccenderlo bisogna rimettere in moto le sette macchine degli elfi.

▶ **Gioca:** https://layer8panic.github.io/portelogicheVR/

🎬 Video di 60 secondi (girato con la versione precedente, la 5): [media/presentazione.mp4](media/presentazione.mp4)

## Come si gioca
- **Nel visore:** apri il link nel browser del Quest e premi **ENTRA AL POLO NORD**. Mani o controller, come preferisci: afferra leve, ruote, chiavi e pacchi, premi i pulsanti con le dita. Joystick sinistro per camminare, destro per girarti, tasto `A` per saltare una battuta.
- **Al PC:** clic sui comandi, trascina gli oggetti, trascina il vuoto per guardarti intorno, rotellina per lo zoom, frecce per camminare. `A` e `B` cambiano gli ingressi, `Invio` salta la battuta.

La storia va avanti da sola: nessun pulsante "Avanti". Solo alla fine si sceglie se ricominciare o giocare nel Laboratorio.

### Il percorso
1. **Ufficio di Babbo Natale**: la missione.
2. **La fabbrica**: sette macchine, dalla porta più semplice alla più difficile. Si gioca spalle al muro, con il Grande Albero sullo sfondo.

| # | Porta | Macchina |
|---|---|---|
| 1 | NOT | I lampioni del villaggio (leva del sole) |
| 2 | AND | La cioccolata calda (due rubinetti) |
| 3 | OR | Il trenino dei regali (due motori) |
| 4 | NAND | La macchina dei giocattoli (due sacchi da riempire) |
| 5 | NOR | La ninna nanna di Stella (tamburo e trombetta) |
| 6 | XOR | La giostra a due chiavi |
| 7 | XNOR | La macchina dei guanti |

   In ogni stazione si provano le combinazioni e la tabella di verità si riempie da sola sulla lavagna. Prima dell'ultima riga un elfo chiede di indovinare il risultato. Ogni macchina riparata riaccende un anello di luci dell'albero.
3. **Sotto l'albero**: si accende la stella.
4. **Salotto**: latte e biscotti.
5. **Cortile**: la slitta parte sotto l'aurora boreale.
6. **Laboratorio**: gioco libero con tutte e sette le porte.

## Pubblicare su GitHub Pages
1. *Settings → Pages* del repository.
2. *Source:* **Deploy from a branch**, branch **main**, cartella **/ (root)**.
3. Dopo un minuto il gioco è su `https://<utente>.github.io/portelogicheVR/`.

Per provarlo in locale serve un piccolo server (non basta aprire il file):
```bash
python3 -m http.server 8000   # poi apri http://localhost:8000
```

## Grafica
- **Luce precalcolata** con un path tracer scritto apposta (`tools/light/`): ombre morbide, rimbalzi e riflessi del fuoco sono già nei file, quindi il visore non li deve calcolare.
- **Texture** fino a 2048 px compresse in KTX2 (restano compresse anche in memoria), più una grana fine che si ripete ogni pochi centimetri: è quella che tiene i dettagli nitidi da vicino.
- **Aurora boreale** fatta di grandi tende di luce, stelle nitide anche nel visore, neve che scende da 26 metri mossa dalla scheda grafica, tetto della fabbrica in vetro.
- **Pelliccia a strati**, abeti con rami e aghi, volti modellati, occhi con cornea lucida.
- **Versione per il visore**: le macchine e gli elfi lontani si disegnano in una o due chiamate, da vicino torna tutto il dettaglio.
- **Tre livelli**: *leggera* (Quest), *alta* e *ultra* (PC). Il gioco sceglie da solo e scende di livello se la fluidità cala. Si può forzare dal pannello o con `?q=visore`, `?q=alta`, `?q=ultra`.
- **📷 Foto 8K** (PC): salva un'immagine da 7680 × 4320 pixel di quello che stai guardando.
- **Nessun CDN**: tutto è nel repository, anche i modelli di mani e controller, quindi non serve raggiungere altri siti.

L'8K è la risoluzione delle foto, non del visore: gli schermi del Quest 3 sono da 2064 × 2208 pixel per occhio.

## Struttura del progetto
```
index.html            pagina e pannello docente
app/                  gioco compilato (è questo che si carica)
src/                  sorgenti: core, audio, logic, world, game
assets/tex/           texture compresse KTX2
assets/light/         luce precalcolata
assets/audio/         musiche, effetti e voci
tools/                compilazione, texture, luce, voci e musica
docs/GUIDA_DOCENTE.md guida e idee per la lezione
media/                video di presentazione
```

### Modificare il gioco
```bash
npm install && npm run build      # dopo aver cambiato qualcosa in src/
```
Se si spostano muri o mobili bisogna rifare anche la luce: istruzioni in `tools/light/LEGGIMI.md`.

## Crediti
Musiche natalizie tradizionali arrangiate per il gioco, effetti e texture liberi, voci generate con Kokoro: dettagli in [assets/CREDITS.md](assets/CREDITS.md). Librerie: three.js e cannon-es (MIT). Personaggi originali creati con il codice.
