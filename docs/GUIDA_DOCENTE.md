# Guida per il docente

Esperienza pensata per la secondaria (11–16 anni), durata 25–40 minuti. Funziona su Meta Quest 3/3S (browser del visore) e su PC (mouse e tastiera, anche alla LIM).

## Percorso
1. **Ufficio di Babbo Natale** – la storia: le macchine della fabbrica sono guaste.
2. **Fabbrica, 7 stazioni** – ogni stazione è una macchina reale che funziona con una porta logica:

| # | Porta | Macchina | Idea chiave |
|---|---|---|---|
| 1 | NOT | Forno dei biscotti (sportello) | inverte l'ingresso |
| 2 | AND | Imbottitrice di orsetti (due ruote) | serve che *tutti* gli ingressi siano 1 |
| 3 | OR | Trenino dei regali (carbone o batteria) | basta *un* ingresso a 1 |
| 4 | XOR | Nastro dei pacchetti (due chiavi) | ingressi *diversi* |
| 5 | NOR | Cannone della neve (due leve) | NOT dell'OR: 1 solo se tutto è 0 |
| 6 | XNOR | Bilancia dei regali (spinotto) | ingressi *uguali* (comparatore) |
| 7 | NAND | Portone del magazzino (pianoforte: La, Si, Do, Re) | NOT dell'AND, porta "universale" |

3. **Laboratorio delle porte logiche** – vicino all'ingresso della fabbrica: un banco con tutte e 7 le porte come blocchi da infilare in una presa, due interruttori (A, B), una lampada e la tabella di verità che evidenzia la riga attuale. Si raggiunge dal pulsante **LABORATORIO 🧪** (nel visore alla fine, o dal menu docente in qualunque momento) e si esce con **CONTINUA ▶**.
4. **Salotto** – latte e biscotti (pausa ed eventuale verifica orale).
5. **Cortile** – Babbo Natale saluta i ragazzi faccia a faccia e parte con la slitta.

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
- **Coppie:** uno nel visore, l'altro alla LIM (Trasmetti dal Quest) compila la tabella su carta.
- **Sfida NAND:** con sole NAND si costruisce una NOT (A NAND A) e una AND (NOT di una NAND). Discutine dopo la stazione 7.
- **Vita reale:** AND = due pulsanti di sicurezza di una pressa; OR = campanello da due ingressi; XOR = deviatore della luce delle scale; XNOR = confronto di due bit.

## Comandi docente (pannello ☰ al PC)
Salta a qualunque stazione, al Laboratorio, al salotto o alla slitta; attiva/disattiva musica, voci e movimento fluido; **🧹 Riordina** rimette a posto gli oggetti.
Voci: *sì* (i personaggi parlano in italiano), *suoni* o *mute*. Grafica: lascia *auto*; se il PC della LIM è vecchio scegli *leggera*. **📷 Foto 8K** salva una foto grandissima di quello che si vede.
Al PC: `Invio` = Avanti, `A`–`D` = ingressi; nel Laboratorio `A`/`B` = interruttori e `1`–`7` = scegli la porta.
