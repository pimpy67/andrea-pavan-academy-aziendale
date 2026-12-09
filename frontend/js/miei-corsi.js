// =====================================================================
// miei-corsi.js – i corsi assegnati al Dipendente collegato (miei-corsi.html).
// Filtri della traccia: stato, categoria, scadenza (entro una data). Pulsante "Completa"
// solo sulle assegnazioni Assegnate o Scadute.
// L'API restituisce solo le assegnazioni del Dipendente collegato: l'id lo prende dal token.
// =====================================================================

const messaggio = document.getElementById('messaggio');
const corpoTabella = document.getElementById('elenco-corsi');
const filtroStato = document.getElementById('filtro-stato');
const filtroCategoria = document.getElementById('filtro-categoria');
const filtroScadenzaEntro = document.getElementById('filtro-scadenza-entro');

// Le categorie della tendina: quelle presenti nelle assegnazioni del Dipendente, una volta sola
// e in ordine alfabetico (non c'è un endpoint per le categorie, decisione 3 dell'analisi).
// Si chiama solo al primo caricamento, senza filtri: altrimenti, scelta una categoria,
// le altre sparirebbero dalla tendina.
function riempiCategorie(assegnazioni) {
  const categorie = [];
  for (const assegnazione of assegnazioni) {
    if (!categorie.includes(assegnazione.categoria)) {
      categorie.push(assegnazione.categoria);
    }
  }
  categorie.sort();

  for (const categoria of categorie) {
    const opzione = document.createElement('option');
    opzione.value = categoria;
    opzione.textContent = categoria;
    filtroCategoria.append(opzione);
  }
}

// Una riga: tutti i campi dell'assegnazione chiesti dalla traccia, il link al dettaglio
// e "Completa" solo se l'azione è permessa (stato Assegnato o Scaduto).
function creaRigaCorso(assegnazione) {
  const azioni = document.createElement('div');
  azioni.className = 'azioni';

  const dettaglio = document.createElement('a');
  dettaglio.href = 'dettaglio-corso.html?id=' + assegnazione.assegnazione_id;
  dettaglio.textContent = 'Dettaglio';
  azioni.append(dettaglio);

  if (assegnazione.stato === 'Assegnato' || assegnazione.stato === 'Scaduto') {
    const completa = creaPulsante('Completa', 'pulsante-successo', completaAssegnazione);
    // Il pulsante si porta dietro id e titolo: li legge completaAssegnazione.
    completa.dataset.id = assegnazione.assegnazione_id;
    completa.dataset.titolo = assegnazione.titolo;
    azioni.append(completa);
  }

  const riga = document.createElement('tr');
  riga.append(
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
async function caricaCorsi() {
  // Solo i filtri scelti; encodeURIComponent protegge i caratteri speciali (spazi, &).
  let percorso = '/assegnazioni-corsi?stato=' + encodeURIComponent(filtroStato.value);
  percorso = percorso + '&categoria=' + encodeURIComponent(filtroCategoria.value);
  percorso = percorso + '&scadenza_entro=' + encodeURIComponent(filtroScadenzaEntro.value);
  // Un filtro vuoto (es. stato=) per l'API vale "nessun filtro".

  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const assegnazioni = await chiamaApi(percorso);

    corpoTabella.replaceChildren();
    for (const assegnazione of assegnazioni) {
      corpoTabella.append(creaRigaCorso(assegnazione));
    }

    if (assegnazioni.length === 0) {
      mostraMessaggio(messaggio, 'Nessun corso con questi filtri.', 'info');
    } else {
      mostraMessaggio(messaggio, '');
    }
    return assegnazioni;
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
    return null;
  }
}

// Clic su "Completa": chiede conferma (non si torna indietro), poi PUT .../completa.
// La data di completamento la mette il server (oggi).
async function completaAssegnazione(evento) {
  const pulsante = evento.currentTarget;
  const confermato = confirm('Segnare come completato il corso "' + pulsante.dataset.titolo + '"?');
  if (!confermato) {
    return;
  }

  pulsante.disabled = true; // niente doppio clic mentre aspetta la risposta
  try {
    await chiamaApi('/assegnazioni-corsi/' + pulsante.dataset.id + '/completa', { metodo: 'PUT' });
  } catch (errore) {
    // 409 (già completata, annullata, non ancora iniziata) o 403: il messaggio dell'API.
    mostraMessaggio(messaggio, errore.message, 'errore');
    pulsante.disabled = false;
    return;
  }

  // Prima si ricarica la tabella (il pulsante sparisce, lo stato diventa Completato),
  // poi si mostra la conferma, che il caricamento altrimenti cancellerebbe.
  const assegnazioni = await caricaCorsi();
  if (assegnazioni !== null) {
    mostraMessaggio(messaggio, 'Corso segnato come completato.', 'successo');
  }
}

async function caricaPagina() {
  // Solo il Dipendente: senza login si va al login, il Referente torna alla sua dashboard.
  const utente = proteggiPagina('Dipendente');
  if (utente === null) {
    return;
  }

  // Primo caricamento: i filtri sono tutti vuoti, quindi arrivano tutte le sue assegnazioni,
  // e da queste si riempie la tendina delle categorie (una volta sola).
  const assegnazioni = await caricaCorsi();
  if (assegnazioni !== null) {
    riempiCategorie(assegnazioni);
  }

  // Poi ogni cambio di un filtro ricarica la tabella.
  filtroStato.addEventListener('change', caricaCorsi);
  filtroCategoria.addEventListener('change', caricaCorsi);
  filtroScadenzaEntro.addEventListener('change', caricaCorsi);
}

caricaPagina();
