// =====================================================================
// corsi.js – catalogo dei corsi, solo per il Referente (corsi.html).
// Filtri della traccia: categoria e attivo/non attivo. Pulsanti: Modifica (form),
// Disattiva (solo sui corsi attivi), Elimina (con conferma; l'API risponde 409
// se il corso ha assegnazioni collegate, e il messaggio si mostra nella pagina).
// =====================================================================

const messaggio = document.getElementById('messaggio');
const corpoTabella = document.getElementById('elenco-corsi');
const filtroCategoria = document.getElementById('filtro-categoria');
const filtroAttivo = document.getElementById('filtro-attivo');

// Una riga: tutti i campi del corso chiesti dalla traccia e i pulsanti permessi.
function creaRigaCorso(corso) {
  // La descrizione è facoltativa: se manca si mostra il trattino.
  let descrizione = '–';
  if (corso.descrizione !== null) {
    descrizione = corso.descrizione;
  }

  let obbligatorio = 'No';
  if (corso.obbligatorio === true) {
    obbligatorio = 'Sì';
  }

  let stato = 'Non attivo';
  if (corso.attivo === true) {
    stato = 'Attivo';
  }

  const azioni = document.createElement('div');
  azioni.className = 'azioni';

  // Modifica: lo stesso form del nuovo corso, con l'id nell'indirizzo.
  const modifica = document.createElement('a');
  modifica.className = 'pulsante pulsante-secondario';
  modifica.href = 'corso-form.html?id=' + corso.corso_id;
  modifica.textContent = 'Modifica';
  azioni.append(modifica);

  // Disattiva solo se il corso è attivo: un corso non attivo si riattiva dal form di modifica.
  if (corso.attivo === true) {
    const disattiva = creaPulsante('Disattiva', 'pulsante-secondario', disattivaCorso);
    disattiva.dataset.id = corso.corso_id;
    disattiva.dataset.titolo = corso.titolo;
    azioni.append(disattiva);
  }

  // Elimina sempre: dall'elenco non si sa se il corso ha assegnazioni, lo dice l'API (409).
  const elimina = creaPulsante('Elimina', 'pulsante-pericolo', eliminaCorso);
  elimina.dataset.id = corso.corso_id;
  elimina.dataset.titolo = corso.titolo;
  azioni.append(elimina);

  const riga = document.createElement('tr');
  riga.append(
    creaCella('Titolo', corso.titolo),
    creaCella('Descrizione', descrizione),
    creaCella('Categoria', corso.categoria),
    creaCella('Durata', corso.durata_ore + ' ore'),
    creaCella('Obbligatorio', obbligatorio),
    creaCella('Stato', creaEtichettaStato(stato)),
    creaCella('Azioni', azioni),
  );
  return riga;
}

// Legge i filtri, chiama l'API e ricostruisce la tabella. Restituisce i corsi ricevuti,
// oppure null se c'è stato un errore (il messaggio è già nella pagina).
async function caricaCorsi() {
  // Un filtro vuoto (es. attivo=) per l'API vale "nessun filtro".
  let percorso = '/corsi?categoria=' + encodeURIComponent(filtroCategoria.value);
  percorso = percorso + '&attivo=' + encodeURIComponent(filtroAttivo.value);

  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const corsi = await chiamaApi(percorso);

    corpoTabella.replaceChildren();
    for (const corso of corsi) {
      corpoTabella.append(creaRigaCorso(corso));
    }

    if (corsi.length === 0) {
      mostraMessaggio(messaggio, 'Nessun corso con questi filtri.', 'info');
    } else {
      mostraMessaggio(messaggio, '');
    }
    return corsi;
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
    return null;
  }
}

// Clic su "Disattiva": PUT .../disattiva. Le assegnazioni già fatte non cambiano;
// il corso non si potrà più usare per nuove assegnazioni. Si torna indietro dal form di modifica.
async function disattivaCorso(evento) {
  const pulsante = evento.currentTarget;
  pulsante.disabled = true; // niente doppio clic mentre aspetta la risposta
  try {
    await chiamaApi('/corsi/' + pulsante.dataset.id + '/disattiva', { metodo: 'PUT' });
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
    pulsante.disabled = false;
    return;
  }

  // Prima si ricarica la tabella, poi il messaggio (il caricamento lo cancellerebbe).
  const corsi = await caricaCorsi();
  if (corsi !== null) {
    mostraMessaggio(messaggio, 'Corso "' + pulsante.dataset.titolo + '" disattivato.', 'successo');
  }
}

// Clic su "Elimina": chiede conferma (non si torna indietro), poi DELETE.
// Se il corso ha assegnazioni l'API risponde 409 e il suo messaggio compare nella pagina.
async function eliminaCorso(evento) {
  const pulsante = evento.currentTarget;
  const confermato = confirm('Eliminare il corso "' + pulsante.dataset.titolo + '"?');
  if (!confermato) {
    return;
  }

  pulsante.disabled = true;
  try {
    await chiamaApi('/corsi/' + pulsante.dataset.id, { metodo: 'DELETE' });
  } catch (errore) {
    // 409: "Il corso ha assegnazioni collegate: non si può eliminare, si può solo disattivare".
    mostraMessaggio(messaggio, errore.message, 'errore');
    pulsante.disabled = false;
    return;
  }

  const corsi = await caricaCorsi();
  if (corsi !== null) {
    mostraMessaggio(messaggio, 'Corso "' + pulsante.dataset.titolo + '" eliminato.', 'successo');
  }
}

async function caricaPagina() {
  // Solo il Referente: senza login si va al login, il Dipendente torna alla sua dashboard.
  const utente = proteggiPagina('Referente');
  if (utente === null) {
    return;
  }

  // Primo caricamento senza filtri: arrivano tutti i corsi, e da questi si riempie
  // la tendina delle categorie (una volta sola). riempiCategorie è in menu.js.
  const corsi = await caricaCorsi();
  if (corsi !== null) {
    riempiCategorie(corsi, filtroCategoria);

    // Ritorno dal form (corso-form.js manda a corsi.html?salvato=1): la conferma.
    const parametri = new URLSearchParams(location.search);
    if (parametri.has('salvato')) {
      mostraMessaggio(messaggio, 'Corso salvato.', 'successo');
    }
  }

  // Poi ogni cambio di un filtro ricarica la tabella.
  filtroCategoria.addEventListener('change', caricaCorsi);
  filtroAttivo.addEventListener('change', caricaCorsi);
}

caricaPagina();
