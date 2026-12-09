# Frontend – Academy aziendale

> Piano della fase **frontend** (`/piano frontend`). Nessun codice: è l'elenco da cui partono i comandi `/pagina`.
> Fonti: `traccia-esame.md` ("Pagine e funzionalità da sviluppare", "Requisiti dell'interfaccia utente"),
> `docs/analisi-traccia.md` (sezione 5, pagine; decisioni 9 e 11), `docs/endpoint.md` (17 endpoint, tutti ✅).
> Regola generale: la traccia **alla lettera**. Nessuna pagina in più, nessun grafico (scelta del 9/12/2026).

Tecnologia: HTML + CSS + JavaScript puro, servito da Express (`express.static`), stile esplicito di `docs/metodo/regole-stile-codice.md`.
Ogni pagina: riga del tema nello `<head>` prima del foglio di stile, `<nav id="menu" class="menu">`, poi `api.js`, `menu.js` e il suo `js/<pagina>.js`.
Dati dell'API sempre con `textContent` / `createElement`, mai `innerHTML`.

Utenti per provare (password `Password123!`): Referente `referente.laura@azienda.it`; Dipendente `dipendente.giulia@azienda.it` (ha assegnazioni in tutti gli stati), `dipendente.paolo@azienda.it` (nessuna assegnazione: prova delle tabelle vuote).

---

## 1. Cosa c'è già e cosa manca

### Base comune (dallo scheletro): c'è ✅ – non serve `/frontend-base`

| File | Cosa fa | Stato |
|---|---|---|
| `login.html` + `js/login.js` | login, messaggio "Credenziali non valide", salva token e utente, va a `paginaIniziale(ruolo)` | ✅ |
| `registrazione.html` + `js/registrazione.js` | registrazione (il ruolo lo mette il server: Dipendente) | ✅ |
| `js/api.js` | `chiamaApi(percorso, opzioni)` con il token, ritorno al login sul 401, sessione in `localStorage`, `formattaData`, `formattaPeriodo` | ✅ |
| `js/menu.js` | menu per ruolo, `proteggiPagina`, `esciDallApp` (logout: toglie il token), `creaCella`, `creaPulsante`, `creaEtichettaStato`, `mostraMessaggio`, `creaPulsanteTema` | ✅ |
| `css/stile.css` | stile comune, tema chiaro/scuro con le variabili in `:root` | ✅ |
| `home.html` + `js/home.js` | pagina protetta di esempio | tolta nel passo 1 ✅ |

### Adattamento alla traccia ✅ (fatto nel passo 1, con la dashboard del Dipendente)

| Dove | Oggi (scheletro) | Da fare |
|---|---|---|
| `menu.js` → `NOME_APP` | "App d'esame" | "Academy aziendale" (anche nel `<title>` di login e registrazione) |
| `menu.js` → `VOCI_MENU` | ruoli `Dipendente` e `Responsabile`, solo "Home" | ruoli `Dipendente` e `Referente`, voci della sezione 3 |
| `menu.js` → `paginaIniziale(ruolo)` | sempre `home.html` | Dipendente → `dashboard-dipendente.html`; Referente → `dashboard-referente.html` (un `if` per ruolo) |
| `stile.css` → classi `stato-...` | `stato-in-attesa`, `stato-approvato`, `stato-rifiutato` | `stato-assegnato`, `stato-completato`, `stato-scaduto`, `stato-annullato`; più due per il corso: `stato-attivo`, `stato-non-attivo` |
| `home.html`, `js/home.js` | esempio | eliminati (nessun link punta più lì) |

---

## 2. Le pagine

**Legenda.** Stato: ✅ fatto, ⏳ da fare. "Tendina categorie": non c'è un endpoint per le categorie (decisione 3), quindi le categorie si ricavano dai dati già caricati (valori distinti).

| # | File | Ruolo | Contenuto | Chiamate API | Stato |
|---|---|---|---|---|---|
| 1 | `login.html` | ospite | email, password, errore comprensibile, link alla registrazione | `POST /api/utenti/login` | ✅ |
| 2 | `registrazione.html` | ospite | nome, cognome, email, password | `POST /api/utenti/register` | ✅ |
| 3 | `dashboard-dipendente.html` | Dipendente | saluto; collegamento a "I miei corsi"; **le mie scadenze**: i corsi ancora da fare (Scaduti in evidenza, poi Assegnati), in ordine di scadenza, con titolo, categoria, scadenza, stato e link al dettaglio (decisione 11) | `GET /api/assegnazioni-corsi?stato=Scaduto`, `GET /api/assegnazioni-corsi?stato=Assegnato` (già ordinate per scadenza) | ✅ |
| 4 | `miei-corsi.html` | Dipendente | tabella dei corsi assegnati con **titolo, categoria, durata, data di assegnazione, scadenza, stato, data di completamento**; filtri **stato** (tutti i 4 stati: così vede completati, da fare, scaduti), **categoria** (tendina dalle sue assegnazioni), **scadenza entro** (data); pulsanti "Dettaglio" e "Completa" (solo su Assegnato e Scaduto); messaggio "Nessun corso" se vuota | `GET /api/assegnazioni-corsi?stato=&categoria=&scadenza_entro=`, `PUT /api/assegnazioni-corsi/:id/completa` | ✅ |
| 5 | `dettaglio-corso.html?id=…` | Dipendente | tutti i dati dell'assegnazione e del corso (anche descrizione e obbligatorio); pulsante "Segna come completato" solo se Assegnato o Scaduto; dopo il clic mostra il nuovo stato e la data; errori 403/404/409 come messaggio | `GET /api/assegnazioni-corsi/:id`, `PUT /api/assegnazioni-corsi/:id/completa` | ✅ |
| 6 | `dashboard-referente.html` | Referente | saluto e collegamenti alle sue funzioni: Catalogo corsi, Nuovo corso, Assegnazioni, Nuova assegnazione, Dipendenti, Statistiche | nessuna (i dati dell'utente sono già nella sessione) | ✅ |
| 7 | `corsi.html` | Referente | catalogo con **titolo, descrizione, categoria, durata, obbligatorio, attivo/non attivo**; filtri **categoria** e **attivo**; pulsanti "Nuovo corso", "Modifica", "Disattiva" (solo se attivo), "Elimina" (il 409 "ha assegnazioni collegate" diventa un messaggio) | `GET /api/corsi?categoria=&attivo=`, `PUT /api/corsi/:id/disattiva`, `DELETE /api/corsi/:id` | ✅ |
| 8 | `corso-form.html` (con `?id=` per modificare) | Referente | stesso form per nuovo e modifica: titolo, descrizione, categoria, durata in ore, obbligatorio, attivo (in modifica serve anche per riattivare); controlli anche nel browser (`required`, `min="1"`), ma gli errori 400 dell'API si mostrano comunque | `GET /api/corsi/:id`, `POST /api/corsi`, `PUT /api/corsi/:id` | ✅ |
| 9 | `assegnazioni.html` | Referente | tabella con **dipendente, corso, data di assegnazione, scadenza, stato, data di completamento**; filtri **dipendente**, **corso**, **categoria**, **stato**; pulsanti "Nuova assegnazione", "Modifica" e "Annulla" (solo su Assegnato e Scaduto) | `GET /api/assegnazioni-corsi?dipendente_id=&corso_id=&categoria=&stato=`, `PUT /api/assegnazioni-corsi/:id/annulla`; per le tendine `GET /api/utenti/dipendenti`, `GET /api/corsi` | ✅ |
| 10 | `assegnazione-form.html` (con `?id=` per modificare) | Referente | tendina dipendenti, tendina **solo corsi attivi**, data di assegnazione (facoltativa nel nuovo: se vuota vale oggi), data di scadenza; in modifica, se il corso dell'assegnazione nel frattempo è stato disattivato, compare lo stesso nella tendina (la modifica lo permette, decisione 15) | `GET /api/utenti/dipendenti`, `GET /api/corsi?attivo=true`, `GET /api/assegnazioni-corsi/:id`, `POST /api/assegnazioni-corsi`, `PUT /api/assegnazioni-corsi/:id` | ✅ |
| 11 | `dipendenti.html` | Referente | elenco dei dipendenti (nome, cognome, email); da ogni riga un link alle sue assegnazioni (`assegnazioni.html?dipendente_id=…`) | `GET /api/utenti/dipendenti` | ⏳ |
| 12 | `statistiche.html` | Referente | filtri **mese** (`<input type="month">`, che manda già `AAAA-MM`), **categoria**, **dipendente**; tabella mese, categoria, assegnati, completati, percentuale (es. "66,67%"); "Nessun dato" se la risposta è `[]`; **nessun grafico** | `GET /api/statistiche/academy?mese=&categoria=&dipendente_id=`; per le tendine `GET /api/corsi`, `GET /api/utenti/dipendenti` | ⏳ |

**Totale:** 12 pagine, 10 fatte, 2 da fare.

---

## 3. Il menu per ogni ruolo

Il menu mostra solo le voci del ruolo collegato (`VOCI_MENU`), più il pulsante del tema e "Esci". Le pagine di dettaglio e i form si aprono dai pulsanti, non dal menu.

| Ruolo | Voci | Pagina dopo il login |
|---|---|---|
| ospite | Accedi, Registrati | – |
| Dipendente | Dashboard, I miei corsi | `dashboard-dipendente.html` |
| Referente | Dashboard, Corsi, Assegnazioni, Dipendenti, Statistiche | `dashboard-referente.html` |

Ogni pagina protetta chiama per prima cosa `proteggiPagina('Dipendente')` o `proteggiPagina('Referente')`: senza login si va al login; con il ruolo sbagliato si torna alla propria pagina iniziale. È solo comodità: la protezione vera è nell'API (403).

---

## 4. Ordine di implementazione

Prima i casi d'uso principali del Dipendente (sono pochi e chiudono il giro "vedo → completo"), poi la gestione del Referente (corsi, poi assegnazioni), le statistiche per ultime.

| Passo | Pagina | Comando |
|---|---|---|
| 1 | adattamento della base (sezione 1) + dashboard del Dipendente | `/pagina dashboard-dipendente` |
| 2 | i miei corsi (filtri e "Completa") | `/pagina miei-corsi` |
| 3 | dettaglio del corso assegnato | `/pagina dettaglio-corso` |
| 4 | dashboard del Referente | `/pagina dashboard-referente` |
| 5 | catalogo corsi | `/pagina corsi` |
| 6 | nuovo / modifica corso | `/pagina corso-form` |
| 7 | assegnazioni | `/pagina assegnazioni` |
| 8 | nuova / modifica assegnazione | `/pagina assegnazione-form` |
| 9 | dipendenti | `/pagina dipendenti` |
| 10 | statistiche (requisito avanzato) | `/pagina statistiche` |

Dopo il passo 10: `/checkpoint 5`. Solo se avanza tempo: `/grafica` (le tre anteprime del tema).

**Tempi:** 10 pagine in circa 2 ore e 30 (13:30 – 16:00 nella scaletta; oggi si parte in anticipo). Checkpoint dell'orologio: alle 15:30 tutte le pagine principali.

---

## 5. Controlli da fare in ogni pagina (approvati il 9/12/2026)

1. **Tutti i campi della traccia nelle tabelle.**
   - Assegnazione: titolo del corso, categoria, durata, data di assegnazione, data di scadenza, stato, data di completamento (vuota → "–"); nelle pagine del Referente anche il dipendente.
   - Corso: titolo, descrizione, categoria, durata in ore, obbligatorio (Sì/No), attivo/non attivo.
2. **Messaggi e pulsanti.**
   - Messaggi di errore e di conferma comprensibili (es. "Corso segnato come completato", "Il corso ha assegnazioni collegate: non si può eliminare, si può solo disattivare"), con `mostraMessaggio`.
   - I pulsanti di un'azione non permessa **non compaiono** (es. niente "Completa" su un'assegnazione Annullata o Completata, niente "Annulla"/"Modifica" su Completata o Annullata, niente "Disattiva" su un corso già non attivo).
   - Se l'API risponde comunque con un errore (400, 403, 404, 409), il suo messaggio `errore` viene **sempre mostrato** nella pagina.
