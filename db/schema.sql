-- =====================================================================
-- Schema del database – Academy aziendale (percorsi formativi interni)
-- PostgreSQL 17
--
-- Tre tabelle, come nel modello suggerito dalla traccia:
--   utenti               Dipendenti e Referenti Academy
--   corsi                il catalogo dei corsi
--   assegnazioni_corsi   quale corso è assegnato a quale dipendente, con date e stato
-- Spiegazione delle scelte: docs/modello-dati.md
--
-- Viene eseguito da Docker solo quando il volume è vuoto.
-- Per rieseguirlo: docker compose down -v, poi docker compose up -d
-- =====================================================================

BEGIN;

-- In ordine inverso: prima la tabella figlia (che punta alle altre), poi le padri.
DROP TABLE IF EXISTS assegnazioni_corsi;
DROP TABLE IF EXISTS corsi;
DROP TABLE IF EXISTS utenti;

-- ---------------------------------------------------------------------
-- Utenti
-- La password non viene mai salvata in chiaro: si salva solo l'hash bcrypt.
-- Il ruolo di chi si registra da solo è Dipendente (DEFAULT): i Referenti esistono solo nel seed.
-- ---------------------------------------------------------------------
CREATE TABLE utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    -- Traccia: "l'email dell'utente deve essere obbligatoria e univoca".
    email          VARCHAR(100) NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
    password_hash  VARCHAR(255) NOT NULL,
    ruolo          VARCHAR(20)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Referente')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- Corsi (catalogo dell'Academy)
-- Un corso non attivo resta nel catalogo ma non si può usare per nuove assegnazioni
-- (lo controlla l'API).
-- ---------------------------------------------------------------------
CREATE TABLE corsi (
    corso_id     INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    -- Traccia: "un corso deve avere un titolo".
    titolo       VARCHAR(100) NOT NULL CHECK (btrim(titolo) <> ''),
    -- Facoltativa: la traccia non la mette tra le validazioni.
    descrizione  TEXT,
    -- Traccia: "un corso deve avere una categoria". Testo libero, come nel modello della traccia.
    categoria    VARCHAR(50)  NOT NULL CHECK (btrim(categoria) <> ''),
    -- Traccia: "la durata prevista di un corso deve essere maggiore di zero".
    durata_ore   INTEGER      NOT NULL CHECK (durata_ore > 0),
    obbligatorio BOOLEAN      NOT NULL DEFAULT false,
    attivo       BOOLEAN      NOT NULL DEFAULT true
);

-- ---------------------------------------------------------------------
-- Assegnazioni dei corsi ai dipendenti
-- Collega molti dipendenti a molti corsi (N:N), con date e stato.
-- "Scaduto" non viene scritto dall'app: si calcola in lettura
-- (stato 'Assegnato' con data_scadenza già passata).
-- ---------------------------------------------------------------------
CREATE TABLE assegnazioni_corsi (
    assegnazione_id    INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    corso_id           INTEGER     NOT NULL,
    dipendente_id      INTEGER     NOT NULL,
    data_assegnazione  DATE        NOT NULL DEFAULT CURRENT_DATE,
    data_scadenza      DATE        NOT NULL,
    -- Traccia: "lo stato dell'assegnazione deve appartenere all'insieme degli stati previsti".
    stato              VARCHAR(20) NOT NULL DEFAULT 'Assegnato'
                       CHECK (stato IN ('Assegnato', 'Completato', 'Scaduto', 'Annullato')),
    data_completamento DATE,

    -- Traccia: "un corso non può essere eliminato se ha assegnazioni collegate" → RESTRICT.
    CONSTRAINT assegnazioni_corso_fk
        FOREIGN KEY (corso_id) REFERENCES corsi (corso_id) ON DELETE RESTRICT,
    -- Un utente con assegnazioni non si elimina: si perderebbe lo storico.
    CONSTRAINT assegnazioni_dipendente_fk
        FOREIGN KEY (dipendente_id) REFERENCES utenti (utente_id) ON DELETE RESTRICT,

    -- Traccia: "la data di scadenza non può essere precedente alla data di assegnazione".
    CONSTRAINT scadenza_dopo_assegnazione
        CHECK (data_scadenza >= data_assegnazione),
    -- Traccia: "la data di completamento, se presente, non può essere precedente alla data di assegnazione".
    CONSTRAINT completamento_dopo_assegnazione
        CHECK (data_completamento IS NULL OR data_completamento >= data_assegnazione),
    -- Coerenza tra stato e data: la data di completamento c'è se e solo se lo stato è Completato.
    CONSTRAINT completamento_solo_se_completato
        CHECK (
            (stato = 'Completato' AND data_completamento IS NOT NULL)
            OR (stato <> 'Completato' AND data_completamento IS NULL)
        )
);

COMMIT;
