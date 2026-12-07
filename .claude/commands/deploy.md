---
description: Deployment (facoltativo, punti in più) – solo quando tutto il resto funziona ed è committato
---
Deployment dell'applicazione. Leggi CLAUDE.md, traccia-esame.md (sezione sul deployment), README.md,
docker-compose.yml, api/package.json e come il backend legge la configurazione (.env.example).

Prima controlla che sia il momento giusto: tutte le modifiche committate e pushate, e i checkpoint delle fasi 3, 4 e 5
superati. Se non è così, dimmelo e fermati: il deployment si fa solo se avanza tempo.

PASSO A – il piano. Se CLAUDE.md o il README indicano già un servizio scelto e provato, usa quello.
Altrimenti proponimi 2-3 servizi gratuiti adatti a Node + PostgreSQL, con pro e contro e il tempo stimato,
e fermati ad aspettare la mia scelta. Ricorda il vincolo della traccia: l'indirizzo pubblico deve contenere
nome e cognome dello studente (chiedimeli se non li trovi).

PASSO B – dopo la mia scelta, elencami prima tutto quello che farai (account da creare, variabili d'ambiente,
comandi). Le operazioni sul mio account esterno (login, creazione del servizio, segreti) le faccio io:
dimmi esattamente cosa cliccare o lanciare. Poi:
1. adatta il progetto solo dove serve (porta da variabile d'ambiente, connessione al database con SSL se richiesta,
   comando di avvio), con un commit;
2. crea lo schema e i dati di prova nel database online;
3. imposta le variabili d'ambiente (DATABASE_URL, JWT_SECRET nuovo e diverso da quello locale, JWT_EXPIRES_IN);
4. verifica online: rotta di salute, login con un utente di prova, una pagina del frontend;
5. scrivi nel README l'indirizzo pubblico e come è stato fatto il deployment, poi commit e push.
Chiudi con la riga: "Hai finito. Per prepararti all'orale: /orale".
