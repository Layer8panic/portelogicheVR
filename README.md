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

Tutti i dialoghi sono **doppiati in italiano**: Babbo Natale ha una voce calda e profonda, ogni elfo una voce sua. Le voci si sentono in 3D dalla bocca di chi parla e la musica si abbassa mentre parlano (pulsante docente *🗣 Voci* per passare ai suoni cantilenati).

## Pubblicare su GitHub Pages
1. *Settings → Pages* del repository.
2. *Source:* **Deploy from a branch**, branch **main**, cartella **/ (root)**.
3. Dopo un minuto il gioco è su `https://<utente>.github.io/portelogicheVR/`.

Per provarlo in locale serve un piccolo server (non basta aprire il file):
```bash
python3 -m http.server 8000   # poi apri http://localhost:8000
```

## Struttura del progetto
```
index.html            interfaccia, importmap e avvio
css/style.css         stile del pannello docente
js/boot.js            carica three.js e cannon-es e poi gli script in ordine
js/load-order.txt     ordine di caricamento degli script
js/core/              renderer, fisica, texture procedurali, materiali, geometrie, risorse esterne
js/audio/             sintetizzatore, musica (mp3 + carillon di riserva), voci
js/logic/             porte logiche e testi della storia
js/world/             personaggi, renne e slitta, esterno, casa, fabbrica
js/game/              oggetti fisici, dispositivi, lavagna, stazioni, laboratorio, storia, input, XR
assets/audio/         musiche e effetti (CC0)
assets/textures/      texture PBR (CC0, Poly Haven)
docs/GUIDA_DOCENTE.md guida e idee per la lezione
media/                video di presentazione
tools/voci/           strumenti per rigenerare il doppiaggio
```
Gli script sono "classici" e condividono lo stesso spazio globale: l'ordine in `js/load-order.txt` conta. Se una risorsa esterna non si carica, il gioco usa texture e suoni generati dal codice, quindi parte sempre.

## Crediti
Musiche, effetti sonori e texture sono tutti **CC0** (pubblico dominio): dettagli in [assets/CREDITS.md](assets/CREDITS.md). Librerie: three.js e cannon-es (MIT). Personaggi originali creati con il codice.
