---
description: Grafica del frontend: tre anteprime (chiara, scura, colorata) da scegliere, poi tema applicato con pulsante chiaro/scuro
argument-hint: facoltativo: chiara | scura | colorata (la scelta, se è già fatta)
---
Rifinitura grafica del frontend (HTML, CSS, JavaScript puro). Argomento: "$ARGUMENTS".
Leggi CLAUDE.md, docs/frontend.md e frontend/css/stile.css. Non cambiare il comportamento delle pagine: solo colori e aspetto.

**Passo 1 – anteprime (se non c'è ancora una scelta).** Crea tre pagine HTML autonome in `docs/anteprime/`, ognuna con
CSS dentro la pagina e senza server: `anteprima-chiara.html`, `anteprima-scura.html`, `anteprima-colorata.html`.
Ogni pagina mostra la stessa cosa: intestazione con menu, un modulo (data, menu a tendina, testo), una tabella con
tre stati colorati (in attesa, approvato, rifiutato) e i pulsanti principale e secondario.
Poi fermati e dimmi il percorso dei tre file. Aspetta la scelta, senza toccare il frontend.

**Passo 2 – applicare lo stile scelto.** Solo dopo la scelta:
1. i colori restano variabili in `frontend/css/stile.css`: sostituisci i **valori**, non aggiungere colori fissi nelle regole.
   Il tema chiaro è in `:root`, quello scuro in `:root[data-tema='scuro']` (stessi nomi di variabile, altri valori);
2. il pulsante "Tema scuro" / "Tema chiaro" c'è già (scheletro: `creaPulsanteTema` in `frontend/js/menu.js`, e in ogni
   pagina HTML la riga nello `<head>`, prima del foglio di stile, che applica il tema salvato in `localStorage`).
   Non rifarlo: metti i colori dell'anteprima scelta nel blocco giusto (scelta chiara o colorata → `:root`, con un tema scuro
   coerente nel blocco scuro; scelta scura → `:root[data-tema='scuro']`). Ogni pagina nuova deve avere la riga del tema nello `<head>`;
3. le pagine del menu devono restare coerenti: stati, messaggi di successo e di errore, tabelle sul telefono, nei due temi.

**Passo 3 – verifica.**
- `node --check` su ogni file JavaScript toccato;
- le pagine rispondono 200 (`curl`) sull'API in esecuzione;
- nessun colore esadecimale fuori da `:root` e dal blocco del tema (cerca con grep);
- chiedi all'utente di provare nel browser: tema scelto, pulsante, ricarica della pagina, finestra stretta.

**Passo 4 – commit.** Chiedi il sì, poi commit "Grafica: <scelta>" e push.

Chiudi con la riga "Prossimo comando: ...": `/sicurezza` se la grafica è stata applicata e approvata, altrimenti
riprendi dal passo in cui ti sei fermato.
