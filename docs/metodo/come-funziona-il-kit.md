# Come funziona il kit d'esame: traccia, scheletro, comandi, metodo

Copia locale del blocco iniziale della pagina Notion [ESAME_ITS](https://app.notion.com/p/413286f651a6812db887f28a88ce0f3a). Da leggere per primo: spiega che cosa è ogni pezzo e dove si trova.

## I quattro pezzi

| Pezzo | Che cos'è | Dove si trova | Cambia a ogni esame? |
|---|---|---|---|
| **La traccia** (`traccia-esame.md`) | Il **testo dell'esame**: dice *che cosa* costruire (l'app, i ruoli, i requisiti). Non dice *come* lavorare. | Nella cartella del progetto. Nello scheletro **non c'è**: all'esame la crei tu, incollando il testo che ti danno. | Sì, è l'unica cosa nuova |
| **Lo scheletro** | Il **punto di partenza** preparato prima: Docker (PostgreSQL + pgAdmin), API con registrazione, login, token JWT e ruoli, base del frontend, i comandi e il metodo. Non dipende dalla traccia. Le copie fatte prima del 18/11/2026 alle 17:58 (es. `prova-esame`) non hanno `frontend/`: la crea `/frontend-base`. | Repository privato su GitHub `pimpy67/ESAME-SCHELETRO` (in locale: `ITS_2ANNO/esame-scheletro`) | No |
| **I comandi** (`/avvio`, `/analisi`, `/database`...) | **File di testo `.md` con le istruzioni** per Claude. Quando scrivi `/avvio`, Claude Code legge `.claude/commands/avvio.md` e fa quello che c'è scritto. | Nella cartella `.claude/commands/` **del progetto** (arrivano con lo ZIP dello scheletro). Eccezione: `/clona` è nel PC, in `~/.claude/commands/clona.md`. | No |
| **Il metodo** | La guida **per te**: l'ordine dei comandi, gli orari, cosa fare se sei in ritardo. | `docs/metodo/` (scaletta, dispensa, comandi) e la sezione 1 di Notion | No |

### La traccia: da dove viene quella di app-permessi

In app-permessi `traccia-esame.md` contiene la traccia della **simulazione** "Richiesta e approvazione di permessi lavorativi". È entrata nel primo commit, l'11/11/2026. Serve per allenarsi: i comandi la leggono come se fosse l'esame vero. All'esame il file avrà un altro testo, e i comandi funzioneranno allo stesso modo, perché sono generici.

### I comandi non sono "installati in Claude"

- Non stanno nel cloud né nel tuo account Claude: sono **file nella cartella del progetto**. Claude Code li elenca come "skill" o comandi, ma sono semplici file di testo che puoi aprire e leggere.
- Per questo **funzionano solo se apri `claude` dentro la cartella del progetto** (quella creata con il Passo 0). Se lo apri in un'altra cartella, non li vede.
- `/clona` è l'unico salvato nel PC (cartella utente, `~/.claude/commands/`): così funziona anche *prima* di avere la cartella, cioè quando devi ancora estrarla. Su un PC nuovo copia `docs/metodo/clona.md` in quella cartella.

### app-permessi e lo scheletro

- **app-permessi** è la simulazione completa: qui è stato costruito tutto e sono stati provati i comandi.
- **Lo scheletro** è nato da app-permessi togliendo tutto ciò che dipende dalla traccia (tabelle delle richieste, endpoint, pagine). Restano solo le parti valide per qualsiasi traccia.

### Cosa fa `/clona` (ZIP o git clone)

Lo scheletro si prende in due modi. **ZIP** (predefinito, consigliato dal professore): lo scarichi dal browser (GitHub → `pimpy67/ESAME-SCHELETRO` → Code → Download ZIP), poi `/clona app-nome-cognome` lo estrae. **git clone**: `/clona app-nome-cognome git` clona lo scheletro e cancella la cartella `.git`. In tutti e due i casi Claude mette lo scheletro in una cartella col nome che scegli, fa il primo commit "Punto di partenza" e crea un repository GitHub nuovo con lo stesso nome. Il risultato è lo stesso: il progetto parte senza la cronologia della preparazione. Il nome `/clona` è rimasto per abitudine. Si prende sempre la versione dello scheletro di quel momento. Una copia già fatta (es. `prova-esame`, con il suo repository `pimpy67/prova-esame`) **non è mai una sorgente**: è una foto del giorno in cui è stata fatta e non si aggiorna da sola. Per avere lo scheletro di oggi si rifà il Passo 0 (es. `/clona prova-esame-2`).

### Dove stanno metodo e comandi

Nello scheletro, e quindi in ogni progetto creato con il Passo 0: i comandi in `.claude/commands/`, il metodo in `docs/metodo/`. Eccezioni: `/clona` sta nel PC (`~/.claude/commands/clona.md`; nello scheletro c'è la copia di riserva `docs/metodo/clona.md`); la versione da leggere è in Notion (il riquadro in cima a ESAME_ITS e la sezione "1. Il metodo").

I comandi esistono in tre posti:

| Dove | Che ruolo ha |
|---|---|
| `app-permessi` | dove nascono e si provano |
| `esame-scheletro` | la copia ufficiale su GitHub da cui si prende lo scheletro (ZIP o clone): ogni modifica fatta in app-permessi va copiata qui |
| ogni progetto già creato (es. `prova-esame`) | resta com'era il giorno in cui è stato creato |

### Alla consegna metodo e comandi restano

Prima di consegnare **non si cancellano** `.claude/commands/` e `docs/metodo/`. Il motivo è triplice: sono dichiarati nella sezione "Punto di partenza" del README; il primo commit li contiene comunque, e cancellarli all'ultimo sembrerebbe un tentativo di nasconderli; all'orale servono per mostrare come hai usato Claude (che all'esame è ammesso). La pulizia di `/consegna` riguarda solo il codice dell'app: parti inutilizzate, `console.log` di debug, commenti vecchi.

## L'ordine: sì, è quello

Prima l'ambiente, poi la lettura della traccia, poi lo sviluppo in tre fasi: **database → API → frontend**. Ogni fase ha i suoi passi interni, e Claude si ferma (✋) ad aspettare il tuo ok nei punti di decisione.

| Fase | Comandi | Passi interni |
|---|---|---|
| **Passo 0** | Download ZIP, poi `/clona app-nome-cognome` (oppure `/clona app-nome-cognome git`) | scheletro estratto dallo ZIP o clonato, cronologia pulita con il commit "Punto di partenza", repository GitHub nuovo; poi riapri Claude nella cartella nuova e incolla la traccia in `traccia-esame.md` |
| **1. Avvio** | `/avvio` | versioni, Docker, `.env`, database, rotta di salute |
| **2. Analisi** | `/analisi` ✋ | ruoli, tabelle, endpoint, decisioni sui punti ambigui → `docs/analisi-traccia.md` |
| **3. Database** | `/database` ✋, `/checkpoint 3` | tabelle e relazioni, schema e seed, query di verifica, login e test |
| **4. API** | `/piano api` ✋, `/endpoint ...` (uno per volta), `/avanzato` ✋, `/checkpoint 4` | piano in `docs/endpoint.md`, poi un endpoint alla volta, con prove e commit |
| **5. Frontend** | `/piano frontend` ✋, `/frontend-base`, `/pagina ...` (una per volta), `/sicurezza` ✋, `/checkpoint 5` | piano in `docs/frontend.md`, base comune, poi una pagina alla volta |
| **7. Chiusura** | `/consegna` ✋, `/deploy` (facoltativo) | prova finale, README, commit "Consegna", push |

Ogni comando finisce con la riga **"Prossimo comando: ..."**. Se ti perdi: `/riprendi`.

Orari e dettagli: `docs/metodo/scaletta-esame.md`.
