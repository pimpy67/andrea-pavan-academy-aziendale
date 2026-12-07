# Da dove arriva l'input: `req.params`, `req.query`, `req.body`, `req.utente`

Ogni rotta riceve dei dati dal client (il browser, REST Client, un'altra app). Quei dati arrivano da **quattro posti diversi**. Questa pagina spiega ciascuno, con un esempio, e dice quando usare `$1`.

L'esempio è inventato e non sta nel seed dello scheletro: una **prenotazione** di una sala prove, fatta da un utente (`utente_id`) per una data (`data`).

## L'idea in una frase

Una rotta è **un solo pezzo di codice**, ma ogni chiamata porta dati diversi: quale prenotazione vuoi, quali filtri, quali valori salvare, chi sei. Express mette questi dati dentro l'oggetto **`req`** (*request*, la richiesta che arriva dal client), in **quattro posti diversi** a seconda di **dove** il client li ha scritti.

## Com'è fatta una richiesta HTTP

Esempio: il login di un utente.

```http
POST /api/utenti/login?lingua=it HTTP/1.1          ← riga iniziale: metodo + URL
Host: localhost:3000                                ← header
Content-Type: application/json                      ← header
Authorization: Bearer eyJhbGciOi...                 ← header
                                                    ← riga vuota
{ "email": "dipendente.uno@azienda.it", "password": "Password123!" }   ← corpo
```

Una richiesta HTTP ha tre parti:
1. la **riga iniziale**, con il **metodo** (`GET`, `POST`, `PUT`, `DELETE`) e l'**URL**;
2. gli **header**, coppie `Nome: valore` con informazioni sulla richiesta;
3. il **corpo** (*body*), facoltativo, dopo una riga vuota.

E l'URL a sua volta ha due parti:
- il **percorso** (*path*): `/api/prenotazioni/5`;
- la **query string**, tutto quello che viene dopo il `?`: `?sala=2&data=2027-03-10`.

## Il quadro generale

| Posto | Che cosa contiene | Chi lo decide | Nel codice |
|-------|-------------------|---------------|------------|
| **URL** (percorso) | un numero o un nome dentro l'indirizzo | chi chiama, scrivendo l'indirizzo | `req.params` |
| **Query string** | i dati dopo il `?` | chi chiama | `req.query` |
| **Corpo** (body) | i dati mandati dentro la richiesta, in JSON | chi chiama | `req.body` |
| **Token** | chi sei (id e ruolo) | il server, quando fai il login | `req.utente` |

La regola più importante: **chi sei** si prende sempre da `req.utente`. Gli altri tre posti li manda il client, quindi chiunque può cambiarli.

## 1. URL: `req.params`

Nell'indirizzo della rotta si scrive `:id` (o un altro nome). `:id` significa: "qui ci va un valore che cambia".

```javascript
app.get('/api/prenotazioni/:id', autentica, async function (req, res) {
  const id = req.params.id; // testo: se la chiamata è /api/prenotazioni/5, vale "5"
});
```

- Il valore che arriva è sempre **testo**, anche se è un numero.
- Il controllo (è un intero positivo?) si fa con la funzione `leggiId`, prima di usare il valore nella query.

## 2. Query string: `req.query`

Sono i dati dopo il punto di domanda, separati da `&`. Servono per filtrare, non per identificare una risorsa.

```text
GET /api/prenotazioni?sala=2&data=2027-03-10
```

```javascript
app.get('/api/prenotazioni', autentica, async function (req, res) {
  const sala = req.query.sala; // "2", oppure undefined se manca
  const data = req.query.data; // "2027-03-10", oppure undefined
});
```

- Se il filtro manca, il valore è `undefined`: il codice deve gestirlo.
- Se il client scrive lo stesso filtro due volte (`?sala=2&sala=3`), il valore è un array: va rifiutato con 400.

## 3. Corpo: `req.body`

È il JSON mandato dentro la richiesta, di solito con `POST`, `PUT` o `PATCH`. Il server lo legge grazie a `express.json()`, registrato in `api/server.js` prima delle rotte.

```text
POST /api/prenotazioni
Content-Type: application/json

{ "data": "2027-03-10", "sala": 2, "note": "Prova di chitarra" }
```

```javascript
app.post('/api/prenotazioni', autentica, async function (req, res) {
  let corpo = req.body;
  if (corpo === undefined) {
    corpo = {}; // il client non ha mandato nessun corpo
  }
  const data = corpo.data;
  const sala = corpo.sala;
  const note = corpo.note;
});
```

- Il corpo è un **oggetto JavaScript** solo dopo `express.json()`. Se il JSON non è valido, la risposta è già 400 e la rotta non viene eseguita.
- I campi arrivano con il tipo che il client ha scritto: `sala` può essere un numero o un testo. Va sempre controllato (vedi `dataValida` e `leggiId`).
- Ogni campo che il client manda va **validato** prima di entrare in una query.

## 4. Il token: `req.utente`

`autentica` legge il token dall'intestazione `Authorization: Bearer ...`, lo verifica e salva in `req.utente` l'id e il ruolo di chi ha fatto il login.

```javascript
app.post('/api/prenotazioni', autentica, async function (req, res) {
  const chiPrenota = req.utente.id;           // es. 2 per Dipendente Uno
  const ruoloDiChiPrenota = req.utente.ruolo; // es. "Dipendente"
});
```

Perché non prendere l'id dal corpo? Perché il corpo lo manda il client, che potrebbe scrivere l'id di un altro utente. Il token invece lo firma il server con `JWT_SECRET`: il client lo può leggere, ma se lo cambia la firma non torna più e il server lo rifiuta.

## Quando usare `$1` nella query

Ogni valore che arriva dal client diventa una **casella** `$1`, `$2`... nella query SQL. I valori vanno nell'array, nello stesso ordine.

```javascript
// Valore fisso, provato prima in db/query-verifica.sql:
//   SELECT ... FROM prenotazioni WHERE utente_id = 2

// Valore dinamico, nel server:
const risultato = await pool.query(
  'SELECT prenotazione_id, data, sala FROM prenotazioni WHERE utente_id = $1',
  [req.utente.id] // il valore arriva dal token
);
```

| Valore | Dove sta | Nella query |
|--------|----------|-------------|
| id dell'utente che chiama | token: `req.utente.id` | `$1` |
| id della prenotazione | URL: `req.params.id` | `$1` |
| sala di un filtro | query: `req.query.sala` | `$1` |
| data della nuova prenotazione | corpo: `req.body.data` | `$2` |

Regole:
- **Mai** incollare il valore dentro il testo SQL (`'... WHERE utente_id = ' + req.body.utente_id`). Con `$1` il valore resta un dato e non può diventare un comando: è la difesa dalla SQL injection.
- Il numero della casella corrisponde alla posizione nell'array: `$1` è il primo valore, `$2` il secondo.
- I nomi di colonne e tabelle non si mettono in `$1`: quelli si scrivono nel testo, fissi.

## Errori tipici

| Errore | Effetto | Come si evita |
|--------|---------|---------------|
| usare `req.body.utente_id` per sapere chi chiama | un utente può agire per un altro | usare sempre `req.utente.id` |
| non controllare `req.params.id` | `"abc"` arriva al database e dà errore 500 | `leggiId` e risposta 400 |
| `req.body` senza `express.json()` | il corpo è `undefined` e la rotta si rompe | `express.json()` prima delle rotte, già nello scheletro |
| filtro passato come array | la query riceve valori strani | controllo `typeof` e 400 |

## Frase da dire all'orale

«Il client manda dati da tre posti: l'indirizzo, il `?` e il corpo. Chi sono io lo so solo dal token, perché il token lo firma il server. Ogni valore del client va validato e poi passato alla query con `$1`, così non può cambiare il comando SQL.»
