# CovoHub: piano approvato da chi ci gioca

> Documento storico: il piano con cui è nato l'hub. Robot Wars, il gioco a turni, è stato tolto dopo; i suoi robot vivono in Rissa Robot (`rissa/`).

Oggi il sito è un gioco solo; diventa un **hub di minigiochi** chiamato **CovoHub**. Il gioco attuale si chiama **Castle smashers** (solo il nome: regole e motore restano identici). Si aggiunge **Robot Wars**, che un altro agente sta costruendo nella cartella `robot/`. Altri giochi potranno arrivare dopo.

## Casa

- Titolo CovoHub, il proprio nome, **Crea stanza**, **Entra col codice**, riprendi la stanza interrotta.
- **Una carta per gioco** (da `GIOCHI.list`): illustrazione (`cover`), una riga (`info`), la costruzione attiva (`state()`), pulsanti **Allenati** contro i bot (con mappa, regola e modo a scelta) e **Apri l'officina**.
- Come si gioca, gioco per gioco, senza affollare la prima schermata.
- L'indirizzo del sito e i castelli già salvati non cambiano.

## Stanza (fino a 4 persone)

- Si entra una volta sola col codice, poi si scelgono i giochi incontro per incontro. Chi ospita sceglie la **scaletta**: solo Castle smashers, solo Robot Wars, misto alternato, oppure **a turno ognuno sceglie il gioco**.
- Modi: duelli; tutti contro tutti; due contro due (solo giochi con `t` in `modes`, e solo in quattro; coppie che cambiano). In quattro, Castle smashers fa duelli o mischie da tre a rotazione (chi riposa guarda in diretta).
- Mappa, regola speciale e durata si scelgono come ora, gioco per gioco.
- **Classifica unica**, con vinte e punti divisi per gioco (`t.by`), e numeri del torneo gioco per gioco (`t.st`).
- Bot per riempire i posti (fino a 4 in tutto).
- Restano per tutti i giochi: rientro col codice anche da una scheda nuova, passaggio di chi ospita, bot al posto di chi manca, reazioni, zoom, replay, regole speciali, mappa a turno con lo scarto.

## Punti

Vittoria 3 (in due contro due 3 a testa), pareggio 1 a testa, tutti contro tutti in tre 3-1-0, in quattro 3-2-1-0.

## Misure per capire se è riuscito

- Quattro browser nella stessa stanza finiscono un torneo misto, con lo stesso stato su tutti e classifica giusta.
- Chi ospita chiude, si addormenta o ricarica: si continua, anche con quattro giocatori e a cavallo tra un gioco e l'altro.
- Un gioco con costruzioni diverse non prende mai la costruzione dell'altro.
- Casa e sala leggibili a 390×844, 844×390 e 1280×800, senza scritte coperte né scorrimenti laterali.
- Castle smashers si comporta esattamente come prima.
