# Controllo di sicurezza (`/sicurezza`, 9/12/2026)

Letti: `CLAUDE.md`, `traccia-esame.md`, `docs/endpoint.md`, `api/server.js`, `db/schema.sql`, `.gitignore`, `frontend/`.
Nessun file del codice modificato. Prove su un'istanza temporanea (`PORT=3001`), poi chiusa; l'utente di prova creato con la registrazione è stato cancellato (utenti di nuovo 6).

## I 10 punti

| # | Punto | Esito | Dove |
|---|---|---|---|
| 1 | Password solo come hash bcrypt, mai in risposte, log o token | ✅ | `server.js:319` (`bcrypt.hash`, costo 12), `:364` (`bcrypt.compare`), `:372-376` (payload solo `sub` e `ruolo`), `:235` (`formattaUtente` senza hash), `:80` (log solo del percorso). Prova 14: la risposta del login ha solo `token` e `utente {id, email, ruolo}`; nel log nessun token, password o hash |
| 2 | Query parametrizzate | ✅ | Ogni valore del client passa da `$1, $2...`; le `WHERE` dinamiche (`:456`, `:782`, `:1157`) uniscono solo pezzi scritti nel codice, con il numero del segnaposto. Prove 17-18: `1 OR 1=1` nell'id → 400, apice nella categoria → `[]` |
| 3 | Nessun `SELECT *` | ✅ | grep vuoto su `server.js` e `db/*.sql` |
| 4 | Autenticazione su tutte le rotte tranne salute, registrazione, login | ✅ | pubbliche solo `:250`, `:268`, `:342`; tutte le altre hanno `autentica` (più `soloReferenti` / `soloDipendenti`). Prova 1: 401 |
| 5 | Ruolo e id sempre dal token | ✅ | `:133` (`req.utente` dal JWT), `:725` (il Dipendente vede solo le sue: id dal token), `:821`, `:1031` (proprietario confrontato con `req.utente.id`); la registrazione non legge `ruolo`. Prove 12 e 16: `dipendente_id=4` ignorato per Giulia; `"ruolo":"Referente"` nel corpo → creato Dipendente |
| 6 | Regole "solo il proprietario" e "solo in un certo stato" sul server | ✅ | 403: `:821` (dettaglio), `:1031` (completa). 409: `:667`/`:678` (corso con assegnazioni, anche FK 23503), `:908` (corso non attivo), `:977`/`:1002` (modifica), `:1037`/`:1042`/`:1054` (completa), `:1080`/`:1092` (annulla); gli `UPDATE ... AND stato = 'Assegnato'` (`:986`, `:1049`, `:1087`) fanno controllo e modifica insieme. Prove 7-8: 403 |
| 7 | Ogni input validato con 400; vincoli del database come ultima barriera | ✅ | `leggiId`, `dataValida`, `leggiDatiCorso`, `leggiDatiAssegnazione`, filtri controllati uno per uno, JSON rotto → 400 (prova 13). Schema: `NOT NULL`, `CHECK` (testi non vuoti, durata > 0, date, stati, coerenza stato/completamento), `UNIQUE` email, FK `ON DELETE RESTRICT`. Nota: il `UNIQUE` dell'email distingue maiuscole e minuscole (vedi problema 1) |
| 8 | Segreto JWT nel `.env`, `.env` ignorato e mai committato, scadenza, algoritmo fissato | ✅ | `.gitignore:2`; `git log --all -- api/.env` vuoto; `.env.example` ha solo un segnaposto, diverso dal segreto vero (96 caratteri); il server non parte con un segreto sotto i 32 caratteri; `expiresIn` 1h (`:375`); `algorithms: ['HS256']` (`:132`). Prove 2-5: token falso, `alg: none`, altro segreto, scaduto → 401 |
| 9 | Errori generici al client | ✅ | `:1207` "Errore interno del server"; nel log solo codice e messaggio, mai `detail` (`:1206`) |
| 10 | Frontend: niente `innerHTML` con dati dell'API; token tolto al logout e sul 401 | ✅ | grep di `innerHTML`/`outerHTML`/`insertAdjacentHTML`: solo un commento; tutto con `textContent` / `creaCella`. Token tolto da `cancellaSessione` (`api.js:43`), chiamata al logout (`menu.js:137`), sul 401 (`api.js:101`) e su un login fallito |

## Prove sull'istanza temporanea

| # | Prova | Atteso | Ottenuto |
|---|---|---|---|
| 1 | `GET /api/corsi` senza token | 401 | 401 "Token mancante" |
| 2 | token falso | 401 | 401 "Token non valido" |
| 3 | token `alg: none` che finge un Referente | 401 | 401 |
| 4 | token firmato con un altro segreto | 401 | 401 |
| 5 | token scaduto | 401 | 401 "Token scaduto" |
| 6 | Giulia → `GET /api/corsi` | 403 | 403 |
| 7 | Giulia → assegnazione 7 di Luca | 403 | 403 "Puoi vedere solo le tue assegnazioni" |
| 8 | Giulia → completa la 11 di Luca | 403 | 403 "Puoi completare solo le tue assegnazioni" |
| 9 | Laura → completa | 403 | 403 |
| 10-11 | Giulia → crea corso, statistiche | 403 | 403 |
| 12 | Giulia → elenco con `?dipendente_id=4` | solo le sue | solo `dipendente_id` 3 |
| 13 | JSON rotto | 400 | 400 "JSON non valido" |
| 14 | risposta del login | niente hash | `token`, `utente {id, email, ruolo}` |
| 15 | password sbagliata | 401 | 401 "Credenziali non valide" |
| 16 | registrazione con `"ruolo":"Referente"` | Dipendente | Dipendente (utente poi cancellato) |
| 17 | id `1 OR 1=1` | 400 | 400 "Id non valido" |
| 18 | categoria `x' OR '1'='1` | nessun effetto | `[]` |

## Problemi trovati, dal più grave

Nessun problema grave: i 10 punti sono tutti rispettati. Restano dei limiti, tutti di gravità bassa.

1. **Email unica solo nell'API, non del tutto nel database.** Il `UNIQUE` della colonna `email` distingue maiuscole e minuscole; l'API controlla prima con `lower()` (`server.js:313`). Due registrazioni nello stesso istante con `Mario@...` e `mario@...` passerebbero entrambe. Per chiuderlo servirebbe un indice unico su `lower(email)`, cioè un `CREATE INDEX`, che le regole del progetto escludono. Proposta: **non correggere**, saperlo spiegare all'orale.
2. **Si può capire se un'email esiste dal tempo di risposta del login.** Con un'email che non c'è, il 401 arriva subito; con un'email esistente arriva dopo il `bcrypt.compare` (circa 200 ms). È una scelta già presa (`CLAUDE.md`: niente hash fittizio). Proposta: **non correggere**.
3. **Nessun limite ai tentativi di login** (brute force). Servirebbe un limitatore di richieste, che non è stato fatto a lezione. Proposta: **non correggere**, citarlo come miglioria.
4. **Il token vale fino alla scadenza (1 h)** anche dopo "Esci", e un cambio di ruolo vale dal login successivo. La traccia non prevede un endpoint di logout. Proposta: **non correggere**.
5. **Il token sta in `localStorage`**, che uno script nella pagina potrebbe leggere (XSS). Il rischio è contenuto perché il frontend non usa mai `innerHTML` con dati dell'API. È una regola del progetto. Proposta: **non correggere**.
6. **Il log del 500 scrive `err.message`**, che per alcuni errori di PostgreSQL contiene il valore che ha causato l'errore. Va solo nel log del server, mai al client, ed è il comportamento dello scheletro. Proposta: **non correggere**.
