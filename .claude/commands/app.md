---
description: Mappa dell'esame: fasi numerate da 0, cosa è fatto e qual è il comando successivo
argument-hint: [numero fase, es. 4]
---
Sei nella guida dell'esame. Argomento: "$ARGUMENTS".

Non scrivere codice e non lanciare altri comandi. Usa solo lettura: `ls`, `git log --oneline -15`, `git status --short`, `date`.

**Fasi (la numerazione è questa, da usare in tutto il progetto):**

| N | Fase | Comando | Cosa fa |
|---|---|---|---|
| 0 | Scheletro | `/clona nome [zip\|git]` | prende lo scheletro, primo commit, repository nuovo (è nel PC, non si lancia dallo scheletro: qui solo la descrizione) |
| 1 | Avvio | `/avvio` | Node, Docker, `.env`, `npm install`, rotta di salute |
| 2 | Analisi | `/analisi` | legge la traccia, scrive `docs/analisi-traccia.md`, propone le decisioni |
| 3 | Database | `/database`, poi `/checkpoint 3` | tabelle, schema, seed, query di verifica, login |
| 4 | API | `/piano api`, poi `/endpoint METODO /api/...` per ogni endpoint, poi `/avanzato`, poi `/checkpoint 4` | scrive `docs/endpoint.md`, un endpoint alla volta, requisito avanzato |
| 5 | Frontend | `/piano frontend`, poi `/frontend-base`, poi `/pagina nome` per ogni pagina, poi `/grafica` (facoltativo), poi `/checkpoint 5` | scrive `docs/frontend.md`, base comune, una pagina alla volta |
| 6 | Sicurezza | `/sicurezza` | controllo di API e frontend, solo le correzioni approvate |
| 7 | Chiusura | `/consegna`, poi `/checkpoint 7` | prova finale, README, pulizia, commit "Consegna", push |
| 8 | Facoltativo | `/deploy`, `/orale` | deployment solo se resta tempo e tutto è pushato; preparazione all'orale |

**Stato: controlla i file e i commit e dichiara per ogni fase "fatta", "in corso" o "da fare".** Segni da usare:
- 0: esiste `.git` nella cartella e `git log --oneline` ha un solo commit "Punto di partenza" (se no, è già fatta o non applicabile: scrivilo);
- 1: esistono `api/node_modules` e `api/.env`;
- 2: esiste `docs/analisi-traccia.md`;
- 3: esistono `db/schema.sql`, `db/seed.sql` e `db/query-verifica.sql`;
- 4: esiste `docs/endpoint.md`; conta le righe con "fatto" (o la stessa parola che usa il file) e dì quante ne mancano;
- 5: esiste `docs/frontend.md`, e la cartella `frontend/` ha più di una pagina;
- 6 e 7: controlla il `git log` per "Sicurezza" o "Consegna" nei messaggi di commit.
Se un segno non basta per decidere, dillo: "probabilmente fatta, controlla X".

**Con un argomento (`$ARGUMENTS` è un numero):** mostra solo quella fase: cosa contiene, cosa è già fatto, e il comando da lanciare.

**Senza argomento:** rispondi con una tabella breve (fase, stato) e, sotto, il prossimo passo. Massimo 15 righe. Poi l'ora (`date`) e, se la fase in corso ha un checkpoint, ricordalo.

Chiudi sempre con una riga: **Prossimo comando: ...**, con il comando da copiare.
