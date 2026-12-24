'use strict';
/* =========================================================
   LE 7 STAZIONI (dalla porta più semplice alla più difficile) E IL COPIONE
   Ogni stazione si gioca in due tempi:
     1. SCOPRI   si provano tutte le combinazioni e la tabella di verità si riempie da sola
     2. ACCENDI  si lascia la macchina in funzione: un anello del Grande Albero torna a brillare
   Le sette macchine sono una catena di montaggio: lo stesso regalo, il cavallino di Giulia,
   passa dall'una all'altra sul nastro che gira intorno all'albero e alla fine sale sulla slitta.
   pos = dove sta il giocatore: sempre spalle al muro, con l'albero davanti, dietro la macchina
   ========================================================= */
const STATIONS_CFG = [
  { key: 'belt', gate: 'NOT', title: 'Il nastro trasportatore', pos: [-6.2, -31.5], inputs: { A: 1 }, names: { A: 'Ostacolo' }, out: ['fermo', 'va!'], rule: 'Fa il contrario', goal: 'Togli l\'ostacolo dal nastro', build: I => new GateNode('g', 'NOT', [I.A]) },
  { key: 'workshop', gate: 'AND', title: 'L\'officina', pos: [-10.5, -36.4], inputs: { A: 0, B: 0 }, names: { A: 'Legno', B: 'Vernice' }, out: ['ferma', 'costruisce'], rule: 'Li vuole tutti e due', goal: 'Apri tutti e due i rubinetti', build: I => new GateNode('g', 'AND', [I.A, I.B]) },
  { key: 'train', gate: 'OR', title: 'Il trenino della fabbrica', pos: [-10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Carbone', B: 'Batteria' }, out: ['fermo', 'in viaggio'], rule: 'Ne basta uno', goal: 'Accendi almeno un motore', build: I => new GateNode('g', 'OR', [I.A, I.B]) },
  { key: 'sweets', gate: 'NAND', title: 'La macchina dei dolci', want: 0, pos: [-5.3, -48.4], inputs: { A: 0, B: 0 }, names: { A: 'Sacco rosso', B: 'Sacco verde' }, out: ['ferma', 'lavora'], rule: 'Dà 0 solo se sono tutti a 1', goal: 'Riempi i due sacchi e falla fermare', build: I => new GateNode('g', 'NAND', [I.A, I.B]) },
  { key: 'check', gate: 'NOR', title: 'Il controllo qualità', pos: [5.3, -48.4], inputs: { A: 1, B: 1 }, names: { A: 'Rotto', B: 'Sporco' }, out: ['scartato', 'promosso'], rule: 'Dà 1 solo se sono tutti a 0', goal: 'Né rotto, né sporco', build: I => new GateNode('g', 'NOR', [I.A, I.B]) },
  { key: 'wrap', gate: 'XOR', title: 'L\'incarto', pos: [10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Nastro rosso', B: 'Nastro verde' }, out: ['non va', 'incartato'], rule: 'Solo se sono DIVERSI', goal: 'Un nastro solo, scegli tu quale', build: I => new GateNode('g', 'XOR', [I.A, I.B]) },
  { key: 'label', gate: 'XNOR', title: 'L\'etichetta', pos: [10.5, -36.4], inputs: { A: 0, B: 1 }, names: { A: 'Letterina', B: 'Etichetta' }, words: [' stella', ' cuore'], out: ['sbagliata', 'giusta!'], rule: 'Solo se sono UGUALI', goal: 'Lo stesso simbolo su tutte e due', build: I => new GateNode('g', 'XNOR', [I.A, I.B]) }
];
const LAB_POS = [6.2, -31.5], TREE_C = [0, -40], TREE_H = 5.9, TREE_R = 2.35;
const ELF_NAMES = ['Rullo', 'Truciolo', 'Fischietto', 'Zuccherino', 'Lente', 'Fiocco', 'Timbro', 'Neve', 'Pino'];
// copione: 'S' = Babbo Natale, numeri = elfi (7 = Neve, 8 = Pino)
const SCRIPT = {
  hands: [['S', 'Vedo che giochi a mani nude, bravo! Tocca con l\'indice, e chiudi la mano per afferrare. Se ti giri un palmo verso il viso, trovi tre pulsanti: salta, ripeti e torna al posto.', 'wave']],
  intro: [
    ['S', 'Oh oh oh! Eccoti, finalmente! Benvenuto al Polo Nord!', 'wave'],
    ['S', 'Stanotte è la Vigilia, e mi manca un regalo solo: il cavallino a dondolo per Giulia.'],
    ['S', 'Ma la tempesta ha fermato tutta la fabbrica, e ha spento il Grande Albero. Senza la sua luce la slitta non trova la strada.'],
    ['enter'],
    [0, 'Babbo Natale! Le sette macchine sono ferme, una dopo l\'altra!', 'cheer'],
    [7, 'Dentro ogni macchina c\'è una porta logica. È un cervello piccolissimo: le arrivano degli 1 e degli 0, e lei risponde con un 1 oppure con uno 0.'],
    [7, '1 vuol dire sì, acceso, c\'è. 0 vuol dire no, spento, non c\'è. Anche i computer parlano così.'],
    ['prova'],
    [8, 'Io ne so tre: sì, no e biscotto.'],
    ['S', 'Costruisci tu il regalo di Giulia, dal primo pezzo di legno fino al fiocco. Ogni macchina che riparte riaccende un anello dell\'albero.', 'wave']
  ],
  // la lanterna: 1 e 0 si provano con le mani, prima ancora di entrare in fabbrica
  lantern: { ask: 'Provaci tu! Premi il pulsante e accendi la lanterna.', on: 'Accesa! Questo è un 1. Adesso spegnila.', off: 'Spenta! Questo è uno 0. Visto? Sai già tutto quello che sa un computer.', hint: 'Il pulsante è qui, davanti a te. Premilo con la mano!' },
  // per ogni macchina: intro (che cosa serve, chi sono A, B e Y), rows (il commento a ogni caso
  // appena lo si prova: che cosa è successo e perché), found (la regola, legata alle porte già viste), win (dove si trova nella vita vera)
  stations: [
    { intro: [[0, 'Ciao, sono Rullo! Da qui parte tutto: su questo nastro viaggia il ceppo che diventerà il cavallino di Giulia.', 'wave'], [0, 'Vedi l\'occhio, lì dietro? È un sensore. Se vede un ostacolo dice 1, se non vede niente dice 0. Quel numero è l\'ingresso, e lo chiamiamo A.'], [0, 'Tra l\'occhio e il motore c\'è la porta logica. Legge A e decide l\'uscita, che si chiama Y: con 1 il nastro va, con 0 sta fermo.'], [0, 'La leva alza e abbassa la palla di neve. Muovila, e guarda che cosa risponde la porta!']],
      hint: 'Afferra la leva di zucchero e spostala avanti e indietro.',
      rows: { 1: 'L\'occhio vede la palla di neve: A è 1. La porta risponde 0, e il nastro si ferma. Meno male, sennò il ceppo ci sbatteva!', 0: 'Via libera: A è 0. E la porta risponde 1: il nastro va!' },
      found: [[0, 'Hai visto il trucco? Entra 1 ed esce 0, entra 0 ed esce 1. Fa sempre il contrario! È la porta NOT, che in inglese vuol dire non.']], goal: 'Adesso togli l\'ostacolo, così il ceppo può partire.',
      win: [[0, 'Va! Il ceppo corre in officina, e guarda l\'albero: il primo anello è acceso!'], [7, 'Succede anche nel tuo frigorifero: sportello chiuso, luce spenta. Sportello aperto, luce accesa. È una NOT!'], [8, 'Anch\'io sono una NOT. Se mi dicono di non mangiare i biscotti, li mangio.']] },
    { intro: [[1, 'Ehilà, sono Truciolo! Da questo ceppo tiro fuori il cavallino, ma mi servono due cose: il legno per i pezzi e la vernice per dipingerlo.', 'wave'], [1, 'Stavolta gli ingressi sono due. A è il rubinetto del legno, B quello della vernice: aperto vale 1, chiuso vale 0. L\'uscita Y è il mio tornio.'], [1, 'Con due ingressi i casi sono quattro. Gira le ruote e provali tutti: la lavagna li segna man mano.']],
      hint: 'Afferra una ruota e girala come un volante, fino in fondo.',
      rows: { '00': 'Tutti e due chiusi, 0 e 0. Non arriva niente e il tornio sta fermo: Y è 0.', 10: 'Arriva il legno, ma la vernice no. Un cavallino a metà non lo faccio: Y resta 0.', '01': 'C\'è la vernice, ma che cosa dipingo, l\'aria? Manca il legno: Y è 0.', 11: 'Legno e vernice insieme, 1 e 1. Adesso sì: il tornio parte, Y è 1!' },
      found: [[1, 'Su quattro casi, uno solo dà 1: quello con tutti e due gli ingressi a 1. È la porta AND, e AND vuol dire E. Il legno e la vernice.']], goal: 'Apri tutti e due i rubinetti e costruiamo il cavallino!',
      win: [[1, 'Guarda com\'è venuto bene, sembra che voglia correre! Secondo anello acceso.'], [7, 'Pensa a una cassaforte: ci vogliono la chiave e anche il codice. Se ne manca uno, non si apre. È una AND.']] },
    { intro: [[2, 'Ciuf ciuf! Sono Fischietto, e porto il cavallino al reparto dolci. Guardalo, è già sull\'ultimo vagone!', 'wave'], [2, 'La mia locomotiva ha due motori: A va a carbone, B va a batteria. Acceso vale 1, spento vale 0. L\'uscita Y è il treno: 1 vuol dire che viaggia.'], [2, 'Secondo te ragiona come l\'officina? Premi i tasti e scoprilo: verde accende, rosso spegne.']],
      hint: 'Premi i tasti colorati sul banco: verde accende, rosso spegne.',
      rows: { '00': 'Motori spenti, 0 e 0: non si muove una ruota. Y è 0.', 10: 'Solo il carbone, e il treno parte lo stesso! Y è 1.', '01': 'Solo la batteria, e va benissimo così: Y è 1.', 11: 'Tutti e due accesi, 1 e 1. Si viaggia anche così: Y è 1!' },
      found: [[2, 'Sta fermo in un caso solo, quando è tutto a 0. Appena c\'è almeno un 1, parte. È la porta OR, e OR vuol dire oppure.'], [2, 'La AND li vuole tutti, alla OR ne basta uno. Ecco la differenza!']], goal: 'Accendi almeno un motore e si parte!',
      win: [[2, 'In carrozza! Prossima fermata, i dolci! Terzo anello acceso!'], [7, 'È come una casa con due campanelli, uno davanti e uno dietro. Qualunque suoni, tu lo senti.']] },
    { intro: [[3, 'Benvenuto nel reparto più goloso! Sono Zuccherino. Questa macchina sforna dolci per la scatola di Giulia e per i due sacchi della slitta.', 'wave'], [3, 'Il guaio è che continua, continua, continua! Deve fermarsi solo quando i sacchi sono pieni tutti e due, sennò qui finiamo sommersi.'], [3, 'A è il sacco rosso, B il sacco verde: con un pacco dentro vale 1, vuoto vale 0. Y è la macchina: 1 lavora, 0 si ferma. Prova!']],
      hint: 'Prendi un pacco dal banco e lascialo cadere dentro un sacco. Poi prova a toglierlo.',
      rows: { '00': 'Sacchi vuoti, 0 e 0: c\'è ancora tutto da fare. La macchina lavora, Y è 1.', 10: 'Il rosso è pieno, il verde no. Quindi non si smette: Y è ancora 1.', '01': 'Il verde è pieno, ma il rosso no. Avanti con i dolci: Y è 1.', 11: 'Pieni tutti e due, 1 e 1. E la macchina si ferma: Y è 0! Senti che silenzio.' },
      found: [[3, 'Ti ricordi la AND? Dava 1 solo con tutti e due gli ingressi a 1. Questa fa l\'opposto: dà 0 solo in quel caso.'], [3, 'È una AND con una NOT attaccata: NOT AND, cioè NAND. Guarda la lavagna: la NOT è quel pallino sulla punta del simbolo.']], goal: 'Riempi tutti e due i sacchi: la macchina si ferma, e la scatola di Giulia può partire!',
      win: [[3, 'Ferma al momento giusto, e la scatola è piena di dolci! Quarto anello acceso!'], [7, 'Ti dico un segreto: con tante NAND messe insieme si costruisce qualsiasi porta. Nel tuo telefono ce ne sono miliardi.']] },
    { intro: [[4, 'Alt! Sono Lente, controllo qualità. La scatola ha preso una botta, e guarda come è ridotto il cavallino!', 'wave'], [4, 'Gli ingressi sono due difetti: A vale 1 se è rotto, B vale 1 se è sporco. Attento, stavolta 1 è una brutta notizia! L\'uscita Y vale 1 solo se è promosso.'], [4, 'Il martello lo aggiusta, la spugna lo pulisce. Se li tocchi di nuovo il difetto torna, così puoi provare tutti i casi.']],
      hint: 'Tocca il martello o la spugna, e guarda come cambia il cavallino.',
      rows: { 11: 'Rotto e anche sporco, 1 e 1. Scartato: Y è 0.', 10: 'È pulito, ma è ancora rotto. Un difetto basta: Y è 0.', '01': 'Aggiustato, però è tutto sporco. Così non si regala: Y è 0.', '00': 'Né rotto né sporco, 0 e 0. Promosso, Y è 1!' },
      found: [[4, 'Passa in un caso solo, quando gli ingressi sono tutti e due a 0. È la porta NOR.'], [4, 'Alla OR bastava un 1 per accendersi, alla NOR ne basta uno per spegnersi. È la OR con il pallino della NOT sulla punta.']], goal: 'Sistemalo per bene: né rotto, né sporco.',
      win: [[4, 'Promosso! Neanche un graffio. Quinto anello acceso!'], [8, 'Se controllava me, con tutte queste briciole, non passavo.']] },
    { intro: [[5, 'Evviva, sono Fiocco! Io incarto i regali, e la mia macchina suona mentre lavora.', 'wave'], [5, 'A è la chiave del nastro rosso, B quella del nastro verde: girata vale 1, dritta vale 0. Y dice se il pacco è venuto bene.'], [5, 'Ti avviso, questa porta è capricciosa! Gira le chiavi con il polso, oppure toccale, e guarda il pacco.']],
      hint: 'Afferra una chiave e ruota il polso. Oppure toccala e basta.',
      rows: { '00': 'Nessun nastro, 0 e 0: la scatola resta aperta. Y è 0.', 10: 'Solo il rosso: un bel fiocco, preciso preciso. Y è 1!', '01': 'Solo il verde: che eleganza! Y è 1.', 11: 'Aiuto, tutti e due insieme si aggrovigliano! 1 e 1, e Y torna a 0.' },
      found: [[5, 'Sembrava una OR, vero? Però con due 1 la OR dà 1, e questa invece dà 0.'], [5, 'È la porta XOR: o l\'uno o l\'altro, mai insieme. Dà 1 solo quando A e B sono diversi.']], goal: 'Scegli un nastro solo. Quale piacerà a Giulia?',
      win: [[5, 'Che fiocco! Sesto anello acceso, ne manca uno solo!'], [7, 'Hai una luce con due interruttori, uno in cima e uno in fondo alle scale? Lì dentro c\'è una XOR.']] },
    { intro: [[6, 'Ultima macchina! Sono Timbro, e metto le etichette. Se sbaglio, il cavallino finisce a un altro bambino!', 'wave'], [6, 'A è il simbolo sulla letterina, B quello sull\'etichetta: la stella vale 0, il cuore vale 1. Y è il timbro, che scende solo quando è sicuro.'], [6, 'Premi i pulsanti per cambiare i simboli, e guarda quando timbra!']],
      hint: 'Premi i due pulsanti: uno cambia la letterina, l\'altro l\'etichetta.',
      rows: { '00': 'Stella e stella, 0 e 0. È lo stesso simbolo: timbro! Y è 1.', 11: 'Cuore e cuore, 1 e 1. Uguali anche questi: Y è 1!', '01': 'Stella sulla letterina, cuore sull\'etichetta. Non combaciano: Y è 0.', 10: 'Cuore sulla letterina, stella sull\'etichetta. Pacco sbagliato: Y è 0.' },
      found: [[6, 'Non le importa se sono 0 oppure 1, le importa che siano uguali. È la porta XNOR.'], [6, 'È la XOR con il pallino della NOT sulla punta: una cerca le differenze, l\'altra cerca le coppie.']], goal: 'Fai combaciare l\'etichetta con la letterina!',
      win: [[6, 'Timbrato! Il regalo di Giulia è pronto, e l\'hai fatto tutto tu. Settimo anello acceso!'], [6, 'Questi guanti nuovi sono per te. Guardati le mani!'], [7, 'I computer fanno così i confronti: un pezzetto alla volta, uguale o diverso.'], [8, 'Sette su sette! Corriamo sotto l\'albero!']] }
  ],
  recap: [[7, 'Prima della stella, un ripasso veloce! La AND li vuole tutti. La OR ne vuole almeno uno. La XOR li vuole diversi.', 'wave'], [7, 'NAND, NOR e XNOR sono le stesse tre con la NOT sulla punta: fanno il contrario. Adesso le conosci tutte!']],
  ask: [[7, 'Ne manca una sola! Prima di provarla, indovina: Y sarà 0 oppure 1?']],
  right: ['Esatto! Adesso provala, così ne siamo sicuri.', 'Bravo, hai capito la regola! Provala e vedrai.', 'Giusto! Ragioni già come una porta logica.'],
  wrong: ['Uhm, io dico di no. Provala e guarda che cosa succede.', 'Quasi! Prova la combinazione e scopri perché.'],
  rescue: 'Ti do una mano io! Guarda bene la lavagna.',
  tree: [['S', 'Oh oh oh! La fabbrica è ripartita, e l\'albero ha tutti e sette i suoi anelli. Sei stato straordinario!', 'wave'], ['S', 'Manca solo la stella, lassù in cima. E quella spetta a te: premi il grande pulsante rosso!']],
  treeHint: 'Il pulsante rosso è proprio davanti a te. Premilo con tutta la mano!',
  star: [[7, 'La stella! Si vede da tutto il Polo Nord!', 'cheer'], ['S', 'Adesso la slitta conosce la strada. Venite in salotto: il latte è caldo e i biscotti sono appena sfornati!']],
  living: [['S', 'Vieni vicino al fuoco, ti sei meritato una pausa! Latte o biscotti? Sul carrellino c\'è tutto: serviti pure!']],
  livingHint: 'Il carrellino è proprio davanti a te. Prendi quello che preferisci!',
  livingAte: {
    biscotto: [['S', 'Ottima scelta! Cannella, zenzero e un pizzico di logica.']], latte: [['S', 'Alla salute! Latte caldo e miele, la ricetta di mia nonna.']],
    poi: [[7, 'Latte o biscotti? È una OR: va bene uno, va bene l\'altro, e vanno bene anche tutti e due!'], [8, 'Io invece sono una AND: li voglio sempre insieme!'], ['S', 'Si è fatto tardi. Usciamo, voglio salutarti prima di partire.']]
  },
  yard: [['S', 'Senti che aria! La slitta è carica, e le renne non stanno più ferme.', 'wave'], ['S', 'Anzi no, manca un regalo. Il tuo! Prendi il cavallino di Giulia e mettilo nel mio sacco.', 'talk'], ['give'], ['S', 'Ecco, adesso c\'è proprio tutto. Domattina Giulia salterà di gioia, e sarà merito tuo.', 'cheer'], ['S', 'Grazie, amico mio. Da stanotte sei ufficialmente un Mago delle Porte Logiche.', 'talk'], [7, 'Evviva il Mago!', 'cheer'], ['S', 'Ora devo andare: c\'è un mondo intero che aspetta.'], ['board'], ['S', 'Oh oh oh! Buon Natale a tutti!'], ['fly'], [7, 'Guarda, vola dentro l\'aurora!', 'cheer'], [8, 'Ciao Babbo! E portami un cappello nuovo!', 'cheer'], ['end']],
  giveHint: 'Il pacco è lì, sulla cassa di legno. Prendilo e lascialo cadere nel sacco!'
};
