# Guida per il docente

Esperienza pensata per la secondaria (11–16 anni), durata 25–40 minuti. Funziona su Meta Quest 3/3S (browser del visore) e su PC (mouse e tastiera, anche alla LIM).

## Percorso
1. **Ufficio di Babbo Natale**: la tempesta ha spento il Grande Albero, e senza la sua luce la slitta non parte.
2. **Fabbrica, 7 stazioni**, dalla porta più semplice alla più difficile:

| # | Porta | Macchina | Ingressi | Idea chiave |
|---|---|---|---|---|
| 1 | NOT | Lampioni del villaggio | A sole | fa il contrario |
| 2 | AND | Cioccolata calda | A latte, B cacao | servono *tutti e due* |
| 3 | OR | Trenino dei regali | A carbone, B batteria | ne basta *uno* |
| 4 | NAND | Macchina dei giocattoli | A sacco rosso, B sacco verde | si ferma *solo* con tutti e due a 1 |
| 5 | NOR | Ninna nanna di Stella | A tamburo, B trombetta | 1 solo se è *tutto* a 0 |
| 6 | XOR | Giostra | A e B chiavi | ingressi *diversi* |
| 7 | XNOR | Macchina dei guanti | A e B guanti (0 rosso, 1 verde) | ingressi *uguali* |

   Ogni stazione ha due tempi. **Scopri**: lo studente prova le combinazioni e la tabella di verità si riempie da sola; prima dell'ultima riga l'elfo Neve chiede di prevedere il risultato (0 o 1). **Accendi**: si lascia la macchina in funzione e si riaccende un anello dell'albero. Chi resta fermo riceve prima un consiglio a voce, poi un aiuto vero.
3. **Sotto l'albero**: si preme il pulsante rosso e si accende la stella.
4. **Salotto**: latte e biscotti (buon momento per una verifica orale).
5. **Cortile**: saluti, partenza della slitta e numero di previsioni indovinate.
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
- **Vita reale:** AND = due pulsanti di sicurezza di una pressa; OR = campanello da due ingressi; XOR = deviatore della luce delle scale; XNOR = confronto di due bit.

## Comandi docente (pannello ☰ al PC)
Salta a qualunque stazione, all'albero, al Laboratorio, al salotto o alla slitta; **⏭ Salta battuta** accorcia i dialoghi; attiva/disattiva musica, voci e movimento fluido; **🧹 Riordina** rimette a posto gli oggetti.
Voci: *sì* (i personaggi parlano in italiano), *suoni* o *mute*. Grafica: lascia *auto*; se il PC della LIM è vecchio scegli *leggera*. **📷 Foto 8K** salva una foto grandissima di quello che si vede.
Al PC: `A` e `B` = ingressi, `Invio` = salta battuta, frecce per camminare; nel Laboratorio `A`/`B` = interruttori e `1`–`7` = scegli la porta.
