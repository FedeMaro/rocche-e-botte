# Covo Kart

Corse di kart dal vivo per 2, 3 o 4 amici dentro CovoHub. Il telefono, tenuto di traverso con due mani, è il volante. Personaggi, nomi, oggetti e piste sono nostri o CC0: niente di Nintendo.
Prima di tutto leggi `../CONTRATTO.md` (regole di ogni gioco, motore deterministico, giochi dal vivo) e guarda `../rissa/`, l'altro gioco dal vivo già finito.

## File
| File | Nome globale | Contenuto |
| --- | --- | --- |
| `piste.js` | `KPISTE` | le quattro piste, solo numeri (il formato è spiegato in testa) |
| `sim.js` | `KSIM` | motore deterministico a 60 tick al secondo: guida, oggetti, piloti del computer, tabelle `KARTS`, `PILOTI`, `OGGETTI`, `RULES` |
| `gioco.js` | `KBOT` | iscrizione in `GIOCHI` (id `k`) e bot a tre livelli |
| `modelli.js` | | modelli 3D e copertina, generati da `strumenti/` |
| `draw.js` | `K3` | mondo, kart, effetti, telecamera (Three.js ridotto: `three.voce.js` → `three.min.js`) |
| `volante.js` | `KVOL` | telefono come volante, dito, tastiera, gamepad |
| `game.js` | `KGAME` | la partita: schermata, avvisi, suoni, lezione guidata |
| `app.js` | `KED` | garage e testi per la casa |
| `LICENZE.txt` | | cosa viene da altri |

## Il gioco
- In pista sempre 6 kart: chi gioca, più comparse guidate dal motore (`cpu: 1`). In classifica contano solo i giocatori veri. Regola 1 “Solo noi”: niente comparse. 3 giri, da 75 a 110 secondi in tutto.
- **Gas automatico**: si sterza, e basta. Pulsanti: **Derapa**, **Oggetto**, **Freno** (a fermo: retromarcia), **Dietro** (guardi dietro, e gli oggetti si lanciano all'indietro o in avanti al contrario del solito).
- **Derapata**: premi Derapa mentre sterzi sopra i 9 m/s: saltello, poi il kart scivola da quel lato finché tieni premuto; il volante stringe o allarga. Carica a tre livelli (blu, arancio, viola: circa 0,8, 1,7, 2,8 s). Al rilascio turbo di 0,6, 1,1, 1,7 s. Senza sterzare, Derapa fa solo il saltello.
- **Partenza a razzo**: Derapa premuto nell'attimo del via (finestra di circa 0,3 s) dà un turbo; troppo presto, il motore tossisce.
- **Scia**: un secondo vicino e dietro a un altro dà una spinta. **Rampe**: si vola; premere Derapa in volo fa un'acrobazia, che all'atterraggio dà un turbo piccolo. **Fuori pista**: l'erba frena (non durante un turbo). **Buche e vuoti**: si cade, un drone ti riporta in strada in circa 1,5 s.
- **Urti** tra kart secondo il peso, rimbalzo sui bordi che non ti ferma.
- **Casse**: file di casse che danno un oggetto dopo una rotella di circa 1 s; cosa esce dipende dalla posizione (chi è dietro riceve oggetti più forti). Il premio si tiene finché non si preme Oggetto.

| Lettera | Oggetto | Effetto |
| --- | --- | --- |
| `t` | Turbo | spinta forte per 1,5 s |
| `b` | Buccia | resta a terra dietro di te; con Dietro la lanci davanti |
| `p` | Palla | rotola dritta e rimbalza sui bordi; con Dietro parte all'indietro |
| `r` | Razzo | segue la strada e colpisce chi ti precede |
| `s` | Bolla | scudo: para un colpo, dura 8 s |
| `i` | Inchiostro | macchia lo schermo di chi è davanti (le comparse sbandano) |
| `f` | Fulmine | tutti gli altri piccoli e lenti per 3 s, perdono l'oggetto |
| `g` | Super carica | 6 s veloce e invincibile, chi tocchi vola via |

- **Quattro piste**, ognuna con qualcosa di suo: 0 **Colline del Covo** (facile, larga), 1 **Baia delle palme** (spiaggia, sabbia, una scorciatoia che conviene solo col turbo), 2 **Canyon** (rampe, un salto sopra il vuoto, tornanti), 3 **Città di notte** (neon, curve strette, un cavalcavia sopra la strada stessa).
- **Due contro due** (`mode 't'`): squadra = posto pari o dispari (`team: p % 2` in ogni kart; comparse `team: -1`). Vince la squadra con la somma più bassa dei piazzamenti tra i giocatori, a parità quella che ha il primo arrivato. `ranks` come negli altri giochi: 0/1 a squadre, altrimenti 0..n−1. Gli oggetti non colpiscono il compagno. Mai pareggi.
- **Fine corsa**: quando sono arrivati tutti i giocatori, o 25 s dopo il primo (gli altri in ordine di strada). Chi è arrivato viene guidato dal motore.
- **Garage**: la scelta è una stringa di 3 caratteri: kart `a`–`f`, pilota `a`–`l`, colore `0`–`7`. Il kart decide velocità, accelerazione, tenuta e peso; il pilota sposta solo un po' il peso. Differenze piccole: nessuna scelta deve vincere sempre.

| Kart | Modello | Pilota | Modello |
| --- | --- | --- | --- |
| `a`–`e` | `kart_a`–`kart_e` (solo il telaio) | `a` `b` `c` | `character` di `kart_a`, `kart_b`, `kart_c` |
| `f` | `race_car_future` | `d` gatto, `e` volpe, `f` carlino, `g` rana, `h` shiba, `i` yeti, `j` ninja, `k` mago, `l` fantasma | `cat`, `fox`, `pug`, `frog`, `shiba`, `blob_yeti`, `blob_ninja`, `blob_wizard`, `ghost` |

## Comandi in rete
`NET.act(1, a, b)`: `a` = pulsanti (`KEYS`: DERAPA 1, OGGETTO 2, FRENO 4, DIETRO 8), `b` = volante intero da −16 (sinistra) a 16 (destra). `(0, 0, 0)` = mani via. I pulsanti partono subito, il volante al massimo 15 volte al secondo: il registro ha un tetto di 20 000 comandi.

## Stato `S` (solo dati, lo scrive il Motore)
`tick, n` (giocatori veri), `map, rule, mode, rs, over, ranks, tie, turn:{ph:'intro'|'play'|'end', t}` (intro: 300 tick, il 3-2-1 sono gli ultimi 180), `st[p]` statistiche.
`S.kar[p]`, i primi `n` sono i giocatori:
- posto: `x, z, y` metri; `hx, hz` direzione del muso (lunghezza 1); `px, py, pz, phx, phz` = gli stessi un tick prima, per disegnare tra un tick e l'altro; `v` velocità in avanti (m/s); `vx, vz` velocità vera al suolo (in derapata diversa dal muso); `vy, aria` (tick in volo, 0 a terra)
- guida: `st` volante −1..1 già ammorbidito; `inp` pulsanti, `der` −1/0/1 lato della derapata, `car` tick di carica, `liv` 0..3, `turbo` tick di spinta rimasti, `tl` forza della spinta 1..3, `sci` scia 0..60, `fuori` 1 se è sull'erba
- corsa: `i` campione di pista, `d` metri dal centro (destra positivo), `giro`, `prog`, `pos` 1..6, `fine` tick d'arrivo (0 se corre), `best` giro migliore in tick, `lt` tick d'inizio del giro
- oggetti: `ogg` lettera in mano o `''`, `rul` tick di rotella rimasti, `bol` bolla, `fur` super carica, `pic` rimpicciolito, `ink` macchia sullo schermo, `ko` testacoda rimasto, `inv` intoccabile, `cad` tick di caduta e ritorno rimasti (sopra 45 cade, poi è appeso al drone)
- `s` stringa del garage, `cpu` 1 se comparsa
`S.cose`: `{ id, t: 'b'|'p'|'r', p, x, y, z, hx, hz, q }` oggetti in pista (`q` età in tick). `S.casse[j]` tick prima che la cassa `j` di `pista(map).casse` torni (0 = c'è).

## Eventi (`S.ev`, campo `e`; `p` è chi)
`via`; `giro {p,n,t}`; `arrivo {p,pos,t}`; `over`; `cassa {p,j}`; `ogg {p,t}` rotella ferma; `usa {p,t}`; `colpo {p,by,t,x,y,z}` (testacoda); `para {p}`; `scoppio {x,y,z,t}` una cosa sparisce; `macchia {p,by}`; `fulmine {p}`; `turbo {p,l,w}` (`w`: 'd' derapata, 's' scia, 'p' striscia a terra, 'r' rampa, 'v' via, 't' oggetto); `carica {p,l}` la derapata sale di livello; `saltello {p}`; `derapa {p}` comincia a scivolare; `volo {p}`; `acro {p}`; `atterra {p,f}`; `urto {p,o,f}` (o = altro kart, −1 = bordo; f forza 0..1); `cade {p}`; `torna {p}`; `falsa {p}` partenza sbagliata.

## Pista: `KSIM.pista(k)`, calcolata una volta sola
`N` campioni ogni `passo` ≈ 2 m; liste `x, z, y, w` (mezza larghezza della strada), `tx, tz` (verso di marcia), `sx, dx` (metri di fuori pista a sinistra e a destra prima del bordo), `f` (fondo: '' strada, 'v' vuoto, 'r' rampa), `giri, tema, L`. Destra di un campione = `(-tz, tx)`. `casse`, `turbo`, `ostacoli`: `{ i, d, x, y, z, ... }`. La Grafica disegna tutto da qui: cambiare la forma in `piste.js` cambia da sola anche il disegno. Il cavalcavia è solo una strada con `y` più alta: chi è sotto e chi è sopra non si toccano.

## `K3` (Grafica → Partita)
- `mount(el)` mette il canvas 3D dentro `el` (prima figlia; uno solo per tutta la pagina, si sposta tra partita e garage), falso se il 3D non c'è; `size(w, h)`; `load(map)`; `karts(S)` all'inizio di ogni partita
- `draw(S, k, dt, { me, err, back, vista })`: `k` 0..1 tra tick prima e adesso, `err[p] = [x,y,z]` correzioni da sommare, `vista`: `''` inseguimento, `'griglia'` ripresa prima del via, `'fine'` giro attorno al kart `me`
- `event(e, S)` effetti; `screen(x, y, z)` → `{x, y, ok}` punto sullo schermo
- `show(stringa, giro, dt)` disegna il garage (kart su una pedana, girato di `giro` radianti); `icon(t)` → canvas o svg di un oggetto per i pulsanti; `pista(k, w, h)` → canvas con la sagoma della pista, e `K3.su(k, x, z)` → `{x, y}` 0..1 sulla stessa sagoma, per la mappa piccola; `cover(x, w, h)` copertina della casa su un canvas 2D (immagine pronta, senza accendere il 3D); `COL` gli 8 colori

## `KVOL` (dentro Partita)
Il giroscopio si attiva da quattro posti, sempre con un tocco (l'iPhone lo pretende): la scheda in casa (`#giro-k`), la sala prima della corsa, il garage, e il tasto `#k-come` durante la corsa (`KASK.tasto`). Se non parte, `KVOL.tel.causa` dice perché e cosa fare: permesso negato, sensori bloccati dal browser, pagina aperta dentro un'altra app o in un riquadro.
`leggi(dt)` → `{ a, b }`. Telefono come volante, dito, tastiera, gamepad.

## Misure da rispettare
Motore sotto 0,05 ms a tick con 6 kart. Disegni: meno di 150 chiamate e 150 000 triangoli, scala dei pixel che scende da sola se il telefono fatica. `modelli.js` sotto i 300 KB. Testi a schermo sempre leggibili a 667×375 e mai sovrapposti.

## Quanto gira
- Telefono (`volante.js`, `TUTTO`): tutto sterzo a 34, 24 o 17 gradi (sensibilità bassa, media, alta), zona morta 1,5. Con 38 gradi, la prima versione, una mano che non va oltre i 25 finiva di continuo contro i muri.
- Kart (`sim.js`, `VO VK VM`): da 2,6 rad/s quasi fermo a 1,45 a tutta velocità.
- Derapata (`DB DV DF`): parte con un decimo di sterzo, finché Derapa è premuto. Da sola gira a 1,25 rad/s; il volante la stringe fino a 2,05 o la allarga fino a 0,25. Se non si potesse allargare tanto, nelle curve dolci si finirebbe sull'erba all'interno.

## Quanto sono bravi gli altri
- `KBOT.LV` trasforma facile, medio, difficile in una bravura da 0 a 1,8. Sotto 0,46 un pilota non derapa e ogni tanto alza il piede: chi comincia deve poterlo superare.
- Le comparse non conoscono il livello scelto (il motore è uguale per tutti): hanno bravure a gradini, da 0,1 a 1,45, e un elastico che le tiene vicine ai giocatori veri.
- Misure di una persona finta che non derapa: contro i facili vince 14 volte su 15 e arriva terza o quarta su sei; contro i medi quasi mai.

## Da dove viene
- Guida, derapata, piloti e volante: spunto e numeri da `@zaisma/kart` 1.1.3 (MIT) e `mrdoob/Starter-Kit-Racing` / `KenneyNL/Starter-Kit-Racing` (MIT).
- Modelli: Kenney e Quaternius, CC0, presi da `@netforge/asset-library-files` 0.2.0.
- Three.js 0.188 (MIT), ridotto ai pezzi usati con esbuild (`three.voce.js`).
