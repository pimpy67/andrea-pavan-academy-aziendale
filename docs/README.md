# Indice di `docs/`: dove trovo cosa

## In questa cartella: i file dei comandi d'esame

Scritti durante l'esame dai comandi personalizzati.

| File | Cosa contiene | Chi lo scrive |
|---|---|---|
| `traccia-originale.pdf` | La traccia d'esame originale (in testo: `traccia-esame.md`, nella radice) | – |
| `analisi-traccia.md` | Ruoli, tabelle, endpoint, pagine e decisioni ricavati dalla traccia; sezione 7: le decisioni sul requisito avanzato | `/analisi`, `/avanzato` |
| `modello-dati.md` | Tabelle, relazioni e `ON DELETE` scelti, con il motivo | `/database` |
| `endpoint.md` | Tabella di tutti gli endpoint: input, risposte, errori, regole per ruolo | `/piano api`, poi `/endpoint` |
| `frontend.md` | Piano delle pagine, con lo stato di ognuna | `/piano frontend`, poi `/pagina` |
| `diario-scelte.md` | Le scelte fatte endpoint per endpoint e pagina per pagina, con il perché e i nomi scelti | `/endpoint`, `/pagina` |
| `controllo-sicurezza.md` | Il controllo di sicurezza: i 10 punti, le prove e i limiti noti | `/sicurezza` |
| `prova-finale.md` | La checklist dei casi d'uso: quelli da provare nel browser e quelli verificati dal backend | `/consegna` |

## `metodo/`: vale per ogni traccia

| File | Cosa contiene |
|---|---|
| `come-funziona-il-kit.md` | **Da leggere per primo**: traccia, scheletro, comandi e metodo, cosa sono e dove stanno |
| `dispensa-esame-con-claude.md` | Le fasi dell'esame con tempi e prompt, dall'avvio alla consegna |
| `comandi-personalizzati.md` | Cosa sono i comandi e quando lanciarli (tabella nella sezione 7) |
| `scaletta-esame.md` | Una pagina sola: i comandi in ordine, con gli orari e cosa fare se sei in ritardo |
| `clona.md` | Copia del comando `/clona` (Passo 0), da mettere in `~/.claude/commands/` su un PC nuovo |
| `regole-stile-codice.md` | Le regole di stile del codice: niente scorciatoie di sintassi (`??`, ternari, destrutturazione, frecce...), cosa scrivere al loro posto, come controllare |

## `spiegazioni/`: concetti da ripassare

Le prime due spiegazioni vengono dallo scheletro e usano una traccia inventata (prenotazioni di una sala prove): i concetti valgono per qualsiasi traccia. `requisito-avanzato.md` è scritta per l'Academy, con i dati del seed.

| File | Cosa contiene |
|---|---|
| `input-della-richiesta.md` | `req.params`, `req.query`, `req.body`, `req.utente` e quando usare `$1` |
| `perche-endpoint.md` | Perché quei ruoli e quei codici (400, 401, 403, 404, 409) |
| `requisito-avanzato.md` | La query delle statistiche dell'Academy, passo per passo, con i dati del seed |
