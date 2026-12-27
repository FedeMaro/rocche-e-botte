# Robot Wars

Duello, tutti contro tutti (fino a 4) e due contro due tra robot montati pezzo per pezzo. Le regole comuni a ogni gioco sono in `../CONTRATTO.md`, il progetto completo in `../PIANO_ROBOT.md`. Qui c'è solo ciò che serve per metterci le mani.

| File | Nome globale | Contenuto |
|---|---|---|
| `sim.js` | `RSIM` | motore deterministico: tabelle `PART`, `RULES`, `MAPS`, `PRESETS`, fisica, azioni |
| `draw.js` | `RART` | pezzi, volti del Nucleo, colpi, sfondi. Nessuna regola |
| `gioco.js` | `RBOT` | iscrizione in `GIOCHI` (id `r`) e bot |
| `game.js` | `RGAME` | partita: telecamera, fionda, vassoio, energia, effetti |
| `app.js` | `RED` | officina, controlli, numeri di fine torneo, copertina |

## La costruzione

Una stringa di **42 caratteri**, uno per casella della griglia 7×6: si parte dalla riga **in basso**, da dietro (sinistra) a davanti (destra). `.` è vuoto, gli altri caratteri sono le chiavi di `PART`. La casella è `k = riga * 7 + colonna`.

Vale se ha un solo Nucleo (`K`), al massimo 120 crediti, tutti i pezzi collegati per un lato al Nucleo e non supera i `top` per pezzo. `RSIM.check(s)` restituisce errore (`err`), avvisi (`warn`), pezzi staccati (`bad`), crediti, peso, energia e baricentro. In memoria: `slotsR` (i tre posti), `slotR` (quello attivo).

`RSIM.create(costruzioni, seme, mappa, regola, modo)`; modo `d` duello, `m` tutti contro tutti, `t` due contro due (posti 0 e 2 contro 1 e 3).

## Comandi: `[tick, posto, azione, a, b]`

| Azione | Effetto |
|---|---|
| 0–41 | usa il pezzo di quella casella; `a`, `b` = velocità di lancio × 100 (ignorati se il pezzo è `use: 'self'`) |
| 50 | muovi: `a` = −1, 0, 1 |
| 51 | mostra la mira agli altri: `a` = casella, `b` = `RSIM.packAim(vx, vy)` |
| 52 | tocco mentre un colpo vola (`tap` di `SHOT`) |
| 53 | Sovraccarico |
| 54 | propulsori accesi (`a` = 1) o spenti |
| 55 | girati (1 energia) |
| 56 | raddrizzati (2 energia) |
| 57 | fine turno |

Un comando che non si può eseguire viene ignorato in modo uguale per tutti. Riusare la stessa arma nello stesso turno costa ogni volta un punto in più (`price`).

## Eventi (`S.ev`, solo per suoni e disegni)

- **turno**: `turn` `late` `dead` `empty` `over` `turned` `rise` `stuck` (con `why`: none, flip, lift, air, robot, wall, steep, heavy)
- **colpi**: `fire` `puff` `cap` `boom` `beam` `burn` `split` `tap` `ping` `tock` `mine` `mirror` `shine` `block` `wrap` `gone` `hiss` `drill` `grind`
- **danni**: `dmg` `core` `break` `fall` `crumble` `pop` `crash` `zap` `full`
- **pezzi**: `jump` `boost` `dome` `wall` `heal` `fix` `round`
- **arena**: `press` `lava` `shrink` `storm` `fade`

Ognuno ha una voce con lo stesso nome in `FX` di `game.js`; un evento senza voce non fa niente.

## Aggiungere un pezzo

1. `sim.js`, **`PART`**: una riga con una lettera libera. Categoria, nome, resistenza `hp`, peso `w`, crediti `cost`, energia `e`, `use` (`'aim'` a fionda, `'self'` con un tocco, niente se lavora da solo), `v` velocità massima, `dmg`, `r`, `push`, `top`, e `info` in una riga che capisca chi non ha mai giocato. La scheda e l'officina si fanno da sole.
2. Se si usa: una voce in **`ACT`** (che cosa succede quando lo usi). Se lancia qualcosa: una voce in **`SHOT`** (`g` gravità, `step` guida o miccia, `hit` contatto, `tap` tocco in volo). Senza `hit` scoppia con `dmg`, `r`, `push` della tabella.
3. `draw.js`: `BACK[lettera]` disegna la casella, `OVER[lettera]` la parte che gira o sporge; `shot` il colpo in volo. Si disegna in una casella larga 1 centrata nell'origine, contorno `INK`.
4. `game.js`: la lettera in `ORDER` (posto nel vassoio) e, se serve, un suono in `FX`.
5. `gioco.js`: le armi a parabola il bot le prova già con `RSIM.trace`; per un'arma di altro tipo si aggiunge il caso in `sample`.
6. Misure: vittorie con e senza il pezzo a parità di crediti, e nessun robot pronto sopra il 62% o sotto il 38%.

Solo `+ - * /` e `Math.sqrt`, `floor`, `min`, `max`, `abs`, `round`: niente trigonometria, `Math.random`, date. Il caso arriva da `rnd(S)`. Qualsiasi modifica a `sim.js` cambia `RSIM.VER`: chi ha la pagina vecchia viene avvisato.

## Aggiungere un'arena

1. `sim.js`, **`MAPS`**: `name`, `info`, `wind`, e se servono `G` (gravità), `lava` (altezza), `wrap: 1` (campo ad anello). `build(S, sp)` prepara il terreno con `land(S, [[x, y], …])`, le piattaforme con `deck(S, x, y, larghezza, [x2, y2])` e i congegni in `S.gad`; `sp` sono i punti di partenza, 2, 3 o 4. `late(S, n)` si chiama a ogni turno quando l'arena si stringe: `S.goal` sposta i bordi, `S.rise` alza la lava. Le nuove arene vanno **in fondo**: la posizione è il loro numero.
2. `draw.js`: colori in `LOOK`, sfondo lontano in `FAR`, vicino in `MID`, nello stesso ordine.
3. Pendenze sotto 1 su 1 dove si parte e tra un robot e l'altro, così anche chi ha le ruote passa. Terreno e piattaforme non si scavano: nessuno resta intrappolato in un cratere.
