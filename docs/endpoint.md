# Endpoint – Academy aziendale

> Piano della fase **api** (`/piano api`). Nessun codice: è l'elenco da cui partono i comandi `/endpoint`.
> Fonti: `traccia-esame.md` (sezione "API attese"), `docs/analisi-traccia.md` (decisioni approvate), `docs/modello-dati.md`.
> Regola generale: la traccia **alla lettera**. Non ci sono `DELETE /api/assegnazioni-corsi/:id`, endpoint per le categorie,
> controlli sui doppioni né un endpoint di logout (decisioni 3, 7, 13, 17 dell'analisi).

Utenti del seed usati negli esempi (password `Password123!`):

| id | Utente | Ruolo |
|---|---|---|
| 1 | Laura Bianchi (`referente.laura@azienda.it`) | Referente |
| 2 | Marco Ferri (`referente.marco@azienda.it`) | Referente |
| 3 | Giulia Rossi (`dipendente.giulia@azienda.it`) | Dipendente |
| 4 | Luca Verdi (`dipendente.luca@azienda.it`) | Dipendente |
| 5 | Sara Conti (`dipendente.sara@azienda.it`) | Dipendente |
| 6 | Paolo Esposito (`dipendente.paolo@azienda.it`) | Dipendente, senza assegnazioni |

---

## 1. Tabella riassuntiva

**Legenda.** Auth: serve il token (`autentica`, altrimenti **401**). Stato: ✅ fatto, ⏳ da fare.

| # | Metodo | Percorso | Auth | Ruoli | Stato |
|---|---|---|---|---|---|
| – | GET | `/api/salute` | no | tutti | ✅ |
| 1 | POST | `/api/utenti/register` | no | ospite | ✅ |
| 2 | POST | `/api/utenti/login` | no | ospite | ✅ |
| 3 | GET | `/api/utenti/me` | sì | tutti | ✅ |
| 4 | GET | `/api/utenti/dipendenti` | sì | Referente | ✅ |
| 5 | GET | `/api/corsi` | sì | Referente | ✅ |
| 6 | GET | `/api/corsi/:id` | sì | Referente | ✅ |
| 7 | POST | `/api/corsi` | sì | Referente | ✅ |
| 8 | PUT | `/api/corsi/:id` | sì | Referente | ✅ |
| 9 | PUT | `/api/corsi/:id/disattiva` | sì | Referente | ✅ |
| 10 | DELETE | `/api/corsi/:id` | sì | Referente | ✅ |
| 11 | GET | `/api/assegnazioni-corsi` | sì | Dipendente (solo le sue), Referente (tutte) | ✅ |
| 12 | GET | `/api/assegnazioni-corsi/:id` | sì | Dipendente (solo la sua), Referente | ✅ |
| 13 | POST | `/api/assegnazioni-corsi` | sì | Referente | ✅ |
| 14 | PUT | `/api/assegnazioni-corsi/:id` | sì | Referente | ✅ |
| 15 | PUT | `/api/assegnazioni-corsi/:id/completa` | sì | Dipendente (solo la sua) | ✅ |
| 16 | PUT | `/api/assegnazioni-corsi/:id/annulla` | sì | Referente | ✅ |
| 17 | GET | `/api/statistiche/academy` | sì | Referente | ✅ |

**Totale:** 17 endpoint della traccia (17 fatti, 0 da fare), più `/api/salute`.

---

## 2. Regole comuni a tutti gli endpoint

- **401**: token mancante, scaduto o non valido (`autentica`, c'è già).
- **403 per ruolo**: sulle rotte "solo Referente" lo dà il middleware `soloReferenti` (c'è già); su `/completa` lo dà `soloDipendenti` (copia di `soloReferenti`, fatta con l'endpoint 15). Il middleware viene eseguito prima della rotta, quindi il 403 per ruolo arriva prima del 400.
- **Dentro la rotta** l'ordine è 400 (dati) → 404 (non esiste) → 403 (non è tua) → 409 (lo stato non lo permette).
- **`:id`** si legge con `leggiId`: se non è un intero tra 1 e 2147483647 → 400 "Id non valido".
- **Date** con `dataValida` (`AAAA-MM-GG` esistente), altrimenti 400.
- Ruolo e id dell'utente si leggono **sempre** da `req.utente`, mai dal corpo o dalla query.
- Query parametrizzate, colonne scritte una per una (mai `SELECT *`), mai `password_hash` nelle risposte.
- **Stato "Scaduto" calcolato in lettura** (decisione 4): nelle risposte, un'assegnazione `Assegnato` con `data_scadenza < CURRENT_DATE` esce come `Scaduto`; il filtro `stato=Scaduto` usa la stessa condizione. Nel database si scrivono solo Assegnato, Completato, Annullato.
- **Nomi dei campi nelle risposte**: quelli delle colonne (`corso_id`, `data_scadenza`...). Fanno eccezione le statistiche, in camelCase come nell'esempio della traccia.
- Errori sempre come `{ "errore": "messaggio" }`, come nello scheletro.

---

## 3. Dettaglio degli endpoint

### 1-3. Autenticazione ✅ (già nello scheletro)

| # | Endpoint | Input | Risposta OK | Errori |
|---|---|---|---|---|
| 1 | `POST /api/utenti/register` | corpo: `nome`, `cognome`, `email`, `password` | 201 + utente (ruolo sempre `Dipendente`) | 400 campi mancanti o password fuori 8-72 byte, 409 email già usata |
| 2 | `POST /api/utenti/login` | corpo: `email`, `password` | 200 `{ token, utente }` | 400 campi mancanti, 401 "Credenziali non valide" |
| 3 | `GET /api/utenti/me` | – | 200 utente del token | 401 |

### 4. `GET /api/utenti/dipendenti` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente (`soloReferenti`) |
| Input | nessuno |
| Risposta OK | 200, array di `{ id, nome, cognome, email, ruolo }` (`formattaUtente`) dei soli utenti con ruolo `Dipendente`, in ordine di cognome e nome. Nel seed: Giulia, Luca, Sara, Paolo |
| Errori | 401, 403 (Dipendente) |
| Sicurezza | mai `password_hash`; i Referenti non compaiono |
| Nota | va dichiarato dopo `/me` e **prima** di un eventuale `/api/utenti/:id` (che la traccia non chiede, quindi non c'è) |

### 5. `GET /api/corsi` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | query facoltative: `categoria` (testo), `attivo` (`true` / `false`) |
| Risposta OK | 200, array di corsi (`corso_id`, `titolo`, `descrizione`, `categoria`, `durata_ore`, `obbligatorio`, `attivo`) ordinati per titolo. Esempio: `?categoria=Sicurezza` → corsi 1 e 2; `?attivo=false` → corso 7 |
| Errori | 400 se `attivo` non è `true` né `false` ("Il filtro attivo deve essere true o false") o se `categoria` è ripetuta ("Il filtro categoria non è valido"); 401, 403. Un filtro vuoto (`?categoria=`) vale come nessun filtro; una categoria che non c'è dà `[]` |
| Sicurezza | il Dipendente non vede il catalogo (decisione 9) |

### 6. `GET /api/corsi/:id` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | percorso: `id` |
| Risposta OK | 200, il corso (stessi campi del 5) |
| Errori | 400 id non valido, 404 "Corso non trovato", 401, 403 |

### 7. `POST /api/corsi` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | corpo: `titolo` (obbligatorio, max 100), `descrizione` (facoltativa), `categoria` (obbligatoria, max 50), `durata_ore` (intero > 0), `obbligatorio` (booleano, facoltativo → `false`), `attivo` (booleano, facoltativo → `true`) |
| Risposta OK | 201, il corso creato |
| Errori | 400 "Titolo obbligatorio" / "Categoria obbligatoria" (anche solo spazi) / "Il titolo può avere al massimo 100 caratteri" / "La categoria può avere al massimo 50 caratteri" / "La descrizione deve essere un testo" / "La durata deve essere un numero intero maggiore di zero" (anche `"4"` come testo, `2.5`, oltre 2147483647) / "Obbligatorio deve essere true o false" / "Attivo deve essere true o false" / "JSON non valido"; 401, 403 |
| Sicurezza | validazioni della traccia lato server con `leggiDatiCorso` (riusata dal `PUT`); testi puliti con `trim` |

### 8. `PUT /api/corsi/:id` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | percorso: `id`; corpo: tutti i campi del 7, `attivo` compreso (è così che si riattiva un corso, decisione 8) |
| Risposta OK | 200, il corso modificato |
| Errori | 400 "Id non valido" e gli stessi del 7 (stessa funzione `leggiDatiCorso`), 404 "Corso non trovato", 401, 403. Ordine: id → corpo → esistenza |
| Note | nel `PUT` `obbligatorio` e `attivo` sono **obbligatori**: se mancano 400 "Obbligatorio deve essere true o false" / "Attivo deve essere true o false", così un corso non attivo non si riattiva per sbaglio (nel `POST` restano facoltativi). Una sola query `UPDATE ... RETURNING`: nessuna riga = 404 |
| Nota | disattivare un corso non tocca le assegnazioni già esistenti |

### 9. `PUT /api/corsi/:id/disattiva` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | percorso: `id`; nessun corpo |
| Risposta OK | 200, il corso con `attivo = false` (anche se era già non attivo: il risultato è lo stesso) |
| Errori | 400, 404, 401, 403 |

### 10. `DELETE /api/corsi/:id` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | percorso: `id` |
| Risposta OK | 204 senza corpo. Esempio: corso 8 "Public speaking" (nessuna assegnazione) |
| Errori | 400, 404, 401, 403, **409** "Il corso ha assegnazioni collegate: non si può eliminare, si può solo disattivare" (es. corso 1) |
| Sicurezza | controllo nell'API (`count(*)` delle assegnazioni, di qualunque stato) **e** `ON DELETE RESTRICT` nel database; l'errore `23503` del database diventa anch'esso 409. Ordine: 400 → 404 → 409 |

### 11. `GET /api/assegnazioni-corsi` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Dipendente e Referente (solo `autentica`) |
| Input | query facoltative: `stato` (uno dei 4 stati), `categoria` (testo), `corso_id` (intero), `scadenza_entro` (`AAAA-MM-GG`), `dipendente_id` (intero, **solo Referente**) |
| Risposta OK | 200, array di assegnazioni con i dati del corso e del dipendente (JOIN): `assegnazione_id`, `corso_id`, `titolo`, `categoria`, `durata_ore`, `dipendente_id`, `nome`, `cognome`, `data_assegnazione`, `data_scadenza`, `stato` (con Scaduto calcolato), `data_completamento`; ordinate per `data_scadenza` crescente |
| Stato Scaduto | **calcolato nella query**, nella risposta e nel filtro. Nella `SELECT` la colonna `stato` vale `'Scaduto'` quando `stato = 'Assegnato' AND data_scadenza < CURRENT_DATE`, altrimenti il valore salvato. Il filtro `stato=Scaduto` usa la stessa condizione (`stato = 'Assegnato' AND data_scadenza < CURRENT_DATE`); `stato=Assegnato` prende solo `stato = 'Assegnato' AND data_scadenza >= CURRENT_DATE`; Completato e Annullato si confrontano con il valore salvato. Esempio (oggi 2026-12-09): `?stato=Scaduto` → assegnazioni 3, 8, 13 |
| Errori | 400 se `stato` non è tra i 4 (scritto esattamente così, maiuscola compresa), `corso_id` / `dipendente_id` non interi (solo per il Referente: al Dipendente il `dipendente_id` viene ignorato anche se non valido), `scadenza_entro` non è una data esistente, `categoria` ripetuta; 401. Filtro vuoto = nessun filtro |
| Sicurezza | se il ruolo è Dipendente, il server aggiunge `dipendente_id = req.utente.id` e **ignora** il `dipendente_id` della query (decisione 10). Esempio: Giulia vede solo le assegnazioni 1-6; Paolo riceve `[]` |

### 12. `GET /api/assegnazioni-corsi/:id` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Dipendente (solo la sua), Referente |
| Input | percorso: `id` |
| Risposta OK | 200, l'assegnazione con i campi del 11 più `descrizione` e `obbligatorio` del corso |
| Stato Scaduto | **calcolato nella query**, come nel 11: `'Scaduto'` se `stato = 'Assegnato' AND data_scadenza < CURRENT_DATE`, altrimenti il valore salvato. Esempio: assegnazione 3 di Giulia → `Scaduto` |
| Errori | 400 "Id non valido", 404 "Assegnazione non trovata", **403** "Puoi vedere solo le tue assegnazioni" se un Dipendente chiede un'assegnazione non sua (Giulia → assegnazione 7 di Luca), 401 |

### 13. `POST /api/assegnazioni-corsi` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | corpo: `corso_id` (obbligatorio), `dipendente_id` (obbligatorio), `data_assegnazione` (facoltativa → oggi, decisione 12), `data_scadenza` (obbligatoria, ≥ data di assegnazione) |
| Risposta OK | 201, l'assegnazione creata con stato `Assegnato` |
| Errori | 400 "Il corso è obbligatorio (corso_id intero positivo)" / "Il dipendente è obbligatorio (dipendente_id intero positivo)" / "La data di assegnazione deve essere una data AAAA-MM-GG" / "La data di scadenza è obbligatoria (AAAA-MM-GG)" / "La data di scadenza non può essere precedente alla data di assegnazione" / "JSON non valido"; 404 "Corso non trovato", 404 "Dipendente non trovato" (anche se l'id è di un Referente, decisione 14); 401, 403; **409** "Il corso non è attivo" (es. corso 7). Ordine: 400 → 404 corso → 404 dipendente → 409 |
| Note | validazioni del corpo in `leggiDatiAssegnazione` (riusata dal `PUT`); `corso_id` e `dipendente_id` numeri JSON interi; data di assegnazione mancante o vuota = `CURRENT_DATE` letta dal database; nella risposta lo stato è calcolato con il `CASE` dell'elenco (scadenza già passata → "Scaduto") |
| Sicurezza | lo stato non arriva dal client: è sempre `Assegnato`; nessun controllo sui doppioni |

### 14. `PUT /api/assegnazioni-corsi/:id` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | percorso: `id`; corpo: `corso_id`, `dipendente_id`, `data_assegnazione`, `data_scadenza` (tutti obbligatori) |
| Risposta OK | 200, l'assegnazione modificata (lo stato non cambia; con una scadenza futura uno Scaduto torna Assegnato da solo, perché è calcolato) |
| Errori | 400 "Id non valido", gli stessi del 13 (`leggiDatiAssegnazione`) e "La data di assegnazione è obbligatoria (AAAA-MM-GG)"; 404 "Assegnazione non trovata" / "Corso non trovato" / "Dipendente non trovato"; 401, 403; **409** "Si possono modificare solo le assegnazioni Assegnate o Scadute". Ordine: 400 → 404 assegnazione → 404 corso → 404 dipendente → 409 |
| Sicurezza | `UPDATE ... WHERE assegnazione_id = $5 AND stato = 'Assegnato'`: controllo e modifica nella stessa query; se nel frattempo è stata completata o annullata, 0 righe → 409. Lo stato nella risposta è calcolato con il `CASE` dell'elenco |
| Nota | il controllo "corso non attivo" **non** si fa qui, solo sulle nuove assegnazioni (decisione 15). Lo stato si cambia solo con `/completa` e `/annulla` |

### 15. `PUT /api/assegnazioni-corsi/:id/completa` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Dipendente (`soloDipendenti`), solo sulla propria assegnazione |
| Input | percorso: `id`; nessun corpo (la data la mette il server) |
| Risposta OK | 200, l'assegnazione con stato `Completato` e `data_completamento = CURRENT_DATE` |
| Errori | 400; 404; **403** se non è sua (o se chiama un Referente); **409** se lo stato non è Assegnato o Scaduto (es. assegnazione 1, già Completata); **409** se oggi è prima della data di assegnazione |
| Esempio | Giulia, assegnazione 4: 200, poi una seconda volta 409 |

### 16. `PUT /api/assegnazioni-corsi/:id/annulla` ✅

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | percorso: `id`; nessun corpo |
| Risposta OK | 200, l'assegnazione con stato `Annullato` |
| Errori | 400, 404, 401, 403; **409** se è Completata o già Annullata (es. assegnazione 5) |

### 17. `GET /api/statistiche/academy` ✅ (requisito avanzato)

| Voce | Contenuto |
|---|---|
| Ruoli | Referente |
| Input | query facoltative: `mese` (`AAAA-MM`), `categoria`, `dipendente_id` |
| Risposta OK | 200, array `{ mese, categoria, numeroAssegnazioni, numeroCompletamenti, percentualeCompletamento }` come nell'esempio della traccia. Esempio: `?mese=2026-09&categoria=Sicurezza` → 3 assegnate, 2 completate, 66.67 |
| Errori | 400 filtri non validi, 401, 403 |
| Nota | regole di conteggio approvate con `/avanzato` (sezione 7 dell'analisi): mese della data di assegnazione, annullate escluse, percentuale con 2 decimali come numero; nessun grafico. Spiegazione della query in `docs/spiegazioni/requisito-avanzato.md` |

---

## 4. Ordine di implementazione

Prima le letture semplici, poi elenco e dettaglio, poi creazione, modifica, eliminazione, poi le azioni riservate, per ultimo il requisito avanzato.

| Passo | Endpoint | Comando |
|---|---|---|
| 1 | elenco dipendenti | `/endpoint GET /api/utenti/dipendenti` |
| 2 | catalogo corsi | `/endpoint GET /api/corsi` |
| 3 | dettaglio corso | `/endpoint GET /api/corsi/:id` |
| 4 | elenco assegnazioni | `/endpoint GET /api/assegnazioni-corsi` |
| 5 | dettaglio assegnazione | `/endpoint GET /api/assegnazioni-corsi/:id` |
| 6 | crea corso | `/endpoint POST /api/corsi` |
| 7 | crea assegnazione | `/endpoint POST /api/assegnazioni-corsi` |
| 8 | modifica corso | `/endpoint PUT /api/corsi/:id` |
| 9 | modifica assegnazione | `/endpoint PUT /api/assegnazioni-corsi/:id` |
| 10 | elimina corso | `/endpoint DELETE /api/corsi/:id` |
| 11 | disattiva corso | `/endpoint PUT /api/corsi/:id/disattiva` |
| 12 | completa (Dipendente) | `/endpoint PUT /api/assegnazioni-corsi/:id/completa` |
| 13 | annulla (Referente) | `/endpoint PUT /api/assegnazioni-corsi/:id/annulla` |
| 14 | statistiche | `/avanzato` (decisioni, poi l'endpoint) |

### Ordine delle rotte in `server.js`

Le rotte con un percorso fisso vanno dichiarate **prima** di quelle con `:id`, altrimenti Express prende la parola fissa per un id:

- `/api/utenti/me` e `/api/utenti/dipendenti` prima di qualsiasi `/api/utenti/:id` (oggi non ce ne sono).
- `/api/corsi/:id/disattiva` e `/api/assegnazioni-corsi/:id/completa` / `/annulla` hanno un pezzo in più rispetto a `/:id`, quindi non si confondono; per ordine si scrivono comunque dopo la rotta `/:id` dello stesso metodo, raggruppate per risorsa (prima i corsi, poi le assegnazioni, poi le statistiche).
