/* EU label „Gesetzliche Gewährleistung“: the widget (.chk-gw, a link to the label file, so it still works without JS) opens
   the label in a side window. The label markup sits in <template id="chk-gw-tpl">, so the image only loads when asked for.
   Dialog behaviour as the checkout's legal overlay: focus goes to ✕ and stays inside, Esc / backdrop / ✕ close,
   focus returns to the widget. */
(function () {
  var ICON_X = '<svg aria-hidden="true" data-icon="NAV-03-schliessen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>';
  var back = null;

  function close() {
    var o = document.querySelector('.chk-gw-sheet.is-open');
    if (!o) return;
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    o.classList.remove('is-open');
    setTimeout(function () { o.remove(); }, still ? 0 : 320);   /* panel slides out, backdrop fades (CSS) */
    document.documentElement.classList.remove('chk-gw-open');
    document.removeEventListener('keydown', keys);
    if (back) back.focus({ preventScroll: true });
  }
  function keys(e) {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab') return;   /* keep Tab inside the window */
    var f = [].slice.call(document.querySelectorAll('.chk-gw-sheet.is-open button, .chk-gw-sheet.is-open a[href]'));
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  function open(a) {
    var tpl = document.getElementById('chk-gw-tpl');
    if (!tpl) { window.open(a.href, '_blank', 'noopener'); return; }
    back = a;
    var o = document.createElement('div');
    o.className = 'chk-gw-sheet';
    o.innerHTML = '<div class="chk-gw-sheet__backdrop" data-gw-close></div>' +
      '<div class="chk-gw-sheet__panel" role="dialog" aria-modal="true" aria-labelledby="chk-gw-t">' +
        '<div class="chk-gw-sheet__head"><h2 class="chk-gw-sheet__title" id="chk-gw-t">Gesetzliche Gewährleistung</h2>' +
        '<button type="button" class="chk-gw-sheet__x" aria-label="Schließen" data-gw-close>' + ICON_X + '</button></div>' +
        '<div class="chk-gw-sheet__body"></div></div>';
    o.querySelector('.chk-gw-sheet__body').appendChild(tpl.content.cloneNode(true));
    o.addEventListener('click', function (e) { if (e.target.closest('[data-gw-close]')) close(); });
    document.body.appendChild(o);
    document.documentElement.classList.add('chk-gw-open');
    void o.offsetWidth;            /* start from the closed state so the panel slides in */
    o.classList.add('is-open');
    document.addEventListener('keydown', keys);
    o.querySelector('.chk-gw-sheet__x').focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-gw]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;   /* modified clicks keep the plain link (new tab) */
    e.preventDefault();
    open(a);
  });
})();
