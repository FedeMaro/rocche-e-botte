# Turbo Gol

Calcio con le macchine, in 3D e dal vivo, per 2, 3 o 4 amici dentro CovoHub. Lo spirito è quello di Rocket League; nomi, stadi, macchine e grafica sono nostri o CC0: niente marchi, nomi o modelli di altri.
Prima di tutto leggi `../CONTRATTO.md` (regole di ogni gioco, motore deterministico, giochi dal vivo) e guarda `../kart/`, l'altro gioco 3D dal vivo già finito (`kart/LEGGIMI.md`).

## File
| File | Cosa |
| --- | --- |
| `sim.js` | `GSIM` motore deterministico e `GBOT` giocatori del computer |
| `gioco.js` | iscrizione a CovoHub, comandi, correzioni della previsione (`smorza`) |
| `draw.js`, `modelli.js` | `G3`: stadi, macchine, effetti e telecamere, sullo stesso 3D del kart |
| `comandi.js` | `GCOM`: levetta, pulsanti, tastiera, gamepad |
| `game.js`, `app.js`, `gol.html`, `gol.css` | partita, replay, lezione, garage e testi |
| `strumenti/` | rigenerano modelli e copertina; licenze in `LICENZE.txt` |

## Il gioco
- **Squadre**: posto pari = squadra 0 (blu), dispari = squadra 1 (arancio). 1 contro 1 (`'d'`) o 2 contro 2 (`'t'`). In tre (`tre: 1`) il motore aggiunge la quarta macchina (`cpu: 1`) nella squadra 1. `ranks` 0 o 1 per squadra, lungo quanto i giocatori veri.
- **Campo** chiuso da pareti e soffitto, con gli spigoli curvi: le macchine salgono sulle pareti e la palla ne scende da sola. Porte incassate alle due estremità (`z` = ±L/2). Misure pensate per uno schermo di telefono: più piccolo e con palla più grande di Rocket League, così si tocca spesso. Da fermo a palla in 2 o 3 secondi, non di più.
- **Guida**: la levetta. Due modi, decisi da un bit del comando: **vai dove punto** (`MONDO`, quello di partenza: la levetta indica una direzione del campo e la macchina ci va, da sola sterza, accelera, e fa retromarcia se conviene) e **volante** (levetta a destra e sinistra = sterzo, su e giù = gas e freno).
- **Salto**: un tocco salta, tenuto salta più alto. Secondo tocco entro circa 1,2 s = **capriola** verso dove punta la levetta (senza levetta, secondo salto): dà velocità ed è il tiro forte.
- **Turbo**: spinge finché c'è benzina (0–100, si parte da 33). In volo il turbo **solleva** la macchina verso dove guarda: volo semplificato, la macchina si raddrizza da sola e non si deve pilotare su tre assi. Chi vuole arriva alla palla alta al secondo o terzo tentativo.
- **Derapa**: gira stretto slittando.
- **Benzina** a terra: 4–6 grandi (piena, tornano in 10 s) e una quindicina di piccole (+12, tornano in 4 s).
- **Tiro**: toccare la palla la spinge secondo velocità e punto d'urto, con una spinta in più verso dove guarda la macchina (come fa il gioco vero): il tiro deve andare dove uno si aspetta. Una correzione leggera verso la porta avversaria è benvenuta, se non si vede.
- **Botte**: spingersi sì; a velocità massima contro un avversario lo fai **esplodere**, torna dopo 3 s nella sua metà. Il compagno non esplode.
- **Tempi**: 3-2-1, 3 minuti di gioco. L'orologio sta fermo finché nessuno tocca la palla dopo il via e durante il gol. Allo zero si continua finché la palla non tocca terra. In parità: **prossimo gol vince**, al massimo 90 secondi, poi pareggio (`tie`).
- **Gol**: esplosione che spinge via le macchine, circa 1,5 s per godersela, poi 3,5 s di replay (ogni telefono lo disegna dai propri ricordi), poi di nuovo il via.
- **Tre stadi**, diversi davvero ma solo nei numeri di `GSIM.campo(k)`: 0 **Stadio del Covo** (classico), 1 **Spiaggia** (pallone leggero che rimbalza tanto e scende piano), 2 **Hangar al neon** (di notte, più stretto e alto, più pareti).
- **Regole**: 0 Nessuna, 1 Turbo infinito, 2 Palla gigante, 3 Luna (poca gravità), 4 Super tiri.
- **Garage**: una stringa di 4 caratteri: macchina `a`–`f`, secondo colore `0`–`7`, cappello `a`–`h` (`a` = niente), scia del turbo `a`–`f`. Solo aspetto: le macchine vanno tutte uguali, e le misure d'urto sono le stesse. La carrozzeria è sempre del colore della squadra.
- **Bot** facili, medi, difficili: uno va sulla palla, l'altro copre la porta. Il facile sbaglia spesso ma si muove in modo credibile; il difficile usa salti, capriole e turbo.

## Assi
`x` larghezza, `z` lunghezza (la squadra 0 difende `z` negativo e attacca verso `+z`), `y` in su, metri. Muso `f`, tetto `u`, destra `f × u`.

## Comandi in rete
`NET.act(1, a, b)`: `a` = pulsanti (`KEYS`: SALTO 1, TURBO 2, DERAPA 4, MONDO 8), `b` = levetta: `(x + 8) * 17 + (y + 8)`, con `x` e `y` interi da −8 a 8. Con MONDO `x, y` sono una direzione del campo (`x` → x, `y` → z); senza, `x` è lo sterzo (destra positiva) e `y` il gas. `(0, 0, 0)` = mani via. I pulsanti partono subito, la levetta al massimo 12 volte al secondo: il registro ha un tetto di 20 000 comandi.

## Stato `S` (solo dati, lo scrive il Motore)
`GSIM.copy(S)` e `GSIM.step(S, comandi)` bastano da soli a rifare un pezzo di partita (previsione, replay, chi rientra): non c'è memoria fuori da `S`.
`tick, n` (giocatori veri), `map, rule, mode, rs, over, ranks, tie, turn: { ph: 'intro'|'play'|'end', p: -1, n, t }` (intro: 300 tick, il 3-2-1 sono gli ultimi 180), `st[p]` statistiche: `s` 1, `g` gol, `a` assist, `t` tocchi, `p` parate, `b` macchine esplose, `c` tiri in porta, `v` gol più forte in km/h.
- `fase`: `'via'` (fermi, conto alla rovescia, 180 tick; il primo 300), `'gioco'`, `'gol'` (300 tick: 90 di esultanza, in cui si guida ancora, `GSIM.FESTA`, poi 210 di replay, `GSIM.REPLAY`, a comandi spenti); `ft` tick rimasti della fase. Nella fase `'gol'` la palla è ferma dove è entrata: non si disegna.
- `resta` tick rimasti sull'orologio (da 10 800), `corre` 1 se l'orologio va. Parte al primo tocco, o da solo dopo 8 secondi che nessuno tocca la palla. A zero si gioca ancora finché la palla non tocca terra (al massimo 10 secondi). In parità `oltre` = 1, di nuovo il via e `resta` riparte da 5 400 (90 secondi): l'orologio si legge sempre da `resta`.
- `gol: [a, b]`, `ult: { p, as, v, t, auto }` ultimo gol: chi, assist o −1, velocità in km/h, squadra che prende il punto, `auto` 1 se è autogol (allora `p` è chi l'ha toccata per ultimo e non gli conta come gol; se un avversario l'aveva toccata negli ultimi 6 secondi il gol è suo e `auto` è 0).
- Finita la partita (`over`) il mondo si muove ancora, a comandi spenti: le macchine si fermano da sole.
- `car[i]`: `x, y, z` (il centro: a terra `y` = 0,5); `fx, fy, fz, ux, uy, uz` (lunghezza 1); `vx, vy, vz`; `v` velocità in avanti; `pr: [x, y, z, fx, fy, fz, ux, uy, uz]` un tick prima, per disegnare tra un tick e l'altro; `team`, `cpu`, `s` (garage); `inp` pulsanti, `lx, ly` levetta; `ben` benzina 0..100; `tur` 1 se sta spingendo; `der` 1 se slitta; `ter` 1 se le ruote toccano, `sup: [nx, ny, nz]` la superficie sotto; `salti` rimasti, `cap` tick di capriola rimasti (da `GSIM.CAP`), `gi` quanto sta girando (rad/s, destra positiva: serve alle ruote), `ret` 1 se fa retromarcia da sola; `ko` tick prima di tornare dopo un'esplosione (0 = c'è), `inv` intoccabile.
- `palla`: `x, y, z, vx, vy, vz, wx, wy, wz` (giro, rad/s), `pr: [x, y, z]`, `r` raggio, `tocco` ultimo che l'ha toccata, `tt` quando, `mira` squadra che segna se nessuno la tocca più (−1 nessuna).
- `pad[j]` tick prima che la benzina `j` di `campo(map).pad` torni (0 = c'è).

`GSIM.campo(k, rule)`, calcolato una volta: `W, L, H` (larghezza, lunghezza, altezza), `R` raggio della curva tra terra e pareti e tra pareti e soffitto, `A` raggio degli angoli del campo visti dall'alto, `porta: { w, h, p, s, g }` (larghezza, altezza, profondità; `s` metri, di lato al palo, in cui la curva a terra si spiana; `g` raggio degli spigoli in fondo alla porta), `palo` raggio dei pali, `palla: { r, g, e }` (raggio, gravità, rimbalzo), `pad: [{ x, z, g }]` (`g` 1 = grande), `via` posti di partenza per squadra, `tema`. La Grafica disegna tutto da qui: cambiare un numero cambia da solo anche il disegno.
Il punto di contatto e le misure della macchina: `GSIM.AUTO = { l, w, h }`.

**Forma dello stadio.** Visto dall'alto è un rettangolo `W × L` con gli angoli tondi di raggio `A`. Tra terra e parete c'è un quarto di cerchio di raggio `R` (e uguale col soffitto). Sulle due pareti di fondo la curva a terra si abbassa avvicinandosi alla porta: il suo raggio è `R · (|x| − w/2) / s`, da 0 al palo fino a `R` dopo `s` metri, così davanti alla porta il pavimento è piano. La porta è una scatola larga `w`, alta `h`, profonda `p`; nel primo `g` metri gli spigoli interni passano da vivi a tondi di raggio `g`. Pali e traversa sono tubi di raggio `palo` centrati sul bordo dell'apertura, su `z = ±L/2`.
- `GSIM.dist(C, x, y, z)` → `{ d, x, y, z }` distanza dalla superficie più vicina e direzione verso l'interno: serve alla telecamera per non entrare nelle pareti e a controllare che il disegno combaci. È un oggetto solo, riscritto a ogni chiamata: copiare i numeri subito.
- `GSIM.cade(S)` → `{ x, z, t }` dove la palla toccherà terra e tra quanti tick (per il cerchio a terra); `GSIM.strada(S, n, passo)` → `[[x, y, z], …]` dove sarà ogni `passo` tick. Da chiamare al massimo una volta per fotogramma.

## Eventi (`S.ev`, campo `e`; `p` è la macchina)
`via` (si parte); `conto { n }` 3, 2, 1; `tocca { p, f, x, y, z }` colpo alla palla (f 0..1); `rimbalzo { f, x, y, z }` palla su parete o terra; `palo { x, y, z, f }`; `gol { p, as, t, v, auto, x, y, z }`; `salta { p }` (anche il secondo salto); `capriola { p }`; `atterra { p, f }`; `urto { p, o, f }` (o = altra macchina o −1); `botto { p, by, x, y, z }` esplosa; `torna { p }`; `benzina { p, j, g }`; `vuoto { p }` turbo senza benzina; `parata { p }` salva la porta; `tiro { p }` palla diretta in porta; `dieci` ultimi dieci secondi; `oltre`; `over`.
Certi (`sure`): `via`, `conto`, `gol`, `botto`, `torna`, `benzina`, `parata`, `tiro`, `dieci`, `oltre`, `over`. Gli altri in anticipo.

Correzioni della previsione: `M.err[i] = [x, y, z]` per le macchine e `M.err[S.car.length]` per la palla. Il punto più delicato del gioco: la palla la toccano tutti, e con la rete lenta non deve scattare.

## `G3` (Grafica → Partita)
- `mount(el)` mette il canvas 3D dentro `el` (prima figlia), falso se il 3D non c'è. **Un solo contesto WebGL per tutta la pagina**, diviso con `K3` (`K3.comune`): chi disegna per ultimo prende il canvas con `mount`. `size(w, h)`; `load(map, rule)` (subito, se è già quello non fa nulla); `cars(S)` all'inizio di ogni partita
- `draw(S, k, dt, { me, err, vista, lato })`: `k` 0..1 tra tick prima e adesso. `lato` sposta la scena di quella frazione della larghezza (negativo = a sinistra), per i riquadri a fianco; `screen()` ne tiene conto. `vista`: `'palla'` (dietro la macchina, guarda sempre la palla: quella di partenza), `'auto'` (dietro la macchina, guarda avanti), `'griglia'` ripresa prima del via (dall'alto fino a dietro la macchina, segue `S.ft`), `'replay'` ripresa bassa del gol con la porta davanti, `'fine'` giro attorno al migliore di chi ha vinto. Con `me: -1` (chi guarda) `'replay'` è una ripresa larga dalla tribuna, blu a sinistra e arancio a destra, che segue la palla per tutta la partita; con `me: -1` anche `'palla'`, `'auto'` e `'griglia'` diventano quella. Il passaggio da una vista all'altra è morbido, salvo `taglio()`
- `dir()` → `{ x, z }` dove guarda la telecamera sul piano, lunghezza 1: serve a tradurre la levetta («su» = lontano da me) in direzione del campo. Non risente delle scosse
- `taglio()` stacco netto: la prossima immagine non si ammorbidisce e si cancellano scie, particelle, scosse, lampi, esultanza del pubblico e molle delle macchine. Va chiamata prima di passare a `draw` un altro stato (replay) e di nuovo quando si torna allo stato dal vivo; se il tick salta di più di 1,2 secondi succede da sola. Nel replay più lento del normale rallentano anche gli effetti
- `event(e, S)` effetti (anche quelli ripassati nel replay). In fase `'gol'` la palla non si disegna
- `screen(x, y, z)` → `{ x, y, ok, dx, dy }`: `ok` se il punto si vede; `dx, dy` (lunghezza 1, giù positivo) da che parte sta rispetto al centro dello schermo, buono anche quando è fuori o alle spalle. La freccia della palla fuori vista la disegna la Partita
- `NOMI` → `{ auto: { a…f }, cappello: { a…h }, scia: { a…f } }` nomi corti per il garage
- `show(stringa, giro, dt, { x, y })` disegna il garage; `foto(stringa, w, h)` → canvas con la macchina, per le tessere; `icon(nome)` (`salto`, `turbo`, `derapa`, `palla`) → canvas per i pulsanti; `cover(x, w, h)` copertina per la casa su un canvas 2D (immagine pronta, senza accendere il 3D); `COL` gli 8 secondi colori, `SQ` i due colori di squadra
- Sempre in scena: l'ombra della palla a terra e un cerchio dove cadrà; attorno alla propria macchina un anello bianco che è la benzina rimasta, con una punta del colore avversario verso la porta dove segnare

## `GCOM` (dentro Partita)
`leggi(dt, S, me)` → `{ a, b }`. Levetta, tastiera, gamepad; telefono inclinato come scelta in più.

## Misure da rispettare
Motore sotto 0,05 ms a tick con 4 macchine; partita intera rifatta in meno di mezzo secondo. Disegni: meno di 120 chiamate e 120 000 triangoli, scala dei pixel che scende da sola se il telefono fatica. `modelli.js` sotto i 150 KB, `three.min.js` cresce al massimo di 60 KB. Testi sempre leggibili a 667×375 e mai sovrapposti.

## Da dove si può prendere
- Numeri e idee della fisica: `ZealanL/RocketSim` (MIT, https://github.com/ZealanL/RocketSim): gravità, spinta extra sulla palla, capriola, aderenza, forma dell'arena. Il nostro motore è scritto da zero in JavaScript e usa solo `+ - * /` e `sqrt`.
- Modelli: Kenney e Quaternius, CC0, da `@netforge/asset-library-files` 0.2.0 (già usato per i kart, vedi `kart/strumenti/` e `kart/LICENZE.txt`).
- Three.js 0.188 (MIT), la versione ridotta di `kart/three.min.js`.
