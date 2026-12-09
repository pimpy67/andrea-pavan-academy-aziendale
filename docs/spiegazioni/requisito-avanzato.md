# Requisito avanzato: la query delle statistiche

Endpoint: `GET /api/statistiche/academy` (solo Referente). Codice in `api/server.js` (`SELECT_STATISTICHE` e la rotta), query provata in `db/query-verifica.sql` (5.31-5.33).

Domanda a cui risponde: **per ogni mese e categoria, quante assegnazioni ci sono, quante sono completate e che percentuale fa?**

## La query completa (senza filtri)

```sql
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
```

PostgreSQL non la esegue nell'ordine in cui è scritta, ma in questo: **FROM/JOIN → WHERE → GROUP BY → SELECT → ORDER BY**. La spiego in quest'ordine.

## 1. `FROM assegnazioni_corsi a JOIN corsi c ON c.corso_id = a.corso_id`

- **Cosa significa:** prende le righe di `assegnazioni_corsi` (abbreviata `a`) e attacca a ognuna la riga del suo corso (`c`), quella con lo stesso `corso_id`.
- **Perché c'è:** la categoria sta nella tabella `corsi`, non nelle assegnazioni. Senza il `JOIN` non si potrebbe raggruppare per categoria.
- **Esempio:** l'assegnazione 1 (corso 1) diventa una riga con anche `categoria = 'Sicurezza'`.

Risultato: 18 righe, una per assegnazione.

## 2. `WHERE a.stato <> 'Annullato'`

- **Cosa significa:** `<>` vuol dire "diverso da". Tiene solo le righe il cui stato non è Annullato.
- **Perché c'è:** decisione approvata: un'assegnazione annullata non è più da fare, e contarla abbasserebbe la percentuale.
- **Esempio:** spariscono la 5 (Giulia, Soft skill, novembre), la 17 (Sara, Compliance, novembre) e la 18 (Sara, Informatica, settembre).

Risultato: 18 − 3 = **15 righe**.

Con i filtri, la rotta aggiunge altre condizioni unite con `AND`, ognuna con un segnaposto:
- `mese` → `to_char(a.data_assegnazione, 'YYYY-MM') = $1`
- `categoria` → `c.categoria = $2`
- `dipendente_id` → `a.dipendente_id = $3`

## 3. `GROUP BY to_char(a.data_assegnazione, 'YYYY-MM'), c.categoria`

- **`to_char(data, 'YYYY-MM')`:** trasforma una data in testo con il formato indicato. `2026-09-07` diventa `'2026-09'`. Così tutte le date di settembre hanno lo stesso valore.
- **`GROUP BY`:** mette insieme in **un gruppo** le righe che hanno lo stesso mese **e** la stessa categoria. Dopo il `GROUP BY`, ogni gruppo diventa **una riga** del risultato.
- **Perché il mese della data di assegnazione:** ogni assegnazione ha una sola data di assegnazione, quindi cade in un solo mese. Niente casi "a cavallo".
- **Esempio:** il gruppo "2026-09 / Sicurezza" contiene le assegnazioni 1, 7 e 13 (tutte del 7 settembre, corso 1).

## 4. Il `SELECT`: cosa si calcola per ogni gruppo

| Pezzo | Cosa fa | Esempio: gruppo 2026-09 / Sicurezza (1 Completato, 7 Completato, 13 Assegnato) |
|---|---|---|
| `to_char(...) AS mese` | il mese del gruppo, con il nome `mese` | `'2026-09'` |
| `c.categoria` | la categoria del gruppo | `'Sicurezza'` |
| `count(*)` | quante righe ci sono nel gruppo | 3 |
| `CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END` | per ogni riga: 1 se è completata, 0 altrimenti | 1, 1, 0 |
| `sum(CASE ...)` | somma quegli 1 e 0, cioè conta le completate | 1 + 1 + 0 = 2 |
| `* 100.0 / count(*)` | completate su assegnate, in percentuale | 2 × 100.0 / 3 = 66.666… |
| `round(..., 2)` | arrotonda a 2 decimali | 66.67 |

**Perché `100.0` e non `100`:** se tutti i numeri sono interi, PostgreSQL fa la divisione intera e butta via i decimali: `2 * 100 / 3` = 66. Con `100.0` il calcolo diventa decimale: 66.666…

**Perché `::int` e `::float`:** `::` vuol dire "converti nel tipo". `count(*)` restituisce un `bigint` e `round` un `numeric`: la libreria `pg` di Node li manda a JavaScript come **testo** (`"3"`, `"66.67"`), perché potrebbero essere troppo grandi o troppo precisi per un numero JavaScript. Convertendoli in `int` e `float` arrivano come numeri, come nell'esempio della traccia: `"numeroAssegnazioni": 3`, `"percentualeCompletamento": 66.67`.

**Perché i nomi tra virgolette (`AS "numeroAssegnazioni"`):** PostgreSQL trasforma in minuscolo i nomi senza virgolette (`numeroassegnazioni`). Con le virgolette tiene le maiuscole, e il JSON ha i nomi in camelCase della traccia.

**Divisione per zero:** non può succedere. Un gruppo esiste solo se ha almeno una riga, quindi `count(*)` vale almeno 1.

## 5. `ORDER BY mese, c.categoria`

Ordina per mese crescente e, a parità di mese, per categoria in ordine alfabetico. `mese` è il nome dato nel `SELECT`: in `ORDER BY` si può usare perché viene eseguito dopo il `SELECT`.

## Il risultato con i dati del seed

| mese | categoria | assegnazioni | completamenti | % | Assegnazioni del gruppo |
|---|---|---|---|---|---|
| 2026-09 | Informatica | 3 | 2 | 66.67 | 2 ✔, 8, 9 ✔ (la 18 annullata non c'è) |
| 2026-09 | Sicurezza | 3 | 2 | 66.67 | 1 ✔, 7 ✔, 13 |
| 2026-10 | Informatica | 3 | 2 | 66.67 | 16 ✔, 3, 12 ✔ |
| 2026-10 | Soft skill | 1 | 0 | 0 | 14 |
| 2026-11 | Compliance | 2 | 1 | 50 | 4, 10 ✔ (la 17 annullata non c'è) |
| 2026-12 | Informatica | 1 | 0 | 0 | 15 |
| 2026-12 | Sicurezza | 2 | 0 | 0 | 6, 11 |

✔ = completata. Totale: 15 assegnazioni, 7 completamenti. La riga "2026-11 / Soft skill" non c'è: la sua unica assegnazione, la 5, è annullata, quindi il gruppo resta vuoto e non compare.

## I filtri nella rotta

| Filtro | Controllo | Errore |
|---|---|---|
| `mese` | `dataValida(filtroMese + '-01')`: "2026-09" è valido se "2026-09-01" è una data vera | "2026-13", "2026-9", "settembre", "2026-09-01" → 400 "Il filtro mese deve essere nel formato AAAA-MM" |
| `categoria` | deve essere un testo (non un parametro ripetuto) | `?categoria=A&categoria=B` → 400 |
| `dipendente_id` | `leggiId`: intero da 1 a 2147483647 | `abc` → 400; un dipendente senza assegnazioni (Paolo, 6) → `[]`, non un errore |

Un filtro vuoto (`?mese=`) vale come "nessun filtro", come negli altri elenchi.

**Esempio della traccia con i nostri dati:** `GET /api/statistiche/academy?mese=2026-09&categoria=Sicurezza` →

```json
[
  {
    "mese": "2026-09",
    "categoria": "Sicurezza",
    "numeroAssegnazioni": 3,
    "numeroCompletamenti": 2,
    "percentualeCompletamento": 66.67
  }
]
```
