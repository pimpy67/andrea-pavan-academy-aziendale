---
description: Chiusura – checklist dei casi d'uso, README completo, pulizia, commit "Consegna" e push
---
Chiusura della prova. Prima leggi CLAUDE.md, traccia-esame.md, docs/analisi-traccia.md, docs/endpoint.md,
docs/frontend.md e docs/diario-scelte.md (se esistono).

1. Scrivi docs/prova-finale.md: la checklist di tutti i casi d'uso della traccia da provare nel browser,
   ognuno con l'utente di prova da usare e il risultato atteso. Verifica dal backend (istanza PORT=3001,
   poi chiusa, dati di prova cancellati) quelli che puoi verificare tu e segnali come ✅.
   In chat dimmi solo quanti casi devo provare io e il percorso del file. Aspetta che li provi.
2. Dopo il mio ok, completa il README: descrizione dell'app, tecnologie scelte e perché, come avviare
   (database, backend, frontend), utenti di prova, strumento di test dell'API, scelte sui punti ambigui
   e sul requisito avanzato, struttura delle cartelle, stato del progetto.
3. Cerca nel codice parti inutilizzate, console.log di debug, commenti sbagliati o vecchi:
   elencameli e togli solo quelli che approvo.
   Non togliere mai .claude/commands/ e docs/metodo/: sono dichiarati nella sezione "Punto di partenza"
   del README e restano nella consegna.
4. Controllo di sicurezza finale: query parametrizzate, validazione degli input, ruoli su ogni rotta,
   nessuna password, hash o token nelle risposte e nei log, .env non committato.
5. Fai il commit "Consegna" e il push. Dimmi l'ora e quanto tempo resta.
Chiudi con la riga "Prossimo comando: ...": `/deploy` se restano almeno 45 minuti, altrimenti "hai finito".
