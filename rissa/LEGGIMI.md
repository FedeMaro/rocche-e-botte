# Rissa Robot

Rissa dal vivo, senza turni, su un'isola sospesa vista di lato. Si usano i robot dell'officina di Robot Wars (`../robot/`). Duello, tutti contro tutti (fino a 4) e due contro due. È in prova accanto a Robot Wars. Le regole comuni a ogni gioco sono in `../CONTRATTO.md`.

| File | Nome globale | Contenuto |
|---|---|---|
| `sim.js` | `SSIM` | motore deterministico a 60 tick al secondo: tabelle `BASE`, `LIMB`, `MOVE`, `WPN`, `ACT`, `RULES`, `MAPS` |
| `gioco.js` | `SBOT` | iscrizione in `GIOCHI` (id `s`) e bot |
| `game.js` | `SGAME` | partita: comandi, telecamera, disegni di lato, effetti, percentuali |
| `app.js` | | testi, descrizioni dei pezzi per questo gioco, numeri di fine torneo, copertina |

## Da dove vengono le regole

Mosse, tempi, formule dei voli, lanci, scontro tra armi e correzione di traiettoria sono presi da [Super Bash Folds](https://github.com/Swarek/Super_Bash_Folds) (licenza MIT, testo intero in fondo a `sim.js`: va lasciato lì). Sono riscritti senza seni e coseni, per quattro robot invece di due e per il gioco in rete. Nessun disegno, suono o personaggio viene da quel progetto o da altri giochi.

## Come funziona

- Ogni colpo alza la percentuale `pc`. La spinta è `((pc/10 + pc*d/20) * 280/(peso+100) + 18) * g + b` (`kick`), diventa velocità con `SPEED` e cala di `SLOW` al secondo. Da 80 in su il robot rotola via (`tum`).
- Una vita si perde solo uscendo da `BOX`. Le vite sono `LIVES`, il tempo è `TIME`. A tempo scaduto esce chi ha meno vite; se sono pari, morte improvvisa (`sud`): 300 per cento a testa e bombe dal cielo.
- Pulsanti (`KEYS`): 1 sinistra, 2 destra, 4 su, 8 giù, 16 braccio sinistro, 32 destro, 64 spalle, 128 scudo. In rete viaggia solo questo numero, quando cambia.
- `MOVE` ha 12 mosse per direzione. `WPN` dice come ogni arma da mischia le cambia (`p` potenza, `s` velocità, `r` portata, `n` colpi a raffica). Braccio vuoto, perso o surriscaldato = pugno (`'.'`). A terra un tocco è un colpo svelto, dal nono tick con il pulsante premuto diventa la mossa caricata (`BIG`).
- Le altre armi stanno in `ACT` e mirano da sole nella direzione della levetta (`aim`).
- `128` è la bolla: con la levetta rotola, in aria scatta, con un braccio afferra. Il bordo si prende da soli (`ledge`).
- I pezzi colpiti si staccano (`off`), restano a terra (`loot`) e chi passa li monta. Tornano tutti con la vita nuova.
- La super sfera (`orb`): chi la rompe ha `sup` e lancia il super colpo col pulsante delle spalle.

## Cambiare i numeri

Dopo ogni modifica: molte partite tra bot (nessuna deve restare aperta e il replay deve dare lo stesso stato), poi una prova con quattro browser. Una partita dura in media 2 minuti; un robot vola via intorno al 150 per cento.
