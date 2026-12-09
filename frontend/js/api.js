// =====================================================================
// api.js – funzioni comuni per parlare con l'API e ricordare chi è collegato.
// Va caricato per primo in ogni pagina: <script src="js/api.js"></script>
// =====================================================================

// Nomi delle due voci salvate nel localStorage del browser.
const CHIAVE_TOKEN = 'token';
const CHIAVE_UTENTE = 'utente';

// ---------------------------------------------------------------------
// Sessione: token e utente collegato (localStorage)
// ---------------------------------------------------------------------

// localStorage conserva dei testi anche chiudendo il browser, finché non li cancelliamo.
function salvaToken(token) {
  localStorage.setItem(CHIAVE_TOKEN, token);
}

// Restituisce il token, oppure null se non c'è (nessuno collegato).
function leggiToken() {
  return localStorage.getItem(CHIAVE_TOKEN);
}

// L'utente è un oggetto: si salva come testo JSON e si rilegge con JSON.parse.
function salvaUtente(utente) {
  localStorage.setItem(CHIAVE_UTENTE, JSON.stringify(utente));
}

// Restituisce l'utente { id, nome, cognome, email, ruolo }, oppure null.
function leggiUtente() {
  const testo = localStorage.getItem(CHIAVE_UTENTE);
  if (testo === null) {
    return null; // nessuno collegato
  }
  try {
    return JSON.parse(testo);
  } catch (errore) {
    return null; // testo rovinato: come se non ci fosse nessuno collegato
  }
}

// Al logout e quando il token non è più valido (401).
function cancellaSessione() {
  localStorage.removeItem(CHIAVE_TOKEN);
  localStorage.removeItem(CHIAVE_UTENTE);
}

// ---------------------------------------------------------------------
// Chiamata all'API
// ---------------------------------------------------------------------

// Chiama l'API e restituisce il JSON della risposta (null per il 204 senza corpo).
// percorso: la parte dopo /api, es. '/categorie' o '/richieste/1'.
// opzioni (facoltativo): un oggetto con metodo ('GET' se manca) e corpo (i dati da mandare).
// Esempi:
//   const io = await chiamaApi('/utenti/me');
//   await chiamaApi('/utenti/register', { metodo: 'POST', corpo: dati });
// Se l'API risponde con un errore, lancia un Error con il messaggio "errore" dell'API:
// la pagina lo cattura con try/catch e lo mostra all'utente.
async function chiamaApi(percorso, opzioni) {
  // Valori predefiniti: GET e nessun corpo.
  let metodo = 'GET';
  let corpo = undefined;
  if (opzioni !== undefined) {
    if (opzioni.metodo !== undefined) {
      metodo = opzioni.metodo;
    }
    corpo = opzioni.corpo;
  }

  const intestazioni = { Accept: 'application/json' };

  // Il token va nell'header Authorization: è così che l'API sa chi sta chiamando.
  const token = leggiToken();
  if (token !== null) {
    intestazioni.Authorization = 'Bearer ' + token;
  }

  // La richiesta per fetch: il corpo c'è solo se lo abbiamo.
  const richiesta = {
    method: metodo,
    headers: intestazioni,
  };

  // Il corpo viaggia come testo JSON, e l'header Content-Type lo dice al server.
  if (corpo !== undefined) {
    intestazioni['Content-Type'] = 'application/json';
    richiesta.body = JSON.stringify(corpo);
  }

  let risposta;
  try {
    risposta = await fetch('/api' + percorso, richiesta);
  } catch (errore) {
    // fetch fallisce solo se il server non risponde proprio (spento, rete assente).
    throw new Error('Impossibile contattare il server');
  }

  // 401 con un token: il token è scaduto o non valido → si torna al login.
  // Senza token (es. password sbagliata nel login) il 401 è un errore normale da mostrare.
  if (risposta.status === 401 && token !== null) {
    cancellaSessione();
    location.href = 'login.html?scaduta=1';
    throw new Error('Sessione scaduta: accedi di nuovo');
  }

  // 204 No Content (es. DELETE riuscita): non c'è nessun JSON da leggere.
  if (risposta.status === 204) {
    return null;
  }

  let dati = null;
  try {
    dati = await risposta.json();
  } catch (errore) {
    dati = null; // risposta senza JSON
  }

  // risposta.ok è vero per i codici da 200 a 299.
  if (risposta.ok === false) {
    // Il messaggio dell'API, se c'è: { "errore": "..." }. Altrimenti solo il codice.
    let testoErrore = 'Errore ' + risposta.status;
    if (dati !== null && dati.errore !== undefined) {
      testoErrore = dati.errore;
    }
    throw new Error(testoErrore);
  }
  return dati;
}

// ---------------------------------------------------------------------
// Date
// ---------------------------------------------------------------------

// L'API usa 'AAAA-MM-GG' (es. '2026-10-29'); le pagine mostrano 'GG/MM/AAAA' (29/10/2026).
// Accetta anche data e ora ('2026-10-20T08:30:00.000Z'): tiene solo la data.
// Per data e ora si usa toLocaleDateString, che mostra il giorno secondo l'ora italiana.
function formattaData(testo) {
  if (testo === null || testo === undefined || testo === '') {
    return '';
  }
  // Solo la data: quattro cifre, trattino, due cifre, trattino, due cifre.
  if (/^\d{4}-\d{2}-\d{2}$/.test(testo)) {
    const parti = testo.split('-'); // [ '2026', '10', '29' ]
    const anno = parti[0];
    const mese = parti[1];
    const giorno = parti[2];
    return giorno + '/' + mese + '/' + anno;
  }
  const data = new Date(testo);
  return data.toLocaleDateString('it-IT', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// Per le date facoltative (es. la data di completamento): la data formattata, oppure '–' se manca,
// così nella tabella la cella non resta vuota e si capisce che il dato non c'è.
function dataOppureTrattino(testo) {
  const data = formattaData(testo);
  if (data === '') {
    return '–';
  }
  return data;
}

// Periodo da una data a un'altra: '29/10/2026 – 03/11/2026', oppure una data sola se dura un giorno.
function formattaPeriodo(inizio, fine) {
  if (inizio === fine) {
    return formattaData(inizio);
  }
  return formattaData(inizio) + ' – ' + formattaData(fine);
}
