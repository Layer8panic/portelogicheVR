'use strict';
/* =========================================================
   LE 7 STAZIONI (dalla porta più semplice alla più difficile) E IL COPIONE
   Ogni stazione si gioca in tre tempi:
     1. MONTA    la tempesta ha fatto saltare le porte logiche: si prende il pezzo e lo si infila nel quadro.
                 Le prime sono pezzi unici, poi si costruiscono: AND + NOT, OR + NOT, XOR + NOT
     2. SCOPRI   si provano tutte le combinazioni e la tabella di verità si riempie da sola
     3. RIAVVIA  si mettono gli ingressi giusti e si preme il pulsante rosso: il reparto riparte, la linea
                 dei giocattoli arriva fino alla macchina dopo, e un anello del Grande Albero torna a brillare
   Gli elfi saprebbero fare da soli: il guasto è la scusa per passare la Vigilia insieme e insegnare a chi gioca
   come funziona la fabbrica. Le frasi sono corte, una cosa alla volta, con le stesse parole per le stesse cose.
   Le sette macchine sono una catena di montaggio: lo stesso regalo, il cavallino di Giulia,
   passa dall'una all'altra sul nastro che gira intorno all'albero e alla fine sale sulla slitta.
   pos = dove sta il giocatore: sempre spalle al muro, con l'albero davanti, dietro la macchina
   ========================================================= */
const STATIONS_CFG = [
  { key: 'belt', gate: 'NOT', title: 'Il nastro trasportatore', dept: 'Nastri', pos: [-6.2, -31.5], inputs: { A: 1 }, names: { A: 'Ostacolo' }, yName: 'Nastro', out: ['fermo', 'va!'], rule: 'Fa il contrario', goal: 'Togli l\'ostacolo dal nastro', build: I => new GateNode('g', 'NOT', [I.A]), quadro: { slots: ['NOT'], tray: ['NOT'] } },
  { key: 'workshop', gate: 'AND', title: 'L\'officina', dept: 'Officina', pos: [-10.5, -36.4], inputs: { A: 0, B: 0 }, names: { A: 'Legno', B: 'Vernice' }, yName: 'Tornio', out: ['fermo', 'costruisce'], rule: 'Li vuole tutti e due', goal: 'Apri tutti e due i rubinetti', build: I => new GateNode('g', 'AND', [I.A, I.B]), quadro: { slots: ['AND'], tray: ['AND'] } },
  { key: 'train', gate: 'OR', title: 'Il trenino della fabbrica', dept: 'Stazione', pos: [-10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Carbone', B: 'Batteria' }, yName: 'Treno', out: ['fermo', 'in viaggio'], rule: 'Ne basta uno', goal: 'Accendi almeno un motore', build: I => new GateNode('g', 'OR', [I.A, I.B]), quadro: { slots: ['OR'], tray: ['AND', 'OR'] } },
  { key: 'sweets', gate: 'NAND', title: 'La macchina dei dolci', dept: 'Dolci', want: 0, pos: [-5.3, -48.4], inputs: { A: 0, B: 0 }, names: { A: 'Sacco rosso', B: 'Sacco verde' }, yName: 'Dolci', out: ['ferma', 'lavora'], rule: 'Dà 0 solo se sono tutti a 1', goal: 'Riempi i due sacchi e falla fermare', build: I => new GateNode('g', 'NAND', [I.A, I.B]), quadro: { slots: ['AND', 'NOT'], fixed: ['AND', null], tray: ['OR', 'NOT'], fromA: [[-0.5, 0.82, -0.44], [-0.41, 0.876, -0.55], [-0.375, 0.93, -0.64]], fromB: [[0.5, 0.82, -0.44], [0.41, 0.876, -0.53], [0.375, 0.9, -0.555]] } },
  { key: 'stars', gate: 'NOR', title: 'La nanna dei giocattoli', dept: 'Nanna', pos: [5.3, -48.4], inputs: { A: 1, B: 1 }, names: { A: 'Luce', B: 'Musica' }, yName: 'Nanna', words: [' spenta', ' accesa'], out: ['è sveglio', 'dorme!'], rule: 'Dà 1 solo se sono tutti a 0', goal: 'Spegni la luce e la musica', build: I => new GateNode('g', 'NOR', [I.A, I.B]), quadro: { slots: ['OR', 'NOT'], fixed: ['OR', null], tray: ['NOT', 'AND'] } },
  { key: 'wrap', gate: 'XOR', title: 'L\'incarto', dept: 'Incarto', pos: [10.5, -43.6], inputs: { A: 0, B: 0 }, names: { A: 'Nastro rosso', B: 'Nastro verde' }, yName: 'Pacco', out: ['non va', 'incartato'], rule: 'Solo se sono DIVERSI', goal: 'Un nastro solo, scegli tu quale', build: I => new GateNode('g', 'XOR', [I.A, I.B]), quadro: { slots: ['XOR'], fixed: ['OR'], tray: ['XOR'] } },
  { key: 'label', gate: 'XNOR', title: 'L\'etichetta', dept: 'Spedizioni', pos: [10.5, -36.4], inputs: { A: 0, B: 1 }, names: { A: 'Letterina', B: 'Etichetta' }, yName: 'Timbro', words: [' di Giulia', ' di Marco'], out: ['sbagliato', 'giusto!'], rule: 'Solo se sono UGUALI', goal: 'Letterina ed etichetta di Giulia', goalKey: '00', vals: ['Giulia', 'Marco'], build: I => new GateNode('g', 'XNOR', [I.A, I.B]), quadro: { slots: ['XOR', 'NOT'], tray: ['AND', 'NOT', 'OR', 'XOR'] } }
];
const LAB_POS = [6.2, -31.5], TREE_C = [0, -40], TREE_H = 5.9, TREE_R = 2.35;
const ELF_NAMES = ['Rullo', 'Truciolo', 'Fischietto', 'Zuccherino', 'Lente', 'Fiocco', 'Timbro', 'Neve', 'Pino'];
// copione: 'S' = Babbo Natale, numeri = elfi (7 = Neve, 8 = Pino)
const SCRIPT = {
  hands: [['S', 'Vedo che giochi a mani nude: ottimo! Tocca le cose con l\'indice e chiudi la mano per afferrarle. Se giri il palmo verso il viso, trovi tre pulsanti che ti aiutano.', 'wave']],
  intro: [
    ['S', 'Oh oh oh! Eccoti al Polo Nord! Ti stavo aspettando.', 'wave'],
    ['S', 'Stanotte è la Vigilia, ma abbiamo un problema. Un fulmine ha colpito la fabbrica dei giocattoli e tutte le macchine si sono fermate.'],
    ['enter'],
    [0, 'Babbo Natale, la fabbrica è al buio! Anche il Grande Albero si è spento!', 'cheer'],
    [7, 'Il fulmine ha fatto saltare le porte logiche. Sono i pezzi che permettono alle macchine di prendere una decisione.'],
    ['S', 'Guarda la mia lista. Tutti i regali sono pronti, tranne l\'ultimo: quello di Giulia. Vuole un cavallino a dondolo. Ci aiuti a costruirlo?', 'wave'],
    [7, 'Ti serve sapere una cosa sola. Le macchine capiscono due numeri: 1 vuol dire sì, oppure acceso. 0 vuol dire no, oppure spento.'],
    ['prova'],
    [8, 'Io conosco anche un terzo numero: biscotto!'],
    ['S', 'Perfetto! Adesso vai in fabbrica: gli elfi ti spiegheranno tutto, una macchina alla volta.', 'wave']
  ],
  // la lanterna: 1 e 0 si provano con le mani, prima ancora di entrare in fabbrica
  lantern: { ask: 'Prova tu! Premi il pulsante e accendi la lanterna.', on: 'La lanterna è accesa: questo è un 1. Adesso premi di nuovo e spegnila.', off: 'La lanterna è spenta: questo è uno 0. Hai già capito come ragiona un computer!', hint: 'Il pulsante è davanti a te, sotto la lanterna. Premilo con la mano.' },
  // per ogni macchina: intro (che cosa serve e quale porta montare), montata (chi sono A, B e Y),
  // rows (il commento a ogni caso appena lo si prova), found (la regola), win (dove si trova nella vita vera)
  sbagliata: { due: 'Qui arrivano due fili, ma la NOT ha un ingresso solo. Ti serve una porta con due ingressi.', uno: 'Qui arriva un filo solo, ma questa porta ha due ingressi. L\'unica porta con un ingresso solo è la NOT.' },
  stations: [
    { intro: [[0, 'Ciao, io sono Rullo! Eccoti in fabbrica, finalmente. Prima di cominciare, però, dobbiamo confessarti un segreto.', 'wave'], [7, 'Noi elfi sappiamo riparare le macchine. Avremmo potuto fare tutto da soli! Era solo una scusa per averti qui con noi.', 'cheer'], [7, 'Volevamo insegnarti come funziona la nostra fabbrica. Quindi oggi le macchine le fai ripartire tu, e noi ti spieghiamo come si fa.'], [0, 'Cominciamo da qui. Questo nastro porta i ceppi di legno all\'officina. Per funzionare gli serve una porta NOT: prendila dal vassoio e mettila nella presa dorata.']],
      monta: 'Prendi il blocco arancione dal vassoio e mettilo nella presa dorata, al centro del quadro.',
      montata: [[0, 'Ottimo! A è l\'ingresso, e lo decide quell\'occhio là in fondo. Se vede un ostacolo, A vale 1. Se non vede niente, A vale 0.', 'cheer'], [0, 'Y è l\'uscita, e comanda il nastro. Con 1 il nastro si muove, con 0 sta fermo. Ora sposta la leva e guarda che cosa succede.']],
      hint: 'Afferra la leva a strisce e spostala dall\'altra parte.',
      rows: { 1: 'C\'è un ostacolo, quindi A vale 1. La NOT risponde 0 e il nastro si ferma.', 0: 'Non c\'è nessun ostacolo, quindi A vale 0. La NOT risponde 1 e il nastro si muove.' },
      found: [[0, 'Hai visto? Se entra 1 esce 0, se entra 0 esce 1. La NOT risponde sempre il contrario.']], goal: 'Togli l\'ostacolo con la leva, poi premi il pulsante rosso per riavviare il reparto.',
      win: [[0, 'Evviva, il nastro si muove! I ceppi entrano nella galleria e vanno all\'officina. Il primo è quello di Giulia.'], [7, 'Hai una NOT anche in casa: la luce del frigorifero. Se lo sportello è chiuso, la luce è spenta. Se è aperto, la luce è accesa.']] },
    { intro: [[1, 'Ciao, io sono Truciolo e questa è l\'officina. Qui il ceppo di Giulia diventa un cavallino. Lo fa il tornio, la macchina che vedi al centro.', 'wave'], [1, 'Il tornio ha bisogno di due cose insieme: il legno e la vernice. Per questo gli serve una porta AND. È il blocco blu: mettilo nella presa.']],
      monta: 'Prendi il blocco blu dal vassoio e mettilo nella presa dorata.',
      montata: [[1, 'Perfetto! A è il rubinetto del legno, B è il rubinetto della vernice. Aperto vale 1, chiuso vale 0. Y è il tornio.', 'cheer'], [1, 'Con due ingressi ci sono quattro casi. Gira le due ruote e provali tutti: la lavagna li segna per te.']],
      hint: 'Afferra una ruota e girala come un volante.',
      rows: { '00': 'I rubinetti sono chiusi tutti e due: 0 e 0. Il tornio sta fermo, quindi Y vale 0.', 10: 'Arriva il legno, ma manca la vernice. Il tornio aspetta: Y vale 0.', '01': 'Arriva la vernice, ma manca il legno. Il tornio aspetta: Y vale 0.', 11: 'Ci sono il legno e la vernice: 1 e 1. Il tornio parte, Y vale 1! Guarda il ceppo.' },
      found: [[1, 'La AND risponde 1 in un caso solo: quando tutti e due gli ingressi valgono 1. In inglese and vuol dire e: il legno e la vernice.']], goal: 'Apri tutti e due i rubinetti, poi premi il pulsante rosso.',
      win: [[1, 'Che bel cavallino! Adesso l\'officina lavora da sola, e dal tornio escono anche robot, orsetti e bambole.'], [7, 'Una cassaforte funziona come una AND: per aprirla servono la chiave e il codice. Se ne manca uno, resta chiusa.']] },
    { intro: [[2, 'Ciao, io sono Fischietto! Il mio trenino porta i giocattoli al reparto dei dolci. Ha due motori: uno va a carbone, l\'altro a batteria.', 'wave'], [2, 'Per partire basta un motore solo, uno qualsiasi. Sul vassoio ci sono due porte: la AND, che conosci già, e la OR. Quale scegli?']],
      monta: 'La AND vuole tutti e due i motori accesi, ma a me ne basta uno. Prova con la OR, il blocco verde.',
      sbagliata: { AND: 'Con la AND il treno parte solo se i motori sono accesi tutti e due. A me ne basta uno: prova l\'altra porta.' },
      montata: [[2, 'Giusto, è la OR! A è il motore a carbone, B è il motore a batteria. Acceso vale 1, spento vale 0. Y è il treno.', 'cheer'], [2, 'Prova i quattro casi: il tasto verde accende il motore, il tasto rosso lo spegne.']],
      hint: 'Premi i tasti sul banco: quello verde accende, quello rosso spegne.',
      rows: { '00': 'I motori sono spenti tutti e due: 0 e 0. Il treno sta fermo, quindi Y vale 0.', 10: 'È acceso solo il carbone. Basta per partire: Y vale 1.', '01': 'È accesa solo la batteria. Basta per partire: Y vale 1.', 11: 'I motori sono accesi tutti e due: 1 e 1. Il treno viaggia, quindi Y vale 1.' },
      found: [[2, 'La OR risponde 0 in un caso solo: quando tutti gli ingressi valgono 0. In inglese or vuol dire oppure.'], [2, 'Ricorda la differenza: la AND li vuole tutti e due, alla OR ne basta uno.']], goal: 'Accendi almeno un motore, poi premi il pulsante rosso.',
      win: [[2, 'In carrozza! Il cavallino di Giulia è partito. Prossima fermata: i dolci!'], [7, 'Pensa a una casa con due campanelli, uno davanti e uno dietro. Se qualcuno ne suona uno, tu lo senti. È una OR.']] },
    { intro: [[3, 'Ciao, io sono Zuccherino! Qui mettiamo i dolci nelle scatole. La macchina deve lavorare finché i due sacchi non sono pieni, poi deve fermarsi.', 'wave'], [3, 'Nel quadro c\'è già una AND. Però risponde 1 quando i sacchi sono pieni, cioè proprio quando la macchina si deve fermare. È il contrario di quello che serve!'], [3, 'Tu conosci una porta che risponde sempre il contrario. Mettila nella presa vuota, dopo la AND.']],
      monta: 'Ti serve la porta che risponde il contrario: la NOT. Mettila dopo la AND.',
      montata: [[3, 'Una AND seguita da una NOT si chiama NAND. A è il sacco rosso, B è il sacco verde: pieno vale 1, vuoto vale 0. Y è la macchina.', 'cheer'], [3, 'Metti i pacchi nei sacchi, poi prova a toglierli. Il numero in mezzo al quadro è la risposta della AND, prima che la NOT la cambi.']],
      hint: 'Prendi un pacco dal banco e lascialo cadere in un sacco. Poi prova a toglierlo.',
      rows: { '00': 'I sacchi sono vuoti: 0 e 0. La macchina deve lavorare, quindi Y vale 1.', 10: 'È pieno solo il sacco rosso. Manca quello verde, quindi la macchina continua: Y vale 1.', '01': 'È pieno solo il sacco verde. Manca quello rosso, quindi la macchina continua: Y vale 1.', 11: 'I sacchi sono pieni tutti e due: 1 e 1. La macchina si ferma, quindi Y vale 0.' },
      found: [[3, 'La NAND risponde 0 in un caso solo: quando tutti gli ingressi valgono 1. È il contrario della AND.'], [3, 'Nel disegno sulla lavagna c\'è un pallino sulla punta. Quel pallino è la NOT.']], goal: 'Riempi tutti e due i sacchi, poi premi il pulsante rosso.',
      win: [[3, 'La macchina si è fermata al momento giusto, e la scatola di Giulia è piena di dolci!'], [7, 'La NAND è speciale: usandone tante si può costruire qualsiasi altra porta. Nel tuo telefono ce ne sono miliardi.']] },
    { intro: [[4, 'Ciao, io sono Lente. Parla piano, per favore! Il viaggio in slitta è lungo, e prima di partire i giocattoli devono fare la nanna.', 'wave'], [4, 'Il cavallino però è sveglio, perché ci sono la luce accesa e la musica accesa. Per dormire vuole il buio e il silenzio, tutti e due.'], [4, 'Nel quadro c\'è una OR. Risponde 1 se è accesa almeno una delle due cose. A noi serve il contrario: quale porta metti dopo la OR?']],
      monta: 'Ti serve la porta che risponde il contrario: la NOT. Mettila dopo la OR.',
      montata: [[4, 'Una OR seguita da una NOT si chiama NOR. A è la luce, B è la musica: accesa vale 1, spenta vale 0. Y vale 1 quando il cavallino dorme.', 'cheer'], [4, 'Tocca la lampada e la radio per accenderle e spegnerle, e guarda che cosa fa il cavallino.']],
      hint: 'Tocca la lampada o la radio sul banco: un tocco spegne, un altro tocco accende.',
      rows: { 11: 'La luce e la musica sono accese: 1 e 1. Il cavallino è sveglio e balla, quindi Y vale 0.', 10: 'La musica è spenta, ma c\'è ancora la luce. Il cavallino resta sveglio: Y vale 0.', '01': 'La luce è spenta, ma c\'è ancora la musica. Il cavallino resta sveglio: Y vale 0.', '00': 'Non c\'è né luce né musica: 0 e 0. Il cavallino si addormenta, quindi Y vale 1!' },
      found: [[4, 'La NOR risponde 1 in un caso solo: quando tutti gli ingressi valgono 0. Né l\'uno né l\'altro!'], [4, 'È il contrario della OR. Infatti anche qui, nel disegno, c\'è il pallino della NOT.']], goal: 'Spegni la luce e la musica, poi premi il pulsante rosso.',
      win: [[4, 'Sogni d\'oro, cavallino! Adesso si addormentano anche tutti gli altri giocattoli della fila.'], [7, 'Lo schermo del computer fa la stessa cosa: si spegne solo se non tocchi né il mouse né la tastiera. È una NOR.']] },
    { intro: [[5, 'Ciao, io sono Fiocco e incarto i regali! Su ogni pacco va un nastro solo: quello rosso oppure quello verde. Mai tutti e due.', 'wave'], [5, 'Nel quadro c\'è una OR, ma non va bene: risponde 1 anche quando i nastri sono due. Toglila e metti al suo posto la XOR, il blocco giallo.']],
      monta: 'Prendi il blocco giallo e mettilo al posto della OR.',
      montata: [[5, 'Bene, questa è la XOR! A è il nastro rosso, B è il nastro verde. Se giri la chiave il nastro parte e vale 1. Y dice se il pacco è venuto bene.', 'cheer'], [5, 'Gira le due chiavi e prova i quattro casi. Cerca quello in cui la XOR è diversa dalla OR.']],
      hint: 'Afferra una chiave e girala, oppure toccala e basta.',
      rows: { '00': 'Non c\'è nessun nastro: 0 e 0. Il pacco resta aperto, quindi Y vale 0.', 10: 'C\'è solo il nastro rosso. Il fiocco è perfetto: Y vale 1.', '01': 'C\'è solo il nastro verde. Il fiocco è perfetto: Y vale 1.', 11: 'I nastri sono due e si aggrovigliano: 1 e 1. La XOR risponde 0. La OR, invece, avrebbe risposto 1.' },
      found: [[5, 'La XOR risponde 1 solo quando i due ingressi sono diversi. O l\'uno o l\'altro, ma non insieme.']], goal: 'Scegli un nastro solo per il pacco di Giulia, poi premi il pulsante rosso.',
      win: [[5, 'Che bel fiocco! Il pacco di Giulia è quasi pronto. Manca soltanto l\'etichetta.'], [7, 'Sulle scale di casa ci sono spesso due interruttori per la stessa luce, uno in basso e uno in alto. Insieme funzionano come una XOR.']] },
    { intro: [[6, 'Ciao, io sono Timbro. Questa è l\'ultima macchina: controlla che ogni regalo arrivi al bambino giusto.', 'wave'], [6, 'Oggi ho due letterine, una di Giulia e una di Marco, e due etichette con i loro nomi. Il timbro deve scendere solo se i due nomi sono uguali.'], [6, 'Questa porta la costruisci tu, con due pezzi. Nella prima presa metti la porta che riconosce le cose diverse. Nella seconda metti quella che risponde il contrario.']],
      monta: 'Nella prima presa va la XOR, il blocco giallo. Nella seconda va la NOT, il blocco arancione.', meta: 'Sì, è la XOR! Risponde 1 quando i nomi sono diversi. Adesso aggiungi la NOT, che dà la risposta contraria.',
      sbagliata: { AND: 'La AND risponde 1 solo se gli ingressi valgono 1 tutti e due. Qui serve la porta che riconosce le cose diverse: la XOR.', OR: 'Alla OR basta un ingresso a 1. Qui serve la porta che riconosce le cose diverse: la XOR.' },
      montata: [[6, 'Una XOR seguita da una NOT si chiama XNOR, e l\'hai costruita tu! A è il nome sulla letterina, B è il nome sull\'etichetta.', 'cheer'], [6, 'La macchina capisce solo i numeri, quindi Giulia vale 0 e Marco vale 1. Premi i due pulsanti per cambiare i nomi, e guarda il timbro.']],
      hint: 'Premi i due pulsanti sul banco: uno cambia la letterina, l\'altro cambia l\'etichetta.',
      rows: { '00': 'La letterina è di Giulia e l\'etichetta è di Giulia: 0 e 0. I nomi sono uguali, quindi Y vale 1. Timbro!', 11: 'La letterina è di Marco e l\'etichetta è di Marco: 1 e 1. I nomi sono uguali, quindi Y vale 1. Timbro!', '01': 'La letterina è di Giulia, ma l\'etichetta è di Marco. I nomi sono diversi, quindi Y vale 0.', 10: 'La letterina è di Marco, ma l\'etichetta è di Giulia. I nomi sono diversi, quindi Y vale 0.' },
      found: [[6, 'La XNOR risponde 1 quando i due ingressi sono uguali, non importa se sono due 0 o due 1. È il contrario della XOR.']], goal: 'Adesso spediamo il regalo di Giulia. Scegli la sua letterina e la sua etichetta, poi premi il pulsante rosso.',
      altro: 'Anche il regalo di Marco è giusto, ma adesso tocca a Giulia. Scegli la sua letterina e la sua etichetta.',
      win: [[6, 'Timbrato! Il regalo di Giulia è pronto, e la fabbrica funziona di nuovo tutta. L\'hai riavviata tu!'], [6, 'Questi guanti nuovi sono per te. Guardati le mani!'], [7, 'I computer fanno così quando controllano una password: confrontano i dati e guardano se sono uguali.'], [8, 'Sette macchine su sette! Corriamo sotto l\'albero!']] }
  ],
  recap: [[7, 'Ripassiamo insieme. La AND vuole tutti gli ingressi a 1. Alla OR ne basta uno. La XOR vuole due ingressi diversi.', 'wave'], [7, 'NAND, NOR e XNOR sono le stesse tre porte con una NOT alla fine, quindi rispondono il contrario.']],
  rescue: 'Ti aiuto io! Guarda bene che cosa succede.',
  nonAncora: 'Aspetta, gli ingressi non sono ancora giusti. Leggi la lavagna e riprova.',
  tree: [['S', 'Oh oh oh! Senti che bel rumore? La mia fabbrica lavora di nuovo, ed è merito tuo.', 'wave'], ['S', 'Gli elfi mi hanno detto che hai scoperto il nostro segreto. È vero, era una scusa: volevamo passare la Vigilia con te! Adesso premi il pulsante rosso e accendi la stella.']],
  treeHint: 'Il pulsante rosso è davanti a te. Premilo con la mano!',
  star: [[7, 'Che bella! La stella si vede da tutto il Polo Nord!', 'cheer'], ['S', 'Adesso la slitta troverà la strada. Mentre gli elfi caricano i regali, vieni in salotto: ci sono latte caldo e biscotti.']],
  living: [['S', 'Vieni vicino al fuoco, ti meriti una pausa! Sul carrellino ci sono latte e biscotti: prendi quello che vuoi.']],
  livingHint: 'Il carrellino è davanti a te. Prendi un biscotto oppure un bicchiere di latte!',
  livingAte: {
    biscotto: [['S', 'Ottima scelta! Sono biscotti alla cannella, appena sfornati.']], latte: [['S', 'Alla salute! È latte caldo con il miele, la ricetta di mia nonna.']],
    poi: [[7, 'Latte oppure biscotti? È una OR: va bene il latte, vanno bene i biscotti, e vanno bene anche insieme!'], [8, 'Io invece sono una AND: voglio sempre il latte e i biscotti!'], ['S', 'Si è fatto tardi. Andiamo fuori, voglio salutarti prima di partire.']]
  },
  yard: [['S', 'Che bella notte! La slitta è piena di regali e le renne sono pronte.', 'wave'], ['S', 'Manca solo il regalo di Giulia, quello che hai costruito tu. Prendilo e mettilo nel mio sacco.', 'talk'], ['give'], ['S', 'Adesso ci sono proprio tutti. Domani mattina Giulia sarà felicissima, e sarà merito tuo.', 'cheer'], ['S', 'Grazie di cuore. Da stanotte sei un Mago delle Porte Logiche!', 'talk'], [7, 'Evviva! E torna a trovarci: la prossima volta non ci servirà una scusa!', 'cheer'], ['S', 'Ora devo partire. I bambini di tutto il mondo mi aspettano.'], ['board'], ['S', 'Oh oh oh! Buon Natale a tutti!'], ['fly'], [7, 'Guarda, vola in mezzo all\'aurora boreale!', 'cheer'], [8, 'Ciao Babbo Natale! Portami un cappello nuovo!', 'cheer'], ['end']],
  giveHint: 'Il regalo è sulla cassa di legno. Prendilo e lascialo cadere nel sacco!'
};
