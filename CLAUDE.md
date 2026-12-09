# CLAUDE.md

Progetto d'esame (esame di Stato ITS) nato dallo **scheletro**: la traccia è in `traccia-esame.md` (PDF originale in `docs/traccia-originale.pdf`), l'analisi approvata in `docs/analisi-traccia.md`.
Rispondi sempre in **italiano**.

## L'app della traccia: Academy aziendale

Piattaforma interna per i percorsi formativi dei dipendenti. Nome nel frontend (`NOME_APP`): **Academy aziendale**.

- **Regola generale:** si rispetta la traccia **alla lettera**. Non si aggiunge nulla che non chieda (nemmeno come miglioria) e non si toglie nulla di ciò che chiede.
- **Ruoli** (colonna `utenti.ruolo`): `'Dipendente'` (default, è il ruolo di chi si registra) e `'Referente'` (nelle pagine "Referente Academy", esiste solo nel seed). Middleware: `soloReferenti` (c'è già, era `soloResponsabili` dello scheletro) e `soloDipendenti` (c'è, copiato da `soloReferenti` per `/completa`).
- **Tabelle:** `utenti`, `corsi` (titolo, descrizione, categoria come testo, durata_ore intero > 0, obbligatorio, attivo), `assegnazioni_corsi` (corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento).
- **Stati dell'assegnazione:** `Assegnato`, `Completato`, `Scaduto`, `Annullato`. Nel database si scrivono solo Assegnato, Completato e Annullato; **Scaduto si calcola in lettura** (Assegnato con `data_scadenza` < oggi).
- **Regole della traccia (sempre nel backend, non solo nel frontend):**
  - Dipendente: vede e completa **solo le proprie** assegnazioni (elenco filtrato con l'id del token; dettaglio o completamento di un'altra → 403; il filtro `dipendente_id` mandato da lui si ignora). Non vede il catalogo corsi.
  - Referente: unico che gestisce i corsi, vede l'elenco dei dipendenti, vede tutte le assegnazioni, le crea, modifica e annulla, vede le statistiche.
  - Corso non attivo → non usabile per nuove assegnazioni (`POST` → 409, e fuori dalle tendine). Corso con assegnazioni → non eliminabile (409, più `ON DELETE RESTRICT`).
  - Completa: solo da Assegnato o Scaduto; `data_completamento` = oggi messa dal server; 409 se oggi è prima della data di assegnazione.
  - Modifica (`PUT`) e annulla: solo da Assegnato o Scaduto (409 altrimenti). Lo stato cambia solo con `/completa` e `/annulla`.
  - Nessun `DELETE` sulle assegnazioni, nessun endpoint per le categorie, nessun controllo sui doppioni, nessun endpoint di logout.
- **Validazioni della traccia:** email obbligatoria e unica, password non vuota, titolo e categoria obbligatori, durata > 0, corso e dipendente obbligatori ed esistenti, scadenza ≥ assegnazione, completamento ≥ assegnazione, stato tra quelli previsti.
- **Requisito avanzato:** `GET /api/statistiche/academy` (solo Referente), per mese e categoria: assegnazioni, completamenti, percentuale; filtri `mese`, `categoria`, `dipendente_id`. Le decisioni si prendono con `/avanzato`.

Prima di modificare qualcosa leggi `traccia-esame.md`, `docs/analisi-traccia.md` (se c'è), `docs/endpoint.md` (se c'è), `README.md`, `api/server.js`, `db/schema.sql` e `db/seed.sql`.
Il metodo d'esame (fasi, tempi, prompt, checklist) è in `docs/metodo/dispensa-esame-con-claude.md`; i comandi personalizzati sono in `.claude/commands/` e spiegati in `docs/metodo/comandi-personalizzati.md`.

## Struttura

- `docker-compose.yml`: `postgres:17` (container `esame-postgres`, porta 5432) e `pgadmin4:9` (container `esame-pgadmin`, http://localhost:5050, senza login, server "esame (Docker)" già configurato da `db/pgadmin/servers.json`).
  - Database `esame`, utente `utente_app`. I dati stanno nel volume Docker `pgdata`.
  - `db/schema.sql` (montato come `01_schema.sql`) e `db/seed.sql` (`02_seed.sql`) vengono eseguiti solo quando il volume è vuoto. Per ripartire da zero: `docker compose down -v`, poi `docker compose up -d`.
  - `db/query-verifica.sql`: le query provate in pgAdmin con valori fissi, prima di portarle nell'API.
- `api/`: Express 5 in ESM, Node 24, con `pg`, `bcryptjs` (costo 12) e `jsonwebtoken`. Si avvia con `cd api`, poi `npm run dev` (porta 3000).
  - `api/.env` (da `api/.env.example`, mai su git): `DATABASE_URL`, `PORT`, `JWT_SECRET` (minimo 32 caratteri, altrimenti il server non parte), `JWT_EXPIRES_IN=1h`.
  - `api/mock/mock.http`: richieste per REST Client (`humao.rest-client`); variabili tutte in testa, niente righe tra il corpo di una richiesta e il `###` successivo.
- `docs/`: indice in `docs/README.md`. In radice i file che i comandi leggono e scrivono (`analisi-traccia.md`, `endpoint.md`, `diario-scelte.md`, `decisioni-requisito-avanzato.md`); `metodo/` e `spiegazioni/`.
- `frontend/`: base comune già pronta (HTML + CSS + JavaScript puro, servita da Express con `express.static` dopo le rotte `/api`, `/` apre `login.html`): `login.html`, `registrazione.html`, le pagine della traccia (`docs/frontend.md`; `home.html` di esempio tolta), `css/stile.css`, `js/api.js` (`chiamaApi` con il token, ritorno al login sul 401, sessione in `localStorage`), `js/menu.js` (`VOCI_MENU`, `paginaIniziale`, `proteggiPagina`, `creaCella`, `creaPulsante`, `creaEtichettaStato`, `mostraMessaggio`, `creaPulsanteTema`, `riempiCategorie(elenco, tendina)`, `riempiDipendenti(dipendenti, tendina)`, `riempiCorsi(corsi, tendina)` per le tendine). `js/completa.js`: `completaAssegnazione(pulsante, ricarica)`, comune a `miei-corsi` e `dettaglio-corso` (ogni pagina ha il suo `alClicCompleta` che le passa la propria funzione di ricarica). Tema chiaro/scuro: colori come variabili in `:root` e `:root[data-tema='scuro']` di `stile.css` (mai colori fissi nelle regole), pulsante nel menu, scelta ricordata in `localStorage` e applicata da una riga nello `<head>` di ogni pagina, prima del foglio di stile (va messa anche nelle pagine nuove). Da adattare alla traccia: `NOME_APP`, `VOCI_MENU` e `paginaIniziale` in `menu.js`, le classi `stato-...` in `stile.css`. `/frontend-base` la trova e non la rifà; le pagine della traccia si aggiungono con `/pagina`.

## Cosa c'è già nello scheletro (`api/server.js`)

- `logChiamate` (prima di `express.json()`): una riga per chiamata con data, metodo, percorso, stato, durata e utente; mai query string, corpo o header.
- `autentica`: legge `Authorization: Bearer`, verifica il token (solo HS256), imposta `req.utente = { id, ruolo }`; altrimenti 401 ("Token mancante" / "Token scaduto" / "Token non valido").
- `soloReferenti` (nello scheletro si chiamava `soloResponsabili`): dopo `autentica`; 403 se il ruolo non è "Referente". Per ogni altro ruolo si copia e si cambia il nome (es. `soloDipendenti`), senza funzioni che restituiscono funzioni.
- `leggiId(testo)`: intero da 1 a 2147483647, altrimenti `null` (→ 400). `dataValida(testo)`: data esistente `AAAA-MM-GG`.
- `GET /api/salute`, `POST /api/utenti/register` (ruolo mai dal client; email controllata con `lower()` → 409; password 8-72 byte), `POST /api/utenti/login` (`lower(email) = lower($1)`, 401 "Credenziali non valide", payload JWT `{ sub, ruolo }`), `GET /api/utenti/me`.
- 404 "Rotta non trovata" e gestore 500 (registra solo codice e messaggio, mai il `detail` di PostgreSQL).
- Tabella `utenti`: `utente_id`, `nome`, `cognome`, `email`, `password_hash`, `ruolo` (`Dipendente` | `Referente`, default `Dipendente`), `data_creazione`. Altre tabelle: `corsi`, `assegnazioni_corsi` (dettagli in `docs/modello-dati.md`). Seed: Referenti `referente.laura@` e `referente.marco@azienda.it`; Dipendenti `dipendente.giulia@`, `dipendente.luca@`, `dipendente.sara@`, `dipendente.paolo@azienda.it` (Paolo senza assegnazioni); password `Password123!`.

## Regole di lavoro

- Il login risponde subito 401 se l'email non esiste (niente hash fittizio: scelta dell'utente).
- Query sempre parametrizzate, mai `SELECT *`, mai password, hash o token nei log o nelle risposte.
- Validazione server-side di ogni input. Ruolo e id dell'utente si prendono sempre dal token (`req.utente`), mai dal corpo.
- Ordine dei controlli in una rotta: 400 → 404 → 403 → 409.
- Le rotte con un percorso fisso (es. `/me`, `/da-approvare`) vanno dichiarate prima di quelle con parametro (`/:id`).
- Ogni query si prova prima in `db/query-verifica.sql` con valori fissi.
- Quando fai test, non fermare il `npm run dev` dell'utente: usa un'istanza temporanea con `PORT=3001` e poi chiudila. Se crei dati di prova nel database, cancellali alla fine.
- Quando aggiungi endpoint, aggiorna `api/mock/mock.http`, `docs/endpoint.md` e la sezione "Stato del progetto" del `README.md`. Tieni aggiornato anche questo file.
- Se trovi problemi fuori dal compito, segnalali senza correggerli.
- Usa solo ciò che è stato fatto a lezione. Niente `CREATE INDEX` nello schema; va bene che l'app non sia perfetta.
- Frontend: HTML + CSS + JavaScript puro (niente React né altri framework), token in `localStorage`, tolto al logout e sul 401.
- **Stile esplicito, senza scorciatoie di sintassi** (backend e frontend): regole in `docs/metodo/regole-stile-codice.md`. Niente `??`, `?.`, ternari, destrutturazione, `...` (rest e spread), funzioni freccia, funzioni che restituiscono funzioni, `${...}` nelle stringhe, proprietà abbreviate (`{ errore }`). Ogni decisione è un `if`, ogni funzione ha un nome. Prima del commit: `node --check` e il grep indicato in quel file. Il codice già presente nello scheletro è già scritto così: `api/server.js` (`soloReferenti`, da copiare per ogni ruolo, e `leggiCorpo`) e `frontend/js/` (`proteggiPagina(ruoloAmmesso)` con un ruolo solo, oppure `proteggiPagina()` per "basta essere collegati"; `chiamaApi(percorso, opzioni)`; `mostraMessaggio` con il tipo facoltativo controllato da un `if`).
- Non fare commit se l'utente non lo chiede, tranne quando lo prevede un comando personalizzato.

## Come lavorare con l'utente

- **Risposte lunghe in un file.** L'utente legge male l'output del terminale. Sopra le ~15 righe la spiegazione va in un file `docs/*.md`, da aprire con l'anteprima di VS Code; in chat solo il percorso e 2-3 righe di sintesi.
- **Stile delle spiegazioni.** Per ogni elemento (parola chiave, simbolo, funzione, header, codice di stato...) spiegare **cosa significa** e **perché c'è**. Spiegazioni chiare ed elementari, esempi con i dati veri del seed.
- **Modalità esame.** Quando l'utente lancia un comando personalizzato (`/endpoint`, `/pagina`, ecc.), Claude scrive il codice da solo e fa il commit come dice il comando.
- **Tempo.** All'esame le ore sono contate: quando qualcosa si blocca, segnala subito il problema e proponi la strada più semplice che funziona.
