# Regole di stile del codice: niente scorciatoie di sintassi

Il codice del progetto (il backend `api/server.js` e il JavaScript del frontend in `frontend/js/`) si scrive in **stile esplicito**: ogni riga fa una cosa sola e ogni decisione è un `if`. Niente forme corte, niente "zucchero sintattico".

**Perché.** All'orale ogni riga va spiegata ad alta voce. `if (err.name === 'TokenExpiredError') { ... }` si legge da solo; `const e = a ? b : c` va prima tradotto. È anche lo stile che usa il professore nel suo codice d'esempio. Il comportamento non cambia: cambia solo la forma.

**Vale anche per Claude.** Claude, se nessuno glielo vieta, usa le forme corte. Quindi ogni comando che scrive codice (`/endpoint`, `/avanzato`, `/database`, `/frontend-base`, `/pagina`, `/grafica`) deve seguire questo file, compresa la sezione "I nomi li scegliamo insieme".

## Cosa non si usa, e cosa si scrive al suo posto

| Non usare | Esempio da evitare | Scrivi così |
|---|---|---|
| `??` (coalescenza) | `const porta = process.env.PORT ?? 3000;` | `let porta = process.env.PORT;` poi `if (porta === undefined) { porta = 3000; }` |
| `?.` (concatenamento opzionale) | `const id = req.utente?.id;` | `let id = '-';` poi `if (req.utente !== undefined) { id = req.utente.id; }` |
| ternario `? :` | `const msg = scaduto ? 'Token scaduto' : 'Token non valido';` | un `if` con due `return`, oppure `let` + `if ... else` |
| destrutturazione di array | `const [schema, token] = testo.split(' ');` | `const parti = testo.split(' ');` poi `const schema = parti[0];` e `const token = parti[1];` |
| destrutturazione di oggetti | `const { rows } = await pool.query(...)` | `const risultato = await pool.query(...);` poi `risultato.rows` |
| destrutturazione nei parametri | `function crea({ nome, email }) { ... }` | `function crea(corpo) { ... corpo.nome ... }` |
| parametri rest `...` | `function richiediRuolo(...ruoli)` | funzioni separate e complete, una per caso: `soloResponsabili`, `soloDipendenti` |
| spread `...` | `{ ...valori, utenteId: 3 }` | un oggetto nuovo con i campi scritti uno per uno |
| funzioni freccia | `app.get('/api/x', async (req, res) => { ... })`, `rows.map(r => ({ ... }))` | `async function (req, res) { ... }`; per `map` una funzione con un nome: `rows.map(formattaCategoria)` |
| funzioni che restituiscono funzioni | `function valuta(stato) { return async (req, res) => { ... }; }` | una funzione normale con un parametro in più, chiamata da due rotte: `await valutaRichiesta(req, res, 'Approvato');` |
| `${...}` dentro le stringhe | `` `utente=${id}` ``, `` `${SELECT} WHERE ...` `` | il `+`: `'utente=' + id`, `SELECT_RICHIESTE + ' WHERE ...'` |
| proprietà abbreviate | `res.json({ errore })`, `{ token, utente }` | `res.json({ errore: errore })`, `{ token: token, utente: utente }` |
| `if` su una riga senza graffe | `if (x) return null;` | `if (x) {` a capo `return null;` a capo `}` |
| controlli "di verità" su valori che non sono booleani | `if (!utente)`, `if (errore)` | il confronto esplicito: `if (risultato.rows.length === 0)`, `if (errore !== null)`, `if (token === undefined \|\| token === '')` |

## Cosa si tiene (non sono scorciatoie)

- **`async` e `await`**: sono il modo normale di aspettare il database.
- **`class`, `try ... catch`, `throw`**: fanno parte del linguaggio.
- **I backtick per l'SQL su più righe**, ma senza `${...}` dentro: senza backtick una query lunga diventa illeggibile. Le parti variabili si aggiungono con il `+`.
- **`map` con una funzione che ha un nome**: `risultato.rows.map(formattaRichiesta)`.
- **`!` davanti a una funzione che restituisce già vero o falso**: `!dataValida(testo)`, `!/^[0-9]+$/.test(testo)`, `!email.includes('@')`.
- **Le espressioni regolari** (`/^[1-9][0-9]*$/`), spiegate in un commento.
- **Le funzioni di aiuto con un nome**, anche se corte: `leggiCorpo(req)`, `leggiId(testo)`, `formattaUtente(riga)`. Rendono le rotte più brevi senza nascondere niente.

## I nomi li scegliamo insieme (dal 4/12/2026)

Nel codice ci sono **parole fisse** e **parole scelte**.
- **Fisse:** le decidono il linguaggio, Node.js, Express e le librerie (`function`, `const`, `process.env`, `app.use`, `res.json`, `pool.query`, `jwt.sign`...). Si scrivono esattamente così e non si toccano.
- **Scelte:** le decide chi scrive il programma: nomi di funzioni e variabili, di tabelle e colonne, di file e pagine, dei campi del JSON, testi dei messaggi.

Le parole scelte **le decide l'utente**, così il codice è scritto con le sue parole e all'orale le riconosce e le sa spiegare. Per questo ogni comando che scrive codice, **prima di scriverlo**, mostra la tabella dei nomi nuovi che userà:

| # | Cosa è | Proposta | Alternative | Perché la proposta |
|---|---|---|---|---|
| 1 | funzione che legge l'id dal percorso | `leggiId` | `idDalPercorso`, `prendiId` | verbo + cosa: dice cosa fa |
| 2 | scatola con le righe trovate | `righe` | `elenco`, `righeTrovate` | plurale: è una lista |

- un nome per riga, con **2 alternative**, in italiano: camelCase per funzioni e variabili, snake_case per tabelle e colonne (tabelle al plurale), kebab-case per file e pagine;
- solo i nomi **nuovi**: quelli già presenti nel progetto si riusano così come sono, senza chiedere (devono restare uguali ovunque);
- niente proposte per le parole fisse, e nemmeno per `req`, `res`, `next`, `app`, `pool`, `PORT`, che si tengono per convenzione;
- poi il comando **aspetta la risposta**. L'utente sceglie riga per riga (es. "1b, 2 ok, 3: leggiCorpoPrenotazione") oppure scrive solo **"ok"** per accettare tutte le proposte: in quel caso si prosegue subito, così all'esame non si perde tempo;
- i nomi scelti si scrivono nella voce del comando in `docs/diario-scelte.md`.

Come si propone un buon nome:
- **funzioni:** verbo + cosa (`leggiId`, `formattaUtente`, `soloResponsabili`);
- **scatole:** sostantivo che dice cosa contiene (`percorso`, `durataMs`), al plurale se è una lista (`righe`);
- **sì/no:** con "è" o "ha" davanti (`eScaduto`, `haToken`);
- niente abbreviazioni oscure (`r`, `tmp`, `x`): all'orale ogni nome va letto ad alta voce.

## Come controllare

Prima del commit, sul file modificato (esempio con `api/server.js`):

```
grep -nE '\?\?|\?\.|=>|\.\.\.|\$\{' api/server.js
```

Deve restare vuoto, o mostrare solo righe di commento. I ternari e le destrutturazioni non si trovano bene con `grep`: si controllano rileggendo il codice. Cerca ` ? ` seguito da ` : ` sulla stessa riga, e `const {` o `const [`.

## Da sapere comunque

Le forme corte vanno **riconosciute**, perché si trovano ovunque: nella documentazione, su Stack Overflow, nel codice di altri. La tabella qui sopra serve anche a tradurle quando le incontri.
