# Rissa Robot

Rissa dal vivo, senza turni, su un'isola sospesa vista di lato. Ognuno monta il suo robot in officina. Duello, tutti contro tutti (fino a 4) e due contro due. Le regole comuni a ogni gioco sono in `../CONTRATTO.md`.

| File | Nome globale | Contenuto |
|---|---|---|
| `pezzi.js` | `RSIM` | i 34 pezzi (peso, cosa regge la base), i modelli pronti e il controllo di un robot: 8 lettere, una per posto |
| `robot.js` | `RART` | disegno dei robot: un piccolo motore 3D su tela 2D, con icone e ritratti |
| `officina.js`, `officina.html`, `officina.css` | `RED` | l'officina. Nel foglio di stile c'è anche `.rb`, lo stile a lamiera usato pure da Covo Kart |
| `sim.js` | `SSIM` | motore deterministico a 60 tick al secondo: tabelle `BASE`, `LIMB`, `MOVE`, `WPN`, `ACT`, `RULES`, `MAPS` |
| `gioco.js` | `SBOT` | iscrizione in `GIOCHI` (id `s`) e bot |
| `game.js` | `SGAME` | partita: comandi, telecamera, disegni di lato, effetti, percentuali |
| `app.js` | | testi, descrizioni dei pezzi per questo gioco, numeri di fine torneo, copertina |

## Da dove vengono le regole

Mosse, tempi, formule dei voli, lanci, scontro tra armi e correzione di traiettoria sono presi da [Super Bash Folds](https://github.com/Swarek/Super_Bash_Folds) (licenza MIT, testo intero in fondo a `sim.js`: va lasciato lì). Sono riscritti senza seni e coseni, per quattro robot invece di due e per il gioco in rete. Nessun disegno, suono o personaggio viene da quel progetto o da altri giochi.

## La regola di casa

Si deve capire cosa succede. Prima di aggiungere qualcosa, guardare questi numeri (partite tra bot difficili, in quattro): circa 1 colpo a segno al secondo, 20% del tempo senza controllo, schermo che trema meno del 10% del tempo, nessuna scritta che non sia importante, robot alti più di un quarto dello schermo. Nella prima versione erano 4 colpi al secondo, 33% e 85%.

- Un effetto per colpo (la stella), più il lampo bianco su chi lo prende. Trema solo per i colpi forti e i K.O.
- I colpi forti si annunciano: chi carica lampeggia, davanti a lui si vede la zona dove arriverà, e una volta rilasciato passano ancora 8 tick. Le armi a distanza mostrano una luce del loro colore prima di sparare.
- Dopo un colpo c'è un attimo di protezione (`safe`): niente raffiche infinite.
- Dopo un K.O. il motore va a un terzo della velocità per 36 tick (`slow`). È dentro la simulazione, quindi uguale per tutti.

## Come funziona

- Ogni colpo alza la percentuale `pc`. La spinta (`kick`) è `(heat(pc) * (1/10 + d/20) * 280/(peso+100) + 18) * g + b`: `heat` pesa poco la percentuale fino a 80 e molto dopo. Diventa velocità con `SPEED` e cala di `SLOW` al secondo, più in fretta quando si riprende il controllo.
- Un colpo solo su un robot fermo al centro lo butta giù dall'isola circa dal 60-80% se caricato, dal 120-180% se è un tocco o un'arma a distanza. Caricare aumenta il danno (`MORE`), non la spinta. Attenzione: i bot rientrano quasi sempre, quindi la percentuale media a cui perdono una vita non dice quanto è dura per una persona. Da 80 in su il robot rotola via (`tum`).
- Una vita si perde solo uscendo da `BOX`. Le vite sono `LIVES`, il tempo è `TIME`. A tempo scaduto esce chi ha meno vite; se sono pari, morte improvvisa (`sud`): 300 per cento a testa e bombe dal cielo.
- Pulsanti (`KEYS`): 1 sinistra, 2 destra, 4 su, 8 giù, 16 Colpo, 32 Arma, 64 Super, 128 Scudo, 256 Salto. In rete viaggia solo questo numero, quando cambia. La levetta in su è solo una direzione: il salto ha il suo pulsante.
- `roles` decide chi fa cosa: Colpo è il braccio con l'arma da mischia (o un pugno), Arma è l'altro. Con due armi a distanza Arma le alterna.
- `MOVE` ha 5 mosse: `f` normale, `F` caricata, `u` in su, `d`/`s` in giù a terra e in aria, `a` in aria. `WPN` dice come ogni arma da mischia le cambia (`p` potenza, `s` velocità, `r` portata, `rip` quanto rovina i pezzi). Braccio vuoto o perso = pugno (`'.'`).
- Le altre armi stanno in `ACT` e mirano da sole nella direzione della levetta (`aim`). `cd` è la ricarica.
- La super mossa (`great`) la decidono le spalle. `sup` sale da 0 a 100 dando colpi, e un po' anche prendendoli, e resta da una vita all'altra.
- `128` è lo scudo. Sopra l'isola, a terra o in aria, apre sempre la bolla, qualunque cosa faccia la levetta, e interrompe una carica o una mira. Con la bolla già aperta un colpetto di lato rotola. Fuori dall'isola è lo scatto per rientrare. `sh` è quanto ne resta, `sb` l'attesa se si consuma del tutto, `gd` tiene buona la pressione per qualche tick. Para tutto tranne la pinza, e chi colpisce da vicino resta sbilanciato.
- Il braccio con lo scudo (`D`) para da davanti finché resta alzato e mentre dà la botta (`wall`).
- Il bordo si prende da soli (`ledge`). I fianchi dell'isola fermano solo chi arriva di lato o da sotto: chi arriva da sopra lo ferma il pavimento.
- I pezzi colpiti si staccano (`off`) e tornano da soli dopo `REGROW` tick. Le casse sono di due tipi, `+` ripara e `*` dà potenza, una alla volta.
- I bot hanno tre livelli (`SBOT.LV`), scelti nella carta dell'allenamento o in sala da chi ospita. `SBOT.doll` è il bot fermo dell'allenamento guidato, che sta in `game.js` (`LES`).

## Cambiare i numeri

Dopo ogni modifica: molte partite tra bot (nessuna deve restare aperta e il replay deve dare lo stesso stato), poi una prova con quattro browser. Una partita dura in media 3 minuti; tra bot difficili un robot perde la vita intorno al 200 per cento.
