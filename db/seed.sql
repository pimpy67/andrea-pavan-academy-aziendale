-- =====================================================================
-- Dati di test – SCHELETRO D'ESAME
-- Da eseguire dopo schema.sql (Docker lo fa da solo quando il volume è vuoto).
--
-- Tutti gli utenti hanno la stessa password: Password123!
-- (hash bcrypt con costo 12, generati con bcryptjs)
--
-- ALL'ESAME (comando /database): adatta nomi e ruoli alla traccia e aggiungi
-- dati realistici per OGNI caso d'uso (almeno un utente per ruolo, ogni stato,
-- un utente senza dati per il caso "elenco vuoto", i casi limite del requisito avanzato).
-- Ordine obbligato: prima le tabelle padre, poi le figlie.
-- =====================================================================

BEGIN;

-- Svuota le tabelle e riparte con gli id da 1, così lo script si può rieseguire.
TRUNCATE utenti RESTART IDENTITY CASCADE;

-- utente_id 1 = Responsabile Uno, 2 = Dipendente Uno (password di tutti: Password123!)
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo) VALUES
    ('Responsabile', 'Uno', 'responsabile.uno@azienda.it', '$2a$12$alvKs7gYG3Fm/CS6HPdAgOOHXaDVcOmHZng.yRuqSpkFMZYQht7bq', 'Responsabile'),
    ('Dipendente', 'Uno', 'dipendente.uno@azienda.it', '$2a$12$0.2lKXVy15CaZvFuKABmNO2jVrivKAMeXFb/EXAkGQMqfiLjNcPXG', 'Dipendente');

COMMIT;
