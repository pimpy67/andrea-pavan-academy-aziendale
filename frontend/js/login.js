// =====================================================================
// login.js – pagina di accesso (login.html, anche pagina iniziale "/").
// =====================================================================

const modulo = document.getElementById('modulo-login');
const messaggio = document.getElementById('messaggio');
const pulsante = document.getElementById('pulsante-accedi');

// Chi è già collegato va direttamente alla sua dashboard.
// (Se il token nel frattempo è scaduto, la dashboard riceve 401 e lo riporta qui.)
const giaCollegato = leggiUtente();
if (leggiToken() !== null && giaCollegato !== null) {
  location.replace(paginaIniziale(giaCollegato.ruolo));
}

mostraMenu(null); // menu per chi non è collegato: Accedi, Registrati

// Messaggi passati da altre pagine nell'indirizzo: login.html?scaduta=1 oppure ?registrato=1
const parametri = new URLSearchParams(location.search);
if (parametri.has('scaduta')) {
  mostraMessaggio(messaggio, 'La sessione è scaduta: accedi di nuovo.', 'info');
} else if (parametri.has('registrato')) {
  mostraMessaggio(messaggio, 'Registrazione riuscita: ora puoi accedere.', 'successo');
}

// Invio del modulo: si chiama questa funzione al posto dell'invio classico.
async function accedi(evento) {
  evento.preventDefault(); // niente invio classico del modulo: lo fa fetch

  const email = modulo.email.value.trim();
  const password = modulo.password.value;
  if (email === '' || password === '') {
    mostraMessaggio(messaggio, 'Inserisci email e password.', 'errore');
    return;
  }

  pulsante.disabled = true; // evita doppi clic mentre si aspetta
  mostraMessaggio(messaggio, 'Accesso in corso...', 'info');

  try {
    // 1. Login: l'API risponde { token, utente: { id, email, ruolo } }
    const risposta = await chiamaApi('/utenti/login', {
      metodo: 'POST',
      corpo: { email: email, password: password },
    });
    salvaToken(risposta.token);

    // 2. Dati completi dell'utente (serve nome e cognome per il menu)
    const utente = await chiamaApi('/utenti/me');
    salvaUtente(utente);

    // 3. La dashboard del suo ruolo
    location.href = paginaIniziale(utente.ruolo);
  } catch (errore) {
    cancellaSessione();
    mostraMessaggio(messaggio, errore.message, 'errore'); // es. "Credenziali non valide"
    pulsante.disabled = false;
  }
}

modulo.addEventListener('submit', accedi);
