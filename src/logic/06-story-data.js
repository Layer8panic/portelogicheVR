'use strict';
/* =========================================================
   LE 7 STAZIONI (dalla porta più semplice alla più difficile) E IL COPIONE
   Ogni stazione si gioca in tre tempi:
     1. MONTA    la tempesta ha fatto saltare le porte logiche: si prende il pezzo e lo si infila nel quadro.
                 Le prime sono pezzi unici, poi si costruiscono: AND + NOT, OR + NOT, XOR + NOT
     2. SCOPRI   si provano tutte le combinazioni e la tabella di verità si riempie da sola
     3. RIAVVIA  si mettono gli ingressi giusti e si preme il pulsante rosso: il reparto riparte, la linea
                 dei giocattoli arriva fino alla macchina dopo, e un anello del Grande Albero torna a brillare
   Le sette macchine sono una catena di montaggio: lo stesso regalo, il cavallino di Giulia,
   passa dall'una all'altra sul nastro che gira intorno all'albero e alla fine sale sulla slitta.
   pos = dove sta il giocatore: sempre spalle al muro, con l'albero davanti, dietro la macchina
   ========================================================= */
const STATIONS_CFG = [
  { key: 'belt', gate: 'NOT', title: 'Il nastro trasportatore', dept: 'Nastri', pos: [-6.2, -31.5], inputs: { A: 1 }, names: { A: 'Ostacolo' }, yName: 'Nastro', out: ['fermo', 'va!'], rule: 'Fa il contrario', goal: 'Togli l\'ostacolo dal nastro', build: I => new GateNode('g', 'NOT', [I.A]), quadro: { slots: ['NOT'], tray: ['NOT'] } },
  { key: 'workshop', gate: 'AND', title: 'L\'officina', dept: 'Officina', pos: [-10.5, -36.4], inputs: { A: 0, B: 0 }, names: { A: 'Legno', B: 'Vernice' }, yName: 'Tornio', out: ['fermo', 'costruisce'], rule: 'Li vuole tutti e due', goal: 'Apri tutti e due i rubinetti', build: I => new GateNode('g', 'AND', [I.A, I.B]), quadro: { slots: ['AND'], tray: ['AND'] } },
  { key: 'train', gate: 'OR', title: 'Il trenino della fabbrica', dept: 'Stazione', pos: [-10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Carbone', B: 'Batteria' }, yName: 'Treno', out: ['fermo', 'in viaggio'], rule: 'Ne basta uno', goal: 'Accendi almeno un motore', build: I => new GateNode('g', 'OR', [I.A, I.B]), quadro: { slots: ['OR'], tray: ['AND', 'OR'] } },
  { key: 'sweets', gate: 'NAND', title: 'La macchina dei dolci', dept: 'Dolci', want: 0, pos: [-5.3, -48.4], inputs: { A: 0, B: 0 }, names: { A: 'Sacco rosso', B: 'Sacco verde' }, yName: 'Dolci', out: ['ferma', 'lavora'], rule: 'Dà 0 solo se sono tutti a 1', goal: 'Riempi i due sacchi e falla fermare', build: I => new GateNode('g', 'NAND', [I.A, I.B]), quadro: { slots: ['AND', 'NOT'], fixed: ['AND', null], tray: ['OR', 'NOT'], fromA: [[-0.5, 0.82, -0.44], [-0.41, 0.876, -0.55], [-0.375, 0.93, -0.64]], fromB: [[0.5, 0.82, -0.44], [0.41, 0.876, -0.53], [0.375, 0.9, -0.555]] } },
  { key: 'stars', gate: 'NOR', title: 'La polvere di stelle', dept: 'Magia', pos: [5.3, -48.4], inputs: { A: 1, B: 1 }, names: { A: 'Lampada rossa', B: 'Lampada verde' }, yName: 'Magia', words: [' spenta', ' accesa'], out: ['dorme', 'brilla!'], rule: 'Dà 1 solo se sono tutti a 0', goal: 'Spegni tutte e due le lampade', build: I => new GateNode('g', 'NOR', [I.A, I.B]), quadro: { slots: ['OR', 'NOT'], fixed: ['OR', null], tray: ['NOT', 'AND'] } },
  { key: 'wrap', gate: 'XOR', title: 'L\'incarto', dept: 'Incarto', pos: [10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Nastro rosso', B: 'Nastro verde' }, yName: 'Pacco', out: ['non va', 'incartato'], rule: 'Solo se sono DIVERSI', goal: 'Un nastro solo, scegli tu quale', build: I => new GateNode('g', 'XOR', [I.A, I.B]), quadro: { slots: ['XOR'], fixed: ['OR'], tray: ['XOR'] } },
  { key: 'label', gate: 'XNOR', title: 'L\'etichetta', dept: 'Spedizioni', pos: [10.5, -36.4], inputs: { A: 0, B: 1 }, names: { A: 'Letterina', B: 'Etichetta' }, yName: 'Timbro', words: [' stella', ' cuore'], out: ['sbagliata', 'giusta!'], rule: 'Solo se sono UGUALI', goal: 'Lo stesso simbolo su tutte e due', build: I => new GateNode('g', 'XNOR', [I.A, I.B]), quadro: { slots: ['XOR', 'NOT'], tray: ['AND', 'NOT', 'OR', 'XOR'] } }
];
const LAB_POS = [6.2, -31.5], TREE_C = [0, -40], TREE_H = 5.9, TREE_R = 2.35;
const ELF_NAMES = ['Rullo', 'Truciolo', 'Fischietto', 'Zuccherino', 'Lente', 'Fiocco', 'Timbro', 'Neve', 'Pino'];
// copione: 'S' = Babbo Natale, numeri = elfi (7 = Neve, 8 = Pino)
const SCRIPT = {
  hands: [['S', 'Vedo che giochi a mani nude, ottima idea! Tocca con l\'indice, e chiudi la mano per afferrare. Se ti giri un palmo verso il viso, trovi tre pulsanti: salta, ripeti e torna al posto.', 'wave']],
  intro: [
    ['S', 'Oh oh oh! Eccoti, finalmente! Che bello averti qui al Polo Nord!', 'wave'],
    ['S', 'Stanotte è la Vigilia, e siamo nei guai. Un fulmine ha colpito la fabbrica: le macchine si sono fermate tutte insieme, e il Grande Albero si è spento. Senza la sua luce la slitta non trova la strada.'],
    ['enter'],
    [0, 'Babbo Natale, le abbiamo provate tutte! Abbiamo spinto, abbiamo soffiato, abbiamo pure cantato. Non riparte niente!', 'cheer'],
    [7, 'Il fulmine ha fatto saltare le porte logiche, che sono i cervelli delle macchine. Noi elfi sappiamo costruire i giocattoli, ma quelle non le sa riparare nessuno.'],
    ['S', 'Per fortuna adesso è arrivato un aiuto! Basta imparare come ragionano, ed è più facile di quanto sembra.', 'wave'],
    [7, 'Le porte logiche conoscono due numeri soltanto. 1 vuol dire sì, acceso, c\'è. 0 vuol dire no, spento, non c\'è. Anche i computer parlano così.'],
    ['prova'],
    [8, 'Io ne so tre: sì, no e biscotto.'],
    ['S', 'Sulla linea è rimasto fermo il primo regalo della notte, il cavallino a dondolo di Giulia. Riavvia le macchine una alla volta e portalo fino in fondo: dove passa lui, passano tutti gli altri!', 'wave']
  ],
  // la lanterna: 1 e 0 si provano con le mani, prima ancora di entrare in fabbrica
  lantern: { ask: 'Provaci tu! Premi il pulsante e accendi la lanterna.', on: 'Accesa! Questo è un 1. Adesso spegnila.', off: 'Spenta! Questo è uno 0. Visto? Sai già tutto quello che sa un computer.', hint: 'Il pulsante è qui, davanti a te. Premilo con la mano!' },
  // per ogni macchina: intro (che cosa serve e quale porta montare), montata (chi sono A, B e Y),
  // rows (il commento a ogni caso appena lo si prova), found (la regola), win (dove si trova nella vita vera)
  sbagliata: { due: 'Qui arrivano due fili, A e B. La NOT ne legge uno solo: ci vuole una porta con due ingressi.', uno: 'Qui arriva un filo solo, e questa porta ne vuole due. L\'unica con un ingresso solo è la NOT.' },
  stations: [
    { intro: [[0, 'Meno male che sei qui! Sono Rullo, e da me parte tutto: questo nastro porta i ceppi di legno a chi costruisce i giocattoli. Ma è fermo da ore!', 'wave'], [0, 'Vedi la presa vuota nel quadro? Lì ci stava la sua porta logica, una NOT. L\'ho ritrovata per terra, è sul vassoio. Prendila e infilala nella presa dorata!']],
      monta: 'Prendi il blocco arancione dal vassoio e portalo sulla presa dorata, in mezzo al quadro.',
      montata: [[0, 'Il quadro si è riacceso! Il numero a sinistra è l\'ingresso, e si chiama A. Lo manda l\'occhio là dietro: 1 se vede un ostacolo, 0 se non vede niente.', 'cheer'], [0, 'Il numero a destra è l\'uscita, Y, e comanda il motore: con 1 il nastro va, con 0 sta fermo. Muovi la leva della palla di neve, e guarda che cosa fa la NOT!']],
      hint: 'Afferra la leva di zucchero e spostala avanti e indietro.',
      rows: { 1: 'L\'occhio vede la palla di neve: A è 1. La porta risponde 0, e il nastro si ferma. Meno male, sennò il ceppo ci sbatteva!', 0: 'Via libera: A è 0. E la porta risponde 1: il nastro va!' },
      found: [[0, 'Hai visto il trucco? Entra 1 ed esce 0, entra 0 ed esce 1. Fa sempre il contrario! In inglese not vuol dire non.']], goal: 'Adesso togli l\'ostacolo, poi premi il pulsante rosso. Riavviamo il nastro!',
      win: [[0, 'Si muove! Evviva, si muove! Guarda quanti ceppi partono, e il primo è quello di Giulia. Sull\'albero c\'è già un anello acceso!'], [7, 'Succede anche nel tuo frigorifero: sportello chiuso, luce spenta. Sportello aperto, luce accesa. È una NOT!'], [8, 'Anch\'io sono una NOT. Se mi dicono di non mangiare i biscotti, li mangio.']] },
    { intro: [[1, 'Ehilà, sono Truciolo! I ceppi arrivano, li vedi? Ma il mio tornio dorme ancora, e qui si ammucchia tutto! Per fare un giocattolo mi servono due cose insieme: il legno e la vernice.', 'wave'], [1, 'Questa macchina ragiona con una AND. Guarda la presa: stavolta i fili che entrano sono due. Montala tu, è il blocco blu!']],
      monta: 'Il blocco blu è sul vassoio. Infilalo nella presa dorata.',
      montata: [[1, 'Perfetto! A è il rubinetto del legno, B quello della vernice: aperto vale 1, chiuso vale 0. L\'uscita Y è il mio tornio.', 'cheer'], [1, 'Con due ingressi i casi sono quattro. Gira le ruote e provali tutti: la lavagna li segna man mano.']],
      hint: 'Afferra una ruota e girala come un volante, fino in fondo.',
      rows: { '00': 'Tutti e due chiusi, 0 e 0. Non arriva niente e il tornio sta fermo: Y è 0.', 10: 'Arriva il legno, ma la vernice no. Un cavallino a metà non lo faccio: Y resta 0.', '01': 'C\'è la vernice, ma che cosa dipingo, l\'aria? Manca il legno: Y è 0.', 11: 'Legno e vernice insieme, 1 e 1. Adesso sì: il tornio parte, Y è 1!' },
      found: [[1, 'Su quattro casi, uno solo dà 1: quello con tutti e due gli ingressi a 1. AND vuol dire E: il legno e la vernice.']], goal: 'Apri tutti e due i rubinetti e premi il pulsante rosso: costruiamo il cavallino!',
      win: [[1, 'Che bello il cavallino di Giulia, sembra che voglia correre! E guarda dietro: robot, orsetti, bambole, ne esce uno diverso ogni volta!'], [7, 'Pensa a una cassaforte: ci vogliono la chiave e anche il codice. Se ne manca uno, non si apre. È una AND.']] },
    { intro: [[2, 'Ciuf ciuf! Sono Fischietto! Truciolo sforna giocattoli a raffica, e io non riesco a portarli via: il treno è morto. Ha due motori, uno a carbone e uno a batteria, ma per partire me ne basta uno!', 'wave'], [2, 'Sul vassoio ci sono due porte. La AND la conosci già: li vuole tutti e due. Quale monti, per partire anche con un motore solo?']],
      monta: 'Mi serve la porta che si accontenta di un motore solo. La AND non va bene: prova l\'altra!',
      sbagliata: { AND: 'Con la AND devono andare tutti e due i motori insieme. Io voglio partire anche con uno solo: prova l\'altra!' },
      montata: [[2, 'Giusto, questa è la OR! A è il motore a carbone, B quello a batteria: acceso vale 1, spento vale 0. L\'uscita Y è il treno.', 'cheer'], [2, 'Premi i tasti e prova i quattro casi: verde accende, rosso spegne.']],
      hint: 'Premi i tasti colorati: verde accende, rosso spegne.',
      rows: { '00': 'Motori spenti, 0 e 0: non si muove una ruota. Y è 0.', 10: 'Solo il carbone, e il treno parte lo stesso! Y è 1.', '01': 'Solo la batteria, e va benissimo così: Y è 1.', 11: 'Tutti e due accesi, 1 e 1. Si viaggia anche così: Y è 1!' },
      found: [[2, 'Sta fermo in un caso solo, quando è tutto a 0. Appena c\'è almeno un 1, parte. OR vuol dire oppure.'], [2, 'La AND li vuole tutti, alla OR ne basta uno. Ecco la differenza!']], goal: 'Accendi almeno un motore, poi pulsante rosso, e si parte!',
      win: [[2, 'In carrozza! Il treno corre di nuovo, guarda lassù! Prossima fermata, i dolci!'], [7, 'È come una casa con due campanelli, uno davanti e uno dietro. Qualunque suoni, tu lo senti.']] },
    { intro: [[3, 'Eccoti nel reparto più goloso! Io sono Zuccherino. In ogni scatola metto un giocattolo e una montagna di dolci. La macchina deve lavorare finché i due sacchi non sono pieni, e poi fermarsi da sola.', 'wave'], [3, 'Nel quadro è rimasta una AND, ma fa tutto al contrario: dice 1 proprio quando i sacchi sono pieni tutti e due, e parte quando dovrebbe fermarsi!'], [3, 'Però tu conosci una porta che ribalta le risposte. Mettila nella presa vuota, subito dopo la AND.']],
      monta: 'Serve la porta che fa sempre il contrario, quella del nastro. Mettila dopo la AND!',
      montata: [[3, 'AND e poi NOT: insieme fanno una NAND! A è il sacco rosso, B il sacco verde: con un pacco dentro vale 1, vuoto vale 0. Y è la macchina.', 'cheer'], [3, 'Metti i pacchi nei sacchi, toglili, prova i quattro casi. E guarda il numero in mezzo: è la risposta della AND, prima che la NOT la ribalti.']],
      hint: 'Prendi un pacco dal banco e lascialo cadere dentro un sacco. Poi prova a toglierlo.',
      rows: { '00': 'Sacchi vuoti, 0 e 0. La AND dice 0, la NOT lo ribalta: Y è 1, e la macchina lavora.', 10: 'Il rosso è pieno, il verde no. La AND dice ancora 0, quindi Y è 1: non si smette!', '01': 'Il verde è pieno, ma il rosso no. Avanti con i dolci: Y è 1.', 11: 'Pieni tutti e due, 1 e 1. La AND dice 1, la NOT lo ribalta: Y è 0. Senti che silenzio!' },
      found: [[3, 'Dà 0 in un caso solo, quando sono tutti e due a 1. È la AND al contrario: NOT AND, cioè NAND.'], [3, 'Chi disegna i circuiti la fa in un pezzo solo: la NOT diventa quel pallino sulla punta. Guarda la lavagna!']], goal: 'Riempi tutti e due i sacchi: la macchina si ferma da sola. Poi premi il pulsante rosso, e la scatola di Giulia parte!',
      win: [[3, 'Ferma al momento giusto! La scatola di Giulia è piena di dolci, e dietro c\'è già la fila di tutte le altre!'], [7, 'Ti dico un segreto: con tante NAND messe insieme si costruisce qualsiasi porta. Nel tuo telefono ce ne sono miliardi.']] },
    { intro: [[4, 'Piano, parla piano! Sono Lente, il custode della polvere di stelle. È lei che dà la magia ai giocattoli, ma è timida: si accende solo al buio.', 'wave'], [4, 'Le mie lampade sono due. La OR qui nel quadro dice 1 appena ne vede una accesa. A me serve il contrario: 1 solo se sono spente tutte e due.'], [4, 'Hai già fatto un lavoro così con Zuccherino. Che cosa attacchi dopo la OR?']],
      monta: 'Dopo la OR ci vuole la porta che ribalta la risposta. Ha un ingresso solo!',
      montata: [[4, 'OR e poi NOT: questa è una NOR! A è la lampada rossa, B la lampada verde: accesa vale 1, spenta vale 0. Y è la polvere di stelle.', 'cheer'], [4, 'Tocca le due lanterne per accenderle e spegnerle, e guarda dentro la campana di vetro. Voglio vederti provare tutti i casi!']],
      hint: 'Tocca le lanterne sul banco: una volta si spengono, un\'altra si accendono.',
      rows: { 11: 'Accese tutte e due, 1 e 1. C\'è troppa luce, e la polvere dorme: Y è 0.', 10: 'La rossa è ancora accesa. Basta una lampada, e la magia non si vede: Y è 0.', '01': 'Resta accesa la verde. Anche una sola è di troppo: Y è 0.', '00': 'Spente tutte e due, 0 e 0. Guarda! La polvere di stelle si accende: Y è 1!' },
      found: [[4, 'Brilla in un caso solo, quando gli ingressi sono tutti e due a 0. È la porta NOR, la OR con il pallino della NOT sulla punta.'], [4, 'Alla OR bastava un 1 per accendersi. Alla NOR ne basta uno per spegnersi.']], goal: 'Spegni tutte e due le lampade, poi pulsante rosso. Al resto ci pensa la magia.',
      win: [[4, 'Hai visto? Per un attimo il cavallino si è mosso, te lo giuro! E adesso la magia arriva a tutti i giocattoli della fila.'], [7, 'È come la lucina da notte: si accende solo quando in camera è tutto spento, la lampada e anche la televisione. È una NOR.']] },
    { intro: [[5, 'Evviva, ci sei! Sono Fiocco, e incarto i regali. Qui le scatole si accumulano e nessuno le chiude! Su ogni pacco ci va un nastro solo: o quello rosso, o quello verde.', 'wave'], [5, 'Nel quadro c\'è una OR, ma è un disastro: se arrivano due nastri insieme lei dice sì lo stesso, e si aggroviglia tutto! Toglila e metti la XOR, il blocco giallo.']],
      monta: 'Prendi il blocco giallo e mettilo al posto della OR.',
      montata: [[5, 'Eccola, la più capricciosa! A è la chiave del nastro rosso, B quella del verde: girata vale 1, dritta vale 0. Y dice se il pacco è venuto bene.', 'cheer'], [5, 'Gira le chiavi con il polso, oppure toccale. E scopri in che cosa è diversa dalla OR!']],
      hint: 'Afferra una chiave e ruota il polso. Oppure toccala e basta.',
      rows: { '00': 'Nessun nastro, 0 e 0: la scatola resta aperta. Y è 0.', 10: 'Solo il rosso: un bel fiocco, preciso preciso. Y è 1!', '01': 'Solo il verde: che eleganza! Y è 1.', 11: 'Aiuto, due nastri insieme si aggrovigliano! 1 e 1, e la XOR risponde 0. La OR avrebbe detto 1!' },
      found: [[5, 'O l\'uno o l\'altro, mai insieme. La XOR dà 1 solo quando A e B sono diversi.']], goal: 'Scegli un nastro solo, quello che piacerà a Giulia, e premi il pulsante rosso!',
      win: [[5, 'Che fiocco! E guarda quanti pacchi, adesso escono uno dietro l\'altro! Manca una macchina sola!'], [7, 'Hai una luce con due interruttori, uno in cima e uno in fondo alle scale? Lì dentro c\'è una XOR.']] },
    { intro: [[6, 'Ci siamo, ultima macchina! Sono Timbro, e metto le etichette. Il simbolo sull\'etichetta deve essere uguale a quello della letterina, sennò il pacco finisce a un altro bambino!', 'wave'], [6, 'La mia porta però è andata in mille pezzi, e di ricambio non ce n\'è. Costruiscila tu, ormai sai come si fa!'], [6, 'Nella prima presa metti quella che si accorge se due cose sono diverse. Nella seconda, quella che ribalta la risposta.']],
      monta: 'Prima presa: la porta gialla, quella di Fiocco, che cerca i diversi. Seconda presa: la NOT.', meta: 'Sì, la XOR! Lei dice 1 quando sono diversi. Adesso ribaltala.',
      sbagliata: { AND: 'La AND li vuole tutti e due a 1. A me serve quella che si accorge se sono diversi.', OR: 'Alla OR ne basta uno, ma io devo sapere se sono diversi. Te la ricordi, quella di Fiocco?' },
      montata: [[6, 'XOR e poi NOT: hai costruito una XNOR, e senza nessun aiuto! A è il simbolo sulla letterina, B quello sull\'etichetta: la stella vale 0, il cuore vale 1.', 'cheer'], [6, 'Y è il timbro, che scende solo quando è sicuro. Premi i pulsanti per cambiare i simboli, e guarda!']],
      hint: 'Premi i due pulsanti: uno cambia la letterina, l\'altro l\'etichetta.',
      rows: { '00': 'Stella e stella, 0 e 0. È lo stesso simbolo: timbro! Y è 1.', 11: 'Cuore e cuore, 1 e 1. Uguali anche questi: Y è 1!', '01': 'Stella sulla letterina, cuore sull\'etichetta. Non combaciano: Y è 0.', 10: 'Cuore sulla letterina, stella sull\'etichetta. Pacco sbagliato: Y è 0.' },
      found: [[6, 'Non le importa se sono 0 oppure 1, le importa che siano uguali. La XOR cerca le differenze, la XNOR cerca le coppie.']], goal: 'Fai combaciare l\'etichetta con la letterina, poi premi il pulsante rosso. È l\'ultimo!',
      win: [[6, 'Timbrato! Il regalo di Giulia è pronto. E guarda la linea: dal ceppo al pacco funziona tutto, l\'hai riavviata tu!'], [6, 'Questi guanti nuovi sono per te. Guardati le mani!'], [7, 'I computer fanno così i confronti: un pezzetto alla volta, uguale o diverso.'], [8, 'Sette su sette! Corriamo sotto l\'albero!']] }
  ],
  recap: [[7, 'Prima della stella, un ripasso veloce! La AND li vuole tutti. La OR ne vuole almeno uno. La XOR li vuole diversi.', 'wave'], [7, 'NAND, NOR e XNOR sono le stesse tre con la NOT sulla punta: fanno il contrario. Adesso le conosci tutte!']],
  ask: [[7, 'Ne manca una sola! Prima di provarla, indovina: Y sarà 0 oppure 1?']],
  right: ['Esatto! Adesso provala, così ne siamo sicuri.', 'Sì, hai capito la regola! Provala e vedrai.', 'Giusto! Ragioni già come una porta logica.'],
  wrong: ['Uhm, io dico di no. Provala e guarda che cosa succede.', 'Quasi! Prova la combinazione e scopri perché.'],
  rescue: 'Ti do una mano io! Guarda bene la lavagna.',
  nonAncora: 'Non ancora! Prima metti gli ingressi giusti, poi si riavvia.',
  tree: [['S', 'Oh oh oh! Lo senti questo rumore? È la mia fabbrica che lavora! L\'hai riavviata tutta tu, una porta alla volta.', 'wave'], ['S', 'Manca solo la stella, lassù in cima. E quella spetta a te: premi il grande pulsante rosso!']],
  treeHint: 'Il pulsante rosso è proprio davanti a te. Premilo con tutta la mano!',
  star: [[7, 'La stella! Si vede da tutto il Polo Nord!', 'cheer'], ['S', 'Adesso la slitta conosce la strada. Mentre gli elfi caricano i pacchi, noi andiamo in salotto: il latte è caldo e i biscotti sono appena sfornati!']],
  living: [['S', 'Vieni vicino al fuoco, una pausa te la sei meritata! Latte o biscotti? Sul carrellino c\'è tutto: serviti pure!']],
  livingHint: 'Il carrellino è proprio davanti a te. Prendi quello che preferisci!',
  livingAte: {
    biscotto: [['S', 'Ottima scelta! Cannella, zenzero e un pizzico di logica.']], latte: [['S', 'Alla salute! Latte caldo e miele, la ricetta di mia nonna.']],
    poi: [[7, 'Latte o biscotti? È una OR: va bene uno, va bene l\'altro, e vanno bene anche tutti e due!'], [8, 'Io invece sono una AND: li voglio sempre insieme!'], ['S', 'Si è fatto tardi. Usciamo, voglio salutarti prima di partire.']]
  },
  yard: [['S', 'Senti che aria! La slitta è piena di pacchi, e le renne non stanno più ferme.', 'wave'], ['S', 'Anzi no, manca un regalo. Il tuo! Prendi il cavallino di Giulia e mettilo nel mio sacco.', 'talk'], ['give'], ['S', 'Ecco, adesso c\'è proprio tutto. Domattina Giulia salterà di gioia, e sarà merito tuo.', 'cheer'], ['S', 'Grazie, di cuore. Da stanotte fai parte dei Maghi delle Porte Logiche.', 'talk'], [7, 'Evviva il Mago!', 'cheer'], ['S', 'Ora devo andare: c\'è un mondo intero che aspetta.'], ['board'], ['S', 'Oh oh oh! Buon Natale a tutti!'], ['fly'], [7, 'Guarda, vola dentro l\'aurora!', 'cheer'], [8, 'Ciao Babbo! E portami un cappello nuovo!', 'cheer'], ['end']],
  giveHint: 'Il pacco è lì, sulla cassa di legno. Prendilo e lascialo cadere nel sacco!'
};
