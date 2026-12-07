---
description: Preparazione all'orale – viaggio di una richiesta, scelte, sicurezza e interrogazione simulata
argument-hint: (facoltativo) storia | viaggio | sicurezza | scelte | interrogazione
---
Preparazione all'orale sul progetto. Leggi CLAUDE.md, README.md, traccia-esame.md, docs/analisi-traccia.md,
docs/diario-scelte.md, docs/endpoint.md, docs/frontend.md (se esistono), db/schema.sql, api/server.js e il frontend,
e la cronologia con `git log --reverse --format="%h %ad %s" --date=short`.
Argomento richiesto: "$ARGUMENTS" (se vuoto, fai le parti 0, 1, 2 e 3 e poi proponimi la 4).

0. STORIA – la storia del progetto in ordine di costruzione, dalla cartella vuota alla consegna: non per comandi
   usati, ma per quello che si è aggiunto via via. Tappe tipiche (salta quelle che non ci sono, aggiungi quelle
   che mancano): strumenti installati (Node, Docker, Git, VS Code, REST Client); cartella, git e repository GitHub;
   Docker con il database (e pgAdmin); schema e dati di prova; server Express, registrazione, login, JWT e ruoli;
   gli endpoint nell'ordine in cui sono stati fatti; il requisito avanzato; il frontend (base comune, poi le pagine);
   controllo di sicurezza e correzioni; grafica; deployment.
   Per ogni tappa: data e commit (dal git log), **cosa** si è aggiunto, **perché** (la decisione presa), e
   **cosa si è scartato**. Scrivila come un racconto in prima persona da dire all'orale ("ho cominciato da...",
   "poi ho aggiunto..."), una tappa per paragrafo, con frasi semplici.
   Se il primo commit è "Punto di partenza" (progetto nato dallo scheletro), la prima tappa racconta cosa c'era già
   nello scheletro (sezione "Punto di partenza" del README) e perché è stato preparato prima dell'esame.
   Non inventare: se una scelta non è scritta nei file o nei commit, scrivi solo cosa è stato fatto.

1. VIAGGIO – il viaggio di una richiesta: scegli il caso d'uso più importante della traccia (es. un responsabile
   che approva) e seguilo passo per passo, indicando file e righe: clic nel browser → fetch con il token →
   middleware di autenticazione e ruolo → controlli → query SQL → risposta JSON → aggiornamento della pagina.
2. SCELTE – le 10 scelte più importanti dal diario e dal codice (modello dei dati, codici di risposta,
   requisito avanzato, frontend), ognuna in una riga: cosa, perché, alternativa scartata.
3. SICUREZZA – la checklist da dire all'orale, e per ogni punto dove si trova nel codice (file e riga):
   password solo come hash bcrypt; query parametrizzate; autenticazione su tutte le rotte tranne registrazione e login;
   ruolo e id presi dal token e mai dal corpo; controlli di proprietà (403) e di stato (409) sul server;
   validazione di ogni input (400) e vincoli nel database; segreto JWT nel .env fuori da git e token con scadenza;
   errori generici verso il client.
4. INTERROGAZIONE – fai il commissario: una domanda alla volta, aspetta la mia risposta, poi correggila
   (cosa era giusto, cosa mancava, la risposta migliore in 3 righe) e passa alla successiva. Alterna domande
   su database, API, sicurezza, frontend e scelte. Fermati dopo 10 domande o quando te lo dico, e dimmi
   su quali argomenti devo ripassare.

Scrivi le parti 0, 1, 2 e 3 in docs/orale.md, in quest'ordine, con la storia in cima (le aggiorni se il file esiste già) e in chat dammi solo il percorso
e 2-3 righe di sintesi. La parte 4 si fa in chat.
