# Guida per il docente

Esperienza pensata per la secondaria (11–16 anni), durata 25–40 minuti. Funziona su Meta Quest 3/3S (browser del visore), su PC (mouse e tastiera, anche alla LIM) e, senza visore, anche su tablet e telefono.

## Percorso
1. **Ufficio di Babbo Natale**: un fulmine ha fermato la fabbrica e spento il Grande Albero. Le porte logiche delle macchine sono saltate, e Babbo Natale chiede una mano. Appena arrivati in fabbrica gli elfi confessano che avrebbero potuto fare da soli: era una scusa per passare la Vigilia insieme e spiegare come funziona tutto. In ufficio c'è anche una lanterna: lo studente la accende (1) e la spegne (0) con la mano, prima ancora di vedere una porta.
2. **Fabbrica, 7 stazioni**: è una catena di montaggio vera, lo studente segue il regalo di Giulia dal ceppo di legno al pacco finito e dietro di lui riparte tutta la linea. Si va dalla porta più semplice alla più difficile, e le porte composte si costruiscono con quelle già imparate:

| # | Porta | Macchina | Ingressi | Che cosa si monta | Idea chiave |
|---|---|---|---|---|---|
| 1 | NOT | Nastro trasportatore | A ostacolo visto dal sensore | la NOT | fa il contrario |
| 2 | AND | Officina | A legno, B vernice | la AND | servono *tutti e due* |
| 3 | OR | Trenino della fabbrica | A carbone, B batteria | si sceglie tra AND e OR | ne basta *uno* |
| 4 | NAND | Macchina dei dolci | A sacco rosso, B sacco verde | c'è una AND, si aggiunge la NOT | si ferma *solo* con tutti e due a 1. È l'unica stazione che si risolve con Y = 0 |
| 5 | NOR | La nanna dei giocattoli | A luce, B musica (il cavallino dorme solo se sono spente) | c'è una OR, si aggiunge la NOT | 1 solo se è *tutto* a 0 |
| 6 | XOR | Incarto | A nastro rosso, B nastro verde | si toglie la OR, si mette la XOR | ingressi *diversi* |
| 7 | XNOR | Etichetta | A nome sulla letterina, B nome sull'etichetta (0 Giulia, 1 Marco) | si costruisce da soli: XOR, poi NOT (sul vassoio ci sono quattro porte) | ingressi *uguali* |

   Ogni stazione ha tre tempi.
   - **Monta**: si infila la porta nella presa dorata del quadro. Se è quella sbagliata torna sul vassoio, e l'elfo dice perché non va bene.
   - **Scopri**: si provano le combinazioni. I fili si accendono di verde (1) o di rosso (0), nelle porte composte si legge anche il valore *in mezzo*, prima della NOT, e la tabella di verità si riempie da sola.
   - **Riavvia**: si mettono gli ingressi giusti e si preme il pulsante rosso. Se è troppo presto la macchina tossisce e non parte. Quando riparte, il reparto si riempie di vita e si riaccende un anello dell'albero.

   Chi resta fermo riceve prima un consiglio a voce, poi un aiuto vero.
3. **Sotto l'albero**: ripasso su una lavagna con tutte le porte e le loro coppie (AND e NAND, OR e NOR, XOR e XNOR), poi si preme il pulsante rosso e si accende la stella.
4. **Salotto**: latte o biscotti dal carrellino, basta prenderli in mano. Gli elfi ci scherzano su: "va bene uno, va bene l'altro" è una OR, "li voglio insieme" è una AND. È un buon momento per qualche domanda a voce.
5. **Cortile**: lo studente mette nel sacco il regalo che ha costruito, saluti, partenza della slitta.
6. **Laboratorio**: banco libero con le sette porte come blocchi da infilare nella presa. Si sceglie alla fine, oppure dal pannello in qualunque momento.
   Il pulsante **Missioni** apre dieci sfide al contrario: si legge un bisogno ("l'allarme tace solo quando porta e finestra sono chiuse"), si sceglie la porta e il banco la prova riga per riga. Le prime sette cambiano ordine a ogni partita; nelle ultime tre c'è una NOT fissa in fondo al circuito. Una stella per ogni missione riuscita al primo colpo.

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
- **Porte composte:** nelle stazioni 4, 5 e 7 fermati sul numero in mezzo al quadro: è la risposta di AND, OR o XOR prima che la NOT la ribalti. Fai scrivere sul quaderno le due colonne.
- **Sfida NAND:** con sole NAND si costruisce una NOT (A NAND A) e una AND (NOT di una NAND). Discutine dopo la stazione 4.
- **Vita reale:** NOT = fotocellula che ferma il nastro della cassa; AND = due pulsanti di sicurezza di una pressa; OR = campanello da due ingressi; NOR = lo schermo che si spegne solo se non tocchi né il mouse né la tastiera; XOR = deviatore della luce delle scale; XNOR = confronto di due bit.

## Risultati e attestato
Nel pannello ☰ scrivi il nome di chi gioca prima di partire, e premi **Nuovo giocatore** quando passi il visore a un altro. Per ogni partita trovi macchine risolte, aiuti ricevuti, tempo e stelle delle missioni. **Scarica per Excel** salva un file CSV con il dettaglio di ogni porta, **Attestato** crea un'immagine da stampare.
I dati restano solo nella pagina aperta: se la chiudi o la ricarichi si perdono, quindi scaricali prima. Non viene inviato niente a nessuno.

## Senza internet
Con **Scarica per usarlo senza internet** (circa 77 MB, sulla pagina iniziale) il gioco resta nel visore o nel PC e poi parte anche se in classe la rete non va. Fallo una volta da ogni dispositivo, con la rete buona. Quando esce una versione nuova basta aprirlo collegati.

## Comandi docente (pannello ☰ al PC)
Salta a qualunque stazione, all'albero, al Laboratorio, al salotto o alla slitta; **⏭ Salta battuta** accorcia i dialoghi; attiva/disattiva musica, voci e movimento fluido; **🧹 Riordina** rimette a posto gli oggetti.
Voci: *sì* (i personaggi parlano in italiano), *suoni* o *mute*. Grafica: lascia *auto*; se il PC della LIM è vecchio scegli *leggera*. **📷 Foto 8K** salva una foto grandissima di quello che si vede.
Al PC: `A` e `B` = ingressi, `Invio` = salta battuta, frecce per camminare; nel Laboratorio `A`/`B` = interruttori e `1`–`7` = scegli la porta.
