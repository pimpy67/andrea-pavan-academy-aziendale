// =====================================================================
// statistiche.js – statistiche dell'Academy, solo per il Referente (statistiche.html).
// GET /api/statistiche/academy: per mese e categoria, numero di assegnazioni,
// di completamenti e percentuale. Filtri: mese (AAAA-MM), categoria, dipendente.
// Solo una tabella: la traccia non chiede grafici né totali.
// =====================================================================

const messaggio = document.getElementById('messaggio');
const corpoTabella = document.getElementById('elenco-statistiche');
const filtroMese = document.getElementById('filtro-mese');
const filtroCategoria = document.getElementById('filtro-categoria');
const filtroDipendente = document.getElementById('filtro-dipendente');

// '2026-09' → '09/2026', come le date delle altre pagine.
function formattaMese(testo) {
  const parti = testo.split('-'); // [ '2026', '09' ]
  const anno = parti[0];
  const mese = parti[1];
  return mese + '/' + anno;
}

// 66.67 → '66,67%' (virgola italiana, al massimo 2 decimali; 100 → '100%').
function formattaPercentuale(numero) {
  return numero.toLocaleString('it-IT', { maximumFractionDigits: 2 }) + '%';
}

// Una riga: i campi della risposta, con i nomi in camelCase dell'esempio della traccia.
// I numeri vanno a destra (classe numero), così le cifre si leggono in colonna.
function creaRigaStatistica(statistica) {
  const assegnazioni = creaCella('Assegnazioni', String(statistica.numeroAssegnazioni));
  assegnazioni.className = 'numero';
  const completamenti = creaCella('Completamenti', String(statistica.numeroCompletamenti));
  completamenti.className = 'numero';
  const percentuale = creaCella('Percentuale', formattaPercentuale(statistica.percentualeCompletamento));
  percentuale.className = 'numero';

  const riga = document.createElement('tr');
  riga.append(
    creaCella('Mese', formattaMese(statistica.mese)),
    creaCella('Categoria', statistica.categoria),
    assegnazioni,
    completamenti,
    percentuale,
  );
  return riga;
}

// Legge i filtri, chiama l'API e ricostruisce la tabella.
async function caricaStatistiche() {
  // Un filtro vuoto per l'API vale "nessun filtro". Il mese sbagliato (es. scritto a mano
  // in un browser senza selettore) lo controlla l'API: 400 con il suo messaggio.
  let percorso = '/statistiche/academy?mese=' + encodeURIComponent(filtroMese.value);
  percorso = percorso + '&categoria=' + encodeURIComponent(filtroCategoria.value);
  percorso = percorso + '&dipendente_id=' + encodeURIComponent(filtroDipendente.value);

  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const statistiche = await chiamaApi(percorso);

    corpoTabella.replaceChildren();
    for (const statistica of statistiche) {
      corpoTabella.append(creaRigaStatistica(statistica));
    }

    if (statistiche.length === 0) {
      mostraMessaggio(messaggio, 'Nessun dato con questi filtri.', 'info');
    } else {
      mostraMessaggio(messaggio, '');
    }
  } catch (errore) {
    corpoTabella.replaceChildren(); // niente numeri vecchi accanto a un errore
    mostraMessaggio(messaggio, errore.message, 'errore');
  }
}

async function caricaPagina() {
  // Solo il Referente: senza login si va al login, il Dipendente torna alla sua dashboard.
  const utente = proteggiPagina('Referente');
  if (utente === null) {
    return;
  }

  // Prima le tendine: categorie dai corsi e dipendenti (riempi... sono in menu.js).
  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const corsi = await chiamaApi('/corsi');
    const dipendenti = await chiamaApi('/utenti/dipendenti');
    riempiCategorie(corsi, filtroCategoria);
    riempiDipendenti(dipendenti, filtroDipendente);
  } catch (errore) {
    mostraMessaggio(messaggio, errore.message, 'errore');
    return;
  }

  await caricaStatistiche();

  // Ogni cambio di un filtro ricarica la tabella.
  filtroMese.addEventListener('change', caricaStatistiche);
  filtroCategoria.addEventListener('change', caricaStatistiche);
  filtroDipendente.addEventListener('change', caricaStatistiche);
}

caricaPagina();
