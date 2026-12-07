# Scaletta dell'esame: i comandi in ordine

Una pagina sola, da tenere aperta in VS Code (anteprima) o da stampare. Le spiegazioni complete sono in `docs/metodo/dispensa-esame-con-claude.md`; i comandi sono descritti in `docs/metodo/comandi-personalizzati.md`.

**Non serve impararli a memoria.**
- Scrivi `/` nel prompt: compare l'elenco dei comandi con la descrizione. Scrivi le prime lettere (`/end`) e premi Tab.
- Ogni comando finisce con la riga **"Prossimo comando: ..."**: basta copiare quella.
- Se ti perdi, o dopo un `/clear`: **`/riprendi`**. Ti dice cosa è fatto, cosa manca e quale comando lanciare.
- Per vedere tutto il percorso con le fasi numerate da 0: **`/app`** (con un numero, es. `/app 4`, mostra solo quella fase). Le fasi: 0 scheletro, 1 avvio, 2 analisi, 3 database, 4 API, 5 frontend, 6 sicurezza, 7 chiusura, 8 facoltativo.

## Passo 0: prima di `/avvio` (5 minuti)

I comandi esistono solo **dentro** la cartella dello scheletro: prima si prende lo scheletro, poi si avvia Claude.

Lo scheletro si prende in **due modi**, con lo stesso risultato (una cartella senza la cronologia della preparazione e senza legami con il repository dello scheletro):

| Modo | Come | Quando |
|---|---|---|
| **ZIP** (predefinito, consiglio del professore) | nel browser: GitHub → Code → Download ZIP | sempre, se il browser e il login a GitHub funzionano |
| **git clone** | `git clone https://github.com/pimpy67/ESAME-SCHELETRO.git app-nome-cognome`, poi si cancella `.git` | se il download dal browser non va, o se preferisci il terminale |

**Scorciatoia: `/clona nome [zip|git]`.** È un comando salvato nel PC (`~/.claude/commands/clona.md`), quindi funziona anche fuori dallo scheletro. Apri VS Code sulla cartella contenitore (es. `ITS_2ANNO`), Ctrl+J, `claude`, poi:
- `/clona app-nome-cognome` (oppure `/clona app-nome-cognome zip`): prima scarica tu lo ZIP (passo 1);
- `/clona app-nome-cognome git`: clona Claude, senza ZIP.

Claude fa da solo i passi 2-3 qui sotto e ti dice cosa fare dopo. Su un PC nuovo il comando non c'è: copia `docs/metodo/clona.md` dello scheletro in `~/.claude/commands/`, oppure fai i passi a mano.

1. **ZIP:** nel browser apri https://github.com/pimpy67/ESAME-SCHELETRO → pulsante verde **Code** → **Download ZIP**. Arriva `ESAME-SCHELETRO-main.zip` nella cartella Download.
2. **ZIP:** estrai lo ZIP nella cartella contenitore e rinomina la cartella `ESAME-SCHELETRO-main` con nome e cognome (servono anche nell'indirizzo del deployment): `app-nome-cognome`.
   **git clone (al posto dei passi 1-2):** nel terminale della cartella contenitore, uno per riga: `git clone https://github.com/pimpy67/ESAME-SCHELETRO.git app-nome-cognome`, poi `Remove-Item -Recurse -Force app-nome-cognome\.git`.
   In tutti e due i casi controlla che dentro ci siano anche le cartelle nascoste (`.claude/commands`) e il file `.gitignore`, e che non ci sia `.git`.
3. File → Apri cartella → `app-nome-cognome`, poi Ctrl+J. Prima di avviare Claude, **crea il repository con un primo commit che dice da dove parti**. Un comando per riga:
   `git init -b main`
   `git add -A`
   `git commit -m "Punto di partenza: scheletro preparato prima dell'esame (Docker, autenticazione, comandi)"`
   `gh repo create app-nome-cognome --private --source . --push`
   (senza `gh`: crea il repository privato vuoto dal sito di GitHub, poi `git remote add origin https://github.com/pimpy67/app-nome-cognome.git` e `git push -u origin main`). Controllo: `git log --oneline` mostra un solo commit, `git remote -v` mostra `app-nome-cognome`.
   Il README ha già la sezione **"Punto di partenza"**, che dice cosa c'era nello scheletro: non toglierla. Se all'orale ti chiedono come hai fatto login e JWT, la risposta è lì ed è vera.
4. `claude`.
5. Incolla in chat il testo della traccia e chiedi: "salvala in traccia-esame.md".
6. Lancia `/avvio`.

Su Windows PowerShell 5.1 scrivi i comandi uno per riga: `&&` non funziona.

## Il percorso

Orari con inizio alle 8:30. ✋ = Claude si ferma e aspetta il tuo ok.

| Ora | Fase | Comando | Cosa succede |
|---|---|---|---|
| 8:30 | Avvio | `/avvio` | controlla Node, Docker, `.env`, database, rotta di salute |
| | | `/analisi` ✋ | legge la traccia e propone le decisioni sui punti ambigui |
| 8:45 | 3. Database | `/database` ✋ | tabelle e relazioni, poi schema, seed, query di verifica, login |
| ~10:00 | | `/checkpoint 3` | controllo della fase, commit e push |
| 10:00 | 4. API | `/piano api` ✋ | scrive `docs/endpoint.md` con l'ordine degli endpoint |
| | | `/endpoint METODO /api/...` | **uno alla volta**, ripetuto per ogni endpoint del piano |
| | | `/avanzato` ✋ | il requisito avanzato: prima le decisioni, poi l'endpoint |
| ~13:30 | | `/checkpoint 4` | |
| 13:30 | 5. Frontend | `/piano frontend` ✋ | scrive `docs/frontend.md` con le pagine e l'ordine |
| | | `/frontend-base` | la base comune (login, menu, `api.js`); se c'è già, non la rifà |
| | | `/pagina nome` | **una alla volta**, ripetuto per ogni pagina del piano |
| | | `/grafica` ✋ (facoltativo) | tre anteprime da scegliere, poi tema chiaro/scuro e colori; solo dopo le pagine |
| | | `/sicurezza` ✋ | i 10 controlli di sicurezza; correggi solo quello che approvi |
| ~16:00 | | `/checkpoint 5` | |
| 16:00 | 7. Chiusura | `/consegna` ✋ | prova finale nel browser, README, pulizia, commit "Consegna", push |
| | | `/deploy` ✋ | **solo** se restano almeno 45 minuti e tutto è pushato. Procedura passo per passo, anche per sostituire l'app vecchia: `docs/deploy.md` |

## Quando vuoi, in qualsiasi momento

| Comando | A cosa serve |
|---|---|
| `/riprendi` | sapere dove sei e qual è il prossimo passo |
| `/checkpoint N` | controllare una fase (N = il numero di `/app`: 3 database, 4 API, 5 frontend, 7 chiusura) |
| `/spiega file:righe` | farti spiegare un pezzo di codice (es. `/spiega api/server.js:120-160`) |
| `/sicurezza` | il controllo di sicurezza, anche a metà lavoro |
| `/orale` | prepararti all'orale (dopo l'esame o nelle simulazioni) |

## Se sei in ritardo

| Ora | Dovresti avere | Se sei indietro |
|---|---|---|
| 10:00 | database e login | la spiegazione delle query del seed la scrivi alla fine |
| 12:00 | metà degli endpoint | chiedi gli endpoint simili insieme (es. modifica ed eliminazione) |
| 13:30 | tutti gli endpoint | inizia comunque il frontend: l'avanzato lo finisci dopo |
| 15:30 | tutte le pagine principali | niente grafico, niente Swagger |
| 16:00 | tutto | solo prova finale, README e push |
