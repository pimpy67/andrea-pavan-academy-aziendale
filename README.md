# App d'esame – scheletro

Scheletro di partenza per l'esame di Stato ITS: un'app web full stack con PostgreSQL, API Express e frontend CSR in HTML + CSS + JavaScript puro.
Contiene solo la parte che non dipende dalla traccia (registrazione, login, token, ruoli). Il resto si aggiunge con i comandi personalizzati di Claude Code.

> **All'esame:** segui il Passo 0 di `docs/metodo/scaletta-esame.md` (ZIP dello scheletro o clone, primo commit, repository nuovo, traccia in `traccia-esame.md`), poi apri Claude Code nella cartella e lancia `/avvio`. Il metodo completo è in `docs/metodo/dispensa-esame-con-claude.md`.

## Punto di partenza

Il progetto parte da uno **scheletro preparato prima dell'esame** dallo studente, che non dipende dalla traccia:
- Docker con PostgreSQL e pgAdmin;
- API Express con log delle chiamate, registrazione, login con JWT, controllo dei ruoli, `/utenti/me` e rotta di salute;
- la base del frontend: login, registrazione, menu in base al ruolo, chiamate all'API con il token, stile comune con tema chiaro/scuro (pulsante nel menu, colori solo come variabili di `stile.css`);
- comandi personalizzati di Claude Code (`.claude/commands/`) e il metodo di lavoro (`docs/metodo/`).

Tutto il resto (modello dei dati, endpoint, pagine, requisito avanzato) è stato fatto durante l'esame: lo mostrano i commit dopo il primo, "Punto di partenza".

## Struttura

```
.
├── docker-compose.yml     PostgreSQL + pgAdmin
├── CLAUDE.md              regole di lavoro per Claude Code
├── .claude/commands/      comandi personalizzati (/avvio, /analisi, /database, /endpoint, /pagina, ...)
├── api/
│   ├── server.js          API Express: log, autentica, soloReferenti, registrazione, login, /utenti/me
│   ├── package.json
│   ├── .env.example       da copiare in .env
│   └── mock/
│       └── mock.http      richieste di prova per l'estensione REST Client
├── db/
│   ├── schema.sql         tabelle utenti, corsi, assegnazioni_corsi (spiegate in docs/modello-dati.md)
│   ├── seed.sql           dati di test: 6 utenti, 8 corsi, 18 assegnazioni
│   ├── query-verifica.sql query provate in pgAdmin prima di portarle nell'API, e prove dei vincoli
│   └── pgadmin/
│       └── servers.json   connessione al database già configurata in pgAdmin
├── frontend/              HTML + CSS + JavaScript puro, servito da Express (http://localhost:3000)
│   ├── login.html         pagina iniziale
│   ├── registrazione.html
│   ├── dashboard-*.html   pagine della traccia (elenco in docs/frontend.md)
│   ├── css/stile.css      stile comune e responsive, tema chiaro e scuro (variabili)
│   └── js/                api.js (chiamate con il token), menu.js (menu per ruolo), un file per pagina
└── docs/                  indice in docs/README.md
    ├── metodo/            come svolgere l'esame con Claude Code: fasi, tempi, comandi
    └── spiegazioni/       da dove arriva l'input, perché ruoli e codici
```

## Requisiti

- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- Node.js 24
- VS Code con l'estensione REST Client (`humao.rest-client`)

## Avvio

```bash
docker compose up -d            # database e pgAdmin (http://localhost:5050)
cd api
cp .env.example .env            # poi metti in JWT_SECRET almeno 32 caratteri casuali
npm install
npm run dev                     # API su http://localhost:3000
```

Prova: `GET http://localhost:3000/api/salute` deve rispondere `{"database":"raggiungibile"}`. Poi apri `api/mock/mock.http` e prova il login.

## Utenti di prova

Password di tutti: `Password123!`

| Email | Ruolo | Note |
|---|---|---|
| `referente.laura@azienda.it` | Referente | Laura Bianchi: gestisce corsi, assegnazioni e statistiche |
| `referente.marco@azienda.it` | Referente | Marco Ferri: secondo referente |
| `dipendente.giulia@azienda.it` | Dipendente | Giulia Rossi: 6 assegnazioni (2 completate, 1 scaduta, 2 da fare, 1 annullata) |
| `dipendente.luca@azienda.it` | Dipendente | Luca Verdi: 6 assegnazioni (4 completate, 1 scaduta, 1 da fare), una su un corso ora non attivo |
| `dipendente.sara@azienda.it` | Dipendente | Sara Conti: 6 assegnazioni, una completata dopo la scadenza, 2 annullate |
| `dipendente.paolo@azienda.it` | Dipendente | Paolo Esposito: nessuna assegnazione (elenco vuoto) |

Chi si registra da `registrazione.html` diventa sempre Dipendente: i Referenti esistono solo nei dati di prova.

## Stato del progetto

| Endpoint | Stato |
|---|---|
| `GET /api/salute` | ✅ |
| `POST /api/utenti/register` | ✅ |
| `POST /api/utenti/login` | ✅ |
| `GET /api/utenti/me` | ✅ |
| `GET /api/utenti/dipendenti` (solo Referente) | ✅ |
| `GET /api/corsi` (solo Referente, filtri `categoria` e `attivo`) | ✅ |
| `GET /api/corsi/:id` (solo Referente) | ✅ |
| `GET /api/assegnazioni-corsi` (Dipendente: solo le sue; Referente: tutte; 5 filtri, Scaduto calcolato) | ✅ |
| `GET /api/assegnazioni-corsi/:id` (Dipendente: solo la sua, altrimenti 403; Referente: tutte) | ✅ |
| `POST /api/corsi` (solo Referente, validazioni della traccia) | ✅ |
| `POST /api/assegnazioni-corsi` (solo Referente; 409 se il corso non è attivo) | ✅ |
| `PUT /api/corsi/:id` (solo Referente, anche per riattivare) | ✅ |
| `PUT /api/assegnazioni-corsi/:id` (solo Referente; 409 se Completata o Annullata) | ✅ |
| `DELETE /api/corsi/:id` (solo Referente; 409 se ha assegnazioni) | ✅ |
| `PUT /api/corsi/:id/disattiva` (solo Referente; sempre 200, le assegnazioni non cambiano) | ✅ |
| `PUT /api/assegnazioni-corsi/:id/completa` (solo Dipendente, solo le sue; da Assegnato o Scaduto, data di oggi) | ✅ |
| `PUT /api/assegnazioni-corsi/:id/annulla` (solo Referente; da Assegnato o Scaduto, 409 altrimenti) | ✅ |
| Database: `utenti`, `corsi`, `assegnazioni_corsi`, dati di prova, query di verifica | ✅ |
| `GET /api/statistiche/academy` (requisito avanzato, solo Referente; filtri `mese`, `categoria`, `dipendente_id`) | ✅ |
| Endpoint della traccia | tutti fatti: 17 su 17 (elenco in `docs/endpoint.md`) |
| Frontend: login, registrazione, menu per ruolo (Dipendente, Referente), stati colorati, tema chiaro/scuro | ✅ |
| Pagine della traccia: `dashboard-dipendente.html` (le mie scadenze), `miei-corsi.html` (filtri e "Completa"), `dettaglio-corso.html` (dettaglio e "Segna come completato"; `js/completa.js` comune alle due pagine), `dashboard-referente.html` (collegamenti alle funzioni del Referente), `corsi.html` (catalogo con filtri, Disattiva ed Elimina), `corso-form.html` (nuovo corso e modifica, anche per riattivare), `assegnazioni.html` (tutte le assegnazioni con 4 filtri, Modifica e Annulla), `assegnazione-form.html` (nuova assegnazione con i soli corsi attivi, e modifica), `dipendenti.html` (elenco con il collegamento alle assegnazioni di ognuno), `statistiche.html` (requisito avanzato: tabella per mese e categoria con 3 filtri, senza grafico) | ✅ |
| Altre pagine della traccia | da fare: 8 su 10, elenco e ordine in `docs/frontend.md` |
