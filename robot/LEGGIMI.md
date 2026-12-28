# Robot Wars

Robot snodati visti dall'alto. Tutti programmano tre mosse di nascosto, nello stesso momento, poi le mosse partono insieme. Duello, tutti contro tutti (fino a 4) e due contro due. Le regole comuni a ogni gioco sono in `../CONTRATTO.md`, il progetto in `../PIANO_ROBOT.md`. Qui c'è solo ciò che serve per metterci le mani.

| File | Nome globale | Contenuto |
|---|---|---|
| `sim.js` | `RSIM` | motore deterministico: tabelle `PART`, `RULES`, `MAPS`, `PRESETS`, movimento, attrezzi, trappole |
| `draw.js` | `RART` | piccolo motore 3D su canvas: pezzi, arene, oggetti, ritratti. Nessuna regola |
| `gioco.js` | `RBOT` | iscrizione in `GIOCHI` (id `r`) e bot |
| `game.js` | `RGAME` | partita: programma, anteprima, telecamera, effetti, scritte |
| `app.js` | `RED` | officina, numeri di fine torneo, copertina |

## La costruzione

Una stringa di **8 lettere**, una per posto: base, busto, braccio sinistro, braccio destro, spalle, testa, modulo, modulo (`KIND = 'btaashmm'`). `.` è vuoto, le lettere sono le chiavi di `PART`. Base e busto sono obbligatori e il peso non deve superare `load` della base. `RSIM.check(s)` dà `ok`, `err`, peso, vita, energia, velocità, raffreddamento. In memoria: `robot3` (i tre posti) e `slotR` (quello attivo).

## Il round

`S.turn = { p: -1, all, ph, n, t, k, q }`. `all` = posti che devono ancora dire «pronto». Fasi `ph`: `intro`, `play` (si programma, `PLAN` tick), `go` (tre mosse da `SL` tick, `k` è la mossa e `q` il tick dentro la mossa), `rest`, `end`.

Comandi `[tick, posto, azione, a, b]`:

| Azione | Effetto |
|---|---|
| 0, 1, 2 | dove andare nella mossa 1, 2, 3: `a` = 1 mette, 0 toglie; `b` = `RSIM.pack(x, y)` |
| 3, 4, 5 | attrezzo della mossa 1, 2, 3: `a` = posto del pezzo (2, 3 braccia, 4 spalle), 0 toglie; `b` = punto mirato |
| 8 | cancella tutto |
| 9 | pronto (`a` = 1) o ci ripenso (0) |

`RSIM.peek(S, programmi, ogni)` gioca il round su una copia: lo usano l'anteprima e il bot.

Regole che contano: 100 di calore = spento un round; i colpi da dietro fanno più male; un pezzo a 0 cade a terra e chi ci passa sopra lo monta se ha il posto libero; si perde a busto rotto o nella fossa; dal round `SHRINK` l'arena si stringe e dal 12 il busto si consuma, così ogni partita finisce.

## Eventi (`S.ev`, solo per suoni e disegni)

- **round**: `plan` `fire` (partono le mosse) `slot` (inizia una mossa) `late` `skip` `hot` `dry` `edge`
- **attrezzi**: `use` `shot` `beam` `boom` `zap` `hook` `grab` `block` `flip` `grind` `leap` `slam` `fix` `miss`
- **danni**: `dmg` (con `back` se da dietro) `off` (pezzo staccato) `smash` `bump` `fall` `dead` `wreck` `loot`
- **arena**: `press` `crush` `fence` `burn` `spring`

## Aggiungere un pezzo

1. `sim.js`, **`PART`**: una riga con una lettera libera. `cat` categoria, `hp`, `w` peso; per gli attrezzi `e` energia, `heat`, `at` tick in cui colpisce, `rng` portata, `cone` apertura (coseno), `dmg`, `push`, `near` se è da vicino, `need` (`'point'` cade nel punto scelto, `'self'` su di sé), `verb` e `info` in una riga che capisca chi non ha mai giocato. Officina, schede e pulsanti si fanno da soli.
2. Se fa qualcosa di nuovo, il suo caso dove il motore esegue gli attrezzi.
3. `draw.js`: una voce in `BASE`, `TOR`, `TOOL`, `BACK`, `HEAD` o `MOD`. Ogni solido va in un `mesh('chiave', …)`: si costruisce una volta sola.
4. `gioco.js`: il bot prova programmi a caso e li valuta con `peek`, quindi un attrezzo che mira a un nemico lo usa da solo.
5. Misure: vittorie con e senza il pezzo in partite tra bot, tra il 38% e il 62%.

Solo `+ - * /` e `Math.sqrt`, `floor`, `min`, `max`, `abs`, `round`: niente trigonometria, `Math.random`, date. Il caso arriva da `rnd(S)`. Qualsiasi modifica a `sim.js` cambia `RSIM.VER`: chi ha la pagina vecchia viene avvisato.

## Aggiungere un'arena

`sim.js`, **`MAPS`**, in fondo (la posizione è il suo numero): `pit` fosse, `belt` nastri, `fire` griglie, `press` presse, `saw` seghe, pilastri, respingenti e bidoni, `at` i posti di partenza per ogni modo. `k` = in quale mossa scatta la trappola: il numero si vede sul pavimento. Poi i colori in `floor` di `draw.js`.

## Fluidità

Pavimento, oggetti fermi e pubblico sono dipinti una volta e ricopiati. Ogni robot ha la sua tela e si ridipinge a turno (`turnOf` in `game.js`): uno per fotogramma mentre si programma, due durante lo scontro.
