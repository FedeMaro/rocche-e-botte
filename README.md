# Rocche & Botte

Gioco di artiglieria a turni per due o tre amici. Costruisci un castello di stanze su ruote, riempilo con una ciurma scelta tra 23 personaggi e sfonda la Gran Botte degli altri. Nessun livello, tutto sbloccato. Il telefono si usa in orizzontale.

## Giocare online

1. Chi ospita apre la pagina, preme **Crea un torneo** e detta il **codice** di 5 caratteri.
2. Gli amici aprono la stessa pagina, scrivono il codice e premono **Entra**.
3. Chi ospita tiene la pagina aperta e in primo piano per tutto il torneo.

I browser provano a collegarsi direttamente con [PeerJS](https://peerjs.com) (licenza MIT, file incluso): in quel caso si scambiano gli indirizzi IP, quindi dai il codice solo a chi conosci. Se le reti non lo permettono, i messaggi passano da server MQTT pubblici e gratuiti (EMQX, HiveMQ, Eclipse), cifrati con una chiave ricavata dal codice. Sono servizi di terzi senza garanzie: non scrivere dati personali nel nome.

## Mappe

Chi ospita sceglie la mappa, oppure lascia **A sorpresa** e ne esce una diversa a ogni incontro: Colline, Ponte sul canyon, Isole nel cielo, Miniera a due piani, Rocca dei portali. Ci si muove con frecce, salto (▲), molle, ascensori, portali e tre oggetti da viaggio: mongolfiera, teletrasporto, ponte portatile. Il campo è chiuso ad anello: un colpo che esce da un lato rientra dall'altro.

## Materiali

Paglia, legno, pietra, sughero, muschio (ricresce), rame (carica la Furia), cristallo (chi ci spara da dentro fa più danni), gelatina (rimanda un colpo, poi si sgonfia), ferro, piombo (pesa: meno spinte, meno benzina). Prezzi e resistenze stanno in `MAT`, in `sim.js`.

## Torneo

- Se chi ospita sparisce per una dozzina di secondi, il comando passa al primo giocatore ancora collegato e la partita continua dallo stesso punto. Chi ospitava, quando torna, cerca il torneo e rientra da ospite. Dopo una ricarica veloce riprende invece a ospitare da solo.
- Il codice ha tre "porte" dirette. Se chi ospitava si addormenta tenendo occupata la prima, chi prende il comando apre la successiva e gli altri le provano tutte.
- Al turno di chi manca da più di 25 secondi gioca un bot.
- La mappa può essere fissa, a sorpresa o a turno: uno sceglie, gli altri ne scartano una a testa.
- Regole speciali facoltative: `RULES`, in `sim.js`.
- Alla fine escono i numeri del torneo. Il colpo decisivo si rivede al rallentatore, rigiocato dal registro dei comandi.

## File

Si lavora su `sviluppo.html` e sui file `.js`; `node build.js` li unisce in `index.html`, la pagina che si gioca. Così un aggiornamento arriva tutto insieme e mai a pezzi.

`sim.js` motore deterministico e valori di armi e blocchi, `draw.js` disegni, `game.js` partita, `net.js` torneo e sincronizzazione, `p2p.js` collegamento, `app.js` schermate.
