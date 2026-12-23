/* ═══ Kasse · Schritt 1 „Adresse“ (Prototyp) ═══
   Runs after zahlungsart.js (shell: summary, voucher, order bar, legal pop-ups, window.chkToast). No network requests.
   Privatkunde | Firma, delivery address, account and Adresszusatz open smoothly; „Musterstraße 12“ in Straße moves the 12 to
   Hausnr.; the PLZ fills the Ort (demo list — the shop uses its PLZ lookup); e-mail typos get a one-tap fix; the PLZ rule follows
   the country; fields are checked when left, „Weiter zur Zahlungsart“ (page or order bar) checks all, jumps to the first problem or opens step 2 */
(function () {
  var form = document.getElementById('adr-form');
  if (!form) return;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };

  /* open / close, in layers (interruptible; reduced motion = instant):
     open  — the height grows on a decelerating curve (340ms); the content follows 60ms later, item by item (40ms apart),
             fading in and settling 6px down → up; a panel that ends below the visible area (or behind the phone's order bar)
             is scrolled gently into view
     close — the content fades out first (140ms), then the height folds on an ease-in-out curve (260ms)
     startH: the height the panel grows from (the Adresszusatz link it replaces), so the row never jumps */
  var EASE_OUT = 'cubic-bezier(0.2, 0, 0, 1)', EASE_IN_OUT = 'cubic-bezier(0.4, 0, 0.2, 1)';
  function items(el) {
    if (el.classList.contains('field-wrapper') || el.classList.contains('alert')) return [];   /* a single field / note: the panel fades as one (the label has its own transform) */
    var kids = el.children.length === 1 && el.firstElementChild.children.length ? el.firstElementChild.children : el.children;
    return [].slice.call(kids).filter(function (k) { return !k.hidden; });
  }
  function reveal(el) {
    var bar = document.querySelector('.chk-bar'), limit = innerHeight;
    if (bar && getComputedStyle(bar).display !== 'none') limit = Math.min(limit, bar.getBoundingClientRect().top);
    var r = el.getBoundingClientRect(), over = r.bottom + 16 - limit;
    if (over > 0) window.scrollBy({ top: Math.min(over, r.top - 96), behavior: still ? 'auto' : 'smooth' });
  }
  function slide(el, open, done, startH) {
    var from = el.hidden ? (startH || 0) : el.getBoundingClientRect().height;
    if (el._anims) { el._anims.forEach(function (a) { a.onfinish = null; a.cancel(); }); el._anims = null; }
    if (still || !el.animate) { el.hidden = !open; if (done) done(); return; }
    el.hidden = false;
    var cs = getComputedStyle(el), mt = cs.marginTop, to = open ? el.getBoundingClientRect().height : 0;
    var box0 = { height: from + 'px' }, box1 = { height: to + 'px' };
    if (parseFloat(mt) > 0) { box0.marginTop = from ? mt : '0px'; box1.marginTop = to ? mt : '0px'; }
    ['paddingTop', 'paddingBottom'].forEach(function (p) {   /* padded panels (the note) start and end at 0, not at their padding */
      if (parseFloat(cs[p]) > 0) { box0[p] = from && !startH ? cs[p] : '0px'; box1[p] = to ? cs[p] : '0px'; }
    });
    var parts = items(el), whole = !parts.length;
    if (whole) { box0.opacity = from && !startH ? 1 : 0; box1.opacity = to ? 1 : 0; }
    el.style.overflow = 'hidden';
    var ms = open ? 340 : 260, lead = open ? 0 : (whole ? 0 : 120), total = ms + lead;
    var box = el.animate([box0, box1], { duration: ms, delay: lead, easing: open ? EASE_OUT : EASE_IN_OUT, fill: 'both' });   /* holds the end state until the clean-up: no flash back to full height */
    var fades = parts.map(function (p, i) {
      return open
        ? p.animate([{ opacity: 0, transform: 'translateY(-0.375rem)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 60 + i * 40, easing: EASE_OUT, fill: 'backwards' })
        : p.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, easing: 'linear', fill: 'forwards' });
    });
    if (open && parts.length) total = Math.max(total, 60 + (parts.length - 1) * 40 + 260);
    var anims = el._anims = [box].concat(fades);
    var end = function () {
      if (el._anims !== anims) return;
      el._anims = null;
      anims.forEach(function (a) { a.onfinish = null; a.cancel(); });
      el.style.overflow = '';
      if (!open) el.hidden = true;
      else reveal(el);
      if (done) done();
    };
    setTimeout(end, total + 40);
  }

  /* kit checkboxes: the box follows the input */
  [].forEach.call(form.querySelectorAll('.pay-card__same-in'), function (c) {
    c.addEventListener('change', function () { c.nextElementSibling.classList.toggle('checked-filter', c.checked); });
  });
  $('adr-same').addEventListener('change', function () {
    slide($('s-block'), !this.checked);
    if (!this.checked) setTimeout(function () { $('s-vn').focus({ preventScroll: true }); }, 50);
  });
  $('adr-news').addEventListener('change', function () { slide($('adr-news-note'), this.checked); });
  $('adr-acc').addEventListener('change', function () {
    slide($('adr-pw-w'), this.checked);
    if (this.checked) setTimeout(function () { $('adr-pw').focus({ preventScroll: true }); }, 50);
  });

  /* Privatkunde | Firma */
  [].forEach.call(form.querySelectorAll('.adr-type__in'), function (r) {
    r.addEventListener('change', function () {
      [].forEach.call(form.querySelectorAll('.adr-type__opt'), function (o) {
        var on = o.querySelector('input').checked;
        o.classList.toggle('is-checked', on);
        o.querySelector('.radio').classList.toggle('active', on);
      });
      slide($('adr-firm'), r.value === 'firma' && r.checked);
    });
  });

  /* Adresszusatz behind its link */
  [].forEach.call(form.querySelectorAll('[data-more]'), function (b) {
    b.addEventListener('click', function () {
      var w = $(b.getAttribute('aria-controls')), row = b.parentNode, h = row.getBoundingClientRect().height;
      b.setAttribute('aria-expanded', 'true');
      row.hidden = true;
      slide(w, true, null, h);   /* grows out of the link's row: no jump */
      w.querySelector('input').focus({ preventScroll: true });
    });
  });

  /* password: show / hide */
  var eye = form.querySelector('[data-eye]');
  eye.addEventListener('click', function () {
    var pw = $('adr-pw'), show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    eye.setAttribute('aria-pressed', show ? 'true' : 'false');
    eye.setAttribute('aria-label', show ? 'Passwort verbergen' : 'Passwort anzeigen');
  });

  /* „Musterstraße 12a“ in Straße: the number moves to Hausnr. */
  ['b', 's'].forEach(function (p) {
    var str = $(p + '-str'), nr = $(p + '-nr');
    var split = function () {
      var m = str.value.trim().match(/^(.*\D)\s+(\d+\s?[a-zA-Z]?(?:\s?[-/]\s?\d+[a-zA-Z]?)?)$/);
      if (m && !nr.value.trim()) { str.value = m[1].trim(); nr.value = m[2].replace(/\s+/g, ''); mark(nr, true); }
    };
    str.addEventListener('blur', split);
    /* browser autofill has no house-number field: it puts the whole address line („Musterstraße 12“) into Straße without a
       blur — the change it fires splits it the same way */
    str.addEventListener('change', split);
  });

  /* PLZ → Ort (demo list) and the PLZ rule per country */
  var PLZ = { '72076': 'Tübingen', '72070': 'Tübingen', '72072': 'Tübingen', '72074': 'Tübingen', '72764': 'Reutlingen', '72762': 'Reutlingen',
    '70173': 'Stuttgart', '10115': 'Berlin', '80331': 'München', '20095': 'Hamburg', '50667': 'Köln', '60311': 'Frankfurt am Main', '1010': 'Wien', '8001': 'Zürich' };
  var LEN = { DE: 5, AT: 4, CH: 4 };
  ['b', 's'].forEach(function (p) {
    var plz = $(p + '-plz'), ort = $(p + '-ort'), land = $(p + '-land');
    plz.addEventListener('input', function () {
      var n = LEN[land.value];
      if (n) plz.value = plz.value.replace(/\D/g, '').slice(0, n);
      if (n && plz.value.length === n && PLZ[plz.value] && !ort.value.trim()) {
        ort.value = PLZ[plz.value];
        ort.classList.remove('adr-filled'); void ort.offsetWidth; ort.classList.add('adr-filled');
        if (ort.parentNode.classList.contains('field--error')) mark(ort);
      }
    });
    land.addEventListener('change', function () {
      plz.inputMode = LEN[land.value] ? 'numeric' : 'text';
      if (plz.value) mark(plz);
    });
  });

  /* delivery countries with their own Metzler shop (user 2026-12-17): this shop does not deliver there, so a note
     under Land names the country's shop (wording from the live country dialog) and offers it or another country. Only the
     country the parcel goes to counts: the billing Land while „Lieferadresse entspricht …“ is ticked, else the
     delivery Land — a Swiss billing address with delivery to Germany passes.
     Only Schweiz and Luxemburg (user 2026-12-21, the live shop list: metzlergmbh.ch, metzlergmbh.lu) — Frankreich and
     Italien have no own shop and get no note */
  var SHOPS = {
    CH: { nach: 'in die Schweiz', fuer: 'Für die Schweiz', text: 'Dort kaufen Sie in CHF, zahlen mit TWINT und erhalten Ihre Ware verzollt – ohne Überraschung an der Grenze.', url: 'https://metzlergmbh.ch', go: 'Zum Schweizer Shop' },
    Luxemburg: { nach: 'nach Luxemburg', fuer: 'Für Luxemburg', text: 'Dort kaufen Sie auf Deutsch oder Französisch, mit passenden Zahlarten und Lieferung nach Luxemburg.', url: 'https://metzlergmbh.lu', go: 'Zum luxemburgischen Shop' }
  };
  var same = $('adr-same');
  function shipLand() { return same.checked ? $('b-land') : $('s-land'); }
  function landNotes() {
    ['b', 's'].forEach(function (p) {
      var land = $(p + '-land'), note = $(p + '-land-note'), shop = SHOPS[land.value];
      var show = !!shop && (p === 'b') === same.checked;
      if (show) {
        note.querySelector('[data-land-t]').textContent = 'In diesem Shop liefern wir nicht ' + shop.nach;
        note.querySelector('[data-land-x]').textContent = shop.fuer + ' haben wir einen eigenen Shop. ' + shop.text;
        var go = note.querySelector('[data-land-go]');
        go.href = shop.url; go.textContent = shop.go;
        land.setAttribute('aria-describedby', p + '-land-e ' + note.id);
      } else land.setAttribute('aria-describedby', p + '-land-e');
      if (show === note.hidden) slide(note, show);
    });
  }
  ['b', 's'].forEach(function (p) {
    $(p + '-land').addEventListener('change', landNotes);
    $(p + '-land-note').querySelector('[data-land-other]').addEventListener('click', function () {
      var land = $(p + '-land');
      land.focus();
      try { land.showPicker(); } catch (e) {}   /* opens the list where the browser allows it; else the focus is enough */
    });
  });
  same.addEventListener('change', landNotes);
  landNotes();

  /* items that ship only to some countries (user 2026-12-23, live shop: a Spedition item and a billing address in, say, the UK
     silently hides „Lieferadresse entspricht …“ and opens a delivery form set to Deutschland, with no reason given). Here the
     reason is said where it happens: a note under the billing Land names the item and the countries, the Lieferadresse opens
     with a hint line, its Land offers only those countries and starts empty (a deliberate choice, no silent preset). Back to a
     country we deliver to with an empty delivery form: everything returns to „Lieferadresse entspricht …“. The cart item
     carries data-versand (spedition | sperrgut; none = parcel); the most limited one decides. Demo: adresse.html?versand=spedition
     puts a Fahrradgarage in the cart */
  var RULES = {
    spedition: { lands: ['DE', 'AT'], title: 'Lieferung nur nach Deutschland oder Österreich', wo: 'per Spedition nur nach Deutschland und Österreich',
      hint: 'Nur Deutschland oder Österreich möglich (Speditionsversand).' }
  };
  var cartList = document.querySelector('.chk-sum .ck-drawer__list');
  if ((/[?&]versand=spedition\b/.test(location.search) || location.hash === '#spedition') && cartList) {   /* prototype demo: the cart with a Spedition item (#spedition for the shared link, which passes only a plain anchor) */
    cartList.insertAdjacentHTML('afterbegin', '<div class="ck-mini" id="v1-ci-spedition" tabindex="-1" data-versand="spedition" data-short="Die Fahrradgarage">' +
      '<div class="ck-mini__media"><img src="products/fahrradgarage-160.webp" srcset="products/fahrradgarage-160.webp 160w, products/fahrradgarage-320.webp 320w" sizes="3.75rem" alt="" width="160" height="160"></div>' +
      '<div class="ck-mini__main"><p class="ck-mini__name">Metzler Fahrradgarage | Fahrradbox für zwei Fahrräder mit Führungsschienen | Anthrazit</p>' +
      '<p class="ck-mini__meta">Anzahl: 1 · Speditionsversand (DE + AT)</p><p class="ck-mini__price"><span>Preis</span><span><b>1.499,00&nbsp;€</b></span></p></div></div>');
    var total = 3637.48 + 1499 + 120, eur = function (n) { return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };
    [].forEach.call(document.querySelectorAll('[data-total]'), function (el) { el.textContent = eur(total); });
    [].forEach.call(document.querySelectorAll('[data-tax]'), function (el) { el.textContent = eur(Math.round((total - total / 1.19) * 100) / 100); });
    [].forEach.call(document.querySelectorAll('.chk-sum__ship > span:last-child'), function (el) { el.textContent = eur(120); });
    [].forEach.call(document.querySelectorAll('.ck-drawer__count'), function (el) { el.innerHTML = '<span class="sr-only">, </span>11 Artikel · 10 Positionen'; });
    window.dispatchEvent(new Event('resize'));   /* the list's scroll edge and fade follow the extra item */
  }
  var limited = cartList ? [].slice.call(cartList.querySelectorAll('[data-versand]')) : [];
  var rule = null;
  limited.forEach(function (it) { var r = RULES[it.getAttribute('data-versand')]; if (r && (!rule || r.lands.length < rule.lands.length)) rule = r; });
  if (rule) {
    var bLand = $('b-land'), sLand = $('s-land'), shipNote = $('b-ship-note'), hint = $('adr-ship-hint'),
        sameRow = same.closest('.adr-same'), forced = false;
    var names = limited.filter(function (it) { return RULES[it.getAttribute('data-versand')] === rule; }).map(function (it) { return it.getAttribute('data-short'); });
    /* the delivery Land: only the countries the item goes to, empty until chosen */
    [].slice.call(sLand.options).forEach(function (o) { if (rule.lands.indexOf(o.value) < 0) o.remove(); });
    sLand.insertAdjacentHTML('afterbegin', '<option value="" disabled>Land wählen</option>');
    sLand.required = true;
    hint.textContent = rule.hint; hint.hidden = false;
    sLand.setAttribute('aria-describedby', 's-land-e adr-ship-hint');
    var empty = function () {
      return ![].some.call($('s-block').querySelectorAll('.form-control'), function (el) { return el !== sLand && el.value.trim(); });
    };
    /* tick or untick „Lieferadresse entspricht …“ without its own change handler, which moves the focus into the form —
       the buyer is still on the billing Land and keeps the focus there */
    var setSame = function (on) {
      same.checked = on;
      same.nextElementSibling.classList.toggle('checked-filter', on);
      slide($('s-block'), !on);
      landNotes();
    };
    var shipRule = function () {
      var out = rule.lands.indexOf(bLand.value) < 0;
      if (out) {
        shipNote.querySelector('[data-ship-t]').textContent = rule.title;
        shipNote.querySelector('[data-ship-x]').textContent = (names.length === 1 ? names[0] : 'Diese Artikel') + ' liefern wir ' + rule.wo +
          '. Bitte geben Sie unten eine Lieferadresse in einem dieser Länder an.';
        if (same.checked) {   /* the delivery address is now required: open it, as the live shop does — but said */
          forced = true;
          sLand.selectedIndex = 0;   /* „Land wählen“: no silent Deutschland */
          setSame(false);
        }
        sameRow.hidden = true;   /* „same as billing“ is not possible: the note says why */
        bLand.setAttribute('aria-describedby', 'b-land-e b-ship-note');
      } else {
        sameRow.hidden = false;
        bLand.setAttribute('aria-describedby', 'b-land-e');
        if (forced && empty()) {   /* nothing typed into the delivery form yet: back to „Lieferadresse entspricht …“ */
          forced = false;
          setSame(true);
        }
      }
      if (out === shipNote.hidden) slide(shipNote, out);
    };
    bLand.addEventListener('change', shipRule);
    shipNote.querySelector('[data-ship-go]').addEventListener('click', function () {
      var first = $('s-vn');
      first.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      first.focus({ preventScroll: true });
    });
    shipNote.querySelector('[data-ship-cart]').addEventListener('click', function () {
      if (window.chkToast) window.chkToast('Führt zum Warenkorb. Dort können Sie den Artikel entfernen; mit „Zur Kasse“ geht es wieder hierher.');
    });
    shipRule();
  }

  /* e-mail typo help: a domain one or two letters off a common one */
  var DOMAINS = ['gmail.com', 'gmx.de', 'gmx.net', 'web.de', 't-online.de', 'yahoo.de', 'yahoo.com', 'outlook.de', 'outlook.com', 'hotmail.de', 'hotmail.com', 'icloud.com', 'freenet.de', 'posteo.de', 'aol.com', 'online.de'];
  function dist(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  var mail = $('adr-mail');
  function suggest() {
    var old = mail.parentNode.querySelector('.adr-suggest');
    if (old) old.remove();
    var v = mail.value.trim().toLowerCase(), at = v.lastIndexOf('@');
    if (at < 1) return;
    var dom = v.slice(at + 1), best = null;
    if (DOMAINS.indexOf(dom) > -1) return;
    DOMAINS.forEach(function (d) { var k = dist(dom, d); if (k <= 2 && (!best || k < best.k)) best = { d: d, k: k }; });
    if (!best) return;
    var fix = v.slice(0, at + 1) + best.d, s = document.createElement('span');
    s.className = 'adr-suggest';
    s.innerHTML = 'Meinten Sie <button type="button"></button>?';
    s.querySelector('button').textContent = fix;
    s.querySelector('button').addEventListener('click', function () { mail.value = fix; s.remove(); mark(mail); mail.focus(); });
    mail.parentNode.appendChild(s);
  }
  mail.addEventListener('blur', suggest);

  /* checks */
  var fields = [].slice.call(form.querySelectorAll('.form-control'));
  function shown(el) { return !el.closest('[hidden]'); }
  function problem(el) {
    var v = el.value.trim();
    if (el.id === 'adr-tel' || el.id === 's-tel') return v && v.replace(/\D/g, '').length < 6 ? 'Nummer prüfen' : '';
    if (!el.required) return '';
    if (!v) return el.tagName === 'SELECT' ? 'Bitte wählen' : 'Bitte eingeben';
    if (el.type === 'email') return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(v) ? '' : 'E-Mail prüfen';
    if (/-nr$/.test(el.id)) return /\d/.test(v) ? '' : 'Nummer prüfen';
    if (/-plz$/.test(el.id)) { var n = LEN[$(el.id.replace('plz', 'land')).value]; return (n ? new RegExp('^\\d{' + n + '}$').test(v) : v.length >= 3) ? '' : 'PLZ prüfen'; }
    if (el.id === 'adr-pw') return v.length < 8 ? 'Mind. 8 Zeichen' : '';
    return '';
  }
  function mark(el, quiet) {
    var msg = problem(el), w = el.parentNode, e = w.querySelector('.field__error');
    if (quiet && msg) return false;
    w.classList.toggle('field--error', !!msg);
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (!e) { e = document.createElement('span'); e.className = 'field__error'; e.id = el.id + '-e'; w.appendChild(e); }
    e.textContent = msg; e.hidden = !msg;   /* kept empty and hidden when fixed: the field's aria-describedby always finds it */
    return !msg;
  }
  fields.forEach(function (el) {
    el.addEventListener('blur', function () { if (el.value.trim() || el.parentNode.classList.contains('field--error')) mark(el); });
    el.addEventListener('input', function () { if (el.parentNode.classList.contains('field--error')) mark(el); });
  });

  /* „Weiter zur Zahlungsart“ (page button, Enter in a field, the order bar's button via form="adr-form") */
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    /* every open field shows its own mark; the first one with a problem gets the focus (zahlungsart.js · chkFirstError) */
    var bad = fields.filter(function (el) { return shown(el) && !mark(el); });
    if (bad.length) { window.chkFirstError(bad[0]); return; }
    var sl = shipLand();
    if (SHOPS[sl.value]) { window.chkFirstError(sl, $(sl.id + '-note')); return; }   /* no delivery there: back to the note */
    window.chkGo('zahlungsart');
  });

  /* „Anmelden“: the shop's login (prototype note) */
  document.querySelector('[data-login]').addEventListener('click', function () {
    if (window.chkToast) window.chkToast('Hier öffnet sich die Anmeldung mit E-Mail und Passwort; danach sind Ihre Adressen eingetragen.');
  });

  /* Express-Kasse (always shown above the form): in the live shop the PayPal window opens and PayPal returns name, address and e-mail —
     the buyer skips the form and Zahlungsart and lands on „Prüfen“ with PayPal as the payment. Here a short busy state, then Prüfen */
  [].forEach.call(document.querySelectorAll('[data-xp]'), function (btn) {
    btn.addEventListener('click', function () {
      if (btn.classList.contains('is-busy')) return;
      btn.classList.add('is-busy'); btn.setAttribute('aria-busy', 'true');
      btn.innerHTML = '<span class="chk-spin" aria-hidden="true"></span><span class="sr-only">Weiter zu PayPal …</span>';
      setTimeout(function () { window.chkGo('pruefen', '?zahlung=' + btn.getAttribute('data-xp')); }, 700);
    });
  });
})();
