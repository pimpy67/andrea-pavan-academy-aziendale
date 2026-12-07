# Comandi personalizzati di Claude Code: cosa sono e perché usarli all'esame

Copia della sezione 11.2 della pagina Notion "app-permessi – Dispensa: l'esame di Stato con Claude Code".

## 1. Il problema: i prompt lunghi

Nella dispensa il prompt F2.2 ("Implementa SOLO l'endpoint...") ha circa 12 righe. All'esame lo userai 10-15 volte, una per endpoint. Ogni volta devi:
1. aprire la dispensa;
2. copiare il prompt;
3. incollarlo nel terminale di Claude Code;
4. cambiare la prima riga con l'endpoint giusto.

È lento, e prima o poi capita di copiare solo metà del prompt. Per esempio dimentichi il punto "cancella i dati di prova", e nessuno se ne accorge.

## 2. La soluzione: il prompt salvato in un file

Un **comando personalizzato** è un prompt scritto **una volta sola** in un file di testo. Da quel momento lo lanci scrivendo `/` seguito dal nome del file.

| | Prompt | Comando personalizzato |
|---|---|---|
| Dove sta | nella dispensa, lo copi ogni volta | in un file del progetto: `.claude/commands/endpoint.md` |
| Come lo usi | incolli 12 righe | scrivi `/endpoint PUT /api/richieste/:id/approva` |
| Cosa riceve Claude | il testo incollato | **lo stesso identico testo** del file, con l'endpoint inserito al posto giusto |
| Se vuoi cambiarlo | devi ricordarti di cambiarlo nella dispensa | modifichi il file una volta e vale per tutte le volte successive |

**Il punto chiave:** per Claude non c'è nessuna differenza. Riceve lo stesso prompt. Cambia solo il lavoro che fai **tu**: invece di copiare e incollare, scrivi una riga.

## 3. Com'è fatto un comando

È un normale file Markdown (`.md`) nella cartella `.claude/commands/` del progetto. Il **nome del file** diventa il **nome del comando**:

```
.claude/
  commands/
    riprendi.md     →  /riprendi
    endpoint.md     →  /endpoint
    pagina.md       →  /pagina
    checkpoint.md   →  /checkpoint
```

Esempio: `.claude/commands/endpoint.md`

```markdown
---
description: Implementa un solo endpoint, lo prova, lo spiega e fa il commit
argument-hint: METODO /api/percorso
---
Implementa SOLO: $ARGUMENTS come descritto in docs/endpoint.md.
Regole: query parametrizzate, niente SELECT *, validazione di ogni input con 400 e un messaggio chiaro,
ruoli con autentica e un middleware per ruolo (soloResponsabili, soloResponsabili...), riusa le funzioni già presenti (leggiId, dataValida...).
Poi:
1. aggiungi in mock.http una richiesta per il caso riuscito e una per ogni errore previsto;
2. provalo su un'istanza temporanea con PORT=3001 con tutti i ruoli, e mostrami la tabella caso → risposta;
3. cancella dal database i dati di prova creati;
4. segna l'endpoint come fatto in docs/endpoint.md;
5. aggiungi una riga a docs/diario-scelte.md: cosa, decisione, perché, alternativa scartata;
6. spiegami il codice in 10 righe;
7. fai il commit.
```

Le parti del file, una per una:
- **Le due righe `---`** aprono e chiudono l'**intestazione** (si chiama *frontmatter*). Non fa parte del prompt: sono informazioni per Claude Code.
- **`description:`** è la frase che compare nel menu quando scrivi `/`. Serve a te, per ricordarti cosa fa il comando.
- **`argument-hint:`** è il suggerimento grigio che compare dopo il nome del comando. Ti ricorda cosa scrivere dopo `/endpoint`.
- **Il testo sotto l'intestazione** è il prompt vero, quello che riceve Claude.
- **Attenzione a `$1`, `$2`...** Nei comandi anche `$1`, `$2` sono segnaposto: `$1` viene sostituito con il primo argomento. Nella prima prova di `/endpoint DELETE /api/richieste/:id`, la frase "query parametrizzate ($1, $2...)" è arrivata a Claude come "query parametrizzate (/api/richieste/:id, $2...)". Per questo nei comandi i segnaposto di PostgreSQL si descrivono a parole ("segnaposto numerati di PostgreSQL") e non si scrivono mai come `$1`.
- **`$ARGUMENTS`** è un **segnaposto**: Claude Code lo sostituisce con quello che scrivi dopo il nome del comando. Se scrivi `/endpoint DELETE /api/richieste/:id`, Claude riceve "Implementa SOLO: DELETE /api/richieste/:id come descritto...".

## 4. Come si usa

1. Nel terminale di Claude Code scrivi `/`: compare l'elenco dei comandi, con i tuoi insieme a quelli di sistema (`/clear`, `/help`...). Ogni comando ha la sua `description`.
2. Scrivi le prime lettere (`/end`) e premi Tab per completare.
3. Aggiungi gli argomenti e premi Invio: `/endpoint PUT /api/richieste/:id/approva`.

## 5. Perché nella cartella del progetto e non nel PC

I comandi si possono salvare in due posti:

| Posto | Vale per | All'esame |
|---|---|---|
| `.claude/commands/` **dentro il progetto** | solo quel progetto, e finisce nel repository git | **sì**: prendi lo scheletro (ZIP o clone) e i comandi ci sono già |
| `~/.claude/commands/` nella cartella utente del PC | tutti i progetti di quel PC | **no**: il notebook dell'esame non è il tuo |

Per questo vanno nello **scheletro**: lo ZIP (o il clone) li porta con sé.

## 6. Comandi, prompt e CLAUDE.md: le differenze

| | Quando lo legge Claude | A cosa serve |
|---|---|---|
| `CLAUDE.md` | **sempre**, all'avvio di ogni sessione | regole fisse: "query parametrizzate", "rispondi in italiano", nomi delle tabelle |
| Comando `/nome` | **solo quando lo lanci** | un'azione che si ripete: "fai un endpoint", "fai una pagina", "riprendi" |
| Prompt scritto a mano | quando lo mandi | tutto quello che succede una volta sola: decisioni, correzioni, domande |

In breve:
- **`CLAUDE.md` dice *come* lavorare**, e vale sempre;
- **un comando dice *cosa* fare adesso**, quando la stessa cosa si ripete più volte.

## 7. I comandi da mettere nello scheletro

| Comando | Argomenti | Sostituisce |
|---|---|---|
| `/riprendi` | nessuno | il prompt "Riprendi il lavoro..." (dopo `/clear` o all'inizio di una fase) |
| `/analisi` | nessuno | il prompt A1 (analisi della traccia) |
| `/endpoint` | `METODO /api/percorso` | il prompt F2.2 |
| `/pagina` | nome della pagina | il prompt F3.2 |
| `/checkpoint` | numero della fase | la verifica di fine fase: prove, checklist, commit, push, confronto con l'orologio |
| `/spiega` | `file:righe` | il prompt "spiegami riga per riga" |

**Aggiornamento (16/11/2026):** alla prima versione mancavano il database, il piano delle fasi e la base del frontend. `/pagina` crea **una** pagina, ma prima servono la base comune (login, menu, chiamate all'API) e l'elenco delle pagine. Ora i comandi coprono tutte le fasi:

| Fase | Comando | Cosa fa | Si ferma per il tuo ok? |
|---|---|---|---|
| 1. Avvio | `/avvio` | controlla e prepara l'ambiente: Node, Docker, git, `api/.env` con `JWT_SECRET`, `docker compose up`, `npm install`, rotta di salute | solo se Docker è spento |
| 2. Analisi | `/analisi` | legge la traccia, scrive `docs/analisi-traccia.md` e propone le decisioni sui punti ambigui | sì, sulle decisioni |
| 3. Database | `/database` | A: tabelle e relazioni (chiavi esterne, cardinalità, diagramma ER) in `docs/modello-dati.md`, con la tabella dei nomi da scegliere. B: `schema.sql`, `seed.sql`, database ricreato. C: query di verifica in `db/query-verifica.sql` (JOIN su ogni relazione, query dell'API, vincoli che devono fallire). D: registrazione e login adattati, test con REST Client in `mock.http`. E: README, diario, commit | sì, dopo il modello e prima di ricreare il database |
| 4. API | `/piano api` | scrive `docs/endpoint.md`: tutti gli endpoint e l'ordine in cui farli | sì |
| 4. API | `/endpoint METODO /api/...` | un endpoint completo: **prima i nomi** da scegliere, poi **la query con valori fissi** provata nel database e salvata in `db/query-verifica.sql` (metodo del prof), poi la rotta, mock, prove, diario, commit | solo sui nomi nuovi ("ok" = proposte accettate) |
| 4. API | `/avanzato` | A: le decisioni del requisito avanzato con pro e contro, e i nomi da scegliere. B: l'endpoint e la spiegazione della query | sì, sulle decisioni e sui nomi |
| 5. Frontend | `/piano frontend` | scrive `docs/frontend.md`: pagine, menu per ruolo, ordine | sì |
| 5. Frontend | `/frontend-base` | la base comune: `express.static`, login, registrazione, `api.js`, `menu.js`, css (all'esame c'è già nello scheletro: il comando lo controlla e non la rifà) | solo sui nomi nuovi, se crea file |
| 5. Frontend | `/pagina nome` | una pagina completa: prima i nomi da scegliere, poi html, js, menu, prove da fare nel browser, commit | solo sui nomi nuovi ("ok" = proposte accettate) |
| 5. Frontend | `/grafica` | facoltativo, dopo le pagine: tre anteprime in `docs/anteprime/` da scegliere, poi tema chiaro/scuro e colori in `stile.css` | sì, sulla scelta della grafica |
| 7. Chiusura | `/consegna` | checklist dei casi d'uso, README, pulizia, controllo di sicurezza, commit e push | sì, dopo le tue prove nel browser |
| 7. Chiusura | `/deploy` | facoltativo, punti in più: propone il servizio (o usa quello già scelto), poi lo fa con nome e cognome nell'indirizzo | sì, sulla scelta del servizio |
| Sempre | `/app [N]` | la mappa delle fasi numerate da 0 (0 scheletro, 1 avvio, 2 analisi, 3 database, 4 API, 5 frontend, 6 sicurezza, 7 chiusura, 8 facoltativo): cosa è fatto e il prossimo comando | – |
| Sempre | `/riprendi`, `/checkpoint N`, `/spiega file:righe` | ripartire dopo `/clear`, verifica di fine fase, spiegazioni | – |
| Sempre | `/sicurezza` | la checklist di sicurezza (10 punti con file e riga) + prove 401/403; non corregge da solo | sì, prima di correggere |
| Orale | `/orale [storia, viaggio, sicurezza, scelte, interrogazione]` | scrive `docs/orale.md`: in cima la storia del progetto in ordine di costruzione (dalla cartella vuota alla consegna: cosa si è aggiunto, perché, cosa si è scartato), poi viaggio di una richiesta, 10 scelte, sicurezza con le righe del codice; poi fa l'interrogazione simulata | – |

In tutto sono 16 comandi. Database: `schema.sql` e `seed.sql` restano separati, come nello scheletro (scelta dell'utente, 16/11/2026). Le fasi delicate (modello dei dati, decisioni ambigue, requisito avanzato, ricreare il database) si fermano sempre per il tuo ok. Gli endpoint e le pagine invece vanno avanti fino al commit, dopo una sola fermata per i nomi nuovi.

**I nomi li scegliamo insieme (dal 4/12/2026).** Prima di scrivere codice, `/database`, `/endpoint`, `/avanzato`, `/frontend-base` e `/pagina` mostrano la tabella dei nomi nuovi (funzioni, variabili, tabelle, colonne, file, campi del JSON), con una proposta e 2 alternative ciascuno, e aspettano la scelta: "ok" da solo accetta tutte le proposte, oppure si sceglie riga per riga ("1b, 2 ok, 3: nomeMio"). I nomi scelti finiscono nel diario delle scelte. Regola completa in `docs/metodo/regole-stile-codice.md`.

### Stato (16/11/2026)

I 16 comandi della tabella della sezione 7 sono stati creati in app-permessi, nella cartella `.claude/commands/`.
- Sono **generici**: non nominano tabelle, ruoli o stati di app-permessi. Le informazioni dell'app le leggono dai file (`traccia-esame.md`, `docs/analisi-traccia.md`, `docs/endpoint.md`).
- `/endpoint` e `/pagina` scrivono anche nel **diario delle scelte** (`docs/diario-scelte.md`).

Prossimo passo: provarli su app-permessi, cominciando da `/analisi` e da `/endpoint DELETE /api/richieste/:id`.

### Come ricordarli all'esame (18/11/2026)

Non serve impararli a memoria:
- **ogni comando finisce con la riga "Prossimo comando: ..."**, quindi la catena si regge da sola (per esempio `/endpoint` guarda la colonna Stato di `docs/endpoint.md` e propone il prossimo endpoint, oppure `/avanzato`, oppure `/checkpoint 4`);
- **`/riprendi`** dice dove sei arrivato se ti perdi;
- **`docs/metodo/scaletta-esame.md`** è una pagina sola con tutti i comandi in ordine e gli orari, da tenere aperta o stampata.

## 8. Limiti

- **Il comando non pensa al posto tuo.** Claude riceve lo stesso prompt, quindi l'esito va controllato come prima: la tabella dei casi provati e la spiegazione di 10 righe.
- **Va provato prima dell'esame.** Nella simulazione cronometrata si usano i comandi, così vedi se manca qualcosa e correggi il file.
- **Nelle versioni recenti di Claude Code** lo stesso risultato si può ottenere con le *skill* (`.claude/skills/nome/SKILL.md`), che funzionano allo stesso modo. Per l'esame bastano i comandi: sono un solo file e sono più semplici.
