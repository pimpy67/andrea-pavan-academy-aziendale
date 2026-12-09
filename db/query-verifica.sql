-- =====================================================================
-- Query di verifica – Academy aziendale
-- Da eseguire in pgAdmin (Strumento di query, F5) oppure con psql.
--
-- Il metodo: ogni query dell'API si prova QUI prima, con valori fissi
-- (es. WHERE dipendente_id = 3). Solo quando il risultato è giusto la si porta
-- in api/server.js, dove i valori fissi diventano $1, $2...
-- I comandi /database e /endpoint aggiungono qui le loro query.
--
-- I risultati attesi valgono con il seed (db/seed.sql) e la data di oggi 7/12/2026:
-- "Scaduto" si calcola con CURRENT_DATE, quindi in un altro giorno può cambiare.
-- =====================================================================


-- =====================================================================
-- 1. CONTEGGI
-- =====================================================================

-- 1.1 Righe per tabella.   Atteso: utenti 6, corsi 8, assegnazioni 18
SELECT
    (SELECT count(*) FROM utenti)             AS utenti,
    (SELECT count(*) FROM corsi)              AS corsi,
    (SELECT count(*) FROM assegnazioni_corsi) AS assegnazioni;

-- 1.2 Utenti per ruolo.   Atteso: Dipendente 4, Referente 2
SELECT ruolo, count(*) AS quanti
FROM utenti
GROUP BY ruolo
ORDER BY ruolo;

-- 1.3 Corsi attivi e non attivi.   Atteso: false 1, true 7
SELECT attivo, count(*) AS quanti
FROM corsi
GROUP BY attivo
ORDER BY attivo;

-- 1.4 Assegnazioni per stato SALVATO.   Atteso: Annullato 3, Assegnato 8, Completato 7
SELECT stato, count(*) AS quante
FROM assegnazioni_corsi
GROUP BY stato
ORDER BY stato;

-- 1.5 Assegnazioni per stato EFFETTIVO (Scaduto calcolato: Assegnato con scadenza passata).
--     Atteso: Annullato 3, Assegnato 5, Completato 7, Scaduto 3
SELECT
    CASE
        WHEN stato = 'Assegnato' AND data_scadenza < CURRENT_DATE THEN 'Scaduto'
        ELSE stato
    END AS stato_effettivo,
    count(*) AS quante
FROM assegnazioni_corsi
GROUP BY stato_effettivo
ORDER BY stato_effettivo;


-- =====================================================================
-- 2. RELAZIONI: JOIN e righe orfane
-- =====================================================================

-- 2.1 Ogni assegnazione con il titolo del corso e il nome del dipendente.   Atteso: 18 righe
SELECT a.assegnazione_id, c.titolo, c.categoria, u.nome, u.cognome, a.stato
FROM assegnazioni_corsi a
JOIN corsi c  ON c.corso_id  = a.corso_id
JOIN utenti u ON u.utente_id = a.dipendente_id
ORDER BY a.assegnazione_id;

-- 2.2 Assegnazioni orfane di corso (corso_id che non esiste).   Atteso: 0 righe
SELECT a.assegnazione_id
FROM assegnazioni_corsi a
LEFT JOIN corsi c ON c.corso_id = a.corso_id
WHERE c.corso_id IS NULL;

-- 2.3 Assegnazioni orfane di dipendente (dipendente_id che non esiste).   Atteso: 0 righe
SELECT a.assegnazione_id
FROM assegnazioni_corsi a
LEFT JOIN utenti u ON u.utente_id = a.dipendente_id
WHERE u.utente_id IS NULL;

-- 2.4 Assegnazioni date a un utente che NON è Dipendente (la FK non lo impedisce: lo fa l'API).
--     Atteso: 0 righe
SELECT a.assegnazione_id, u.ruolo
FROM assegnazioni_corsi a
JOIN utenti u ON u.utente_id = a.dipendente_id
WHERE u.ruolo <> 'Dipendente';

-- 2.5 Quante assegnazioni ha ogni corso (0 = si può eliminare).
--     Atteso: 8 righe; corso 8 "Public speaking" 0, corso 7 (non attivo) 2
SELECT c.corso_id, c.titolo, c.attivo, count(a.assegnazione_id) AS assegnazioni
FROM corsi c
LEFT JOIN assegnazioni_corsi a ON a.corso_id = c.corso_id
GROUP BY c.corso_id, c.titolo, c.attivo
ORDER BY c.corso_id;


-- =====================================================================
-- 3. QUERY PRINCIPALI DELL'API (con valori fissi)
-- =====================================================================

-- 3.1 GET /api/utenti/dipendenti – elenco dei dipendenti, senza hash.
--     Atteso: 4 righe: Conti Sara, Esposito Paolo, Rossi Giulia, Verdi Luca
SELECT utente_id, nome, cognome, email, ruolo
FROM utenti
WHERE ruolo = 'Dipendente'
ORDER BY cognome, nome;

-- 3.2 GET /api/corsi?categoria=Informatica – catalogo filtrato per categoria.
--     Atteso: 3 righe (corsi 3, 4, 7)
SELECT corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo
FROM corsi
WHERE categoria = 'Informatica'
ORDER BY titolo;

-- 3.3 GET /api/corsi?attivo=false – solo i corsi non attivi.   Atteso: 1 riga (corso 7)
SELECT corso_id, titolo, categoria, attivo
FROM corsi
WHERE attivo = false
ORDER BY titolo;

-- 3.4 GET /api/corsi/1 – dettaglio di un corso.   Atteso: 1 riga, "Sicurezza sul lavoro – formazione generale"
SELECT corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo
FROM corsi
WHERE corso_id = 1;

-- 3.5 GET /api/assegnazioni-corsi come Dipendente Giulia Rossi (id 3): solo le sue,
--     con i dati del corso e lo stato effettivo, in ordine di scadenza.
--     Atteso: 6 righe (assegnazioni 1, 2, 3, 4, 5, 6); la 3 risulta Scaduto
SELECT a.assegnazione_id, c.titolo, c.categoria, c.durata_ore,
       a.data_assegnazione, a.data_scadenza,
       CASE
           WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
           ELSE a.stato
       END AS stato,
       a.data_completamento
FROM assegnazioni_corsi a
JOIN corsi c ON c.corso_id = a.corso_id
WHERE a.dipendente_id = 3
ORDER BY a.data_scadenza, a.assegnazione_id;

-- 3.6 Filtro per stato effettivo "Scaduto" (Giulia).   Atteso: 1 riga (assegnazione 3, Excel avanzato)
SELECT a.assegnazione_id, c.titolo, a.data_scadenza
FROM assegnazioni_corsi a
JOIN corsi c ON c.corso_id = a.corso_id
WHERE a.dipendente_id = 3
  AND a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE;

-- 3.7 Filtro per stato "Assegnato" effettivo (da fare, non scaduto), per tutti.
--     Atteso: 5 righe (assegnazioni 4, 6, 11, 14, 15)
SELECT a.assegnazione_id, a.dipendente_id, a.data_scadenza
FROM assegnazioni_corsi a
WHERE a.stato = 'Assegnato' AND a.data_scadenza >= CURRENT_DATE
ORDER BY a.assegnazione_id;

-- 3.8 GET /api/assegnazioni-corsi?categoria=Sicurezza come Referente (tutte).
--     Atteso: 5 righe (assegnazioni 1, 6, 7, 11, 13)
SELECT a.assegnazione_id, u.cognome, u.nome, c.titolo, a.stato
FROM assegnazioni_corsi a
JOIN corsi c  ON c.corso_id  = a.corso_id
JOIN utenti u ON u.utente_id = a.dipendente_id
WHERE c.categoria = 'Sicurezza'
ORDER BY a.assegnazione_id;

-- 3.9 Filtri per corso e per dipendente (Referente): corso 4, dipendente 4 (Luca Verdi).
--     Atteso: corso_id = 4 → 3 righe (2, 8, 16); dipendente_id = 4 → 6 righe (7-12)
SELECT a.assegnazione_id FROM assegnazioni_corsi a WHERE a.corso_id = 4 ORDER BY a.assegnazione_id;
SELECT a.assegnazione_id FROM assegnazioni_corsi a WHERE a.dipendente_id = 4 ORDER BY a.assegnazione_id;

-- 3.10 Filtro per scadenza (scadenza_entro=2026-12-31) per Sara Conti (id 5).
--      Atteso: 4 righe (13, 16, 18 al 31/10; 14 al 31/12)
SELECT a.assegnazione_id, a.data_scadenza
FROM assegnazioni_corsi a
WHERE a.dipendente_id = 5 AND a.data_scadenza <= '2026-12-31'
ORDER BY a.data_scadenza, a.assegnazione_id;

-- 3.11 GET /api/assegnazioni-corsi/3 – dettaglio con i dati del corso e del dipendente.
--      L'API poi confronta dipendente_id con l'id del token (3 = Giulia: sua; altri dipendenti: 403).
--      Atteso: 1 riga, Excel avanzato, Giulia Rossi, dipendente_id 3, Scaduto
SELECT a.assegnazione_id, a.dipendente_id, u.nome, u.cognome,
       c.corso_id, c.titolo, c.descrizione, c.categoria, c.durata_ore, c.obbligatorio,
       a.data_assegnazione, a.data_scadenza,
       CASE
           WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
           ELSE a.stato
       END AS stato,
       a.data_completamento
FROM assegnazioni_corsi a
JOIN corsi c  ON c.corso_id  = a.corso_id
JOIN utenti u ON u.utente_id = a.dipendente_id
WHERE a.assegnazione_id = 3;

-- 3.12 DELETE /api/corsi/:id – il corso ha assegnazioni collegate?
--      Atteso: corso 7 → 2 (risposta 409); corso 8 → 0 (si può eliminare)
SELECT count(*) AS collegate FROM assegnazioni_corsi WHERE corso_id = 7;
SELECT count(*) AS collegate FROM assegnazioni_corsi WHERE corso_id = 8;

-- 3.13 Base del requisito avanzato (GET /api/statistiche/academy), con le proposte dell'analisi:
--      mese della data di assegnazione, annullate escluse, percentuale con 2 decimali.
--      Le decisioni definitive si prendono con /avanzato.
--      Atteso: 7 righe
--        2026-09 Informatica 3 2 66.67 | 2026-09 Sicurezza 3 2 66.67 | 2026-10 Informatica 3 2 66.67
--        2026-10 Soft skill 1 0 0.00   | 2026-11 Compliance 2 1 50.00 | 2026-12 Informatica 1 0 0.00
--        2026-12 Sicurezza 2 0 0.00
SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
       c.categoria,
       count(*) AS numero_assegnazioni,
       sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) AS numero_completamenti,
       round(100.0 * sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) / count(*), 2)
           AS percentuale_completamento
FROM assegnazioni_corsi a
JOIN corsi c ON c.corso_id = a.corso_id
WHERE a.stato <> 'Annullato'
GROUP BY mese, c.categoria
ORDER BY mese, c.categoria;

-- 3.14 Stessa query con i filtri dell'esempio della traccia: mese=2026-09, categoria=Sicurezza.
--      Atteso: 1 riga: 2026-09 Sicurezza 3 2 66.67
SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
       c.categoria,
       count(*) AS numero_assegnazioni,
       sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) AS numero_completamenti,
       round(100.0 * sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) / count(*), 2)
           AS percentuale_completamento
FROM assegnazioni_corsi a
JOIN corsi c ON c.corso_id = a.corso_id
WHERE a.stato <> 'Annullato'
  AND to_char(a.data_assegnazione, 'YYYY-MM') = '2026-09'
  AND c.categoria = 'Sicurezza'
GROUP BY mese, c.categoria
ORDER BY mese, c.categoria;


-- =====================================================================
-- 4. VINCOLI: ogni comando qui sotto DEVE FALLIRE.
--    Ognuno sta in BEGIN ... ROLLBACK: il database resta pulito.
--    (Dopo l'errore la transazione è "interrotta": ROLLBACK la chiude.)
-- =====================================================================

-- 4.1 CHECK ruolo: ruolo non previsto.   Atteso: ERRORE violates check constraint "utenti_ruolo_check"
BEGIN;
INSERT INTO utenti (nome, cognome, email, password_hash, ruolo)
VALUES ('Mario', 'Neri', 'mario.neri@azienda.it', 'x', 'Amministratore');
ROLLBACK;

-- 4.2 UNIQUE email: email già usata.   Atteso: ERRORE duplicate key "utenti_email_key"
BEGIN;
INSERT INTO utenti (nome, cognome, email, password_hash)
VALUES ('Laura', 'Copia', 'referente.laura@azienda.it', 'x');
ROLLBACK;

-- 4.3 CHECK email: senza @.   Atteso: ERRORE "utenti_email_check"
BEGIN;
INSERT INTO utenti (nome, cognome, email, password_hash)
VALUES ('Mario', 'Neri', 'mario.neri.azienda.it', 'x');
ROLLBACK;

-- 4.4 CHECK nome non vuoto.   Atteso: ERRORE "utenti_nome_check"
BEGIN;
INSERT INTO utenti (nome, cognome, email, password_hash)
VALUES ('   ', 'Neri', 'mario.neri@azienda.it', 'x');
ROLLBACK;

-- 4.5 CHECK titolo non vuoto.   Atteso: ERRORE "corsi_titolo_check"
BEGIN;
INSERT INTO corsi (titolo, categoria, durata_ore) VALUES ('  ', 'Sicurezza', 4);
ROLLBACK;

-- 4.6 NOT NULL titolo.   Atteso: ERRORE null value in column "titolo"
BEGIN;
INSERT INTO corsi (categoria, durata_ore) VALUES ('Sicurezza', 4);
ROLLBACK;

-- 4.7 CHECK categoria non vuota.   Atteso: ERRORE "corsi_categoria_check"
BEGIN;
INSERT INTO corsi (titolo, categoria, durata_ore) VALUES ('Primo soccorso', '', 4);
ROLLBACK;

-- 4.8 CHECK durata > 0.   Atteso: ERRORE "corsi_durata_ore_check"
BEGIN;
INSERT INTO corsi (titolo, categoria, durata_ore) VALUES ('Primo soccorso', 'Sicurezza', 0);
ROLLBACK;

-- 4.9 CHECK stato: stato non previsto.   Atteso: ERRORE "assegnazioni_corsi_stato_check"
BEGIN;
INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_assegnazione, data_scadenza, stato)
VALUES (1, 6, '2026-12-01', '2026-12-31', 'In corso');
ROLLBACK;

-- 4.10 CHECK scadenza_dopo_assegnazione.   Atteso: ERRORE "scadenza_dopo_assegnazione"
BEGIN;
INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_assegnazione, data_scadenza)
VALUES (1, 6, '2026-12-01', '2026-11-30');
ROLLBACK;

-- 4.11 CHECK completamento_dopo_assegnazione.   Atteso: ERRORE "completamento_dopo_assegnazione"
BEGIN;
UPDATE assegnazioni_corsi
SET stato = 'Completato', data_completamento = '2026-11-30'
WHERE assegnazione_id = 6;   -- assegnata il 2026-12-01
ROLLBACK;

-- 4.12 CHECK completamento_solo_se_completato: Completato senza data.
--      Atteso: ERRORE "completamento_solo_se_completato"
BEGIN;
UPDATE assegnazioni_corsi SET stato = 'Completato' WHERE assegnazione_id = 4;
ROLLBACK;

-- 4.13 CHECK completamento_solo_se_completato: data di completamento su un'assegnazione non Completata.
--      Atteso: ERRORE "completamento_solo_se_completato"
BEGIN;
UPDATE assegnazioni_corsi SET data_completamento = '2026-12-05' WHERE assegnazione_id = 4;
ROLLBACK;

-- 4.14 FOREIGN KEY verso corsi: corso inesistente.   Atteso: ERRORE "assegnazioni_corso_fk"
BEGIN;
INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_scadenza)
VALUES (999, 6, '2027-01-31');
ROLLBACK;

-- 4.15 FOREIGN KEY verso utenti: dipendente inesistente.   Atteso: ERRORE "assegnazioni_dipendente_fk"
BEGIN;
INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_scadenza)
VALUES (1, 999, '2027-01-31');
ROLLBACK;

-- 4.16 ON DELETE RESTRICT: eliminare un corso con assegnazioni.   Atteso: ERRORE "assegnazioni_corso_fk"
BEGIN;
DELETE FROM corsi WHERE corso_id = 1;
ROLLBACK;

-- 4.17 ON DELETE RESTRICT: eliminare un dipendente con assegnazioni.   Atteso: ERRORE "assegnazioni_dipendente_fk"
BEGIN;
DELETE FROM utenti WHERE utente_id = 3;
ROLLBACK;

-- =====================================================================
-- 5. QUERY DEGLI ENDPOINT, scritte come le costruisce la rotta
-- =====================================================================

-- 5.1 GET /api/corsi?categoria=Informatica&attivo=true – i due filtri insieme.
--     Nella rotta: 'Informatica' → $1, true → $2 (le condizioni si aggiungono solo se il filtro c'è).
--     Atteso: 2 righe, "Cybersecurity: riconoscere il phishing" (4) ed "Excel avanzato" (3); il corso 7 no, è non attivo
SELECT corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo
FROM corsi
WHERE categoria = 'Informatica' AND attivo = true
ORDER BY titolo;

-- 5.2 GET /api/corsi senza filtri.   Atteso: 8 righe (tutti i corsi, anche il 7 non attivo), in ordine di titolo
SELECT corso_id, titolo, categoria, durata_ore, obbligatorio, attivo
FROM corsi
ORDER BY titolo;

-- 5.3 GET /api/corsi/7 – dettaglio di un corso non attivo (il Referente lo vede comunque).
--     Nella rotta: 7 → $1.   Atteso: 1 riga, "Posta elettronica con il vecchio gestionale", attivo = false
SELECT corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo
FROM corsi
WHERE corso_id = 7;

-- 5.4 GET /api/corsi/999 – corso inesistente.   Atteso: 0 righe (nella rotta diventa 404 "Corso non trovato")
SELECT corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo
FROM corsi
WHERE corso_id = 999;

-- 5.5 GET /api/assegnazioni-corsi?stato=Scaduto come Referente: stato calcolato nella SELECT e nel filtro.
--     Nella rotta "Scaduto" non diventa un $n: è una condizione fissa sulle colonne (oggi 2026-12-09).
--     Atteso: 3 righe (assegnazioni 8, 13 al 30/09 e 31/10; 3 al 30/11), tutte con stato "Scaduto"
SELECT a.assegnazione_id, a.corso_id, c.titolo, c.categoria, c.durata_ore,
       a.dipendente_id, u.nome, u.cognome,
       a.data_assegnazione, a.data_scadenza,
       CASE
           WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
           ELSE a.stato
       END AS stato,
       a.data_completamento
FROM assegnazioni_corsi a
JOIN corsi c  ON c.corso_id  = a.corso_id
JOIN utenti u ON u.utente_id = a.dipendente_id
WHERE (a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE)
ORDER BY a.data_scadenza, a.assegnazione_id;

-- 5.6 Come Dipendente Giulia (id 3 dal token) con ?categoria=Informatica&stato=Completato.
--     Nella rotta: 3 → $1, 'Informatica' → $2, 'Completato' → $3.
--     Atteso: 1 riga (assegnazione 2, Cybersecurity, completata il 2026-09-30)
SELECT a.assegnazione_id, c.titolo, c.categoria, a.dipendente_id, a.stato, a.data_completamento
FROM assegnazioni_corsi a
JOIN corsi c  ON c.corso_id  = a.corso_id
JOIN utenti u ON u.utente_id = a.dipendente_id
WHERE a.dipendente_id = 3 AND c.categoria = 'Informatica' AND a.stato = 'Completato'
ORDER BY a.data_scadenza, a.assegnazione_id;

-- 5.7 Come Referente con ?corso_id=1&scadenza_entro=2026-10-31.
--     Atteso: 3 righe (assegnazioni 1 Giulia Completato, 7 Luca Completato, 13 Sara Scaduto)
SELECT a.assegnazione_id, u.nome, a.data_scadenza,
       CASE
           WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
           ELSE a.stato
       END AS stato
FROM assegnazioni_corsi a
JOIN corsi c  ON c.corso_id  = a.corso_id
JOIN utenti u ON u.utente_id = a.dipendente_id
WHERE a.corso_id = 1 AND a.data_scadenza <= '2026-10-31'
ORDER BY a.data_scadenza, a.assegnazione_id;

-- 5.8 GET /api/assegnazioni-corsi/3 – dettaglio: i campi dell'elenco più descrizione e obbligatorio del corso.
--     Nella rotta: 3 → $1. Poi l'API confronta dipendente_id con l'id del token (3 = Giulia: sua; Luca: 403).
--     Atteso: 1 riga, Excel avanzato, Giulia Rossi (3), stato "Scaduto" (scadenza 2026-11-30 passata)
SELECT a.assegnazione_id, a.corso_id, c.titolo, c.descrizione, c.categoria, c.durata_ore, c.obbligatorio,
       a.dipendente_id, u.nome, u.cognome,
       a.data_assegnazione, a.data_scadenza,
       CASE
           WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
           ELSE a.stato
       END AS stato,
       a.data_completamento
FROM assegnazioni_corsi a
JOIN corsi c  ON c.corso_id  = a.corso_id
JOIN utenti u ON u.utente_id = a.dipendente_id
WHERE a.assegnazione_id = 3;

-- 5.9 GET /api/assegnazioni-corsi/999 – inesistente.   Atteso: 0 righe (nella rotta: 404 "Assegnazione non trovata")
SELECT a.assegnazione_id, a.dipendente_id
FROM assegnazioni_corsi a
WHERE a.assegnazione_id = 999;

-- 5.10 POST /api/corsi – crea un corso e restituisce la riga creata (dentro BEGIN ... ROLLBACK: il database non cambia).
--      Nella rotta: titolo → $1, descrizione → $2, categoria → $3, durata_ore → $4, obbligatorio → $5, attivo → $6.
--      Atteso: 1 riga con corso_id 9 (o successivo), "Primo soccorso", Sicurezza, 12 ore, obbligatorio, attivo
BEGIN;
INSERT INTO corsi (titolo, descrizione, categoria, durata_ore, obbligatorio, attivo)
VALUES ('Primo soccorso', 'Addetti al primo soccorso aziendale.', 'Sicurezza', 12, true, true)
RETURNING corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo;
ROLLBACK;

-- 5.11 POST /api/assegnazioni-corsi – controlli prima dell'INSERT.
--      a) il corso esiste ed è attivo?  corso 4 → 1 riga attivo t; corso 7 → attivo f (409); corso 999 → 0 righe (404)
SELECT corso_id, attivo FROM corsi WHERE corso_id = 4;
SELECT corso_id, attivo FROM corsi WHERE corso_id = 7;
SELECT corso_id, attivo FROM corsi WHERE corso_id = 999;
--      b) il dipendente esiste ed è un Dipendente?  Paolo (6) → 1 riga; Laura (1, Referente) → 0 righe (404)
SELECT utente_id FROM utenti WHERE utente_id = 6 AND ruolo = 'Dipendente';
SELECT utente_id FROM utenti WHERE utente_id = 1 AND ruolo = 'Dipendente';
--      c) data di oggi, quando data_assegnazione manca.   Atteso: 2026-12-09
SELECT CURRENT_DATE AS oggi;

-- 5.12 POST /api/assegnazioni-corsi – l'INSERT (dentro BEGIN ... ROLLBACK: il database non cambia).
--      Nella rotta: corso_id → $1, dipendente_id → $2, data_assegnazione → $3, data_scadenza → $4.
--      Atteso: 1 riga, corso 4 a Paolo (6), 2026-12-09 → 2027-01-31, stato Assegnato, data_completamento NULL
BEGIN;
INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_assegnazione, data_scadenza)
VALUES (4, 6, '2026-12-09', '2027-01-31')
RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento;
ROLLBACK;

-- 5.13 PUT /api/corsi/7 – modifica tutti i campi, attivo compreso: qui si riattiva il corso 7
--      (dentro BEGIN ... ROLLBACK: il database non cambia).
--      Nella rotta: titolo → $1, descrizione → $2, categoria → $3, durata_ore → $4, obbligatorio → $5,
--      attivo → $6, id → $7. RETURNING senza righe = il corso non esiste (404).
--      Atteso: 1 riga, corso 7 "Posta elettronica (nuovo gestionale)", 6 ore, attivo = t
BEGIN;
UPDATE corsi
SET titolo = 'Posta elettronica (nuovo gestionale)', descrizione = 'Corso aggiornato.', categoria = 'Informatica',
    durata_ore = 6, obbligatorio = false, attivo = true
WHERE corso_id = 7
RETURNING corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo;
ROLLBACK;

-- 5.14 PUT /api/corsi/999 – corso inesistente.   Atteso: UPDATE 0, nessuna riga (nella rotta: 404)
BEGIN;
UPDATE corsi
SET titolo = 'X', descrizione = NULL, categoria = 'X', durata_ore = 1, obbligatorio = false, attivo = true
WHERE corso_id = 999
RETURNING corso_id;
ROLLBACK;

-- 5.15 PUT /api/assegnazioni-corsi/:id – lettura dell'assegnazione prima della modifica (esiste? stato salvato?).
--      Atteso: 3 → Assegnato (scaduta, si può modificare); 1 → Completato (409); 5 → Annullato (409); 999 → 0 righe (404)
SELECT assegnazione_id, stato FROM assegnazioni_corsi WHERE assegnazione_id IN (3, 1, 5, 999) ORDER BY assegnazione_id;

-- 5.16 PUT /api/assegnazioni-corsi/3 – nuova scadenza futura per lo Scaduto di Giulia (dentro BEGIN ... ROLLBACK).
--      "AND stato = 'Assegnato'" nel WHERE: controllo e modifica nella stessa query (se nel frattempo
--      è stata completata o annullata, 0 righe → 409). Lo stato nel RETURNING è calcolato come nell'elenco.
--      Nella rotta: corso_id → $1, dipendente_id → $2, data_assegnazione → $3, data_scadenza → $4, id → $5.
--      Atteso: 1 riga, scadenza 2027-02-28, stato "Assegnato" (non più Scaduto)
BEGIN;
UPDATE assegnazioni_corsi
SET corso_id = 3, dipendente_id = 3, data_assegnazione = '2026-10-05', data_scadenza = '2027-02-28'
WHERE assegnazione_id = 3 AND stato = 'Assegnato'
RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza,
          CASE
              WHEN stato = 'Assegnato' AND data_scadenza < CURRENT_DATE THEN 'Scaduto'
              ELSE stato
          END AS stato,
          data_completamento;
ROLLBACK;

-- 5.17 PUT /api/assegnazioni-corsi/1 – assegnazione Completata.   Atteso: UPDATE 0 (nella rotta: 409)
BEGIN;
UPDATE assegnazioni_corsi
SET corso_id = 1, dipendente_id = 3, data_assegnazione = '2026-09-07', data_scadenza = '2027-02-28'
WHERE assegnazione_id = 1 AND stato = 'Assegnato'
RETURNING assegnazione_id;
ROLLBACK;

-- 5.18 DELETE /api/corsi/:id – quante assegnazioni ha il corso? (count arriva come testo: la rotta lo converte)
--      Atteso: corso 8 → 0 (si elimina); corso 7 → 2 (409, una è annullata ma conta lo stesso)
SELECT count(*) AS collegate FROM assegnazioni_corsi WHERE corso_id = 8;
SELECT count(*) AS collegate FROM assegnazioni_corsi WHERE corso_id = 7;

-- 5.19 DELETE /api/corsi/8 – eliminazione (dentro BEGIN ... ROLLBACK).   Atteso: DELETE 1
BEGIN;
DELETE FROM corsi WHERE corso_id = 8;
ROLLBACK;

-- 5.20 PUT /api/corsi/3/disattiva – corso attivo con 3 assegnazioni.
--      Atteso: UPDATE 1, attivo = f; le assegnazioni del corso restano 3, con lo stato di prima
BEGIN;
UPDATE corsi
SET attivo = false
WHERE corso_id = 3
RETURNING corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo;
SELECT assegnazione_id, stato FROM assegnazioni_corsi WHERE corso_id = 3 ORDER BY assegnazione_id;
ROLLBACK;

-- 5.21 PUT /api/corsi/7/disattiva – corso già non attivo.   Atteso: UPDATE 1, attivo = f (nella rotta: 200)
BEGIN;
UPDATE corsi
SET attivo = false
WHERE corso_id = 7
RETURNING corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo;
ROLLBACK;

-- 5.22 PUT /api/corsi/999/disattiva – corso che non esiste.   Atteso: UPDATE 0 (nella rotta: 404)
BEGIN;
UPDATE corsi
SET attivo = false
WHERE corso_id = 999
RETURNING corso_id;
ROLLBACK;

-- 5.23 PUT /api/assegnazioni-corsi/:id/completa – lettura per i controlli (404, 403, 409).
--      Atteso: assegnazione 4 → dipendente 3 (Giulia), stato Assegnato, assegnata_dopo_oggi = f;
--              assegnazione 1 → Completato (409); 999 → 0 righe (404)
SELECT assegnazione_id, dipendente_id, stato, data_assegnazione > CURRENT_DATE AS assegnata_dopo_oggi
FROM assegnazioni_corsi
WHERE assegnazione_id = 4;
SELECT assegnazione_id, dipendente_id, stato, data_assegnazione > CURRENT_DATE AS assegnata_dopo_oggi
FROM assegnazioni_corsi
WHERE assegnazione_id = 1;
SELECT assegnazione_id, dipendente_id, stato, data_assegnazione > CURRENT_DATE AS assegnata_dopo_oggi
FROM assegnazioni_corsi
WHERE assegnazione_id = 999;

-- 5.24 PUT /api/assegnazioni-corsi/4/completa – completamento (dentro BEGIN ... ROLLBACK).
--      Atteso: UPDATE 1, stato Completato, data_completamento = oggi
BEGIN;
UPDATE assegnazioni_corsi
SET stato = 'Completato', data_completamento = CURRENT_DATE
WHERE assegnazione_id = 4 AND stato = 'Assegnato'
RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento;
ROLLBACK;

-- 5.25 PUT /api/assegnazioni-corsi/3/completa – assegnazione Scaduta (nel database è Assegnato).
--      Atteso: UPDATE 1, si completa in ritardo
BEGIN;
UPDATE assegnazioni_corsi
SET stato = 'Completato', data_completamento = CURRENT_DATE
WHERE assegnazione_id = 3 AND stato = 'Assegnato'
RETURNING assegnazione_id, stato, data_completamento;
ROLLBACK;

-- 5.26 PUT /api/assegnazioni-corsi/5/completa – assegnazione Annullata.   Atteso: UPDATE 0 (nella rotta: 409)
BEGIN;
UPDATE assegnazioni_corsi
SET stato = 'Completato', data_completamento = CURRENT_DATE
WHERE assegnazione_id = 5 AND stato = 'Assegnato'
RETURNING assegnazione_id;
ROLLBACK;

-- 5.27 Assegnazione con la data di assegnazione dopo oggi (creata e tolta nella transazione).
--      Atteso: assegnata_dopo_oggi = t (nella rotta: 409)
BEGIN;
INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_assegnazione, data_scadenza)
VALUES (8, 3, CURRENT_DATE + 10, CURRENT_DATE + 40)
RETURNING assegnazione_id, data_assegnazione > CURRENT_DATE AS assegnata_dopo_oggi;
ROLLBACK;

-- 5.28 PUT /api/assegnazioni-corsi/:id/annulla – lettura per il 404 e il 409.
--      Atteso: 4 → Assegnato; 5 → Annullato (409); 999 → 0 righe (404)
SELECT assegnazione_id, stato FROM assegnazioni_corsi WHERE assegnazione_id = 4;
SELECT assegnazione_id, stato FROM assegnazioni_corsi WHERE assegnazione_id = 5;
SELECT assegnazione_id, stato FROM assegnazioni_corsi WHERE assegnazione_id = 999;

-- 5.29 PUT /api/assegnazioni-corsi/4/annulla e /3/annulla (Scaduta) dentro BEGIN ... ROLLBACK.
--      Atteso: UPDATE 1 per ognuna, stato Annullato
BEGIN;
UPDATE assegnazioni_corsi
SET stato = 'Annullato'
WHERE assegnazione_id = 4 AND stato = 'Assegnato'
RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento;
UPDATE assegnazioni_corsi
SET stato = 'Annullato'
WHERE assegnazione_id = 3 AND stato = 'Assegnato'
RETURNING assegnazione_id, stato;
ROLLBACK;

-- 5.30 PUT /api/assegnazioni-corsi/1/annulla – assegnazione Completata.   Atteso: UPDATE 0 (nella rotta: 409)
BEGIN;
UPDATE assegnazioni_corsi
SET stato = 'Annullato'
WHERE assegnazione_id = 1 AND stato = 'Assegnato'
RETURNING assegnazione_id;
ROLLBACK;

-- 5.31 GET /api/statistiche/academy – senza filtri. Annullate escluse, mese della data di assegnazione.
--      Atteso (calcolato a mano dal seed): 7 righe, ordinate per mese e categoria
--        2026-09 Informatica 3/2 66.67 · 2026-09 Sicurezza 3/2 66.67 · 2026-10 Informatica 3/2 66.67
--        2026-10 Soft skill 1/0 0 · 2026-11 Compliance 2/1 50 · 2026-12 Informatica 1/0 0 · 2026-12 Sicurezza 2/0 0
--      (2026-11 Soft skill non c'è: la sua unica assegnazione, la 5, è annullata)
SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
       c.categoria,
       count(*)::int AS "numeroAssegnazioni",
       sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END)::int AS "numeroCompletamenti",
       round(sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) * 100.0 / count(*), 2)::float
         AS "percentualeCompletamento"
FROM assegnazioni_corsi a
JOIN corsi c ON c.corso_id = a.corso_id
WHERE a.stato <> 'Annullato'
GROUP BY to_char(a.data_assegnazione, 'YYYY-MM'), c.categoria
ORDER BY mese, c.categoria;

-- 5.32 GET /api/statistiche/academy?mese=2026-09&categoria=Sicurezza   Atteso: 1 riga, 3 / 2 / 66.67
SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
       c.categoria,
       count(*)::int AS "numeroAssegnazioni",
       sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END)::int AS "numeroCompletamenti",
       round(sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) * 100.0 / count(*), 2)::float
         AS "percentualeCompletamento"
FROM assegnazioni_corsi a
JOIN corsi c ON c.corso_id = a.corso_id
WHERE a.stato <> 'Annullato' AND to_char(a.data_assegnazione, 'YYYY-MM') = '2026-09' AND c.categoria = 'Sicurezza'
GROUP BY to_char(a.data_assegnazione, 'YYYY-MM'), c.categoria
ORDER BY mese, c.categoria;

-- 5.33 GET /api/statistiche/academy?dipendente_id=6 (Paolo, senza assegnazioni)   Atteso: 0 righe
SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese, c.categoria, count(*)::int AS "numeroAssegnazioni"
FROM assegnazioni_corsi a
JOIN corsi c ON c.corso_id = a.corso_id
WHERE a.stato <> 'Annullato' AND a.dipendente_id = 6
GROUP BY to_char(a.data_assegnazione, 'YYYY-MM'), c.categoria;
