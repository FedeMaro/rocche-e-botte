# Covo Quiz

Quiz a categorie per 2, 3 o 4 amici dentro CovoHub. Una ruota sceglie, si risponde tutti insieme, vince chi riunisce i sei personaggi. Domande, personaggi e disegni sono nostri, tranne 46 domande che vengono da Open Trivia Database (vedi sotto).
Prima di tutto leggi `../CONTRATTO.md`. Il gioco non è dal vivo: chi ospita registra i comandi e gli altri stanno qualche tick indietro. Si gioca col telefono dritto (`class="dritto"`), ma va bene anche di traverso e al PC.

## File
| File | Nome globale | Contenuto |
| --- | --- | --- |
| `domande.js` | `QDOM` | le domande, una per riga (il formato è spiegato in testa) |
| `sim.js` | `QSIM` | motore deterministico a 30 tick al secondo, regole, controllo della scelta e delle domande private |
| `gioco.js` | `QBOT` | iscrizione in `GIOCHI` (id `q`), bot a tre livelli, statistiche |
| `disegni.js` | `QART` | facce, personaggi, ruota, icone, copertina, tutto in SVG |
| `game.js` | `QGAME` | la partita: scene, suoni, coriandoli, inchiostro, tasti |
| `app.js` | `QED` | studio (faccia, aiuto preferito, domande vostre, segnalate) e testi per la casa |
| `strumenti/controlla.js` | | controllo delle domande: `node quiz/strumenti/controlla.js`, con `dubbi` in fondo elenca anche i dubbi |

## Il gioco
- **Ruota**: otto caselle, le sei categorie più Sfida e Domanda di casa. Preferisce le categorie che servono ancora a qualcuno e non ripete l'ultima.
- **Domanda**: tutti insieme, 12 secondi. Giusta = una tacca in quella categoria, due a chi è più svelto. Con **2 tacche** il personaggio è tuo. Chi è ultimo ed è indietro di almeno 2 personaggi prende sempre due tacche.
- **Fine**: appena qualcuno ha sei personaggi, oppure dopo 22 giri. In classifica contano personaggi, poi tacche, punti (giuste e velocità), tempo.
- **Sfida**: dal giro 4, a distanza di almeno 3 giri. Chi è ultimo sceglie a chi rubare un personaggio: tre domande in due, 8 secondi l'una, a pari vince chi sfida (ma almeno una giusta ci vuole). Gli altri scommettono: chi indovina prende una tacca dove gli manca meno.
- **Aiuti**, uno per tipo a partita e due del preferito: 50 e 50, Doppia (se sbagli riprovi), Inchiostro (macchia lo schermo di un altro, si pulisce strofinando o sparisce in 5 secondi), Fretta (gli dimezza il tempo che resta, mai sotto 2 secondi).
- **Domanda di casa**: dal giro 3, ogni 4 giri finché ce ne sono. Chi l'ha scritta non risponde. Una tacca a chi indovina, dove gli manca meno; una a chi l'ha scritta se qualcuno sbaglia ma non se sbagliano tutti (in due basta che l'altro sbagli).
- **Regole speciali**: Facile, Difficile, Di corsa (7 secondi), Solo Italia, Senza aiuti.

Durate con i bot (200 partite per tipo, mediana): in due da 4,5 a 7,5 minuti secondo quanto sono bravi, in tre circa 6, in quattro circa 6. In quattro di livello misto il 90% delle partite sta tra 4,3 e 8,4 minuti.

## Le domande
766: 277 facili, 387 medie, 102 difficili; 327 parlano dell'Italia.

- **Aggiungerne**: una riga in fondo al blocco della categoria, con il numero dopo `ULTIMO`, e si aggiorna `ULTIMO`. I numeri non cambiano e non si riusano: i telefoni ricordano le domande viste per numero. Il tetto è 1139 (bit nella stringa del giocatore). Poi `node quiz/strumenti/controlla.js`.
- Toglierne una: si cancella la riga, il suo numero resta vuoto.
- Una sola risposta difendibile, niente fatti che cambiano nel tempo, domanda fino a 110 caratteri, risposte fino a 30, la giusta mai riconoscibile dalla lunghezza.
- `QSIM.VER` comprende le domande: chi ha una pagina con domande diverse non entra nella stessa partita.

**Open Trivia Database.** Le 46 righe segnate con `o` traducono e adattano domande di [Open Trivia Database](https://opentdb.com), licenza [Creative Commons BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/deed.it). Risposte sbagliate e difficoltà sono state riscritte. Quelle righe, anche modificate, restano sotto la stessa licenza; la citazione sta in testa a `domande.js`, qui e in «Come si gioca», e non va tolta.

## La scelta del giocatore e le domande private
- La stringa che viaggia in `su` è: faccia `a`-`l`, aiuto preferito `1`-`4`, fino a 20 domande segnalate (due caratteri l'una), un punto, la mappa di bit delle domande viste. Così il motore di tutti sceglie le domande che nessuno ha visto e scarta quelle segnalate da qualcuno.
- Le domande private viaggiano in `ex` (`porta()`): JSON `[[domanda, giusta, sbagliata, sbagliata, sbagliata], …]`, al massimo 2 domande e 600 caratteri, quelle uscite meno. Una persona manda almeno `[]`: serve a distinguerla da un bot.
- Arrivano da fuori: `QSIM.casa` controlla tutto allo stesso modo su ogni telefono (JSON rotto, testi vuoti, doppi o lunghi, caratteri invisibili) e la pagina le scrive solo con `textContent`.
- Restano salvate solo nel telefono di chi le ha scritte. Chi ospita le tiene nella copia per riprendere la partita (`rb-covo`) finché il torneo non finisce.

Nel telefono: `rb-faccQ` faccia e aiuto, `rb-domQ` domande scritte qui, `rb-visQ` viste (le ultime 60%), `rb-segQ` segnalate, `rb-lvQ` livello dei bot, `rb-howQ` righe guida già lette.

## Comandi in rete: `NET.act(u, a, b)`
| `u` | Cosa | `a` | `b` |
| --- | --- | --- | --- |
| 1 | risposta | 0-3 come si vedono, 4 tempo scaduto | tick visto da chi risponde |
| 2 | aiuto | 0-3 | a chi (Inchiostro, Fretta) |
| 3 | chi sfido | posto | categoria |
| 4 | scommessa | 0 chi sfida, 1 chi difende | |
| 5 | andiamo avanti | | |

**Rete lenta**: vale il tick in cui chi risponde ha toccato, purché il comando arrivi entro 60 tick (`GRAZIA`). Per questo la domanda non si chiude finché tutti hanno risposto o dichiarato il tempo scaduto, o finché passano quei 2 secondi.

## Stato `S`
`tick, n, rule, mode, rs, fase, fino` (tick in cui finisce la fase), `giro, cat` (6 Sfida, 7 Domanda di casa), `turn: {all, ph, n, t}` (`ph` è `play` solo quando si aspetta qualcuno), `over, ranks, tie`.
- Fasi: `via` → `ruota` → `domanda` → `esito` → …; con la Sfida `ruota` → `scelta` → `punta` → `domanda`/`esito` fino a tre volte → `fineSfida`; alla fine `fine`.
- `S.gio[p]`: `av` faccia, `um` 1 se persona, `pg[6]` tacche per categoria, `pt` punti, `tt` tempo delle giuste, `ai[4]` aiuti rimasti.
- `S.dom`: `id` (0 se privata, allora `q` e `a`), `o` ordine delle risposte, `ok` posizione della giusta, `by` autore o −1, `t0, T, dl[p]` scadenze, `via[p]` bit delle risposte tolte, `dop, pr` Doppia, `ink, fre`, `ris[p]` risposta (4 = a vuoto), `rt[p]` tick impiegati, `pri` i più svelti.
- `S.sf` nella Sfida: `a` chi sfida, `b` chi difende, `c` personaggio, `k` domande fatte, `pa, pb` giuste, `bet[p]`, `v` 1 se rubato. `S.gu`: tacche appena prese `[posto, categoria, quante, conquistato]`.

Eventi (`S.ev`): `ruota`, `dom`, `risp`, `scaduto`, `riprova`, `aiuto {p,k,v}`, `esito`, `preso {p,c}`, `sfida {p,q,c}`, `punta`, `rubato`, `difeso`, `over`.

## Schermata
Ogni scena si ricava dallo stato: chi rientra a metà vede subito quella giusta. La risposta toccata si colora prima che torni dalla rete (`mia`). I testi si stringono da soli fino a 15-17 px, poi vanno a capo. I raggi girano dentro un riquadro loro: se uscissero dalla pagina del gioco, Tab o un tocco potrebbero farla scorrere. Il tocco che toglie una macchia d'inchiostro non vale come risposta. Il gioco non usa `STAGE`, ma si iscrive in `STAGE.all` per le reazioni.
