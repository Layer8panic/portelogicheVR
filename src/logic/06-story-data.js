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
  { key: 'workshop', gate: 'AND', title: 'L\'officina', pos: [-10.5, -36.4], inputs: { A: 0, B: 0 }, names: { A: 'Legno', B: 'Vernice' }, out: ['ferma', 'costruisce'], rule: 'Servono tutti e due', goal: 'Apri tutti e due i rubinetti', build: I => new GateNode('g', 'AND', [I.A, I.B]) },
  { key: 'train', gate: 'OR', title: 'Il trenino della fabbrica', pos: [-10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Carbone', B: 'Batteria' }, out: ['fermo', 'in viaggio'], rule: 'Ne basta uno', goal: 'Accendi almeno un motore', build: I => new GateNode('g', 'OR', [I.A, I.B]) },
  { key: 'sweets', gate: 'NAND', title: 'La macchina dei dolci', pos: [-5.3, -48.4], inputs: { A: 0, B: 0 }, names: { A: 'Sacco rosso', B: 'Sacco verde' }, out: ['ferma', 'lavora'], rule: 'Si ferma solo con tutti e due', goal: 'Svuota almeno un sacco', build: I => new GateNode('g', 'NAND', [I.A, I.B]) },
  { key: 'check', gate: 'NOR', title: 'Il controllo qualità', pos: [5.3, -48.4], inputs: { A: 1, B: 1 }, names: { A: 'Rotto', B: 'Sporco' }, out: ['scartato', 'promosso'], rule: 'Solo se sono tutti a 0', goal: 'Né rotto, né sporco', build: I => new GateNode('g', 'NOR', [I.A, I.B]) },
  { key: 'wrap', gate: 'XOR', title: 'L\'incarto', pos: [10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Nastro rosso', B: 'Nastro verde' }, out: ['non va', 'incartato'], rule: 'Solo se sono DIVERSI', goal: 'Un nastro solo, scegli tu quale', build: I => new GateNode('g', 'XOR', [I.A, I.B]) },
  { key: 'label', gate: 'XNOR', title: 'L\'etichetta', pos: [10.5, -36.4], inputs: { A: 0, B: 1 }, names: { A: 'Letterina', B: 'Etichetta' }, out: ['sbagliata', 'giusta!'], rule: 'Solo se sono UGUALI', goal: 'Lo stesso simbolo su tutte e due', build: I => new GateNode('g', 'XNOR', [I.A, I.B]) }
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
    [7, 'Le comandano le porte logiche: cervelli piccolissimi, che capiscono solo due parole. 1 vuol dire sì, 0 vuol dire no.'],
    [8, 'Io ne so tre: sì, no e biscotto.'],
    ['S', 'Costruisci tu il regalo di Giulia, dal primo pezzo di legno fino al fiocco. Ogni macchina che riparte riaccende un anello dell\'albero.', 'wave']
  ],
  stations: [
    { intro: [[0, 'Ciao, sono Rullo! Da questo nastro parte tutto. Vedi il ceppo di legno con il nastrino? Diventerà il cavallino di Giulia.', 'wave'], [0, 'L\'occhio è il sensore, e lo chiamiamo A: se vede un ostacolo vale 1, se è libero vale 0. Il nastro è l\'uscita, e si chiama Y.'], [0, 'Con la leva alzi e abbassi la palla di neve. Prova, e guarda che cosa fa il nastro!']],
      hint: 'Afferra la leva di zucchero e spostala avanti e indietro.',
      found: [[0, 'Visto? Ostacolo sì, nastro no. Ostacolo no, nastro sì. La porta NOT fa sempre il contrario!']], goal: 'Adesso togli l\'ostacolo, così il ceppo può partire.',
      win: [[0, 'Va! Il ceppo corre in officina, e guarda l\'albero: il primo anello è acceso!'], [8, 'Anch\'io sono una porta NOT. Se mi dicono di non mangiare i biscotti, li mangio.']] },
    { intro: [[1, 'Ehilà, sono Truciolo! Ecco il ceppo di Giulia, appena sceso dal nastro.', 'wave'], [1, 'Per fare il cavallino mi servono il legno E la vernice. Ogni ruota apre un rubinetto: aperto vale 1, chiuso vale 0.'], [1, 'Prova tutte le combinazioni. La lavagna si ricorda quelle che hai trovato.']],
      hint: 'Afferra una ruota e girala come un volante, fino in fondo.',
      found: [[1, 'Solo legno, niente. Solo vernice, niente. La porta AND dà 1 soltanto quando ci sono tutti e due!']], goal: 'Apri tutti e due i rubinetti e costruiamo il cavallino!',
      win: [[1, 'Guarda com\'è venuto bene, sembra che voglia correre! Secondo anello acceso.'], [7, 'AND vuol dire E: questo E quello. Il cavallino adesso sale sul trenino!']] },
    { intro: [[2, 'Ciuf ciuf! Io sono Fischietto. Il cavallino di Giulia è già a bordo, sull\'ultimo vagone.', 'wave'], [2, 'Lo porto al reparto dolci. Il treno va a carbone OPPURE a batteria: tasto verde acceso, cioè 1, tasto rosso spento, cioè 0.']],
      hint: 'Premi i tasti colorati sul banco: verde accende, rosso spegne.',
      found: [[2, 'Con un motore parte, e con due parte lo stesso. Alla porta OR basta un 1, uno qualsiasi!']], goal: 'Accendi almeno un motore e si parte!',
      win: [[2, 'In carrozza! Prossima fermata, i dolci! Terzo anello acceso!'], [8, 'La AND è severa, la OR è generosa. Io faccio il tifo per la OR.']] },
    { intro: [[3, 'Benvenuto nel reparto più goloso! Sono Zuccherino, e in ogni scatola metto una manciata di dolci.', 'wave'], [3, 'Quelli che avanzano vanno nei due sacchi di scorta. La macchina si ferma solo quando i sacchi sono pieni tutti e due.'], [3, 'Un pacco dentro il sacco vale 1. Sacco vuoto, 0. Riempili e svuotali!']],
      hint: 'Prendi un pacco dal banco e lascialo cadere dentro un sacco. Poi prova a toglierlo.',
      found: [[3, 'È una AND con un NOT attaccato in fondo: NOT AND, cioè NAND. Dà 0 solo quando sono tutti e due a 1.']], goal: 'Togli un pacco, così la macchina riparte e riempie la scatola!',
      win: [[3, 'La scatola di Giulia è piena di dolci! Quarto anello acceso!'], [7, 'Ti dico un segreto: con tante NAND messe insieme si costruisce qualsiasi porta. Nel tuo telefono ce ne sono miliardi.']] },
    { intro: [[4, 'Alt! Sono Lente, controllo qualità. Il trenino ha preso una buca, e guarda come è ridotto il cavallino!', 'wave'], [4, 'Da qui passa solo se non è né rotto né sporco. Con il martello lo aggiusti, con la spugna lo pulisci.'], [4, 'Se li tocchi di nuovo torna come prima, così puoi provare tutte le combinazioni. Tanto poi lo sistemiamo!']],
      hint: 'Tocca il martello o la spugna, e guarda come cambia il cavallino.',
      found: [[4, 'Basta un difetto solo, e non passa. La NOR è una OR rovesciata: dà 1 soltanto quando sono tutti a 0.']], goal: 'Sistemalo per bene: né rotto, né sporco.',
      win: [[4, 'Promosso! Neanche un graffio. Quinto anello acceso!'], [8, 'Se controllava me, con tutte queste briciole, non passavo.']] },
    { intro: [[5, 'Evviva, sono Fiocco! Io incarto, e la mia macchina suona mentre lavora.', 'wave'], [5, 'Ci sono due nastri, rosso e verde, e ognuno ha la sua chiave. Girata vale 1, dritta vale 0.'], [5, 'Gira le chiavi con il polso, oppure toccale, e guarda che cosa succede al pacco!']],
      hint: 'Afferra una chiave e ruota il polso. Oppure toccala e basta.',
      found: [[5, 'Nessun nastro, resta aperto. Tutti e due, si aggroviglia! La XOR dà 1 solo se gli ingressi sono DIVERSI.']], goal: 'Scegli un nastro solo. Quale piacerà a Giulia?',
      win: [[5, 'Che fiocco! Sesto anello acceso, ne manca uno solo!'], [7, 'OR dice almeno uno. XOR dice uno solo, non due. Sembra poco, ma cambia tutto.']] },
    { intro: [[6, 'Ultima macchina! Sono Timbro, e metto le etichette. Se sbaglio, il cavallino finisce a un altro bambino!', 'wave'], [6, 'A sinistra c\'è la letterina, a destra l\'etichetta. I pulsanti cambiano il simbolo: 0 è la stella, 1 è il cuore.']],
      hint: 'Premi i due pulsanti: uno cambia la letterina, l\'altro l\'etichetta.',
      found: [[6, 'Stella con stella, sì. Cuore con cuore, sì. Diversi, no! La XNOR ti dice se due cose sono UGUALI.']], goal: 'Fai combaciare l\'etichetta con la letterina!',
      win: [[6, 'Timbrato! Il regalo di Giulia è pronto, e l\'hai fatto tutto tu. Settimo anello acceso!'], [6, 'Questi guanti nuovi sono per te. Guardati le mani!'], [8, 'Sette su sette! Corriamo sotto l\'albero!']] }
  ],
  ask: [[7, 'Ne manca una sola! Prima di provarla, indovina: Y sarà 0 oppure 1?']],
  right: ['Esatto! Adesso provala, così ne siamo sicuri.', 'Bravo, hai capito la regola! Provala e vedrai.', 'Giusto! Ragioni già come una porta logica.'],
  wrong: ['Uhm, io dico di no. Provala e guarda che cosa succede.', 'Quasi! Prova la combinazione e scopri perché.'],
  rescue: 'Ti do una mano io! Guarda bene la lavagna.',
  tree: [['S', 'Oh oh oh! La fabbrica è ripartita, e l\'albero ha tutti e sette i suoi anelli. Sei stato straordinario!', 'wave'], ['S', 'Manca solo la stella, lassù in cima. E quella spetta a te: premi il grande pulsante rosso!']],
  treeHint: 'Il pulsante rosso è proprio davanti a te. Premilo con tutta la mano!',
  star: [[7, 'La stella! Si vede da tutto il Polo Nord!', 'cheer'], ['S', 'Adesso la slitta conosce la strada. Venite in salotto: il latte è caldo e i biscotti sono appena sfornati!']],
  living: [['S', 'Vieni vicino al fuoco. Prendi un biscotto e portalo alla bocca, oppure bevi un sorso di latte!']],
  livingAte: [['S', 'Buoni, vero? Cannella, zenzero e un pizzico di logica.', 'talk'], [7, 'Croccantissimi!'], [8, 'Io ne ho già mangiati quattro. Va bene, cinque.'], ['S', 'Si è fatto tardi. Usciamo, voglio salutarti prima di partire.', 'wave']],
  yard: [['S', 'Senti che aria! La slitta è carica, e le renne non stanno più ferme.', 'wave'], ['S', 'Anzi no, manca un regalo. Il tuo! Prendi il cavallino di Giulia e mettilo nel mio sacco.', 'talk'], ['give'], ['S', 'Ecco, adesso c\'è proprio tutto. Domattina Giulia salterà di gioia, e sarà merito tuo.', 'cheer'], ['S', 'Grazie, amico mio. Da stanotte sei ufficialmente un Mago delle Porte Logiche.', 'talk'], [7, 'Evviva il Mago!', 'cheer'], ['S', 'Ora devo andare: c\'è un mondo intero che aspetta.'], ['board'], ['S', 'Oh oh oh! Buon Natale a tutti!'], ['fly'], [7, 'Guarda, vola dentro l\'aurora!', 'cheer'], [8, 'Ciao Babbo! E portami un cappello nuovo!', 'cheer'], ['end']],
  giveHint: 'Il pacco è lì, sulla cassa di legno. Prendilo e lascialo cadere nel sacco!'
};
