-- =====================================================================
-- Dati di test – Academy aziendale
-- Da eseguire dopo schema.sql (Docker lo fa da solo quando il volume è vuoto).
--
-- Tutti gli utenti hanno la stessa password: Password123!
-- (hash bcrypt con costo 12, generati con bcryptjs del progetto)
--
-- Le date sono pensate per l'esame del 7/12/2026: "Scaduto" si calcola in lettura,
-- quindi le assegnazioni 'Assegnato' con scadenza prima di oggi risultano scadute.
-- Ordine obbligato: prima le tabelle padre (utenti, corsi), poi la figlia.
-- =====================================================================

BEGIN;

-- Svuota le tabelle e riparte con gli id da 1, così lo script si può rieseguire.
TRUNCATE assegnazioni_corsi, corsi, utenti RESTART IDENTITY CASCADE;

-- ---------------------------------------------------------------------
-- Utenti: 2 Referenti, 4 Dipendenti (Paolo Esposito non ha assegnazioni: caso "elenco vuoto")
-- ---------------------------------------------------------------------
-- utente_id 1 = Laura Bianchi (Referente)   2 = Marco Ferri (Referente)
--           3 = Giulia Rossi (Dipendente)   4 = Luca Verdi (Dipendente)
--           5 = Sara Conti (Dipendente)     6 = Paolo Esposito (Dipendente, nessuna assegnazione)
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo) VALUES
    ('Laura',  'Bianchi',  'referente.laura@azienda.it', '$2a$12$lj6eTSgWFKS5K.xfZ3fZmuZz3MqY3ZLH1epLP2RHWiE5r8QFjPkme', 'Referente'),
    ('Marco',  'Ferri',    'referente.marco@azienda.it', '$2a$12$qih1vcm5IcWUJ8PNSBRZWOB23OSW2yXHnIraecAjxKlesd66cDs72', 'Referente'),
    ('Giulia', 'Rossi',    'dipendente.giulia@azienda.it', '$2a$12$I5t6r46udJ5WiAdUkX6XP.n4wGS.pEIM6WCrGym8EcbmKO6gb1qqi', 'Dipendente'),
    ('Luca',   'Verdi',    'dipendente.luca@azienda.it', '$2a$12$kcR6pd5HByn2TRg2vDCFAuImC7nXWYp7O7ZKQhP6MRImHiEFkhpzK', 'Dipendente'),
    ('Sara',   'Conti',    'dipendente.sara@azienda.it', '$2a$12$3iGbskJY252TpDdAxKWgqOKoIBMcGT/bedpFniPr38rZnpjIQuCw6', 'Dipendente'),
    ('Paolo',  'Esposito', 'dipendente.paolo@azienda.it', '$2a$12$tqiSDRyifVCFom0rEvsKsOWoQixh8yNQeeBea0GLOYtGjMhwi1LMu', 'Dipendente');

-- ---------------------------------------------------------------------
-- Corsi: 4 categorie; il 7 non è attivo (ha assegnazioni: non si elimina e non si assegna);
-- l'8 non ha assegnazioni (si può eliminare).
-- ---------------------------------------------------------------------
INSERT INTO corsi (titolo, descrizione, categoria, durata_ore, obbligatorio, attivo) VALUES
    -- 1
    ('Sicurezza sul lavoro – formazione generale',
     'Concetti di rischio, danno, prevenzione e protezione; diritti e doveri dei lavoratori (D.Lgs. 81/2008).',
     'Sicurezza', 4, true, true),
    -- 2
    ('Addetti antincendio – rischio medio',
     'Prevenzione incendi, uso degli estintori e gestione dell''emergenza, con prova pratica.',
     'Sicurezza', 8, true, true),
    -- 3
    ('Excel avanzato',
     'Tabelle pivot, funzioni di ricerca, grafici e convalida dei dati per i report aziendali.',
     'Informatica', 12, false, true),
    -- 4
    ('Cybersecurity: riconoscere il phishing',
     'Come riconoscere email e messaggi fraudolenti e cosa fare quando se ne riceve uno.',
     'Informatica', 2, true, true),
    -- 5
    ('Comunicazione efficace in team',
     'Ascolto attivo, feedback e gestione delle riunioni.',
     'Soft skill', 6, false, true),
    -- 6
    ('Privacy e GDPR per i dipendenti',
     'Trattamento dei dati personali dei clienti e dei colleghi secondo il Regolamento UE 2016/679.',
     'Compliance', 3, true, true),
    -- 7 non attivo, con assegnazioni
    ('Posta elettronica con il vecchio gestionale',
     'Corso sul sistema di posta dismesso nel 2026: non più proposto.',
     'Informatica', 4, false, false),
    -- 8 senza assegnazioni, senza descrizione
    ('Public speaking',
     NULL,
     'Soft skill', 8, false, true);

-- ---------------------------------------------------------------------
-- Assegnazioni: tutti gli stati, in mesi diversi (settembre-dicembre 2026).
-- Casi limite:
--   - Scaduto: 'Assegnato' con scadenza passata (3, 8, 13);
--   - completato dopo la scadenza (16) e nel giorno della scadenza (2);
--   - assegnato in un mese e completato nel mese dopo (10, 16): per le statistiche conta il mese di assegnazione;
--   - scadenza uguale alla data di assegnazione (12);
--   - annullati (5, 17, 18), anche su un corso ora non attivo (18);
--   - settembre, Sicurezza: 3 assegnati, 2 completati = 66.67% come nell'esempio della traccia.
-- ---------------------------------------------------------------------
INSERT INTO assegnazioni_corsi
    (corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento) VALUES
    -- Giulia Rossi (3)
    (1, 3, '2026-09-07', '2026-10-31', 'Completato', '2026-09-20'),  -- 1
    (4, 3, '2026-09-14', '2026-09-30', 'Completato', '2026-09-30'),  -- 2  completato il giorno della scadenza
    (3, 3, '2026-10-05', '2026-11-30', 'Assegnato',  NULL),          -- 3  scaduto (calcolato)
    (6, 3, '2026-11-03', '2027-01-31', 'Assegnato',  NULL),          -- 4  da fare
    (5, 3, '2026-11-10', '2027-02-28', 'Annullato',  NULL),          -- 5
    (2, 3, '2026-12-01', '2027-03-31', 'Assegnato',  NULL),          -- 6  da fare
    -- Luca Verdi (4)
    (1, 4, '2026-09-07', '2026-10-31', 'Completato', '2026-10-15'),  -- 7  assegnato a settembre, completato a ottobre
    (4, 4, '2026-09-14', '2026-09-30', 'Assegnato',  NULL),          -- 8  scaduto (calcolato)
    (7, 4, '2026-09-21', '2026-10-31', 'Completato', '2026-10-02'),  -- 9  corso ora non attivo
    (6, 4, '2026-11-03', '2027-01-31', 'Completato', '2026-12-02'),  -- 10 assegnato a novembre, completato a dicembre
    (2, 4, '2026-12-01', '2027-03-31', 'Assegnato',  NULL),          -- 11 da fare
    (3, 4, '2026-10-30', '2026-10-30', 'Completato', '2026-10-30'),  -- 12 scadenza = assegnazione
    -- Sara Conti (5)
    (1, 5, '2026-09-07', '2026-10-31', 'Assegnato',  NULL),          -- 13 scaduto (calcolato)
    (5, 5, '2026-10-12', '2026-12-31', 'Assegnato',  NULL),          -- 14 da fare, scade a fine mese
    (3, 5, '2026-12-04', '2027-01-15', 'Assegnato',  NULL),          -- 15 da fare
    (4, 5, '2026-10-01', '2026-10-31', 'Completato', '2026-11-04'),  -- 16 completato dopo la scadenza
    (6, 5, '2026-11-03', '2027-01-31', 'Annullato',  NULL),          -- 17
    (7, 5, '2026-09-21', '2026-10-31', 'Annullato',  NULL);          -- 18 annullato, corso ora non attivo

COMMIT;
