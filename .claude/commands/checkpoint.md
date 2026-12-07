---
description: Verifica di fine fase: checklist della dispensa, prove, commit, push e confronto con l'orologio
argument-hint: numero della fase di /app (3 database, 4 API, 5 frontend, 7 chiusura)
---
Checkpoint della fase $ARGUMENTS.

1. Leggi in docs/metodo/dispensa-esame-con-claude.md la checklist "Checkpoint fine fase $ARGUMENTS"
   (per la fase 7 usa la sezione "Fase 7 – Chiusura").
2. Per ogni punto della checklist, verifica tu quello che puoi verificare (file, `node --check`, prove su un'istanza
   temporanea con PORT=3001, poi chiusa) e dimmi quello che devo verificare io nel browser o in pgAdmin.
   Non ricreare il database (docker compose down -v) senza chiedermelo.
3. Mostrami la checklist con ✅ / ❌ / "da verificare tu" per ogni punto.
4. Se ci sono modifiche non committate, mostrami quali sono e chiedimi se committarle.
5. Se tutto è committato, fai il push.
6. Guarda l'ora (comando `date`) e confrontala con la tabella "Checkpoint dell'orologio" della dispensa:
   dimmi se sono in anticipo o in ritardo e, se sono in ritardo, cosa tagliare secondo le priorità della dispensa.

Rispondi in modo breve: checklist, ora, prossimo comando da lanciare.
Se qualche punto è ❌, il prossimo passo è correggerlo. Altrimenti chiudi con la riga "Prossimo comando: ...":
dopo il 3 `/piano api`; dopo il 4 `/piano frontend`; dopo il 5 `/consegna`;
dopo il 7 `/deploy` se restano almeno 45 minuti, altrimenti "hai finito".
