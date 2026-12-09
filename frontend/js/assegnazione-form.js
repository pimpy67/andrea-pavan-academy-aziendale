// =====================================================================
// assegnazione-form.js – nuova assegnazione o modifica, solo Referente (assegnazione-form.html).
// assegnazione-form.html       → form vuoto, Salva fa POST /api/assegnazioni-corsi
// assegnazione-form.html?id=9  → form riempito con GET /api/assegnazioni-corsi/9, Salva fa PUT
// Dopo il salvataggio si torna all'elenco: assegnazioni.html?salvato=1 mostra la conferma.
// =====================================================================

const modulo = document.getElementById('modulo-assegnazione');
const messaggio = document.getElementById('messaggio');
const pulsante = document.getElementById('pulsante-salva');
const titoloForm = document.getElementById('titolo-form');

// L'id dell'assegnazione arriva dall'indirizzo (?id=9). Se manca, get restituisce null: è nuova.
const parametri = new URLSearchParams(location.search);
const idAssegnazione = parametri.get('id');

// La tendina dei corsi ha solo i corsi attivi. In modifica, se il corso dell'assegnazione
// nel frattempo è stato disattivato (es. assegnazione 9, corso 7), non ci sarebbe: la tendina
// resterebbe su "Scegli il corso…" e salvando si cambierebbe il corso per sbaglio.
// Allora lo si aggiunge, solo lui, con "(non attivo)" nel testo. Il PUT lo accetta (decisione 15).
function aggiungiCorsoNonAttivo(assegnazione) {
  let ePresente = false;
  for (const opzione of modulo.corso_id.options) {
    // option.value è sempre un testo: si confronta con l'id trasformato in testo.
    if (opzione.value === String(assegnazione.corso_id)) {
      ePresente = true;
    }
  }
  if (ePresente) {
    return; // il corso è attivo: è già nella tendina
  }

  const opzione = document.createElement('option');
  opzione.value = assegnazione.corso_id;
  opzione.textContent = assegnazione.titolo + ' (non attivo)';
  modulo.corso_id.append(opzione);
}

// Solo in modifica: chiede l'assegnazione all'API e mette i suoi valori nei campi.
async function caricaAssegnazione() {
  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const assegnazione = await chiamaApi('/assegnazioni-corsi/' + encodeURIComponent(idAssegnazione));

    // Come nell'API: si modificano solo le assegnazioni Assegnate o Scadute (altrimenti 409).
    if (assegnazione.stato !== 'Assegnato' && assegnazione.stato !== 'Scaduto') {
      mostraMessaggio(messaggio, 'Questa assegnazione è ' + assegnazione.stato +
        ': si possono modificare solo le assegnazioni Assegnate o Scadute.', 'errore');
      modulo.hidden = true;
      return;
    }

    modulo.dipendente_id.value = assegnazione.dipendente_id;
    aggiungiCorsoNonAttivo(assegnazione); // prima l'opzione, poi la scelta
    modulo.corso_id.value = assegnazione.corso_id;
    modulo.data_assegnazione.value = assegnazione.data_assegnazione; // già 'AAAA-MM-GG'
    modulo.data_scadenza.value = assegnazione.data_scadenza;

    mostraMessaggio(messaggio, '');
  } catch (errore) {
    // 400 "Id non valido" o 404 "Assegnazione non trovata": il form non serve, lo si nasconde.
    mostraMessaggio(messaggio, errore.message, 'errore');
    modulo.hidden = true;
  }
}

// Invio del form: al posto dell'invio classico si chiama l'API (POST per la nuova, PUT per la modifica).
async function salvaAssegnazione(evento) {
  evento.preventDefault();

  // I nomi sono quelli che l'API si aspetta. Gli id vanno mandati come numeri (Number):
  // l'API vuole interi JSON. Una data di assegnazione vuota, nel nuovo, per l'API vale oggi.
  const dati = {
    dipendente_id: Number(modulo.dipendente_id.value),
    corso_id: Number(modulo.corso_id.value),
    data_assegnazione: modulo.data_assegnazione.value,
    data_scadenza: modulo.data_scadenza.value,
  };

  let metodo = 'POST';
  let percorso = '/assegnazioni-corsi';
  if (idAssegnazione !== null) {
    metodo = 'PUT';
    percorso = '/assegnazioni-corsi/' + encodeURIComponent(idAssegnazione);
  }

  pulsante.disabled = true; // niente doppio clic: si creerebbero due assegnazioni
  mostraMessaggio(messaggio, 'Salvataggio in corso...', 'info');
  try {
    await chiamaApi(percorso, { metodo: metodo, corpo: dati });
    location.href = 'assegnazioni.html?salvato=1';
  } catch (errore) {
    // es. 400 "La data di scadenza non può essere precedente alla data di assegnazione",
    // 409 "Il corso non è attivo", 409 (in modifica) se nel frattempo è stata completata.
    mostraMessaggio(messaggio, errore.message, 'errore');
    pulsante.disabled = false;
  }
}

async function caricaPagina() {
  // Solo il Referente: senza login si va al login, il Dipendente torna alla sua dashboard.
  const utente = proteggiPagina('Referente');
  if (utente === null) {
    return;
  }

  // Prima le tendine: tutti i dipendenti e solo i corsi attivi (riempi... sono in menu.js).
  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const dipendenti = await chiamaApi('/utenti/dipendenti');
    const corsi = await chiamaApi('/corsi?attivo=true');
    riempiDipendenti(dipendenti, modulo.dipendente_id);
    riempiCorsi(corsi, modulo.corso_id);
    mostraMessaggio(messaggio, '');
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
    modulo.hidden = true;
    return;
  }

  modulo.addEventListener('submit', salvaAssegnazione);

  // Poi, in modifica, i valori dell'assegnazione (le tendine devono essere già piene).
  if (idAssegnazione !== null) {
    titoloForm.textContent = 'Modifica assegnazione';
    modulo.data_assegnazione.required = true; // nella modifica l'API la vuole sempre
    await caricaAssegnazione();
  }
}

caricaPagina();
