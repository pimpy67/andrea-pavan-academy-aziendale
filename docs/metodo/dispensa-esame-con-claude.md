# Dispensa: l'esame di Stato con Claude Code

Come svolgere la prova pratica (8 ore, app web full stack) usando Claude Code, **con una traccia qualsiasi**.
app-permessi è la simulazione: all'esame la traccia sarà un'altra, ma la struttura è sempre la stessa (contesto, modello dei dati, API, pagine, requisito avanzato, deployment).
Copia della pagina Notion "app-permessi – Dispensa: l'esame di Stato con Claude Code".

**Scelte fatte:** backend Node + Express + PostgreSQL (come app-permessi), frontend **HTML + CSS + JavaScript puro** (nessun framework, Bootstrap facoltativo), test dell'API con **REST Client** (`mock.http`). Deployment: VPS con Docker e nginx (procedura in `docs/deploy.md`).

---

## 0. Il metodo in breve

### L'idea

Tu fai il **regista**, Claude fa l'**esecutore**.
- Tu decidi cosa fare, in che ordine, e controlli il risultato.
- Claude legge la traccia, propone, scrive il codice, lo prova e lo spiega.
- Ogni passo è **piccolo**, si **prova** subito e si chiude con un **commit**. Se qualcosa si rompe, si torna indietro di un passo solo.

### I tempi

La divisione 2 + 4 + 2 ore va corretta in due punti:
- **le installazioni si fanno prima dell'esame**, non durante (sezione 1). Così la fase 3 diventa "dalla traccia al database funzionante";
- **servono 30 minuti finali** per le prove complete, il README e l'eventuale deployment, che vale punti in più.

| Fase | Tempo | Orario indicativo (inizio 8:30) | Risultato alla fine |
|---|---|---|---|
| Avvio | 15 min | 8:30 – 8:45 | scheletro preso (ZIP o clone), traccia letta e analizzata da Claude |
| **1. Database** | 1 h 15 | 8:45 – 10:00 | schema e dati di prova caricati, registrazione e login adattati |
| **2. API** | 3 h 30 | 10:00 – 13:30 | tutti gli endpoint, provati con `mock.http` |
| **3. Frontend** | 2 h 30 | 13:30 – 16:00 | tutte le pagine, con menu e ruoli |
| Chiusura | 30 min | 16:00 – 16:30 | prova completa, README, push (ed eventuale deployment) |

### Le 7 regole d'oro

1. **Un passo alla volta.** Mai "fai tutto il backend": un endpoint, una pagina, una tabella per volta.
2. **Prima il piano, poi il codice.** Per ogni fase Claude propone, tu dici "ok", poi scrive. In Claude Code c'è la **modalità piano** (Shift+Tab finché in basso compare "plan mode"): Claude legge e propone senza toccare i file.
3. **Ogni passo si prova.** Claude prova il backend su un'istanza temporanea (`PORT=3001`); le pagine le guardi tu nel browser.
4. **Ogni passo finisce con un commit.** È il tuo "salvataggio": se il passo dopo rompe qualcosa, si torna lì.
5. **Leggi quello che Claude fa.** Non serve capire ogni riga subito, ma alla fine di ogni passo chiedi la spiegazione breve (è nei prompt). All'orale devi saperlo raccontare.
6. **Il contesto sta nei file, non nella chat.** `CLAUDE.md`, `docs/analisi-traccia.md` e `docs/endpoint.md` contengono decisioni e stato. All'inizio di ogni fase si può pulire la chat (`/clear`) e ripartire con il prompt "Riprendi" (sezione 7): Claude rilegge i file e sa tutto.
7. **Rispetta l'orologio.** A ogni checkpoint guarda l'ora: se sei in ritardo, applica le priorità della sezione 8.

---

## 1. Prima dell'esame (non conta nelle 8 ore)

### 1.1 Strumenti installati e provati sul tuo PC

| Strumento | Come verifichi che funziona |
|---|---|
| Node.js 24 | `node -v` → `v24...` |
| Docker Desktop | `docker run --rm hello-world` |
| Git + account GitHub | `git --version`, `gh auth status` |
| VS Code + estensione REST Client (`humao.rest-client`) | apri un `.http` e compare "Send Request" |
| Claude Code, con login fatto | `claude` nel terminale, poi una domanda di prova |
| Browser con strumenti per sviluppatori | F12 → schede Console e Rete |

**Il giorno prima:** apri Docker Desktop una volta (al primo avvio è lento), fai `docker pull postgres:17` e `docker pull dpage/pgadmin4:9`, così all'esame le immagini ci sono già.

### 1.2 Lo scheletro di progetto

È un repository GitHub **privato** (es. `esame-scheletro`) con tutto quello che **non dipende dalla traccia**. All'esame lo scarichi come ZIP (consiglio del professore) o lo cloni, e parti già con un'app che si avvia.

| Parte | Contenuto |
|---|---|
| radice | `docker-compose.yml` (PostgreSQL + pgAdmin), `.gitignore`, `README.md` da completare, `CLAUDE.md` con le regole di lavoro |
| `db/` | `schema.sql` con la sola tabella `utenti` (da adattare), `seed.sql` vuoto |
| `api/` | Express 5 con pool, log delle chiamate, `express.json()`, `autentica` (JWT), `soloResponsabili` (un middleware per ruolo), `leggiId`, `dataValida`, registrazione, login, `/utenti/me`, `/salute`, gestione degli errori; `.env.example`; `mock.http` con login e token |
| `frontend/` | HTML + CSS + JavaScript puro, servito da Express con `express.static`: `login.html` e `registrazione.html` funzionanti, un `css/stile.css` comune, `js/api.js` (chiamate `fetch` con il token nell'header, ritorno al login sul 401), `js/menu.js` (menu uguale in tutte le pagine, voci in base al ruolo, logout), una pagina protetta di esempio |
| `docs/` | questa dispensa, la guida a `req.params/query/body/utente`, il modello di `endpoint.md` |

**Si crea una volta sola, insieme**, partendo da app-permessi, con il prompt P0 qui sotto. Poi lo si prova da zero almeno una volta (ZIP o clone, avvio, login) prima dell'esame.

**Prompt P0 (prima dell'esame) – creare lo scheletro**

```
Voglio preparare uno scheletro di progetto riutilizzabile per l'esame di Stato, partendo da app-permessi.
Crea una nuova cartella esame-scheletro accanto ad app-permessi, con:
- solo le parti generiche: docker-compose, server.js con log, autentica, soloResponsabili, leggiId, dataValida,
  registrazione, login, /utenti/me, /salute e gestione degli errori; schema.sql con la sola tabella utenti;
- niente rotte del playground, niente richieste, niente categorie;
- una cartella frontend/ in HTML + CSS + JavaScript puro (niente framework), servita da Express con express.static:
  login.html e registrazione.html funzionanti, css/stile.css comune e responsive, js/api.js con fetch e il token
  nell'header (sul 401 torna al login), js/menu.js con il menu uguale in tutte le pagine e le voci in base al ruolo,
  logout, e una pagina protetta di esempio che controlla il ruolo;
- CLAUDE.md con le regole di lavoro di app-permessi (sezioni "Regole di lavoro" e "Come lavorare con l'utente")
  ma senza le parti specifiche di app-permessi;
- README con i comandi di avvio.
Procedi un pezzo alla volta, prova che backend e frontend partano e che il login funzioni, poi
crea il repository GitHub privato esame-scheletro e fai il push. Spiegami ogni parte in docs/.
```

### 1.3 La prova generale

Almeno una volta, prima dell'esame: una **simulazione completa cronometrata** con una traccia diversa da app-permessi, seguendo questa dispensa dall'inizio alla fine. Alla fine annota dove hai perso tempo e correggi la dispensa.

**Prompt (prima dell'esame) – una traccia di prova**

```
Scrivimi in traccia-prova.md una traccia d'esame inventata, con la stessa struttura di traccia-esame.md
(requisiti generali, modello dei dati con 3 tabelle, API con autenticazione e ruoli, pagine, requisito avanzato
con statistiche, deployment), ma su un argomento diverso dai permessi lavorativi.
```

---

## Fase 1-2 – Avvio e analisi (15 minuti)

### Passi

1. Scarica lo scheletro come ZIP (GitHub → repository dello scheletro → Code → Download ZIP), poi lancia `/clona app-<nome>-<cognome>`: estrae lo ZIP (in alternativa, senza ZIP, `/clona app-<nome>-<cognome> git` clona lo scheletro), fa il primo commit e crea il repository nuovo (dettagli nel Passo 0 della scaletta).
2. Apri la cartella in VS Code. Copia il testo della traccia in un file `traccia-esame.md` nella radice.
3. Crea `api/.env` copiando `api/.env.example`, e metti un `JWT_SECRET` di almeno 32 caratteri. Puoi chiedere a Claude: "genera un JWT_SECRET casuale e scrivilo in api/.env".
4. `docker compose up -d`, poi `cd api`, `npm install` e `npm run dev` (uno per riga: Windows PowerShell 5.1 non accetta `&&`). Le pagine si aprono da http://localhost:3000, perché le serve Express.
5. Avvia Claude Code nella cartella del progetto e manda il prompt A1.

**Prompt A1 – analisi della traccia (modalità piano)**

```
Sono all'esame di Stato e ho 8 ore. La traccia è in traccia-esame.md. Il progetto parte dal mio scheletro:
leggi CLAUDE.md, README.md, docker-compose.yml, db/schema.sql, api/server.js e la cartella frontend/.
Non scrivere ancora codice. Scrivi in docs/analisi-traccia.md:
1. un riassunto della traccia in 10 righe;
2. le entità del modello dei dati, con i campi e le relazioni;
3. tutti gli endpoint richiesti, con metodo, percorso, autenticazione e ruoli ammessi;
4. tutte le pagine richieste, con il ruolo che le vede;
5. le regole di sicurezza;
6. il requisito avanzato e le decisioni che richiede;
7. i punti ambigui, ognuno con la tua proposta di decisione;
8. cosa dello scheletro va adattato (per esempio i campi della tabella utenti e i ruoli).
Poi aggiorna CLAUDE.md con il nome dell'app, i ruoli e le regole di sicurezza della traccia.
Fermati e aspetta che io approvi le decisioni.
```

**Cosa fai tu:** leggi `docs/analisi-traccia.md`, soprattutto i **punti ambigui**. Rispondi con le decisioni ("ok a tutto", oppure "punto 3: preferisco..."), poi:

**Prompt A2 – conferma e primo commit**

```
Decisioni approvate (con queste modifiche: ...). Scrivile in docs/analisi-traccia.md e in CLAUDE.md,
poi fai il commit "Analisi della traccia".
```

---

## Fase 3 – Database (1 ora e 15)

**Obiettivo:** a fine fase il database si crea da zero con un comando, contiene dati realistici per **tutti** i casi d'uso, e registrazione e login funzionano sulla tabella utenti della traccia.

### Passo 1.1 – Il modello dei dati (15 min)

**Prompt F1.1**

```
Leggi la sezione "Modello dei dati" della traccia e docs/analisi-traccia.md.
Proponi lo schema PostgreSQL in docs/modello-dati.md:
- per ogni tabella: colonne, tipi, PRIMARY KEY (GENERATED ALWAYS AS IDENTITY), NOT NULL, DEFAULT;
- FOREIGN KEY con ON DELETE scelto e motivato;
- UNIQUE e CHECK per le regole che il database può garantire (stati ammessi, date coerenti, campi non vuoti);
- un diagramma ER in Mermaid;
- per ogni scelta non scritta nella traccia, il motivo.
Niente CREATE INDEX. Non scrivere ancora schema.sql: aspetta il mio ok.
```

**Cosa controlli:** che ci siano tutte le tabelle e tutti i campi della traccia, che gli stati siano scritti **esattamente** come nella traccia, e che i nomi delle colonne ti siano chiari.

### Passo 1.2 – schema.sql (10 min)

**Prompt F1.2**

```
Ok al modello. Scrivi db/schema.sql (dentro BEGIN/COMMIT, con commenti brevi per ogni tabella e vincolo).
Adatta la tabella utenti dello scheletro ai campi e ai ruoli della traccia.
```

### Passo 1.3 – I dati di prova (20 min)

La traccia chiede un set di dati **realistici e sufficienti per testare tutti i casi d'uso**. È un punto di valutazione.

**Prompt F1.3**

```
Scrivi db/seed.sql con dati realistici in italiano, sufficienti per testare TUTTI i casi d'uso:
- almeno 2 utenti per ogni ruolo, e un utente senza dati collegati (per provare gli elenchi vuoti);
- record in tutti gli stati previsti, distribuiti tra gli utenti;
- i casi limite utili al requisito avanzato (per esempio periodi a cavallo di due mesi);
- tutti gli utenti con password "Password123!": genera davvero l'hash bcrypt con costo 12
  usando bcryptjs del progetto, non inventarlo.
Aggiungi al README la tabella degli utenti di prova (email, ruolo, note) e in docs/ una spiegazione delle query del seed.
```

### Passo 1.4 – Creare il database e verificarlo (10 min)

**Prompt F1.4**

```
Ricrea il database da zero (docker compose down -v e poi up -d), controlla nei log del container postgres
che schema e seed siano stati eseguiti senza errori, e mostrami un conteggio delle righe per tabella
e per stato. Se c'è un errore, correggilo e riprova.
```

### Passo 1.5 – Registrazione e login sulla nuova tabella (20 min)

**Prompt F1.5**

```
Adatta POST /api/utenti/register, POST /api/utenti/login e GET /api/utenti/me alla tabella utenti della traccia
(nomi delle colonne, campi richiesti dalla registrazione, ruoli). Il ruolo non arriva mai dal client.
Aggiorna api/mock/mock.http con: registrazione 201, email già usata 409, campi mancanti 400,
login giusto 200 per ogni ruolo (una richiesta con "# @name" e un token per ruolo), password sbagliata 401, /utenti/me.
Prova tutto su un'istanza temporanea con PORT=3001, cancella gli utenti di prova creati, mostrami la tabella
caso → risposta, poi fai il commit "Database e autenticazione".
```

### ✅ Checkpoint fine fase 3 (verso le 10:00)

- [ ] `docker compose down -v` e poi `docker compose up -d` ricreano tutto senza errori
- [ ] in pgAdmin vedi le tabelle con i dati
- [ ] login di un utente per ogni ruolo dal `mock.http`
- [ ] commit fatto

---

## Fase 4 – API (3 ore e 30)

**Obiettivo:** tutti gli endpoint della traccia, con validazione, ruoli e codici giusti, ognuno con le sue richieste in `mock.http`.

### Passo 2.1 – Il piano degli endpoint (15 min)

**Prompt F2.1 (modalità piano)**

```
Crea docs/endpoint.md con la tabella di tutti gli endpoint della traccia: metodo, percorso, autenticazione,
ruoli, input (percorso, query, corpo), risposta OK, errori (400, 401, 403, 404, 409) e regole di sicurezza.
Scegli e scrivi l'ordine di implementazione: prima le letture semplici, poi elenco e dettaglio,
poi creazione, modifica, eliminazione, poi le azioni riservate (es. approva/rifiuta), il requisito avanzato per ultimo.
Ricorda: le rotte con percorso fisso vanno dichiarate prima di quelle con :id.
Non scrivere codice: aspetta il mio ok.
```

### Passo 2.2 – Un endpoint alla volta (circa 15-25 min ciascuno)

Per **ogni** endpoint usa lo stesso prompt, cambiando solo la prima riga. Gli endpoint quasi uguali (es. approva e rifiuta) si possono chiedere insieme.

**Prompt F2.2 – modello da riusare**

```
Implementa SOLO: [METODO /api/percorso] come descritto in docs/endpoint.md.
Regole: query parametrizzate, niente SELECT *, validazione di ogni input con 400 e un messaggio chiaro,
ruoli con autentica e un middleware per ruolo (soloResponsabili, soloResponsabili...), riusa le funzioni già presenti (formattazione delle righe, leggiId, dataValida).
Poi:
1. aggiungi in mock.http una richiesta per il caso riuscito e una per ogni errore previsto;
2. provalo su un'istanza temporanea con PORT=3001 con tutti i ruoli, e mostrami la tabella caso → risposta;
3. cancella dal database i dati di prova creati;
4. segna l'endpoint come fatto in docs/endpoint.md;
5. spiegami il codice in 10 righe;
6. fai il commit.
```

**Cosa controlli dopo ogni endpoint:** la tabella dei casi provati. Ogni regola della traccia ("solo se propria", "solo responsabili", "solo se in attesa") deve avere **almeno una riga** con l'errore giusto.

### Passo 2.3 – Il requisito avanzato (40 min)

Vale il **20%** del punteggio. Prima si decide, poi si scrive.

**Prompt F2.3a (modalità piano)**

```
Leggi il requisito avanzato della traccia. Prima di scrivere codice elencami le decisioni da prendere
(come si contano le quantità, casi limite come i periodi a cavallo di due mesi, formato e validazione dei filtri,
cosa restituire quando non ci sono dati), ognuna con pro e contro e la tua proposta.
Aspetta il mio ok.
```

**Prompt F2.3b**

```
Decisioni approvate: [...]. Scrivile in docs/analisi-traccia.md e implementa l'endpoint seguendo il prompt
F2.2 (mock.http con e senza filtri, filtri sbagliati 400, ruolo non ammesso 403, prova, spiegazione, commit).
Spiegami la query SQL passo per passo in docs/.
```

### Passo 2.4 – Il giro di prova completo (15 min)

**Prompt F2.4**

```
Fai un giro di prova completo di tutti gli endpoint, con tutti i ruoli, su un'istanza PORT=3001:
per ogni regola di sicurezza della traccia, verifica che sia rispettata.
Elencami cosa non funziona e correggilo un problema alla volta, con un commit per ogni correzione.
Alla fine cancella i dati di prova.
```

### Passo 2.5 (facoltativo) – Swagger

La traccia chiede **uno** strumento di test: `mock.http` basta ("Swagger, Postman, Insomnia **o altro**"). Swagger fa bella figura, ma solo se sei in anticipo.

**Prompt F2.5**

```
Solo se è tutto finito: aggiungi la documentazione Swagger dell'API (file openapi.yaml e pagina /api/docs
con swagger-ui-express), con tutti gli endpoint, gli schemi del corpo e l'autenticazione Bearer. Provalo e fai il commit.
```

### ✅ Checkpoint fine fase 4 (verso le 13:30)

- [ ] tutti gli endpoint segnati come fatti in `docs/endpoint.md`
- [ ] `mock.http` con il caso riuscito e gli errori principali di ogni endpoint
- [ ] giro di prova completo superato
- [ ] commit e push fatti

---

## Fase 5 – Frontend (2 ore e 30)

**Obiettivo:** tutte le pagine della traccia, raggiungibili da un menu che cambia in base al ruolo, chiare e responsive.

**Perché HTML + CSS + JavaScript puro:**
- è la strada più semplice da spiegare all'orale: niente framework, niente build, ogni pagina è un file `.html` che apri e leggi;
- è comunque **CSR**, come chiede la traccia: l'HTML arriva "vuoto" e **JavaScript** lo riempie nel browser, chiamando l'API con `fetch` e costruendo tabelle e moduli con i dati. HTML e CSS da soli non basterebbero: senza JavaScript la pagina non può chiamare l'API;
- la **separazione** tra backend e frontend c'è: due cartelle distinte (`api/` e `frontend/`), che comunicano solo tramite l'API REST;
- Express serve la cartella `frontend/` con `express.static`, quindi pagine e API hanno lo **stesso indirizzo** e non ci sono problemi di CORS;
- il CSS è tuo; **Bootstrap è facoltativo** (una riga `<link>` nell'HTML) e dà già un menu responsive e uno stile coerente, che sono requisiti della UI.

**Come è fatta ogni pagina:** un file `pagina.html` (struttura), il `css/stile.css` comune (aspetto), e un file `js/pagina.js` (comportamento: controlla il login e il ruolo, chiama l'API, riempie la pagina, gestisce i pulsanti).

### Passo 3.1 – Il piano delle pagine (15 min)

**Prompt F3.1 (modalità piano)**

```
Leggi "Requisiti della UI" e "Pagine da sviluppare" della traccia, docs/endpoint.md e la cartella frontend/.
Proponi in docs/frontend.md:
- l'elenco delle pagine, con percorso, ruolo che la vede, componenti, chiamate API usate;
- il menu per ogni ruolo;
- per ogni pagina i tre file (html, js, eventuali regole css) e quali funzioni di js/api.js e js/menu.js usa;
- cosa c'è già nello scheletro (login, registrazione, menu, token) e cosa va aggiunto;
- l'ordine di implementazione (prima le pagine dei casi d'uso principali, le statistiche per ultime).
Aspetta il mio ok.
```

### Passo 3.2 – Una pagina alla volta (20-30 min ciascuna)

**Prompt F3.2 – modello da riusare**

```
Implementa SOLO la pagina [NOME] descritta in docs/frontend.md, in HTML + CSS + JavaScript puro
(file html in frontend/, comportamento in frontend/js/, stile in css/stile.css), usando js/api.js e js/menu.js
già presenti. All'apertura controlla il login e il ruolo (altrimenti rimanda al login). Deve:
- mostrare un indicatore mentre carica e il messaggio "errore" restituito dall'API quando qualcosa va male;
- chiedere conferma prima di eliminare;
- essere responsive (va bene anche sul telefono);
- mostrare i pulsanti solo quando l'azione è permessa (es. modifica solo se lo stato lo consente).
- costruire il contenuto con textContent (non innerHTML con dati dell'utente), per evitare l'iniezione di HTML.
Aggiungila al menu per i ruoli giusti. Controlla con node --check i file js, dimmi cosa devo provare
nel browser e con quale utente, spiegami il codice in 10 righe, poi fai il commit.
```

**Cosa fai tu:** apri il browser, accedi con l'utente indicato e provi la pagina. Se qualcosa non va, descrivilo a Claude come lo vedi ("cliccando Salva compare...") e, se c'è, incolla l'errore della console del browser (F12).

### Passo 3.3 – La pagina del requisito avanzato (25 min)

**Prompt F3.3**

```
Implementa la pagina delle statistiche (solo per il ruolo indicato dalla traccia): filtri come chiede la traccia,
tabella dei risultati, e se resta tempo un grafico a barre con Chart.js collegato con un tag script da CDN.
Stesse regole del prompt F3.2, poi commit.
```

### Passo 3.4 – Rifinitura (15 min)

**Prompt F3.4**

```
Controlla tutto il frontend rispetto ai requisiti della UI: menu su tutte le pagine, stile coerente,
responsive, navigazione chiara, logout, ritorno al login quando il token scade (401), messaggi di errore leggibili.
Elencami cosa manca e correggilo un punto alla volta, con un commit per ogni correzione.
```

### ✅ Checkpoint fine fase 5 (verso le 16:00)

- [ ] ogni pagina della traccia raggiungibile dal menu, per il ruolo giusto
- [ ] un utente di un ruolo non vede (né apre scrivendo l'indirizzo) le pagine dell'altro
- [ ] provato anche con la finestra stretta (telefono)
- [ ] commit e push fatti

---

## Fase 7 – Chiusura (30 minuti)

**Prompt C1 – prova finale**

```
Prepara in docs/prova-finale.md una checklist di tutti i casi d'uso della traccia, da provare nel browser,
con l'utente da usare per ognuno. Poi verifica dal backend quelli che puoi verificare tu.
```

Prova tu i casi nel browser, spuntandoli.

**Prompt C2 – README e consegna**

```
Completa il README: descrizione dell'app, tecnologie scelte e perché, come avviare (database, backend, frontend),
utenti di prova, strumento di test dell'API, scelte fatte sui punti ambigui e sul requisito avanzato,
struttura delle cartelle. Togli dal codice parti inutilizzate e console.log di debug.
Fai il commit "Consegna" e il push.
```

**Deployment (facoltativo, punti in più):** già fatto su un VPS con Docker e nginx, con la procedura in `docs/deploy.md`. L'indirizzo deve contenere **nome e cognome**. Si fa **solo** se tutto il resto funziona. All'esame si ripete con la nuova app, sostituendo quella di prova allo stesso indirizzo (sezione 8 di `docs/deploy.md`).

---

## 7. Prompt di servizio (da usare quando servono)

| Situazione | Prompt |
|---|---|
| Inizio di una fase, o chat troppo lunga (dopo `/clear`) | `Riprendi il lavoro: leggi CLAUDE.md, traccia-esame.md, docs/analisi-traccia.md, docs/endpoint.md e git log. Dimmi a che punto siamo e qual è il prossimo passo secondo la dispensa.` |
| Non capisci un pezzo di codice | il comando `/spiega` seguito dal file e dalle righe, es. `/spiega api/server.js:120-160`: spiegazione riga per riga, in modo semplice, con un esempio sui dati di prova |
| Il server non parte | `npm run dev non parte, questo è l'errore: [incolla]. Trova la causa e correggila.` |
| Una cosa funzionava e ora no | `Prima funzionava [X], ora no. Guarda git diff dall'ultimo commit e trova cosa l'ha rotto. Dimmi cosa vuoi cambiare prima di farlo.` |
| Tornare indietro | `Annulla le modifiche non committate a [file] e torna all'ultimo commit. Prima dimmi cosa perdo.` |
| Errore nel browser | `Nella pagina [X] con l'utente [Y], quando [azione], succede [Z]. Errore della console: [incolla].` |
| Controllo di sicurezza | `Controlla tutti gli endpoint: query parametrizzate, validazione degli input, ruoli, nessuna password o hash nelle risposte e nei log.` |
| Preparare l'orale | `Fammi 10 domande che un commissario potrebbe farmi su questo progetto, con la risposta breve.` |

---

## 8. Se sei in ritardo: le priorità

Cosa tagliare, dall'ultimo al primo:

1. **Mai tagliare:** login e autenticazione, i casi d'uso principali (backend **e** pagina), il seed.
2. **Si taglia prima:** Swagger → grafico delle statistiche (resta la tabella) → deployment → rifiniture grafiche.
3. **Il requisito avanzato vale il 20%:** se ti mancano 40 minuti, fai almeno l'**endpoint** con il suo `mock.http`, anche senza la pagina.

**Checkpoint dell'orologio:**

| Ora | Dovresti avere | Se sei indietro |
|---|---|---|
| 10:00 | database e login | salta la spiegazione delle query del seed, la scrivi alla fine |
| 12:00 | metà degli endpoint | chiedi a Claude gli endpoint simili insieme (es. modifica ed eliminazione) |
| 13:30 | tutti gli endpoint | inizia comunque il frontend: l'avanzato lo finisci dopo |
| 15:30 | tutte le pagine principali | niente grafico, niente Swagger |
| 16:00 | tutto | solo prova finale, README e push |

---

## 9. Come ti valutano (dalla traccia) e dove lo copri

| Criterio della traccia | Dove lo copri |
|---|---|
| Autenticazione corretta | scheletro (JWT, `autentica`, `soloResponsabili`) + passo 1.5 |
| Casi d'uso gestiti correttamente | passi 2.2 e 3.2, giro di prova 2.4, prova finale C1 |
| Uso corretto delle API REST | `docs/endpoint.md`: metodi, percorsi e codici di risposta giusti |
| Interfaccia chiara e funzionale, responsive | CSS comune (o Bootstrap), menu unico, passi 3.2 e 3.4 |
| Organizzazione del codice e best practices | un passo alla volta, query parametrizzate, validazione, commit frequenti, README |
| Dati iniziali realistici | passo 1.3 |
| Strumento di test dell'API | `mock.http` (+ Swagger facoltativo) |
| Codice documentato | `docs/` e commenti, spiegazioni chieste a ogni passo |
| Deployment (punti in più) | chiusura, se avanza tempo |
| Requisito avanzato (20%) | passi 2.3 e 3.3 |

---

## 10. Cosa ci resta da preparare insieme

Stato al 25/11/2026.

1. ✅ **Finire app-permessi** (PUT, DELETE, approva/rifiuta, statistiche): fatto, tutte le API della traccia funzionano. È stata la palestra della fase 4.
2. ✅ **Il frontend di app-permessi** in HTML + CSS + JavaScript puro: fatto (dashboard dipendente e responsabile, statistiche, tema chiaro/scuro). È stata la palestra della fase 5.
3. ✅ **Lo scheletro**: fatto, su GitHub (`pimpy67/ESAME-SCHELETRO`), con i comandi, il metodo e la base del frontend. Si prende con il Passo 0 (`/clona`).
4. ✅ **Il deployment**: fatto, l'app è online su VPS (procedura in `docs/deploy.md`). All'esame si rifà con la nuova app: sezione 8 di `docs/deploy.md`, "Sostituire l'app con quella dell'esame".
5. ☐ **La preparazione all'orale**: `/orale` su app-permessi (storia del progetto in ordine di costruzione, viaggio di una richiesta, 10 scelte, sicurezza, interrogazione simulata) e la sezione "4. Orale" di Notion da completare.
6. ☐ **Una simulazione completa cronometrata** su una traccia nuova, seguendo questa dispensa e la scaletta. La prova `prova-esame` è ferma dopo l'analisi: si riprende da `/avvio`, dopo aver fermato i container di app-permessi (usano le stesse porte).
