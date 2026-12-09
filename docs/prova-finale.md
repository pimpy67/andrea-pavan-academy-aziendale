# Prova finale – Academy aziendale (9/12/2026)

Checklist dei casi d'uso della traccia (`/consegna`, passo 1). Password di tutti gli utenti di prova: `Password123!`.

- **Parte 1:** i casi da provare **nel browser** (http://localhost:3000, con `npm run dev` acceso), da spuntare.
- **Parte 2:** quello che Claude ha già verificato **dal backend**, su un'istanza temporanea (`PORT=3001`, poi chiusa). I dati creati per la prova sono stati cancellati: di nuovo 6 utenti, 8 corsi, 18 assegnazioni.

Alcune prove del browser cambiano il database (sono segnate con ✎). Alla fine, per tornare ai dati di prova: `docker compose down -v`, poi `docker compose up -d`.

---

## Parte 1 – Da provare nel browser (22 casi)

### Accesso e menu

| # | Utente | Cosa fai | Cosa ti aspetti | Fatto |
|---|---|---|---|---|
| B1 | – | apri http://localhost:3000 | si apre il login, menu "Accedi" e "Registrati" | ☐ |
| B2 | Giulia, password sbagliata | Accedi | messaggio rosso "Credenziali non valide" | ☐ |
| B3 | – ✎ | Registrati con un'email nuova, poi con la stessa email | prima: torni al login con "Registrazione riuscita"; poi: "Email già registrata" | ☐ |
| B4 | – | apri a mano `miei-corsi.html` senza essere collegato | torni al login | ☐ |
| B5 | `dipendente.giulia@azienda.it` | Accedi | dashboard del Dipendente "Ciao, Giulia"; menu solo Dashboard e I miei corsi | ☐ |
| B6 | `referente.laura@azienda.it` | Accedi | dashboard del Referente con 6 collegamenti; menu Dashboard, Corsi, Assegnazioni, Dipendenti, Statistiche | ☐ |
| B7 | Giulia | apri a mano `corsi.html` e `statistiche.html` | torni alla tua dashboard | ☐ |
| B8 | Laura | apri a mano `miei-corsi.html` | torni alla dashboard del Referente | ☐ |
| B9 | chiunque | "Esci", poi il tasto Indietro del browser | torni al login (il token è stato tolto) | ☐ |

### Area dipendente (Giulia)

| # | Cosa fai | Cosa ti aspetti | Fatto |
|---|---|---|---|
| B10 | Dashboard | "Le mie scadenze": prima Excel avanzato (Scaduto, rosso), poi gli Assegnati in ordine di scadenza | ☐ |
| B11 | I miei corsi | 6 corsi con titolo, categoria, durata, assegnato il, scadenza, stato colorato, completato il ("–" se manca) | ☐ |
| B12 | filtri stato "Completato", poi categoria "Informatica", poi "Scadenza entro" 31/12/2026 | la tabella cambia subito; la tendina delle categorie non perde voci | ☐ |
| B13 | "Dettaglio" su Excel avanzato | descrizione, obbligatorio "No", stato Scaduto e il pulsante "Segna come completato" | ☐ |
| B14 | ✎ "Segna come completato" → OK | stato Completato, data di oggi, pulsante sparito, messaggio verde | ☐ |
| B15 | dettaglio di un corso Completato o Annullato | nessun pulsante | ☐ |
| B16 | apri a mano `dettaglio-corso.html?id=7` (è di Luca) | messaggio rosso "Puoi vedere solo le tue assegnazioni" | ☐ |

### Area referente (Laura)

| # | Cosa fai | Cosa ti aspetti | Fatto |
|---|---|---|---|
| B17 | Corsi: filtri categoria "Sicurezza", poi "Non attivi" | 2 corsi, poi solo "Posta elettronica…" (senza "Disattiva") | ☐ |
| B18 | ✎ Nuovo corso: prima con titolo di soli spazi, poi completo | prima "Titolo obbligatorio"; poi torni al catalogo con "Corso salvato." | ☐ |
| B19 | ✎ "Elimina" su "Sicurezza sul lavoro" → OK; poi "Disattiva" sul corso appena creato | 409 "Il corso ha assegnazioni collegate…"; il corso nuovo diventa "Non attivo" | ☐ |
| B20 | ✎ Assegnazioni → Nuova: tendina corsi (solo attivi); scadenza prima della data di assegnazione; poi Paolo + "Cybersecurity" con scadenza futura | il corso non attivo non c'è; messaggio di errore sulla scadenza; poi torni all'elenco con "Assegnazione salvata." | ☐ |
| B21 | ✎ Assegnazioni: i 4 filtri; "Modifica" e "Annulla" solo su Assegnato/Scaduto; Annulla → OK; Dipendenti → "Assegnazioni" di Giulia | tabella filtrata; riga Annullata senza pulsanti; filtro già su Giulia | ☐ |
| B22 | Statistiche: senza filtri, poi settembre 2026 + Sicurezza, poi Paolo | 7 righe (seed); una riga 3 / 2 / 66,67%; "Nessun dato con questi filtri." | ☐ |

**In più, su qualunque pagina:** stringi la finestra (telefono): le tabelle diventano schede, i form vanno su una colonna. Prova anche il pulsante del tema chiaro/scuro.

---

## Parte 2 – Verificato dal backend ✅ (47 controlli)

| Codice | Caso | Risultato |
|---|---|---|
| A1 | login con password sbagliata | ✅ 401 "Credenziali non valide" |
| A2 | login giusto (Giulia) | ✅ `/utenti/me` → Giulia, Dipendente |
| A3 | registrazione con `"ruolo":"Referente"` nel corpo | ✅ 201, creato Dipendente |
| A4 | registrazione con email già usata (maiuscole diverse) | ✅ 409 "Email già registrata" |
| A5 | password vuota | ✅ 400 |
| A6 | API riservata senza login | ✅ 401 |
| D1 | Giulia vede solo le sue assegnazioni | ✅ 6 righe, tutte sue |
| D2-D5 | filtri stato (Completato, Scaduto), categoria, scadenza entro | ✅ 2 righe, 1 (id 3), 2, 3 |
| D6 | campi della traccia nelle assegnazioni | ✅ titolo, categoria, durata, date, stato, completamento |
| D7 | dettaglio con descrizione e obbligatorio | ✅ Excel avanzato, Scaduto |
| D8 | dettaglio dell'assegnazione di un altro | ✅ 403 |
| D9 | `dipendente_id` di un altro nella query | ✅ ignorato: solo le sue |
| D10 | completare l'assegnazione di un altro | ✅ 403 |
| D11 | completare un'assegnazione già Completata | ✅ 409 |
| D12-D13 | catalogo e statistiche al Dipendente | ✅ 403 |
| D14 | Paolo completa una sua assegnazione | ✅ Completato, data di oggi messa dal server |
| R1-R2 | catalogo e filtri categoria + attivo | ✅ 8 corsi; 2 corsi |
| R3 | nuovo corso | ✅ 201 |
| R4 | titolo vuoto, categoria vuota, durata 0 | ✅ 400 con il messaggio giusto |
| R5 | modifica corso | ✅ 200 |
| R6 | eliminare un corso con assegnazioni | ✅ 409 |
| R7 | tutte le assegnazioni, con il dipendente | ✅ 18 righe |
| R8 | 4 filtri insieme (dipendente, corso, categoria, stato) | ✅ 1 riga (la 9) |
| R9 | elenco dei dipendenti senza hash | ✅ (5 righe durante la prova: i 4 del seed più l'utente registrato in A3, poi cancellato) |
| R10 | nuova assegnazione a Paolo, data di assegnazione vuota | ✅ 201, data di oggi, stato Assegnato |
| R11 | scadenza prima dell'assegnazione | ✅ 400 |
| R12 | assegnazione di un corso non attivo | ✅ 409 "Il corso non è attivo" |
| R13 | assegnazione senza corso / senza dipendente | ✅ 400 |
| R14 | modifica assegnazione | ✅ 200 |
| R15 | annulla assegnazione | ✅ 200, Annullato |
| R16 | modificare un'assegnazione Annullata | ✅ 409 |
| R17 | il Referente prova a completare | ✅ 403 |
| R18 | annullare un'assegnazione Completata | ✅ 409 |
| R19-R20 | disattiva corso, poi nuova assegnazione con quel corso | ✅ 200; 409 |
| R21 | eliminare un corso che ha assegnazioni (anche annullate) | ✅ 409 |
| S1 | statistiche settembre 2026 + Sicurezza | ✅ 3 / 2 / 66.67 |
| S2 | statistiche per dipendente | ✅ 5 righe per Giulia |
| S3 | mese non valido | ✅ 400 |

Altre verifiche già fatte in `/sicurezza` (`docs/controllo-sicurezza.md`): token falso, `alg: none`, firmato con un altro segreto, scaduto → 401; SQL injection nell'id e nella categoria senza effetto; nessun token, password o hash nel log.
