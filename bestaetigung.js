/* ═══ Kasse · Bestellbestätigung (Prototyp) ═══
   Runs after zahlungsart.js (shell: summary, legal pop-ups, window.chkToast). No network requests.
   The heading takes focus once (screen readers announce the order); today's date in the timeline; ?zahlung=<label> (from the
   card-declined page) shows a paid order instead of the transfer; copy buttons; the account from just a password; print */
(function () {
  var page = document.querySelector('.ok');
  if (!page) return;
  var $ = function (s) { return document.querySelector(s); };
  var toast = function (t) { if (window.chkToast) window.chkToast(t); };

  /* the order is announced once: the heading takes focus without scrolling */
  var h1 = $('.ok-hero__h');
  if (h1) h1.focus({ preventScroll: true });

  /* the order date in the hero line */
  var today = $('[data-today]');
  if (today) today.textContent = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

  /* the left pane sticks right under the shop header at its CURRENT height: scrolling down, the kit header folds to its logo
     row (trust bar and category menu slide away) — --ok-hdr follows the visible bottom of its fixed rows (user: „scrolling down,
     huge space“) */
  function hdrBottom() {
    var b = 0;
    [].forEach.call(document.querySelectorAll('.hdr-row1, .hdr-row2, header.nav'), function (e) {   /* looked up each time: bundle.js draws the header after this script */
      if (getComputedStyle(e).position !== 'fixed') return;
      var r = e.getBoundingClientRect();
      if (r.height && r.bottom > b) b = r.bottom;
    });
    document.documentElement.style.setProperty('--ok-hdr', Math.max(0, b) / 16 + 'rem');
  }
  var hdrRaf = 0;
  function hdrSoon() { if (!hdrRaf) hdrRaf = requestAnimationFrame(function () { hdrRaf = 0; hdrBottom(); }); }
  window.addEventListener('scroll', hdrSoon, { passive: true });
  window.addEventListener('resize', hdrSoon);
  window.addEventListener('load', hdrSoon);
  document.addEventListener('DOMContentLoaded', hdrSoon);
  document.addEventListener('transitionend', hdrSoon);   /* the rows slide: measure again when they arrive */
  hdrSoon();

  /* paid orders (?zahlung=Visa%20••••%201111): „Zahlung erfolgreich“ instead of the transfer; the details name the method */
  var paid = new URLSearchParams(location.search).get('zahlung');
  if (paid) {
    $('[data-pay-vorkasse]').hidden = true;
    $('[data-pay-paid]').hidden = false;
    $('[data-paid-with]').textContent = paid;
    [].forEach.call(document.querySelectorAll('[data-pay-label]'), function (d) { d.textContent = paid; });   /* the left pane and the phone copy */
  }

  /* GiroCode (EPC QR, EPC069-12 v002): BCD / 002 / 1 (UTF-8) / SCT / BIC / name / IBAN / EUR amount / purpose / ref / text.
     Built from the same values as the table; desktop and tablet only (CSS) — on a phone the page and the banking app share
     one screen. No library (blocked CDN): no box, the table stays */
  var qrBox = $('[data-qr]');
  if (qrBox && !paid && window.qrcode) {
    var d = qrBox.dataset;
    var epc = ['BCD', '002', '1', 'SCT', d.bic, d.name, d.iban, 'EUR' + d.amount, '', '', d.ref, ''].join('\n');
    try {
      var qr = window.qrcode(0, 'M');
      qr.addData(epc);
      qr.make();
      qrBox.querySelector('[data-qr-code]').innerHTML = qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
      qrBox.hidden = false;
    } catch (err) { /* the table is enough */ }
  }

  /* copy: the clipboard API, else a hidden field + execCommand (sandboxed previews); the button shows the tick and is named
     „… kopiert“ for 1.8s */
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text).catch(function () { return legacy(text); });
    return legacy(text);
  }
  function legacy(text) {
    return new Promise(function (ok, no) {
      var t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      var done = false;
      try { done = document.execCommand('copy'); } catch (e) { /* blocked */ }
      t.remove();
      if (done) ok(); else no();
    });
  }
  [].forEach.call(document.querySelectorAll('[data-copy]'), function (b) {
    b.addEventListener('click', function () {
      var label = b.getAttribute('aria-label').replace(' kopieren', '');
      copyText(b.getAttribute('data-copy')).then(function () {
        b.classList.add('is-done');
        b.setAttribute('aria-label', label + ' kopiert');
        clearTimeout(b._t);
        b._t = setTimeout(function () { b.classList.remove('is-done'); b.setAttribute('aria-label', label + ' kopieren'); }, 1800);
      }, function () { toast(label + ': ' + b.getAttribute('data-copy') + ' – bitte manuell kopieren.'); });
    });
  });

  /* account from just a password (kit field, kit error) — guests only; a logged-in customer (?konto=1 in the prototype) gets
     the way to „Meine Bestellungen“ instead */
  var form = $('#ok-acc'), pw = $('#ok-pw');
  if (new URLSearchParams(location.search).get('konto')) { form.hidden = true; $('[data-member]').hidden = false; }
  function mark(show) {
    var w = pw.parentNode, e = w.querySelector('.field__error'), bad = pw.value.trim().length < 8;
    if (!show && !w.classList.contains('field--error')) return !bad;
    w.classList.toggle('field--error', bad);
    pw.setAttribute('aria-invalid', bad ? 'true' : 'false');
    if (!bad) { if (e) e.remove(); return true; }
    if (!e) { e = document.createElement('span'); e.className = 'field__error'; e.id = 'ok-pw-e'; w.appendChild(e); }
    e.textContent = pw.value.trim() ? 'Mindestens 8 Zeichen' : 'Bitte wählen Sie ein Passwort';
    return false;
  }
  pw.addEventListener('input', function () { mark(false); });
  /* show / hide, as on the address step */
  var eye = form.querySelector('[data-eye]');
  eye.addEventListener('click', function () {
    var show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    eye.setAttribute('aria-pressed', show ? 'true' : 'false');
    eye.setAttribute('aria-label', show ? 'Passwort verbergen' : 'Passwort anzeigen');
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!mark(true)) { pw.focus(); return; }
    form.hidden = true;
    var done = form.parentNode.querySelector('.ok-acc__done');
    done.hidden = false;
  });

  /* print (blocked in some previews: then a note) */
  [].forEach.call(document.querySelectorAll('[data-print]'), function (b) {   /* hero (phones) + side pane (desktop) */
    b.addEventListener('click', function () {
      try { window.print(); } catch (e) { toast('Drucken ist in dieser Vorschau nicht möglich – im Shop öffnet sich hier der Druckdialog.'); }
    });
  });
})();
