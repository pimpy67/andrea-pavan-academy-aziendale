// =====================================================================
// dipendenti.js – elenco dei dipendenti, solo per il Referente (dipendenti.html).
// L'API restituisce solo gli utenti con ruolo Dipendente, in ordine di cognome e nome.
// Da ogni riga si aprono le assegnazioni di quel dipendente.
// =====================================================================

const messaggio = document.getElementById('messaggio');
const corpoTabella = document.getElementById('elenco-dipendenti');

// Una riga: nome, cognome, email e il collegamento alle sue assegnazioni.
function creaRigaDipendente(dipendente) {
  // assegnazioni.html legge dipendente_id dall'indirizzo e sceglie già il filtro.
  const assegnazioni = document.createElement('a');
  assegnazioni.className = 'pulsante pulsante-secondario';
  assegnazioni.href = 'assegnazioni.html?dipendente_id=' + dipendente.id;
  assegnazioni.textContent = 'Assegnazioni';

  const riga = document.createElement('tr');
  riga.append(
    creaCella('Nome', dipendente.nome),
    creaCella('Cognome', dipendente.cognome),
    creaCella('Email', dipendente.email),
    creaCella('Azioni', assegnazioni),
  );
  return riga;
}

async function caricaPagina() {
  // Solo il Referente: senza login si va al login, il Dipendente torna alla sua dashboard.
  const utente = proteggiPagina('Referente');
  if (utente === null) {
    return;
  }

  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const dipendenti = await chiamaApi('/utenti/dipendenti');

    corpoTabella.replaceChildren();
    for (const dipendente of dipendenti) {
      corpoTabella.append(creaRigaDipendente(dipendente));
    }

    if (dipendenti.length === 0) {
      mostraMessaggio(messaggio, 'Nessun dipendente.', 'info');
    } else {
      mostraMessaggio(messaggio, '');
    }
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
  }
}

caricaPagina();
