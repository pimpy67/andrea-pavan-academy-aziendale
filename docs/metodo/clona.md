---
description: Passo 0 dell'esame – scheletro da ZIP (predefinito) o con git clone, primo commit, repository GitHub nuovo
argument-hint: app-nome-cognome [zip|git]
---
Passo 0 dell'esame: prepara il progetto partendo dal mio scheletro. Argomenti: "$ARGUMENTS".
La prima parola è il nome della cartella e del repository. La seconda, facoltativa, è il modo:
- `zip` (predefinito, se manca): lo ZIP l'ho già scaricato io dal browser (repository ESAME-SCHELETRO su GitHub →
  Code → Download ZIP, file ESAME-SCHELETRO-main.zip, di solito nella cartella Download);
- `git`: cloni tu lo scheletro con `git clone https://github.com/pimpy67/ESAME-SCHELETRO.git`.
Il risultato è lo stesso: una cartella senza la cronologia della preparazione e un repository nuovo.

Fai tu i comandi, nell'ordine, fermandoti al primo errore e spiegandomelo in parole semplici:
1. Se il nome è vuoto o contiene spazi, fermati e chiedimelo (solo lettere minuscole, numeri e trattini).
   Se la seconda parola non è né `zip` né `git`, fermati e chiedimi quale dei due modi voglio.
   Dimmi quale modo stai usando.
2. Controlla di essere in una cartella "contenitore" (es. ITS_2ANNO) e non dentro un repository git
   (`git rev-parse --is-inside-work-tree` deve fallire). Se sei dentro un repository, dimmelo e fermati.
3. Solo con `zip`: cerca il file ESAME-SCHELETRO*.zip più recente nella cartella Download dell'utente.
   Dimmi nome, data e ora del file. Se non c'è, o se non è di oggi, fermati e dimmi di scaricarlo
   (oppure di rilanciare il comando con `git`).
4. Controlla che la cartella con quel nome non esista già, che `gh auth status` sia a posto
   e che su GitHub non esista già un repository con quel nome (`gh repo view`). Se esiste, fermati e chiedimi cosa fare.
5. Prendi lo scheletro:
   - con `zip`: estrai lo ZIP nella cartella contenitore (in PowerShell: `Expand-Archive`) e rinomina la cartella
     estratta (ESAME-SCHELETRO-main) con il nome scelto;
   - con `git`: `git clone https://github.com/pimpy67/ESAME-SCHELETRO.git` con quel nome di cartella, poi cancella
     la cartella .git dentro (la cronologia della preparazione, e il legame con lo scheletro).
   In tutti e due i casi controlla che ci siano le cartelle e i file nascosti (.claude/commands, .gitignore,
   api/.env.example) e che NON ci siano .git né api/.env.
6. Dentro la cartella: `git init -b main`, `git add -A` e il commit
   "Punto di partenza: scheletro preparato prima dell'esame (Docker, autenticazione, comandi)".
   Il README ha la sezione "Punto di partenza" che dichiara lo scheletro: non toglierla.
7. `gh repo create` con quel nome, privato, dalla cartella, con il push.
8. Verifica e mostrami: `git log --oneline` (un solo commit) e `git remote -v` (il repository nuovo, non ESAME-SCHELETRO).
9. Controlla se le porte 5432, 5050 e 3000 sono già occupate (es. da un altro progetto): se sì, dimmi cosa fermare.

Alla fine dimmi, uno per riga, cosa devo fare io (Claude va riaperto dentro la cartella nuova, altrimenti
i comandi del progetto non si vedono):
- chiudi questa sessione di Claude (/exit);
- File → Apri cartella → la cartella nuova;
- Ctrl+J, poi `claude`;
- incolla la traccia e chiedi di salvarla in traccia-esame.md;
- Prossimo comando: /avvio
