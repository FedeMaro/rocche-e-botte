# Rocche & Botte

Gioco di artiglieria a turni per due o tre amici. Costruisci un castello di stanze su ruote, riempilo con una ciurma scelta tra 23 personaggi e sfonda la Gran Botte degli altri. Nessun livello, tutto sbloccato. Il telefono si usa in orizzontale.

## Giocare online

1. Chi ospita apre la pagina, preme **Crea un torneo** e poi **Copia link**.
2. Gli amici aprono il link e premono **Entra nel torneo**.
3. Chi ospita tiene la pagina aperta e in primo piano per tutto il torneo.

I browser si collegano direttamente con [PeerJS](https://peerjs.com) (licenza MIT, file incluso). Il suo server pubblico serve solo a farli incontrare. Per giocare i browser si scambiano gli indirizzi IP, quindi manda il link solo a chi conosci.

## File

`sim.js` motore deterministico e valori di armi e blocchi, `draw.js` disegni, `game.js` partita, `net.js` torneo e sincronizzazione, `p2p.js` collegamento, `app.js` schermate.
