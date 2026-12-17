/* ═══ Kasse · Schritt 3 „Prüfen“ — Karte abgelehnt (Prototyp) ═══
   Runs after zahlungsart.js (Prüfen base, payment tiles, card form, window.chkToast, window.chkCardInvalid). No network requests.
   1st „Zahlungspflichtig bestellen“: spinner, then the bank declines → the error alert on top (focused) and the ways to pay.
   2nd: the chosen way goes through → the order confirmation. #abgelehnt in the address opens the declined state at once */
(function () {
  var dec = document.getElementById('dec');
  if (!dec) return;
  var alertBox = dec.querySelector('.dec__alert'),
      paidLabel = document.querySelector('[data-paid-label]'), paidLogo = document.querySelector('[data-paid-logo]');
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var declined = false;
  /* „Hilfe zur Zahlung“ in the alert: not connected yet (user, 17 Dec 2026) — the link stays put */
  var help = dec.querySelector('[data-help-pay]');
  if (help) help.addEventListener('click', function (e) { e.preventDefault(); });

  /* the review row „Zahlungsart“ follows the choice (a new card shows its detected brand) */
  function mirror() {
    var r = dec.querySelector('.pay-opt__in:checked');
    if (!r) return;
    var tile = r.closest('.pay-opt'), logo = tile.querySelector('.pay-opt__end .chk-logo > span'), label = r.getAttribute('data-label');
    if (r.value === 'Kredit- und Debitkarte') {   /* the recognised card from the row above the number; a logo only from the kit */
      var on = dec.querySelector('[data-brand].is-on'), kit = on && /^(visa|mastercard|ae)$/.test(on.getAttribute('data-brand'));
      label = on ? on.querySelector('img').alt + ' (neue Karte)' : 'Neue Karte';
      logo = kit ? { className: 'pay-' + on.getAttribute('data-brand') } : null;
    }
    paidLabel.innerHTML = label;
    paidLogo.className = logo ? logo.className : '';
    paidLogo.parentNode.style.opacity = logo ? '' : '0';
  }
  dec.addEventListener('change', mirror);
  dec.addEventListener('input', function (e) { if (e.target.id === 'cc-num') mirror(); });

  /* both order buttons (summary + phone bar): spinner and „Zahlung wird geprüft …“, no second order while busy */
  var btns = [].slice.call(document.querySelectorAll('[data-order]')), labels = btns.map(function (b) { return b.innerHTML; });
  function busy(on) {
    btns.forEach(function (b, i) {
      b.classList.toggle('is-busy', on);
      if (on) { b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-busy', 'true'); b.innerHTML = '<span class="chk-spin" aria-hidden="true"></span><span>Zahlung wird geprüft …</span>'; }
      else { b.removeAttribute('aria-disabled'); b.removeAttribute('aria-busy'); b.innerHTML = labels[i]; }
    });
  }

  function decline() {
    declined = true;
    dec.hidden = false;
    dec.classList.remove('is-new'); void dec.offsetWidth; dec.classList.add('is-new');
    alertBox.scrollIntoView({ block: 'start', behavior: still ? 'auto' : 'smooth' });
    alertBox.focus({ preventScroll: true });   /* read out once; the role="alert" does the rest */
    mirror();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-order]');
    if (!b) return;
    e.preventDefault();
    e.stopPropagation();   /* the base script's demo order does not run here */
    if (b.classList.contains('is-busy')) return;
    var r = dec.querySelector('.pay-opt__in:checked');
    /* after the decline nothing is preselected (user, 8 Dec 2026): no choice yet → the list is marked, the first way gets the focus */
    if (declined && !r) { if (window.chkPayMissing) window.chkPayMissing(true); return; }
    if (declined && r && r.value === 'Kredit- und Debitkarte' && window.chkCardInvalid && window.chkCardInvalid()) return;
    busy(true);
    setTimeout(function () {
      busy(false);
      if (!declined) { decline(); return; }
      /* the chosen way went through: the confirmation (paid orders say with what; Vorkasse shows the transfer) */
      var vorkasse = r && r.value === 'Vorkasse Überweisung';
      window.chkGo('bestaetigung', vorkasse ? '' : '?zahlung=' + encodeURIComponent(paidLabel.textContent.replace(/\s+/g, ' ').trim()));
    }, 1600);
  }, true);

  if (location.hash === '#abgelehnt') decline();
})();
