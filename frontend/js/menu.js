// =====================================================================
// menu.js – menu uguale in tutte le pagine, controllo di login e ruolo,
// funzioni per costruire tabelle, pulsanti e messaggi. Va caricato dopo api.js.
// Ogni pagina ha in alto <nav id="menu" class="menu"></nav>: lo riempie questo file.
// =====================================================================

// Il nome dell'app e le voci del menu per ogni ruolo (docs/frontend.md, sezione 3).
// I ruoli devono essere scritti esattamente come nella colonna ruolo della tabella utenti.
// Una voce si aggiunge quando la sua pagina esiste (/pagina).
const NOME_APP = 'Academy aziendale';

const VOCI_MENU = {
  Dipendente: [
    { testo: 'Dashboard', indirizzo: 'dashboard-dipendente.html' },
    { testo: 'I miei corsi', indirizzo: 'miei-corsi.html' },
  ],
  Referente: [
    { testo: 'Dashboard', indirizzo: 'dashboard-referente.html' },
    { testo: 'Corsi', indirizzo: 'corsi.html' },
    { testo: 'Assegnazioni', indirizzo: 'assegnazioni.html' },
    { testo: 'Dipendenti', indirizzo: 'dipendenti.html' },
    { testo: 'Statistiche', indirizzo: 'statistiche.html' },
  ],
  ospite: [
    { testo: 'Accedi', indirizzo: 'login.html' },
    { testo: 'Registrati', indirizzo: 'registrazione.html' },
  ],
};

// La pagina da aprire dopo il login: la dashboard del proprio ruolo
// (traccia: "una dashboard coerente con il proprio ruolo").
function paginaIniziale(ruolo) {
  if (ruolo === 'Referente') {
    return 'dashboard-referente.html';
  }
  return 'dashboard-dipendente.html';
}

// Da chiamare per prima cosa in ogni pagina protetta. Esempio:
//   const utente = proteggiPagina('Referente');
//   if (utente !== null) { ... }   // con null la pagina sta già cambiando
// Senza ruolo (proteggiPagina()) basta essere collegati.
// - nessuno collegato → login;
// - ruolo diverso da ruoloAmmesso → la pagina iniziale del suo ruolo;
// - altrimenti mostra il menu e restituisce l'utente { id, nome, cognome, email, ruolo }.
// È solo comodità: la protezione vera la fa l'API (401 e 403).
function proteggiPagina(ruoloAmmesso) {
  const utente = leggiUtente();

  if (leggiToken() === null || utente === null) {
    location.replace('login.html');
    return null;
  }
  // ruoloAmmesso è undefined quando si chiama proteggiPagina() senza niente tra le parentesi.
  if (ruoloAmmesso !== undefined && utente.ruolo !== ruoloAmmesso) {
    location.replace(paginaIniziale(utente.ruolo));
    return null;
  }

  mostraMenu(utente);
  return utente;
}

// Costruisce il menu dentro <nav id="menu">. Con utente = null mostra le voci per chi non è collegato.
// Tutto con createElement e textContent: il nome dell'utente arriva dall'API e non deve
// mai essere interpretato come HTML.
function mostraMenu(utente) {
  const nav = document.getElementById('menu');
  nav.replaceChildren(); // svuota il menu, se c'era già qualcosa

  // Il nome dell'app, a sinistra: porta alla pagina iniziale (o al login per chi non è collegato).
  const marchio = document.createElement('a');
  marchio.className = 'menu-marchio';
  if (utente !== null) {
    marchio.href = paginaIniziale(utente.ruolo);
  } else {
    marchio.href = 'login.html';
  }
  marchio.textContent = NOME_APP;
  nav.append(marchio);

  // Le voci: quelle del ruolo, oppure quelle per chi non è collegato.
  let voci = VOCI_MENU.ospite;
  if (utente !== null) {
    voci = VOCI_MENU[utente.ruolo];
    if (voci === undefined) {
      voci = []; // ruolo non scritto in VOCI_MENU: nessuna voce
    }
  }

  // Il nome del file della pagina aperta, es. 'dashboard-dipendente.html' (vuoto per "/", che è il login).
  let paginaAttuale = location.pathname.split('/').pop();
  if (paginaAttuale === '') {
    paginaAttuale = 'login.html';
  }

  const elenco = document.createElement('ul');
  elenco.className = 'menu-voci';

  for (const voce of voci) {
    const riga = document.createElement('li');
    const collegamento = document.createElement('a');
    collegamento.href = voce.indirizzo;
    collegamento.textContent = voce.testo;
    // aria-current evidenzia la voce della pagina aperta (e lo legge anche lo screen reader)
    if (voce.indirizzo === paginaAttuale + location.hash ||
        (voce.indirizzo === paginaAttuale && location.hash === '')) {
      collegamento.setAttribute('aria-current', 'page');
    }
    riga.append(collegamento);
    elenco.append(riga);
  }
  nav.append(elenco);

  // A destra: nome di chi è collegato e pulsante Esci.
  if (utente !== null) {
    const zonaUtente = document.createElement('div');
    zonaUtente.className = 'menu-utente';

    const nome = document.createElement('span');
    nome.textContent = utente.nome + ' ' + utente.cognome + ' (' + utente.ruolo + ')';

    const esci = document.createElement('button');
    esci.type = 'button';
    esci.className = 'pulsante pulsante-secondario';
    esci.textContent = 'Esci';
    esci.addEventListener('click', esciDallApp);

    zonaUtente.append(nome, esci);
    nav.append(zonaUtente);
  }

  nav.append(creaPulsanteTema());
}

// Logout: si dimenticano token e utente e si torna al login.
function esciDallApp() {
  cancellaSessione();
  location.href = 'login.html';
}

// Tema chiaro/scuro. Il tema è un attributo su <html> (data-tema="scuro"), e il browser
// ricorda la scelta in localStorage. All'avvio lo applica la riga nello <head> di ogni pagina.
// I colori dei due temi sono le variabili di :root e :root[data-tema='scuro'] in stile.css.
const CHIAVE_TEMA = 'tema';

// Il testo del pulsante dice il tema a cui si passa con un clic.
function testoPulsanteTema() {
  if (document.documentElement.dataset.tema === 'scuro') {
    return 'Tema chiaro';
  }
  return 'Tema scuro';
}

// Clic sul pulsante del tema: passa all'altro tema e lo ricorda.
function cambiaTema(evento) {
  let nuovo = 'scuro';
  if (document.documentElement.dataset.tema === 'scuro') {
    nuovo = ''; // dal tema scuro si torna a quello chiaro (nessun attributo)
  }
  document.documentElement.dataset.tema = nuovo;
  localStorage.setItem(CHIAVE_TEMA, nuovo);
  evento.currentTarget.textContent = testoPulsanteTema(); // currentTarget è il pulsante cliccato
}

function creaPulsanteTema() {
  const pulsante = document.createElement('button');
  pulsante.type = 'button';
  pulsante.className = 'pulsante pulsante-secondario menu-tema';
  pulsante.textContent = testoPulsanteTema();
  pulsante.addEventListener('click', cambiaTema);
  return pulsante;
}

// Crea una cella <td> per le tabelle "a schede" (classe tabella-schede in stile.css).
// L'etichetta è il nome della colonna: sul telefono compare davanti al valore.
// contenuto: un testo (messo con textContent, mai interpretato come HTML)
// oppure un elemento già costruito (etichetta di stato, pulsanti).
function creaCella(etichetta, contenuto) {
  const cella = document.createElement('td');
  cella.dataset.etichetta = etichetta;
  if (typeof contenuto === 'string') {
    cella.textContent = contenuto;
  } else {
    cella.append(contenuto);
  }
  return cella;
}

// Crea un pulsante. classe: 'pulsante-secondario', 'pulsante-successo', 'pulsante-pericolo' o '' (blu).
// alClic: la funzione da chiamare quando si clicca.
function creaPulsante(testo, classe, alClic) {
  const pulsante = document.createElement('button');
  pulsante.type = 'button';
  pulsante.className = 'pulsante';
  if (classe !== '') {
    pulsante.className = 'pulsante ' + classe;
  }
  pulsante.textContent = testo;
  pulsante.addEventListener('click', alClic);
  return pulsante;
}

// Crea l'etichetta colorata di uno stato: 'Non attivo' → <span class="stato stato-non-attivo">Non attivo</span>.
// Le classi stato-... sono in stile.css: Assegnato, Completato, Scaduto, Annullato, Attivo, Non attivo.
function creaEtichettaStato(stato) {
  const etichetta = document.createElement('span');
  etichetta.className = 'stato stato-' + stato.toLowerCase().replaceAll(' ', '-');
  etichetta.textContent = stato;
  return etichetta;
}

// Riempie una tendina (<select>) con le categorie presenti in un elenco: una volta sola
// ciascuna e in ordine alfabetico (non c'è un endpoint per le categorie, decisione 3 dell'analisi).
// elenco: una lista di oggetti con il campo categoria (corsi o assegnazioni).
// tendina: il <select> da riempire; la prima opzione ("Tutte") c'è già nell'HTML.
// Esempio: riempiCategorie(assegnazioni, filtroCategoria) in miei-corsi.js.
function riempiCategorie(elenco, tendina) {
  const categorie = [];
  for (const elemento of elenco) {
    if (!categorie.includes(elemento.categoria)) {
      categorie.push(elemento.categoria);
    }
  }
  categorie.sort();

  for (const categoria of categorie) {
    const opzione = document.createElement('option');
    opzione.value = categoria;
    opzione.textContent = categoria; // il testo arriva dall'API: mai come HTML
    tendina.append(opzione);
  }
}

// Riempie una tendina con i dipendenti (GET /api/utenti/dipendenti, già in ordine di cognome).
// Il valore di ogni opzione è l'id, il testo è "Nome Cognome". La prima opzione c'è già nell'HTML.
function riempiDipendenti(dipendenti, tendina) {
  for (const dipendente of dipendenti) {
    const opzione = document.createElement('option');
    opzione.value = dipendente.id;
    opzione.textContent = dipendente.nome + ' ' + dipendente.cognome;
    tendina.append(opzione);
  }
}

// Riempie una tendina con i corsi (GET /api/corsi, già in ordine di titolo).
// Il valore di ogni opzione è il corso_id, il testo è il titolo.
function riempiCorsi(corsi, tendina) {
  for (const corso of corsi) {
    const opzione = document.createElement('option');
    opzione.value = corso.corso_id;
    opzione.textContent = corso.titolo;
    tendina.append(opzione);
  }
}

// Mostra un messaggio in un elemento della pagina (di solito <p id="messaggio">).
// tipo: 'errore', 'successo' oppure 'info' (es. "Caricamento..."); se manca vale 'info'.
// Con testo vuoto il messaggio sparisce.
function mostraMessaggio(elemento, testo, tipo) {
  if (tipo === undefined) {
    tipo = 'info';
  }
  elemento.textContent = testo;
  elemento.className = 'messaggio messaggio-' + tipo;
  elemento.hidden = (testo === '');
}
