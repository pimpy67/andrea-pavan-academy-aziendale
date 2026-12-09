// =====================================================================
// corso-form.js – nuovo corso o modifica di un corso, solo Referente (corso-form.html).
// corso-form.html       → form vuoto, Salva fa POST /api/corsi
// corso-form.html?id=3  → form riempito con GET /api/corsi/3, Salva fa PUT /api/corsi/3
// Dopo il salvataggio si torna al catalogo: corsi.html?salvato=1 mostra la conferma.
// =====================================================================

const modulo = document.getElementById('modulo-corso');
const messaggio = document.getElementById('messaggio');
const pulsante = document.getElementById('pulsante-salva');
const titoloForm = document.getElementById('titolo-form');

// L'id del corso arriva dall'indirizzo (?id=3). Se manca, get restituisce null: è un corso nuovo.
const parametri = new URLSearchParams(location.search);
const idCorso = parametri.get('id');

// Solo in modifica: chiede il corso all'API e mette i suoi valori nei campi.
async function caricaCorso() {
  mostraMessaggio(messaggio, 'Caricamento...', 'info');
  try {
    const corso = await chiamaApi('/corsi/' + encodeURIComponent(idCorso));

    modulo.titolo.value = corso.titolo;
    modulo.descrizione.value = '';
    if (corso.descrizione !== null) {
      modulo.descrizione.value = corso.descrizione;
    }
    modulo.categoria.value = corso.categoria;
    modulo.durata_ore.value = corso.durata_ore;
    modulo.obbligatorio.checked = corso.obbligatorio;
    modulo.attivo.checked = corso.attivo; // togliendo o mettendo la spunta si disattiva o riattiva

    mostraMessaggio(messaggio, '');
  } catch (errore) {
    // 400 "Id non valido" o 404 "Corso non trovato": il form non serve, lo si nasconde.
    mostraMessaggio(messaggio, errore.message, 'errore');
    modulo.hidden = true;
  }
}

// Invio del form: al posto dell'invio classico si chiama l'API (POST per il nuovo, PUT per la modifica).
async function salvaCorso(evento) {
  evento.preventDefault();

  // I nomi dei campi sono quelli che l'API si aspetta nel corpo.
  // durata_ore va mandata come numero (Number): l'API rifiuta il testo "4".
  // obbligatorio e attivo sono vero/falso: la spunta della casella.
  const dati = {
    titolo: modulo.titolo.value.trim(),
    descrizione: modulo.descrizione.value.trim(),
    categoria: modulo.categoria.value.trim(),
    durata_ore: Number(modulo.durata_ore.value),
    obbligatorio: modulo.obbligatorio.checked,
    attivo: modulo.attivo.checked,
  };

  let metodo = 'POST';
  let percorso = '/corsi';
  if (idCorso !== null) {
    metodo = 'PUT';
    percorso = '/corsi/' + encodeURIComponent(idCorso);
  }

  pulsante.disabled = true; // niente doppio clic: si creerebbero due corsi
  mostraMessaggio(messaggio, 'Salvataggio in corso...', 'info');
  try {
    await chiamaApi(percorso, { metodo: metodo, corpo: dati });
    location.href = 'corsi.html?salvato=1';
  } catch (errore) {
    // es. 400 "Titolo obbligatorio" (solo spazi), "La durata deve essere un numero intero maggiore di zero"
    mostraMessaggio(messaggio, errore.message, 'errore');
    pulsante.disabled = false;
  }
}

async function caricaPagina() {
  // Solo il Referente: senza login si va al login, il Dipendente torna alla sua dashboard.
  const utente = proteggiPagina('Referente');
  if (utente === null) {
    return;
  }

  modulo.addEventListener('submit', salvaCorso);

  if (idCorso !== null) {
    titoloForm.textContent = 'Modifica corso';
    await caricaCorso();
  }
}

caricaPagina();
