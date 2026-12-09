# Indice di `docs/`: dove trovo cosa

## In questa cartella: i file dei comandi d'esame

Nello scheletro non ci sono ancora: li creano i comandi, sempre con questi percorsi.

| File | Cosa contiene | Chi lo scrive |
|---|---|---|
| `analisi-traccia.md` | Ruoli, tabelle, endpoint, pagine e decisioni ricavati dalla traccia | `/analisi` |
| `modello-dati.md` | Tabelle, relazioni e `ON DELETE` scelti, con il motivo | `/database` |
| `endpoint.md` | Tabella di tutti gli endpoint: input, risposte, errori, regole per ruolo | `/piano api`, poi `/endpoint` |
| `frontend.md` | Piano delle pagine | `/piano frontend` |
| `diario-scelte.md` | Le scelte fatte endpoint per endpoint, con il perché | `/endpoint` |
| `decisioni-requisito-avanzato.md` | Le decisioni sul requisito avanzato, con pro e contro | `/avanzato` |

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

Gli esempi delle spiegazioni usano una traccia inventata (prenotazioni di una sala prove): i concetti valgono per qualsiasi traccia. La simulazione di partenza è app-permessi.

| File | Cosa contiene |
|---|---|
| `input-della-richiesta.md` | `req.params`, `req.query`, `req.body`, `req.utente` e quando usare `$1` |
| `perche-endpoint.md` | Perché quei ruoli e quei codici (400, 401, 403, 404, 409) |
| `requisito-avanzato.md` | La query delle statistiche dell'Academy, passo per passo, con i dati del seed |
