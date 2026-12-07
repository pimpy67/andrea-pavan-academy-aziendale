// =====================================================================
// home.js – pagina protetta di esempio (home.html).
// Mostra lo schema di ogni pagina: proteggiPagina → chiamaApi → tabella con textContent.
// =====================================================================

const messaggio = document.getElementById('messaggio');
const corpoTabella = document.getElementById('dati-utente');

async function caricaPagina() {
  // 1. Login e ruolo: senza ruolo basta essere collegati.
  const utente = proteggiPagina();
  if (utente === null) {
    return; // la pagina sta già andando al login
  }

  document.getElementById('saluto').textContent = 'Ciao, ' + utente.nome;
  mostraMessaggio(messaggio, 'Caricamento...', 'info');

  try {
    // 2. Dati dall'API (il token lo aggiunge chiamaApi; sul 401 si torna al login).
    const io = await chiamaApi('/utenti/me');

    // 3. Tabella costruita con createElement e textContent, mai innerHTML con dati dell'API.
    const riga = document.createElement('tr');
    riga.append(
      creaCella('Nome', io.nome),
      creaCella('Cognome', io.cognome),
      creaCella('Email', io.email),
      creaCella('Ruolo', io.ruolo),
    );
    corpoTabella.replaceChildren(riga);
    mostraMessaggio(messaggio, '');
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
  }
}

caricaPagina();
