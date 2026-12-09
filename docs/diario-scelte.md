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
