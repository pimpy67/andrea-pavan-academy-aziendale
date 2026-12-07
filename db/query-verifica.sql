-- =====================================================================
-- Query di verifica – da eseguire in pgAdmin (Strumento di query, F5)
--
-- Il metodo: ogni query dell'API si prova QUI prima, con valori fissi
-- (es. WHERE utente_id = 2). Solo quando il risultato è giusto la si porta
-- in api/server.js, dove i valori fissi diventano $1, $2...
-- I comandi /database e /endpoint aggiungono qui le loro query.
-- =====================================================================

-- Quanti utenti per ruolo?   Attesi con il seed dello scheletro: Responsabile 1, Dipendente 1
SELECT ruolo, count(*) AS quanti
FROM utenti
GROUP BY ruolo
ORDER BY ruolo;

-- Dati di un utente, senza l'hash della password (come GET /api/utenti/me con Dipendente Uno)
SELECT utente_id, nome, cognome, email, ruolo
FROM utenti
WHERE utente_id = 2;
