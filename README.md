# Academy aziendale

Piattaforma interna per gestire i percorsi formativi dei dipendenti (esame di Stato ITS, traccia in `traccia-esame.md`).

**Online:** https://academy-andrea-pavan.andreapavan.tech (utenti di prova più sotto).

- I **Referenti Academy** gestiscono il catalogo dei corsi, li assegnano ai dipendenti con una scadenza, modificano o annullano le assegnazioni e consultano le statistiche di completamento per mese e categoria.
- I **Dipendenti** vedono solo i corsi assegnati a sé, li filtrano per stato, categoria e scadenza, ne aprono il dettaglio e li segnano come completati.

Stati di un'assegnazione: **Assegnato**, **Completato**, **Scaduto** (calcolato: Assegnato con la scadenza già passata), **Annullato**.

## Punto di partenza

Il progetto parte da uno **scheletro preparato prima dell'esame** dallo studente, che non dipende dalla traccia:
- Docker con PostgreSQL e pgAdmin;
- API Express con log delle chiamate, registrazione, login con JWT, controllo dei ruoli, `/utenti/me` e rotta di salute;
- la base del frontend: login, registrazione, menu in base al ruolo, chiamate all'API con il token, stile comune con tema chiaro/scuro (pulsante nel menu, colori solo come variabili di `stile.css`);
- comandi personalizzati di Claude Code (`.claude/commands/`) e il metodo di lavoro (`docs/metodo/`).

Tutto il resto (modello dei dati, endpoint, pagine, requisito avanzato) è stato fatto durante l'esame: lo mostrano i commit dopo il primo, "Punto di partenza".

## Tecnologie e perché

| Parte | Tecnologia | Perché |
|---|---|---|
| Database | **PostgreSQL 17** in Docker, con **pgAdmin** | relazionale, con vincoli (`CHECK`, `UNIQUE`, chiavi esterne `ON DELETE RESTRICT`) che fanno da ultima difesa; Docker avvia database e pgAdmin con un comando, uguale su ogni computer |
| Backend | **Node.js 24** + **Express 5** (moduli ESM), libreria `pg` | API REST semplice e leggibile; Express 5 passa da solo gli errori delle funzioni `async` al gestore centrale |
| Autenticazione | **JWT** (`jsonwebtoken`, HS256, scadenza 1 h) e **bcryptjs** (costo 12) | token senza stato nell'header `Authorization: Bearer`; password salvate solo come hash |
| Frontend | **HTML + CSS + JavaScript puro** (CSR), servito da Express | nessun framework da installare né da compilare; stessa origine dell'API, quindi niente CORS |
| Test dell'API | **REST Client** per VS Code (`api/mock/mock.http`) | le richieste di prova stanno in un file di testo nel repository |

## Requisiti

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Node.js 24
- VS Code con l'estensione REST Client (`humao.rest-client`)
- un browser recente (Chrome o Edge: il filtro mese delle statistiche usa `<input type="month">`)

## Avvio

**1. Database** (dalla cartella del progetto):

```bash
docker compose up -d
```

Crea il database `esame` ed esegue `db/schema.sql` e `db/seed.sql` (solo la prima volta, quando il volume è vuoto). pgAdmin è su http://localhost:5050, con il server "esame (Docker)" già configurato. Per ripartire dai dati di prova: `docker compose down -v`, poi `docker compose up -d`.

**2. Backend:**

```bash
cd api
cp .env.example .env     # poi metti in JWT_SECRET almeno 32 caratteri casuali (il comando per generarli è nel file)
npm install
npm run dev              # API su http://localhost:3000
```

Prova: `GET http://localhost:3000/api/salute` risponde `{"database":"raggiungibile"}`.

**3. Frontend:** non serve avviarlo a parte, lo serve Express. Apri **http://localhost:3000**: si apre il login.

## Utenti di prova

Password di tutti: `Password123!`

| Email | Ruolo | Note |
|---|---|---|
| `referente.laura@azienda.it` | Referente | Laura Bianchi: gestisce corsi, assegnazioni e statistiche |
| `referente.marco@azienda.it` | Referente | Marco Ferri: secondo referente |
| `dipendente.giulia@azienda.it` | Dipendente | Giulia Rossi: 6 assegnazioni (2 completate, 1 scaduta, 2 da fare, 1 annullata) |
| `dipendente.luca@azienda.it` | Dipendente | Luca Verdi: 6 assegnazioni (4 completate, 1 scaduta, 1 da fare), una su un corso ora non attivo |
| `dipendente.sara@azienda.it` | Dipendente | Sara Conti: 6 assegnazioni, una completata dopo la scadenza, 2 annullate |
| `dipendente.paolo@azienda.it` | Dipendente | Paolo Esposito: nessuna assegnazione (elenchi vuoti) |

Chi si registra da `registrazione.html` diventa sempre Dipendente: i Referenti esistono solo nei dati di prova.

## Test dell'API

Strumento: **REST Client** per VS Code. Apri `api/mock/mock.http`: le variabili sono in testa al file. Fai prima la richiesta di login di un utente (il token viene ripreso dalle richieste successive), poi clicca "Send Request" sopra ogni richiesta. Per ogni endpoint ci sono il caso riuscito e i casi di errore (400, 401, 403, 404, 409).

L'elenco completo degli endpoint, con input, risposte ed errori, è in `docs/endpoint.md`. La checklist dei casi d'uso provati nel browser e dal backend è in `docs/prova-finale.md`.

## Endpoint

| Metodo | Percorso | Chi |
|---|---|---|
| GET | `/api/salute` | tutti (senza token) |
| POST | `/api/utenti/register`, `/api/utenti/login` | tutti (senza token) |
| GET | `/api/utenti/me` | utente collegato |
| GET | `/api/utenti/dipendenti` | Referente |
| GET, POST | `/api/corsi` (filtri `categoria`, `attivo`) | Referente |
| GET, PUT, DELETE | `/api/corsi/:id` (DELETE: 409 se ha assegnazioni) | Referente |
| PUT | `/api/corsi/:id/disattiva` | Referente |
| GET | `/api/assegnazioni-corsi` (filtri `stato`, `categoria`, `corso_id`, `scadenza_entro`, `dipendente_id`) | Dipendente (solo le sue), Referente (tutte) |
| GET | `/api/assegnazioni-corsi/:id` | Dipendente (solo la sua, altrimenti 403), Referente |
| POST | `/api/assegnazioni-corsi` (409 se il corso non è attivo) | Referente |
| PUT | `/api/assegnazioni-corsi/:id` (solo se Assegnata o Scaduta) | Referente |
| PUT | `/api/assegnazioni-corsi/:id/completa` | Dipendente (solo la sua) |
| PUT | `/api/assegnazioni-corsi/:id/annulla` | Referente |
| GET | `/api/statistiche/academy` (filtri `mese`, `categoria`, `dipendente_id`) | Referente |

## Pagine

| Ruolo | Pagine |
|---|---|
| ospite | `login.html` (pagina iniziale), `registrazione.html` |
| Dipendente | `dashboard-dipendente.html` (le mie scadenze), `miei-corsi.html` (filtri stato, categoria, scadenza; "Completa"), `dettaglio-corso.html` ("Segna come completato") |
| Referente | `dashboard-referente.html`, `corsi.html` (filtri categoria e attivo; Disattiva, Elimina), `corso-form.html` (nuovo e modifica), `assegnazioni.html` (filtri dipendente, corso, categoria, stato; Modifica, Annulla), `assegnazione-form.html` (nuova e modifica), `dipendenti.html`, `statistiche.html` |

Ogni pagina controlla login e ruolo all'apertura (chi non ha il ruolo giusto torna alla sua dashboard); il controllo vero lo fa comunque l'API (401 e 403). I pulsanti compaiono solo quando l'azione è permessa (es. "Completa", "Modifica" e "Annulla" solo su Assegnato e Scaduto). Le pagine sono responsive: con la finestra stretta le tabelle diventano schede. C'è il tema chiaro e scuro.

## Scelte sui punti ambigui

Le decisioni sono state approvate durante l'analisi (elenco completo e motivi in `docs/analisi-traccia.md`, sezione 8; le scelte di ogni passo in `docs/diario-scelte.md`). Le principali:

- **"Scaduto" è calcolato in lettura**, non salvato: un'assegnazione Assegnata con la scadenza passata viene mostrata e filtrata come Scaduta. È sempre giusto, senza processi notturni che aggiornino le righe.
- **Registrazione pubblica che crea solo Dipendenti:** il ruolo non arriva mai dal client; i Referenti sono nei dati di prova.
- **Categoria come testo del corso**, senza tabella né endpoint a parte: le tendine si riempiono con le categorie dei dati già caricati.
- **Assegnazioni: annullare, non eliminare** (`PUT /annulla`, niente `DELETE`): lo storico resta per le statistiche.
- **Corsi: eliminare solo se senza assegnazioni** (409, più `ON DELETE RESTRICT`); disattivare sempre; si riattiva dalla modifica.
- **Un corso non attivo** non si propone per le nuove assegnazioni (`POST` → 409, e fuori dalla tendina); in modifica il corso attuale resta valido anche se nel frattempo è stato disattivato.
- **Completamento:** solo da Assegnato o Scaduto (anche in ritardo); la data la mette il server (oggi); 409 se oggi è prima della data di assegnazione.
- **Modifica di un'assegnazione:** corso, dipendente e date, solo se Assegnata o Scaduta; lo stato cambia solo con "completa" e "annulla".
- **Il Dipendente non vede il catalogo:** vede i dati del corso solo dentro le sue assegnazioni. Un `dipendente_id` mandato da lui nella query viene ignorato.
- **Data di assegnazione facoltativa** nel nuovo (vale oggi); scadenza obbligatoria e non precedente.
- **Durata in ore intera** e maggiore di zero. **Logout** solo nel frontend (si cancella il token): il JWT è senza stato e la traccia non lo richiede.
- **Nessun controllo sui doppioni** (stesso corso allo stesso dipendente due volte): la traccia non lo chiede.

## Requisito avanzato: statistiche

`GET /api/statistiche/academy` (solo Referente) e la pagina `statistiche.html` mostrano, **per mese e categoria**, il numero di assegnazioni, il numero di completamenti e la percentuale di completamento, con i filtri **mese** (`AAAA-MM`), **categoria** e **dipendente**. Risposta nel formato dell'esempio della traccia (`mese`, `categoria`, `numeroAssegnazioni`, `numeroCompletamenti`, `percentualeCompletamento`).

Regole di conteggio (decise con `/avanzato`, `docs/analisi-traccia.md` sezione 7; query spiegata in `docs/spiegazioni/requisito-avanzato.md`):
- il **mese** è quello della data di assegnazione: ogni assegnazione cade in un mese solo, e la percentuale non supera mai il 100%;
- le **annullate** non si contano; le **scadute** contano come assegnate e non completate;
- percentuale = completati / assegnati × 100, con 2 decimali, come numero (es. `66.67`, mostrato come "66,67%");
- un gruppo senza assegnazioni non compare; nessun dato → `[]` e la pagina scrive "Nessun dato con questi filtri.";
- **nessun grafico**: la traccia lo indica come facoltativo, i dati sono in tabella.

Esempio con i dati di prova: `?mese=2026-09&categoria=Sicurezza` → 3 assegnazioni, 2 completamenti, 66.67.

## Sicurezza

- Password solo come hash bcrypt; mai in risposte, log o token. Il token contiene solo id e ruolo.
- Query sempre parametrizzate (`$1, $2...`), colonne scritte una per una (mai `SELECT *`).
- Ogni rotta, tranne salute, registrazione e login, richiede il token; ruolo e id si leggono sempre dal token.
- Le regole della traccia sono controllate nel backend (403 per le risorse altrui e per il ruolo sbagliato, 409 per gli stati che non lo permettono), non solo nascondendo i pulsanti.
- Validazione di ogni input con 400; i vincoli del database fanno da ultima barriera. Errori generici al client (mai i dettagli di PostgreSQL).
- Segreto JWT solo in `api/.env`, che non è nel repository; token con scadenza e algoritmo fissato.
- Nel frontend nessun `innerHTML` con dati dell'API (sempre `textContent`); il token si cancella al logout e quando l'API risponde 401.

Controllo completo, con le prove e i limiti noti: `docs/controllo-sicurezza.md`.

## Deployment

Indirizzo pubblico: **https://academy-andrea-pavan.andreapavan.tech** (frontend e API, es. `/api/salute`). Con gli utenti di prova qui sopra; le richieste di `api/mock/mock.http` funzionano cambiando `@baseUrl` in `https://academy-andrea-pavan.andreapavan.tech/api`.

Come è fatto:
- **VPS Ubuntu** con Docker; la cartella dell'app è `/opt/academy-andrea-pavan`.
- `docker-compose.prod.yml`: PostgreSQL 17 (nessuna porta pubblicata) e l'API costruita da `api/Dockerfile` (`node:24-alpine`, `npm ci --omit=dev`, utente non root), raggiungibile solo dal server su `127.0.0.1:3200`. Al primo avvio PostgreSQL esegue `db/schema.sql` e `db/seed.sql`.
- **nginx** del server inoltra il sottodominio alla porta 3200; **HTTPS** con certificato Let's Encrypt (certbot), da HTTP si viene reindirizzati a HTTPS. Record DNS su Cloudflare.
- Segreti solo nel file `.env` del server (permessi 600, modello in `deploy/.env.example`), generati lì: password del database e `JWT_SECRET` diversi da quelli locali.

Per aggiornare dopo una modifica, dalla cartella del progetto:

```bash
tar czf - --exclude=node_modules --exclude=.env docker-compose.prod.yml .dockerignore api db frontend deploy | ssh root@<IP> "tar xzf - -C /opt/academy-andrea-pavan"
ssh root@<IP> "cd /opt/academy-andrea-pavan && docker compose -f docker-compose.prod.yml up -d --build"
```

Il volume del database resta (i dati non si perdono); `down -v` lo cancella e riparte dal seed.

## Struttura

```
.
├── docker-compose.yml         PostgreSQL 17 + pgAdmin 4 (sviluppo)
├── docker-compose.prod.yml    produzione sul VPS: PostgreSQL + API (vedi Deployment)
├── deploy/.env.example        modello dei segreti di produzione
├── traccia-esame.md           la traccia (PDF originale in docs/traccia-originale.pdf)
├── CLAUDE.md                  regole di lavoro per Claude Code
├── .claude/commands/          comandi personalizzati (/avvio, /analisi, /database, /endpoint, /pagina, ...)
├── api/
│   ├── server.js              API Express: middleware (log, autentica, soloReferenti, soloDipendenti), tutte le rotte
│   ├── package.json
│   ├── Dockerfile             immagine dell'API per la produzione
│   ├── .env.example           da copiare in .env
│   └── mock/mock.http         richieste di prova per REST Client
├── db/
│   ├── schema.sql             tabelle utenti, corsi, assegnazioni_corsi (spiegate in docs/modello-dati.md)
│   ├── seed.sql               dati di prova: 6 utenti, 8 corsi, 18 assegnazioni
│   ├── query-verifica.sql     query provate in pgAdmin prima di portarle nell'API, e prove dei vincoli
│   └── pgadmin/servers.json   connessione al database già configurata in pgAdmin
├── frontend/                  HTML + CSS + JavaScript puro, servito da Express (http://localhost:3000)
│   ├── *.html                 12 pagine (login, registrazione, 3 del Dipendente, 7 del Referente)
│   ├── css/stile.css          stile comune e responsive, tema chiaro e scuro (colori come variabili)
│   └── js/                    api.js (chiamate con il token, sessione, date), menu.js (menu per ruolo e
│                              funzioni comuni), completa.js (completamento, comune a due pagine), un file per pagina
└── docs/                      indice in docs/README.md
    ├── analisi-traccia.md     analisi: modello, ruoli, endpoint, pagine, punti ambigui, requisito avanzato
    ├── endpoint.md            gli endpoint uno per uno
    ├── frontend.md            le pagine una per una
    ├── modello-dati.md        tabelle e relazioni
    ├── diario-scelte.md       le scelte di ogni passo, con le alternative scartate
    ├── controllo-sicurezza.md controllo di sicurezza
    ├── prova-finale.md        checklist dei casi d'uso
    ├── spiegazioni/           da dove arriva l'input, perché ruoli e codici, la query delle statistiche
    └── metodo/                come svolgere l'esame con Claude Code: fasi, tempi, comandi
```

## Stato del progetto

| Parte | Stato |
|---|---|
| Database: `utenti`, `corsi`, `assegnazioni_corsi`, vincoli, dati di prova, query di verifica | ✅ |
| Endpoint della traccia: 17 su 17, più `/api/salute` (elenco in `docs/endpoint.md`) | ✅ |
| Requisito avanzato: `GET /api/statistiche/academy` e pagina `statistiche.html` (senza grafico) | ✅ |
| Frontend: 12 pagine su 12 (elenco in `docs/frontend.md`), menu per ruolo, responsive, tema chiaro/scuro | ✅ |
| Controllo di sicurezza (`docs/controllo-sicurezza.md`) | ✅ |
| Prova finale dei casi d'uso (`docs/prova-finale.md`) | ✅ |
| Deployment: https://academy-andrea-pavan.andreapavan.tech (VPS, Docker, nginx, HTTPS) | ✅ |
