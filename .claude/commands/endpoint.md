---
description: Implementa UN endpoint (modalità esame): codice, mock.http, prove, diario, spiegazione e commit
argument-hint: METODO /api/percorso  (es. DELETE /api/prenotazioni/:id)
---
Modalità esame: scrivi tu il codice, senza chiedermi di scriverlo pezzo per pezzo.

Implementa SOLO questo endpoint: $ARGUMENTS

Prima leggi CLAUDE.md, la parte della traccia (traccia-esame.md) che riguarda questo endpoint,
docs/analisi-traccia.md (se esiste) e la riga dell'endpoint in docs/endpoint.md.
Se l'endpoint non è in docs/endpoint.md o una regola non è chiara, fermati e chiedimelo prima di scrivere.

PRIMA I NOMI (docs/metodo/regole-stile-codice.md, sezione "I nomi li scegliamo insieme"): mostrami la tabella
dei nomi nuovi che userai (funzioni, variabili, campi del JSON di risposta), con le colonne
# | Cosa è | Proposta | Alternative (2) | Perché la proposta. Solo i nomi nuovi: quelli già presenti nel progetto
si riusano così come sono; niente parole fisse (linguaggio, Node, Express, librerie) e niente req, res, next, app, pool, PORT.
Poi FERMATI e aspetta la mia scelta: "ok" = tutte le proposte, oppure riga per riga (es. "1b, 2 ok, 3: nomeMio").
Se non ci sono nomi nuovi, dillo in una riga e prosegui senza fermarti.

PRIMA LA QUERY (metodo del prof): prima di toccare server.js scrivi la query che servirà all'endpoint
con valori fissi presi dal seed (es. l'id di un utente o di un record vero) in fondo a db/query-verifica.sql
(crealo se non c'è), con un commento che dice a quale endpoint serve e il risultato atteso.
Eseguila con psql nel container del database e mostrami il risultato. Per INSERT, UPDATE e DELETE usa
BEGIN ... ROLLBACK, così il database non cambia. Solo quando il risultato è giusto, portala nella rotta
sostituendo i valori fissi con i segnaposto numerati di PostgreSQL (il simbolo del dollaro seguito da 1, 2...)

Regole per il codice:
- query parametrizzate (segnaposto numerati di PostgreSQL), mai SELECT *, mai password, hash o token nelle risposte e nei log;
- validazione di ogni input (percorso, query string, corpo) con 400 e un messaggio chiaro;
- autenticazione e ruoli con i middleware già presenti (es. autentica, soloResponsabili; per un ruolo nuovo se ne copia uno cambiando nome e ruolo, es. soloResponsabili);
- codici giusti: 400 dati non validi, 401 non autenticato, 403 ruolo o proprietario sbagliato,
  404 risorsa inesistente, 409 conflitto con lo stato attuale della risorsa;
- riusa le funzioni già presenti in server.js (lettura dell'id, validazione delle date, formattazione delle righe...)
  invece di riscriverle;
- le rotte con un percorso fisso vanno dichiarate prima di quelle con un parametro (:id);
- commenti brevi in italiano che spiegano il perché, non il cosa;
- stile esplicito, senza scorciatoie di sintassi, come in docs/metodo/regole-stile-codice.md: niente ??, ?., ternari,
  destrutturazione, ... (rest e spread), funzioni freccia, funzioni che restituiscono funzioni, ${...} nelle stringhe;
  ogni decisione è un if, ogni funzione ha un nome.

Poi, in quest'ordine:
1. `node --check` sul file modificato e il controllo dello stile (il grep di docs/metodo/regole-stile-codice.md);
2. aggiungi in api/mock/mock.http una richiesta per il caso riuscito e una per ogni errore previsto,
   con un commento che dice la risposta attesa (variabili solo in testa al file);
3. prova l'endpoint su un'istanza temporanea con PORT=3001 (non fermare il server già avviato), con tutti i ruoli,
   e mostrami la tabella caso → codice → messaggio. Ogni regola della traccia deve avere almeno una riga;
4. chiudi l'istanza temporanea e riporta il database com'era (cancella o ripristina i dati di prova);
5. segna l'endpoint come fatto in docs/endpoint.md e aggiorna la sezione "Stato del progetto" del README;
6. aggiungi in fondo a docs/diario-scelte.md (crealo se non c'è) una voce: endpoint, decisioni prese,
   perché, alternativa scartata, nomi scelti (con le alternative scartate);
7. spiegami il codice in massimo 10 righe (cosa fa ogni blocco e perché);
8. fai il commit con un messaggio che descrive l'endpoint.

Chiudi con la riga "Prossimo comando: ...", scelta guardando la colonna Stato di docs/endpoint.md:
il prossimo endpoint ancora da fare (`/endpoint METODO /api/...`), oppure `/avanzato` se manca solo il requisito avanzato,
oppure `/checkpoint 4` se sono tutti fatti.
