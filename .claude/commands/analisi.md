---
description: Analizza la traccia d'esame e scrive docs/analisi-traccia.md (nessun codice)
---
Sono all'esame di Stato (o in una simulazione) e ho 8 ore. La traccia è in traccia-esame.md.
Leggi CLAUDE.md, README.md, docker-compose.yml, db/schema.sql, api/server.js e, se esiste, la cartella frontend/.

Regola generale: l'analisi rispetta la traccia ALLA LETTERA. Sviluppa al meglio le consegne della traccia
senza aggiungere né togliere nulla: niente migliorie, funzioni, endpoint, pagine, controlli, contatori o vincoli
che la traccia non chieda (nemmeno "comodi" o "più sicuri"), e niente tagli a ciò che chiede.
I punti ambigui servono solo a decidere come realizzare ciò che la traccia lascia aperto, non ad aggiungere requisiti.
Per ogni elemento proposto deve essere chiaro da quale frase della traccia nasce; se non nasce da nessuna, non va proposto.

Non scrivere codice. Scrivi in docs/analisi-traccia.md:
1. un riassunto della traccia in 10 righe;
2. le entità del modello dei dati, con i campi, i tipi proposti e le relazioni;
3. i ruoli degli utenti e cosa può fare ciascuno;
4. tutti gli endpoint richiesti, con metodo, percorso, autenticazione e ruoli ammessi;
5. tutte le pagine richieste, con il ruolo che le vede;
6. le regole di sicurezza e le regole sugli stati (chi può fare cosa e quando);
7. il requisito avanzato e le decisioni che richiede;
8. i punti ambigui, numerati, ognuno con la tua proposta di decisione e il motivo;
9. cosa di quello che c'è già nel progetto va adattato (es. tabella utenti, ruoli) e cosa si può riusare così com'è.

Se docs/analisi-traccia.md esiste già, non sovrascriverlo: scrivi docs/analisi-traccia-nuova.md e dimmi le differenze.

In chat scrivi solo: il percorso del file, il numero di endpoint e di pagine trovati, e l'elenco dei punti ambigui
con la tua proposta (una riga ciascuno). Poi fermati e aspetta che io approvi le decisioni.
Dopo la mia approvazione: scrivi le decisioni in docs/analisi-traccia.md, aggiorna CLAUDE.md
con nome dell'app, ruoli e regole della traccia, e fai il commit "Analisi della traccia".
Chiudi con la riga: "Prossimo comando: /database".
