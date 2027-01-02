# CovoHub: come è fatto e cosa deve offrire un gioco

CovoHub è un sito statico in JavaScript semplice, senza librerie (a parte `peerjs.min.js` per la rete). Ospita più giochi:
**Castle smashers** (cartella `castle/`), a turni, **Rissa Robot** (cartella `rissa/`) e **Covo Kart** (cartella `kart/`), dal vivo, **Covo Quiz** (cartella `quiz/`), domande a cui si risponde tutti insieme. Una sola stanza col codice per tutti i giochi, fino a 4 persone.

## File

| File | Cosa contiene | Chi lo tocca |
|---|---|---|
| `sviluppo.html` | pagina, stile comune, ordine degli script | hub |
| `app.js` | casa, sala del torneo, navigazione (`APP`) | hub |
| `net.js` | rete, torneo, orologio della partita (`NET`) | hub |
| `p2p.js`, `peerjs.min.js`, `store.js` | collegamento diretto e di riserva, memoria del browser | hub |
| `giochi.js` | registro dei giochi (`GIOCHI`) e formato degli incontri | hub |
| `stage.js` | palco comune a ogni partita: telecamera, zoom, suoni, particelle, scritte che non si coprono, reazioni, replay | comune: chi lo cambia avvisa e non rompe l'altro gioco |
| `castle/*`, `rissa/*`, `kart/*`, `quiz/*` | un gioco ciascuno: `sim.js` motore, `draw.js` disegni, `gioco.js` iscrizione per la rete, `game.js` partita, `app.js` officina, un `.html` e un `.css` propri | il gioco |

`node build.js` mette tutto dentro `index.html` (mai modificarlo a mano): va rifatto prima di ogni prova e di ogni commit.

## Regole per tutti

- Testi della pagina, commenti e messaggi dei commit in italiano. Niente `alert`, `confirm`, `prompt`. Testi in cui non si vede mai la parola «pubblicato».
- Si gioca col telefono in orizzontale (844×390, 667×375) o al PC; col telefono dritto la pagina si gira da sola (`VIEW.rot`): i punti toccati si leggono **sempre** con `VIEW.pt(evento)`.
- Un gioco che si legge meglio in verticale usa `class="dritto"` al posto di `land` su partita e officina: non si gira mai, le misure sono quelle vere dello schermo (anche quando il telefono è di traverso) e i punti toccati sono `clientX` e `clientY`. Senza `STAGE` deve offrire da sé le reazioni: `STAGE.all.push({ root, say(posto, frase) { … } })`.
- Pulsanti alti almeno 44 px, scritte che non si coprono: in partita si usa `st.claim` / `st.label`.
- Le chiavi di `localStorage` che iniziano con `rb-` e già esistono (`nick`, `code`, `slots3`, `slot`, `map`, `rule`, `mute`) non cambiano nome né forma: lì ci sono i castelli già salvati dagli amici.
- Codice compatto ma leggibile, nello stile dei file che ci sono: commenti brevi sul perché.

## Il motore (`sim`) di un gioco

La partita si calcola uguale su ogni telefono: in rete viaggiano solo i comandi. Quindi nel motore:

- solo `+ - * /`, `Math.sqrt/floor/ceil/round/abs/min/max` e interi. **Mai** `sin cos tan atan2 pow exp log hypot random`, `Date`, `performance`, né ordini che dipendono dal browser. Il caso viene da un generatore intero con seme dentro lo stato. Le rotazioni si tengono come coppia (c, s) rinormalizzata con `sqrt`.
- lo stato `S` è fatto di soli dati (deve passare da `structuredClone` e `JSON`).
- chi rientra ricalcola tutta la partita dall'inizio: una partita intera di 5.000-10.000 tick deve costare meno di mezzo secondo su un PC.

Campi di `sim`:

| Campo | Significato |
|---|---|
| `TPS` | tick al secondo (30) |
| `VER` | impronta del codice sorgente del motore (vedi ultima riga di `castle/sim.js`) |
| `MAPS` | `[{ name, info }]` |
| `RULES` | `[{ name, info }]`, la 0 è «nessuna regola» |
| `PRESETS` | `[{ name, s }]` costruzioni pronte |
| `step(S, comandi)` | avanza di un tick; `comandi` = `[[tick, posto, azione, a, b], …]` |

Campi di `S` letti da rete e palco: `tick`; `W` larghezza del campo; `turn = { p: posto di turno o -1, ph: 'intro' | 'play' | altro, n: numero progressivo del turno, t: tick rimasti }`; se si gioca tutti insieme `turn` ha anche `all` = posti che devono ancora decidere, e `p` è -1; `over` = 0 oppure il tick in cui è finita; `ranks[posto]` = 0 per chi vince, poi 1, 2, 3 (compagni di squadra pari merito); `tie`; `st[posto]` numeri della partita; `ev` = eventi per la grafica, svuotati da chi disegna. Un lancio deve mettere in `ev` un `{ e: 'fire' }` nello stesso tick del comando: serve al replay.

## L'iscrizione del gioco (`gioco.js`, prima di `net.js`)

`GIOCHI.add({ … })` con: `id` (una lettera), `name`, `sim`, `modes` (sottoinsieme di `'dmt'`: duello, tutti contro tutti, due contro due), `max` posti per incontro, e

- `ok(u, a, b)` il comando arrivato da fuori è accettabile? (interi già controllati)
- `shot(u)` il comando può lanciare qualcosa? (prima si salva un'istantanea per il replay)
- `cut(S)` facoltativa: vero nel tick in cui salvare l'istantanea per il replay, quando il momento buono non coincide con un comando
- `valid(s)`, `spare()`, `fix(s, regola)`, `entry(regola)`: costruzione valida?, una di riserva a caso, adattata alla regola, quella che porto io. Una costruzione è un testo di al massimo 240 caratteri.
- `create(costruzioni, seme, mappa, regola, modo)` → `S`. Nel modo `'t'` la squadra è `posto % 2`: posti 0 e 2 contro 1 e 3.
- `tre: 1` facoltativa: il gioco ha il due contro due ma non il tutti contro tutti, e in tre si gioca lo stesso a squadre. `create` riceve tre costruzioni col modo `'t'` e aggiunge da sé la quarta, guidata dal motore nella squadra del posto 1. `ranks` e `st` restano lunghi tre.
- `porta()` facoltativa: un testo di al massimo 600 caratteri che ogni giocatore porta solo in quell'incontro (le domande private di Covo Quiz). Viaggia cifrato, non entra nelle costruzioni e arriva a `create` come sesto argomento: una lista di testi per posto, `''` per bot e assenti. Non è fidato: il motore lo controlla da sé, uguale su ogni telefono.
- `bot(S, posto, B, eta, add)` chiamata a ogni tick nel turno di un bot; `B` è memoria per quel turno e quel posto (con `turn.all` è chiamata una volta per ogni bot che deve decidere), `add(azione, a, b)` manda un comando.
- `stat.clean(q)` numeri puliti (anche da `null`), `stat.add(totale, partita)`. Il campo `s` = tiri fatti (0 = niente da mostrare).

## I giochi dal vivo

Con `live: 1` nell'iscrizione si gioca tutti insieme senza turni. Lo stato certo (`M.S`) avanza solo fin dove arriva il registro di chi ospita; ogni altro telefono ne disegna uno previsto (`M.V`), qualche tick più avanti, e lo ricalcola da `M.S` quando arrivano notizie. In più servono:

- `sim.TPS` 60 e `sim.copy(S)`: copia svelta dello stato con `ev` vuoto (una a ogni notizia).
- `sure`: nomi degli eventi da mostrare solo quando sono certi (un K.O., un pezzo perso). Gli altri si mostrano in anticipo e non si ripetono.
- `slip(M, vecchio, nuovo)`: quanto si è spostata la previsione. Si somma in `M.err` e chi disegna lo assorbe un po' alla volta.
- `bot` gira a ogni tick solo da chi ospita, e guida anche chi manca da 4 secondi.
- `turn.ph` è `'play'` finché si combatte.

I messaggi veloci passano da `P2P.fast`, un canale che può perderli. Se chi ospita chiude, un altro prende il comando in un secondo circa; se tace, dopo 6. Un tick deve costare meno di 0,1 ms, perché la previsione ne rifà molti per fotogramma.

## Gli incontri e il torneo

Un incontro è una stringa corta: gioco, modo, giocatori (`'cd01'`, `'rt0213'`). Con `'?'` al posto del gioco (`'?m0123'`) è ancora da decidere: al suo momento tocca a uno di chi gioca (`t.gc`, chi ha scelto meno volte in `t.pc`), la risposta viaggia in `vt` come il voto della mappa e chi ospita, dopo averla controllata, lo sostituisce in `t.sch` con `GIOCHI.split`. Se il gioco scelto non ha quel modo o quei posti l'incontro si spezza in duelli: due al posto di uno.

`t.gf` è la scaletta: la lettera di un gioco, `'*'` misto, `'?'` a turno ognuno sceglie. `t.fmt`: `x` duelli e gran finale, `d` duelli, `m` tutti contro tutti, `t` due contro due. `t.legs` è la durata: 0 lampo (ogni gioco una volta), 1, 2 o 3 giri completi. `NET.plan()` dà il calendario che verrebbe fuori; ogni formula fa giocare a tutti lo stesso numero di incontri, anche con giochi da tre posti in quattro persone. `t.out[i]` = come è finito l'incontro `i` (posizione di ogni posto, con `=` in fondo se è un pareggio). `GIOCHI.fit(incontro, n)` dice se un incontro arrivato da fuori è credibile.

## Le schermate del gioco (`app.js` del gioco, prima di `app.js` comune)

`Object.assign(GIOCHI.x, { … })` con: `root` e `editor` (id degli elementi partita e officina, `class="land"`, `hidden`), `draw()` ridisegna l'officina, `mine()` costruzione attiva (sempre valida), `check()` → `{ ok, err }`, `state()` una frase sulla costruzione attiva, `sig()` testo che cambia quando cambia qualcosa che la sala mostra, `info` una riga di presentazione, `before(elemento, regola, bloccato, ridisegna)` scelte prima dell'incontro (vero se ha aggiunto qualcosa), `numbers(n, li)` righe delle statistiche, `cover(ctx, w, h)` illustrazione a tutto riquadro, sfondo compreso e senza il nome del gioco (le misure vanno da circa 160×100, la tessera per scegliere in sala, a circa 1100×200), `boot()` facoltativa, dopo che tutto è pronto.

Facoltativi, con un ripiego se mancano: `shop` come si chiama il posto dove si costruisce, con l'articolo (`'il garage'`: la casa scrive «Apri il garage»; ripiego «l’officina»); `noun` come si chiama la costruzione, al singolare e senza articolo (`'castello'`: la sala scrive «Cambia castello»; ripiego «costruzione»); `tint` colore del gioco in casa, sala, calendario e classifica, chiaro abbastanza da reggere testo scuro; `how` righe di «Come si gioca» (ripiego: solo `info`). Zoom, reazioni e uscita di chi ospita sono già spiegati nella parte comune: non si ripetono.

Nella classifica la colonna di un gioco porta la prima parola del suo nome.

Dall'officina si esce con `APP.edited()` e si prova con `APP.tryOut(id)`; `APP.edit(id)` la apre; `APP.finished(chiave)` quando la partita è stata mostrata tutta; `APP.toast(testo)`; `APP.quit()`.

## La partita (`game.js` del gioco)

`const st = STAGE({ cv, root, canZoom, busy, cancel, floor, sprite, ink })` dà tutto il palco: leggere `stage.js` e l'uso che ne fa `castle/game.js` (in fondo, `frame`). Dentro `root` servono `.zout`, `.emo`, `.says`. Le classi che iniziano con `h-` sono della casa e della sala. Classi comuni già disegnate nello stile: `.cv .hud .hp .chip .big .tip .how .ctl .mv .fuel .tray .act .rage .fire .zout .emo .says` e, per l'officina, `.edin .edtop .grid .shop .info .meter .pal`; stati sul `root`: `idle` (non tocca a me), `aiming`, `self`, `tapnow`, `film`, `solo`.

La partita in corso è `NET.match` (`M`): `M.G` il gioco, `M.S` lo stato, `M.m` il modo, `M.me` il mio posto (-1 se guardo), `M.pl[posto]` indice del giocatore, `M.key`, `M.frac` frazione di tick, `M.quiet` recupero in corso. Ogni `frame` esce subito se `root.hidden`. I comandi partono con `NET.act(azione, a, b)`, interi.

Allenamento: `NET.train(quanti bot, id, modo)`, per esempio `NET.train(3, 's', 't')`.
