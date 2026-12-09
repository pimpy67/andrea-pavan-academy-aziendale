# Analisi della traccia – Academy aziendale

> Stato: **approvata** (decisioni sui punti ambigui confermate dall'utente, sezione 8).
> Nessun codice in questo file: è la mappa da cui partono `/database`, `/piano api` e `/piano frontend`.
>
> **Regola generale (decisa dall'utente):** si rispetta la traccia **alla lettera**. Non si aggiunge nulla che la traccia
> non chieda, nemmeno come miglioria, e non si toglie nulla di ciò che chiede. Le decisioni sui punti ambigui servono solo
> a rendere eseguibile ciò che la traccia lascia aperto.

---

## 1. Riassunto della traccia (10 righe)

1. Un'azienda vuole una piattaforma interna per l'**Academy aziendale**, cioè per i percorsi formativi dei dipendenti.
2. Ci sono due ruoli: **Dipendente** e **Referente Academy**.
3. Il Referente gestisce il **catalogo dei corsi** (titolo, descrizione, categoria, durata in ore, obbligatorio, attivo).
4. Un corso non attivo non si può assegnare. Un corso con assegnazioni collegate non si può eliminare, solo disattivare.
5. Il Referente **assegna i corsi ai dipendenti** con una data di assegnazione e una data di scadenza, poi può modificare o annullare l'assegnazione.
6. Il Dipendente vede **solo le proprie assegnazioni**, le filtra (stato, categoria, scadenza), apre il dettaglio e segna il corso come **completato**.
7. Gli stati di un'assegnazione sono **Assegnato, Completato, Scaduto, Annullato**.
8. Il **requisito avanzato** è una pagina di statistiche (solo Referente): per mese e categoria, numero di assegnazioni, completamenti e percentuale, con filtri per mese, categoria e dipendente.
9. Ogni regola va fatta rispettare **dal backend** (non basta nascondere i pulsanti), con validazione lato server e dati di prova realistici.
10. Si consegnano codice, istruzioni, credenziali di test e uno strumento per provare l'API. Il deployment (URL con nome e cognome) dà punti in più.

---

## 2. Modello dei dati

Tre tabelle, come nel modello suggerito dalla traccia. Nomi in minuscolo con il trattino basso, come `utenti` nello scheletro.

### `utenti` (c'è già: va adattata)

| Campo | Tipo proposto | Vincoli |
|---|---|---|
| `utente_id` | `INTEGER GENERATED ALWAYS AS IDENTITY` | PK |
| `nome` | `VARCHAR(50)` | NOT NULL, non vuoto |
| `cognome` | `VARCHAR(50)` | NOT NULL, non vuoto |
| `email` | `VARCHAR(100)` | NOT NULL, UNIQUE, contiene `@` |
| `password_hash` | `VARCHAR(255)` | NOT NULL (hash bcrypt, mai la password) |
| `ruolo` | `VARCHAR(20)` | NOT NULL, DEFAULT `'Dipendente'`, CHECK in (`'Dipendente'`, `'Referente'`) |
| `data_creazione` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `now()` |

### `corsi` (CorsoAcademy)

| Campo | Tipo proposto | Vincoli |
|---|---|---|
| `corso_id` | `INTEGER GENERATED ALWAYS AS IDENTITY` | PK |
| `titolo` | `VARCHAR(100)` | NOT NULL, non vuoto |
| `descrizione` | `TEXT` | può essere vuota (NULL) |
| `categoria` | `VARCHAR(50)` | NOT NULL, non vuota |
| `durata_ore` | `INTEGER` | NOT NULL, CHECK `> 0` |
| `obbligatorio` | `BOOLEAN` | NOT NULL, DEFAULT `false` |
| `attivo` | `BOOLEAN` | NOT NULL, DEFAULT `true` |

### `assegnazioni_corsi` (AssegnazioneCorso)

| Campo | Tipo proposto | Vincoli |
|---|---|---|
| `assegnazione_id` | `INTEGER GENERATED ALWAYS AS IDENTITY` | PK |
| `corso_id` | `INTEGER` | NOT NULL, FK → `corsi(corso_id)` **ON DELETE RESTRICT** |
| `dipendente_id` | `INTEGER` | NOT NULL, FK → `utenti(utente_id)` ON DELETE RESTRICT |
| `data_assegnazione` | `DATE` | NOT NULL, DEFAULT `CURRENT_DATE` |
| `data_scadenza` | `DATE` | NOT NULL, CHECK `data_scadenza >= data_assegnazione` |
| `stato` | `VARCHAR(20)` | NOT NULL, DEFAULT `'Assegnato'`, CHECK in (`'Assegnato'`, `'Completato'`, `'Scaduto'`, `'Annullato'`) |
| `data_completamento` | `DATE` | NULL; CHECK `data_completamento IS NULL OR data_completamento >= data_assegnazione` |

Un CHECK in più tiene insieme stato e data: `data_completamento` è valorizzata **se e solo se** `stato = 'Completato'`.

### Relazioni

- `utenti` 1 → N `assegnazioni_corsi`: un dipendente ha molte assegnazioni, ognuna è di un solo dipendente.
- `corsi` 1 → N `assegnazioni_corsi`: un corso è assegnato molte volte, ogni assegnazione riguarda un solo corso.
- Quindi `assegnazioni_corsi` è la tabella che collega **molti dipendenti a molti corsi**, con in più date e stato.
- `ON DELETE RESTRICT` sul corso: il database stesso impedisce di eliminare un corso con assegnazioni (regola della traccia).

---

## 3. Ruoli e permessi

| Operazione | Dipendente | Referente |
|---|---|---|
| Login, logout, vedere i propri dati (`/me`) | ✅ | ✅ |
| Vedere le **proprie** assegnazioni, con filtri e dettaglio | ✅ | – |
| Segnare come completata una **propria** assegnazione | ✅ | ❌ |
| Vedere le proprie scadenze | ✅ | – |
| Vedere, creare, modificare, disattivare, eliminare corsi | ❌ | ✅ |
| Vedere l'elenco dei dipendenti | ❌ | ✅ |
| Vedere **tutte** le assegnazioni, con filtri | ❌ | ✅ |
| Creare, modificare, annullare assegnazioni | ❌ | ✅ |
| Vedere le statistiche | ❌ | ✅ |

---

## 4. Endpoint

Tutti sotto `/api`. "Auth" = serve il token (`autentica`). Le rotte con percorso fisso vanno dichiarate prima di quelle con `:id`.

### Già pronti nello scheletro (4)

| # | Metodo | Percorso | Auth | Ruoli | Note |
|---|---|---|---|---|---|
| – | GET | `/api/salute` | no | tutti | solo per `/avvio` |
| 1 | POST | `/api/utenti/register` | no | – | crea sempre un Dipendente |
| 2 | POST | `/api/utenti/login` | no | – | restituisce il token JWT |
| 3 | GET | `/api/utenti/me` | sì | tutti | |

### Da fare (14)

| # | Metodo | Percorso | Auth | Ruoli | Cosa fa | Errori principali |
|---|---|---|---|---|---|---|
| 4 | GET | `/api/utenti/dipendenti` | sì | Referente | **elenco dei dipendenti** (la traccia: "visualizzare l'elenco dei dipendenti"); serve anche alle tendine di assegnazione e filtri | 403 |
| 5 | GET | `/api/corsi` | sì | Referente | catalogo; filtri `categoria`, `attivo` (`true`/`false`) | 400 filtro, 403 |
| 6 | GET | `/api/corsi/:id` | sì | Referente | dettaglio di un corso | 400, 404, 403 |
| 7 | POST | `/api/corsi` | sì | Referente | crea un corso | 400, 403 |
| 8 | PUT | `/api/corsi/:id` | sì | Referente | modifica tutti i campi, `attivo` compreso | 400, 404, 403 |
| 9 | PUT | `/api/corsi/:id/disattiva` | sì | Referente | mette `attivo = false` | 400, 404, 403 |
| 10 | DELETE | `/api/corsi/:id` | sì | Referente | elimina un corso senza assegnazioni | 400, 404, 403, **409 se ha assegnazioni** |
| 11 | GET | `/api/assegnazioni-corsi` | sì | Dipendente (solo le sue), Referente (tutte) | elenco; filtri `stato`, `categoria`, `corso_id`, `scadenza_entro`, `dipendente_id` (solo Referente) | 400 filtro |
| 12 | GET | `/api/assegnazioni-corsi/:id` | sì | Dipendente (solo sua), Referente | dettaglio con i dati del corso | 400, 404, **403 se non è sua** |
| 13 | POST | `/api/assegnazioni-corsi` | sì | Referente | assegna un corso a un dipendente | 400, 404 corso/dipendente, 403, **409 corso non attivo** |
| 14 | PUT | `/api/assegnazioni-corsi/:id` | sì | Referente | modifica corso, dipendente, date | 400 (scadenza prima dell'assegnazione), 404 (assegnazione, corso o dipendente), 403, **409 se Completata o Annullata** |
| 15 | PUT | `/api/assegnazioni-corsi/:id/completa` | sì | Dipendente (solo sua) | stato → Completato, `data_completamento` = oggi | 400, 404, **403 se non è sua**, **409 se non Assegnato/Scaduto**, **409 se oggi è prima della data di assegnazione** |
| 16 | PUT | `/api/assegnazioni-corsi/:id/annulla` | sì | Referente | stato → Annullato | 400, 404, 403, **409 se Completata o già Annullata** |
| 17 | GET | `/api/statistiche/academy` | sì | Referente | requisito avanzato (sezione 7); filtri `mese`, `categoria`, `dipendente_id` | 400 filtro, 403 |

**Totale: 17 endpoint della traccia** (3 già pronti + 14 da fare), più `/api/salute`.
Non si fanno: `DELETE /api/assegnazioni-corsi/:id` (punto 7) e un endpoint per le categorie (punto 3: le tendine si riempiono dai dati già caricati).

---

## 5. Pagine

| # | Pagina | File proposto | Ruolo | Stato |
|---|---|---|---|---|
| 1 | Login (pagina iniziale) | `login.html` | ospite | ✅ c'è già |
| 2 | Registrazione | `registrazione.html` | ospite | ✅ c'è già |
| 3 | Dashboard dipendente: collegamenti alle sue funzioni e le sue scadenze (corsi da fare in ordine di scadenza) | `dashboard-dipendente.html` | Dipendente | da fare |
| 4 | I miei corsi: elenco con filtri (stato, categoria, scadenza) e pulsante "Completa" | `miei-corsi.html` | Dipendente | da fare |
| 5 | Dettaglio di un corso assegnato, con pulsante "Segna come completato" | `dettaglio-corso.html?id=…` | Dipendente | da fare |
| 6 | Dashboard referente: collegamenti alle sue funzioni | `dashboard-referente.html` | Referente | da fare |
| 7 | Catalogo corsi: elenco con filtri (categoria, attivo), Modifica, Disattiva, Elimina | `corsi.html` | Referente | da fare |
| 8 | Nuovo / modifica corso (stesso form) | `corso-form.html` (con `?id=` per modificare) | Referente | da fare |
| 9 | Elenco dipendenti | `dipendenti.html` | Referente | da fare |
| 10 | Assegnazioni: elenco con filtri (dipendente, corso, categoria, stato), Modifica, Annulla | `assegnazioni.html` | Referente | da fare |
| 11 | Nuova / modifica assegnazione (tendine con dipendenti e **solo corsi attivi**) | `assegnazione-form.html` (con `?id=`) | Referente | da fare |
| 12 | Statistiche: filtri e tabella (il grafico è facoltativo per la traccia: si decide con `/avanzato`) | `statistiche.html` | Referente | da fare |

**Totale: 12 pagine** (2 già pronte + 10 da fare). `home.html` dello scheletro viene sostituita dalle due dashboard.

---

## 6. Regole di sicurezza e regole sugli stati

### Sicurezza

- Tutte le API tranne `register`, `login` e `salute` richiedono il token (401 senza token, scaduto o non valido).
- Ruolo e id si leggono **sempre dal token** (`req.utente`), mai dal corpo o dai parametri.
- Gestione corsi, elenco dipendenti, creazione/modifica/annullamento assegnazioni e statistiche: **solo Referente** (403 per il Dipendente).
- Il Dipendente vede solo le proprie assegnazioni: nell'elenco la condizione `dipendente_id = id del token` è messa dal server; nel dettaglio un'assegnazione di un altro dà **403**.
- Il Dipendente completa solo le proprie assegnazioni (403 sulle altrui).
- Ordine dei controlli: 400 (dati) → 404 (non esiste) → 403 (non è tua / ruolo) → 409 (lo stato non lo permette).
- Validazioni lato server della traccia: email obbligatoria e unica, password non vuota, titolo e categoria obbligatori, durata > 0, corso e dipendente obbligatori nell'assegnazione, scadenza ≥ assegnazione, completamento ≥ assegnazione, stato tra quelli previsti. Ognuna ha anche un vincolo nel database (CHECK, NOT NULL, FK).
- Il frontend nasconde le voci di menu e i pulsanti non permessi, ma è solo comodità: la protezione vera è nell'API.

### Stati dell'assegnazione

```
            (Referente crea)
                  │
                  ▼
   ┌────────── Assegnato ──────────┐
   │  oggi > data_scadenza         │
   │  (calcolato in lettura)       │
   ▼                               ▼
Scaduto ──(Dipendente completa)──► Completato   (finale)
   │                               ▲
   │   Assegnato ──(Dipendente completa)┘
   │
   └─(Referente annulla)─► Annullato   (finale; anche da Assegnato)
```

| Azione | Chi | Da quali stati | Risultato | Altrimenti |
|---|---|---|---|---|
| Crea | Referente | – | Assegnato | 409 se il corso non è attivo |
| Modifica (corso, dipendente, date) | Referente | Assegnato, Scaduto | stesso stato (con una nuova scadenza futura uno Scaduto torna Assegnato); validazioni della traccia: corso presente, dipendente valido, scadenza non prima dell'assegnazione | 409 |
| Completa | Dipendente titolare | Assegnato, Scaduto, e solo se oggi non è prima della data di assegnazione | Completato, `data_completamento` = oggi | 409 |
| Annulla | Referente | Assegnato, Scaduto | Annullato | 409 |

Stati del corso: **attivo** / **non attivo**. Un corso non attivo non compare nelle tendine per nuove assegnazioni ed è rifiutato dall'API (409). Le assegnazioni già esistenti restano valide.

---

## 7. Requisito avanzato: statistiche

**Cosa chiede:** una pagina, solo per il Referente, che mostri per **mese e categoria** il numero di corsi assegnati, il numero di completati e la percentuale di completamento, con filtri per mese (o periodo), categoria e dipendente. Endpoint di esempio: `GET /api/statistiche/academy?mese=2026-05&categoria=Sicurezza`, risposta con `mese`, `categoria`, `numeroAssegnazioni`, `numeroCompletamenti`, `percentualeCompletamento`.

**Decisioni approvate** con `/avanzato` il 9/12/2026 (tutte le proposte, risposta "ok"):

| Decisione | Proposta | Motivo |
|---|---|---|
| A quale mese appartiene un'assegnazione | mese della `data_assegnazione` | ogni assegnazione cade in un solo mese: niente casi "a cavallo"; i completati si contano tra le assegnazioni di quel mese, così la percentuale non supera mai il 100% |
| Assegnazioni annullate | **escluse** dai conteggi | un corso annullato non è più da fare: contarlo abbasserebbe la percentuale senza colpa di nessuno |
| Assegnazioni scadute | contano come assegnate e non completate | sono proprio quelle che la statistica deve far vedere |
| Percentuale | `completati / assegnati × 100`, arrotondata a 2 decimali, come numero | come nell'esempio della traccia (66.67) |
| Gruppi senza assegnazioni | non compaiono; nessun dato → `[]` (200) e la pagina scrive "Nessun dato" | niente divisioni per zero |
| Filtri | `mese` (`AAAA-MM`), `categoria` (testo), `dipendente_id` (intero), tutti facoltativi | `mese` come nell'esempio; per un "periodo" basta togliere il filtro e leggere più righe |
| Validazione filtri | `mese` non `AAAA-MM` o mese 13 → 400; `dipendente_id` non intero → 400 | validazione lato server di ogni input |
| Ordinamento | mese crescente, poi categoria alfabetica | tabella facile da leggere |
| Formato nomi | camelCase come nell'esempio della traccia | la traccia lo mostra così |
| Grafico | **non si fa** (scelta dell'utente) | la traccia lo dice facoltativo ("opzionalmente grafica") |
| Numeri nel JSON | `count(*)::int`, completamenti con `sum(CASE ...)::int`, percentuale con `round(..., 2)::float` | come nell'esempio della traccia, numeri e non testi |
| Validazione del mese | `dataValida(mese + '-01')`: riusa la funzione delle date | niente funzione nuova; "2026-13" e "settembre" danno 400 |

---

## 8. Punti ambigui: decisioni approvate

Approvati tutti dall'utente, con le modifiche indicate come **Modificato dall'utente** (punti 3, 6, 13, 15).

1. **Nome del ruolo nel database.** Proposta: `'Referente'` (e `'Dipendente'`); nel frontend si mostra "Referente Academy". *Motivo:* corto, senza spazi, comodo per la classe CSS e per il middleware `soloReferenti`.
2. **Registrazione pubblica, ma "nessuna API pubblica prevista".** Proposta: tengo `POST /register` pubblica e crea **solo Dipendenti** (il ruolo non arriva mai dal client); i Referenti esistono solo nel seed. *Motivo:* la traccia mette `register` tra gli esempi e chiede la "creazione degli utenti previsti"; register e login sono per forza senza token.
3. **Categoria: testo libero o tabella a parte?** **Modificato dall'utente:** campo di testo del corso, come nel modello della traccia; **nessun** `GET /api/corsi/categorie`. Le tendine dei filtri si riempiono con le categorie dei dati già caricati nella pagina (corsi del catalogo per il Referente, assegnazioni per il Dipendente). *Motivo:* la traccia non chiede un endpoint per le categorie.
4. **Stato "Scaduto": salvato o calcolato?** Proposta: nel database si salvano solo Assegnato, Completato, Annullato (il CHECK ammette i 4 stati della traccia); "Scaduto" è **calcolato in lettura**: un'assegnazione `Assegnato` con `data_scadenza` < oggi viene mostrata e filtrata come `Scaduto`. *Motivo:* è sempre giusto senza processi pianificati che aggiornino le righe ogni notte.
5. **Si può completare un corso scaduto?** Proposta: **sì**, con `data_completamento` = oggi (resta visibile che è dopo la scadenza). *Motivo:* il corso è stato fatto davvero e il dato deve dirlo; non si completano invece Annullati e Completati (409).
6. **Chi mette la data di completamento?** Il server, `CURRENT_DATE`; il client non la manda. **Modificato dall'utente:** `/completa` risponde con un errore se oggi è **prima** della data di assegnazione (validazione della traccia: "la data di completamento non può essere precedente alla data di assegnazione"); c'è anche il CHECK nel database. Codice: **409**, perché il controllo dipende dai dati salvati e non da ciò che manda il client, quindi viene dopo 404 e 403. *Motivo:* la data non si inventa e la validazione della traccia vale anche qui.
7. **Annullare o eliminare un'assegnazione?** Proposta: solo `PUT /annulla` (stato Annullato), niente `DELETE`. *Motivo:* la traccia dice "modificare o annullare"; si conserva lo storico per le statistiche.
8. **Eliminare o disattivare un corso?** Proposta: entrambi. `DELETE` solo se non ha assegnazioni (409 altrimenti, e c'è anche il RESTRICT nel database); `PUT /disattiva` sempre; per riattivare si usa la modifica (`attivo` nel `PUT`). *Motivo:* è proprio la regola della traccia ("se consentito").
9. **Il Dipendente può vedere il catalogo dei corsi?** Proposta: no; vede i dati del corso solo dentro le sue assegnazioni (elenco e dettaglio uniscono `corsi`). *Motivo:* la traccia gli dà solo "i corsi assegnati a sé".
10. **Il filtro `dipendente_id` mandato da un Dipendente.** Proposta: viene **ignorato** (il server usa sempre l'id del token). *Motivo:* più semplice di un 403 e non mostra mai dati altrui.
11. **Filtro "per scadenza" del Dipendente.** Proposta: parametro `scadenza_entro=AAAA-MM-GG` (scadenza fino a quella data) ed elenco ordinato per data di scadenza crescente; la pagina "Le mie scadenze" è la dashboard del dipendente (corsi da fare in ordine di scadenza). *Motivo:* copre "filtrare per scadenza" e "visualizzare le proprie scadenze" senza una pagina in più.
12. **Data di assegnazione.** Proposta: facoltativa nel corpo del `POST`, se manca vale oggi; la scadenza è obbligatoria e ≥ data di assegnazione. *Motivo:* comodo per i dati di prova e per le assegnazioni registrate in ritardo.
13. **Stesso corso assegnato due volte allo stesso dipendente.** **Modificato dall'utente: tolto.** Nessun controllo sui doppioni. *Motivo:* la traccia non lo chiede.
14. **Assegnare a un utente che non è un Dipendente.** Proposta: 404 "Dipendente non trovato" se l'id non esiste o è un Referente. *Motivo:* per l'API "dipendente" è solo un utente con ruolo Dipendente.
15. **Cosa si modifica con `PUT /assegnazioni-corsi/:id`.** Corso, dipendente, data di assegnazione e scadenza, solo se lo stato è Assegnato o Scaduto; lo stato non si cambia con il `PUT` (solo con `/completa` e `/annulla`). **Modificato dall'utente:** nel `PUT` valgono le validazioni della traccia: corso presente (obbligatorio ed esistente, altrimenti 400/404), dipendente valido (obbligatorio, esistente e con ruolo Dipendente, altrimenti 400/404), scadenza non prima dell'assegnazione (400). Il controllo "corso non attivo" resta solo sulle **nuove** assegnazioni (`POST`), come dice la traccia. *Motivo:* le transizioni di stato restano in un posto solo e le validazioni sono quelle della traccia, né più né meno.
16. **Durata in ore.** Proposta: numero intero > 0. *Motivo:* basta per corsi interni ed è più semplice da validare dei decimali.
17. **Logout.** Proposta: solo nel frontend (si cancella il token da `localStorage`), nessun endpoint. *Motivo:* il JWT è senza stato; la traccia dice "se previsto dalla tecnologia".
18. **Dashboard.** Proposta: due pagine diverse (`dashboard-dipendente.html`, `dashboard-referente.html`) scelte da `paginaIniziale(ruolo)`, con i collegamenti alle funzioni del ruolo (e, per il Dipendente, le sue scadenze); niente contatori, che la traccia non chiede. *Motivo:* contenuti diversi e controllo del ruolo semplice con `proteggiPagina('Ruolo')`.

**Verifica richiesta dall'utente – elenco dei dipendenti:** c'è. Endpoint `GET /api/utenti/dipendenti` (n. 4, solo Referente, dichiarato prima di eventuali rotte `/api/utenti/:id`) e pagina `dipendenti.html` (n. 9).

---

## 9. Cosa adattare e cosa riusare dello scheletro

### Da adattare

| Dove | Cosa |
|---|---|
| `db/schema.sql` | CHECK del ruolo (`'Dipendente'`, `'Referente'`); nuove tabelle `corsi` e `assegnazioni_corsi`; DROP in ordine inverso in testa |
| `db/seed.sql` | utenti: almeno 1 Referente e 3-4 Dipendenti (uno senza assegnazioni, per l'elenco vuoto); corsi di 3-4 categorie, uno non attivo e uno senza assegnazioni (eliminabile); assegnazioni in tutti gli stati e in mesi diversi (scadute = `Assegnato` con scadenza passata) |
| `api/server.js` | `soloResponsabili` → `soloReferenti`; nuovo `soloDipendenti` (copiato) per `/completa`; le 14 rotte nuove |
| `api/mock/mock.http` | login come Referente e come Dipendente, una richiesta per ogni caso (ok ed errori) |
| `frontend/js/menu.js` | `NOME_APP = 'Academy aziendale'`; `VOCI_MENU` per `Dipendente` e `Referente`; `paginaIniziale` con le due dashboard |
| `frontend/css/stile.css` | classi `stato-assegnato`, `stato-completato`, `stato-scaduto`, `stato-annullato` (e `stato-attivo`, `stato-non-attivo` per i corsi) al posto di in-attesa/approvato/rifiutato |
| `frontend/home.html` | sostituita dalle dashboard (o rimossa a fine lavoro) |
| `README.md`, `CLAUDE.md` | nome dell'app, ruoli, credenziali di test, stato del progetto |

### Da riusare così com'è

- `docker-compose.yml` (PostgreSQL + pgAdmin), `api/.env.example`.
- In `server.js`: `logChiamate`, `autentica`, `leggiCorpo`, `leggiId`, `dataValida`, `formattaUtente`, `register`, `login`, `/me`, 404, gestore 500, `express.static`, il parser delle colonne `DATE` come testo.
- Nel frontend: `login.html`, `registrazione.html`, `js/api.js` (`chiamaApi`, 401 → login), le funzioni di `menu.js` (`proteggiPagina`, `creaCella`, `creaPulsante`, `creaEtichettaStato`, `mostraMessaggio`, tema chiaro/scuro), lo stile comune.
