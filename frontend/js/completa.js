// =====================================================================
// completa.js – "segna come completato", comune a miei-corsi.html e dettaglio-corso.html.
// Va caricato dopo api.js e menu.js e prima del js della pagina.
// Ogni pagina ha il suo gestore del clic (alClicCompleta), che chiama completaAssegnazione
// passandole il pulsante cliccato e la funzione che ricarica i dati di quella pagina.
// =====================================================================

// pulsante: il pulsante cliccato; nel dataset ha id e titolo dell'assegnazione
//   (data-id e data-titolo, messi dalla pagina quando lo crea).
// ricarica: la funzione della pagina da chiamare dopo il completamento (caricaCorsi in miei-corsi,
//   caricaAssegnazione nel dettaglio). Restituisce i dati caricati, oppure null se c'è stato un errore.
// Chiede conferma (non si torna indietro), poi PUT .../completa: la data di completamento
// la mette il server (oggi).
async function completaAssegnazione(pulsante, ricarica) {
  // Ogni pagina ha <p id="messaggio">: lì vanno gli errori e la conferma.
  const messaggio = document.getElementById('messaggio');

  const confermato = confirm('Segnare come completato il corso "' + pulsante.dataset.titolo + '"?');
  if (!confermato) {
    return;
  }

  pulsante.disabled = true; // niente doppio clic mentre aspetta la risposta
  try {
    await chiamaApi('/assegnazioni-corsi/' + pulsante.dataset.id + '/completa', { metodo: 'PUT' });
  } catch (errore) {
    // 409 (già completata, annullata, non ancora iniziata), 403 o 404: il messaggio dell'API.
    mostraMessaggio(messaggio, errore.message, 'errore');
    pulsante.disabled = false;
    return;
  }

  // Prima si ricaricano i dati (il pulsante sparisce, lo stato diventa Completato),
  // poi si mostra la conferma, che il caricamento altrimenti cancellerebbe.
  const dati = await ricarica();
  if (dati !== null) {
    mostraMessaggio(messaggio, 'Corso segnato come completato.', 'successo');
  }
}
