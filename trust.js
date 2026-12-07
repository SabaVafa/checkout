/* ═══ Purchase assurances → „Sicher einkaufen bei Metzler“ (Kasse: Zahlungsart, Prüfen, Karte abgelehnt) ═══
   The assurance card (pane) and line (order bar) open the kit pop-up (.chk-legal, as the legal and credit pop-ups). ×, Esc
   and the backdrop close it; focus stays inside and goes back to the card. Facts from the live shop, 2026-12-07 */
(function () {
  var back = null;
  var X = '<svg aria-hidden="true" data-icon="NAV-03-schliessen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  var SHIELD = '<span class="chk-trust__disc"><svg aria-hidden="true" data-icon="USP-01-qualitaet" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg></span>';
  var PHONE = '<span class="chk-trust__disc"><svg aria-hidden="true" data-icon="SRV-15-telefon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8.6 3.5H6A2.5 2.5 0 0 0 3.5 6.2C4.2 14.3 9.7 19.8 17.8 20.5a2.5 2.5 0 0 0 2.7-2.5v-2.6a1.5 1.5 0 0 0-1.1-1.4l-3-.8a1.5 1.5 0 0 0-1.5.4l-1.2 1.2a12.5 12.5 0 0 1-4.7-4.7l1.2-1.2a1.5 1.5 0 0 0 .4-1.5l-.8-3a1.5 1.5 0 0 0-1.4-1.1z"/></svg></span>';
  var img = function (f) { return '<img src="trust/' + f + '" alt="" width="32" height="32">'; };
  var row = function (ic, h, text) {
    return '<li><span class="chk-trustm__ic">' + ic + '</span><div><p class="chk-trustm__h">' + h + '</p><p>' + text + '</p></div></li>';
  };
  var BODY = '<ul class="chk-trustm__list">' +
    row(img('ts-garantie.svg'), 'Trusted Shops Käuferschutz', 'Dank des Trusted Shops Käuferschutzes kaufen Sie sicher ein.') +
    row(SHIELD, 'Sichere Zahlung', 'Ihre Zahlungsdaten gehen verschlüsselt direkt an den Zahlungsdienst, nicht an uns. Kartenzahlungen bestätigen Sie mit 3-D&nbsp;Secure in Ihrer Banking-App.') +
    row(PHONE, 'Persönlicher Kundenservice', 'Fragen zu Ihrer Bestellung? Mo–Fr unter <a href="tel:+4971213177310">+49&nbsp;(0)&nbsp;7121 / 317&nbsp;7310</a>') +
    '</ul>';

  function close() {
    var o = document.querySelector('.chk-trustm');
    if (!o) return;
    o.remove();
    document.removeEventListener('keydown', keys);
    if (back) back.focus({ preventScroll: true });
  }
  function keys(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;
    var f = [].slice.call(document.querySelectorAll('.chk-trustm button, .chk-trustm a[href]'));
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-trust]');
    if (!b) return;
    e.preventDefault();
    close();
    back = b;
    var o = document.createElement('div');
    o.className = 'modal-overlay chk-legal chk-trustm';
    o.innerHTML = '<div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="chk-trustm-t"><div class="modal-header"><h2 class="modal-title" id="chk-trustm-t">Sicher einkaufen bei Metzler</h2><button type="button" class="chk-legal__x" aria-label="Schließen">' + X + '</button></div><div class="modal-body">' + BODY + '</div></div>';
    o.addEventListener('click', function (ev) { if (ev.target === o) close(); });
    o.querySelector('.chk-legal__x').addEventListener('click', close);
    document.body.appendChild(o);
    document.addEventListener('keydown', keys);
    o.querySelector('.chk-legal__x').focus({ preventScroll: true });
  });
})();
