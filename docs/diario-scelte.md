# Diario delle scelte – Academy aziendale

Ogni comando aggiunge qui le sue scelte: cosa si è deciso, perché, e l'alternativa scartata.
Regola generale (dall'analisi): si rispetta la traccia **alla lettera**, senza aggiungere né togliere nulla.

---

## /database – modello dei dati (7/12/2026)

Dettagli completi e diagramma ER: `docs/modello-dati.md`.

### Relazioni e ON DELETE

| Scelta | Perché | Alternativa scartata |
|---|---|---|
| 3 tabelle: `utenti`, `corsi`, `assegnazioni_corsi` | sono le 3 entità del modello suggerito dalla traccia | una tabella `categorie` a parte: la traccia ha la categoria come campo del corso (decisione 3 dell'analisi) |
| `assegnazioni_corsi.corso_id` → `corsi`, 1:N, **ON DELETE RESTRICT** | "un corso non può essere eliminato se ha assegnazioni collegate": lo garantisce anche il database | CASCADE (cancellerebbe le assegnazioni insieme al corso, contro la traccia) |
| `assegnazioni_corsi.dipendente_id` → `utenti`, 1:N, **ON DELETE RESTRICT** | l'app non elimina utenti; se succedesse si perderebbe lo storico delle assegnazioni e delle statistiche | CASCADE, per lo stesso motivo |
| Il ruolo Dipendente di `dipendente_id` lo controlla l'API | una FOREIGN KEY guarda solo che l'id esista, non il ruolo | un trigger: non fatto a lezione |

### Vincoli

| Scelta | Perché | Alternativa scartata |
|---|---|---|
| CHECK `stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')`, scritti come nella traccia | "lo stato deve appartenere all'insieme degli stati previsti" | CHECK con solo i 3 stati salvati: la traccia elenca 4 stati |
| "Scaduto" calcolato in lettura, mai scritto | è sempre giusto senza un processo che aggiorni le righe ogni giorno (decisione 4) | aggiornare lo stato con un UPDATE pianificato |
| CHECK `scadenza_dopo_assegnazione`, `completamento_dopo_assegnazione` | sono due validazioni della traccia; con il nome, l'errore dice quale regola è violata | solo il controllo nell'API |
| CHECK `completamento_solo_se_completato` | coerenza tra stato e data di completamento ("eventuale data di completamento") | nessun vincolo: si potrebbe avere un Completato senza data |
| CHECK `btrim(...) <> ''` su nome, cognome, titolo, categoria | "un corso deve avere un titolo / una categoria": un testo di soli spazi non vale | solo NOT NULL (accetterebbe "   ") |
| CHECK `durata_ore > 0`, tipo INTEGER | "la durata … maggiore di zero"; ore intere (decisione 16) | NUMERIC con decimali |
| Niente UNIQUE su (corso, dipendente) | la traccia non vieta di riassegnare lo stesso corso (decisione 13 tolta) | UNIQUE o controllo dei doppioni |
| `descrizione` facoltativa (NULL) | la traccia non la mette tra le validazioni | NOT NULL |
| DEFAULT: `attivo true`, `obbligatorio false`, `stato 'Assegnato'`, `data_assegnazione CURRENT_DATE` | valori di un corso / di un'assegnazione appena creati (decisione 12) | nessun DEFAULT: il client dovrebbe mandare tutto |
| Tipo `DATE` per le tre date | la traccia parla di date, non di orari | `TIMESTAMPTZ` |
| Ruolo `'Referente'` (non "Referente Academy") | corto, senza spazi (decisione 1) | `'Referente Academy'` |

### Nomi scelti (tabella dei nomi approvata con "ok")

| # | Cosa è | Nome scelto | Alternative scartate |
|---|---|---|---|
| 1 | tabella dei corsi | `corsi` | `corsi_academy`, `catalogo_corsi` |
| 2 | id del corso | `corso_id` | `id_corso`, `id` |
| 3 | titolo | `titolo` | `nome_corso`, `titolo_corso` |
| 4 | descrizione | `descrizione` | `descrizione_corso`, `dettagli` |
| 5 | categoria | `categoria` | `area_formativa`, `tipologia` |
| 6 | durata in ore | `durata_ore` | `ore_previste`, `durata_prevista_ore` |
| 7 | obbligatorio sì/no | `obbligatorio` | `e_obbligatorio`, `corso_obbligatorio` |
| 8 | attivo sì/no | `attivo` | `e_attivo`, `disponibile` |
| 9 | tabella delle assegnazioni | `assegnazioni_corsi` | `assegnazioni`, `corsi_assegnati` |
| 10 | id dell'assegnazione | `assegnazione_id` | `id_assegnazione`, `id` |
| 11 | FK al corso | `corso_id` | `id_corso`, `corso` |
| 12 | FK al dipendente | `dipendente_id` | `utente_id`, `assegnato_a` |
| 13 | data di assegnazione | `data_assegnazione` | `assegnato_il`, `data_inizio` |
| 14 | data di scadenza | `data_scadenza` | `scadenza`, `scade_il` |
| 15 | stato | `stato` | `stato_assegnazione`, `situazione` |
| 16 | data di completamento | `data_completamento` | `completato_il`, `data_fine` |
| 17 | vincolo scadenza | `scadenza_dopo_assegnazione` | `controllo_data_scadenza`, `date_assegnazione_valide` |
| 18 | vincolo completamento | `completamento_dopo_assegnazione` | `controllo_data_completamento`, `date_completamento_valide` |
| 19 | vincolo stato/data | `completamento_solo_se_completato` | `stato_e_completamento_coerenti`, `controllo_stato_completamento` |
| 20 | FK verso corsi | `assegnazioni_corso_fk` | `fk_corso`, `assegnazione_del_corso` |
| 21 | FK verso utenti | `assegnazioni_dipendente_fk` | `fk_dipendente`, `assegnazione_del_dipendente` |

### Dati di prova e autenticazione

| Scelta | Perché | Alternativa scartata |
|---|---|---|
| Email `referente.nome@azienda.it` e `dipendente.nome@azienda.it` (scelta dell'utente) | dall'email si capisce subito il ruolo durante le prove | `nome.cognome@azienda.it` |
| 2 Referenti, 4 Dipendenti, Paolo senza assegnazioni | almeno 2 utenti per ruolo e il caso "elenco vuoto" | – |
| Assegnazioni da settembre a dicembre 2026 con casi limite (scadute, completate dopo la scadenza, a cavallo di due mesi, annullate) | servono a provare filtri, stati e statistiche; settembre/Sicurezza dà 66.67% come l'esempio della traccia | – |
| Hash bcrypt generati con `bcryptjs` (costo 12), uno diverso per utente | password vera e verificabile al login | un solo hash copiato per tutti |
| `soloResponsabili` rinominato `soloReferenti` | il ruolo della traccia è Referente (nome deciso nell'analisi) | tenere il nome dello scheletro |
| Registrazione, login e `/me` lasciati come nello scheletro | le colonne di `utenti` non cambiano; il ruolo lo mette il DEFAULT (Dipendente) | – |

## Endpoint `GET /api/utenti/dipendenti` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | la traccia dà "visualizzare l'elenco dei dipendenti" solo al Referente Academy | aperto anche al Dipendente |
| Solo gli utenti con ruolo `Dipendente` (`WHERE ruolo = $1` con `'Dipendente'`) | è l'elenco dei dipendenti; i Referenti non si assegnano corsi | tutti gli utenti |
| Risposta con `formattaUtente` (`id`, `nome`, `cognome`, `email`, `ruolo`) | riuso della funzione dello scheletro: stessi campi di `/me`, mai `password_hash` | una funzione nuova con nomi di colonna (`utente_id`) |
| Ordine per cognome e nome | elenco facile da leggere e da usare nelle tendine | ordine per id |
| Nessun filtro in query string | la traccia non ne chiede per l'elenco dei dipendenti | ricerca per nome |
| Percorso fisso dichiarato subito dopo `/me` | le rotte fisse vanno prima di un eventuale `/api/utenti/:id` | – |
| Query 3.1 di `db/query-verifica.sql` con la colonna `ruolo` in più | serve a `formattaUtente` | – |

**Nomi scelti:** nessun nome nuovo. Riusati `risultato`, `formattaUtente`, `autentica`, `soloReferenti` e i campi del JSON di `/me`.

## Endpoint `GET /api/corsi` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | la traccia dà la gestione del catalogo solo al Referente; il Dipendente non vede il catalogo (decisione 9) | catalogo visibile a tutti |
| Filtri facoltativi `categoria` e `attivo` | sono i due che la traccia chiede per la lista dei corsi | altri filtri (titolo, obbligatorio): non richiesti |
| Query costruita con due liste, `condizioni` e `valori`; il numero del segnaposto è `valori.length` | i filtri sono facoltativi; nel testo entrano solo parti scritte nel codice, i valori del client passano dai segnaposto (provata anche un'iniezione SQL: 200 `[]`) | 4 query fisse, una per combinazione di filtri; concatenare i valori nel testo (pericoloso) |
| `attivo` accetta solo `true` o `false` (minuscolo), altrimenti 400 | validazione lato server di ogni input | accettare anche `1`, `si`, `TRUE` |
| Filtro vuoto (`?categoria=`, `?attivo=`) = nessun filtro | è ciò che manda la voce "Tutte" di una tendina | 400 sul filtro vuoto |
| `categoria` ripetuta nell'indirizzo → 400 | Express la passa come lista, non come testo | usare il primo valore |
| Categoria uguale esatta | nella pagina arriva da una tendina con i valori veri | `ILIKE` (ricerca parziale): non richiesta |
| Risposta con le colonne così come sono (`risultato.rows`) | nomi delle colonne nelle risposte (regola di `docs/endpoint.md`) | una funzione `formattaCorso` |
| `SELECT_CORSI` come testo fisso | si riusa per `GET /api/corsi/:id` | ripetere le colonne in ogni rotta |
| Ordine per titolo | catalogo facile da leggere | ordine per id |
| Query 5.1 e 5.2 in `db/query-verifica.sql` (filtri insieme, nessun filtro) | 3.2 e 3.3 provavano già i filtri da soli | – |

**Nomi scelti:**

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | testo fisso con la SELECT dei corsi | `SELECT_CORSI` | `COLONNE_CORSI`, `QUERY_CORSI` |
| 2 | lista delle condizioni del WHERE | `condizioni` | `filtri`, `partiWhere` |
| 3 | lista dei valori per i segnaposto | `valori` | `parametri`, `valoriFiltri` |
| 4 | testo completo della query | `testoQuery` | `sql`, `query` |
| 5 | filtro categoria dalla query string | `filtroCategoria` (scelta dell'utente) | `categoria`, `categoriaCercata` |
| 6 | filtro attivo dalla query string | `filtroAttivo` (scelta dell'utente) | `attivo`, `testoAttivo` |
| 7 | messaggio 400 per attivo | "Il filtro attivo deve essere true o false" | "Valore di attivo non valido", "Filtro attivo non valido: usa true o false" |
| 8 | messaggio 400 per categoria | "Il filtro categoria non è valido" | "Categoria non valida", "Indica una sola categoria" |

**Convenzione decisa dall'utente:** d'ora in poi le variabili che leggono un filtro dalla query string si chiamano `filtro` + nome (`filtroStato`, `filtroCorsoId`, `filtroDipendenteId`, `filtroMese`...).

## Endpoint `GET /api/corsi/:id` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | il Dipendente non vede il catalogo (decisione 9); i dati del corso li vede dentro le sue assegnazioni | aperto a tutti |
| Id letto con `leggiId` dello scheletro: 400 "Id non valido" per `abc`, `0`, `-1`, `1.5`, `007`, numeri oltre 2147483647 | validazione del percorso prima di toccare il database | lasciare l'errore a PostgreSQL (500) |
| 404 "Corso non trovato" se la query non trova righe | la risorsa non esiste | 200 con `null` |
| Anche i corsi non attivi si vedono | il Referente deve poterli aprire per modificarli o riattivarli | 404 sui non attivi |
| Query = `SELECT_CORSI` + `WHERE corso_id = $1` | stesse colonne dell'elenco, scritte una volta sola | ripetere le colonne |
| Risposta: la riga così com'è (`risultato.rows[0]`) | nomi delle colonne, come l'elenco | una funzione di formattazione |

**Nomi scelti:** nessun nome nuovo. `id` e "Id non valido" vengono dall'esempio d'uso di `leggiId` nello scheletro, "Corso non trovato" dal piano in `docs/endpoint.md`; riusati `SELECT_CORSI` e `risultato`.

## Endpoint `GET /api/assegnazioni-corsi` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo `autentica`, senza middleware di ruolo | la usano tutti e due i ruoli; cambia solo quali righe si vedono | due rotte separate |
| Dipendente: `dipendenteId` = id del token, il `dipendente_id` dell'indirizzo si ignora (anche se non valido) | "un dipendente può vedere solo i corsi assegnati a sé" (decisione 10): Giulia con `?dipendente_id=4` vede sempre solo le sue | 403 se il Dipendente manda `dipendente_id` |
| Referente: `dipendente_id` facoltativo, validato con `leggiId` | filtro "dipendente, solo per referenti" della traccia | – |
| "Scaduto" calcolato con un `CASE` nella SELECT; il filtro usa la stessa condizione; `stato=Assegnato` prende solo le non scadute | decisione 4: nessun processo notturno che aggiorni le righe; uno Scaduto non deve uscire anche tra gli Assegnati | salvare "Scaduto" nel database |
| Le condizioni di Scaduto e Assegnato sono testo fisso senza `$n` | dipendono solo da `CURRENT_DATE`, non da un valore del client | – |
| Stato validato con `STATI_ASSEGNAZIONE.includes(...)` (maiuscole esatte) | "lo stato deve appartenere all'insieme degli stati previsti" | confronto senza maiuscole |
| `scadenza_entro` = scadenza fino a quella data compresa, validata con `dataValida` | decisione 11: filtro "per scadenza" | intervallo da/a |
| JOIN con `corsi` e `utenti` | ogni riga mostra titolo, categoria, durata, nome e cognome come chiede la traccia | una query per riga |
| Ordine per scadenza, poi id | le scadenze più vicine per prime: sono le "proprie scadenze" del Dipendente | ordine per id |
| Query 5.5, 5.6 e 5.7 in `db/query-verifica.sql` | provano la SELECT completa e i filtri combinati | – |

**Nomi scelti** (tutte le proposte, risposta "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | SELECT delle assegnazioni | `SELECT_ASSEGNAZIONI` | `COLONNE_ASSEGNAZIONI`, `QUERY_ASSEGNAZIONI` |
| 2 | lista dei 4 stati | `STATI_ASSEGNAZIONE` | `STATI_VALIDI`, `STATI_PREVISTI` |
| 3 | filtro stato | `filtroStato` | `filtroStatoAssegnazione`, `statoCercato` |
| 4 | filtro corso_id | `filtroCorsoId` | `filtroCorso`, `corsoCercato` |
| 5 | filtro scadenza_entro | `filtroScadenzaEntro` | `filtroScadenza`, `scadenzaMassima` |
| 6 | filtro dipendente_id | `filtroDipendenteId` | `filtroDipendente`, `dipendenteCercato` |
| 7 | id del corso convertito | `corsoId` | `idCorso`, `numeroCorso` |
| 8 | id del dipendente per il WHERE | `dipendenteId` | `idDipendente`, `dipendenteDaMostrare` |
| 9 | messaggio 400 stato | "Il filtro stato deve essere Assegnato, Completato, Scaduto o Annullato" | "Stato non valido", "Il filtro stato non è valido" |
| 10 | messaggio 400 corso_id | "Il filtro corso_id non è valido" | "Id del corso non valido", "Corso non valido" |
| 11 | messaggio 400 dipendente_id | "Il filtro dipendente_id non è valido" | "Id del dipendente non valido", "Dipendente non valido" |
| 12 | messaggio 400 scadenza_entro | "Il filtro scadenza_entro deve essere una data AAAA-MM-GG" | "Data di scadenza non valida", "Il filtro scadenza_entro non è valido" |

## Endpoint `GET /api/assegnazioni-corsi/:id` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo `autentica`; il controllo del proprietario è dentro la rotta | la usano i due ruoli; per sapere di chi è l'assegnazione bisogna prima leggerla | un middleware di ruolo |
| Ordine 400 (id) → 404 (non esiste) → 403 (non è tua) | regola del progetto: prima i dati, poi l'esistenza, poi il permesso | 403 prima del 404 |
| Dipendente: 403 se `assegnazione.dipendente_id !== req.utente.id` | "impedire che un dipendente possa accedere alle assegnazioni di altri"; l'id viene dal token | filtrare con `AND dipendente_id = $2` e rispondere 404 |
| Testo separato `SELECT_DETTAGLIO_ASSEGNAZIONE` (elenco + `descrizione`, `obbligatorio`) | non cambia la risposta dell'elenco, già fatto e provato. Prezzo: il CASE dello Scaduto è scritto due volte (commento nel codice: tenerli uguali) | aggiungere i due campi a `SELECT_ASSEGNAZIONI` (un solo CASE, ma elenco da riprovare) |
| Stato Scaduto calcolato con lo stesso CASE dell'elenco | decisione 4: la 3 di Giulia esce "Scaduto" | – |
| Query 5.8 e 5.9 in `db/query-verifica.sql` | provano il dettaglio e il caso inesistente | – |

**Nomi scelti** (tutte le proposte, risposta "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | SELECT del dettaglio | `SELECT_DETTAGLIO_ASSEGNAZIONE` | aggiungere i campi a `SELECT_ASSEGNAZIONI`, `SELECT_ASSEGNAZIONE` |
| 2 | la riga trovata | `assegnazione` | `riga`, `trovata` |
| 3 | messaggio 403 | "Puoi vedere solo le tue assegnazioni" | "Assegnazione di un altro dipendente", "Operazione non consentita" |

## Endpoint `POST /api/corsi` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | "solo un referente Academy può creare, modificare o disattivare corsi" | – |
| Funzione `leggiDatiCorso(corpo)` con tutte le validazioni, riusata da `PUT /api/corsi/:id` | POST e PUT fanno gli stessi controlli: scritti una volta, una correzione vale per tutte e due (come `erroreDatiRichiesta` in app-permessi) | validazioni copiate nelle due rotte |
| Titolo e categoria obbligatori, puliti con `trim`; solo spazi = vuoto → 400 | "un corso deve avere un titolo / una categoria" | accettare testi di soli spazi |
| Massimo 100 caratteri il titolo, 50 la categoria | sono le colonne `VARCHAR(100)` e `VARCHAR(50)` dell'analisi: senza controllo il database darebbe un 500 | lasciare l'errore al database |
| `durata_ore` numero JSON intero da 1 a 2147483647; `"4"` come testo → 400 | "la durata prevista deve essere maggiore di zero", intera (decisione 16), entro una colonna INTEGER | convertire i testi in numero |
| Descrizione facoltativa: assente, `null` o vuota → `NULL` | la traccia non la rende obbligatoria | salvare la stringa vuota |
| `obbligatorio` (→ `false`) e `attivo` (→ `true`) facoltativi, solo booleani | stessi valori di partenza del DEFAULT della tabella | accettare `1`, `"si"` |
| `RETURNING` con le colonne una per una, risposta 201 | il client riceve il corso creato con il suo id | rileggerlo con una seconda query |
| Query 5.10 con `BEGIN ... ROLLBACK` | provata senza cambiare il database | – |

**Nomi scelti** (tutte le proposte, risposta "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | funzione di validazione | `leggiDatiCorso` | `validaCorso`, `controllaCorpoCorso` |
| 2 | oggetto restituito | `datiCorso` | `dati`, `corso` |
| 3 | campo con il messaggio | `errore` | `messaggioErrore`, `problema` |
| 4 | durata in ore | `durataOre` | `durata`, `ore` |
| 5 | messaggio titolo lungo | "Il titolo può avere al massimo 100 caratteri" | "Titolo troppo lungo", "Titolo troppo lungo (massimo 100 caratteri)" |
| 6 | messaggio categoria lunga | "La categoria può avere al massimo 50 caratteri" | "Categoria troppo lunga", "Categoria troppo lunga (massimo 50 caratteri)" |
| 7 | messaggio descrizione | "La descrizione deve essere un testo" | "Descrizione non valida", "Il campo descrizione non è valido" |
| 8 | messaggi booleani | "Obbligatorio deve essere true o false", "Attivo deve essere true o false" | "Campo obbligatorio non valido", "Valore di obbligatorio non valido" |

## Endpoint `POST /api/assegnazioni-corsi` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | "solo un referente Academy può assegnare corsi ai dipendenti" | – |
| Funzione `leggiDatiAssegnazione(corpo)` riusata da `PUT /api/assegnazioni-corsi/:id` | stessi controlli del corpo in creazione e modifica, come `leggiDatiCorso` | validazioni copiate nelle due rotte |
| `corso_id` e `dipendente_id` obbligatori, numeri JSON interi da 1 a 2147483647 | "deve essere associata a un corso / a un dipendente"; stessa regola di `durata_ore` | accettare anche `"4"` come testo |
| Data di assegnazione facoltativa: mancante o vuota = `CURRENT_DATE` letta dal database | decisione 12; è la stessa data usata per calcolare lo Scaduto | la data di oggi calcolata in JavaScript (fuso UTC, a mezzanotte potrebbe essere un altro giorno) |
| Scadenza obbligatoria, mai prima dell'assegnazione (confronto tra testi AAAA-MM-GG) → 400 | validazione della traccia, parola per parola nel messaggio; c'è anche il CHECK nel database | lasciare l'errore al CHECK (sarebbe un 500) |
| Ordine 400 → 404 corso → 404 dipendente → 409 corso non attivo | regola del progetto: prima i dati, poi l'esistenza, poi lo stato | 409 prima dei 404 |
| Un Referente come dipendente → 404 "Dipendente non trovato" | decisione 14: per l'API un dipendente è un utente con ruolo Dipendente | 400 o 409 |
| Corso non attivo → 409 "Il corso non è attivo" | "un corso non attivo non può essere usato per nuove assegnazioni": il corso esiste, è il suo stato che non lo permette | 400 |
| Lo stato non arriva dal client (un `"stato"` nel corpo si ignora): lo mette il DEFAULT (Assegnato) | le transizioni avvengono solo con `/completa` e `/annulla` | accettare lo stato dal corpo |
| Nessun controllo sui doppioni | decisione 13: la traccia non lo chiede | 409 se il corso è già assegnato |
| Query 5.11 (controlli) e 5.12 (INSERT con `BEGIN ... ROLLBACK`) | provate prima della rotta, senza cambiare il database | – |

**Nomi scelti** (tutte le proposte):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | funzione di validazione | `leggiDatiAssegnazione` | `validaAssegnazione`, `controllaCorpoAssegnazione` |
| 2 | oggetto restituito | `datiAssegnazione` | `dati`, `nuovaAssegnazione` |
| 3 | data di assegnazione | `dataAssegnazione` | `assegnataIl`, `dataInizio` |
| 4 | data di scadenza | `dataScadenza` | `scadenza`, `scadeIl` |
| 5 | data di oggi dal database | `oggi` | `dataOggi`, `oggiNelDatabase` |
| 6 | risultato della ricerca del corso | `risultatoCorso` | `corsoTrovato`, `righeCorso` |
| 7 | risultato della ricerca del dipendente | `risultatoDipendente` | `dipendenteTrovato`, `righeDipendente` |
| 8 | messaggio corso | "Il corso è obbligatorio (corso_id intero positivo)" | "Corso obbligatorio", "corso_id non valido" |
| 9 | messaggio dipendente | "Il dipendente è obbligatorio (dipendente_id intero positivo)" | "Dipendente obbligatorio", "dipendente_id non valido" |
| 10 | messaggio data di assegnazione | "La data di assegnazione deve essere una data AAAA-MM-GG" | "Data di assegnazione non valida", "data_assegnazione non valida" |
| 11 | messaggio scadenza | "La data di scadenza è obbligatoria (AAAA-MM-GG)" | "Data di scadenza non valida", "Scadenza obbligatoria" |
| 12 | messaggio scadenza prima dell'assegnazione | "La data di scadenza non può essere precedente alla data di assegnazione" | "Scadenza prima dell'assegnazione", "Date non valide" |

## Endpoint `PUT /api/corsi/:id` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | "solo un referente Academy può creare, modificare o disattivare corsi" | – |
| Stesse validazioni del POST con `leggiDatiCorso` | la funzione era stata scritta apposta per le due rotte | ricopiare i controlli |
| Si modificano tutti i campi, `attivo` compreso | decisione 8: è così che si riattiva un corso | un endpoint `/riattiva` (non chiesto dalla traccia) |
| `obbligatorio` / `attivo` mancanti = `false` / `true`, come nel POST | il PUT sostituisce tutto il corso e il form manda sempre tutti i campi | tenere il valore salvato (servirebbe una lettura in più) |
| Una sola query `UPDATE ... RETURNING`: nessuna riga = 404 | niente SELECT prima: meno codice, stesso risultato | SELECT per l'esistenza, poi UPDATE |
| Ordine: id (400) → corpo (400) → esistenza (404) | regola del progetto: prima i dati, poi l'esistenza | – |
| Le assegnazioni esistenti non cambiano (anche disattivando con `attivo: false`) | la regola sui corsi non attivi vale solo per le nuove assegnazioni | – |
| Query 5.13 e 5.14 con `BEGIN ... ROLLBACK` | provate senza cambiare il database | – |

**Nomi scelti:** nessun nome nuovo. Riusati `id`, `leggiId`, `leggiDatiCorso`, `datiCorso`, `risultato`, "Id non valido", "Corso non trovato".

**Nota sulle prove:** un corpo con lettere accentate mandato con `curl` da Git Bash su Windows non arriva in UTF-8 (la "ù" di "più" è stata salvata male nel corso 7). Il corso è stato ripristinato con i valori del seed da un file SQL in UTF-8. Non è un difetto dell'API: REST Client e il browser mandano UTF-8.

### Modifica a `PUT /api/corsi/:id` (9/12/2026, richiesta dell'utente)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Nel `PUT` `obbligatorio` e `attivo` sono obbligatori: se mancano → 400 (stessi messaggi dei valori non booleani) | con i valori di partenza della creazione (`attivo` → `true`) un corso non attivo si riattiverebbe per sbaglio se il client non li manda | tenerli facoltativi come nel `POST` (era la prima versione) |
| Nel `POST` restano facoltativi | un corso nuovo parte dai DEFAULT della tabella | – |
| Il controllo è nella rotta, dopo `leggiDatiCorso` | la funzione resta uguale per le due rotte; nessun nome nuovo | un parametro in più a `leggiDatiCorso` |

**Nomi:** nessun nome nuovo (riusati `corpo` e i due messaggi di `leggiDatiCorso`).

## Endpoint `PUT /api/assegnazioni-corsi/:id` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | "modificare o annullare una assegnazione" è del Referente | – |
| Stesse validazioni del POST con `leggiDatiAssegnazione`; in più la data di assegnazione è obbligatoria | nel PUT si mandano tutti i campi: non deve diventare "oggi" per sbaglio | data mancante = oggi anche qui |
| Si modificano corso, dipendente e date; lo stato no | decisione 15: lo stato cambia solo con `/completa` e `/annulla` (un `"stato"` nel corpo si ignora) | accettare lo stato dal corpo |
| Nessun controllo "corso non attivo" | la traccia lo chiede solo per le nuove assegnazioni (decisione 15) | 409 anche nel PUT |
| Ordine 400 → 404 assegnazione → 404 corso → 404 dipendente (anche Referente) → 409 | regola del progetto | – |
| 409 se lo stato salvato non è Assegnato (Completato, Annullato); uno Scaduto è salvato come Assegnato e si modifica | "modificare" vale per le assegnazioni ancora da fare | – |
| `UPDATE ... AND stato = 'Assegnato'` e `rowCount === 0` → 409 | controllo e modifica nella stessa query: se nel frattempo il dipendente completa, la modifica non lo tocca (stesso schema di app-permessi) | solo il controllo con la SELECT prima |
| Stato nella risposta calcolato con il `CASE` dell'elenco | con una nuova scadenza futura uno Scaduto torna "Assegnato" e la risposta lo dice subito | stato salvato così com'è |
| Query 5.15, 5.16, 5.17 (`BEGIN ... ROLLBACK`) | provate prima della rotta, senza cambiare il database | – |

**Nomi scelti** (4a, il resto come proposto):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | lettura dell'assegnazione | `risultatoAssegnazione` | `assegnazioneTrovata`, `righeAssegnazione` |
| 2 | risultato dell'UPDATE | `modificata` | `aggiornata`, `risultatoModifica` |
| 3 | messaggio 409 | "Si possono modificare solo le assegnazioni Assegnate o Scadute" | "Assegnazione non modificabile", "L'assegnazione è già Completata o Annullata" |
| 4 | messaggio data di assegnazione mancante | "La data di assegnazione è obbligatoria (AAAA-MM-GG)" (scelta dell'utente, fa coppia con quella della scadenza) | riusare "La data di assegnazione deve essere una data AAAA-MM-GG", "Data di assegnazione mancante" |

### Correzione a `POST /api/assegnazioni-corsi` (9/12/2026, richiesta dell'utente)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Nel `RETURNING` lo stato è calcolato con lo stesso `CASE` dell'elenco | prima la creazione con una scadenza già passata rispondeva "Assegnato" mentre l'elenco la mostrava "Scaduto": ora tutte le risposte mostrano lo stato nello stesso modo | lasciare lo stato salvato |

Provato: scadenza 2026-11-30 → "Scaduto"; scadenza oggi o futura → "Assegnato". Nessun nome nuovo.

**Da saper spiegare:** `dataScadenza < dataAssegnazione` confronta due testi, non due date. Funziona perché sono scritti `AAAA-MM-GG`: in questo formato l'ordine alfabetico coincide con l'ordine nel tempo (`"2026-11-02" < "2026-11-03"`). Con `GG/MM/AAAA` sarebbe sbagliato.

## Endpoint `DELETE /api/corsi/:id` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | "disattivare o eliminare un corso, se consentito" è del Referente | – |
| Ordine 400 id → 404 corso → 409 assegnazioni collegate | regola del progetto | – |
| 409 se il corso ha assegnazioni di qualunque stato (anche annullate o completate) | "un corso non può essere eliminato se ha assegnazioni collegate"; sono lo storico delle statistiche | contare solo le assegnazioni ancora da fare |
| Controllo con `count(*)` nell'API **e** `ON DELETE RESTRICT` nel database; l'errore `23503` diventa 409 | l'API dà un messaggio chiaro; il database è l'ultima difesa se un'assegnazione nasce nell'istante tra controllo e DELETE | solo il vincolo del database (messaggio meno chiaro) o solo l'API |
| `Number(...)` sul conteggio | PostgreSQL restituisce `count(*)` (bigint) come testo | confrontare il testo con `'0'` |
| Risposta 204 senza corpo | dopo l'eliminazione non c'è niente da restituire | 200 con il corso eliminato |
| Prove e `mock.http` su un corso creato apposta, mai sui corsi del seed | il corso 8 del seed, ricreato, avrebbe un altro id | eliminare il corso 8 e ricrearlo |
| Query 5.18 e 5.19 (`BEGIN ... ROLLBACK`) | provate senza cambiare il database | – |

**Nomi scelti** (tutte le proposte, risposta "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | risultato del conteggio | `assegnazioniCollegate` | `risultatoCollegate`, `conteggio` |
| 2 | numero contato | `numeroCollegate` | `quante`, `totaleCollegate` |

Nuova variabile in testa a `mock.http`: `@idCorsoDaEliminare`, l'id del corso creato dalla richiesta `creaCorsoDaEliminare`.

## Endpoint `PUT /api/corsi/:id/disattiva` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | "solo un referente Academy può creare, modificare o disattivare corsi" | – |
| Nessun corpo: la rotta mette sempre `attivo = false` | il percorso dice già cosa fare; per riattivare c'è `PUT /api/corsi/:id` (decisione 8) | leggere `attivo` dal corpo (sarebbe un doppione della modifica) |
| Una sola query `UPDATE ... RETURNING`: 0 righe → 404 | come in `PUT /api/corsi/:id`, niente `SELECT` prima | `SELECT` per il 404, poi `UPDATE` |
| Corso già non attivo → 200, non 409 | il risultato è quello chiesto; la traccia non lo vieta (decisione 8: "`PUT /disattiva` sempre") | 409 "Il corso è già non attivo" |
| Le assegnazioni già esistenti non cambiano | la traccia vieta solo le **nuove** assegnazioni su un corso non attivo (409 nel `POST`, già fatto) | annullare le assegnazioni del corso |
| Rotta scritta dopo `PUT /api/corsi/:id` | ha un pezzo in più nel percorso, non si confonde con `/:id`; raggruppata con le altre rotte dei corsi | – |
| `mock.http`: disattiva il corso 3, prova il 409 nel `POST`, poi lo riattiva con `PUT /api/corsi/3` | il caso vero è un corso attivo con assegnazioni; l'ultima richiesta rimette il database com'era | disattivare solo il corso 7, già non attivo (non mostra niente) |
| Query 5.20-5.22 (`BEGIN ... ROLLBACK`) | provate senza cambiare il database | – |

**Nomi scelti:** nessun nome nuovo; si riusano `id` e `risultato` come in `PUT /api/corsi/:id`, e i messaggi "Id non valido" e "Corso non trovato".

## Endpoint `PUT /api/assegnazioni-corsi/:id/completa` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Nuovo middleware `soloDipendenti`, copiato da `soloReferenti` | "un dipendente può segnare come completati solo i corsi assegnati a sé": il Referente prende 403 | una funzione che restituisce il middleware per un ruolo qualsiasi (vietata dalle regole di stile) |
| 403 se `dipendente_id` dell'assegnazione è diverso da `req.utente.id` | il proprietario si legge dal token, mai dal client | – |
| Si completa da Assegnato **e** da Scaduto (nel database sono entrambi `Assegnato`) | completare in ritardo è possibile; la traccia non lo vieta | 409 sulle scadute |
| Completato e Annullato → 409 | lo stato non permette il cambio | 400 (non è un errore dei dati mandati) |
| 409 se oggi è prima della data di assegnazione, con `data_assegnazione > CURRENT_DATE` calcolato nella `SELECT` | validazione della traccia sulla data di completamento (decisione 6); il confronto usa la stessa data che poi scrive l'`UPDATE`, senza fusi orari di JavaScript | confrontare le date in JavaScript; affidarsi solo al CHECK del database (errore 500) |
| Nessun corpo; `data_completamento = CURRENT_DATE` messa dal server | la data non si inventa (decisione 6) | data mandata dal client |
| `UPDATE ... WHERE ... AND stato = 'Assegnato'`, 0 righe → 409 | se nel frattempo l'assegnazione è stata completata o annullata non cambia niente | `UPDATE` senza la condizione sullo stato |
| Ordine 403 ruolo → 400 id → 404 → 403 proprietario → 409 stato → 409 data | regola del progetto; il ruolo lo controlla il middleware prima della rotta | – |
| In `mock.http` niente richiesta per il 409 della data | servirebbe un'assegnazione creata apposta, che non si può togliere (niente `DELETE`); il caso è provato con la query 5.27 e nelle prove | lasciare nel database un'assegnazione di prova |
| Query 5.23-5.27 (le modifiche dentro `BEGIN ... ROLLBACK`) | provate senza cambiare il database | – |

Prove: Giulia sulla 4 → 200 (Completato, 2026-12-09), di nuovo → 409; sulla 3 Scaduta → 200; sulla 7 di Luca → 403; Referente → 403; annullate 5, 17, 18 e completate 1, 16 → 409; assegnazione con partenza tra 10 giorni → 409. Alla fine la 3 e la 4 sono tornate Assegnate e l'assegnazione di prova è stata cancellata.

**Nomi scelti** (le proposte, prese come "ok" per non perdere tempo: la risposta dell'utente non sceglieva riga per riga):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | colonna calcolata `data_assegnazione > CURRENT_DATE` | `assegnata_dopo_oggi` | `non_ancora_iniziata`, `data_futura` |
| 2 | risultato dell'`UPDATE` | `completata` | `risultatoCompletamento`, `aggiornata` |
| 3 | messaggio 403 non è sua | "Puoi completare solo le tue assegnazioni" | "Non è una tua assegnazione", "Operazione non consentita su questa assegnazione" |
| 4 | messaggio 409 stato | "Si possono completare solo le assegnazioni Assegnate o Scadute" | "L'assegnazione è già Completata o Annullata", "Assegnazione non completabile" |
| 5 | messaggio 409 data | "Il corso non si può completare prima della data di assegnazione" | testo della traccia, "Assegnazione non ancora iniziata" |

## Endpoint `PUT /api/assegnazioni-corsi/:id/annulla` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Referente: `autentica` + `soloReferenti` | il Referente "può modificare o annullare una assegnazione"; il Dipendente prende 403 | – |
| Annullare = `stato = 'Annullato'`, niente `DELETE` | l'assegnazione resta come storico per le statistiche (decisione 7) | `DELETE /api/assegnazioni-corsi/:id` |
| Si annulla da Assegnato **e** da Scaduto (nel database sono entrambi `Assegnato`) | una scaduta non fatta si può ancora togliere dai corsi da fare | 409 sulle scadute |
| Completato e già Annullato → 409 | un corso completato è un fatto avvenuto; annullare due volte non ha senso | 200 anche su un'assegnazione già annullata (come `/disattiva`): scartato perché la regola approvata nell'analisi è "modifica e annulla solo da Assegnato o Scaduto" (vedi CLAUDE.md) |
| Nessun controllo sul proprietario | il Referente vede e gestisce tutte le assegnazioni | – |
| `UPDATE ... WHERE ... AND stato = 'Assegnato'`, 0 righe → 409 | se nel frattempo è stata completata o annullata non cambia niente | `UPDATE` senza la condizione sullo stato |
| `data_completamento` non si tocca | un'assegnazione annullabile è Assegnata, quindi la data è già vuota | metterla a `NULL` nell'`UPDATE` (inutile) |
| Query 5.28-5.30 (le modifiche dentro `BEGIN ... ROLLBACK`) | provate senza cambiare il database | – |

Prove: Laura annulla la 4 → 200 (Annullato), di nuovo → 409; Marco annulla la 3 Scaduta → 200; la 1 Completata e la 5 già Annullata → 409; Giulia → 403; dopo l'annullamento Giulia non può completare la 4 (409). Alla fine la 3 e la 4 sono tornate Assegnate (18 assegnazioni, 7 completate, 3 annullate, come nel seed).

**Nomi scelti** (risposta "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | risultato dell'`UPDATE` | `annullata` | `risultatoAnnullamento`, `aggiornata` |
| 2 | messaggio 409 | "Si possono annullare solo le assegnazioni Assegnate o Scadute" | "L'assegnazione è già Completata o Annullata", "Assegnazione non annullabile" |

## Requisito avanzato `GET /api/statistiche/academy` (9/12/2026)

Decisioni della sezione 7 dell'analisi approvate dall'utente ("ok"), **senza grafico** (la traccia lo dice facoltativo).

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Mese = mese della `data_assegnazione` | ogni assegnazione cade in un mese solo; i completati si contano tra le assegnate di quel mese, quindi la percentuale non supera il 100% | mese della `data_completamento` (i completati di un mese non sarebbero tra le assegnate dello stesso mese) |
| Annullate escluse sempre (`a.stato <> 'Annullato'`, prima condizione fissa) | non sono più da fare: abbasserebbero la percentuale | contarle come non completate |
| Scadute contate come assegnate non completate | nel database sono `Assegnato`, ed è giusto che pesino | – |
| Numeri come numeri nel JSON: `count(*)::int`, `sum(CASE ...)::int`, `round(... * 100.0 / count(*), 2)::float` | PostgreSQL manderebbe `count` (bigint) e `round` (numeric) come testo; la traccia mostra numeri | `Number(...)` in JavaScript riga per riga (più codice) |
| Completamenti con `sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END)` | il `CASE` è già usato nel progetto | `count(*) FILTER (WHERE ...)` |
| `* 100.0` e non `* 100` | con due interi la divisione darebbe un intero (2 * 100 / 3 = 66) | – |
| Filtro `mese` validato con `dataValida(filtroMese + '-01')` | riusa la funzione delle date: "2026-13", "2026-9", "settembre" → 400 | una funzione nuova `meseValido` |
| Confronto del mese con `to_char(a.data_assegnazione, 'YYYY-MM') = $1` | la stessa espressione del `SELECT` e del `GROUP BY`: si legge subito | un intervallo `>= primo giorno AND < primo del mese dopo` |
| `dipendente_id` non esistente o senza assegnazioni → `[]` (200) | è un filtro, non una risorsa: nessun dato non è un errore | 404 "Dipendente non trovato" |
| Ordinamento per mese e poi categoria | tabella facile da leggere | – |
| Solo Referente (`soloReferenti`) | "visualizzare statistiche" è del Referente | – |
| Query 5.31-5.33 in `db/query-verifica.sql` | provate prima con valori fissi | – |

Risultati calcolati a mano dal seed e confrontati con l'API (uguali): settembre + Sicurezza = assegnazioni 1, 7, 13 → 3 / 2 / 66.67; novembre = solo Compliance (4 e 10, la 17 è annullata) → 2 / 1 / 50, la Soft skill di novembre non c'è (la 5 è annullata); totale senza filtri 15 assegnazioni (18 − 3 annullate) e 7 completamenti; Paolo → `[]`.

**Nomi scelti** (proposte prese come "ok": la risposta dell'utente non sceglieva riga per riga):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | testo fisso della query | `SELECT_STATISTICHE` | `QUERY_STATISTICHE`, `SELECT_STATISTICHE_ACADEMY` |
| 2 | filtro mese | `filtroMese` | `meseRichiesto`, `filtroPeriodo` |
| 3 | messaggio 400 del mese | "Il filtro mese deve essere nel formato AAAA-MM" | "Il filtro mese non è valido", "Mese non valido (AAAA-MM)" |

## Pagina `dashboard-dipendente.html` (9/12/2026) – primo passo del frontend

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Base adattata qui: `NOME_APP` = "Academy aziendale", ruoli `Dipendente` e `Referente` in `VOCI_MENU`, `paginaIniziale` con un `if` per ruolo | traccia: "una dashboard coerente con il proprio ruolo" | lasciare `home.html` comune ai due ruoli |
| Nel menu solo le voci delle pagine che esistono (oggi: "Dashboard"); le altre si aggiungono con la loro `/pagina` | nessun link a pagine che non ci sono | mettere subito tutte le voci |
| `home.html` e `home.js` eliminati | sostituiti dalle dashboard, nessun link punta più lì | tenerli fino alla consegna |
| Finché non c'è `dashboard-referente.html` (passo 4), il Referente dopo il login trova "Rotta non trovata" | è temporaneo, e nei passi 1-3 si prova solo il Dipendente | rimandare a dopo la modifica di `paginaIniziale` |
| "Le mie scadenze" = corsi da fare: due chiamate (`?stato=Scaduto`, poi `?stato=Assegnato`), prima le scadute | sono le più urgenti; l'API ordina già per scadenza e filtra con l'id del token (decisione 11) | una chiamata sola e un ordinamento in JavaScript |
| Nella tabella tutti i campi dell'assegnazione chiesti dalla traccia, anche "Completato il" (qui sempre "–") e il link "Dettaglio" | controllo 1 di `docs/frontend.md` | solo titolo e scadenza |
| Nessun pulsante "Completa" in dashboard | la dashboard porta alle funzioni; il completamento sta in "I miei corsi" e nel dettaglio | duplicare il pulsante |
| Colori degli stati: Assegnato giallo, Completato e Attivo verde, Scaduto rosso, Annullato e Non attivo grigio (variabili nuove `--colore-neutro`, `--colore-neutro-sfondo` nei due temi) | si distinguono a colpo d'occhio; colori solo come variabili | un colore per ogni stato |
| Titoli di login e registrazione: "– Academy aziendale" | nome dell'app della traccia | – |

**Nomi scelti** ("5b", il resto "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | id del `<tbody>` | `elenco-scadenze` | `corpo-scadenze`, `righe-scadenze` |
| 2 | funzione della riga | `creaRigaScadenza` | `rigaScadenza`, `mostraAssegnazione` |
| 3 | le due risposte | `scadute`, `assegnate` | `corsiScaduti`/`corsiAssegnati`, `rispostaScadute`/`rispostaAssegnate` |
| 4 | le liste unite | `daFare` | `scadenze`, `corsiDaFare` |
| 5 | data o "–" (in `api.js`) | `dataOppureTrattino` (scelta dell'utente) | `dataOTrattino` (proposta), `formattaDataFacoltativa` |
| 6 | colori degli stati spenti | `--colore-neutro`, `--colore-neutro-sfondo` | `--colore-spento`, `--colore-annullato` |

## Pagina `miei-corsi.html` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Filtri della traccia: stato (i 4 stati), categoria, scadenza entro una data; si applicano appena cambia un valore | "filtrare i corsi per stato, categoria e scadenza"; con lo stato si vedono i completati e quelli da fare o scaduti | un pulsante "Filtra" |
| Tendina delle categorie riempita **una volta sola**, al primo caricamento senza filtri (valori distinti, in ordine alfabetico) | non c'è un endpoint per le categorie (decisione 3); se si riempisse a ogni caricamento, scelta una categoria sparirebbero le altre (verifica chiesta dall'utente) | riempirla a ogni ricarica |
| Filtri in un `<div>`, non in un `<form>` | con un solo campo di testo (la data) il tasto Invio invierebbe il form e ricaricherebbe la pagina | `<form>` con un `submit` bloccato |
| "Completa" solo su Assegnato e Scaduto, con conferma (`confirm`) | non si torna indietro; i pulsanti non permessi non compaiono | pulsante sempre visibile e solo l'errore dell'API |
| Dopo "Completa": prima si ricarica la tabella, poi il messaggio "Corso segnato come completato." | il caricamento cancellerebbe il messaggio mostrato prima | messaggio prima della ricarica |
| Errore dell'API (409, 403) mostrato con il suo messaggio; il pulsante torna cliccabile | richiesta dell'utente; il backend resta la protezione vera | messaggio generico |
| Pulsante disabilitato mentre aspetta la risposta | niente doppio clic | – |
| `encodeURIComponent` sui valori dei filtri | una categoria con spazi o `&` non rompe l'indirizzo | concatenare il testo così com'è |
| Voce "I miei corsi" nel menu del Dipendente | la pagina ora esiste | – |

**Nomi scelti** (tutte le proposte, "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | id del contenitore dei filtri | `modulo-filtri` | `filtri`, `form-filtri` |
| 2 | id dei filtri | `filtro-stato`, `filtro-categoria`, `filtro-scadenza-entro` | `scelta-stato`…, `stato`… |
| 3 | id del `<tbody>` | `elenco-corsi` | `elenco-miei-corsi`, `righe-corsi` |
| 4 | tendina delle categorie | `riempiCategorie` | `creaOpzioniCategorie`, `mostraCategorie` |
| 5 | ricarica della tabella | `caricaCorsi` | `aggiornaElenco`, `mostraCorsi` |
| 6 | riga | `creaRigaCorso` | `creaRigaAssegnazione`, `rigaCorso` |
| 7 | clic su "Completa" | `completaAssegnazione` | `completaCorso`, `segnaCompletato` |
| 8 | indirizzo con i filtri | `percorso` | `indirizzo`, `percorsoApi` |

## Pagina `dettaglio-corso.html` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Solo Dipendente (`proteggiPagina('Dipendente')`), aperta da "Dettaglio" in miei-corsi e dalla dashboard con `?id=` | piano del frontend (pagina 5); la traccia mette "visualizzare il dettaglio di un corso assegnato" tra le funzioni del Dipendente | aprirla anche al Referente |
| Non è nel menu | sezione 3 di `docs/frontend.md`: dettagli e form si aprono dai pulsanti; senza un `?id=` non mostrerebbe niente | una voce "Dettaglio" nel menu |
| Tutti i dati in un `<dl>` (etichetta / valore): descrizione (vuota → "–"), categoria, durata, obbligatorio Sì/No, assegnato il, scadenza, stato colorato, completato il | un solo elemento non è una tabella; sul telefono le coppie vanno una sotto l'altra | una tabella con una riga sola |
| Id letto da `?id=` e mandato all'API così com'è (con `encodeURIComponent`): se manca o è sbagliato risponde 400 "Id non valido" | il controllo vero è nel backend; niente doppioni nel browser | controllare l'id anche in JavaScript |
| Errori 400 / 403 / 404 / 409 mostrati con il messaggio dell'API | piano del frontend, sezione 5 | messaggio generico |
| "Segna come completato" solo se Assegnato o Scaduto, con conferma; dopo, il dettaglio si ricarica (nuovo stato e data di completamento) e poi compare "Corso segnato come completato." | i pulsanti non permessi non compaiono; la data la mette il server | aggiornare a mano lo stato nella pagina |
| **`completaAssegnazione` spostata in `js/completa.js`**, comune a miei-corsi e dettaglio, con il parametro `ricarica` (la funzione della pagina da richiamare dopo); in ogni pagina un gestore `alClicCompleta` di una riga | verifica dell'utente: niente codice identico in due file; passare una funzione come parametro è permesso (come `alClic` di `creaPulsante`), restituirla no | copiare la funzione nel dettaglio; metterla in `api.js` |
| Stile `.elenco-dati` in `stile.css`, senza colori nuovi (usa `--colore-testo-tenue`) | due colonne sul computer, una sul telefono | stile dentro la pagina |

**Nomi scelti** (tutte le proposte, "ok" due volte):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | id dell'`<h1>` | `titolo-corso` | `nome-corso`, `titolo-pagina` |
| 2 | id del `<dl>` | `scheda-corso` | `dati-corso`, `dettaglio-dati` |
| 3 | classe CSS del `<dl>` | `elenco-dati` | `scheda-dati`, `griglia-dati` |
| 4 | id del contenitore dei pulsanti | `azioni-corso` | `pulsanti-corso`, `zona-pulsanti` |
| 5 | variabili degli elementi | `titoloCorso`, `schedaCorso`, `azioniCorso` | `nomeCorso`/`datiCorso`/`pulsantiCorso`, `titoloPagina`/`elencoDati`/`zonaPulsanti` |
| 6 | parametri dell'indirizzo | `parametri` | `parametriIndirizzo`, `datiIndirizzo` |
| 7 | id letto da `?id=` | `idAssegnazione` | `assegnazioneId`, `idScelto` |
| 8 | coppia `<dt>`/`<dd>` | `aggiungiDato` | `creaRigaDato`, `mostraDato` |
| 9 | riempie la pagina | `mostraAssegnazione` | `riempiDettaglio`, `disegnaDettaglio` |
| 10 | chiama il `GET` | `caricaAssegnazione` | `caricaDettaglio`, `leggiAssegnazione` |
| 11 | file comune | `js/completa.js` | `js/assegnazioni-comuni.js`, dentro `js/api.js` |
| 12 | parametro "cosa ricaricare" | `ricarica` | `aggiornaPagina`, `funzioneRicarica` |
| 13 | gestore del clic in ogni pagina | `alClicCompleta` | `cliccaCompleta`, `gestisciCompleta` |

## Pagina `dashboard-referente.html` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Saluto ("Ciao, Laura") e sei collegamenti in tre riquadri: Catalogo corsi / Nuovo corso, Assegnazioni / Nuova assegnazione, Dipendenti / Statistiche | traccia: "la dashboard deve consentire l'accesso alle funzionalità principali"; piano del frontend, pagina 6 | un elenco unico di collegamenti |
| Nessuna chiamata all'API, nessun numero riassuntivo | nome e ruolo sono già nella sessione; i riepiloghi stanno nella pagina Statistiche (traccia alla lettera, niente aggiunte) | contatori delle assegnazioni in dashboard |
| Collegamenti scritti nell'HTML (`<a class="pulsante">`), non creati da JavaScript | sono fissi e non arrivano dall'API | costruirli in JS da un elenco |
| "Nuovo corso" e "Nuova assegnazione" puntano ai form senza `?id=` | lo stesso form fa nuovo e modifica (piano, pagine 8 e 10) | pagine separate per il nuovo |
| `proteggiPagina('Referente')`: il Dipendente torna alla sua dashboard | la pagina è solo del Referente | – |
| Menu invariato: la voce "Dashboard" del Referente c'era già; le altre voci si aggiungono con le loro pagine | regola di `menu.js`: una voce quando la pagina esiste | aggiungerle tutte subito (porterebbero a pagine che non ci sono) |

**Nomi scelti:** nessun nome nuovo (riusati `saluto`, `caricaPagina`, `utente` e i nomi delle pagine del piano).

## Pagina `corsi.html` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Tabella con titolo, descrizione (vuota → "–"), categoria, durata, obbligatorio Sì/No, stato Attivo / Non attivo (etichetta colorata) | campi chiesti dalla traccia per ogni corso | – |
| Filtri categoria e attivo (Tutti / Attivi / Non attivi → `attivo=true/false`), applicati appena cambia un valore | piano del frontend, pagina 7; valori accettati dall'API | pulsante "Filtra" |
| **`riempiCategorie` spostata in `menu.js`** come `riempiCategorie(elenco, tendina)`; miei-corsi la chiama con le assegnazioni, corsi con i corsi | verifica dell'utente: niente codice identico in due file; servirà anche ad assegnazioni e statistiche | copiarla in `corsi.js` |
| "Modifica" è un collegamento a `corso-form.html?id=` | lo stesso form fa nuovo e modifica (pagina 8 del piano) | – |
| "Disattiva" solo sui corsi attivi, **senza conferma** | si torna indietro dal form di modifica (attivo = sì); la conferma è chiesta per eliminare | conferma anche qui |
| "Elimina" su tutti i corsi, con conferma; il 409 "ha assegnazioni collegate" si mostra con il messaggio dell'API | dall'elenco non si sa se il corso ha assegnazioni: lo decide il backend | nascondere "Elimina" (servirebbe un dato che l'API non dà) |
| Dopo un'azione: prima si ricarica la tabella, poi il messaggio di successo | il caricamento cancellerebbe il messaggio | – |
| Colonna Descrizione che va a capo (stessa regola CSS di "Motivazione") | una descrizione lunga non allarga la tabella | – |
| Voce "Corsi" nel menu del Referente | la pagina ora esiste | – |

**Nomi scelti** (tutte le proposte, "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | filtro attivo | `filtro-attivo` / `filtroAttivo` | `filtro-stato-corso`, `scelta-attivo` |
| 2 | elenco ricevuto | `corsi` | `catalogo`, `elencoCorsi` |
| 3 | clic su Disattiva | `disattivaCorso` | `alClicDisattiva`, `segnaNonAttivo` |
| 4 | clic su Elimina | `eliminaCorso` | `alClicElimina`, `cancellaCorso` |
| 5 | parametro lista di `riempiCategorie` | `elenco` | `righe`, `dati` |
| 6 | parametro `<select>` di `riempiCategorie` | `tendina` | `tendinaCategorie`, `selectCategorie` |

## Pagina `corso-form.html` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Un solo form per nuovo e modifica: senza `?id=` fa `POST /api/corsi`, con `?id=3` si riempie con `GET /api/corsi/3` e salva con `PUT` | piano del frontend, pagina 8; i campi sono gli stessi | due pagine separate |
| Nomi dei campi uguali a quelli dell'API (`titolo`, `descrizione`, `categoria`, `durata_ore`, `obbligatorio`, `attivo`) | il corpo si costruisce senza tradurre nomi | nomi diversi nell'HTML |
| Controlli del browser (`required`, `maxlength` 100/50, `min="1"`, `step="1"`), **senza** `novalidate` | piano del frontend; i controlli veri li rifà l'API, e i suoi 400 (es. titolo di soli spazi) si mostrano nel messaggio | `novalidate` e controlli scritti in JavaScript come nella registrazione |
| `durata_ore` mandata con `Number(...)`, obbligatorio e attivo come `checked` (vero/falso) | l'API vuole un intero JSON e due booleani; nel `PUT` sono obbligatori | mandare i testi dei campi |
| Casella "Attivo" sempre presente (spuntata nel nuovo) | in modifica serve per riattivare un corso (decisione 8) | mostrarla solo in modifica |
| Se il `GET` del corso fallisce (400 / 404) il form si nasconde e resta il messaggio | non si può modificare un corso che non c'è | lasciare il form vuoto |
| Dopo il salvataggio si torna a `corsi.html?salvato=1`, che mostra "Corso salvato." (aggiunta di 4 righe in `corsi.js`) | stesso schema di `login.html?registrato=1`; si vede subito il corso nel catalogo | restare nel form (rischio di creare due volte lo stesso corso) |
| Pulsante "Salva" disabilitato durante la chiamata | niente doppi corsi con un doppio clic | – |
| Classe `campo-spunta` in `stile.css` | la casella va accanto all'etichetta e non larga quanto la pagina | – |
| Nessuna voce di menu | i form si aprono dai pulsanti (sezione 3 del piano) | – |

**Nomi scelti** (tutte le proposte, "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | titolo del form | `titolo-form` / `titoloForm` | `titolo-pagina`, `intestazione-form` |
| 2 | id del form | `modulo-corso` | `form-corso`, `modulo-dati-corso` |
| 3 | id del pulsante | `pulsante-salva` | `pulsante-salva-corso`, `pulsante-invia` |
| 4 | classe della casella | `campo-spunta` | `campo-casella`, `campo-scelta` |
| 5 | id dall'indirizzo | `idCorso` | `corsoId`, `idScelto` |
| 6 | riempie il form | `caricaCorso` | `riempiModulo`, `leggiCorso` |
| 7 | invio del form | `salvaCorso` | `inviaCorso`, `registraCorso` |
| 8 | parametro di ritorno | `salvato` | `ok`, `modificato` |

## Pagina `assegnazioni.html` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Tabella con dipendente, corso, categoria, durata, assegnato il, scadenza, stato, completato il ("–" se manca) | campi della traccia per ogni assegnazione; nelle pagine del Referente anche il dipendente (piano, sezione 5) | – |
| Filtri dipendente, corso, categoria, stato (i 4 stati), applicati appena cambia un valore | traccia: "filtrare le assegnazioni per dipendente, corso, categoria e stato" | pulsante "Filtra" |
| Tendine riempite **prima** del primo caricamento: dipendenti da `GET /utenti/dipendenti`, corsi da `GET /corsi` (tutti, anche i non attivi: le loro assegnazioni esistono), categorie dai corsi | servono per preselezionare il filtro dall'indirizzo; tutte le categorie del catalogo, non solo quelle già assegnate | categorie dalle assegnazioni |
| **`riempiDipendenti` e `riempiCorsi` in `menu.js`** (come `riempiCategorie`), con la tendina come parametro | le stesse tendine servono ad `assegnazione-form` e a `statistiche`: niente codice doppio | scriverle in `assegnazioni.js` |
| `assegnazioni.html?dipendente_id=3` preseleziona il filtro dipendente; un id che non c'è (`selectedIndex = -1`) torna a "Tutti" | la pagina Dipendenti (piano, pagina 11) aprirà le assegnazioni di un dipendente | un filtro a parte solo per quel caso |
| Modifica (collegamento a `assegnazione-form.html?id=`) e Annulla solo su Assegnato e Scaduto | regola della traccia: modifica e annullamento solo da questi stati; i pulsanti non permessi non compaiono | pulsanti sempre visibili e solo il 409 |
| Annulla con conferma che nomina corso e dipendente; 409 mostrato con il messaggio dell'API | non si torna indietro; il backend resta la protezione vera | annullare senza conferma |
| Dopo l'annullamento: prima si ricarica la tabella, poi "Assegnazione annullata." | il caricamento cancellerebbe il messaggio | – |
| Voce "Assegnazioni" nel menu del Referente | la pagina ora esiste | – |

**Nomi scelti** (tutte le proposte, "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | filtro dipendente | `filtro-dipendente` / `filtroDipendente` | `filtro-dipendente-id`, `scelta-dipendente` |
| 2 | filtro corso | `filtro-corso` / `filtroCorso` | `filtro-corso-id`, `scelta-corso` |
| 3 | id del `<tbody>` | `elenco-assegnazioni` | `righe-assegnazioni`, `tabella-assegnazioni` |
| 4 | tendina dipendenti (`menu.js`) | `riempiDipendenti` | `creaOpzioniDipendenti`, `mostraDipendenti` |
| 5 | tendina corsi (`menu.js`) | `riempiCorsi` | `creaOpzioniCorsi`, `mostraCorsi` |
| 6 | elenco dei dipendenti | `dipendenti` | `elencoDipendenti`, `personale` |
| 7 | ricarica della tabella | `caricaAssegnazioni` | `caricaElenco`, `mostraAssegnazioni` |
| 8 | una riga | `creaRigaAssegnazione` | `rigaAssegnazione`, `creaRigaElenco` |
| 9 | clic su Annulla | `annullaAssegnazione` | `alClicAnnulla`, `segnaAnnullata` |

## Pagina `assegnazione-form.html` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Un solo form per nuova e modifica: senza `?id=` fa `POST /api/assegnazioni-corsi`, con `?id=` si riempie con il `GET` e salva con `PUT` | piano del frontend, pagina 10 | due pagine |
| Campi con i nomi dell'API; `dipendente_id` e `corso_id` mandati con `Number(...)` | l'API vuole interi JSON | mandare i testi delle tendine |
| Tendina dei corsi con **solo i corsi attivi** (`GET /corsi?attivo=true`); tendina dei dipendenti con tutti i dipendenti (`riempiDipendenti`, `riempiCorsi` di `menu.js`) | traccia: "un corso non attivo non deve essere proposto per nuove assegnazioni"; anche il `POST` risponde 409 | tutti i corsi con quelli non attivi disabilitati |
| **In modifica, se il corso dell'assegnazione non è attivo, si aggiunge solo quello alla tendina, con "(non attivo)", e si seleziona** (`aggiungiCorsoNonAttivo`) | verifica dell'utente: senza, la tendina resterebbe su "Scegli il corso…" e salvando si cambierebbe il corso per sbaglio (o 400); il `PUT` accetta il corso non attivo (decisione 15) | lasciare la tendina com'è; mostrare tutti i corsi non attivi |
| Data di assegnazione facoltativa nel nuovo (vuota = oggi, la mette il server), obbligatoria in modifica (`required` messo da JavaScript) | decisione 12; nel `PUT` l'API la vuole sempre | sempre obbligatoria |
| In modifica, se l'assegnazione è Completata o Annullata il form si nasconde con un messaggio | stessa regola dell'API (409): i pulsanti/azioni non permessi non si offrono | lasciare il form e mostrare solo il 409 al salvataggio |
| Errori dell'API mostrati nel messaggio (scadenza precedente, 409 "Il corso non è attivo", 404) | piano, sezione 5 | – |
| Dopo il salvataggio si torna a `assegnazioni.html?salvato=1` con "Assegnazione salvata." | come per i corsi | restare nel form |

**Nota sulla prova:** nel seed le assegnazioni del corso 7 (non attivo) sono la 9 (Completata) e la 18 (Annullata), quindi non sono modificabili. Il caso "corso disattivato in modifica" si prova creando un'assegnazione e poi disattivando il suo corso (provato via API con un corso temporaneo, poi cancellato).

**Nomi scelti** (tutte le proposte, "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | id del form | `modulo-assegnazione` | `form-assegnazione`, `modulo-dati-assegnazione` |
| 2 | invio del form | `salvaAssegnazione` | `inviaAssegnazione`, `registraAssegnazione` |
| 3 | aggiunge il corso attuale non attivo | `aggiungiCorsoNonAttivo` | `mostraCorsoAttuale`, `aggiungiCorsoMancante` |
| 4 | sì/no: corso già nella tendina | `ePresente` | `trovato`, `eNellaTendina` |

## Pagina `dipendenti.html` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Tabella con nome, cognome, email, nell'ordine dell'API (cognome e nome) | traccia: il Referente può "visualizzare l'elenco dei dipendenti"; piano, pagina 11 | – |
| Da ogni riga il pulsante "Assegnazioni" → `assegnazioni.html?dipendente_id=…`, che sceglie già il filtro | si vedono i corsi di quel dipendente senza una pagina in più | una pagina di dettaglio del dipendente (la traccia non la chiede) |
| Nessun filtro, nessuna azione di modifica | la traccia chiede solo l'elenco | – |
| "Nessun dipendente." se l'elenco è vuoto | stesso schema delle altre tabelle | – |
| Voce "Dipendenti" nel menu del Referente | la pagina ora esiste | – |

**Nomi scelti** (tutte le proposte, "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | id del `<tbody>` | `elenco-dipendenti` | `righe-dipendenti`, `tabella-dipendenti` |
| 2 | una riga | `creaRigaDipendente` | `rigaDipendente`, `creaRigaPersona` |

## Pagina `statistiche.html` (9/12/2026)

| Decisione | Perché | Alternativa scartata |
|---|---|---|
| Tabella con mese, categoria, assegnazioni, completamenti, percentuale; numeri allineati a destra (classe `numero`) | campi dell'esempio della traccia (`numeroAssegnazioni`, `numeroCompletamenti`, `percentualeCompletamento`) | – |
| **Nessun grafico e nessuna riga dei totali** | la traccia non li chiede (scelta del 9/12/2026, confermata dall'utente) | grafico a barre CSS, riga "Totale" |
| Filtro mese con `<input type="month">`, che manda già `AAAA-MM`; in un browser senza selettore (es. Firefox) si scrive a mano e un formato sbagliato dà il 400 dell'API, mostrato nella pagina | formato del parametro `mese` dell'API; all'esame si usa Chrome o Edge | due tendine mese e anno |
| Tendine categoria (dai corsi, `riempiCategorie`) e dipendente (`riempiDipendenti`) | stesse funzioni comuni di `menu.js` | – |
| Mese mostrato come `09/2026`, percentuale come `66,67%` (`toLocaleString('it-IT')`, al massimo 2 decimali) | come le date delle altre pagine, con la virgola italiana | mostrare `2026-09` e `66.67` così come arrivano |
| Nota sotto il titolo: il mese è quello della data di assegnazione, le annullate non si contano | regole di conteggio decise con `/avanzato`: chi legge sa cosa vuol dire il numero | – |
| "Nessun dato con questi filtri." se la risposta è `[]`; con un errore la tabella si svuota | niente numeri vecchi accanto a un messaggio di errore | – |
| Voce "Statistiche" nel menu del Referente | la pagina ora esiste | – |

**Nomi scelti** (tutte le proposte, "ok"):

| # | Cosa è | Scelto | Alternative scartate |
|---|---|---|---|
| 1 | filtro mese | `filtro-mese` / `filtroMese` | `filtro-periodo`, `scelta-mese` |
| 2 | id del `<tbody>` | `elenco-statistiche` | `righe-statistiche`, `tabella-statistiche` |
| 3 | array ed elemento | `statistiche` / `statistica` | `righe`/`riga`, `riepiloghi`/`riepilogo` |
| 4 | ricarica | `caricaStatistiche` | `caricaRiepilogo`, `mostraStatistiche` |
| 5 | una riga | `creaRigaStatistica` | `rigaStatistica`, `creaRigaRiepilogo` |
| 6 | mese leggibile | `formattaMese` | `meseLeggibile`, `scriviMese` |
| 7 | percentuale leggibile | `formattaPercentuale` | `percentualeLeggibile`, `scriviPercentuale` |
