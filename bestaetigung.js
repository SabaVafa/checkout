/* the order is placed: the next checkout starts at „Adresse“ with no step reached (see the step bar script) */
try { sessionStorage.removeItem('chk-reached'); } catch (e) {}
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

  /* the order date in the ticket and in „So geht es weiter“ */
  var today = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  [].forEach.call(document.querySelectorAll('[data-today]'), function (d) { d.textContent = today; });

  /* the left pane sticks right under the shop header at its CURRENT height: scrolling down, the kit header folds to its logo
     row (trust bar and category menu slide away) — --ok-hdr follows the visible bottom of its fixed rows (user: „scrolling down,
     huge space“) */
  function hdrBottom() {
    var b = 0;
    [].forEach.call(document.querySelectorAll('.hdr-row1, .hdr-row2, header.nav'), function (e) {   /* looked up each time: bundle.js draws the header after this script */
      var cs = getComputedStyle(e);
      if (cs.position !== 'fixed' || cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return;   /* a row the compact header hides in place (invisible, still 151px tall) does not count — user: „scrolling down, blank space“ */
      var r = e.getBoundingClientRect();
      if (r.height && r.bottom > b) b = r.bottom;
    });
    document.documentElement.style.setProperty('--ok-hdr', Math.max(0, b) / 16 + 'rem');
  }
  /* the header moves AFTER the scroll event (its own handler, then a slide; on some screens it hides completely — user: „issue“,
     the card hung 100px under an empty top): measure every frame while scrolling and for 0.8s after, and whenever the header's
     rows change their class or style */
  var hdrUntil = 0, hdrLoop = false;
  function hdrFrame() {
    hdrBottom();
    if (performance.now() < hdrUntil) requestAnimationFrame(hdrFrame); else hdrLoop = false;
  }
  function hdrSoon() {
    hdrUntil = performance.now() + 800;
    if (!hdrLoop) { hdrLoop = true; requestAnimationFrame(hdrFrame); }
  }
  window.addEventListener('scroll', hdrSoon, { passive: true });
  window.addEventListener('resize', hdrSoon);
  window.addEventListener('load', hdrSoon);
  function hdrWatch() {
    hdrSoon();
    if ('MutationObserver' in window) new MutationObserver(hdrSoon).observe(document.body, { attributes: true, subtree: true, attributeFilter: ['class', 'style'] });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hdrWatch); else hdrWatch();
  document.addEventListener('transitionend', hdrSoon);
  hdrSoon();

  /* the kit sizes its header spacer on every resize from the header's CURRENT height. On iPhones the address bar resizes the
     window while scrolling, after the kit has hidden the trust bar (scrolled > 150px): the spacer shrank to the 50px compact
     header and, back at the top, the full 90px header covered the thank-you card — it looked stuck (user 2026-12-11). Keep the
     spacer at the tallest header seen for this width (the kit file stays untouched) */
  var spMax = 0, spW = window.innerWidth;
  function spacerGuard() {
    var sp = document.querySelector('.metzler-header-spacer');
    if (!sp) return;
    if (window.innerWidth !== spW) { spW = window.innerWidth; spMax = 0; sp.style.minHeight = ''; }   /* rotation / a real resize: measure afresh */
    var h = sp.getBoundingClientRect().height;
    if (h > spMax) { spMax = h; sp.style.minHeight = spMax / 16 + 'rem'; }   /* min-height wins over the kit's smaller inline height */
  }
  window.addEventListener('resize', function () { setTimeout(spacerGuard, 0); });   /* after the kit's own resize handler */
  window.addEventListener('load', spacerGuard);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(spacerGuard);
  setTimeout(spacerGuard, 0);

  /* paid orders (?zahlung=Visa%20••••%201111): no transfer card; the ticket says „Zahlung: Bezahlt mit … · Betrag“ (UX review
     2026-12-18 — no own card, the progress bar's ticked „Zahlung“ says it too); the details name the method */
  var paid = new URLSearchParams(location.search).get('zahlung');
  if (paid) {
    $('[data-pay-vorkasse]').hidden = true;
    $('[data-pay-paid]').hidden = false;
    $('[data-paid-with]').textContent = paid;
    [].forEach.call(document.querySelectorAll('[data-pay-label]'), function (d) { d.textContent = paid; });   /* the left pane and the phone copy */
    /* „So geht es weiter“ as the payment mail (02): Bestellung done, Zahlung current, Produktion next */
    var SR = { done: ', erledigt', now: ', erledigt – aktueller Stand', next: ', als Nächstes', later: '' };
    ['done', 'now', 'next', 'later', 'later'].forEach(function (st, i) {
      var li = document.querySelectorAll('.ok-track__step')[i];
      if (!li) return;
      li.setAttribute('data-state', st);
      if (st === 'now') li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      li.querySelector('[data-track-sr]').textContent = SR[st];
    });
    var nowOpen = $('[data-now-open]'), nowPaid = $('[data-now-paid]');
    if (nowOpen && nowPaid) { nowOpen.hidden = true; nowPaid.hidden = false; }
  }

  /* GiroCode (EPC QR, EPC069-12 v002): BCD / 002 / 1 (UTF-8) / SCT / BIC / name / IBAN / EUR amount / purpose / ref / text.
     Built from the same values as the table; desktop and tablet show it — on a phone the page and the banking app share one
     screen, so it opens only from „QR-Code anzeigen“ (a second device, or an app that reads a screenshot). No library
     (blocked CDN): no box, no link, the table stays */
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
      var more = $('[data-qr-more]');
      if (more) {
        more.hidden = false;
        /* opens and closes in the checkout's drop-down motion (zahlungsart.js: time by distance, soft ease-out to open, a
           closing box 20 % quicker); the grid's row gap above it moves with it, so the link under it glides */
        var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        more.addEventListener('click', function () {
          var open = more.getAttribute('aria-expanded') !== 'true';
          more.setAttribute('aria-expanded', String(open));
          more.textContent = open ? 'QR-Code ausblenden' : 'QR-Code anzeigen';
          var grid = qrBox.parentNode;
          if (qrBox._anim) { var run = qrBox._anim; qrBox._anim = null; run.forEach(function (x) { x.cancel(); }); }
          qrBox.classList.add('is-open');
          if (still || !qrBox.animate) { qrBox.classList.toggle('is-open', open); return; }
          var gap = parseFloat(getComputedStyle(grid).rowGap) || 0, h = qrBox.offsetHeight, cs = getComputedStyle(qrBox);
          var ms = Math.min(420, Math.max(240, 200 + h * 0.3));
          var full = { height: h + 'px', paddingTop: cs.paddingTop, paddingBottom: cs.paddingBottom, borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth, opacity: 1 };
          var shut = { height: '0px', paddingTop: '0px', paddingBottom: '0px', borderTopWidth: '0px', borderBottomWidth: '0px', opacity: 0 };
          var t = open
            ? { duration: ms, easing: 'cubic-bezier(0.33, 0, 0.2, 1)' }
            : { duration: Math.round(ms * 0.8), easing: 'cubic-bezier(0.4, 0, 0.2, 1)', fill: 'forwards' };
          qrBox.style.overflow = 'hidden'; qrBox.style.boxSizing = 'border-box';
          /* the grid's gap above the code (a negative margin cannot shrink a grid gap) grows with it: the link never jumps */
          var g0 = { rowGap: '0px' }, g1 = { rowGap: gap + 'px' };
          var a = qrBox.animate(open ? [shut, full] : [full, shut], t), b = grid.animate(open ? [g0, g1] : [g1, g0], t);
          var both = qrBox._anim = [a, b];
          a.finished.then(function () {
            if (qrBox._anim !== both) return;
            qrBox._anim = null; qrBox.style.overflow = ''; qrBox.style.boxSizing = '';
            if (!open) qrBox.classList.remove('is-open');
            both.forEach(function (x) { x.cancel(); });
          }, function () {});
        });
      }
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
    /* „✓ Kopiert“ pill above the button (user 2026-12-11: the bare tick looked plain); the button's label carries it for screen readers */
    var tip = document.createElement('span');
    tip.className = 'ok-copy__tip'; tip.setAttribute('aria-hidden', 'true');
    tip.innerHTML = (b.querySelector('.ok-copy__done') || {}).innerHTML + '<span>Kopiert</span>';
    b.appendChild(tip);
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

  /* the account (user: login / signup from one button in the thank-you card, in a pop-up): the kit login modal as a native
     <dialog> (focus stays inside, Esc closes, focus returns to the button) with the kit Tabs „Konto anlegen“ | „Anmelden“.
     Both buttons say „Bestellstatus ansehen“: a guest gets this dialog; done (or ?konto=1 in the prototype = logged in) the
     button is the link to the account's orders */
  var dlg = $('#ok-auth'), openBtn = $('[data-auth-open]'), member = $('[data-member]');
  function asMember(msg) { openBtn.hidden = true; member.hidden = false; if (msg) toast(msg); }
  if (new URLSearchParams(location.search).get('konto')) asMember();
  var tabs = [].slice.call(dlg.querySelectorAll('[role="tab"]'));
  function panelOf(t) { return document.getElementById(t.getAttribute('aria-controls')); }
  function firstField(p) { return p.querySelector('input:not([readonly])'); }
  function current() { return tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0]; }
  /* the switch (user 2026-12-18: „smooth and professional“): ONE teal ink under the tabs glides to the chosen tab (CSS
     transition; the tab text colour turns with it), and the panels cross-fade in the grid cell they share — the old one fades
     out with a 6px slide against the direction of travel, the new one follows from 6px on the other side. A switch mid-way
     starts from what is on screen (never both panels at full, never one left half-faded); reduced motion: a plain swap */
  var bar = dlg.querySelector('[role="tablist"]'), calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var EASE_OUT = 'cubic-bezier(0.2, 0, 0, 1)', EASE_IN_OUT = 'cubic-bezier(0.4, 0, 0.2, 1)', runs = [];
  var ink = document.createElement('span');
  ink.className = 'ok-auth__ink'; ink.setAttribute('aria-hidden', 'true');
  bar.appendChild(ink); bar.classList.add('has-ink');   /* the tabs' own underline gives way to the ink */
  function placeInk(jump) {   /* jump: no glide (on open, on a resize) */
    if (!bar.offsetWidth) return;   /* the closed pop-up: placed when it opens */
    var t = current(), b = bar.getBoundingClientRect(), r = t.getBoundingClientRect();
    var k = b.width / parseFloat(getComputedStyle(bar).width) || 1;   /* the pop-up's lift scales it while it opens (offsetWidth would round) */
    if (jump) bar.classList.add('is-still');
    ink.style.width = r.width / k / 16 + 'rem';
    ink.style.transform = 'translateX(' + ((r.left - b.left) / k - bar.clientLeft) / 16 + 'rem)';
    if (jump) { void ink.offsetWidth; bar.classList.remove('is-still'); }
  }
  if (window.ResizeObserver) { var ro = new ResizeObserver(function () { placeInk(true); }); ro.observe(bar); tabs.forEach(function (t) { ro.observe(t); }); }
  else window.addEventListener('resize', function () { placeInk(true); });
  function settle() {   /* ends a running switch at once: the old panel hidden for good, the new one at rest */
    runs.forEach(function (a) { a.onfinish = null; a.cancel(); });
    runs = [];
    tabs.forEach(function (x) { var p = panelOf(x); p.classList.remove('is-leaving'); p.inert = false; });
  }
  function seen(p) {   /* how the panel looks right now: [opacity, transform] (hidden and not fading out = gone) */
    if (p.hidden && !p.classList.contains('is-leaving')) return ['0', 'none'];
    var cs = getComputedStyle(p);
    return [cs.opacity, cs.transform];
  }
  function select(t, focusTab) {
    var from = current();
    if (t === from) { if (focusTab) t.focus(); return; }
    var out = panelOf(from), inn = panelOf(t), motion = !!out.animate && !(calm && calm.matches);
    var so = motion ? seen(out) : null, si = motion ? seen(inn) : null;   /* read before a running switch is cut */
    settle();
    tabs.forEach(function (x) {
      var on = x === t;
      x.setAttribute('aria-selected', on ? 'true' : 'false');
      x.tabIndex = on ? 0 : -1;
      x.classList.toggle('tabs__tab--active', on);
      panelOf(x).hidden = !on;
    });
    placeInk(!motion);
    if (focusTab) t.focus();
    if (!motion) return;
    /* the old panel stays on screen while it fades, but is out of reach at once (no focus, not read out, no clicks) */
    var dir = tabs.indexOf(t) > tabs.indexOf(from) ? 1 : -1, px = function (n) { return 'translateX(' + n * dir / 16 + 'rem)'; };
    out.classList.add('is-leaving'); out.inert = true;
    var a = out.animate([{ opacity: so[0], transform: so[1] }, { opacity: 0, transform: px(-6) }], { duration: 140, easing: EASE_IN_OUT, fill: 'forwards' });
    var b = inn.animate([{ opacity: si[0], transform: si[0] === '0' ? px(6) : si[1] }, { opacity: 1, transform: 'none' }],
      { duration: 240, delay: si[0] === '0' ? 100 : 0, easing: EASE_OUT, fill: 'backwards' });   /* enters as the old one is almost gone */
    a.onfinish = function () { out.classList.remove('is-leaving'); out.inert = false; a.cancel(); };   /* hidden first, then the held 0 let go: no flash */
    b.onfinish = function () { runs = []; };
    runs = [a, b];
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {   /* arrow keys move between the two tabs (ARIA tabs pattern) */
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      if (e.repeat && runs.length) return;   /* a held arrow key: one switch at a time, no flicker */
      select(tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
    });
  });
  dlg.addEventListener('close', settle);   /* closed mid-switch: it opens again at rest */
  openBtn.addEventListener('click', function () {
    settle();
    dlg.showModal();
    placeInk(true);
    var p = panelOf(tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0]);
    var f = p.id === 'ok-login' ? $('#ok-li-pw') : firstField(p);   /* login: the e-mail is filled in, so the password */
    if (f) f.focus();
  });
  dlg.querySelector('[data-auth-close]').addEventListener('click', function () { dlg.close(); });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   /* a click on the backdrop */

  /* kit field errors (the field's red line + message on its border) */
  function fieldErr(input, msg) {
    var w = input.closest('.field-wrapper'), e = w.querySelector('.field__error');
    w.classList.toggle('field--error', !!msg);
    input.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (!msg) { if (e) e.remove(); return true; }
    if (!e) { e = document.createElement('span'); e.className = 'field__error'; e.id = input.id + '-e'; w.appendChild(e); }
    e.textContent = msg;
    return false;
  }
  /* show / hide the password, as on the address step */
  [].forEach.call(dlg.querySelectorAll('[data-eye]'), function (eye) {
    var pw = eye.parentNode.querySelector('input');
    eye.addEventListener('click', function () {
      var show = pw.type === 'password';
      pw.type = show ? 'text' : 'password';
      eye.setAttribute('aria-pressed', show ? 'true' : 'false');
      eye.setAttribute('aria-label', show ? 'Passwort verbergen' : 'Passwort anzeigen');
    });
  });
  var regPw = $('#ok-pw'), liMail = $('#ok-li-mail'), liPw = $('#ok-li-pw');
  function regCheck() { var v = regPw.value.trim(); return fieldErr(regPw, !v ? 'Bitte wählen Sie ein Passwort' : v.length < 8 ? 'Mindestens 8 Zeichen' : ''); }
  regPw.addEventListener('input', function () { if (regPw.getAttribute('aria-invalid') === 'true') regCheck(); });
  $('#ok-acc').addEventListener('submit', function (e) {
    e.preventDefault();
    if (!regCheck()) { regPw.focus(); return; }
    dlg.close();
    asMember('Ihr Kundenkonto ist angelegt – die Bestellung ist darin gespeichert.');
  });
  $('#ok-login').addEventListener('submit', function (e) {
    e.preventDefault();
    var okMail = fieldErr(liMail, !liMail.value.trim() ? 'Bitte E-Mail-Adresse eingeben' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(liMail.value.trim()) ? '' : 'Bitte gültige E-Mail-Adresse eingeben');
    var okPw = fieldErr(liPw, liPw.value ? '' : 'Bitte Passwort eingeben');
    if (!okMail) { liMail.focus(); return; }
    if (!okPw) { liPw.focus(); return; }
    dlg.close();
    asMember('Sie sind angemeldet – die Bestellung ist in Ihrem Konto gespeichert.');
  });

  /* print (blocked in some previews: then a note) */
  [].forEach.call(document.querySelectorAll('[data-print]'), function (b) {   /* the thank-you card */
    b.addEventListener('click', function () {
      try { window.print(); } catch (e) { toast('Drucken ist in dieser Vorschau nicht möglich – im Shop öffnet sich hier der Druckdialog.'); }
    });
  });
})();
