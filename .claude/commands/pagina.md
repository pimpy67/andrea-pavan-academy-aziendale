---
description: Implementa UNA pagina del frontend (HTML + CSS + JavaScript puro), poi commit
argument-hint: nome della pagina (es. elenco-prenotazioni)
---
Modalità esame: scrivi tu il codice, senza chiedermi di scriverlo pezzo per pezzo.

Implementa SOLO la pagina: $ARGUMENTS

Prima leggi CLAUDE.md, la parte della traccia (traccia-esame.md) che riguarda questa pagina, docs/frontend.md
(se esiste), docs/endpoint.md e i file già presenti in frontend/ (in particolare js/api.js e js/menu.js, se ci sono).
Se la pagina non è descritta da nessuna parte o una regola non è chiara, fermati e chiedimelo.

PRIMA I NOMI (docs/metodo/regole-stile-codice.md, sezione "I nomi li scegliamo insieme"): mostrami la tabella
dei nomi nuovi che userai (file, funzioni, variabili, id e classi dell'HTML), con le colonne
# | Cosa è | Proposta | Alternative (2) | Perché la proposta. Solo i nomi nuovi: quelli già presenti nel progetto
si riusano così come sono; niente parole fisse (HTML, CSS, JavaScript, DOM) e niente nomi di funzioni già in api.js e menu.js.
Poi FERMATI e aspetta la mia scelta: "ok" = tutte le proposte, oppure riga per riga (es. "1b, 2 ok, 3: nomeMio").
Se non ci sono nomi nuovi, dillo in una riga e prosegui senza fermarti.

Regole:
- HTML + CSS + JavaScript puro, niente framework: html in frontend/, comportamento in frontend/js/, stile nel css comune;
- parti dalla testa di una pagina che c'è già (es. login.html): stessi `<meta>`, la riga del tema nello `<head>` prima
  del foglio di stile, poi `css/stile.css`, `<nav id="menu">`, e in fondo api.js, menu.js e il js della pagina;
- colori nuovi solo come variabili in stile.css (in `:root` e, se il tema scuro c'è, anche in `:root[data-tema='scuro']`);
- usa le funzioni già presenti per le chiamate all'API (token nell'header, ritorno al login sul 401) e per il menu;
- all'apertura controlla il login e il ruolo: se non è permesso, rimanda al login o alla pagina giusta;
- mostra un indicatore mentre carica e il messaggio "errore" restituito dall'API quando qualcosa va male;
- chiedi conferma prima di eliminare;
- mostra i pulsanti solo quando l'azione è permessa (ruolo e stato della risorsa);
- costruisci il contenuto con textContent e createElement, mai innerHTML con dati che arrivano dall'API;
- responsive: deve funzionare anche con la finestra stretta (telefono);
- aggiungi la pagina al menu, solo per i ruoli che la possono vedere;
- JavaScript in stile esplicito, come in docs/metodo/regole-stile-codice.md: niente ??, ?., ternari, destrutturazione,
  ... (rest e spread), funzioni freccia, ${...} nelle stringhe; ogni decisione è un if, ogni funzione ha un nome.

Poi:
1. `node --check` su ogni file js modificato e il controllo dello stile (il grep di docs/metodo/regole-stile-codice.md);
2. dimmi cosa provare nel browser, con quale utente di prova e cosa mi aspetto di vedere (elenco puntato breve);
3. aggiungi una voce in fondo a docs/diario-scelte.md: pagina, decisioni prese, perché, alternativa scartata,
   nomi scelti (con le alternative scartate);
4. segna la pagina come fatta in docs/frontend.md (se esiste) e aggiorna "Stato del progetto" nel README;
5. spiegami il codice in massimo 10 righe;
6. fai il commit.

Chiudi con la riga "Prossimo comando: ...", scelta guardando la colonna Stato di docs/frontend.md:
la prossima pagina da fare (`/pagina nome`), oppure, se sono tutte fatte, la grafica (`/grafica`, facoltativa) e poi `/sicurezza` e `/checkpoint 5`.
