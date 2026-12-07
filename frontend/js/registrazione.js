// =====================================================================
// registrazione.js – pagina di registrazione (registrazione.html).
// =====================================================================

const modulo = document.getElementById('modulo-registrazione');
const messaggio = document.getElementById('messaggio');
const pulsante = document.getElementById('pulsante-registrati');

mostraMenu(null); // menu per chi non è collegato

// Invio del modulo: si chiama questa funzione al posto dell'invio classico.
async function registra(evento) {
  evento.preventDefault();

  const dati = {
    nome: modulo.nome.value.trim(),
    cognome: modulo.cognome.value.trim(),
    email: modulo.email.value.trim(),
    password: modulo.password.value,
  };

  // Controlli nel browser solo per comodità: quelli che contano li rifà l'API (400).
  if (dati.nome === '' || dati.cognome === '' || dati.email === '' || dati.password === '') {
    mostraMessaggio(messaggio, 'Compila tutti i campi.', 'errore');
    return;
  }
  if (dati.password.length < 8) {
    mostraMessaggio(messaggio, 'La password deve avere almeno 8 caratteri.', 'errore');
    return;
  }

  pulsante.disabled = true;
  mostraMessaggio(messaggio, 'Registrazione in corso...', 'info');

  try {
    // Il ruolo non si manda: lo decide il server (il DEFAULT della tabella utenti).
    await chiamaApi('/utenti/register', { metodo: 'POST', corpo: dati });
    location.href = 'login.html?registrato=1';
  } catch (errore) {
    // es. 409 "Email già registrata" oppure 400 "Email non valida"
    mostraMessaggio(messaggio, errore.message, 'errore');
    pulsante.disabled = false;
  }
}

modulo.addEventListener('submit', registra);
