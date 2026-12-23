# Guida per il docente

Esperienza pensata per la secondaria (11–16 anni), durata 25–40 minuti. Funziona su Meta Quest 3/3S (browser del visore) e su PC (mouse e tastiera, anche alla LIM).

## Percorso
1. **Ufficio di Babbo Natale**: manca il regalo di Giulia, un cavallino a dondolo, e la tempesta ha fermato la fabbrica e spento il Grande Albero.
2. **Fabbrica, 7 stazioni**: è una catena di montaggio, lo studente segue lo stesso regalo dal ceppo di legno al pacco finito. Si va dalla porta più semplice alla più difficile:

| # | Porta | Macchina | Ingressi | Idea chiave |
|---|---|---|---|---|
| 1 | NOT | Nastro trasportatore | A ostacolo visto dal sensore | fa il contrario |
| 2 | AND | Officina | A legno, B vernice | servono *tutti e due* |
| 3 | OR | Trenino della fabbrica | A carbone, B batteria | ne basta *uno* |
| 4 | NAND | Macchina dei dolci | A sacco rosso, B sacco verde | si ferma *solo* con tutti e due a 1 |
| 5 | NOR | Controllo qualità | A rotto, B sporco | 1 solo se è *tutto* a 0 |
| 6 | XOR | Incarto | A nastro rosso, B nastro verde | ingressi *diversi* |
| 7 | XNOR | Etichetta | A letterina, B etichetta (0 stella, 1 cuore) | ingressi *uguali* |

   Ogni stazione ha due tempi. **Scopri**: lo studente prova le combinazioni e la tabella di verità si riempie da sola; prima dell'ultima riga l'elfo Neve chiede di prevedere il risultato (0 o 1). **Accendi**: si lascia la macchina in funzione e si riaccende un anello dell'albero. Chi resta fermo riceve prima un consiglio a voce, poi un aiuto vero.
3. **Sotto l'albero**: si preme il pulsante rosso e si accende la stella.
4. **Salotto**: latte e biscotti (buon momento per una verifica orale).
5. **Cortile**: lo studente mette nel sacco il regalo che ha costruito, saluti, partenza della slitta e numero di previsioni indovinate.
6. **Laboratorio**: banco libero con le sette porte come blocchi da infilare nella presa. Si sceglie alla fine, oppure dal pannello in qualunque momento.

## Tabelle di verità

| A | B | AND | OR | XOR | NAND | NOR | XNOR |
|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0 | 0 | 1 | 1 | 1 |
| 0 | 1 | 0 | 1 | 1 | 1 | 0 | 0 |
| 1 | 0 | 0 | 1 | 1 | 1 | 0 | 0 |
| 1 | 1 | 1 | 1 | 0 | 0 | 0 | 1 |

NOT: A = 0 → 1, A = 1 → 0.

## Idee per la lezione
- **Prima del visore:** chiedi di prevedere la tabella di ogni porta; nel Laboratorio la verificano.
- **Coppie:** uno nel visore, l'altro alla LIM (Trasmetti dal Quest) compila la tabella su carta e fa la sua previsione prima di chi gioca.
- **Sfida NAND:** con sole NAND si costruisce una NOT (A NAND A) e una AND (NOT di una NAND). Discutine dopo la stazione 4.
- **Vita reale:** NOT = fotocellula che ferma il nastro della cassa; AND = due pulsanti di sicurezza di una pressa; OR = campanello da due ingressi; XOR = deviatore della luce delle scale; XNOR = confronto di due bit.

## Comandi docente (pannello ☰ al PC)
Salta a qualunque stazione, all'albero, al Laboratorio, al salotto o alla slitta; **⏭ Salta battuta** accorcia i dialoghi; attiva/disattiva musica, voci e movimento fluido; **🧹 Riordina** rimette a posto gli oggetti.
Voci: *sì* (i personaggi parlano in italiano), *suoni* o *mute*. Grafica: lascia *auto*; se il PC della LIM è vecchio scegli *leggera*. **📷 Foto 8K** salva una foto grandissima di quello che si vede.
Al PC: `A` e `B` = ingressi, `Invio` = salta battuta, frecce per camminare; nel Laboratorio `A`/`B` = interruttori e `1`–`7` = scegli la porta.
