# 🎄 Porte Logiche VR – La Fabbrica di Babbo Natale

Esperienza **WebXR** per **Meta Quest 3 / 3S** (funziona anche su PC) che insegna le **porte logiche** giocando: Babbo Natale ha bisogno di te perché le macchine della fabbrica dei giocattoli si sono guastate.

▶ **Gioca:** https://layer8panic.github.io/portelogicheVR/

🎬 **Video di presentazione (60 s):** [media/presentazione.mp4](media/presentazione.mp4)

## Come si gioca
- **Nel visore:** apri il link nel browser del Quest, premi **ENTRA IN VR**. Si usano le mani o i controller: afferra, premi pulsanti, gira manopole, apri sportelli. Il joystick sinistro muove, il destro ruota.
- **Al PC:** trascina gli oggetti con il mouse (rotellina = distanza), clic sui comandi, trascina il vuoto per guardarti intorno. `Invio` = Avanti.

### Il percorso
1. **Ufficio di Babbo Natale** – la lista dei regali e la missione.
2. **La fabbrica** – 7 stazioni, una per porta: **NOT, AND, OR, XOR, NOR, XNOR, NAND**. Ogni macchina funziona davvero secondo la sua porta, con lavagna, tabella di verità ed elfo che spiega.
3. **🧪 Laboratorio delle porte logiche** – gioco libero con *tutte e sette* le porte: infila un blocco nella presa, prova gli interruttori A e B e guarda la lampada e la tabella di verità.
4. **Salotto** – latte e biscotti per Babbo Natale (si bevono e si mangiano davvero).
5. **Cortile** – Babbo Natale ti saluta faccia a faccia, sale sulla slitta e decolla con le renne.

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
- **Pelliccia a strati**, abeti con rami e aghi, neve che scintilla, aurora, volti modellati, occhi con cornea lucida.
- **Tre livelli**: *leggera* (Quest), *alta* e *ultra* (PC). Il gioco sceglie da solo e scende di livello se la fluidità cala. Si può forzare dal pannello o con `?q=visore`, `?q=alta`, `?q=ultra`.
- **📷 Foto 8K** (PC): salva un'immagine da 7680 × 4320 pixel di quello che stai guardando.
- **Nessun CDN**: tutto è nel repository, quindi non serve raggiungere altri siti.

L'8K è la risoluzione delle foto, non del visore: gli schermi del Quest 3 sono da 2064 × 2208 pixel per occhio.

## Struttura del progetto
```
index.html            pagina e pannello docente
app/                  gioco compilato (è questo che si carica)
src/                  sorgenti: core, audio, logic, world, game
assets/tex/           texture compresse KTX2
assets/light/         luce precalcolata
assets/audio/         musiche, effetti e voci
tools/                compilazione, texture, luce e voci
docs/GUIDA_DOCENTE.md guida e idee per la lezione
media/                video di presentazione
```

### Modificare il gioco
```bash
npm install && npm run build      # dopo aver cambiato qualcosa in src/
```
Se si spostano muri o mobili bisogna rifare anche la luce: istruzioni in `tools/light/LEGGIMI.md`.

## Crediti
Musiche, effetti sonori e texture sono tutti **CC0** (pubblico dominio), le voci sono generate con Kokoro (Apache 2.0): dettagli in [assets/CREDITS.md](assets/CREDITS.md). Librerie: three.js e cannon-es (MIT). Personaggi originali creati con il codice.
