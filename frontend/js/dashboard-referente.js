// =====================================================================
// dashboard-referente.js – dashboard del Referente (dashboard-referente.html).
// I collegamenti alle sue funzioni sono già scritti nell'HTML: qui c'è solo
// il controllo di login e ruolo e il saluto. Nessuna chiamata all'API:
// nome e ruolo sono già nella sessione salvata al login.
// =====================================================================

function caricaPagina() {
  // Solo il Referente: senza login si va al login, il Dipendente torna alla sua dashboard.
  const utente = proteggiPagina('Referente');
  if (utente === null) {
    return; // la pagina sta già cambiando
  }

  // textContent: il nome arriva dall'API (al login) e non va mai letto come HTML.
  document.getElementById('saluto').textContent = 'Ciao, ' + utente.nome;
}

caricaPagina();
