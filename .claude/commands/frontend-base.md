---
description: Crea la base comune del frontend (static, login, registrazione, api.js, menu.js, css), se manca
---
Modalità esame: scrivi tu il codice, senza chiedermi di scriverlo pezzo per pezzo.

Prima leggi CLAUDE.md, traccia-esame.md (requisiti della UI), docs/frontend.md (se esiste), docs/endpoint.md,
le rotte di registrazione e login in api/server.js e la cartella frontend/ (se esiste).
Se la base esiste già (login, registrazione, api.js, menu.js, css comune), non rifarla:
dimmi cosa c'è, cosa manca rispetto all'elenco qui sotto, e fermati.

PRIMA I NOMI (docs/metodo/regole-stile-codice.md, sezione "I nomi li scegliamo insieme"): se devi creare file,
mostrami la tabella dei nomi nuovi che userai (funzioni di api.js e menu.js, chiavi del localStorage, variabili,
id e classi dell'HTML; i nomi dei file elencati qui sotto restano questi), con le colonne
# | Cosa è | Proposta | Alternative (2) | Perché la proposta. Niente parole fisse (HTML, CSS, JavaScript, DOM, fetch).
Poi FERMATI e aspetta la mia scelta: "ok" = tutte le proposte, oppure riga per riga (es. "1b, 2 ok, 3: nomeMio").

Crea la base comune del frontend in HTML + CSS + JavaScript puro (niente framework, niente build):
1. in api/server.js: express.static che serve la cartella frontend/, in modo che pagine e API abbiano
   lo stesso indirizzo (niente CORS); la pagina iniziale è il login;
2. frontend/css/stile.css: stile comune, chiaro e responsive (menu che va a capo o si comprime sul telefono);
3. frontend/js/api.js: una funzione per chiamare l'API con fetch, che mette il token nell'header Authorization,
   legge il JSON, sul 401 cancella il token e torna al login, e negli altri errori lancia il messaggio "errore"
   dell'API; funzioni per salvare, leggere e cancellare token e utente (localStorage);
4. frontend/js/menu.js: il menu uguale in tutte le pagine, con le voci in base al ruolo, il nome dell'utente
   e il logout; una funzione che all'apertura di una pagina controlla login e ruolo e altrimenti rimanda al login;
5. frontend/login.html e frontend/registrazione.html funzionanti, con i messaggi di errore dell'API;
6. una pagina iniziale protetta (es. home.html) che saluta l'utente e mostra il menu.
Usa textContent e createElement, mai innerHTML con dati che arrivano dall'API.
Scrivi il JavaScript in stile esplicito, come in docs/metodo/regole-stile-codice.md (niente ??, ?., ternari,
destrutturazione, ... , funzioni freccia, ${...} nelle stringhe).

Poi:
1. `node --check` su ogni file js;
2. avvia un'istanza temporanea con PORT=3001 e verifica che le pagine vengano servite e il login risponda; poi chiudila;
3. dimmi cosa provare nel browser (http://localhost:3000 col mio server) e con quali utenti di prova;
4. aggiorna docs/frontend.md (se esiste) e il README (come si apre il frontend);
5. aggiungi una voce in docs/diario-scelte.md (perché HTML + CSS + JavaScript puro, perché express.static,
   perché il token in localStorage e con quali rischi, nomi scelti con le alternative scartate);
6. spiegami la struttura in massimo 10 righe;
7. fai il commit "Base del frontend".

Chiudi con la riga "Prossimo comando: /pagina ...", con la prima pagina da fare secondo docs/frontend.md.
Anche quando ti fermi perché la base esiste già, chiudi con la stessa riga.
