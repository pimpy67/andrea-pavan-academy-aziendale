// =====================================================================
// dashboard-dipendente.js – dashboard del Dipendente (dashboard-dipendente.html).
// "Le mie scadenze": i corsi ancora da fare, prima gli Scaduti e poi gli Assegnati,
// ognuno già in ordine di scadenza (l'API ordina per data_scadenza crescente).
// =====================================================================

const messaggio = document.getElementById('messaggio');
const corpoTabella = document.getElementById('elenco-scadenze');

// Una riga della tabella: tutti i campi dell'assegnazione chiesti dalla traccia,
// più il collegamento al dettaglio. Tutto con textContent (creaCella), mai innerHTML.
function creaRigaScadenza(assegnazione) {
  const dettaglio = document.createElement('a');
  dettaglio.href = 'dettaglio-corso.html?id=' + assegnazione.assegnazione_id;
  dettaglio.textContent = 'Dettaglio';

  const riga = document.createElement('tr');
  riga.append(
    creaCella('Corso', assegnazione.titolo),
    creaCella('Categoria', assegnazione.categoria),
    creaCella('Durata', assegnazione.durata_ore + ' ore'),
    creaCella('Assegnato il', formattaData(assegnazione.data_assegnazione)),
    creaCella('Scadenza', formattaData(assegnazione.data_scadenza)),
    creaCella('Stato', creaEtichettaStato(assegnazione.stato)),
    creaCella('Completato il', dataOppureTrattino(assegnazione.data_completamento)),
    creaCella('', dettaglio),
  );
  return riga;
}

async function caricaPagina() {
  // 1. Solo il Dipendente: senza login si va al login, il Referente torna alla sua dashboard.
  const utente = proteggiPagina('Dipendente');
  if (utente === null) {
    return; // la pagina sta già cambiando
  }

  document.getElementById('saluto').textContent = 'Ciao, ' + utente.nome;
  mostraMessaggio(messaggio, 'Caricamento...', 'info');

  try {
    // 2. Due chiamate, una per stato: l'API restituisce solo le assegnazioni del Dipendente
    //    collegato (l'id lo prende dal token), già ordinate per scadenza.
    const scadute = await chiamaApi('/assegnazioni-corsi?stato=Scaduto');
    const assegnate = await chiamaApi('/assegnazioni-corsi?stato=Assegnato');

    // 3. Prima le scadute, poi le altre: sono le più urgenti.
    const daFare = [];
    for (const assegnazione of scadute) {
      daFare.push(assegnazione);
    }
    for (const assegnazione of assegnate) {
      daFare.push(assegnazione);
    }

    corpoTabella.replaceChildren();
    for (const assegnazione of daFare) {
      corpoTabella.append(creaRigaScadenza(assegnazione));
    }

    if (daFare.length === 0) {
      mostraMessaggio(messaggio, 'Non hai corsi da completare.', 'info');
    } else {
      mostraMessaggio(messaggio, '');
    }
  } catch (errore) {
    // Il messaggio "errore" dell'API (es. 403) arriva qui da chiamaApi.
    mostraMessaggio(messaggio, errore.message, 'errore');
  }
}

caricaPagina();
