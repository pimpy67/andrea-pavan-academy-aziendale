---
description: Controllo di sicurezza dell'API e del frontend (si può lanciare in qualsiasi momento)
---
Controllo di sicurezza. Leggi CLAUDE.md, traccia-esame.md (regole di sicurezza), docs/endpoint.md,
api/server.js, db/schema.sql, .gitignore e il frontend (se esiste). Non modificare niente in questa fase.

Per ogni punto rispondi ✅ / ❌ e indica file e riga:
1. le password si salvano solo come hash bcrypt e non compaiono mai in risposte, log o token;
2. tutte le query sono parametrizzate (segnaposto numerati di PostgreSQL): nessun valore del client concatenato nel testo SQL;
3. nessun SELECT *;
4. tutte le rotte tranne registrazione, login e salute hanno l'autenticazione;
5. ruoli e id dell'utente si prendono dal token, mai dal corpo o dalla query string;
6. ogni regola "solo il proprietario" e "solo in un certo stato" della traccia è controllata sul server (403, 409);
7. ogni input (percorso, query string, corpo) è validato con 400; i vincoli del database fanno da ultima barriera;
8. il segreto JWT è nel .env, il .env è in .gitignore e non è mai stato committato (`git log --all -- api/.env`),
   il token ha una scadenza e si verifica con l'algoritmo fissato;
9. le risposte di errore sono generiche (niente messaggi interni di PostgreSQL o stack trace al client);
10. nel frontend: nessun innerHTML con dati dell'API, il token viene tolto al logout e sul 401.

Poi prova su un'istanza temporanea con PORT=3001 almeno: una rotta protetta senza token (401), con un token falso (401),
con il ruolo sbagliato (403) e una risorsa di un altro utente (403). Chiudi l'istanza.

Alla fine: la tabella dei 10 punti e l'elenco dei problemi trovati, dal più grave. Chiedimi quali correggere:
ogni correzione va fatta una alla volta, provata e committata.
Quando le correzioni sono finite, chiudi con la riga "Prossimo comando: ...": `/checkpoint 5` se tutte le pagine
di docs/frontend.md sono fatte, altrimenti `/riprendi` per tornare al passo dove eravamo.
