# Modello dei dati – Academy aziendale

> Passo A di `/database`: tabelle, relazioni, vincoli e nomi. **Nessun file .sql ancora**: si scrive dopo l'ok sui nomi.
> Fonti: `traccia-esame.md` (modello dei dati suggerito, regole funzionali, validazioni) e `docs/analisi-traccia.md` (decisioni approvate).
> Regola generale: la traccia **alla lettera**. Ogni vincolo qui sotto nasce da una frase della traccia (citata) o da una decisione già approvata.

---

## 1. Le tabelle

### `utenti` (c'è già nello scheletro: cambia solo il ruolo)

| Colonna | Tipo | Vincoli | Da dove nasce |
|---|---|---|---|
| `utente_id` | `INTEGER` | PRIMARY KEY, `GENERATED ALWAYS AS IDENTITY` | UtenteID |
| `nome` | `VARCHAR(50)` | NOT NULL, CHECK non vuoto | Nome |
| `cognome` | `VARCHAR(50)` | NOT NULL, CHECK non vuoto | Cognome |
| `email` | `VARCHAR(100)` | NOT NULL, **UNIQUE**, CHECK contiene `@` | Email: "obbligatoria e univoca" |
| `password_hash` | `VARCHAR(255)` | NOT NULL | Password (si salva solo l'hash bcrypt) |
| `ruolo` | `VARCHAR(20)` | NOT NULL, DEFAULT `'Dipendente'`, CHECK in (`'Dipendente'`, `'Referente'`) | Ruolo (decisione 1 e 2 dell'analisi) |
| `data_creazione` | `TIMESTAMPTZ` | NOT NULL, DEFAULT `now()` | c'è già nello scheletro, si lascia |

**Cosa cambia rispetto allo scheletro:** solo il CHECK del ruolo (`'Responsabile'` → `'Referente'`). Il DEFAULT resta `'Dipendente'`: è il ruolo di chi si registra da solo.

### `corsi` (CorsoAcademy)

| Colonna | Tipo | Vincoli | Da dove nasce |
|---|---|---|---|
| `corso_id` | `INTEGER` | PRIMARY KEY, `GENERATED ALWAYS AS IDENTITY` | CorsoID |
| `titolo` | `VARCHAR(100)` | NOT NULL, CHECK non vuoto | "un corso deve avere un titolo" |
| `descrizione` | `TEXT` | può essere NULL | Descrizione (la traccia non la rende obbligatoria) |
| `categoria` | `VARCHAR(50)` | NOT NULL, CHECK non vuota | "un corso deve avere una categoria" (testo: decisione 3) |
| `durata_ore` | `INTEGER` | NOT NULL, CHECK `> 0` | "la durata prevista … maggiore di zero" (intero: decisione 16) |
| `obbligatorio` | `BOOLEAN` | NOT NULL, DEFAULT `false` | "eventuale obbligatorietà" |
| `attivo` | `BOOLEAN` | NOT NULL, DEFAULT `true` | "stato del corso, attivo o non attivo" |

### `assegnazioni_corsi` (AssegnazioneCorso)

| Colonna | Tipo | Vincoli | Da dove nasce |
|---|---|---|---|
| `assegnazione_id` | `INTEGER` | PRIMARY KEY, `GENERATED ALWAYS AS IDENTITY` | AssegnazioneID |
| `corso_id` | `INTEGER` | NOT NULL, FOREIGN KEY → `corsi` | "deve essere associata a un corso" |
| `dipendente_id` | `INTEGER` | NOT NULL, FOREIGN KEY → `utenti` | "deve essere associata a un dipendente" |
| `data_assegnazione` | `DATE` | NOT NULL, DEFAULT `CURRENT_DATE` | DataAssegnazione (se manca vale oggi: decisione 12) |
| `data_scadenza` | `DATE` | NOT NULL | DataScadenza |
| `stato` | `VARCHAR(20)` | NOT NULL, DEFAULT `'Assegnato'`, CHECK in (`'Assegnato'`, `'Completato'`, `'Scaduto'`, `'Annullato'`) | "lo stato deve appartenere all'insieme degli stati previsti" |
| `data_completamento` | `DATE` | può essere NULL | DataCompletamento ("eventuale") |

`DATE` e non `TIMESTAMPTZ`: la traccia parla di date (assegnazione, scadenza, completamento), non di orari.

---

## 2. Le relazioni

| Foreign key | Da → a | Cardinalità, a parole | ON DELETE | Perché |
|---|---|---|---|---|
| `assegnazioni_corsi.corso_id` | `assegnazioni_corsi` → `corsi` | **1:N**: un corso è assegnato molte volte; ogni assegnazione riguarda un solo corso | **RESTRICT** | regola della traccia: "un corso non può essere eliminato se ha assegnazioni collegate". Il database rifiuta il DELETE anche se l'API dimenticasse il controllo |
| `assegnazioni_corsi.dipendente_id` | `assegnazioni_corsi` → `utenti` | **1:N**: un dipendente ha molte assegnazioni; ogni assegnazione è di un solo dipendente | **RESTRICT** | l'app non elimina utenti; se succedesse da pgAdmin, si perderebbe lo storico delle assegnazioni e delle statistiche. CASCADE scartato per questo motivo |

Insieme, le due relazioni fanno di `assegnazioni_corsi` il **collegamento N:N** tra dipendenti e corsi: un dipendente segue molti corsi, un corso è seguito da molti dipendenti, e ogni coppia ha le sue date e il suo stato.

Il database non può controllare che `dipendente_id` sia un utente con ruolo **Dipendente** (una FOREIGN KEY guarda solo l'id): lo controlla l'API (404 "Dipendente non trovato", decisione 14).

---

## 3. UNIQUE e CHECK

| Vincolo | Tabella | Regola | Frase della traccia |
|---|---|---|---|
| UNIQUE `email` | utenti | nessuna email ripetuta | "email obbligatoria e univoca" (c'è già) |
| CHECK nome, cognome, titolo, categoria non vuoti (`btrim(...) <> ''`) | utenti, corsi | un testo fatto solo di spazi non vale | "deve avere un titolo / una categoria" |
| CHECK `durata_ore > 0` | corsi | | "maggiore di zero" |
| CHECK `ruolo IN (...)` | utenti | solo i due ruoli | ruoli della traccia |
| CHECK `stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')` | assegnazioni_corsi | scritti **esattamente** come nella traccia | "deve appartenere all'insieme degli stati previsti" |
| CHECK `data_scadenza >= data_assegnazione` | assegnazioni_corsi | | "la data di scadenza non può essere precedente alla data di assegnazione" |
| CHECK `data_completamento IS NULL OR data_completamento >= data_assegnazione` | assegnazioni_corsi | | "la data di completamento, se presente, non può essere precedente…" |
| CHECK stato ↔ data di completamento | assegnazioni_corsi | `data_completamento` c'è **se e solo se** `stato = 'Completato'` | "eventuale data di completamento" (coerenza tra stato e campi collegati) |

**Niente UNIQUE su (corso, dipendente):** la traccia non vieta di assegnare due volte lo stesso corso (decisione 13: tolto).
**"Scaduto" nel CHECK ma mai scritto dall'app:** è calcolato in lettura (decisione 4); il CHECK ammette comunque i 4 stati della traccia, così il valore è valido se un giorno lo si volesse salvare.

---

## 4. Diagramma ER

```mermaid
erDiagram
    utenti ||--o{ assegnazioni_corsi : "riceve"
    corsi  ||--o{ assegnazioni_corsi : "è assegnato in"

    utenti {
        INTEGER utente_id PK
        VARCHAR nome
        VARCHAR cognome
        VARCHAR email UK
        VARCHAR password_hash
        VARCHAR ruolo "Dipendente | Referente"
        TIMESTAMPTZ data_creazione
    }
    corsi {
        INTEGER corso_id PK
        VARCHAR titolo
        TEXT descrizione "può essere NULL"
        VARCHAR categoria
        INTEGER durata_ore "maggiore di 0"
        BOOLEAN obbligatorio
        BOOLEAN attivo
    }
    assegnazioni_corsi {
        INTEGER assegnazione_id PK
        INTEGER corso_id FK
        INTEGER dipendente_id FK
        DATE data_assegnazione
        DATE data_scadenza
        VARCHAR stato "Assegnato | Completato | Scaduto | Annullato"
        DATE data_completamento "solo se Completato"
    }
```

`||--o{` si legge: "uno ed uno solo" da una parte, "zero o molti" dall'altra (un corso può non essere mai stato assegnato, un dipendente può non avere assegnazioni).

---

## 5. Scelte non scritte nella traccia, con il motivo

| Scelta | Motivo |
|---|---|
| `GENERATED ALWAYS AS IDENTITY` per gli id | come `utenti` nello scheletro: è il database a dare i numeri, il client non può imporli |
| Lunghezze `VARCHAR` (100 titolo, 50 categoria, 20 stato) | limiti ragionevoli; l'API li controllerà (400) prima che PostgreSQL dia errore |
| `descrizione` `TEXT` e facoltativa | una descrizione può essere lunga; la traccia non la mette tra le validazioni obbligatorie |
| DEFAULT `attivo = true`, `obbligatorio = false`, `stato = 'Assegnato'`, `data_assegnazione = CURRENT_DATE` | sono i valori di un corso / di un'assegnazione appena creati |
| ON DELETE RESTRICT su entrambe le FK | vedi sezione 2 |
| Vincoli di tabella con un nome (sezione 6) | quando un INSERT viola il vincolo, PostgreSQL scrive il nome nell'errore: così si capisce subito quale regola è stata violata. I CHECK su una sola colonna (non vuoto, `> 0`, `IN`) restano senza nome, come nello scheletro |

---

## 6. Tabella dei nomi

Solo i nomi **nuovi**. Quelli che ci sono già (`utenti`, `utente_id`, `nome`, `cognome`, `email`, `password_hash`, `ruolo`, `data_creazione`) e i valori già decisi nell'analisi (ruoli `'Dipendente'`/`'Referente'`, stati della traccia) non si cambiano.

| # | Cosa è | Proposta | Alternative (2) | Perché la proposta |
|---|---|---|---|---|
| 1 | tabella dei corsi | `corsi` | a) `corsi_academy`, b) `catalogo_corsi` | corto e al plurale; nell'app c'è un solo tipo di corso |
| 2 | id del corso | `corso_id` | a) `id_corso`, b) `id` | stesso schema di `utente_id`: si capisce subito di che tabella è |
| 3 | titolo del corso | `titolo` | a) `nome_corso`, b) `titolo_corso` | è la parola della traccia |
| 4 | descrizione del corso | `descrizione` | a) `descrizione_corso`, b) `dettagli` | è la parola della traccia |
| 5 | categoria del corso | `categoria` | a) `area_formativa`, b) `tipologia` | è la parola della traccia |
| 6 | durata prevista in ore | `durata_ore` | a) `ore_previste`, b) `durata_prevista_ore` | dice cosa e l'unità di misura; è quasi DurataOre della traccia |
| 7 | il corso è obbligatorio (sì/no) | `obbligatorio` | a) `e_obbligatorio`, b) `corso_obbligatorio` | è la parola della traccia; in una colonna booleana si legge già come sì/no |
| 8 | il corso è attivo (sì/no) | `attivo` | a) `e_attivo`, b) `disponibile` | è la parola della traccia |
| 9 | tabella delle assegnazioni | `assegnazioni_corsi` | a) `assegnazioni`, b) `corsi_assegnati` | come l'esempio di endpoint della traccia (`/api/assegnazioni-corsi`): nome della tabella e percorso si somigliano |
| 10 | id dell'assegnazione | `assegnazione_id` | a) `id_assegnazione`, b) `id` | stesso schema di `utente_id` |
| 11 | corso assegnato (FK) | `corso_id` | a) `id_corso`, b) `corso` | stesso nome della colonna a cui punta: il JOIN si legge da solo |
| 12 | dipendente a cui è assegnato (FK → `utenti`) | `dipendente_id` | a) `utente_id`, b) `assegnato_a` | è DipendenteID della traccia e dice il ruolo, non solo "un utente" |
| 13 | data di assegnazione | `data_assegnazione` | a) `assegnato_il`, b) `data_inizio` | parola della traccia |
| 14 | data di scadenza | `data_scadenza` | a) `scadenza`, b) `scade_il` | parola della traccia |
| 15 | stato dell'assegnazione | `stato` | a) `stato_assegnazione`, b) `situazione` | parola della traccia; nella tabella non c'è un altro stato |
| 16 | data di completamento | `data_completamento` | a) `completato_il`, b) `data_fine` | parola della traccia |
| 17 | vincolo: scadenza non prima dell'assegnazione | `scadenza_dopo_assegnazione` | a) `controllo_data_scadenza`, b) `date_assegnazione_valide` | dice la regola: nell'errore si legge cosa non va |
| 18 | vincolo: completamento non prima dell'assegnazione | `completamento_dopo_assegnazione` | a) `controllo_data_completamento`, b) `date_completamento_valide` | come il 17 |
| 19 | vincolo: data di completamento solo se Completato | `completamento_solo_se_completato` | a) `stato_e_completamento_coerenti`, b) `controllo_stato_completamento` | dice esattamente la regola |
| 20 | FK verso `corsi` | `assegnazioni_corso_fk` | a) `fk_corso`, b) `assegnazione_del_corso` | tabella + cosa collega + `_fk`: nell'errore "non puoi eliminare il corso" si riconosce subito |
| 21 | FK verso `utenti` | `assegnazioni_dipendente_fk` | a) `fk_dipendente`, b) `assegnazione_del_dipendente` | come il 20 |
