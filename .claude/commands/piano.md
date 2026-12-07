---
description: Piano di una fase (api o frontend): scrive docs/endpoint.md o docs/frontend.md, senza codice
argument-hint: api | frontend
---
Prepara il piano della fase: $ARGUMENTS. Non scrivere codice.
Prima leggi CLAUDE.md, traccia-esame.md, docs/analisi-traccia.md, docs/modello-dati.md (se esiste) e api/server.js.

Se l'argomento è "api": scrivi (o completa, se esiste già) docs/endpoint.md con la tabella di tutti gli endpoint
della traccia: metodo, percorso, autenticazione, ruoli, input (percorso, query, corpo), risposta OK,
errori (400, 401, 403, 404, 409) e regole di sicurezza, con una colonna Stato (✅ fatto, ⏳ da fare).
Scrivi anche l'ordine di implementazione: prima le letture semplici, poi elenco e dettaglio, poi creazione,
modifica, eliminazione, poi le azioni riservate, il requisito avanzato per ultimo.
Ricorda che le rotte con un percorso fisso vanno dichiarate prima di quelle con :id.

Se l'argomento è "frontend": leggi anche docs/endpoint.md e la cartella frontend/ (se esiste),
e scrivi docs/frontend.md con:
- l'elenco delle pagine, con nome del file, ruolo che la vede, contenuto, chiamate API usate, colonna Stato;
- il menu per ogni ruolo;
- cosa c'è già (login, registrazione, menu, gestione del token) e cosa manca, compresa la base comune
  (se manca, il primo passo è il comando /frontend-base);
- l'ordine di implementazione: prima le pagine dei casi d'uso principali, le statistiche per ultime.

In chat solo il percorso del file e l'ordine proposto, con il comando da lanciare per ogni passo
(es. `/endpoint DELETE /api/...` oppure `/pagina elenco-richieste`). Poi fermati e aspetta il mio ok.
Dopo il mio ok, chiudi con la riga "Prossimo comando: ..." con il primo passo dell'ordine
(per "api" il primo `/endpoint ...`; per "frontend" `/frontend-base` se la base manca, altrimenti la prima `/pagina ...`).
