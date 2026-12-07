---
description: Avvio dell'esame – controlla e prepara l'ambiente (Node, Docker, .env, npm install, /api/salute)
---
Avvio dell'ambiente di lavoro. Leggi CLAUDE.md, README.md, docker-compose.yml, api/package.json e api/.env.example.
Non modificare il codice dell'applicazione: qui si controlla e si prepara solo l'ambiente.

Controlla, nell'ordine, e mostrami una tabella controllo → ✅ / ❌ → cosa hai fatto:
1. versioni di node, npm, git e docker (`node -v`, `npm -v`, `git --version`, `docker --version`);
2. Docker attivo (`docker info`); se non lo è, dimmi di aprire Docker Desktop e aspetta;
3. git: il repository c'è, il remoto è configurato, nessuna modifica in sospeso;
4. api/.env: se manca, crealo copiando api/.env.example; JWT_SECRET deve avere almeno 32 caratteri casuali
   (se manca o è quello di esempio, generane uno con `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`);
   non mostrarmi mai il valore del segreto;
5. `docker compose up -d`: il container del database deve risultare "healthy", pgAdmin raggiungibile;
6. `npm install` nella cartella api (solo se manca node_modules);
7. avvia un'istanza temporanea con PORT=3001, chiama la rotta di salute dell'API (es. GET /api/salute)
   e controlla che risponda che il database è raggiungibile; poi chiudi l'istanza;
8. se esiste traccia-esame.md, chiudi con la riga "Prossimo comando: /analisi"; altrimenti dimmi di copiarci la traccia.

Alla fine dimmi: "Pronto" oppure cosa non va, e i comandi che devo lanciare io
(es. `cd api`, poi `npm run dev` nel mio terminale, http://localhost:5050 per pgAdmin).
Scrivi i comandi per il mio terminale uno per riga, senza `&&`: Windows PowerShell 5.1 non lo accetta.
