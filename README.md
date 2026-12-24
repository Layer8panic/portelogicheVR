# 🎄 Porte Logiche VR – La Fabbrica di Babbo Natale

Esperienza **WebXR** per **Meta Quest 3 / 3S** (funziona anche su PC) che insegna le **porte logiche** giocando: è la Vigilia e manca un regalo solo, il cavallino a dondolo di Giulia. Lo costruisce chi gioca, facendolo passare da sette macchine comandate ognuna da una porta logica, e ogni macchina che riparte riaccende un anello del Grande Albero.

▶ **Gioca:** https://layer8panic.github.io/portelogicheVR/

🎬 Video di 60 secondi (girato con la versione 5, prima che le stazioni venissero rifatte): [media/presentazione.mp4](media/presentazione.mp4)

## Come si gioca
- **Nel visore:** apri il link nel browser del Quest e premi **ENTRA AL POLO NORD**. Mani o controller, come preferisci: afferra leve, ruote, chiavi e pacchi, premi i pulsanti con le dita. Joystick sinistro per camminare, destro per girarti, tasto `A` per saltare una battuta. A mani nude non serve nessuna levetta: ogni scena ti mette già davanti alla macchina, e girando un palmo verso il viso compaiono tre pulsanti (salta, ripeti, al posto). Si può giocare anche da seduti, la scena si alza da sola quanto basta.
- **Al PC:** clic sui comandi, trascina gli oggetti, trascina il vuoto per guardarti intorno, rotellina per lo zoom, frecce per camminare. `A` e `B` cambiano gli ingressi, `Invio` salta la battuta.

La storia va avanti da sola: nessun pulsante "Avanti". Solo alla fine si sceglie se ricominciare o giocare nel Laboratorio.

### Il percorso
1. **Ufficio di Babbo Natale**: la missione, e una lanterna per provare con le mani che cosa sono 1 e 0.
2. **La fabbrica**: una catena di montaggio con sette macchine, dalla porta più semplice alla più difficile, unite dal nastro che gira intorno all'albero. Si gioca spalle al muro, con il Grande Albero sullo sfondo.

| # | Porta | Macchina |
|---|---|---|
| 1 | NOT | Il nastro trasportatore: se il sensore vede un ostacolo si ferma |
| 2 | AND | L'officina: con legno e vernice il ceppo diventa un cavallino |
| 3 | OR | Il trenino: porta il cavallino al reparto dolci, basta un motore |
| 4 | NAND | La macchina dei dolci: si ferma solo con i due sacchi pieni |
| 5 | NOR | Il controllo qualità: né rotto né sporco |
| 6 | XOR | L'incarto: un nastro solo, rosso o verde |
| 7 | XNOR | L'etichetta: stesso simbolo della letterina |

   In ogni stazione si provano le combinazioni e la tabella di verità si riempie da sola sulla lavagna. Prima dell'ultima riga un elfo chiede di indovinare il risultato. Ogni macchina riparata riaccende un anello di luci dell'albero.
3. **Sotto l'albero**: si accende la stella.
4. **Salotto**: pausa davanti al fuoco, con il carrellino dei dolci. Biscotti o latte: basta prenderli.
5. **Cortile**: chi gioca mette il regalo nel sacco di Babbo Natale, poi la slitta parte sotto l'aurora boreale.
6. **Laboratorio**: gioco libero con tutte e sette le porte, più le **missioni di Pino**: dieci situazioni in cui bisogna scegliere la porta giusta, con il banco che la prova da solo riga per riga.

Dal pannello si può scrivere il nome di chi gioca, scaricare i **risultati** in un file per Excel e stampare l'**attestato**. I risultati restano solo nella pagina aperta: non vengono salvati né inviati. Con **Scarica per usarlo senza internet** il gioco (circa 60 MB) resta nel dispositivo e poi parte anche senza rete.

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
- **Versione per il visore**: le macchine e gli elfi lontani si disegnano in una o due chiamate, da vicino torna tutto il dettaglio. Al caricamento le forme più fitte vengono alleggerite, senza che si veda la differenza.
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
Musiche natalizie tradizionali arrangiate per il gioco, effetti e texture liberi, voci generate con Kokoro: dettagli in [assets/CREDITS.md](assets/CREDITS.md). Librerie: three.js, cannon-es e meshoptimizer (MIT). Personaggi originali creati con il codice.
