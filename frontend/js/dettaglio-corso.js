// =====================================================================
// dettaglio-corso.js – il dettaglio di un corso assegnato (dettaglio-corso.html?id=4).
// Mostra tutti i dati dell'assegnazione e del corso (anche descrizione e obbligatorio)
// e "Segna come completato" solo se lo stato è Assegnato o Scaduto.
// L'API controlla che l'assegnazione sia del Dipendente collegato (altrimenti 403).
// =====================================================================

const messaggio = document.getElementById('messaggio');
const titoloCorso = document.getElementById('titolo-corso');
const schedaCorso = document.getElementById('scheda-corso');
const azioniCorso = document.getElementById('azioni-corso');

// L'id dell'assegnazione arriva dall'indirizzo: dettaglio-corso.html?id=4 → '4'.
// Se manca, get restituisce null: lo si manda così all'API, che risponde 400 "Id non valido".
const parametri = new URLSearchParams(location.search);
const idAssegnazione = parametri.get('id');

// Aggiunge alla scheda una coppia: <dt>etichetta</dt><dd>valore</dd>.
// Il valore va con textContent: arriva dall'API e non deve mai essere letto come HTML.
function aggiungiDato(etichetta, valore) {
  const nome = document.createElement('dt');
  nome.textContent = etichetta;

  const dato = document.createElement('dd');
  if (typeof valore === 'string') {
    dato.textContent = valore;
  } else {
    dato.append(valore); // un elemento già costruito (l'etichetta colorata dello stato)
  }

  schedaCorso.append(nome, dato);
}

// Riempie titolo, scheda e pulsante con i dati di un'assegnazione.
function mostraAssegnazione(assegnazione) {
  titoloCorso.textContent = assegnazione.titolo;
  schedaCorso.replaceChildren();
  azioniCorso.replaceChildren();

  // La descrizione è facoltativa: se manca si mostra il trattino.
  let descrizione = '–';
  if (assegnazione.descrizione !== null) {
    descrizione = assegnazione.descrizione;
  }

  let obbligatorio = 'No';
  if (assegnazione.obbligatorio === true) {
    obbligatorio = 'Sì';
  }

  aggiungiDato('Descrizione', descrizione);
  aggiungiDato('Categoria', assegnazione.categoria);
  aggiungiDato('Durata', assegnazione.durata_ore + ' ore');
  aggiungiDato('Obbligatorio', obbligatorio);
  aggiungiDato('Assegnato il', formattaData(assegnazione.data_assegnazione));
  aggiungiDato('Scadenza', formattaData(assegnazione.data_scadenza));
  aggiungiDato('Stato', creaEtichettaStato(assegnazione.stato));
  aggiungiDato('Completato il', dataOppureTrattino(assegnazione.data_completamento));

  // Il pulsante c'è solo se l'azione è permessa: da Completato o Annullato non si completa.
  if (assegnazione.stato === 'Assegnato' || assegnazione.stato === 'Scaduto') {
    const completa = creaPulsante('Segna come completato', 'pulsante-successo', alClicCompleta);
    // Il pulsante si porta dietro id e titolo: li legge completaAssegnazione (js/completa.js).
    completa.dataset.id = assegnazione.assegnazione_id;
    completa.dataset.titolo = assegnazione.titolo;
    azioniCorso.append(completa);
  }
}

// Chiede il dettaglio all'API e lo mostra. Restituisce l'assegnazione,
// oppure null se c'è stato un errore (il messaggio è già nella pagina).
async function caricaAssegnazione() {
  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const assegnazione = await chiamaApi('/assegnazioni-corsi/' + encodeURIComponent(idAssegnazione));
    mostraAssegnazione(assegnazione);
    mostraMessaggio(messaggio, '');
    return assegnazione;
  } catch (errore) {
    // 400 (id sbagliato), 404 (non esiste), 403 (è di un altro dipendente): il messaggio dell'API.
    mostraMessaggio(messaggio, errore.message, 'errore');
    return null;
  }
}

// Clic su "Segna come completato": il lavoro lo fa completaAssegnazione (js/completa.js);
// qui si dice solo che, dopo, va ricaricato il dettaglio (nuovo stato e data di completamento).
function alClicCompleta(evento) {
  completaAssegnazione(evento.currentTarget, caricaAssegnazione);
}

async function caricaPagina() {
  // Solo il Dipendente: senza login si va al login, il Referente torna alla sua dashboard.
  const utente = proteggiPagina('Dipendente');
  if (utente === null) {
    return;
  }
  await caricaAssegnazione();
}

caricaPagina();
