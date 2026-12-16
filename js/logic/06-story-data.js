'use strict';
/* =========================================================
   LE 7 STAZIONI DELLA FABBRICA
   ========================================================= */
const STATIONS_CFG = [
  { key: 'oven', steps: ['Lo sportello del forno è aperto: A = 1', 'Prendi la maniglia dorata e CHIUDI lo sportello', 'La NOT rovescia: A = 0  →  Y = 1, il forno scalda!'], gate: 'NOT', title: 'Il forno dei biscotti', elf: 0, ang: 150, task: 'Il forno scalda solo se lo sportello NON è aperto. Chiudi lo sportello del forno!',
    inputs: { A: 1 }, desc: { A: 'Sportello aperto' }, build: I => new GateNode('g1', 'NOT', [I.A]) },
  { key: 'teddy', steps: ['Afferra la ruota ROSSA (A) e girala fino in fondo', 'Gira fino in fondo anche la ruota VERDE (B)', 'AND: Y = 1 solo se A = 1 E B = 1'], gate: 'AND', title: "L'imbottitrice di orsetti", elf: 1, ang: 190, task: 'Servono imbottitura E filo: apri entrambi i rubinetti girando le ruote.',
    inputs: { A: 0, B: 0 }, desc: { A: 'Rubinetto imbottitura', B: 'Rubinetto filo' }, build: I => new GateNode('g1', 'AND', [I.A, I.B]) },
  { key: 'train', steps: ['Premi il tasto VERDE (1) del Carbone o della Batteria', 'Il tasto ROSSO rimette quell\'ingresso a 0', 'OR: basta UN solo ingresso a 1'], gate: 'OR', title: 'Il trenino dei regali', elf: 2, ang: 230, task: 'Il trenino parte col carbone O con la batteria. Premi i tasti verdi 1 o rossi 0.',
    inputs: { A: 0, B: 0 }, desc: { A: 'Carbone', B: 'Batteria' }, build: I => new GateNode('g1', 'OR', [I.A, I.B]) },
  { key: 'wrap', steps: ['Adesso tutte e due le chiavi sono su 1: nastro fermo', 'Gira UNA SOLA chiave su 0 (toccala o ruota il polso)', 'XOR: Y = 1 solo se A e B sono DIVERSI'], gate: 'XOR', title: 'Il nastro dei pacchetti', elf: 3, ang: 310, task: 'Due chiavi, una per lato. Il nastro parte solo se UNA SOLA chiave è su 1. Tutte e due su 1 = blocco di sicurezza. Gira una chiave!',
    inputs: { A: 1, B: 1 }, desc: { A: 'Chiave di Fiocco', B: 'Chiave di Neve' }, build: I => new GateNode('g1', 'XOR', [I.A, I.B]) },
  { key: 'snow', steps: ['Le leve sono verso di te (1): sportelli aperti', 'Spingi TUTTE E DUE le leve lontano da te (0)', 'NOR: Y = 1 solo se TUTTI gli ingressi sono 0'], gate: 'NOR', title: 'Il cannone della neve', elf: 4, ang: 350, task: 'Il cannone spara neve solo se NESSUNO sportello è aperto. Chiudili con le leve di zucchero!',
    inputs: { A: 1, B: 1 }, desc: { A: 'Sportello sinistro aperto', B: 'Sportello destro aperto' }, build: I => new GateNode('g1', 'NOR', [I.A, I.B]) },
  { key: 'scale', steps: ['Prendi lo SPINOTTO ROSSO sul banco', 'Infilalo in una delle 5 prese del pannello', 'La bilancia prova da sola le 4 combinazioni', 'La tua lampada Y deve fare come la lampada OBIETTIVO'], gate: 'XNOR', title: 'La bilancia dei regali', elf: 5, ang: 30, task: 'Collega il cervello della bilancia: la lampada deve accendersi solo quando i due piatti sono UGUALI.',
    inputs: { A: 0, B: 0 }, desc: { A: 'Pacco sul piatto sinistro', B: 'Pacco sul piatto destro' }, auto: true, plug: true, target: v => v.A === v.B, build: I => new SocketNode('s1', [I.A, I.B]) },
  { key: 'gate', steps: ['Premi i tasti del pianoforte: abbassato = 1', 'Rispetta le 3 regole scritte a destra', 'Quando Y = 1, aspetta 2 secondi senza toccare'], gate: 'NAND', title: 'Il portone del magazzino', elf: 6, ang: 270, task: 'Suona la combinazione e tieni Y a 1 per 2 secondi. A e B diversi, almeno uno tra C e D, MAI A e D insieme!',
    inputs: { A: 0, B: 0, C: 0, D: 0 }, desc: { A: 'Nota La', B: 'Nota Si', C: 'Nota Do', D: 'Nota Re' }, hold: 2.0,
    build: I => new GateNode('g6', 'AND', [new GateNode('g3', 'AND', [new GateNode('g1', 'XOR', [I.A, I.B]), new GateNode('g2', 'OR', [I.C, I.D])]), new GateNode('g5', 'NAND', [I.A, I.D])]) }
];
const ELF_NAMES = ['Zenzero', 'Bottoncino', 'Fischietto', 'Fiocco', 'Brina', 'Pesetta', 'Tastino', 'Neve', 'Pino'];
// copione: 'S' = Babbo Natale, numeri = elfi (7 = Neve, 8 = Pino)
const SCRIPT = {
  intro: [
    ['S', 'Oh oh oh! Benvenuto nel mio ufficio al Polo Nord!', 'wave'],
    ['S', 'Stanotte è la Vigilia, ma una tempesta di neve ha mandato in tilt la Fabbrica dei Giocattoli.'],
    ['S', 'Le macchine degli elfi ragionano con le porte logiche: segnali che valgono solo 1 (sì) o 0 (no).'],
    ['enter'],
    [0, 'Babbo Natale! Babbo Natale! Il forno dei biscotti non si accende più!', 'cheer'],
    [7, 'E il trenino è fermo, e i pacchetti sono sparsi dappertutto…'],
    [8, 'E io ho perso il mio cappello! Ah no, ce l\'ho in testa.'],
    ['S', 'Calma, calma. Oggi abbiamo un aiutante speciale! Andate in fabbrica: io vi raggiungo più tardi.'],
    ['S', 'Attraversa la porta magica con gli elfi. Oh oh oh!', 'wave']
  ],
  stations: [
    { intro: [[0, 'Ecco il mio forno! Scalda solo se lo sportello NON è aperto: è una porta NOT.'], [7, 'La NOT rovescia tutto: 1 diventa 0 e 0 diventa 1. Chiudi lo sportello con la mano!'], [8, 'Psst! Vicino all\'ingresso della fabbrica c\'è il mio Laboratorio: lì puoi provare TUTTE e sette le porte logiche quando vuoi.']],
      win: [[0, 'Profumo di biscotti! Sei un genio della logica!'], [8, 'Posso assaggiarne uno? Solo uno… va bene, tre.'], [7, 'Andiamo! Bottoncino ha bisogno di noi.']] },
    { intro: [[1, 'Ciao! Per imbottire gli orsetti servono l\'imbottitura E il filo.'], [1, 'La porta AND dà 1 solo se TUTTI gli ingressi sono 1. Gira le due ruote dei rubinetti!']],
      win: [[1, 'Orsetti morbidissimi! Grazie, grazie, grazie!'], [8, 'Questo orsetto somiglia a me. Stessa pancia.'], [7, 'Prossima fermata: il trenino di Fischietto!']] },
    { intro: [[2, 'Ciuf ciuf! Il mio trenino va a carbone OPPURE a batteria.'], [2, 'Alla porta OR basta UN ingresso a 1. Premi i tasti: verde = 1, rosso = 0!']],
      win: [[2, 'Si parte! Tutti in carrozza!'], [7, 'La OR è generosa: le basta poco per dire sì.'], [8, 'Io salgo sul vagone dei biscotti!']] },
    { intro: [[3, 'Questa è l\'incartatrice: i pacchi marroni entrano nel tunnel e escono incartati!'], [3, 'Ci sono due chiavi, una per lato, una mia e una di Neve. Adesso sono tutte e due su 1… e il nastro è bloccato.'], [7, 'È la regola di sicurezza: se giriamo tutte e due le chiavi insieme, il nastro si ferma. Deve girarne UNA SOLA.'], [3, 'È una porta XOR, "o l\'una o l\'altra": 1 solo se le chiavi sono DIVERSE. Tocca una chiave, oppure afferrala e ruota il polso!']],
      win: [[3, 'I pacchetti viaggiano e si incartano da soli! Che meraviglia!'], [7, 'La XOR è come l\'interruttore delle scale di casa tua.'], [8, 'Io mi sono incartato un piede. Qualcuno mi aiuta?']] },
    { intro: [[4, 'Brrr! Il cannone spara neve solo se NESSUNO sportello è aperto.'], [4, 'È una NOR, cioè NOT OR: dà 1 solo se tutti gli ingressi sono 0. Abbassa le leve di zucchero!']],
      win: [[4, 'Nevica sul villaggio in miniatura! Guarda che bello!'], [7, 'Lo sapevi? NOT(A OR B) è uguale a (NOT A) AND (NOT B): la legge di De Morgan!'], [8, 'Ho preso una palla di neve in faccia. È stato bellissimo.']] },
    { intro: [[5, 'Questa è la bilancia dei regali: controlla che i due piatti siano UGUALI, così i pacchi partono in coppia.'], [5, 'Guarda: la bilancia prova da sola tutte le combinazioni. Mette e toglie i pacchi sui piatti, uno alla volta.'], [5, 'La lampada OBIETTIVO dice cosa dovrebbe succedere: accesa quando i piatti sono uguali, tutti e due vuoti o tutti e due pieni.'], [7, 'Ma la bilancia ha perso il cervello! Prendi lo spinotto rosso sul banco e infilalo in una presa: ogni presa è una porta logica.'], [5, 'Se la tua lampada fa sempre come quella OBIETTIVO, hai trovato la porta giusta. Se no, sfila lo spinotto e provane un\'altra!']],
      win: [[5, 'Perfettamente in equilibrio! Era una XNOR, il comparatore!'], [8, 'Io peso esattamente… un elfo e mezzo.'], [7, 'Ultima macchina: il portone del magazzino. Tastino lo apre col pianoforte!']] },
    { intro: [[6, 'Il portone si apre suonando la combinazione giusta sul pianoforte: A è il La, B il Si, C il Do e D il Re, proprio come nella notazione inglese!'], [6, 'Ricorda: A e B diversi, almeno uno tra C e D, ma MAI A e D insieme. Poi tieni Y a 1 per 2 secondi!']],
      win: [[6, 'Si apre! Il magazzino è pieno di regali!'], ['S', 'Oh oh oh! Ce l\'avete fatta! Avete salvato il Natale!', 'wave'], ['S', 'Quella era una NAND, la porta universale: con le NAND si può costruire qualsiasi circuito.'], ['S', 'Venite in salotto: vi ho preparato latte e biscotti!']] }
  ],
  living: [['S', 'Ecco qua: latte caldo e i famosi biscotti di Zenzero. Prendine uno e avvicinalo alla bocca!']],
  livingAte: [['S', 'Buoni, vero? Il segreto è un pizzico di cannella… e tanta logica!', 'talk'], [7, 'Gnam gnam! Croccantissimi!'], [8, 'Shh… io ne ho già mangiati quattro. Non ditelo a nessuno!'], [0, 'Li ho sfornati io col forno che hai riparato!'], [7, 'Babbo Natale, la slitta è carica! Le renne scalpitano!'], ['S', 'Allora è ora di partire. Vieni a salutarmi fuori!', 'wave']],
  yard: [['S', 'Eccoci fuori! Guarda che spettacolo: la slitta è carica e le renne scalpitano.', 'wave'], [8, 'Stella, la renna capofila, fa luce con la sua lanterna. Le altre la seguono in fila!'], ['S', 'Grazie di cuore, piccolo inventore. Con la logica hai salvato il Natale!', 'talk'], [7, 'E noi elfi ti nominiamo ufficialmente MAGO DELLE PORTE LOGICHE!', 'cheer'], ['S', 'Ora devo proprio andare: i bambini di tutto il mondo mi aspettano. Non dimenticare il Laboratorio: lì puoi provare tutte le porte quando vuoi!'], ['board'], ['S', 'Oh oh oh! Buon Natale a tutti!'], ['fly'], [7, 'Guarda! Vola tra le stelle!', 'cheer'], [8, 'Ciao Babbo! Portami un cappello nuovo!', 'cheer'], ['end']]
};
