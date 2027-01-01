# CovoHub

Il covo degli amici: minigiochi nel browser, da soli contro i bot o in stanza fino a quattro persone, con una classifica sola. Nessun livello, tutto sbloccato. In partita il telefono si usa in orizzontale.

## I giochi

- **Castle smashers** (`castle/`): costruisci un castello di stanze su ruote, riempilo con una ciurma scelta tra 23 personaggi e sfonda la Gran Botte degli altri. Duelli o tutti contro tutti, al massimo in tre per incontro.
- **Robot Wars** (`robot/`): monta un robot snodato, programma tre mosse di nascosto e guardale partire insieme a quelle degli altri. Arena vista dall'alto, pezzi che si staccano. Duelli, tutti contro tutti in quattro, due contro due.
- **Rissa Robot** (`rissa/`, in prova): gli stessi robot in una rissa dal vivo, senza turni. Più colpi prendi, più voli lontano; vince chi butta gli altri fuori dall'isola. Quattro pulsanti e una super mossa, bot a tre livelli e un allenamento guidato di un minuto. Le formule dei voli vengono da [Super Bash Folds](https://github.com/Swarek/Super_Bash_Folds) (MIT).
- **Covo Kart** (`kart/`, in prova): corse di kart in 3D dal vivo. Il telefono, tenuto di traverso, è il volante; in alternativa dito, tastiera o gamepad. Quattro piste, otto oggetti, derapate col turbo, sei kart sempre in pista. Guida ispirata a [@zaisma/kart](https://www.npmjs.com/package/@zaisma/kart) e [Starter Kit Racing](https://github.com/mrdoob/Starter-Kit-Racing) (MIT), modelli di [Kenney](https://kenney.nl) e [Quaternius](https://quaternius.com) (CC0): tutte le licenze in `kart/LICENZE.txt`.

Un gioco nuovo si aggiunge con una cartella e due iscrizioni: come è fatto e cosa deve offrire sta in `CONTRATTO.md`. La casa, la sala e la rete lo trovano da sole.

## Giocare insieme

1. Chi ospita apre la pagina, preme **Crea stanza** e detta il **codice** di 5 caratteri.
2. Gli amici aprono la stessa pagina, scrivono il codice e premono **Entra**. I posti vuoti si riempiono con i bot, fino a quattro in tutto.
3. Chi ospita sceglie il torneo e dà il via. Meglio che tenga la pagina aperta e in primo piano.

I browser provano a collegarsi direttamente con [PeerJS](https://peerjs.com) (licenza MIT, file incluso): in quel caso si scambiano gli indirizzi IP, quindi dai il codice solo a chi conosci. Se le reti non lo permettono, i messaggi passano da server MQTT pubblici e gratuiti (EMQX, HiveMQ, Eclipse), cifrati con una chiave ricavata dal codice. Sono servizi di terzi senza garanzie: non scrivere dati personali nel nome.

## Torneo

- **A cosa si gioca**: un gioco solo, misto (un gioco e poi l'altro), oppure a turno ognuno sceglie. Se chi deve scegliere non risponde, chi ospita va avanti e decide il caso; se è scollegato succede da solo dopo una decina di secondi.
- **Come**: duelli e gran finale, solo duelli, tutti contro tutti, due contro due (solo in quattro e solo nei giochi che lo prevedono, con coppie che cambiano). Il calendario si vede già in sala, e in ogni formula tutti giocano lo stesso numero di incontri.
- In quattro, Castle smashers fa mischie da tre: a turno uno riposa e guarda in diretta. Se il gioco lo si sceglie a turno, l'incontro da quattro diventa due duelli.
- **Punti**: 3 a chi vince (3 a testa in due contro due), 1 a testa se si pareggia. Tutti contro tutti: in tre 3, 1, 0; in quattro 3, 2, 1, 0. La classifica è una, con punti e vinte divisi per gioco.
- Mappa e regola speciale si scelgono gioco per gioco. La mappa può essere fissa, a sorpresa o a turno: uno sceglie, gli altri ne scartano una a testa.
- Alla fine escono i numeri del torneo. Il colpo decisivo si rivede al rallentatore, rigiocato dal registro dei comandi.

## Se qualcuno sparisce

- Se chi ospita sparisce per una dozzina di secondi, il comando passa al primo giocatore ancora collegato e la partita continua dallo stesso punto. Nella Rissa Robot succede molto prima: circa un secondo se ha chiuso la pagina, sei o sette se è solo sparito. Chi ospitava, quando torna, cerca la stanza e rientra da ospite. Dopo una ricarica veloce riprende invece a ospitare da solo.
- Si rientra col codice anche da una scheda nuova: il posto si ritrova dal nome.
- Il codice ha tre "porte" dirette. Se chi ospitava si addormenta tenendo occupata la prima, chi prende il comando apre la successiva e gli altri le provano tutte.
- Al turno di chi manca da più di 25 secondi gioca un bot.

## Castle smashers, in breve

Mappe: Colline, Ponti sul canyon, Isole nel cielo, Miniera a due piani, Rocca dei portali. Ci si muove con frecce, salto (▲), molle, ascensori, portali e tre oggetti da viaggio: mongolfiera, teletrasporto, ponte portatile. Il campo è chiuso ad anello: un colpo che esce da un lato rientra dall'altro.

Materiali: paglia, legno, pietra, sughero, muschio (ricresce), rame (carica la Furia), cristallo (chi ci spara da dentro fa più danni), gelatina (rimanda un colpo, poi si sgonfia), ferro, piombo (pesa: meno spinte, meno benzina). Prezzi e resistenze stanno in `MAT`, le regole speciali in `RULES`, in `castle/sim.js`.

## Robot Wars, in breve

- **Robot**: base, busto, due braccia, spalle, testa e due moduli, 34 pezzi in tutto. Il limite è il peso che la base può reggere.
- **Round**: tutti programmano tre mosse nello stesso momento (25 secondi, 35 al primo round). In ogni mossa ci si può spostare e usare un attrezzo. Poi le mosse partono insieme.
- **Energia e calore**: ogni attrezzo costa energia e scalda. A 100% di calore il robot si spegne e salta un round.
- **Danni**: ogni pezzo ha la sua vita. Un braccio distrutto cade a terra e lo può montare chiunque ci passi sopra. Da dietro i colpi fanno più male.
- **Si perde** quando si rompe il busto o si cade nella fossa. Dal settimo round l'arena si stringe.
- **Arene**: La Fossa, Officina delle presse, Pista ghiacciata.

## File

Si lavora su `sviluppo.html`, sui file `.js` e nelle cartelle dei giochi; `node build.js` unisce tutto in `index.html`, la pagina che si gioca. Così un aggiornamento arriva tutto insieme e mai a pezzi.

| File | Cosa contiene |
|---|---|
| `sviluppo.html` | pagina, stile comune, ordine degli script |
| `app.js` | casa, sala del torneo, navigazione |
| `net.js` | torneo, calendario, orologio della partita, passaggio di chi ospita |
| `p2p.js`, `peerjs.min.js` | collegamento diretto e di riserva |
| `giochi.js` | registro dei giochi e formato degli incontri |
| `stage.js` | palco comune: telecamera, zoom, suoni, particelle, scritte, reazioni, replay |
| `store.js` | memoria del browser |
| `castle/`, `robot/`, `rissa/` | un gioco ciascuno: `sim.js` motore deterministico, `draw.js` disegni, `gioco.js` iscrizione per la rete, `game.js` partita, `app.js` officina, più un `.html` e un `.css` |
