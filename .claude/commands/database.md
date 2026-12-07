---
description: Fase 3 – tabelle e relazioni, schema e seed, query di verifica, login adattato e test con REST Client
---
Fase 3: il database. Prima leggi CLAUDE.md, traccia-esame.md (sezione sul modello dei dati e sui ruoli),
docs/analisi-traccia.md, db/schema.sql, db/seed.sql, docker-compose.yml e le rotte di registrazione e login in api/server.js.

Se db/schema.sql contiene già le tabelle della traccia, NON riscriverlo: confrontalo con la traccia,
dimmi cosa manca o è diverso e fermati.

PASSO A – tabelle e relazioni (nessun file .sql ancora). Scrivi docs/modello-dati.md con:
- le tabelle, e per ognuna: colonne, tipi, PRIMARY KEY (GENERATED ALWAYS AS IDENTITY), NOT NULL, DEFAULT;
- le relazioni: per ogni FOREIGN KEY, da quale tabella a quale, la cardinalità (1:N, N:N...) detta a parole
  (es. "un utente fa molte richieste, ogni richiesta è di un solo utente") e l'ON DELETE scelto, con il motivo;
- UNIQUE e CHECK per le regole che il database può garantire (stati ammessi scritti esattamente come nella traccia,
  date coerenti, campi non vuoti, coerenza tra stato e campi collegati);
- un diagramma ER in Mermaid;
- per ogni scelta non scritta nella traccia, il motivo;
- la tabella dei nomi (docs/metodo/regole-stile-codice.md, sezione "I nomi li scegliamo insieme") per tabelle,
  colonne e vincoli: # | Cosa è | Proposta | Alternative (2) | Perché la proposta; in snake_case, tabelle al plurale;
  le parole fisse di SQL e di PostgreSQL non si propongono.
Niente CREATE INDEX. In chat solo il percorso, l'elenco delle tabelle e delle relazioni e la tabella dei nomi.
Poi FERMATI e aspetta il mio ok: "ok" = tutte le proposte, oppure i nomi scelti riga per riga (es. "1b, 2 ok, 3: nome_mio");
in quel caso aggiorna docs/modello-dati.md con i nomi scelti prima di passare al passo B.

PASSO B – schema e dati, dopo il mio ok:
1. scrivi db/schema.sql (dentro BEGIN/COMMIT, commenti brevi per ogni tabella e vincolo),
   adattando la tabella utenti ai campi e ai ruoli della traccia;
2. scrivi db/seed.sql con dati realistici in italiano, sufficienti per TUTTI i casi d'uso:
   almeno 2 utenti per ruolo, un utente senza dati collegati, record in tutti gli stati, i casi limite
   del requisito avanzato (es. periodi a cavallo di due mesi). Password di tutti "Password123!":
   genera davvero l'hash bcrypt (costo 12) con la libreria del progetto, non inventarlo;
3. chiedimi conferma, poi ricrea il database da zero (docker compose down -v e up -d) e controlla nei log
   del container che schema e seed siano eseguiti senza errori.

PASSO C – le query di verifica. Scrivi db/query-verifica.sql, da eseguire anche in pgAdmin, con un commento
prima di ogni query che dice cosa verifica e il risultato atteso:
1. il conteggio delle righe per tabella e per stato;
2. per ogni relazione, una query con JOIN che la percorre (es. ogni richiesta con il nome del suo utente
   e della sua categoria) e una che cerca righe "orfane" (deve dare 0 righe);
3. le query principali di cui avrà bisogno l'API (elenchi, dettaglio, filtri per ruolo e per stato,
   la base del requisito avanzato), con i dati del seed;
4. per ogni CHECK, UNIQUE e FOREIGN KEY, un INSERT o UPDATE che DEVE fallire, dentro BEGIN ... ROLLBACK,
   così il database resta pulito.
Eseguile tu con psql nel container e mostrami una tabella: query → risultato atteso → risultato ottenuto.
Se qualcosa non torna, correggi schema o seed e riparti dal punto 3 del passo B.

PASSO D – registrazione, login e test con REST Client:
1. adatta registrazione, login e /utenti/me alla nuova tabella utenti (il ruolo non arriva mai dal client);
2. aggiorna api/mock/mock.http (variabili tutte in testa): health; registrazione 201, email già usata 409,
   campi mancanti 400; un login con "# @name" e un token per ogni ruolo; password sbagliata 401;
   /utenti/me con token 200 e senza token 401. Ogni richiesta con un commento sulla risposta attesa;
3. esegui le stesse richieste su un'istanza temporanea con PORT=3001 e mostrami la tabella
   richiesta → risposta attesa → risposta ottenuta; poi chiudila e cancella gli utenti di prova creati;
4. dimmi quali richieste di mock.http lanciare io in VS Code (Send Request) per controllare.

PASSO E – chiusura della fase:
1. aggiungi al README la tabella degli utenti di prova (email, ruolo, note);
2. aggiungi in docs/diario-scelte.md le scelte del modello (relazioni, ON DELETE, vincoli: perché e alternativa scartata;
   nomi scelti per tabelle e colonne, con le alternative scartate);
3. fai il commit "Database e autenticazione".
Chiudi con la riga: "Prossimo comando: /checkpoint 3, poi /piano api".
