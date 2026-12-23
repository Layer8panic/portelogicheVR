'use strict';
/* =========================================================
   LE 7 STAZIONI (dalla porta più semplice alla più difficile) E IL COPIONE
   Ogni stazione si gioca in due tempi:
     1. SCOPRI   si provano tutte le combinazioni e la tabella di verità si riempie da sola
     2. ACCENDI  si lascia la macchina in funzione: un anello del Grande Albero torna a brillare
   pos = dove sta il giocatore: sempre spalle al muro, con l'albero davanti, dietro la macchina
   ========================================================= */
const STATIONS_CFG = [
  { key: 'lamps', gate: 'NOT', title: 'I lampioni del villaggio', pos: [-6.2, -31.5], inputs: { A: 1 }, names: { A: 'Sole' }, out: ['spenti', 'accesi'], rule: 'Fa il contrario', goal: 'Abbassa il sole', build: I => new GateNode('g', 'NOT', [I.A]) },
  { key: 'cocoa', gate: 'AND', title: 'La cioccolata calda', pos: [-10.5, -36.4], inputs: { A: 0, B: 0 }, names: { A: 'Latte', B: 'Cacao' }, out: ['ferma', 'pronta'], rule: 'Servono tutti e due', goal: 'Apri tutti e due i rubinetti', build: I => new GateNode('g', 'AND', [I.A, I.B]) },
  { key: 'train', gate: 'OR', title: 'Il trenino dei regali', pos: [-10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Carbone', B: 'Batteria' }, out: ['fermo', 'in viaggio'], rule: 'Ne basta uno', goal: 'Accendi almeno un motore', build: I => new GateNode('g', 'OR', [I.A, I.B]) },
  { key: 'sacks', gate: 'NAND', title: 'La macchina dei giocattoli', pos: [-5.3, -48.4], inputs: { A: 0, B: 0 }, names: { A: 'Sacco rosso', B: 'Sacco verde' }, out: ['ferma', 'lavora'], rule: 'Si ferma solo con tutti e due', goal: 'Svuota almeno un sacco', build: I => new GateNode('g', 'NAND', [I.A, I.B]) },
  { key: 'sleep', gate: 'NOR', title: 'La ninna nanna di Stella', pos: [5.3, -48.4], inputs: { A: 1, B: 1 }, names: { A: 'Tamburo', B: 'Trombetta' }, out: ['sveglia', 'dorme'], rule: 'Solo se sono tutti spenti', goal: 'Spegni tutti e due', build: I => new GateNode('g', 'NOR', [I.A, I.B]) },
  { key: 'carousel', gate: 'XOR', title: 'La giostra a due chiavi', pos: [10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Chiave sinistra', B: 'Chiave destra' }, out: ['ferma', 'gira'], rule: 'Solo se sono DIVERSI', goal: 'Una chiave diversa dall\'altra', build: I => new GateNode('g', 'XOR', [I.A, I.B]) },
  { key: 'gloves', gate: 'XNOR', title: 'La macchina dei guanti', pos: [10.5, -36.4], inputs: { A: 0, B: 1 }, names: { A: 'Guanto sinistro', B: 'Guanto destro' }, out: ['spaiati', 'un paio!'], rule: 'Solo se sono UGUALI', goal: 'Due guanti dello stesso colore', build: I => new GateNode('g', 'XNOR', [I.A, I.B]) }
];
const LAB_POS = [6.2, -31.5], TREE_C = [0, -40];
const ELF_NAMES = ['Lumino', 'Cannella', 'Fischietto', 'Bottone', 'Nanna', 'Girotondo', 'Guantino', 'Neve', 'Pino'];
// copione: 'S' = Babbo Natale, numeri = elfi (7 = Neve, 8 = Pino)
const SCRIPT = {
  intro: [
    ['S', 'Oh oh oh! Eccoti, finalmente! Benvenuto al Polo Nord!', 'wave'],
    ['S', 'Stanotte è la Vigilia, ma la tempesta ha spento il Grande Albero. E senza la sua luce la slitta non trova la strada.'],
    ['S', 'Per riaccenderlo servono sette macchine. Ognuna ridà all\'albero un anello di luci.'],
    ['enter'],
    [0, 'Babbo Natale! Le macchine sono tutte ferme, e in fabbrica è buio pesto!', 'cheer'],
    [7, 'Le comandano le porte logiche: cervelli piccolissimi, che capiscono solo due parole. 1 vuol dire sì, 0 vuol dire no.'],
    [8, 'Io ne so tre: sì, no e biscotto.'],
    ['S', 'Vai con loro. Gli elfi ti spiegano tutto, un passo alla volta. Ci vediamo sotto l\'albero!', 'wave']
  ],
  stations: [
    { intro: [[0, 'Ciao, sono Lumino, e mi occupo dei lampioni del villaggio.', 'wave'], [0, 'La leva A muove il sole: su vale 1, giù vale 0. I lampioni sono l\'uscita, e l\'uscita si chiama Y.'], [0, 'Sposta la leva e guarda che cosa fanno i lampioni!']],
      hint: 'Afferra la leva di zucchero e spostala avanti e indietro.',
      found: [[0, 'Hai visto? Con il sole si spengono, senza sole si accendono. La porta NOT fa sempre il contrario!']], goal: 'Adesso abbassa il sole e lascia il villaggio illuminato.',
      win: [[0, 'Che spettacolo! E guarda l\'albero: il primo anello è di nuovo acceso!'], [8, 'Anch\'io sono una porta NOT. Se mi dicono di non mangiare i biscotti, li mangio.']] },
    { intro: [[1, 'Ehilà, sono Cannella! Qui si prepara la cioccolata calda per tutta la fabbrica.', 'wave'], [1, 'Ci vogliono il latte E il cacao. Ogni ruota apre un rubinetto: aperto vale 1, chiuso vale 0.'], [1, 'Prova tutte le combinazioni. La lavagna si ricorda quelle che hai trovato.']],
      hint: 'Afferra una ruota e girala come un volante, fino in fondo.',
      found: [[1, 'Solo latte, niente. Solo cacao, niente. La porta AND dà 1 soltanto quando ci sono tutti e due!']], goal: 'Apri tutti e due i rubinetti e riempiamo la tazza!',
      win: [[1, 'Senti che profumo! Secondo anello acceso. La tazza sul banco è tua, bevila pure.'], [7, 'AND vuol dire E: questo E quello. Andiamo, il trenino ci aspetta!']] },
    { intro: [[2, 'Ciuf ciuf! Io sono Fischietto, e il mio trenino va a carbone OPPURE a batteria.', 'wave'], [2, 'Il tasto verde accende il motore, cioè 1. Il tasto rosso lo spegne, cioè 0. Provali tutti!']],
      hint: 'Premi i tasti colorati sul banco: verde accende, rosso spegne.',
      found: [[2, 'Con un motore parte, e con due parte lo stesso. Alla porta OR basta un 1, uno qualsiasi!']], goal: 'Accendi almeno un motore e si parte!',
      win: [[2, 'In carrozza! Terzo anello acceso!'], [8, 'La AND è severa, la OR è generosa. Io faccio il tifo per la OR.']] },
    { intro: [[3, 'Io sono Bottone. La mia macchina sforna giocattoli senza sosta, e si ferma solo quando i sacchi sono pieni.', 'wave'], [3, 'Tutti e due, però! Se anche uno solo è vuoto, lei continua.'], [3, 'Un pacco dentro il sacco vale 1. Sacco vuoto, 0. Riempili e svuotali!']],
      hint: 'Prendi un pacco dal banco e lascialo cadere dentro un sacco. Poi prova a toglierlo.',
      found: [[3, 'È una AND con un NOT attaccato in fondo: NOT AND, cioè NAND. Dà 0 solo quando sono tutti e due a 1.']], goal: 'Togli un pacco, così la macchina riparte!',
      win: [[3, 'Giocattoli per tutti! Quarto anello acceso!'], [7, 'Ti dico un segreto: con tante NAND messe insieme si costruisce qualsiasi porta. Nel tuo telefono ce ne sono miliardi.']] },
    { intro: [[4, 'Parla piano... Io sono Nanna, e Stella deve riposare prima del viaggio.', 'wave'], [4, 'Si addormenta solo se non suona niente: né il tamburo, né la trombetta. Toccali per accenderli e spegnerli.']],
      hint: 'Tocca il tamburo o la trombetta: ogni tocco li accende o li spegne.',
      found: [[4, 'Basta un rumore solo e lei si sveglia. La NOR è una OR rovesciata: dà 1 soltanto quando sono tutti a 0.']], goal: 'E adesso silenzio. Spegnili tutti e due.',
      win: [[4, 'Shhh, dorme come un ghiro. Quinto anello acceso!'], [8, 'Meno male che non russo io, altrimenti addio.']] },
    { intro: [[5, 'Evviva, sono Girotondo! Questa è la mia giostra, e ha due chiavi.', 'wave'], [5, 'Funziona come la luce delle scale: un interruttore sotto e uno sopra. Appena ne giri uno, cambia tutto.'], [5, 'Gira le chiavi con il polso, oppure toccale. 1 è girata, 0 è dritta.']],
      hint: 'Afferra una chiave e ruota il polso. Oppure toccala e basta.',
      found: [[5, 'Chiavi uguali, giostra ferma. Chiavi diverse, giostra che gira! La XOR dà 1 solo se gli ingressi sono DIVERSI.']], goal: 'Lasciala girare: una chiave diversa dall\'altra!',
      win: [[5, 'Si gira! Sesto anello acceso, ne manca uno solo!'], [7, 'OR dice almeno uno. XOR dice uno solo, non due. Sembra poco, ma cambia tutto.']] },
    { intro: [[6, 'Ultima macchina, e anche la più furba! Io sono Guantino, e metto insieme i guanti.', 'wave'], [6, 'Ogni pulsante sceglie un colore: 0 è rosso, 1 è verde. La macchina li cuce solo se fanno il paio.']],
      hint: 'Premi i due pulsanti: ognuno cambia il colore di un guanto.',
      found: [[6, 'Rosso con rosso, sì. Verde con verde, sì. Diversi, no! La XNOR ti dice se due cose sono UGUALI.']], goal: 'Fammi un bel paio: due guanti dello stesso colore!',
      win: [[6, 'Un paio perfetto, e te lo regalo: guardati le mani! Settimo anello acceso!'], [8, 'Sette su sette! Corriamo sotto l\'albero!']] }
  ],
  ask: [[7, 'Ne manca una sola! Prima di provarla, indovina: Y sarà 0 oppure 1?']],
  right: ['Esatto! Adesso provala, così ne siamo sicuri.', 'Bravo, hai capito la regola! Provala e vedrai.', 'Giusto! Ragioni già come una porta logica.'],
  wrong: ['Uhm, io dico di no. Provala e guarda che cosa succede.', 'Quasi! Prova la combinazione e scopri perché.'],
  rescue: 'Ti do una mano io! Guarda bene la lavagna.',
  tree: [['S', 'Oh oh oh! Sette macchine, sette anelli di luce. Sei stato straordinario!', 'wave'], ['S', 'Manca solo la stella, lassù in cima. E quella spetta a te: premi il grande pulsante rosso!']],
  treeHint: 'Il pulsante rosso è proprio davanti a te. Premilo con tutta la mano!',
  star: [[7, 'La stella! Si vede da tutto il Polo Nord!', 'cheer'], ['S', 'Adesso la slitta conosce la strada. Venite in salotto: il latte è caldo e i biscotti sono appena sfornati!']],
  living: [['S', 'Vieni vicino al fuoco. Prendi un biscotto e portalo alla bocca, oppure bevi un sorso di latte!']],
  livingAte: [['S', 'Buoni, vero? Cannella, zenzero e un pizzico di logica.', 'talk'], [7, 'Croccantissimi!'], [8, 'Io ne ho già mangiati quattro. Va bene, cinque.'], ['S', 'Si è fatto tardi. Usciamo, voglio salutarti prima di partire.', 'wave']],
  yard: [['S', 'Senti che aria! La slitta è carica, e le renne non stanno più ferme.', 'wave'], [4, 'Davanti a tutte c\'è Stella. Si è svegliata giusto in tempo!'], ['S', 'Grazie, amico mio. Da stanotte sei ufficialmente un Mago delle Porte Logiche.', 'talk'], [7, 'Evviva il Mago!', 'cheer'], ['S', 'Ora devo andare: c\'è un mondo intero che aspetta.'], ['board'], ['S', 'Oh oh oh! Buon Natale a tutti!'], ['fly'], [7, 'Guarda, vola dentro l\'aurora!', 'cheer'], [8, 'Ciao Babbo! E portami un cappello nuovo!', 'cheer'], ['end']]
};
