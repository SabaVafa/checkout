/* ═══ Checkout base (copy of the step-3 page script, frozen 7 Dec 2026 — this page is independent of the Prüfen page) ═══ */
/* Kasse · „Prüfen“ — prototype behaviour (accordion, summary band, voucher, demo toasts). No network requests. */
(function () {
  var root = document.documentElement;
  /* a11y audit 2026-12-18: every field already points to its error message (aria-describedby „…-e“) — the empty, hidden box is
     made at load, so the reference never points nowhere (the field scripts fill it on an error and empty it when fixed) */
  [].forEach.call(document.querySelectorAll('[aria-describedby]'), function (el) {
    el.getAttribute('aria-describedby').split(/\s+/).forEach(function (id) {
      if (!/-e$/.test(id) || id !== el.id + '-e' || document.getElementById(id)) return;
      var e = document.createElement('span'); e.className = 'field__error'; e.id = id; e.hidden = true;
      el.parentNode.appendChild(e);
    });
  });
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

  /* ── a step's button with missing or wrong input (user, 8 Dec 2026: errors instead of the old click-through; the summary panel
     above the button was dropped — „the panel is not needed“): the fields show their own red marks and the first one gets the
     focus, brought into view clear of the header and of the phone's order bar (measured). Used by Adresse (adresse.js),
     Zahlungsart and Karte abgelehnt (card form below) ── */
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function barH() {
    var bar = document.querySelector('.chk-bar');
    return bar && getComputedStyle(bar).position === 'fixed' && bar.offsetHeight ? bar.getBoundingClientRect().height : 0;
  }
  function inView(el) { var r = el.getBoundingClientRect(); return r.top >= 80 && r.bottom <= window.innerHeight - barH() - 8; }
  /* box: what to bring into view when the focused control is not itself visible (the payment radios are clipped inputs) */
  window.chkFirstError = function (el, box) {
    var to = box || el;
    el.focus({ preventScroll: true });
    if (inView(to)) return;
    var how = barH() ? 'start' : 'center';   /* with the bar: just under the header, clear of the bar */
    to.scrollIntoView({ block: how, behavior: calm ? 'auto' : 'smooth' });
    setTimeout(function () { if (!inView(to)) to.scrollIntoView({ block: how }); }, 700);   /* no frames (background tab): straight there */
  };

  /* ── v1 phones / tablets (< 64rem): Shopify-style summary band — „Bestellübersicht ⌄ … Gesamtsumme“ unfolds the summary.
     Disclosure: button + aria-expanded + aria-controls; the closed panel is inert (CSS also hides it after the motion).
     From 64rem the summary is always shown (sticky pane): never inert there ── */
  /* the page's drop-down motion (user 2026-12-10: „smooth and professional“): the time follows the distance the eye sees
     (240–420ms, a closing box 20 % quicker), opening on a soft ease-out (the kit accordion's quint moved 100px in the first frame: a pop), closing on the standard curve */
  var EASE_OPEN = 'cubic-bezier(0.33, 0, 0.2, 1)', EASE_SHUT = 'cubic-bezier(0.4, 0, 0.2, 1)';
  function motionMs(d, open) { var ms = Math.min(420, Math.max(240, 200 + d * 0.3)); return Math.round(open ? ms : ms * 0.8); }
  var sumMq = window.matchMedia ? window.matchMedia('(max-width: 63.9375rem)') : null;
  [].forEach.call(document.querySelectorAll('[data-sumbar]'), function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    var side = btn.closest('.chk-side');
    var body = panel.firstElementChild;   /* the summary: fades and settles 0.5rem while its box opens */
    function sync() {
      var open = btn.getAttribute('aria-expanded') === 'true';
      side.classList.toggle('is-open', open);
      panel.inert = !!(sumMq && sumMq.matches) && !open;
    }
    function stop() {
      if (panel._run) { var run = panel._run; panel._run = null; run.forEach(function (a) { a.cancel(); }); }
      panel.style.overflow = '';
    }
    /* the summary is taller than a phone screen (6 products ≈ 1100px): only the part in view is animated — down to the order
       bar — so it moves at a calm speed instead of racing 1100px in 0.28s; the rest lies below the fold. Closing keeps the
       content visible while the box folds (it used to fade out first and leave an empty box) */
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (calm || !panel.animate || !(sumMq && sumMq.matches)) { stop(); sync(); return; }
      var from = panel.getBoundingClientRect().height;
      stop();
      if (open) { side.classList.add('is-open'); panel.inert = false; }
      var room = Math.max(1, window.innerHeight - barH() - panel.getBoundingClientRect().top);
      var a = Math.min(from, room), b = open ? Math.min(panel.offsetHeight, room) : 0, ms = motionMs(Math.abs(b - a), open);
      panel.style.overflow = 'hidden';
      var box = panel.animate([{ height: a + 'px' }, { height: b + 'px' }], { duration: ms, easing: open ? EASE_OPEN : EASE_SHUT, fill: 'forwards' });
      var fade = open
        ? body.animate([{ opacity: 0, transform: 'translateY(-0.5rem)' }, { opacity: 1, transform: 'none' }], { duration: Math.max(ms - 40, 180), delay: 40, easing: EASE_OPEN, fill: 'backwards' })
        : body.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, easing: 'cubic-bezier(0.4, 0, 1, 1)', fill: 'forwards' });
      var run = panel._run = [box, fade];
      /* the promise settles even where no frame is painted (background tab); a newer click cancels this run silently */
      box.finished.then(function () { if (panel._run !== run) return; sync(); stop(); }, function () {});
    });
    if (sumMq && sumMq.addEventListener) sumMq.addEventListener('change', function () { stop(); sync(); });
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
    if (tg && tg.offsetParent && tg.getAttribute('aria-expanded') !== 'true') { tg.click(); wait = box.classList.contains('chk-sumpanel') ? 440 : 300; }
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
  /* height + fade in the page's drop-down motion (motionMs: time by distance, soft ease-out to open); the grid's row gap is part
     of it, so nothing below jumps */
  var EASE = 'cubic-bezier(0.4, 0, 0.2, 1)';
  function disclose(panel, open, done) {
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still || !panel.animate) { panel.hidden = !open; if (done) done(); return; }
    panel.hidden = false;
    var grid = panel.closest('.ck-item__main') || panel.parentElement.parentElement;   /* the grid whose row gap opens with the box */
    var cs = getComputedStyle(panel), gap = parseFloat(getComputedStyle(grid).rowGap) || 0;
    var full = { height: panel.offsetHeight + 'px', opacity: 1, marginTop: cs.marginTop, borderTopWidth: cs.borderTopWidth, borderBottomWidth: cs.borderBottomWidth };
    var shut = { height: '0px', opacity: 0, marginTop: (parseFloat(cs.marginTop) - gap) + 'px', borderTopWidth: '0px', borderBottomWidth: '0px' };
    panel.style.overflow = 'hidden';
    var a = panel.animate(open ? [shut, full] : [full, shut], { duration: motionMs(panel.offsetHeight, open), easing: open ? EASE_OPEN : EASE_SHUT });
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
  var BASE = 3471.93;   /* Gesamtsumme incl. 19 % USt., shipping free */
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
  window.chkToast = toast;   /* the payment part below uses the same demo note */
  /* ── order button (Shopify): the first click shows a spinner and „Wird verarbeitet …“ and blocks a second order; in the
     prototype it returns after 1.6 s with the demo note ── */
  function busy(btn) {
    if (btn.classList.contains('is-busy')) return;
    var label = btn.innerHTML;
    btn.classList.add('is-busy');
    btn.setAttribute('aria-disabled', 'true');
    btn.setAttribute('aria-busy', 'true');
    btn.innerHTML = '<span class="chk-spin" aria-hidden="true"></span><span>Wird verarbeitet …</span>';
    setTimeout(function () {
      btn.innerHTML = label;
      btn.classList.remove('is-busy');
      btn.removeAttribute('aria-disabled');
      btn.removeAttribute('aria-busy');
      window.chkGo('bestaetigung');   /* the order went through: the confirmation */
    }, 1600);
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


/* ═══ Payment page ═══ */
/* Kasse · Schritt 2 „Zahlungsart“ — choice list, installment amount, „Weiter zur Prüfung“. Runs after the base script above
   (summary, voucher, phone bar, demo note window.chkToast). No network requests. */
(function () {
  var list = document.querySelector('[data-pay]');
  if (!list) return;
  var radios = [].slice.call(list.querySelectorAll('.pay-opt__in'));

  /* ── chosen row: teal-50 + kit radio dot + its help line ── */
  /* the shared details panel under the tiles: name · line, then how it works — only for the chosen way */
  var detail = document.getElementById('pay-detail');
  function sync() {
    var chosen = null;
    radios.forEach(function (r) {
      var row = r.closest('.pay-opt');
      row.classList.toggle('is-checked', r.checked);
      row.querySelector('.radio').classList.toggle('active', r.checked);
      if (r.checked) chosen = row;
    });
    if (!detail) return;
    detail.hidden = !chosen;
    if (!chosen) return;
    var name = chosen.querySelector('.pay-opt__name'), sub = chosen.querySelector('.pay-opt__sub'), more = chosen.querySelector('.pay-opt__more');
    detail.innerHTML = '<p class="pay-detail__t"><b></b><span></span></p><p class="pay-detail__x"></p>';
    detail.querySelector('b').textContent = name ? name.textContent.trim() : '';
    detail.querySelector('span').textContent = sub ? sub.textContent.trim() : '';
    detail.querySelector('.pay-detail__x').innerHTML = more ? more.innerHTML : '';
    detail.classList.remove('is-new'); void detail.offsetWidth; detail.classList.add('is-new');   /* replay the small fade */
  }
  list.addEventListener('change', sync);
  sync();

  /* ── nothing chosen yet (no preselection — user, 8 Dec 2026: „do not preselect payment“): „Weiter zur Prüfung“ rings every
     option in red and says it once under the heading; the first option gets the focus, choosing one clears it ── */
  var payErr = document.getElementById('pay-e');
  function payMissing(on) {
    list.classList.toggle('is-error', on);
    radios.forEach(function (r) { r.closest('.pay-opt').querySelector('.radio').classList.toggle('error', on); });   /* kit .radio.error */
    if (payErr) {
      payErr.hidden = !on;
      payErr.querySelector('.alert__title').textContent = on ? 'Bitte wählen Sie eine Zahlungsart.' : '';   /* the kit alert's one line */
      if (on) list.setAttribute('aria-describedby', 'pay-e'); else list.removeAttribute('aria-describedby');
    }
    /* user 2026-12-09: „pressing cta before selection, users must be scrolled to the top/first item“ — the section heading,
       so „Zahlungsart“, the red line and the first options show together */
    if (on) window.chkFirstError(radios[0], list.closest('.pay-sec') || radios[0].closest('.pay-opt'));
  }
  list.addEventListener('change', function () { if (list.classList.contains('is-error')) payMissing(false); });
  window.chkPayMissing = payMissing;   /* the card-declined page uses it for its list too */

  /* ── card form: opens under the chosen card tile. Number in groups (Amex 4-6-5) with the brand logo in the field, date with its
     slash, code 3 or 4 digits. Each field is checked when it is left (and again while an error shows); „Weiter“ checks all ── */
  var card = document.querySelector('[data-card]');
  var cardTile = card ? card.previousElementSibling : null;
  /* smooth open / close: height, padding, a positive top margin and opacity move together (Web Animations), the content
     settles 4 px. Interruptible: a new call starts from the current height. No motion with „reduce motion“ */
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function slide(el, open, done) {
    var from = el.hidden ? 0 : el.getBoundingClientRect().height;
    if (el._anim) { var old = el._anim; el._anim = null; old.onfinish = null; old.cancel(); }
    if (still || !el.animate) { el.hidden = !open; if (done) done(); return; }
    el.hidden = false;
    var cs = getComputedStyle(el), to = open ? el.getBoundingClientRect().height : 0, k = from && to ? 1 : 0,
        pad = function (v) { return { height: v + 'px', paddingTop: v || k ? cs.paddingTop : '0px', paddingBottom: v || k ? cs.paddingBottom : '0px' }; };
    var a0 = pad(from), a1 = pad(to);
    a0.opacity = from ? 1 : 0; a1.opacity = to ? 1 : 0;
    if (parseFloat(cs.marginTop) > 0) { a0.marginTop = from ? cs.marginTop : '0px'; a1.marginTop = to ? cs.marginTop : '0px'; }
    el.style.overflow = 'hidden'; el.style.boxSizing = 'border-box';
    var ms = open ? 300 : 220,
        an = el._anim = el.animate([a0, a1], { duration: ms, easing: open ? 'cubic-bezier(0.2, 0, 0, 1)' : 'cubic-bezier(0.3, 0, 0.8, 0.15)' });
    if (open && !from) [].forEach.call(el.children, function (c) {
      c.animate([{ transform: 'translateY(-0.25rem)' }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(0.2, 0, 0, 1)' });
    });
    /* end state once: on the finish event, or by the timer if the page draws no frames (background tab) */
    var end = function () {
      if (el._anim !== an) return;
      el._anim = null; an.onfinish = null; an.cancel();
      el.style.overflow = ''; el.style.boxSizing = '';
      if (!open) el.hidden = true;
      if (done) done();
    };
    an.onfinish = end;
    setTimeout(end, ms + 80);
  }
  var cardOpen = false;
  function syncCard() {
    var on = cardTile.classList.contains('is-checked');
    if (on === cardOpen) return;
    cardOpen = on;
    if (on) cardTile.classList.add('has-form');
    slide(card, on, function () { if (!cardOpen) cardTile.classList.remove('has-form'); });
  }
  if (card) {
    var num = document.getElementById('cc-num'), nameIn = document.getElementById('cc-name'),
        exp = document.getElementById('cc-exp'), cvc = document.getElementById('cc-cvc'),
        cvcHint = document.getElementById('cc-cvc-h'),
        brandRow = card.querySelector('.pay-card__brands'), brandTiles = [].slice.call(card.querySelectorAll('[data-brand]'));
    var digits = function (v) { return v.replace(/\D/g, ''); };
    /* the nine brands the shop takes (live shop: PayPal card fields); kit logo tiles for Visa, Mastercard and Amex, name tiles
       for the other six until their logos are in the kit */
    var BRANDS = [
      ['mir', 'MIR', /^220[0-4]/], ['ae', 'American Express', /^3[47]/], ['diners', 'Diners Club', /^3(0[0-5]|[689])/],
      ['jcb', 'JCB', /^35(2[89]|[3-8])/], ['visa', 'Visa', /^4/], ['mastercard', 'Mastercard', /^(5[1-5]|22[2-9]|2[3-6]|27[01]|2720)/],
      ['discover', 'Discover', /^(6011|64[4-9]|65)/], ['unionpay', 'UnionPay', /^62/], ['maestro', 'Maestro', /^(5[06-8]|6)/]
    ];
    var brandOf = function (d) { for (var i = 0; i < BRANDS.length; i++) if (BRANDS[i][2].test(d)) return BRANDS[i][0]; return ''; };
    var lenOf = function (b) { return b === 'ae' ? 15 : b === 'diners' ? 14 : b === 'maestro' || b === 'unionpay' || b === 'discover' || b === 'jcb' ? 19 : 16; };
    var minLenOf = function (b) { return b === 'ae' ? 15 : b === 'diners' ? 14 : b === 'maestro' ? 12 : 16; };
    var luhn = function (d) {
      for (var s = 0, i = 0; i < d.length; i++) { var n = +d[d.length - 1 - i]; if (i % 2) { n *= 2; if (n > 9) n -= 9; } s += n; }
      return s % 10 === 0;
    };
    /* rewrite a field's value and keep the caret behind the same digit */
    var reformat = function (el, fmt) {
      var at = digits(el.value.slice(0, el.selectionStart)).length, v = fmt(digits(el.value)), pos = 0, seen = 0;
      while (pos < v.length && seen < at) { if (/\d/.test(v[pos])) seen++; pos++; }
      el.value = v;
      if (document.activeElement === el) el.setSelectionRange(pos, pos);
    };
    /* recognised card: in the shop the payment provider's BIN lookup (first 6–8 digits) returns bank, brand and debit/credit.
       The prototype knows only these demo numbers (public test card numbers, banks assigned for the demo) */
    var BINS = {
      '411111': ['Sparkasse', 'Debitkarte'], '424242': ['ING', 'Debitkarte'], '400000': ['DKB', 'Kreditkarte'],
      '555555': ['Commerzbank', 'Kreditkarte'], '510510': ['Volksbank', 'Debitkarte'], '222300': ['Deutsche Bank', 'Kreditkarte'],
      '378282': ['American Express', 'Kreditkarte'], '371449': ['American Express', 'Kreditkarte']
    };
    var BRAND = {};
    BRANDS.forEach(function (x) { BRAND[x[0]] = x[1]; });
    var issuerEl = document.getElementById('cc-num-h'), issuerKey = '';
    var TICK = '<svg aria-hidden="true" data-icon="STA-01-haekchen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
    function showIssuer(d, b) {
      var hit = d.length >= 6 && BINS[d.slice(0, 6)], key = hit ? d.slice(0, 6) : (d.length >= 6 && b ? b : '');
      if (key === issuerKey) return;
      issuerKey = key;
      if (!key) { issuerEl.innerHTML = ''; return; }
      var span = document.createElement('span');
      if (hit) {
        span.textContent = (b === 'ae' ? '' : BRAND[b] + ' ') + hit[1] + ' · ';
        var bank = document.createElement('b'); bank.textContent = hit[0]; span.appendChild(bank);
      } else span.textContent = BRAND[b] + ' erkannt';
      issuerEl.innerHTML = TICK;
      issuerEl.appendChild(span);
    }
    var brand = '';
    num.addEventListener('input', function () {
      reformat(num, function (d) {
        var b = brandOf(d), sizes = b === 'ae' ? [4, 6, 5] : b === 'diners' ? [4, 6, 4] : [4, 4, 4, 4, 3], out = [], i = 0;
        d = d.slice(0, lenOf(b));
        sizes.forEach(function (n) { if (i < d.length) out.push(d.slice(i, i + n)); i += n; });
        return out.join(' ');
      });
      var all = digits(num.value), b = brandOf(all);
      showIssuer(all, b);
      if (b === brand) return;
      brand = b;
      /* the accepted cards above the number: the recognised one stays, the others step back */
      brandRow.classList.toggle('has-brand', !!b);
      brandTiles.forEach(function (t) { t.classList.toggle('is-on', t.getAttribute('data-brand') === b); });
      cvc.maxLength = b === 'ae' ? 4 : 3;
      cvcHint.textContent = b === 'ae' ? '4 Ziffern auf der Vorderseite' : '3 Ziffern auf der Rückseite';
      if (cvc.value) cvc.value = digits(cvc.value).slice(0, cvc.maxLength);
    });
    exp.addEventListener('input', function (e) {
      if (e.inputType === 'deleteContentBackward' && /\/$/.test(exp.value)) return;   /* let „12/“ lose its slash */
      reformat(exp, function (d) {
        if (/^[2-9]/.test(d)) d = '0' + d;   /* „4“ means April */
        d = d.slice(0, 4);
        return d.length > 2 || (d.length === 2 && e.inputType !== 'deleteContentBackward') ? d.slice(0, 2) + '/' + d.slice(2) : d;
      });
    });
    cvc.addEventListener('input', function () { cvc.value = digits(cvc.value).slice(0, cvc.maxLength); });

    var today = new Date();
    var problem = function (el) {
      var v = el.value.trim(), d = digits(v);
      if (!v) return 'Bitte eingeben';
      if (el === num) { var nb = brandOf(d); return !nb && d.length >= 4 ? 'Karte nicht akzeptiert' : d.length < minLenOf(nb) ? 'Unvollständige Eingabe' : !luhn(d) ? 'Nummer prüfen' : ''; }
      if (el === exp) {
        var m = +d.slice(0, 2), y = 2000 + +d.slice(2, 4);
        if (d.length < 4 || m < 1 || m > 12) return 'Ungültig';
        return y < today.getFullYear() || (y === today.getFullYear() && m < today.getMonth() + 1) ? 'Abgelaufen' : '';
      }
      if (el === cvc) return d.length < cvc.maxLength ? 'Unvollständige Eingabe' : '';
      if (el.id === 'cc-zip') return d.length < 4 ? 'Unvollständige Eingabe' : '';
      if (el.id === 'cc-street') return !/\d/.test(v) ? 'Hausnummer fehlt' : '';
      return v.length < 2 ? 'Bitte eingeben' : '';
    };
    var mark = function (el) {
      var msg = problem(el), w = el.parentNode, e = w.querySelector('.field__error');
      w.classList.toggle('field--error', !!msg);
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      if (!e) { e = document.createElement('span'); e.className = 'field__error'; e.id = el.id + '-e'; w.appendChild(e); }
      e.textContent = msg; e.hidden = !msg;   /* kept empty and hidden when fixed: the field's aria-describedby always finds it */
      return !msg;
    };
    /* „Adresse des Karteninhabers gleicht Rechnungsadresse“: ticked = the billing address from step 1 goes to the provider;
       unticked = the cardholder's own address (needed for 3-D Secure) */
    var same = card.querySelector('[data-same]'), addr = document.getElementById('cc-addr'),
        addrFields = ['cc-street', 'cc-zip', 'cc-city'].map(function (id) { return document.getElementById(id); });
    same.addEventListener('change', function () {
      same.nextElementSibling.classList.toggle('checked-filter', same.checked);
      slide(addr, !same.checked);
      if (same.checked) addrFields.forEach(function (el) { var w = el.parentNode, e = w.querySelector('.field__error'); w.classList.remove('field--error'); el.setAttribute('aria-invalid', 'false'); if (e) { e.textContent = ''; e.hidden = true; } });
      else addrFields[0].focus({ preventScroll: true });
    });
    var fields = [num, nameIn, exp, cvc].concat(addrFields);
    fields.forEach(function (el) {
      el.addEventListener('blur', function () { if (el.value.trim() || el.parentNode.classList.contains('field--error')) mark(el); });
      el.addEventListener('input', function () { if (el.parentNode.classList.contains('field--error')) mark(el); });
    });
    var cardInvalid = function () {
      if (!cardOpen) return false;
      var bad = fields.filter(function (el) { return !(same.checked && addrFields.indexOf(el) > -1) && !mark(el); });
      if (bad.length) window.chkFirstError(bad[0]);   /* every field shows its mark, the first one gets the focus */
      return bad.length > 0;
    };
    window.chkCardInvalid = cardInvalid;   /* the card-declined page checks the new card with it */
    list.addEventListener('change', syncCard);
    syncCard();
  }

  /* ── „Weiter zur Prüfung“ (left column + phone bar): checks the card form, then opens step 3 „Prüfen“ ── */
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-next]');
    if (!b) return;
    e.preventDefault();
    if (!list.querySelector('.pay-opt__in:checked')) { payMissing(true); return; }   /* no way to pay chosen yet */
    /* card chosen: its fields first — anything missing is marked and the first field gets the focus */
    if (card && cardInvalid()) return;
    window.chkGo('pruefen');
  });
  /* ── „Details zur Ratenzahlung“: the credit details in the checkout pop-up (kit modal, as the legal pop-ups). Only values the
     offer itself fixes are filled in; the live shop takes the binding details from PayPal's message. ×, Esc and the backdrop
     close it; focus stays inside and goes back to the link ── */
  var creditBack = null;
  function closeCredit() {
    var o = document.querySelector('.pay-credit');
    if (!o) return;
    o.remove();
    document.removeEventListener('keydown', creditKeys);
    if (creditBack) creditBack.focus({ preventScroll: true });
  }
  function creditKeys(e) {
    if (e.key === 'Escape') { e.preventDefault(); closeCredit(); return; }
    if (e.key !== 'Tab') return;
    var f = [].slice.call(document.querySelectorAll('.pay-credit button, .pay-credit a[href]'));
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  var X = '<svg aria-hidden="true" data-icon="NAV-03-schliessen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-credit]');
    if (!a) return;
    e.preventDefault();
    e.stopPropagation();   /* the link sits in the „Später Bezahlen“ entry: never choose it by accident */
    closeCredit();
    creditBack = a;
    var o = document.createElement('div');
    o.className = 'modal-overlay chk-legal pay-credit';
    o.innerHTML = '<div class="modal-dialog" role="dialog" aria-modal="true" aria-labelledby="pay-credit-t"><div class="modal-header"><h2 class="modal-title" id="pay-credit-t">Details zur Ratenzahlung</h2><button type="button" class="chk-legal__x" aria-label="Schließen">' + X + '</button></div>' +
      '<div class="modal-body"><dl class="pay-credit__list">' +
      '<dt>Laufzeit</dt><dd>3, 6 oder 12&nbsp;Monate</dd>' +
      '<dt>Fester Sollzinssatz</dt><dd>0,00&nbsp;% p.&nbsp;a.</dd>' +
      '<dt>Effektiver Jahreszins</dt><dd>0,00&nbsp;% p.&nbsp;a.</dd>' +
      '<dt>Zinsbetrag</dt><dd>0,00&nbsp;€</dd>' +
      '<dt>Gesamtbetrag</dt><dd>Ihr Bestellbetrag</dd>' +
      '<dt>Oder</dt><dd>Bezahlung nach 30&nbsp;Tagen</dd>' +
      '<dt>Bestellwert</dt><dd>99&nbsp;€ bis 10.000&nbsp;€ (laufzeitabhängig)</dd>' +
      '<dt>Darlehensgeber</dt><dd>PayPal</dd>' +
      '</dl><p class="pay-credit__warn">Achtung! Kreditaufnahme kostet Geld.</p>' +
      '<p class="pay-credit__note">Vorbehaltlich Kreditwürdigkeitsprüfung. Laufzeiten von 3, 6, 12 oder 24&nbsp;Monaten (laufzeitabhängig). Es gelten die <a href="#" data-dummy>Bedingungen für PayPal Ratenzahlung</a>. Ihre Monatsrate zeigt PayPal nach „Zahlungspflichtig bestellen“ für Ihren Bestellbetrag.</p></div></div>';
    o.addEventListener('click', function (ev) {
      if (ev.target.closest('[data-dummy]')) ev.preventDefault();   /* prototype: the terms link leads nowhere */
      if (ev.target === o) closeCredit();
    });
    o.querySelector('.chk-legal__x').addEventListener('click', closeCredit);
    document.body.appendChild(o);
    document.addEventListener('keydown', creditKeys);
    o.querySelector('.chk-legal__x').focus({ preventScroll: true });
  }, true);

})();
