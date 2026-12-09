/*
 * API dell'app d'esame – SCHELETRO.
 *
 * Qui c'è solo la parte che non dipende dalla traccia:
 *   connessione al database, log delle chiamate, autenticazione con JWT,
 *   controllo dei ruoli, funzioni di supporto, salute, registrazione, login,
 *   /utenti/me e gestione degli errori.
 *
 * Le rotte della traccia si aggiungono nella sezione "Rotte della traccia",
 * una alla volta, con il comando /endpoint.
 * Ordine fisso del file: import → configurazione → middleware → funzioni di supporto
 * → rotte (percorsi fissi prima di quelli con :id) → 404 e 500 → listen.
 *
 * Stile esplicito, senza scorciatoie di sintassi (regole in docs/metodo/regole-stile-codice.md):
 *   niente ??, ?., ternari, destrutturazione, ... (rest e spread), funzioni freccia,
 *   funzioni che restituiscono funzioni, ${...} nelle stringhe. Ogni decisione è un if.
 */

import express from 'express';
import bcrypt from 'bcryptjs'; // stessa API di 'bcrypt', ma in puro JavaScript: non richiede compilazione
import pg from 'pg';
import jwt from 'jsonwebtoken';

// Le colonne DATE (codice 1082 in PostgreSQL) restano testo 'AAAA-MM-GG'.
// Senza questa funzione pg le trasforma in Date e nel JSON diventano il giorno prima alle 23:00.
function lasciaComeTesto(valore) {
  return valore;
}
pg.types.setTypeParser(1082, lasciaComeTesto);

// ---------------------------------------------------------------
// Configurazione (da api/.env)
// ---------------------------------------------------------------

let PORT = process.env.PORT;
if (PORT === undefined) {
  PORT = 3000;
}

if (process.env.DATABASE_URL === undefined) {
  console.error('DATABASE_URL non è impostata. Copia .env.example in .env e compila i valori.');
  process.exit(1);
}

// Il segreto firma i token: senza, chiunque potrebbe crearne di validi.
const JWT_SECRET = process.env.JWT_SECRET;
let JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN;
if (JWT_EXPIRES_IN === undefined) {
  JWT_EXPIRES_IN = '1h';
}

if (JWT_SECRET === undefined || JWT_SECRET.length < 32) {
  console.error('JWT_SECRET non è impostata o è troppo corta (minimo 32 caratteri). Vedi .env.example.');
  process.exit(1);
}

// Un solo pool (gruppo di connessioni riusate) per tutta l'applicazione.
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

const app = express();

// ---------------------------------------------------------------
// Middleware di log delle chiamate
// ---------------------------------------------------------------

// Scrive una riga per ogni chiamata, quando la risposta è stata inviata:
//   2026-11-08T15:30:12.345Z POST /api/utenti/login 200 241ms utente=-
//
// Per sicurezza registra solo il percorso, senza query string, corpo e header:
// lì possono esserci password, email o il token JWT (Authorization).
// È registrato prima di express.json(), così compaiono anche le chiamate
// con JSON non valido.
function logChiamate(req, res, next) {
  const inizio = process.hrtime.bigint();

  // 'finish' scatta quando la risposta è stata consegnata al client.
  // A quel punto conosciamo lo stato HTTP e, se la rotta era autenticata, anche l'utente.
  function scriviRiga() {
    const durataMs = Number(process.hrtime.bigint() - inizio) / 1e6;
    const percorso = req.originalUrl.split('?')[0];

    let utente = '-';
    if (req.utente !== undefined) {
      utente = req.utente.id;
    }

    console.log(
      new Date().toISOString() + ' ' + req.method + ' ' + percorso + ' ' +
      res.statusCode + ' ' + durataMs.toFixed(0) + 'ms utente=' + utente
    );
  }
  res.on('finish', scriviRiga);

  next();
}

app.use(logChiamate);
app.use(express.json()); // legge il corpo JSON e lo mette in req.body

// La cartella frontend/ è servita da express.static più in basso, dopo le rotte /api (sezione "Frontend").

// ---------------------------------------------------------------
// Middleware di autenticazione e ruoli
// ---------------------------------------------------------------

// Verifica il token JWT nell'header "Authorization: Bearer <token>".
// Se il token è valido, salva in req.utente l'id e il ruolo dell'utente
// e passa alla rotta. Altrimenti risponde 401 e la rotta non viene eseguita.
//
// Uso: app.get('/api/rotta-protetta', autentica, async function (req, res) { ... req.utente ... });
function autentica(req, res, next) {
  const intestazione = req.get('Authorization');

  if (intestazione === undefined) {
    // L'header WWW-Authenticate indica al client quale schema di autenticazione usare.
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }

  // "Bearer eyJhbGciOi..." diviso sullo spazio: parti[0] è lo schema, parti[1] il token.
  const parti = intestazione.split(' ');
  const schema = parti[0];
  const token = parti[1];

  if (schema !== 'Bearer' || token === undefined || token === '') {
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }

  try {
    // algorithms fissa l'algoritmo atteso: un token firmato in altro modo viene rifiutato.
    const payload = jwt.verify(token, JWT_SECRET, { algorithms: ['HS256'] });
    req.utente = { id: Number(payload.sub), ruolo: payload.ruolo };
    next();
  } catch (err) {
    res.set('WWW-Authenticate', 'Bearer error="invalid_token"');
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ errore: 'Token scaduto' });
    }
    return res.status(401).json({ errore: 'Token non valido' });
  }
}

// Controllo del ruolo: un middleware per ogni ruolo, da usare sempre DOPO autentica.
//   401 Unauthorized: non sappiamo chi sei (token mancante o non valido)
//   403 Forbidden:    sappiamo chi sei, ma non hai il permesso
// Il ruolo viene letto dal token: se cambia nel database, vale dal login successivo.
//
// DA ADATTARE ALLA TRACCIA: copia questa funzione per ogni ruolo che serve
// (es. soloReferenti e soloDipendenti) e cambia nome e testo del ruolo.
// Uso: app.delete('/api/qualcosa/:id', autentica, soloReferenti, async function (req, res) { ... });
function soloReferenti(req, res, next) {
  if (req.utente === undefined) {
    // Succede solo se ci si dimentica di mettere autentica prima di soloReferenti.
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }
  if (req.utente.ruolo !== 'Referente') {
    return res.status(403).json({ errore: 'Operazione non consentita per il tuo ruolo' });
  }
  next();
}

// Copia di soloReferenti per l'altro ruolo: lascia passare solo i Dipendenti (403 agli altri).
// Serve a /completa: "un dipendente può segnare come completati solo i corsi assegnati a sé".
function soloDipendenti(req, res, next) {
  if (req.utente === undefined) {
    // Succede solo se ci si dimentica di mettere autentica prima di soloDipendenti.
    res.set('WWW-Authenticate', 'Bearer');
    return res.status(401).json({ errore: 'Token mancante' });
  }
  if (req.utente.ruolo !== 'Dipendente') {
    return res.status(403).json({ errore: 'Operazione non consentita per il tuo ruolo' });
  }
  next();
}

// ---------------------------------------------------------------
// Funzioni di supporto per le rotte della traccia
// ---------------------------------------------------------------

// Restituisce il corpo JSON della richiesta, oppure un oggetto vuoto se il client
// non l'ha mandato: così leggere corpo.email non va in errore.
//
// Uso: const corpo = leggiCorpo(req);  poi corpo.nome, corpo.email...
function leggiCorpo(req) {
  if (req.body === undefined || req.body === null) {
    return {};
  }
  return req.body;
}

// Legge un id dal percorso (req.params.id) o da un filtro (req.query.xxx_id):
// accetta solo un intero positivo che stia in una colonna INTEGER di PostgreSQL
// (massimo 2147483647). Restituisce null se l'id non è valido → la rotta risponde 400.
//
// Uso: const id = leggiId(req.params.id);
//      if (id === null) {
//        return res.status(400).json({ errore: 'Id non valido' });
//      }
function leggiId(testo) {
  if (typeof testo !== 'string') {
    return null;
  }
  if (!/^[1-9][0-9]*$/.test(testo)) {
    return null;
  }
  const id = Number(testo);
  if (id > 2147483647) {
    return null;
  }
  return id;
}

// Controlla che il testo sia una data esistente nel formato AAAA-MM-GG (es. '2027-01-11').
// Due date valide si possono confrontare come testo: '2027-01-05' < '2027-01-11'.
function dataValida(testo) {
  if (typeof testo !== 'string') {
    return false;
  }
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(testo)) {
    return false;
  }

  // '2027-02-30' ha il formato giusto ma non esiste: JavaScript la sposta al 2 marzo,
  // e il testo ricavato dalla data ('2027-03-02') non è più uguale a quello ricevuto.
  const data = new Date(testo + 'T00:00:00Z');
  if (Number.isNaN(data.getTime())) {
    return false;
  }
  return data.toISOString().slice(0, 10) === testo;
}

// Trasforma una riga della tabella utenti nell'oggetto mandato al client (mai l'hash).
function formattaUtente(utente) {
  return {
    id: utente.utente_id,
    nome: utente.nome,
    cognome: utente.cognome,
    email: utente.email,
    ruolo: utente.ruolo,
  };
}

// ---------------------------------------------------------------
// Salute
// ---------------------------------------------------------------

// GET /api/salute: risponde se l'API raggiunge il database. La usa il comando /avvio.
app.get('/api/salute', async function (req, res) {
  const risultato = await pool.query('SELECT 1 AS ok');

  if (risultato.rows[0].ok === 1) {
    return res.json({ database: 'raggiungibile' });
  }
  res.json({ database: 'anomalo' });
});

// ---------------------------------------------------------------
// Utenti: registrazione, login, utente collegato
// ---------------------------------------------------------------

// POST /api/utenti/register
// Corpo: { nome, cognome, email, password }.
// Il ruolo NON arriva dal client: lo mette il DEFAULT della tabella
// (altrimenti chiunque potrebbe registrarsi con il ruolo più alto).
// Risponde 201 con i dati dell'utente (mai l'hash), 400 se i dati non vanno, 409 se l'email esiste già.
app.post('/api/utenti/register', async function (req, res) {
  const corpo = leggiCorpo(req);
  const nome = corpo.nome;
  const cognome = corpo.cognome;
  const email = corpo.email;
  const password = corpo.password;

  if (
    typeof nome !== 'string' ||
    typeof cognome !== 'string' ||
    typeof email !== 'string' ||
    typeof password !== 'string'
  ) {
    return res.status(400).json({ errore: 'Nome, cognome, email e password sono obbligatori' });
  }

  const nomePulito = nome.trim();
  const cognomePulito = cognome.trim();
  // Senza gli spazi all'inizio e alla fine, così " mario.rossi@..." non diventa un account diverso.
  const emailPulita = email.trim();

  if (nomePulito === '' || cognomePulito === '') {
    return res.status(400).json({ errore: 'Nome e cognome non possono essere vuoti' });
  }
  // Le colonne nome e cognome sono VARCHAR(50).
  if (nomePulito.length > 50 || cognomePulito.length > 50) {
    return res.status(400).json({ errore: 'Nome e cognome possono avere al massimo 50 caratteri' });
  }
  if (emailPulita === '' || !emailPulita.includes('@')) {
    return res.status(400).json({ errore: 'Email non valida' });
  }
  // La colonna email è VARCHAR(100): oltre questo limite PostgreSQL darebbe errore.
  if (emailPulita.length > 100) {
    return res.status(400).json({ errore: 'Email troppo lunga (massimo 100 caratteri)' });
  }
  if (password.length < 8) {
    return res.status(400).json({ errore: 'La password deve avere almeno 8 caratteri' });
  }
  // bcrypt usa solo i primi 72 byte: oltre, due password diverse darebbero lo stesso hash.
  // Si contano i byte (Buffer.byteLength), non i caratteri: una lettera accentata vale 2 byte.
  if (Buffer.byteLength(password, 'utf8') > 72) {
    return res.status(400).json({ errore: 'La password è troppo lunga (massimo 72 caratteri)' });
  }

  // UNIQUE nel database distingue maiuscole e minuscole; il login invece no (lower).
  // Per questo si controlla prima con lower(): Dipendente.Uno@... e dipendente.uno@... sono la stessa email.
  const esistente = await pool.query('SELECT 1 FROM utenti WHERE lower(email) = lower($1)', [emailPulita]);
  if (esistente.rows.length > 0) {
    return res.status(409).json({ errore: 'Email già registrata' });
  }

  const passwordHash = await bcrypt.hash(password, 12); // 12 = fattore di costo

  try {
    const inserito = await pool.query(
      `INSERT INTO utenti (nome, cognome, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING utente_id, nome, cognome, email, ruolo`,
      [nomePulito, cognomePulito, emailPulita, passwordHash]
    );
    res.status(201).json(formattaUtente(inserito.rows[0]));
  } catch (err) {
    // 23505 = violazione di UNIQUE: due registrazioni con la stessa email nello stesso istante.
    if (err.code === '23505') {
      return res.status(409).json({ errore: 'Email già registrata' });
    }
    throw err; // gestito dal middleware centrale degli errori
  }
});

// POST /api/utenti/login
// Corpo: { email, password }.
// Risponde 200 con il token JWT e i dati dell'utente, oppure 401 con un messaggio generico
// (uguale se manca l'email o se la password è sbagliata: non si rivela quali email esistono).
app.post('/api/utenti/login', async function (req, res) {
  const corpo = leggiCorpo(req);
  const email = corpo.email;
  const password = corpo.password;

  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ errore: 'Email e password sono obbligatorie' });
  }

  // lower() su entrambi i lati: l'email non distingue maiuscole e minuscole.
  // trim(), come nella registrazione: gli spazi all'inizio e alla fine non contano.
  const risultato = await pool.query(
    'SELECT utente_id, email, ruolo, password_hash FROM utenti WHERE lower(email) = lower($1)',
    [email.trim()]
  );

  if (risultato.rows.length === 0) {
    return res.status(401).json({ errore: 'Credenziali non valide' });
  }
  const utente = risultato.rows[0];

  // bcrypt.compare ricalcola l'hash con il salt scritto dentro l'hash salvato e confronta.
  const passwordCorretta = await bcrypt.compare(password, utente.password_hash);
  if (passwordCorretta === false) {
    return res.status(401).json({ errore: 'Credenziali non valide' });
  }

  // Il token contiene solo ciò che serve per autorizzare le richieste successive:
  // l'id dell'utente (sub) e il ruolo. Mai la password o l'hash.
  // Il payload di un JWT è leggibile da chiunque: la firma impedisce di modificarlo, non di leggerlo.
  const token = jwt.sign(
    { sub: String(utente.utente_id), ruolo: utente.ruolo },
    JWT_SECRET,
    { algorithm: 'HS256', expiresIn: JWT_EXPIRES_IN }
  );

  res.status(200).json({
    token: token,
    utente: { id: utente.utente_id, email: utente.email, ruolo: utente.ruolo },
  });
});

// GET /api/utenti/me: dati dell'utente a cui appartiene il token.
// Serve al frontend per sapere chi è collegato (ad esempio dopo un ricaricamento
// della pagina) e per verificare che il token sia ancora valido.
// Se servirà /api/utenti/:id, va dichiarata DOPO questa, altrimenti "me" verrebbe preso come id.
app.get('/api/utenti/me', autentica, async function (req, res) {
  const risultato = await pool.query(
    'SELECT utente_id, nome, cognome, email, ruolo FROM utenti WHERE utente_id = $1',
    [req.utente.id]
  );

  // Il token è valido ma l'utente nel frattempo è stato eliminato.
  if (risultato.rows.length === 0) {
    return res.status(401).json({ errore: 'Token non valido' });
  }

  res.json(formattaUtente(risultato.rows[0]));
});

// GET /api/utenti/dipendenti: elenco dei dipendenti, solo per il Referente (la traccia: "visualizzare l'elenco
// dei dipendenti"). Percorso fisso: va prima di un eventuale /api/utenti/:id. I Referenti non compaiono.
app.get('/api/utenti/dipendenti', autentica, soloReferenti, async function (req, res) {
  const risultato = await pool.query(
    'SELECT utente_id, nome, cognome, email, ruolo FROM utenti WHERE ruolo = $1 ORDER BY cognome, nome',
    ['Dipendente']
  );

  // formattaUtente sceglie i campi da mandare: mai password_hash.
  res.json(risultato.rows.map(formattaUtente));
});

// ---------------------------------------------------------------
// Corsi (catalogo): solo Referente
// ---------------------------------------------------------------

// Colonne del corso scritte una per una: le stesse per l'elenco e per il dettaglio.
const SELECT_CORSI = `
  SELECT corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo
  FROM corsi`;

// GET /api/corsi: catalogo, con i filtri facoltativi della traccia ?categoria=...&attivo=true|false.
// Il Dipendente non vede il catalogo (decisione 9 dell'analisi): 403 da soloReferenti.
app.get('/api/corsi', autentica, soloReferenti, async function (req, res) {
  const filtroCategoria = req.query.categoria;
  const filtroAttivo = req.query.attivo;
  const condizioni = [];
  const valori = [];

  // Filtro vuoto (?categoria=) = nessun filtro: è ciò che manda la voce "Tutte" di una tendina.
  if (filtroCategoria !== undefined && filtroCategoria !== '') {
    // Un parametro ripetuto (?categoria=A&categoria=B) arriva come lista, non come testo.
    if (typeof filtroCategoria !== 'string') {
      return res.status(400).json({ errore: 'Il filtro categoria non è valido' });
    }
    valori.push(filtroCategoria);
    // Il numero del segnaposto è la posizione del valore nella lista: $1, $2...
    condizioni.push('categoria = $' + valori.length);
  }

  if (filtroAttivo !== undefined && filtroAttivo !== '') {
    if (filtroAttivo === 'true') {
      valori.push(true);
    } else if (filtroAttivo === 'false') {
      valori.push(false);
    } else {
      return res.status(400).json({ errore: 'Il filtro attivo deve essere true o false' });
    }
    condizioni.push('attivo = $' + valori.length);
  }

  // Nel testo della query entrano solo parti scritte qui; i valori del client passano dai segnaposto.
  let testoQuery = SELECT_CORSI;
  if (condizioni.length > 0) {
    testoQuery = testoQuery + ' WHERE ' + condizioni.join(' AND ');
  }
  testoQuery = testoQuery + ' ORDER BY titolo';

  const risultato = await pool.query(testoQuery, valori);
  res.json(risultato.rows);
});

// GET /api/corsi/:id: dettaglio di un corso, anche non attivo (il Referente deve poterlo vedere per riattivarlo).
app.get('/api/corsi/:id', autentica, soloReferenti, async function (req, res) {
  // 400 prima di toccare il database: "abc", "0", "-1" o un numero troppo grande non sono id.
  const id = leggiId(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const risultato = await pool.query(SELECT_CORSI + ' WHERE corso_id = $1', [id]);

  if (risultato.rows.length === 0) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  res.json(risultato.rows[0]);
});

// Controlla il corpo di un corso: la usano la creazione (POST) e la modifica (PUT),
// così le validazioni della traccia sono scritte una volta sola.
// Restituisce { errore: null, titolo, descrizione, categoria, durataOre, obbligatorio, attivo }
// con i valori puliti, oppure { errore: 'messaggio' } → la rotta risponde 400.
function leggiDatiCorso(corpo) {
  // Traccia: "un corso deve avere un titolo" e "una categoria". Solo spazi = vuoto.
  if (typeof corpo.titolo !== 'string' || corpo.titolo.trim() === '') {
    return { errore: 'Titolo obbligatorio' };
  }
  const titolo = corpo.titolo.trim();
  // Le lunghezze sono quelle delle colonne VARCHAR: oltre, PostgreSQL darebbe un 500.
  if (titolo.length > 100) {
    return { errore: 'Il titolo può avere al massimo 100 caratteri' };
  }

  if (typeof corpo.categoria !== 'string' || corpo.categoria.trim() === '') {
    return { errore: 'Categoria obbligatoria' };
  }
  const categoria = corpo.categoria.trim();
  if (categoria.length > 50) {
    return { errore: 'La categoria può avere al massimo 50 caratteri' };
  }

  // Descrizione facoltativa: assente o vuota diventa NULL nel database.
  let descrizione = null;
  if (corpo.descrizione !== undefined && corpo.descrizione !== null) {
    if (typeof corpo.descrizione !== 'string') {
      return { errore: 'La descrizione deve essere un testo' };
    }
    if (corpo.descrizione.trim() !== '') {
      descrizione = corpo.descrizione.trim();
    }
  }

  // Traccia: "la durata prevista deve essere maggiore di zero". Intero (decisione 16), al massimo
  // quanto sta in una colonna INTEGER; "4" scritto come testo non è un numero.
  const durataOre = corpo.durata_ore;
  if (!Number.isInteger(durataOre) || durataOre < 1 || durataOre > 2147483647) {
    return { errore: 'La durata deve essere un numero intero maggiore di zero' };
  }

  // Facoltativi, con gli stessi valori di partenza del DEFAULT della tabella.
  let obbligatorio = false;
  if (corpo.obbligatorio !== undefined) {
    if (typeof corpo.obbligatorio !== 'boolean') {
      return { errore: 'Obbligatorio deve essere true o false' };
    }
    obbligatorio = corpo.obbligatorio;
  }

  let attivo = true;
  if (corpo.attivo !== undefined) {
    if (typeof corpo.attivo !== 'boolean') {
      return { errore: 'Attivo deve essere true o false' };
    }
    attivo = corpo.attivo;
  }

  return {
    errore: null,
    titolo: titolo,
    descrizione: descrizione,
    categoria: categoria,
    durataOre: durataOre,
    obbligatorio: obbligatorio,
    attivo: attivo,
  };
}

// POST /api/corsi: crea un corso. Solo il Referente ("solo un referente può creare ... corsi").
app.post('/api/corsi', autentica, soloReferenti, async function (req, res) {
  const datiCorso = leggiDatiCorso(leggiCorpo(req));
  if (datiCorso.errore !== null) {
    return res.status(400).json({ errore: datiCorso.errore });
  }

  const inserito = await pool.query(
    `INSERT INTO corsi (titolo, descrizione, categoria, durata_ore, obbligatorio, attivo)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo`,
    [
      datiCorso.titolo,
      datiCorso.descrizione,
      datiCorso.categoria,
      datiCorso.durataOre,
      datiCorso.obbligatorio,
      datiCorso.attivo,
    ]
  );

  res.status(201).json(inserito.rows[0]);
});

// PUT /api/corsi/:id: modifica tutti i campi di un corso, attivo compreso (così si riattiva, decisione 8).
// Stesse validazioni della creazione (leggiDatiCorso). Le assegnazioni già fatte non cambiano.
app.put('/api/corsi/:id', autentica, soloReferenti, async function (req, res) {
  const id = leggiId(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const corpo = leggiCorpo(req);
  const datiCorso = leggiDatiCorso(corpo);
  if (datiCorso.errore !== null) {
    return res.status(400).json({ errore: datiCorso.errore });
  }

  // Nella modifica obbligatorio e attivo vanno sempre mandati: con i valori di partenza della
  // creazione, un corso non attivo si riattiverebbe per sbaglio se il client non li manda.
  if (corpo.obbligatorio === undefined) {
    return res.status(400).json({ errore: 'Obbligatorio deve essere true o false' });
  }
  if (corpo.attivo === undefined) {
    return res.status(400).json({ errore: 'Attivo deve essere true o false' });
  }

  // Una sola query: se RETURNING non restituisce righe, il corso non esiste.
  const risultato = await pool.query(
    `UPDATE corsi
     SET titolo = $1, descrizione = $2, categoria = $3, durata_ore = $4, obbligatorio = $5, attivo = $6
     WHERE corso_id = $7
     RETURNING corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo`,
    [
      datiCorso.titolo,
      datiCorso.descrizione,
      datiCorso.categoria,
      datiCorso.durataOre,
      datiCorso.obbligatorio,
      datiCorso.attivo,
      id,
    ]
  );
  if (risultato.rows.length === 0) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  res.json(risultato.rows[0]);
});

// PUT /api/corsi/:id/disattiva: mette attivo = false, senza corpo. Si può sempre (decisione 8):
// è la strada per i corsi che hanno assegnazioni e quindi non si possono eliminare.
// Le assegnazioni già fatte non cambiano; il corso non è più usabile per quelle nuove (409 nel POST).
// Un corso già non attivo risponde comunque 200: il risultato è lo stesso.
app.put('/api/corsi/:id/disattiva', autentica, soloReferenti, async function (req, res) {
  const id = leggiId(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  // Una sola query: se RETURNING non restituisce righe, il corso non esiste.
  const risultato = await pool.query(
    `UPDATE corsi
     SET attivo = false
     WHERE corso_id = $1
     RETURNING corso_id, titolo, descrizione, categoria, durata_ore, obbligatorio, attivo`,
    [id]
  );
  if (risultato.rows.length === 0) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  res.json(risultato.rows[0]);
});

// DELETE /api/corsi/:id: elimina un corso, solo se non ha assegnazioni collegate
// (traccia: "un corso non può essere eliminato se ha assegnazioni collegate"; si può solo disattivare).
// Ordine: 400 id → 404 corso → 409 assegnazioni collegate. Risposta 204 senza corpo.
app.delete('/api/corsi/:id', autentica, soloReferenti, async function (req, res) {
  const id = leggiId(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const risultato = await pool.query('SELECT corso_id FROM corsi WHERE corso_id = $1', [id]);
  if (risultato.rows.length === 0) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  // Contano tutte le assegnazioni, anche annullate o completate: sono lo storico delle statistiche.
  const assegnazioniCollegate = await pool.query(
    'SELECT count(*) AS collegate FROM assegnazioni_corsi WHERE corso_id = $1',
    [id]
  );
  // count arriva da PostgreSQL come testo (è un bigint): si converte prima di confrontarlo.
  const numeroCollegate = Number(assegnazioniCollegate.rows[0].collegate);
  if (numeroCollegate > 0) {
    return res.status(409).json({
      errore: 'Il corso ha assegnazioni collegate: non si può eliminare, si può solo disattivare',
    });
  }

  try {
    await pool.query('DELETE FROM corsi WHERE corso_id = $1', [id]);
  } catch (err) {
    // 23503 = violazione di FOREIGN KEY (ON DELETE RESTRICT): un'assegnazione creata nell'istante
    // tra il controllo e il DELETE. Il database fa da ultima difesa.
    if (err.code === '23503') {
      return res.status(409).json({
        errore: 'Il corso ha assegnazioni collegate: non si può eliminare, si può solo disattivare',
      });
    }
    throw err;
  }

  res.status(204).end();
});

// ---------------------------------------------------------------
// Assegnazioni dei corsi
// ---------------------------------------------------------------

// I quattro stati della traccia: un filtro stato diverso da questi è un 400.
const STATI_ASSEGNAZIONE = ['Assegnato', 'Completato', 'Scaduto', 'Annullato'];

// Assegnazione con i dati del corso e del dipendente. "Scaduto" non è scritto nel database:
// è un Assegnato con la scadenza già passata, calcolato qui a ogni lettura (decisione 4 dell'analisi).
const SELECT_ASSEGNAZIONI = `
  SELECT a.assegnazione_id, a.corso_id, c.titolo, c.categoria, c.durata_ore,
         a.dipendente_id, u.nome, u.cognome,
         a.data_assegnazione, a.data_scadenza,
         CASE
           WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
           ELSE a.stato
         END AS stato,
         a.data_completamento
  FROM assegnazioni_corsi a
  JOIN corsi c  ON c.corso_id  = a.corso_id
  JOIN utenti u ON u.utente_id = a.dipendente_id`;

// GET /api/assegnazioni-corsi: il Dipendente vede solo le sue, il Referente tutte.
// Filtri facoltativi: stato, categoria, corso_id, scadenza_entro e dipendente_id (questo solo per il Referente).
app.get('/api/assegnazioni-corsi', autentica, async function (req, res) {
  const filtroStato = req.query.stato;
  const filtroCategoria = req.query.categoria;
  const filtroCorsoId = req.query.corso_id;
  const filtroScadenzaEntro = req.query.scadenza_entro;
  const filtroDipendenteId = req.query.dipendente_id;
  const condizioni = [];
  const valori = [];

  // Chi si vede: per il Dipendente l'id viene SEMPRE dal token e il dipendente_id dell'indirizzo
  // si ignora (decisione 10), così Giulia non vede mai le assegnazioni di Luca.
  let dipendenteId = null;
  if (req.utente.ruolo === 'Dipendente') {
    dipendenteId = req.utente.id;
  } else if (filtroDipendenteId !== undefined && filtroDipendenteId !== '') {
    dipendenteId = leggiId(filtroDipendenteId);
    if (dipendenteId === null) {
      return res.status(400).json({ errore: 'Il filtro dipendente_id non è valido' });
    }
  }
  if (dipendenteId !== null) {
    valori.push(dipendenteId);
    condizioni.push('a.dipendente_id = $' + valori.length);
  }

  if (filtroStato !== undefined && filtroStato !== '') {
    // includes su una lista di testi: false anche se filtroStato è una lista (parametro ripetuto).
    if (!STATI_ASSEGNAZIONE.includes(filtroStato)) {
      return res.status(400).json({
        errore: 'Il filtro stato deve essere Assegnato, Completato, Scaduto o Annullato',
      });
    }
    // Scaduto e Assegnato dipendono dalla data di oggi: stessa regola del CASE nella SELECT.
    if (filtroStato === 'Scaduto') {
      condizioni.push("(a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE)");
    } else if (filtroStato === 'Assegnato') {
      condizioni.push("(a.stato = 'Assegnato' AND a.data_scadenza >= CURRENT_DATE)");
    } else {
      valori.push(filtroStato);
      condizioni.push('a.stato = $' + valori.length);
    }
  }

  if (filtroCategoria !== undefined && filtroCategoria !== '') {
    if (typeof filtroCategoria !== 'string') {
      return res.status(400).json({ errore: 'Il filtro categoria non è valido' });
    }
    valori.push(filtroCategoria);
    condizioni.push('c.categoria = $' + valori.length);
  }

  if (filtroCorsoId !== undefined && filtroCorsoId !== '') {
    const corsoId = leggiId(filtroCorsoId);
    if (corsoId === null) {
      return res.status(400).json({ errore: 'Il filtro corso_id non è valido' });
    }
    valori.push(corsoId);
    condizioni.push('a.corso_id = $' + valori.length);
  }

  if (filtroScadenzaEntro !== undefined && filtroScadenzaEntro !== '') {
    if (!dataValida(filtroScadenzaEntro)) {
      return res.status(400).json({ errore: 'Il filtro scadenza_entro deve essere una data AAAA-MM-GG' });
    }
    valori.push(filtroScadenzaEntro);
    condizioni.push('a.data_scadenza <= $' + valori.length);
  }

  let testoQuery = SELECT_ASSEGNAZIONI;
  if (condizioni.length > 0) {
    testoQuery = testoQuery + ' WHERE ' + condizioni.join(' AND ');
  }
  // Le scadenze più vicine per prime: è l'elenco delle "proprie scadenze" del Dipendente.
  testoQuery = testoQuery + ' ORDER BY a.data_scadenza, a.assegnazione_id';

  const risultato = await pool.query(testoQuery, valori);
  res.json(risultato.rows);
});

// Dettaglio: i campi dell'elenco più descrizione e obbligatorio del corso.
// Testo separato da SELECT_ASSEGNAZIONI per non cambiare la risposta dell'elenco; il CASE dello
// Scaduto è lo stesso e va tenuto uguale nei due testi.
const SELECT_DETTAGLIO_ASSEGNAZIONE = `
  SELECT a.assegnazione_id, a.corso_id, c.titolo, c.descrizione, c.categoria, c.durata_ore, c.obbligatorio,
         a.dipendente_id, u.nome, u.cognome,
         a.data_assegnazione, a.data_scadenza,
         CASE
           WHEN a.stato = 'Assegnato' AND a.data_scadenza < CURRENT_DATE THEN 'Scaduto'
           ELSE a.stato
         END AS stato,
         a.data_completamento
  FROM assegnazioni_corsi a
  JOIN corsi c  ON c.corso_id  = a.corso_id
  JOIN utenti u ON u.utente_id = a.dipendente_id`;

// GET /api/assegnazioni-corsi/:id: il Referente apre qualsiasi assegnazione, il Dipendente solo le sue.
app.get('/api/assegnazioni-corsi/:id', autentica, async function (req, res) {
  const id = leggiId(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const risultato = await pool.query(SELECT_DETTAGLIO_ASSEGNAZIONE + ' WHERE a.assegnazione_id = $1', [id]);
  if (risultato.rows.length === 0) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }
  const assegnazione = risultato.rows[0];

  // Il proprietario si confronta con l'id del token, mai con un dato mandato dal client.
  if (req.utente.ruolo === 'Dipendente' && assegnazione.dipendente_id !== req.utente.id) {
    return res.status(403).json({ errore: 'Puoi vedere solo le tue assegnazioni' });
  }

  res.json(assegnazione);
});

// Controlla il corpo di un'assegnazione: la usano la creazione (POST) e la modifica (PUT).
// Restituisce { errore: null, corsoId, dipendenteId, dataAssegnazione, dataScadenza }
// oppure { errore: 'messaggio' } → la rotta risponde 400.
// dataAssegnazione è null se il client non l'ha mandata: decide la rotta (il POST usa oggi).
function leggiDatiAssegnazione(corpo) {
  // Traccia: "una assegnazione deve essere associata a un corso / a un dipendente".
  // Numeri JSON interi che stanno in una colonna INTEGER, come durata_ore.
  const corsoId = corpo.corso_id;
  if (!Number.isInteger(corsoId) || corsoId < 1 || corsoId > 2147483647) {
    return { errore: 'Il corso è obbligatorio (corso_id intero positivo)' };
  }
  const dipendenteId = corpo.dipendente_id;
  if (!Number.isInteger(dipendenteId) || dipendenteId < 1 || dipendenteId > 2147483647) {
    return { errore: 'Il dipendente è obbligatorio (dipendente_id intero positivo)' };
  }

  let dataAssegnazione = null;
  if (corpo.data_assegnazione !== undefined && corpo.data_assegnazione !== null && corpo.data_assegnazione !== '') {
    if (!dataValida(corpo.data_assegnazione)) {
      return { errore: 'La data di assegnazione deve essere una data AAAA-MM-GG' };
    }
    dataAssegnazione = corpo.data_assegnazione;
  }

  if (!dataValida(corpo.data_scadenza)) {
    return { errore: 'La data di scadenza è obbligatoria (AAAA-MM-GG)' };
  }

  return {
    errore: null,
    corsoId: corsoId,
    dipendenteId: dipendenteId,
    dataAssegnazione: dataAssegnazione,
    dataScadenza: corpo.data_scadenza,
  };
}

// POST /api/assegnazioni-corsi: il Referente assegna un corso a un dipendente.
// Ordine: 400 dati → 404 corso / dipendente → 409 corso non attivo (il 403 lo dà soloReferenti).
app.post('/api/assegnazioni-corsi', autentica, soloReferenti, async function (req, res) {
  const datiAssegnazione = leggiDatiAssegnazione(leggiCorpo(req));
  if (datiAssegnazione.errore !== null) {
    return res.status(400).json({ errore: datiAssegnazione.errore });
  }

  // Senza data di assegnazione vale oggi (decisione 12). Oggi lo dice il database: è la stessa
  // CURRENT_DATE usata per calcolare lo stato Scaduto.
  let dataAssegnazione = datiAssegnazione.dataAssegnazione;
  if (dataAssegnazione === null) {
    const risultato = await pool.query('SELECT CURRENT_DATE AS oggi');
    const oggi = risultato.rows[0].oggi;
    dataAssegnazione = oggi;
  }

  // Traccia: "la data di scadenza non può essere precedente alla data di assegnazione".
  // Le date AAAA-MM-GG si confrontano come testo.
  if (datiAssegnazione.dataScadenza < dataAssegnazione) {
    return res.status(400).json({
      errore: 'La data di scadenza non può essere precedente alla data di assegnazione',
    });
  }

  const risultatoCorso = await pool.query('SELECT corso_id, attivo FROM corsi WHERE corso_id = $1', [
    datiAssegnazione.corsoId,
  ]);
  if (risultatoCorso.rows.length === 0) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  // Un Referente non è un dipendente: per questa API è "non trovato" (decisione 14).
  const risultatoDipendente = await pool.query(
    'SELECT utente_id FROM utenti WHERE utente_id = $1 AND ruolo = $2',
    [datiAssegnazione.dipendenteId, 'Dipendente']
  );
  if (risultatoDipendente.rows.length === 0) {
    return res.status(404).json({ errore: 'Dipendente non trovato' });
  }

  // Traccia: "un corso non attivo non può essere usato per nuove assegnazioni".
  if (risultatoCorso.rows[0].attivo !== true) {
    return res.status(409).json({ errore: 'Il corso non è attivo' });
  }

  // Lo stato non arriva dal client: lo mette il DEFAULT della tabella (Assegnato).
  // Nella risposta è calcolato come nell'elenco: con una scadenza già passata esce "Scaduto".
  const inserito = await pool.query(
    `INSERT INTO assegnazioni_corsi (corso_id, dipendente_id, data_assegnazione, data_scadenza)
     VALUES ($1, $2, $3, $4)
     RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza,
               CASE
                 WHEN stato = 'Assegnato' AND data_scadenza < CURRENT_DATE THEN 'Scaduto'
                 ELSE stato
               END AS stato,
               data_completamento`,
    [datiAssegnazione.corsoId, datiAssegnazione.dipendenteId, dataAssegnazione, datiAssegnazione.dataScadenza]
  );

  res.status(201).json(inserito.rows[0]);
});

// PUT /api/assegnazioni-corsi/:id: il Referente modifica corso, dipendente e date (decisione 15).
// Solo da Assegnato o Scaduto (nel database uno Scaduto è salvato come Assegnato). Lo stato non cambia qui:
// cambia solo con /completa e /annulla. Il controllo "corso non attivo" vale solo per le nuove assegnazioni.
// Ordine: 400 dati → 404 assegnazione, corso, dipendente → 409 stato (il 403 lo dà soloReferenti).
app.put('/api/assegnazioni-corsi/:id', autentica, soloReferenti, async function (req, res) {
  const id = leggiId(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const datiAssegnazione = leggiDatiAssegnazione(leggiCorpo(req));
  if (datiAssegnazione.errore !== null) {
    return res.status(400).json({ errore: datiAssegnazione.errore });
  }
  // Nel PUT si mandano tutti i campi: la data di assegnazione non prende il valore di oggi.
  if (datiAssegnazione.dataAssegnazione === null) {
    return res.status(400).json({ errore: 'La data di assegnazione è obbligatoria (AAAA-MM-GG)' });
  }
  if (datiAssegnazione.dataScadenza < datiAssegnazione.dataAssegnazione) {
    return res.status(400).json({
      errore: 'La data di scadenza non può essere precedente alla data di assegnazione',
    });
  }

  const risultatoAssegnazione = await pool.query(
    'SELECT assegnazione_id, stato FROM assegnazioni_corsi WHERE assegnazione_id = $1',
    [id]
  );
  if (risultatoAssegnazione.rows.length === 0) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }

  const risultatoCorso = await pool.query('SELECT corso_id FROM corsi WHERE corso_id = $1', [
    datiAssegnazione.corsoId,
  ]);
  if (risultatoCorso.rows.length === 0) {
    return res.status(404).json({ errore: 'Corso non trovato' });
  }

  // Un Referente non è un dipendente: per questa API è "non trovato" (decisione 14).
  const risultatoDipendente = await pool.query(
    'SELECT utente_id FROM utenti WHERE utente_id = $1 AND ruolo = $2',
    [datiAssegnazione.dipendenteId, 'Dipendente']
  );
  if (risultatoDipendente.rows.length === 0) {
    return res.status(404).json({ errore: 'Dipendente non trovato' });
  }

  if (risultatoAssegnazione.rows[0].stato !== 'Assegnato') {
    return res.status(409).json({ errore: 'Si possono modificare solo le assegnazioni Assegnate o Scadute' });
  }

  // "AND stato = 'Assegnato'": controllo e modifica nella stessa query. Se nel frattempo è stata
  // completata o annullata, non cambia niente e si risponde 409.
  // Lo stato nella risposta è calcolato come nell'elenco: con una scadenza futura uno Scaduto torna Assegnato.
  const modificata = await pool.query(
    `UPDATE assegnazioni_corsi
     SET corso_id = $1, dipendente_id = $2, data_assegnazione = $3, data_scadenza = $4
     WHERE assegnazione_id = $5 AND stato = 'Assegnato'
     RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza,
               CASE
                 WHEN stato = 'Assegnato' AND data_scadenza < CURRENT_DATE THEN 'Scaduto'
                 ELSE stato
               END AS stato,
               data_completamento`,
    [
      datiAssegnazione.corsoId,
      datiAssegnazione.dipendenteId,
      datiAssegnazione.dataAssegnazione,
      datiAssegnazione.dataScadenza,
      id,
    ]
  );
  if (modificata.rowCount === 0) {
    return res.status(409).json({ errore: 'Si possono modificare solo le assegnazioni Assegnate o Scadute' });
  }

  res.json(modificata.rows[0]);
});

// PUT /api/assegnazioni-corsi/:id/completa: il Dipendente segna come completata una SUA assegnazione.
// Nessun corpo: la data di completamento è oggi, la mette il server (decisione 6).
// Si completa da Assegnato o da Scaduto (anche in ritardo); Completato e Annullato → 409.
// Ordine: 403 ruolo (soloDipendenti) → 400 id → 404 → 403 non è sua → 409 stato → 409 data.
app.put('/api/assegnazioni-corsi/:id/completa', autentica, soloDipendenti, async function (req, res) {
  const id = leggiId(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  // Il confronto con oggi si fa nel database: è lo stesso CURRENT_DATE che l'UPDATE scrive.
  const risultatoAssegnazione = await pool.query(
    `SELECT assegnazione_id, dipendente_id, stato, data_assegnazione > CURRENT_DATE AS assegnata_dopo_oggi
     FROM assegnazioni_corsi
     WHERE assegnazione_id = $1`,
    [id]
  );
  if (risultatoAssegnazione.rows.length === 0) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }
  const assegnazione = risultatoAssegnazione.rows[0];

  // Il proprietario si confronta con l'id del token, mai con un dato mandato dal client.
  if (assegnazione.dipendente_id !== req.utente.id) {
    return res.status(403).json({ errore: 'Puoi completare solo le tue assegnazioni' });
  }

  // Scaduto non è scritto nel database: uno Scaduto è un Assegnato, quindi passa questo controllo.
  if (assegnazione.stato !== 'Assegnato') {
    return res.status(409).json({ errore: 'Si possono completare solo le assegnazioni Assegnate o Scadute' });
  }

  // Traccia: "la data di completamento non può essere precedente alla data di assegnazione".
  if (assegnazione.assegnata_dopo_oggi === true) {
    return res.status(409).json({ errore: 'Il corso non si può completare prima della data di assegnazione' });
  }

  // "AND stato = 'Assegnato'": se nel frattempo è stata completata o annullata, non cambia niente → 409.
  const completata = await pool.query(
    `UPDATE assegnazioni_corsi
     SET stato = 'Completato', data_completamento = CURRENT_DATE
     WHERE assegnazione_id = $1 AND stato = 'Assegnato'
     RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento`,
    [id]
  );
  if (completata.rowCount === 0) {
    return res.status(409).json({ errore: 'Si possono completare solo le assegnazioni Assegnate o Scadute' });
  }

  res.json(completata.rows[0]);
});

// PUT /api/assegnazioni-corsi/:id/annulla: il Referente annulla un'assegnazione (traccia: "modificare o annullare").
// Niente DELETE: l'assegnazione resta come storico per le statistiche (decisione 7). Nessun corpo.
// Si annulla da Assegnato o da Scaduto; Completato e Annullato → 409.
// Ordine: 403 ruolo (soloReferenti) → 400 id → 404 → 409 stato.
app.put('/api/assegnazioni-corsi/:id/annulla', autentica, soloReferenti, async function (req, res) {
  const id = leggiId(req.params.id);
  if (id === null) {
    return res.status(400).json({ errore: 'Id non valido' });
  }

  const risultatoAssegnazione = await pool.query(
    'SELECT assegnazione_id, stato FROM assegnazioni_corsi WHERE assegnazione_id = $1',
    [id]
  );
  if (risultatoAssegnazione.rows.length === 0) {
    return res.status(404).json({ errore: 'Assegnazione non trovata' });
  }

  // Scaduto non è scritto nel database: uno Scaduto è un Assegnato, quindi si può annullare.
  if (risultatoAssegnazione.rows[0].stato !== 'Assegnato') {
    return res.status(409).json({ errore: 'Si possono annullare solo le assegnazioni Assegnate o Scadute' });
  }

  // "AND stato = 'Assegnato'": se nel frattempo è stata completata o annullata, non cambia niente → 409.
  const annullata = await pool.query(
    `UPDATE assegnazioni_corsi
     SET stato = 'Annullato'
     WHERE assegnazione_id = $1 AND stato = 'Assegnato'
     RETURNING assegnazione_id, corso_id, dipendente_id, data_assegnazione, data_scadenza, stato, data_completamento`,
    [id]
  );
  if (annullata.rowCount === 0) {
    return res.status(409).json({ errore: 'Si possono annullare solo le assegnazioni Assegnate o Scadute' });
  }

  res.json(annullata.rows[0]);
});

// ---------------------------------------------------------------
// Statistiche (requisito avanzato): solo Referente
// ---------------------------------------------------------------

// Per mese e categoria: assegnazioni, completamenti e percentuale (decisioni della sezione 7 dell'analisi).
// - il mese è quello della data di assegnazione: ogni assegnazione cade in un mese solo;
// - le annullate non contano; le scadute contano come assegnate e non completate;
// - ::int e ::float fanno arrivare i numeri come numeri nel JSON (count e round darebbero testo);
// - i nomi tra virgolette restano in camelCase, come nell'esempio della traccia.
const SELECT_STATISTICHE = `
  SELECT to_char(a.data_assegnazione, 'YYYY-MM') AS mese,
         c.categoria,
         count(*)::int AS "numeroAssegnazioni",
         sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END)::int AS "numeroCompletamenti",
         round(sum(CASE WHEN a.stato = 'Completato' THEN 1 ELSE 0 END) * 100.0 / count(*), 2)::float
           AS "percentualeCompletamento"
  FROM assegnazioni_corsi a
  JOIN corsi c ON c.corso_id = a.corso_id`;

// GET /api/statistiche/academy?mese=AAAA-MM&categoria=...&dipendente_id=...: filtri tutti facoltativi.
// Un gruppo senza assegnazioni non compare (niente divisione per zero); nessun dato → [].
app.get('/api/statistiche/academy', autentica, soloReferenti, async function (req, res) {
  const filtroMese = req.query.mese;
  const filtroCategoria = req.query.categoria;
  const filtroDipendenteId = req.query.dipendente_id;
  // Le annullate sono escluse sempre: la prima condizione non dipende dai filtri.
  const condizioni = ["a.stato <> 'Annullato'"];
  const valori = [];

  if (filtroMese !== undefined && filtroMese !== '') {
    // "2026-09" è un mese valido se "2026-09-01" è una data valida: così "2026-13" e "settembre" danno 400.
    if (typeof filtroMese !== 'string' || !dataValida(filtroMese + '-01')) {
      return res.status(400).json({ errore: 'Il filtro mese deve essere nel formato AAAA-MM' });
    }
    valori.push(filtroMese);
    condizioni.push("to_char(a.data_assegnazione, 'YYYY-MM') = $" + valori.length);
  }

  if (filtroCategoria !== undefined && filtroCategoria !== '') {
    if (typeof filtroCategoria !== 'string') {
      return res.status(400).json({ errore: 'Il filtro categoria non è valido' });
    }
    valori.push(filtroCategoria);
    condizioni.push('c.categoria = $' + valori.length);
  }

  if (filtroDipendenteId !== undefined && filtroDipendenteId !== '') {
    const dipendenteId = leggiId(filtroDipendenteId);
    if (dipendenteId === null) {
      return res.status(400).json({ errore: 'Il filtro dipendente_id non è valido' });
    }
    valori.push(dipendenteId);
    condizioni.push('a.dipendente_id = $' + valori.length);
  }

  // Nel testo della query entrano solo parti scritte qui; i valori del client passano dai segnaposto.
  const testoQuery =
    SELECT_STATISTICHE +
    ' WHERE ' +
    condizioni.join(' AND ') +
    " GROUP BY to_char(a.data_assegnazione, 'YYYY-MM'), c.categoria" +
    ' ORDER BY mese, c.categoria';

  const risultato = await pool.query(testoQuery, valori);
  res.json(risultato.rows);
});

// ---------------------------------------------------------------
// Rotte della traccia (aggiunte con /endpoint, una alla volta)
// ---------------------------------------------------------------

// Ordine dei controlli in ogni rotta:
//   400 dati non validi → 404 non esiste → 403 non è tua / ruolo sbagliato → 409 lo stato non lo permette
// Funzioni pronte: autentica, soloReferenti (da copiare per ogni ruolo), leggiCorpo(req),
// leggiId(testo), dataValida(testo), formattaUtente(riga).
// Stile: async function (req, res) { ... }, risultato.rows (non { rows }), + al posto di ${...}.

// ---------------------------------------------------------------
// Frontend
// ---------------------------------------------------------------

// Serve i file della cartella frontend/ (HTML, CSS, JavaScript) allo stesso indirizzo dell'API,
// così il browser chiama /api/... senza problemi di CORS. Pagina iniziale (/): il login.
// Sta dopo le rotte /api e prima del 404: le chiamate all'API non arrivano mai qui.
app.use(express.static(import.meta.dirname + '/../frontend', { index: 'login.html' }));

// ---------------------------------------------------------------
// Gestione degli errori (va DOPO tutte le rotte)
// ---------------------------------------------------------------

// 404: nessuna rotta corrisponde a metodo + percorso.
function rottaNonTrovata(req, res) {
  res.status(404).json({ errore: 'Rotta non trovata' });
}
app.use(rottaNonTrovata);

// 500: errore imprevisto. Express lo riconosce come gestore degli errori perché ha 4 parametri.
// Express 5 manda qui da solo gli errori delle rotte async.
function gestioneErrori(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ errore: 'JSON non valido' });
  }

  // Solo codice e messaggio: il campo detail di PostgreSQL può contenere dati personali (es. l'email).
  let codice = err.code;
  if (codice === undefined) {
    codice = '-';
  }
  console.error('Errore: ' + codice + ' ' + err.message);
  res.status(500).json({ errore: 'Errore interno del server' });
}
app.use(gestioneErrori);

function avviato() {
  console.log('API su http://localhost:' + PORT);
}
app.listen(PORT, avviato);
