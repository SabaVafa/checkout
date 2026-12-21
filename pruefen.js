/* Kasse · „Prüfen“ — prototype behaviour (accordion, summary band, voucher, demo toasts). No network requests. */
(function () {
  var root = document.documentElement;
  /* ── a refresh starts the prototype over (user, 8 Dec 2026: „after refresh go back to the default version“): the browser would
     restore typed values, ticks and the chosen options — every control goes back to its markup default and the page opens at
     the top. Moving between pages (links, back / forward) keeps everything as it is ── */
  (function () {
    var nav = window.performance && performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
    if (!nav || nav.type !== 'reload') return;
    [].forEach.call(document.querySelectorAll('input, select, textarea'), function (el) {
      if (el.type === 'checkbox' || el.type === 'radio') el.checked = el.defaultChecked;
      else if (el.tagName === 'SELECT') {
        var def = [].filter.call(el.options, function (o) { return o.defaultSelected; })[0];
        el.selectedIndex = def ? def.index : 0;
      } else if (!/^(hidden|submit|button|reset)$/.test(el.type)) el.value = el.defaultValue;
    });
    if ('scrollRestoration' in history) {
      history.scrollRestoration = 'manual';
      window.scrollTo(0, 0);
      window.addEventListener('load', function () { window.scrollTo(0, 0); setTimeout(function () { history.scrollRestoration = 'auto'; }, 0); });   /* again after load: the browser may restore late */
    }
  })();
  /* ── review groups: kit accordion (Section 04 .fza-body / .fza-icon), open on load except Rechnungsadresse (closed, user decision;
     its closed body is inert in the markup), no stored state ── */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-acc]');
    if (!t) return;
    var grp = t.closest('.chk-grp');
    var body = document.getElementById(t.getAttribute('aria-controls'));
    var open = t.getAttribute('aria-expanded') !== 'true';
    t.setAttribute('aria-expanded', open ? 'true' : 'false');
    grp.classList.toggle('is-open', open);
    body.classList.toggle('is-open', open);
    if (open) body.removeAttribute('inert'); else body.setAttribute('inert', '');
  });

  /* ── closed Rechnungsadresse: „Lieferadresse entspricht der Rechnungsadresse“ when both address blocks match; otherwise its own
     address line (head note on wide cards, the line under the head on narrow ones) ── */
  /* the same match closes the Lieferadresse group on load (user 2026-12-18: „if the Lieferadresse is the same as the Rechnung,
     collapse its dropdown by default“) — the closed head shows the note instead of a repeated address; a different delivery
     address stays open */
  [].forEach.call(document.querySelectorAll('[data-same-as]'), function (note) {
    var text = function (id) { var dd = document.querySelector('#' + id + ' dd'); return dd ? dd.textContent.replace(/\s+/g, ' ').trim() : ''; };
    var own = text(note.getAttribute('data-own'));
    if (own && own !== text(note.getAttribute('data-same-as'))) { note.textContent = own; return; }
    var grp = note.closest('.chk-grp'), tg = grp && grp.querySelector('[data-acc]'), body = tg && document.getElementById(tg.getAttribute('aria-controls'));
    if (!body || tg.getAttribute('aria-expanded') !== 'true') return;
    tg.setAttribute('aria-expanded', 'false');
    grp.classList.remove('is-open');
    body.classList.remove('is-open');
    body.setAttribute('inert', '');
  });

  /* ── step numbers in the exact middle of their box (user, 8 Dec 2026: „the number must be center aligned“): the bar's labels
     have fractional widths, so a box lands between screen pixels — its border blurs over two pixels while the figure snaps to
     one and reads a pixel off-centre. Each box is moved onto whole device pixels (transform only, layout untouched), again on
     resize and once the fonts are in. ── */
  function snapSteps() {
    var dpr = window.devicePixelRatio || 1;
    [].forEach.call(document.querySelectorAll('.chk-steps .nx-flow__dot'), function (d) {
      d.style.transform = '';
      var r = d.getBoundingClientRect(), x = r.left + window.scrollX, y = r.top + window.scrollY;
      var dx = (Math.round(x * dpr) - x * dpr) / dpr, dy = (Math.round(y * dpr) - y * dpr) / dpr;
      if (Math.abs(dx) > 0.01 || Math.abs(dy) > 0.01) d.style.transform = 'translate(' + dx.toFixed(3) + 'px, ' + dy.toFixed(3) + 'px)';
    });
  }
  snapSteps();
  var snapT;
  window.addEventListener('resize', function () { clearTimeout(snapT); snapT = setTimeout(snapSteps, 100); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(snapSteps);

  /* ── v1 phones / tablets (< 64rem): Shopify-style summary band — „Bestellübersicht ⌄ … Gesamtsumme“ unfolds the summary.
     Disclosure: button + aria-expanded + aria-controls; the closed panel is inert (CSS also hides it after the motion).
     From 64rem the summary is always shown (sticky pane): never inert there ── */
  var sumMq = window.matchMedia ? window.matchMedia('(max-width: 63.9375rem)') : null;
  [].forEach.call(document.querySelectorAll('[data-sumbar]'), function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var side = btn.closest('.chk-side');
    function sync() {
      var open = btn.getAttribute('aria-expanded') === 'true';
      side.classList.toggle('is-open', open);
      panel.inert = !!(sumMq && sumMq.matches) && !open;
    }
    btn.addEventListener('click', function () {
      btn.setAttribute('aria-expanded', btn.getAttribute('aria-expanded') === 'true' ? 'false' : 'true');
      sync();
    });
    if (sumMq && sumMq.addEventListener) sumMq.addEventListener('change', sync);
    sync();
  });

  /* ── v1 < 64rem: „Ihre Artikel“ tiles jump to the product's full entry in the summary — the closed summary opens first
     (then the scroll waits for its motion); the entry gets focus and one teal-50 flash ── */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-peek]');
    if (!a) return;
    var item = document.getElementById(a.getAttribute('href').slice(1));
    if (!item) return;
    e.preventDefault();
    var box = item.closest('.fza-body, .chk-sumpanel');   /* a closed accordion or the closed summary band opens first */
    var tg = box && document.querySelector('[aria-controls="' + box.id + '"]');
    var wait = 0;
    if (tg && tg.offsetParent && tg.getAttribute('aria-expanded') !== 'true') { tg.click(); wait = 300; }
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(function () {
      item.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      item.focus({ preventScroll: true });
      item.classList.add('is-peeked');
      setTimeout(function () { item.classList.remove('is-peeked'); }, 900);
    }, wait);
  });

  /* ── „Konfiguration ansehen“ on a configured product (cart drawer entry): shows or hides its breakdown. An opened box that ends
     below the visible part (desktop: the scrolling product list; phones: the order bar) is scrolled up until the box and the
     price line under it are in view — never so far that the toggle itself leaves the top (user: „scroll … to make the full
     dropdown box visible“) ── */
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.ck-mini__cfg-toggle, .ck-cfg-toggle');   /* side list + the cart-style list on Prüfen */
    if (!btn) return;
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    var open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (panel._anim) { var run = panel._anim; panel._anim = null; run.cancel(); panel.style.overflow = ''; }
    if (open) { panel.hidden = false; reveal(btn, panel); }   /* measured at the final height, scrolls while the box opens */
    disclose(panel, open, scrollable);
  });
  /* height + fade in the page's drop-down motion (user 2026-12-10: „smooth and professional“ — as zahlungsart.js): the time
     follows the distance (240–420ms, a closing box 20 % quicker), opening on a soft ease-out (the kit accordion's quint moved 100px in the first frame: a pop), closing on the
     standard curve; the grid's row gap is part of it, so nothing below jumps */
  var EASE = 'cubic-bezier(0.4, 0, 0.2, 1)', EASE_OPEN = 'cubic-bezier(0.33, 0, 0.2, 1)';
  function motionMs(d, open) { var ms = Math.min(420, Math.max(240, 200 + d * 0.3)); return Math.round(open ? ms : ms * 0.8); }
  function disclose(panel, open, done) {
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !panel.animate) { panel.hidden = !open; if (done) done(); return; }
    panel.hidden = false;
    var grid = panel.closest('.ck-item__main') || panel.parentElement.parentElement;   /* the grid whose row gap opens with the box */
    var cs = getComputedStyle(panel), gap = parseFloat(getComputedStyle(grid).rowGap) || 0;
    var full = { height: panel.offsetHeight + 'px', opacity: 1, marginTop: cs.marginTop, borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth };
    var shut = { height: '0px', opacity: 0, marginTop: (parseFloat(cs.marginTop) - gap) + 'px', borderTopWidth: '0px', borderBottomWidth: '0px' };
    panel.style.overflow = 'hidden';
    var a = panel.animate(open ? [shut, full] : [full, shut], { duration: motionMs(panel.offsetHeight, open), easing: open ? EASE_OPEN : EASE });
    panel._anim = a;
    /* the promise, not the finish event: it settles even where no frame is painted (background tab); a cancelled run stays silent */
    a.finished.then(function () {
      if (panel._anim !== a) return;
      panel._anim = null; panel.style.overflow = ''; if (!open) panel.hidden = true; if (done) done();
    }, function () {});
  }
  function reveal(btn, panel) {
    var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var price = panel.nextElementSibling && panel.nextElementSibling.classList.contains('ck-mini__price') ? panel.nextElementSibling : panel;
    var end = price.getBoundingClientRect().bottom + rem;                    /* 1rem clear of the edge (and its shadow) */
    var list = btn.closest('.ck-drawer__list');
    var inList = list && list.scrollHeight > list.clientHeight + 1 && getComputedStyle(list).overflowY !== 'visible';
    var box = inList ? list.getBoundingClientRect() : { top: 0, bottom: window.innerHeight - (document.querySelector('.chk-bar') && getComputedStyle(document.querySelector('.chk-bar')).display !== 'none' ? document.querySelector('.chk-bar').offsetHeight : 0) };
    var over = end - box.bottom;
    if (over <= 0) return;
    var room = btn.getBoundingClientRect().top - box.top - (inList ? 0.5 * rem : 5 * rem);   /* the toggle stays in view */
    var by = Math.min(over, Math.max(room, 0));
    if (by <= 0) return;
    (inList ? list : window).scrollBy({ top: by, behavior: still ? 'auto' : 'smooth' });
  }

  /* ── desktop: the product list scrolls inside the pane past ~3 products, like the side cart's body — only then it is a Tab stop
     (so the keyboard can scroll it), and the drawer's white fade shows over the bottom edge while more items sit below ── */
  var cartList = document.querySelector('.chk-sum .ck-drawer__list');
  function scrollable() {
    if (!cartList) return;
    cartList.classList.toggle('has-more', cartList.scrollTop + cartList.clientHeight < cartList.scrollHeight - 4);
    cartList.classList.toggle('is-scrolled', cartList.scrollTop > 2);
    if (cartList.scrollHeight > cartList.clientHeight + 1) {
      cartList.tabIndex = 0;
      cartList.setAttribute('aria-label', 'Ihre Artikel, scrollbar');
    } else {
      cartList.removeAttribute('tabindex');
      cartList.removeAttribute('aria-label');
    }
  }
  window.addEventListener('resize', scrollable);
  if (cartList) cartList.addEventListener('scroll', scrollable, { passive: true });
  scrollable();

  /* ── Gutschein (voucher panel of the cart prototype, .ck-voucher): the toggle opens the panel and focuses the field;
     demo code WILLKOMMEN10 = 10 % — shows the „Gutschein“ row and recalculates Gesamtsumme + USt.; a wrong code removes it ── */
  var ICON_INFO = '<svg aria-hidden="true" data-icon="STA-04-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.8"/><path d="M12 11v5"/><circle cx="12" cy="7.9" r="0.9" fill="currentColor" stroke="none"/></svg>';
  var ICON_X = '<svg aria-hidden="true" data-icon="NAV-03-schliessen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  var BASE = 3637.48;   /* Gesamtsumme incl. 19 % USt., shipping free */
  var eur = function (n) { return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };
  [].forEach.call(document.querySelectorAll('[data-voucher]'), function (wrap) {
    var toggle = wrap.querySelector('.chk-voucher__toggle');
    var field = wrap.querySelector('input');
    var apply = wrap.querySelector('.chk-voucher__apply');
    var msg = wrap.querySelector('.chk-voucher__msg');
    var scope = wrap.closest('.chk');   /* the voucher may sit in the summary pane or (phones) in the order bar */
    toggle.addEventListener('click', function () {
      var open = wrap.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(function () { field.focus({ preventScroll: true }); }, 60);   /* ready to type */
      /* the product list gives or takes the panel's final height in the same motion, so the fixed part never moves
         (user: „opening the gutschein, the sticky section jumps“) */
      var panel = wrap.querySelector('.chk-voucher__panel'), inner = wrap.querySelector('.chk-voucher__inner');
      var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
      var target = open ? inner.scrollHeight - parseFloat(getComputedStyle(inner).paddingTop) + 0.75 * rem : 0;   /* .is-open inner: 0.75rem top */
      holdFit(340);
      fitList(target - panel.offsetHeight, true);
    });
    field.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); apply.click(); }
    });
    /* an applied code becomes a chip under the field (Shopify): the field empties, the chip's × removes the code again */
    var chips = wrap.querySelector('.chk-voucher__chips');
    if (!chips) { chips = document.createElement('div'); chips.className = 'chk-voucher__chips'; msg.parentNode.insertBefore(chips, msg.nextSibling); }
    function setCode(code, pct) {
      chips.innerHTML = '';
      if (pct) {
        var c = document.createElement('span');
        c.className = 'chk-chip';
        c.innerHTML = '<span></span><button type="button" class="chk-chip__x">' + ICON_X + '</button>';
        c.firstChild.textContent = code;
        c.lastChild.setAttribute('aria-label', 'Gutschein ' + code + ' entfernen');
        c.lastChild.addEventListener('click', function () {
          setCode('', 0);
          msg.className = 'chk-voucher__msg is-ok sr-only';
          msg.textContent = 'Gutschein ' + code + ' entfernt.';
          field.focus({ preventScroll: true });
          fitSummary();
        });
        chips.appendChild(c);
      }
      var disc = Math.round(BASE * pct * 100) / 100;
      var total = Math.round((BASE - disc) * 100) / 100;
      var row = scope.querySelector('.chk-sum__disc');
      row.hidden = !pct;
      row.querySelector('[data-disc-label]').textContent = pct ? 'Gutschein (' + code + ')' : 'Gutschein';
      row.querySelector('[data-disc]').textContent = '−' + eur(disc);
      [].forEach.call(scope.querySelectorAll('[data-total]'), function (el) { el.textContent = eur(total); });   /* summary + order bar */
      scope.querySelector('[data-tax]').textContent = eur(Math.round((total - total / 1.19) * 100) / 100);
    }
    apply.addEventListener('click', function () {
      var code = (field.value || '').trim().toUpperCase();
      var pct = code === 'WILLKOMMEN10' ? 0.10 : 0;
      if (pct) {
        msg.className = 'chk-voucher__msg is-ok sr-only';   /* the chip shows it; screen readers hear it */
        msg.textContent = 'Gutschein ' + code + ' angewendet – 10 % Rabatt.';
        field.removeAttribute('aria-invalid');
        field.value = '';
        setCode(code, pct);
      } else {
        msg.className = 'chk-voucher__msg is-err';
        msg.innerHTML = '<span class="sr-only">Fehler: </span>' + (code ? 'Code ungültig. Bitte prüfen Sie die Schreibweise. Tipp: WILLKOMMEN10' : 'Bitte einen Code eingeben.');
        field.setAttribute('aria-invalid', 'true');
      }
      fitSummary();   /* chip, Gutschein row or error line change the height: the summary still ends on the window bottom */
    });
  });

  /* ── demo toasts (kit Alerts · Toast, .alert-stack) for links that lead to other checkout screens ── */
  var TEXT = {
    adresse: 'Führt zu Schritt 1 „Adresse“. Nach dem Speichern geht es direkt hierher zurück zu „Prüfen“.',
    zahlungsart: 'Führt zu Schritt 2 „Zahlungsart“ (Versand und Zahlung). Nach dem Speichern geht es direkt hierher zurück zu „Prüfen“.',
    warenkorb: 'Führt zum Warenkorb. Von dort geht es mit „Zur Kasse“ wieder hierher.',
    gutschein: 'Öffnet das Feld für den Gutscheincode – die Summe wird sofort neu berechnet.',
    order: 'Hier würde die Bestellung zahlungspflichtig abgeschickt und die Bestätigungsseite geöffnet.'
  };
  var stack = null;
  function toast(text) {
    if (!stack) { stack = document.createElement('div'); stack.className = 'alert-stack'; stack.setAttribute('aria-live', 'polite'); document.body.appendChild(stack); }
    stack.innerHTML = '';
    var a = document.createElement('div');
    a.className = 'alert alert-info';
    a.setAttribute('role', 'status');
    a.innerHTML = '<span class="alert__icon" aria-hidden="true">' + ICON_INFO + '</span><div class="alert__body"><p class="alert__title">Prototyp</p><p class="alert__text"></p></div><button class="alert__close" type="button" aria-label="Schließen">' + ICON_X + '</button>';
    a.querySelector('.alert__text').textContent = text;
    a.querySelector('.alert__close').addEventListener('click', function () { a.remove(); });
    stack.appendChild(a);
    setTimeout(function () { if (a.parentNode) a.remove(); }, 5000);
  }
  /* ── order button (Shopify): the first click shows a spinner and „Wird verarbeitet …“ and blocks a second order; in the
     prototype it returns after 1.6 s with the demo note. With PayPal (?zahlung=paypal | paylater) it waits for PayPal
     („PayPal wird geladen …“) and the confirmation names it ── */
  var q = new URLSearchParams(location.search);
  var payPal = { paypal: 'PayPal', paylater: 'PayPal Später bezahlen' }[q.get('zahlung')] || '';
  /* PayPal's script does not answer (blocked, ad blocker, outage). Shown where it happens — at the order button (user
     2026-12-18: „we need a smarter solution“): a compact kit warning line right above it, the button itself becomes „Erneut
     mit PayPal versuchen“ (works the second time) and a text link „Andere Zahlungsart wählen“ sits under it — side panel and
     phone bar alike; the button takes the focus. No box at the top of the page, no brand colour on the warning tint.
     Demo switch in the corner: switches in place (the claude.ai links cannot carry URL parameters), makes PayPal the payment
     while on and plays the failure at once (the button „PayPal wird geladen …“ for 4 s); it stays for the visit
     (sessionStorage chk-ppfail), ?paypal=fehler still sets it from a link. Switched off mid-way, the wait just ends */
  var ppSw = document.getElementById('chk-ppfail-sw');
  var ppFail = q.get('paypal') === 'fehler';
  try { if (!ppFail && !q.get('paypal')) ppFail = sessionStorage.getItem('chk-ppfail') === '1'; } catch (e) {}
  var payPalOwn = payPal;   /* the payment the page came with; the switch only borrows PayPal */
  var ppRun = 0;   /* a running PayPal wait; switching off cancels it */
  var PP_WARN = '<svg aria-hidden="true" data-icon="STA-03-warnung" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 4.75 3.3 17.1a2 2 0 0 0 1.7 3h14a2 2 0 0 0 1.7-3L13.7 4.75a1.95 1.95 0 0 0-3.4 0z"/><path d="M12 9.5v4.25"/><circle cx="12" cy="16.75" r="0.95" fill="currentColor" stroke="none"/></svg>';
  function orderBtn() {
    var o = document.querySelector('.chk-order');
    if (!o || !o.offsetParent) o = document.querySelector('.chk-bar .kaufleiste__cta');   /* phones: the bar's button */
    return o;
  }
  /* the failure at every order button: the warning line above, the retry label, the text link under (phones: above and
     under the bar's button row); off = the button as it was */
  /* a11y audit 2026-12-18: focus lands on the retry button, so the button is described by the warning — screen readers read
     „es wurde nichts bezahlt“ with it (a status region added with its text is not reliably announced). The button's own
     description (the hidden total on phones) is kept and restored */
  function ppMark(on) {
    var changed = false;
    [].forEach.call(document.querySelectorAll('[data-order]'), function (b, i) {
      var host = b.closest('.kaufleiste__inner') || b;
      var note = host.previousElementSibling, link = host.nextElementSibling;
      if (note && note.classList.contains('chk-ppnote')) { note.remove(); changed = true; }
      if (link && link.classList.contains('chk-pplink')) { link.remove(); changed = true; }
      if (b._label0) { b.innerHTML = b._label0; b._label0 = null; }
      if (b._desc0 !== undefined) { if (b._desc0) b.setAttribute('aria-describedby', b._desc0); else b.removeAttribute('aria-describedby'); b._desc0 = undefined; }
      if (!on) return;
      b._label0 = b.innerHTML;
      b.innerHTML = b.innerHTML.replace('Zahlungspflichtig bestellen', 'Erneut mit PayPal versuchen');
      note = document.createElement('div');
      note.className = 'alert alert-warning alert--flat alert--compact chk-ppnote';
      note.id = 'chk-ppnote-' + i;
      b._desc0 = b.getAttribute('aria-describedby') || '';
      b.setAttribute('aria-describedby', (note.id + ' ' + b._desc0).trim());
      note.setAttribute('role', 'status');
      note.innerHTML = '<span class="alert__icon" aria-hidden="true">' + PP_WARN + '</span><div class="alert__body"><p class="alert__title">PayPal lädt gerade nicht – es wurde nichts bezahlt.</p></div>';
      host.parentNode.insertBefore(note, host);
      link = document.createElement('button');
      link.type = 'button';
      link.className = 'chk-pplink';
      link.textContent = 'Andere Zahlungsart wählen';
      link.addEventListener('click', function () { window.chkGo('zahlungsart'); });
      host.parentNode.insertBefore(link, host.nextSibling);
      changed = true;
    });
    if (changed && typeof barHeight === 'function') barHeight();   /* the phone bar grew or shrank: the page end follows */
  }
  function setPpFail(on) {
    ppFail = on;
    ppRun++;
    try { sessionStorage.setItem('chk-ppfail', on ? '1' : '0'); } catch (e) {}
    payPal = on ? (payPalOwn || 'PayPal') : payPalOwn;
    setPayRows(payPal);
    ppMark(false);
    var o = orderBtn();
    if (!o) return;
    if (on) busy(o, true);
    else if (o._restore) o._restore();   /* off while PayPal „loads“: the button is back at once */
  }
  if (ppSw) {
    ppSw.checked = ppFail;
    ppSw.addEventListener('change', function () { setPpFail(ppSw.checked); });
  }
  if (ppFail) setPpFail(true);
  function busy(btn, restart) {   /* restart: only the demo switch may replace a running wait — a 2nd order click never does */
    if (btn.classList.contains('is-busy')) { if (restart && btn._restore) btn._restore(); else return; }
    ppMark(false);   /* a retry: the warning goes, the button reads as before while it waits */
    var label = btn.innerHTML, fail = ppFail, run = ppRun;
    var restore = btn._restore = function () {
      btn.innerHTML = label;
      btn.classList.remove('is-busy');
      btn.removeAttribute('aria-disabled');
      btn.removeAttribute('aria-busy');
      btn._restore = null;
    };
    btn.classList.add('is-busy');
    btn.setAttribute('aria-disabled', 'true');
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = '<span class="chk-spin" aria-hidden="true"></span><span>' + (payPal ? 'PayPal wird geladen …' : 'Wird verarbeitet …') + '</span>';
    setTimeout(function () {
      if (btn._restore !== restore) return;   /* replaced by a newer wait */
      restore();
      if (fail && run !== ppRun) return;   /* the demo switch went off meanwhile: no warning, no order */
      if (fail) {
        ppFail = false;   /* the retry goes through */
        ppMark(true);
        var o = orderBtn();
        if (o) o.focus({ preventScroll: true });
        return;
      }
      window.chkGo('bestaetigung', payPal ? '?zahlung=' + encodeURIComponent(payPal) : '');   /* the order went through: the confirmation */
    }, fail ? 4000 : 1600);
  }

  /* ── legal texts in an overlay (Shopify policy modal, kit modal): the checkout stays open. On the shop (same domain) the
     overlay shows the page itself; this prototype runs elsewhere and the shop forbids embedding, so it says so and offers
     the page in a new tab ── */
  var LEGAL = { agb: 'Allgemeine Geschäftsbedingungen', widerruf: 'Widerrufsrecht', versand: 'Zahlung und Versand', datenschutz: 'Datenschutz', impressum: 'Impressum', barrierefreiheit: 'Barrierefreiheit' };
  var sameShop = /(^|\.)edelstahl-tuerklingel\.de$/.test(location.hostname);
  var legalBack = null;
  function closeLegal(now) {
    var o = document.querySelector('.chk-legal:not(.is-closing)');
    if (!o) return;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (now === true || still) o.remove();
    else { o.classList.add('is-closing'); setTimeout(function () { o.remove(); }, 180); }   /* backdrop and dialog fade out (CSS) */
    document.removeEventListener('keydown', legalKeys);
    if (legalBack) legalBack.focus({ preventScroll: true });
  }
  function legalKeys(e) {
    if (e.key === 'Escape') { e.preventDefault(); closeLegal(); return; }
    if (e.key !== 'Tab') return;   /* keep Tab inside the dialog */
    var f = [].slice.call(document.querySelectorAll('.chk-legal button, .chk-legal a[href], .chk-legal iframe'));
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function openLegal(a) {
    closeLegal(true);
    legalBack = a;
    var title = LEGAL[a.getAttribute('data-legal')] || a.textContent.trim();
    var o = document.createElement('div');
    o.className = 'modal-overlay chk-legal';
    o.innerHTML = '<div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="chk-legal-t"><div class="modal-header"><h2 class="modal-title" id="chk-legal-t"></h2><button type="button" class="chk-legal__x" aria-label="Schließen">' + ICON_X + '</button></div><div class="modal-body"></div></div>';
    o.querySelector('.modal-title').textContent = title;
    var body = o.querySelector('.modal-body');
    if (sameShop) {
      var fr = document.createElement('iframe');
      fr.className = 'chk-legal__frame';
      fr.title = title;
      fr.src = a.href;
      body.appendChild(fr);
    } else {
      body.innerHTML = '<p class="chk-legal__proto">Prototyp: Im Shop steht hier der vollständige Text – die Kasse bleibt dabei geöffnet. Die Shop-Seiten lassen sich außerhalb von edelstahl-tuerklingel.de nicht einbetten.</p><a class="btn btn-secondary" target="_blank" rel="noopener"></a>';
      var link = body.querySelector('a');
      link.href = a.href;
      link.textContent = title + ' in neuem Tab öffnen';
    }
    o.addEventListener('click', function (e) { if (e.target === o) closeLegal(); });
    o.querySelector('.chk-legal__x').addEventListener('click', closeLegal);
    document.body.appendChild(o);
    document.addEventListener('keydown', legalKeys);
    o.querySelector('.chk-legal__x').focus({ preventScroll: true });
  }

  /* the checkout pages link up (step labels, back links, „Bearbeiten“): local files; the publish copies name Prüfen pruefen.html (window.CHK_PAGES) */
  var PAGES = window.CHK_PAGES || { adresse: 'adresse.html', zahlungsart: 'zahlungsart.html', pruefen: 'index.html', bestaetigung: 'bestaetigung.html' };
  window.chkGo = function (step, query) { location.href = PAGES[step] + (query || ''); };   /* same frame: the pages sit side by side in every artifact */
  /* the payment rows name PayPal instead of the demo's Vorkasse — back from the Express-Kasse on Adresse (?zahlung=paypal |
     paylater) or with the PayPal demo switch on; '' puts the demo's own rows back */
  var payRowsHome;   /* no reset here: the PayPal demo switch above may already have stored the rows */
  function setPayRows(name) {
    [].forEach.call(document.querySelectorAll('.chk-kv dt, .chk-col__kv dt'), function (dt, i) {
      var dd = dt.nextElementSibling;
      if (dt.textContent.trim() !== 'Zahlungsart' || !dd) return;
      payRowsHome = payRowsHome || {};
      if (!(i in payRowsHome)) payRowsHome[i] = dd.innerHTML;
      dd.innerHTML = name ? name + '<span class="ft-pay chk-logo" aria-hidden="true"><span class="pay-paypal"></span></span>' : payRowsHome[i];
    });
  }
  if (payPal) setPayRows(payPal);
  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); var k = g.getAttribute('data-goto'); if (PAGES[k]) window.chkGo(k); else toast(TEXT[k] || ''); return; }
    var l = e.target.closest('[data-legal]');
    if (l && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); openLegal(l); return; }
    var o = e.target.closest('[data-order]');
    if (o) busy(o);
  });

  /* ── one column (phones, tablets): the order button lives in the Kaufleiste ── */
  var oneCol = window.matchMedia ? window.matchMedia('(max-width: 63.9375rem)') : null;

  /* ── v1 Kaufleiste: the total is on screen once. While the band's total or the open summary's Gesamtsumme is visible (not under
     the bar), the bar shows only „Zahlungspflichtig bestellen“; otherwise „Gesamtsumme … inkl. USt.“ next to it. While the bar's
     total is hidden, the button is described by it (aria-describedby), so screen readers still hear the amount ── */
  var barIO = null;
  function watchBarTotal() {
    if (barIO) { barIO.disconnect(); barIO = null; }
    var scope = document.querySelector('[data-variant="' + root.getAttribute('data-v') + '"]');
    var bar = scope && scope.querySelector('.chk-bar');
    var band = scope && scope.querySelector('.chk-sumbar__total');
    if (!bar || !band || !('IntersectionObserver' in window)) return;   /* Vorher: no band, the bar keeps its total */
    var cta = bar.querySelector('.kaufleiste__cta');
    var info = bar.querySelector('.kaufleiste__info');
    var targets = [band, scope.querySelector('.chk-sum .nx-csum__row--total')];
    var seen = [];
    var bh = bar.offsetHeight || 0;
    barIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var i = seen.indexOf(en.target);
        if (en.isIntersecting && i < 0) seen.push(en.target);
        if (!en.isIntersecting && i >= 0) seen.splice(i, 1);
      });
      var ctaOnly = seen.length > 0;
      if (bar.classList.contains('is-cta-only') === ctaOnly) return;
      bar.classList.toggle('is-cta-only', ctaOnly);
      if (ctaOnly && info.id) cta.setAttribute('aria-describedby', info.id); else cta.removeAttribute('aria-describedby');
      barHeight();   /* the button's one- / two-row fit changes with its width; the bar keeps its height */
    }, { rootMargin: '0px 0px -' + bh + 'px 0px' });
    targets.forEach(function (t) { if (t) barIO.observe(t); });
  }
  /* ── order bar on phones (kit Kaufleiste): its height reserves room at the page end ── */
  function barHeight() {
    /* kit fallback: when „Zahlungspflichtig bestellen“ does not fit one line (narrow phones), two balanced rows at 0.875rem */
    [].forEach.call(document.querySelectorAll('.chk-bar .kaufleiste__cta'), function (b) {
      b.classList.remove('kaufleiste__cta--two-rows');
      var t = b.querySelector('span');
      if (t.offsetHeight > parseFloat(getComputedStyle(t).lineHeight) * 1.5) b.classList.add('kaufleiste__cta--two-rows');
    });
    var bar = document.querySelector('[data-variant="' + root.getAttribute('data-v') + '"] .chk-bar');
    var h = bar && getComputedStyle(bar).display !== 'none' ? bar.offsetHeight : 0;
    root.style.setProperty('--chk-bar-h', h / 16 + 'rem');
  }
  window.addEventListener('resize', barHeight);

  /* ── phones and tablets (< 64rem). Adresse and Zahlungsart: the sticky bar holds only the step button (user, 13 Dec 2026, IKEA
     approach); the summary's foot stays in the top drop-down, whose band shows the total. The last step (Prüfen, Karte abgelehnt —
     the pages with .chk-terms--main) has the complete bar (user, 14 Dec 2026: „at the last step, revert it to the previous complete
     version“): Gutschein einlösen, Gesamtsumme, USt., Versandkosten above „Zahlungspflichtig bestellen“, so the final price sits at
     the order button. Windows under 37.5rem high (landscape phones) keep the compact bar there (total + button): the full bar would
     cover most of the screen. From 64rem the foot sits in the pane. One element moved, never copied, so the voucher keeps one state ── */
  var foot = document.getElementById('sum-foot-v1');
  var footHome = foot && foot.parentNode, footNext = foot && foot.nextElementSibling;
  var barEl = document.querySelector('.chk-bar');
  var lastStep = !!document.querySelector('.chk-terms--main');
  if (barEl) barEl.classList.toggle('is-last', lastStep);
  var phoneMq = window.matchMedia ? window.matchMedia('(max-width: 63.9375rem)') : null;
  var lowMq = window.matchMedia ? window.matchMedia('(max-height: 37.5rem)') : null;
  function placeFoot() {
    if (!foot || !barEl) return;
    var rem = parseFloat(getComputedStyle(root).fontSize) || 16;   /* the live window size: media-query results can lag a rotation by one step (audit) */
    var inBar = lastStep && window.innerWidth <= 63.9375 * rem && window.innerHeight > 37.5 * rem;
    if (inBar && foot.parentNode !== barEl) barEl.insertBefore(foot, barEl.firstChild);
    if (!inBar && foot.parentNode !== footHome) footHome.insertBefore(foot, footNext);
    barEl.classList.toggle('has-foot', inBar);
    barHeight();
  }
  if (phoneMq && phoneMq.addEventListener) phoneMq.addEventListener('change', placeFoot);
  if (lowMq && lowMq.addEventListener) lowMq.addEventListener('change', placeFoot);
  window.addEventListener('resize', placeFoot);   /* rotation: the media-query change event is not always fired (audit) */
  window.addEventListener('orientationchange', placeFoot);
  placeFoot();
  if ('ResizeObserver' in window && barEl) new ResizeObserver(function () { barHeight(); }).observe(barEl);   /* the bar grows with the voucher */

  function watchOrderButton() {
    barHeight();
    fitSummary();
    watchBarTotal();
  }

  /* ── sticky-safe summary (desktop): the summary sticks at its CSS top (0 under the non-sticky checkout header); a window too low to show the whole box under that offset
     (large text, low laptop window, zoom) marks it data-unstick → it scrolls with the page, the order button is never cut off ── */
  /* ── desktop: the summary fills the window like the side cart — the product list takes the height the rest leaves, so voucher,
     totals and the order button sit on the window bottom (user: no blank space under them). „Ihre Vorteile“ was removed
     (user), which leaves the list room for about 3 products on a 768px laptop (user: „the product list is not visible
     enough“). At least 12rem for the list; a window too low for that falls back to fitSummary below ── */
  /* `extra`: height the summary is about to gain (a panel opening, negative when closing); `animate`: the list follows in the
     panel's own motion (0.28s, same curve) instead of jumping */
  var deskMq = window.matchMedia ? window.matchMedia('(min-width: 64rem)') : null;
  function fitList(extra, animate) {
    if (!cartList) return;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var from = cartList.offsetHeight;
    cartList.style.transition = 'none';
    cartList.style.height = '';
    cartList.style.maxHeight = '';
    if (deskMq && deskMq.matches) {
      var s = cartList.closest('.chk-sum');
      var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
      cartList.style.maxHeight = 'none';
      cartList.style.height = '0px';
      var h = Math.max(window.innerHeight - s.offsetHeight - (extra || 0), 12 * rem);
      if (animate && !still) {
        cartList.style.height = from + 'px';
        void cartList.offsetHeight;   /* start from the current height */
        cartList.style.transition = 'height 0.28s cubic-bezier(0.4, 0, 0.2, 1)';
      }
      cartList.style.height = h + 'px';
    }
    scrollable();
  }
  /* while a panel moves, the resize watchers wait (they would refit mid-motion); one refit after it */
  var fitHold = 0;
  function holdFit(ms) {
    fitHold = Date.now() + ms;
    setTimeout(fitSummary, ms + 20);
  }
  function fitSummary() {
    fitList();
    barHeight();   /* phones: the order bar holds the voucher, so its height (= the room kept free at the page end) changes with it */
    [].forEach.call(document.querySelectorAll('.chk-sum'), function (s) {
      s.removeAttribute('data-unstick');
      s.style.top = '';
      var cs = getComputedStyle(s);
      var tooLow = cs.position === 'sticky' && s.offsetHeight + (parseFloat(cs.top) || 0) > window.innerHeight;
      /* a box taller than the window scrolls with the page until its last line is in view, then sticks there (negative top) —
         the order button stays reachable */
      if (tooLow) s.style.top = (window.innerHeight - s.offsetHeight) + 'px';
    });
  }
  var fitTimer = null;
  window.addEventListener('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(fitSummary, 100); });
  if ('ResizeObserver' in window) {   /* the box grows with larger text or a narrower column */
    var ro = new ResizeObserver(function () { clearTimeout(fitTimer); if (Date.now() < fitHold) return; fitTimer = setTimeout(fitSummary, 100); });
    [].forEach.call(document.querySelectorAll('.chk-sum'), function (s) { ro.observe(s); });
  }
  if (oneCol && oneCol.addEventListener) oneCol.addEventListener('change', watchOrderButton);
  watchOrderButton();
})();
