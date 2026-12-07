---
description: Requisito avanzato (es. statistiche): prima le decisioni con pro e contro, poi l'endpoint
---
Requisito avanzato della traccia (vale circa il 20%). Prima leggi CLAUDE.md, traccia-esame.md (sezione del requisito
avanzato), docs/analisi-traccia.md, docs/modello-dati.md (se esiste), db/schema.sql e db/seed.sql.

PASSO A – le decisioni (nessun codice). Elencami le decisioni da prendere, per esempio:
come si contano le quantità (es. giorni di calendario o lavorativi), i casi limite (es. periodi a cavallo di due mesi
o di due anni), quali stati contano, formato e validazione dei filtri, ordinamento, cosa restituire quando non ci sono dati.
Per ognuna: due o tre alternative con pro e contro, la tua proposta, e un esempio con i dati del seed.
Nella stessa risposta, la tabella dei nomi nuovi (docs/metodo/regole-stile-codice.md, sezione "I nomi li scegliamo insieme"):
percorso dell'endpoint, nomi dei filtri nella query string, funzioni, variabili, campi del JSON di risposta, con le colonne
# | Cosa è | Proposta | Alternative (2) | Perché la proposta. I nomi già presenti nel progetto si riusano.
Poi FERMATI e aspetta il mio ok: "ok" = tutte le proposte, oppure decisioni e nomi scelti riga per riga.

PASSO B – dopo il mio ok:
1. scrivi le decisioni in docs/analisi-traccia.md e in docs/diario-scelte.md (perché, alternative scartate,
   nomi scelti con le alternative scartate);
2. aggiungi l'endpoint a docs/endpoint.md se non c'è;
3. implementalo seguendo le stesse regole e gli stessi passi del comando /endpoint, stile esplicito compreso
   (docs/metodo/regole-stile-codice.md: la WHERE costruita a pezzi si unisce con il +, non con ${...})
   (codice, mock.http con e senza filtri, filtri sbagliati 400, ruolo non ammesso 403, prove su PORT=3001,
   tabella dei casi, README, spiegazione breve, commit);
4. calcola a mano almeno due risultati attesi dai dati del seed e confrontali con la risposta dell'endpoint;
5. spiega la query SQL passo per passo in docs/spiegazioni/requisito-avanzato.md.

Chiudi con la riga "Prossimo comando: ...": `/checkpoint 4` se in docs/endpoint.md sono tutti fatti,
altrimenti il prossimo `/endpoint METODO /api/...` ancora da fare.
