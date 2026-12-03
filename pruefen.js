/* Kasse · „Prüfen“ — prototype behaviour (variant switch, demo toasts). No network requests. */
(function () {
  var root = document.documentElement;
  var KEY = 'metzler-pruefen-v';

  /* ── variant switch: ?v= deep link when the URL can change, session as fallback (both may be blocked) ── */
  function setVariant(v) {
    root.setAttribute('data-v', v);
    [].forEach.call(document.querySelectorAll('[data-set-v]'), function (b) {
      var on = b.getAttribute('data-set-v') === v;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var hb = document.querySelector('.chk-hdr__back');
    if (hb) hb.setAttribute('href', '?v=' + v + '&schritt=warenkorb');   /* internal links keep ?v= */
    try { sessionStorage.setItem(KEY, v); } catch (e) {}
    try {
      var u = new URL(location.href);
      u.searchParams.set('v', v);
      u.hash = v === '0' ? 'vorher' : 'variante-1';   /* the <head> script reads the hash first */
      history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
    watchOrderButton();
  }
  (function () { var hb = document.querySelector('.chk-hdr__back');   /* header back link: the variant chosen on load */
    if (hb) hb.setAttribute('href', '?v=' + (root.getAttribute('data-v') || '1') + '&schritt=warenkorb'); })();
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-set-v]');
    if (!b) return;
    setVariant(b.getAttribute('data-set-v'));
    window.scrollTo(0, 0);
  });

  /* ── review groups: kit accordion (Section 04 .fza-body / .fza-icon), open on load except Lieferadresse (closed, user decision;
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

  /* ── closed Lieferadresse: „Gleich wie Rechnungsadresse“ when both address blocks match; otherwise its own address line ── */
  [].forEach.call(document.querySelectorAll('.chk-grp__note[data-same-as]'), function (note) {
    var text = function (id) { var dd = document.querySelector('#' + id + ' dd'); return dd ? dd.textContent.replace(/\s+/g, ' ').trim() : ''; };
    var own = text(note.getAttribute('data-own'));
    if (own && own !== text(note.getAttribute('data-same-as'))) note.textContent = own;
  });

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

  /* ── v1 < 64rem: „Ihre Artikel“ tiles jump to the product's full entry in the Warenkorb group — a closed group opens first
     (then the scroll waits for its motion); the entry gets focus and one teal-50 flash ── */
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-peek]');
    if (!a) return;
    var item = document.getElementById(a.getAttribute('href').slice(1));
    if (!item) return;
    e.preventDefault();
    var body = item.closest('.fza-body');
    var tg = body && document.querySelector('[aria-controls="' + body.id + '"]');
    var wait = 0;
    if (tg && tg.getAttribute('aria-expanded') !== 'true') { tg.click(); wait = 300; }
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(function () {
      item.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'center' });
      item.focus({ preventScroll: true });
      item.classList.add('is-peeked');
      setTimeout(function () { item.classList.remove('is-peeked'); }, 900);
    }, wait);
  });

  /* ── Gutschein (voucher panel of the cart prototype, .ck-voucher): the toggle opens the panel and focuses the field;
     demo code WILLKOMMEN10 = 10 % — shows the „Gutschein“ row and recalculates Gesamtsumme + USt.; a wrong code removes it ── */
  var ICON_INFO = '<svg aria-hidden="true" data-icon="STA-04-info" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.8"/><path d="M12 11v5"/><circle cx="12" cy="7.9" r="0.9" fill="currentColor" stroke="none"/></svg>';
  var ICON_X = '<svg aria-hidden="true" data-icon="NAV-03-schliessen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  var BASE = 1088.99;   /* Gesamtsumme incl. 19 % USt., shipping free */
  var eur = function (n) { return n.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };
  [].forEach.call(document.querySelectorAll('[data-voucher]'), function (wrap) {
    var toggle = wrap.querySelector('.chk-voucher__toggle');
    var field = wrap.querySelector('input');
    var apply = wrap.querySelector('.chk-voucher__apply');
    var msg = wrap.querySelector('.chk-voucher__msg');
    var sum = wrap.closest('.chk-sum');
    toggle.addEventListener('click', function () {
      var open = wrap.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) setTimeout(function () { field.focus({ preventScroll: true }); }, 60);   /* ready to type */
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
        });
        chips.appendChild(c);
      }
      var disc = Math.round(BASE * pct * 100) / 100;
      var total = Math.round((BASE - disc) * 100) / 100;
      var row = sum.querySelector('.chk-sum__disc');
      row.hidden = !pct;
      row.querySelector('[data-disc-label]').textContent = pct ? 'Gutschein (' + code + ')' : 'Gutschein';
      row.querySelector('[data-disc]').textContent = '−' + eur(disc);
      [].forEach.call(wrap.closest('.chk').querySelectorAll('[data-total]'), function (el) { el.textContent = eur(total); });   /* summary + order bar */
      sum.querySelector('[data-tax]').textContent = eur(Math.round((total - total / 1.19) * 100) / 100);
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
      toast(TEXT.order);
    }, 1600);
  }

  /* ── legal texts in an overlay (Shopify policy modal, kit modal): the checkout stays open. On the shop (same domain) the
     overlay shows the page itself; this prototype runs elsewhere and the shop forbids embedding, so it says so and offers
     the page in a new tab ── */
  var LEGAL = { agb: 'Allgemeine Geschäftsbedingungen', widerruf: 'Widerrufsrecht', versand: 'Zahlung und Versand', datenschutz: 'Datenschutz', impressum: 'Impressum', barrierefreiheit: 'Barrierefreiheit' };
  var sameShop = /(^|\.)edelstahl-tuerklingel\.de$/.test(location.hostname);
  var legalBack = null;
  function closeLegal() {
    var o = document.querySelector('.chk-legal');
    if (!o) return;
    o.remove();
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
    closeLegal();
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

  document.addEventListener('click', function (e) {
    var g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); toast(TEXT[g.getAttribute('data-goto')] || ''); return; }
    var l = e.target.closest('[data-legal]');
    if (l && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); openLegal(l); return; }
    var o = e.target.closest('[data-order]');
    if (o) busy(o);
  });

  /* ── the prototype switch is the last item of the page grid (CSS: in the flow on one column; v1 desktop: sticky at the window's
     foot in the paper pane, unstuck by fitSummary when it would come near the summary's content) ── */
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

  function watchOrderButton() {
    barHeight();
    fitSummary();
    watchBarTotal();
  }

  /* ── sticky-safe summary (desktop): the summary sticks at its CSS top (0 under the non-sticky checkout header); a window too low to show the whole box under that offset
     (large text, low laptop window, zoom) marks it data-unstick → it scrolls with the page, the order button is never cut off ── */
  function fitSummary() {
    [].forEach.call(document.querySelectorAll('.chk-sum'), function (s) {
      s.removeAttribute('data-unstick');
      s.style.top = '';
      var cs = getComputedStyle(s);
      var tooLow = cs.position === 'sticky' && s.offsetHeight + (parseFloat(cs.top) || 0) > window.innerHeight;
      /* v1 (products in the pane): a box taller than the window scrolls with the page until its last line is in view, then sticks
         there (negative top) — the order button stays reachable; Vorher keeps the live behaviour (scrolls with the page) */
      if (tooLow && s.closest('[data-variant="1"]')) s.style.top = (window.innerHeight - s.offsetHeight) + 'px';
      else if (tooLow) s.setAttribute('data-unstick', '');
      /* the sticky prototype switch (v1 desktop) stays only where it keeps 1rem clear of the summary's last line */
      var sw = s.closest('.chk').querySelector('.proto-switch');
      if (!sw) return;
      sw.removeAttribute('data-unstick');
      if (getComputedStyle(sw).position !== 'sticky') return;
      var rem = parseFloat(getComputedStyle(root).fontSize) || 16;
      var contentEnd = s.offsetHeight - (parseFloat(cs.paddingBottom) || 0) + (parseFloat(cs.top) || 0);
      if (tooLow || contentEnd + rem > window.innerHeight - rem - sw.offsetHeight) sw.setAttribute('data-unstick', '');
    });
  }
  var fitTimer = null;
  window.addEventListener('resize', function () { clearTimeout(fitTimer); fitTimer = setTimeout(fitSummary, 100); });
  if ('ResizeObserver' in window) {   /* the box grows with larger text or a narrower column */
    var ro = new ResizeObserver(function () { clearTimeout(fitTimer); fitTimer = setTimeout(fitSummary, 100); });
    [].forEach.call(document.querySelectorAll('.chk-sum'), function (s) { ro.observe(s); });
  }
  if (oneCol && oneCol.addEventListener) oneCol.addEventListener('change', watchOrderButton);
  watchOrderButton();
})();
