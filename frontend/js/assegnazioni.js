// =====================================================================
// assegnazioni.js – tutte le assegnazioni, solo per il Referente (assegnazioni.html).
// Filtri della traccia: dipendente, corso, categoria, stato. Pulsanti Modifica (form)
// e Annulla (con conferma) solo sulle assegnazioni Assegnate o Scadute.
// =====================================================================

const messaggio = document.getElementById('messaggio');
const corpoTabella = document.getElementById('elenco-assegnazioni');
const filtroDipendente = document.getElementById('filtro-dipendente');
const filtroCorso = document.getElementById('filtro-corso');
const filtroCategoria = document.getElementById('filtro-categoria');
const filtroStato = document.getElementById('filtro-stato');

// Una riga: il dipendente, tutti i campi dell'assegnazione chiesti dalla traccia
// e i pulsanti permessi (Modifica e Annulla solo da Assegnato o Scaduto).
function creaRigaAssegnazione(assegnazione) {
  const azioni = document.createElement('div');
  azioni.className = 'azioni';

  if (assegnazione.stato === 'Assegnato' || assegnazione.stato === 'Scaduto') {
    // Modifica: lo stesso form della nuova assegnazione, con l'id nell'indirizzo.
    const modifica = document.createElement('a');
    modifica.className = 'pulsante pulsante-secondario';
    modifica.href = 'assegnazione-form.html?id=' + assegnazione.assegnazione_id;
    modifica.textContent = 'Modifica';
    azioni.append(modifica);

    const annulla = creaPulsante('Annulla', 'pulsante-pericolo', annullaAssegnazione);
    // Il pulsante si porta dietro id, corso e dipendente: li legge annullaAssegnazione.
    annulla.dataset.id = assegnazione.assegnazione_id;
    annulla.dataset.titolo = assegnazione.titolo;
    annulla.dataset.dipendente = assegnazione.nome + ' ' + assegnazione.cognome;
    azioni.append(annulla);
  }

  const riga = document.createElement('tr');
  riga.append(
    creaCella('Dipendente', assegnazione.nome + ' ' + assegnazione.cognome),
    creaCella('Corso', assegnazione.titolo),
    creaCella('Categoria', assegnazione.categoria),
    creaCella('Durata', assegnazione.durata_ore + ' ore'),
    creaCella('Assegnato il', formattaData(assegnazione.data_assegnazione)),
    creaCella('Scadenza', formattaData(assegnazione.data_scadenza)),
    creaCella('Stato', creaEtichettaStato(assegnazione.stato)),
    creaCella('Completato il', dataOppureTrattino(assegnazione.data_completamento)),
    creaCella('Azioni', azioni),
  );
  return riga;
}

// Legge i filtri, chiama l'API e ricostruisce la tabella. Restituisce le assegnazioni ricevute,
// oppure null se c'è stato un errore (il messaggio è già nella pagina).
async function caricaAssegnazioni() {
  // Un filtro vuoto (es. stato=) per l'API vale "nessun filtro".
  let percorso = '/assegnazioni-corsi?dipendente_id=' + encodeURIComponent(filtroDipendente.value);
  percorso = percorso + '&corso_id=' + encodeURIComponent(filtroCorso.value);
  percorso = percorso + '&categoria=' + encodeURIComponent(filtroCategoria.value);
  percorso = percorso + '&stato=' + encodeURIComponent(filtroStato.value);

  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const assegnazioni = await chiamaApi(percorso);

    corpoTabella.replaceChildren();
    for (const assegnazione of assegnazioni) {
      corpoTabella.append(creaRigaAssegnazione(assegnazione));
    }

    if (assegnazioni.length === 0) {
      mostraMessaggio(messaggio, 'Nessuna assegnazione con questi filtri.', 'info');
    } else {
      mostraMessaggio(messaggio, '');
    }
    return assegnazioni;
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
    return null;
  }
}

// Clic su "Annulla": chiede conferma (non si torna indietro), poi PUT .../annulla.
// Se nel frattempo è stata completata o annullata, l'API risponde 409 con il suo messaggio.
async function annullaAssegnazione(evento) {
  const pulsante = evento.currentTarget;
  const testo = 'Annullare il corso "' + pulsante.dataset.titolo + '" assegnato a ' + pulsante.dataset.dipendente + '?';
  const confermato = confirm(testo);
  if (!confermato) {
    return;
  }

  pulsante.disabled = true; // niente doppio clic mentre aspetta la risposta
  try {
    await chiamaApi('/assegnazioni-corsi/' + pulsante.dataset.id + '/annulla', { metodo: 'PUT' });
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
    pulsante.disabled = false;
    return;
  }

  // Prima si ricarica la tabella, poi il messaggio (il caricamento lo cancellerebbe).
  const assegnazioni = await caricaAssegnazioni();
  if (assegnazioni !== null) {
    mostraMessaggio(messaggio, 'Assegnazione annullata.', 'successo');
  }
}

async function caricaPagina() {
  // Solo il Referente: senza login si va al login, il Dipendente torna alla sua dashboard.
  const utente = proteggiPagina('Referente');
  if (utente === null) {
    return;
  }

  // Prima le tendine dei filtri: dipendenti, corsi e (dai corsi) categorie.
  // Le funzioni riempi... sono in menu.js.
  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const dipendenti = await chiamaApi('/utenti/dipendenti');
    const corsi = await chiamaApi('/corsi');
    riempiDipendenti(dipendenti, filtroDipendente);
    riempiCorsi(corsi, filtroCorso);
    riempiCategorie(corsi, filtroCategoria);
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
    return;
  }

  // Dalla pagina Dipendenti si arriva con assegnazioni.html?dipendente_id=3:
  // il filtro dipendente parte già scelto.
  const parametri = new URLSearchParams(location.search);
  if (parametri.has('dipendente_id')) {
    filtroDipendente.value = parametri.get('dipendente_id');
    // Un id che non è nella tendina non sceglie nessuna opzione (selectedIndex = -1): si torna a "Tutti".
    if (filtroDipendente.selectedIndex === -1) {
      filtroDipendente.value = '';
    }
  }

  const assegnazioni = await caricaAssegnazioni();

  // Ritorno dal form (assegnazione-form.js manda a assegnazioni.html?salvato=1): la conferma.
  if (assegnazioni !== null && parametri.has('salvato')) {
    mostraMessaggio(messaggio, 'Assegnazione salvata.', 'successo');
  }

  // Ogni cambio di un filtro ricarica la tabella.
  filtroDipendente.addEventListener('change', caricaAssegnazioni);
  filtroCorso.addEventListener('change', caricaAssegnazioni);
  filtroCategoria.addEventListener('change', caricaAssegnazioni);
  filtroStato.addEventListener('change', caricaAssegnazioni);
}

caricaPagina();
