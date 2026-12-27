# Robot Wars: piano approvato da chi ci gioca

Battaglie tra robot, a turni, viste di lato, con gravità, in arene futuristiche. Il robot lo costruisci come vuoi con pezzi di movimento, pezzi neutri, energia/difesa e armi. Disegni e robot originali (il nome è anche quello di un programma TV: si usa solo il nome). Stile: cartone animato con contorni spessi, come Castle smashers, ma notturno, metallico e al neon. I robot devono avere carattere: occhi/visore sul Nucleo che reagisce.

## Costruzione

- Griglia **7 larghi × 6 alti**, **120 crediti**. I pezzi devono toccarsi (lati) e risalire al Nucleo; si va in battaglia solo con un robot valido.
- In battaglia, se si rompe un pezzo che ne reggeva altri, quelli non più collegati al **Nucleo** si staccano e cadono.
- Si perde quando si rompe il **Nucleo** (o si finisce fuori/nella lava senza rimedio).
- Pesi e forma contano: l'officina mostra peso, energia, baricentro e avvisa se il robot è sbilanciato, senza movimento o senza armi.
- 6 robot pronti: corazzato, volante, artigliere, laser, sega, kamikaze. 3 posti per salvare (chiavi nuove, per esempio `slotsR`, `slotR`).

## Turno

- 25 secondi. **Energia 10 a turno**, da dividere come si vuole tra muoversi, sparare (anche più armi o più volte, se l'energia basta) e difendersi. Il turno finisce quando si preme «Fine turno», scade il tempo o non resta niente da fare.
- **Peso**: chi pesa meno agisce prima, salta e vola meglio, ma viene spinto di più.
- **Equilibrio**: i robot alti o sbilanciati possono ribaltarsi con spinte ed esplosioni; rimettersi in piedi costa energia.
- **Rottami**: i pezzi persi restano a terra; passandoci sopra si ripara un proprio pezzo.
- **Sovraccarico**: si carica con i danni subiti; pieno, dà un turno a energia doppia.
- Mentre si aspetta si possono toccare i pezzi degli altri robot per leggerne la scheda e preparare la mira del proprio turno.
- Dopo un certo numero di turni l'arena si stringe, così la partita finisce.
- Mira a fionda come in Castle smashers: premi, tira indietro, lascia e parte. I puntini mostrano solo l'inizio del volo (corto apposta: non deve arrivare all'avversario). Toccando durante il volo si attivano i poteri di alcune armi.
- I pulsanti degli attrezzi del robot (movimenti speciali, armi, difese) stanno nel vassoio in basso, con costo in energia ben visibile. Tenere premuto = scheda.

## I 47 pezzi (★ = i 26 della prima versione)

**Movimento (9)**: ★Ruote (economiche, veloci in piano) · ★Cingoli (lenti, salgono ovunque, resistono alle spinte) · ★Molla (salto mirato col dito) · ★Razzetti (spinta secca nella direzione che vuoi, bruciano chi sta sotto) · ★Propulsori (volo libero finché c'è energia, più pesi più consumi) · Zampe (si arrampicano sulle pareti, fragili) · Cuscino magnetico (plana su buchi e lava, le spinte contano doppio) · Rampino (ti tira al punto agganciato) · Teletrasporto (10 metri, ogni 3 turni).

**Neutre (8)**: ★Telaio leggero · ★Piastra d'acciaio · ★Titanio (forte, leggero, caro) · ★Gomma (dimezza urti e spinte) · ★Specchio (riflette i laser, fragile ai proiettili) · Corazza reattiva (annulla un'esplosione) · Cuneo (devia i colpi bassi, ribalta chi ti sperona) · Zavorra (stabile ma lento).

**Energia e difesa (9)**: ★Nucleo (obbligatorio, è la tua vita) · ★Batteria (più energia, ma scoppia se colpita) · ★Cupola (scudo tutto intorno per un giro) · ★Scudo frontale (rimanda i proiettili da un lato) · ★Riparatore (cura i pezzi vicini) · Condensatore (tiene l'energia avanzata) · Antimissile (abbatte da solo un razzo a turno) · Mirino (traiettoria visibile più lunga) · Nucleo finto (inganna).

**Armi (21)**: ★Mitragliatrice (raffica a ventaglio, economica) · ★Cannone (parabola, pesante) · ★Mortaio (scavalca gli ostacoli) · Cannone ad aria (niente danni, spinge) · ★Laser (dritto, istantaneo, ignora vento e gravità) · Raggio continuo (lo guidi col dito mentre taglia) · Cannone a rotaia (un turno di carica, trapassa tutto) · ★Razzo (accelera, tocca per farlo esplodere) · ★Missile a ricerca (insegue) · Sciame (6 missilini) · Drone (lo piloti e sganci una bomba) · ★Granata (rimbalza e poi scoppia) · ★Bomba a grappolo (si divide al tocco) · ★Mina (resta a terra) · Bomba adesiva (si attacca, scoppia al turno dopo, toglierla costa energia) · Bomba gravitazionale (attira i robot) · Bomba EMP (toglie energia, spegne gli scudi) · ★Sega (fortissima, solo da vicino) · Lanciafiamme (corto raggio, fuoco che dura) · Arpione (trascina il nemico o gli strappa un pezzo) · ★Carica esplosiva (scoppia a comando o quando si rompe).

Contromisure: lo specchio ferma i laser, l'antimissile i razzi, la gomma le spinte, l'EMP gli scudi, la distanza la sega.

## Arene (6, ★ = prima versione)

★**Arena neon** (piattaforme mobili) · ★**Fonderia** (lava che sale, presse) · ★**Stazione orbitale** (gravità bassa, chi esce da un lato rientra dall'altro) · Fabbrica (nastri trasportatori, casse di energia) · Città sospesa (torri che crollano) · Laboratorio (portali, magneti che piegano i colpi).

## Modi

Duello, tutti contro tutti fino a 4, due contro due (posti 0 e 2 contro 1 e 3: i turni si alternano tra le squadre; danni agli alleati dimezzati). I bot riempiono i posti vuoti e devono giocare in modo credibile, a tutti e tre i modi.

Regole speciali (`RULES`): nessuna, gravità lunare, energia doppia, solo corpo a corpo, pesi leggeri, stesso robot per tutti.

## Misure per capire se è riuscito

- Durata: un duello tra bot finisce di solito in 8-20 turni; tutti contro tutti in quattro non oltre 40 turni. Mai una partita che finisce al primo giro, mai una che non finisce.
- Nessun robot pronto sopra il 62% o sotto il 38% di vittorie nei duelli tra bot (centinaia di partite); nessuna arma inutile o obbligata.
- Rigiocare il registro dei comandi dà lo stesso stato, carattere per carattere.
- Una partita intera si ricalcola in meno di mezzo secondo su questo computer.
- Si gioca bene a 844×390 e 667×375: robot leggibili, pulsanti toccabili, scritte che non si coprono.
