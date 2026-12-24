# 🎄 Porte Logiche VR – La Fabbrica di Babbo Natale

Esperienza **WebXR** per **Meta Quest 3 / 3S** (funziona anche su PC) che insegna le **porte logiche** giocando. È la Vigilia, un fulmine ha spento la fabbrica dei giocattoli e ha fatto saltare le porte logiche delle sette macchine. Chi gioca le rimette al loro posto, scopre come ragionano e riavvia un reparto alla volta: la linea riparte, i pacchi si accumulano sotto l'albero e il cavallino a dondolo di Giulia arriva fino alla slitta.

▶ **Gioca:** https://layer8panic.github.io/portelogicheVR/

🎬 Video di 60 secondi (girato con la versione 5, prima che le stazioni venissero rifatte): [media/presentazione.mp4](media/presentazione.mp4)

## Come si gioca
- **Nel visore:** apri il link nel browser del Quest e premi **ENTRA AL POLO NORD**. Mani o controller, come preferisci: afferra leve, ruote, chiavi e pacchi, premi i pulsanti con le dita. Joystick sinistro per camminare, destro per girarti, tasto `A` per saltare una battuta. A mani nude non serve nessuna levetta: ogni scena ti mette già davanti alla macchina, e girando un palmo verso il viso compaiono tre pulsanti (salta, ripeti, al posto). Si può giocare anche da seduti, la scena si alza da sola quanto basta.
- **Senza visore** (PC, tablet, telefono): si gioca nella pagina. Clicca o tocca comandi e blocchi, trascina leve e pacchi, trascina il vuoto per guardarti intorno. Al PC le frecce camminano, `A` e `B` cambiano gli ingressi, `Invio` salta la battuta.

La storia va avanti da sola: nessun pulsante "Avanti". Solo alla fine si sceglie se ricominciare o giocare nel Laboratorio.

### Il percorso
1. **Ufficio di Babbo Natale**: la missione, e una lanterna per provare con le mani che cosa sono 1 e 0.
2. **La fabbrica**: una catena di montaggio con sette macchine, dalla porta più semplice alla più difficile, unite dal nastro che gira intorno all'albero. Si gioca spalle al muro, con il Grande Albero sullo sfondo.

| # | Porta | Macchina | Che cosa si monta |
|---|---|---|---|
| 1 | NOT | Il nastro trasportatore: se il sensore vede un ostacolo si ferma | la NOT |
| 2 | AND | L'officina: con legno e vernice il ceppo diventa un giocattolo | la AND |
| 3 | OR | Il trenino: per partire basta un motore | si sceglie tra AND e OR |
| 4 | NAND | La macchina dei dolci: si ferma solo con i due sacchi pieni | una NOT dopo la AND |
| 5 | NOR | La polvere di stelle: si accende solo al buio, con le due lampade spente | una NOT dopo la OR |
| 6 | XOR | L'incarto: un nastro solo, rosso o verde | la XOR al posto della OR |
| 7 | XNOR | L'etichetta: stesso simbolo della letterina | si costruisce da soli: XOR e poi NOT |

   Ogni stazione ha tre tempi. **Monta**: si prende il blocco dal vassoio e si infila nella presa dorata del quadro; se è quello sbagliato l'elfo spiega perché. **Scopri**: si provano le combinazioni, i fili si accendono e la tabella di verità si riempie da sola sulla lavagna; prima dell'ultima riga un elfo chiede di indovinare il risultato. **Riavvia**: con gli ingressi giusti si preme il pulsante rosso, il reparto riparte e si riaccende un anello dell'albero.

   Man mano la fabbrica torna viva: il nastro che gira intorno all'albero porta giocattoli sempre diversi da un reparto all'altro, gli elfi che erano fermi si rimettono al lavoro, il trenino sospeso riparte e la musica di ogni reparto passa da un carillon all'orchestra intera.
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
- **Versione per il visore**: tutto quello che ha un colore pieno si disegna in una chiamata sola per spicchio di sala, i cartelli stanno in un foglio unico e il corpo di un elfo passa da una quarantina di pezzi a una decina. Gli elfi lontani hanno pochi triangoli ma si muovono lo stesso, da vicino torna tutto il dettaglio. Al caricamento le forme più fitte vengono alleggerite, senza che si veda la differenza.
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
media/                video del gioco
```

### Modificare il gioco
```bash
npm install && npm run build      # dopo aver cambiato qualcosa in src/
```
Se si spostano muri o mobili bisogna rifare anche la luce: istruzioni in `tools/light/LEGGIMI.md`.

## Musica e suoni
Ogni reparto ha il suo classico di Natale in due vesti che vanno a tempo tra loro: sommessa quando la macchina è ferma, piena dopo il riavvio (`tools/musica.py`). Gli effetti hanno tutti lo stesso volume percepito e le note si accordano al brano del momento (`tools/suoni.py`). In fabbrica i rumori di fondo dicono a che punto si è: prima una sala vuota, poi martelletti, cremagliere e chiacchiere di elfi.

## Crediti
Musiche natalizie tradizionali arrangiate per il gioco, effetti e texture liberi, voci generate con Kokoro: dettagli in [assets/CREDITS.md](assets/CREDITS.md). Librerie: three.js, cannon-es e meshoptimizer (MIT). Personaggi originali creati con il codice.
