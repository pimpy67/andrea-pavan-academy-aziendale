-- =====================================================================
-- Schema del database – SCHELETRO D'ESAME
-- PostgreSQL 17
--
-- Contiene solo la tabella utenti, che serve a registrazione e login.
-- ALL'ESAME (comando /database):
--   - adatta campi e ruoli di utenti alla traccia (CHECK su ruolo e DEFAULT);
--   - aggiungi le altre tabelle DOPO utenti, con PK, FK (ON DELETE), CHECK e DEFAULT;
--   - aggiungi i DROP delle nuove tabelle in testa, in ordine inverso (prima i figli).
--
-- Viene eseguito da Docker solo quando il volume è vuoto.
-- Per rieseguirlo: docker compose down -v && docker compose up -d
-- =====================================================================

BEGIN;

DROP TABLE IF EXISTS utenti;

-- ---------------------------------------------------------------------
-- Utenti
-- La password non viene mai salvata in chiaro: si salva solo l'hash bcrypt.
-- ---------------------------------------------------------------------
CREATE TABLE utenti (
    utente_id      INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    nome           VARCHAR(50)  NOT NULL CHECK (btrim(nome) <> ''),
    cognome        VARCHAR(50)  NOT NULL CHECK (btrim(cognome) <> ''),
    email          VARCHAR(100) NOT NULL UNIQUE CHECK (position('@' IN email) > 1),
    password_hash  VARCHAR(255) NOT NULL,
    -- DA ADATTARE: ruoli della traccia. Il DEFAULT è il ruolo di chi si registra da solo.
    ruolo          VARCHAR(20)  NOT NULL DEFAULT 'Dipendente'
                   CHECK (ruolo IN ('Dipendente', 'Responsabile')),
    data_creazione TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMIT;
