// bestaetigung.html = Kasse „Bestellbestätigung“ (after „Zahlungspflichtig bestellen“): the payment page's shell (header,
// side-cart summary, assets) without step bar, voucher, edit links and order bar; the confirmation in the main column.
// Re-run after changes to zahlungsart.html's shell.
const fs = require('fs');
const path = require('path');
const dir = process.argv[2];
const check = (c, w) => { if (!c) { console.error('MISSING: ' + w); process.exit(1); } };
let h = fs.readFileSync(path.join(dir, 'zahlungsart.html'), 'utf8').replace(/\r\n/g, '\n');

const TICK = '<svg aria-hidden="true" data-icon="STA-01-haekchen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const MARK = '<svg class="ok-hero__mark" aria-hidden="true" data-icon="STA-02-haekchen-kreis" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><circle class="ok-hero__ring" cx="12" cy="12" r="8.8" pathLength="1"/><path class="ok-hero__tick" d="M8.5 12.2l2.4 2.4 4.6-4.8" pathLength="1"/></svg>';
const MAIL = '<svg aria-hidden="true" data-icon="SRV-02-e-mail" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5.6" width="18" height="12.8" rx="1.5"/><path d="M3.6 6.5 12 13.4l8.4-6.9"/></svg>';
const TRUCK = '<svg aria-hidden="true" data-icon="USP-03-lieferung" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><g transform="translate(1.97 3.99) scale(0.7042)" stroke-width="2.13"><path d="M4 18.56H2.17A1.42 1.42 0 0 1 .75 17.15V2.16A1.41 1.41 0 0 1 2.17.75h13.31a1.41 1.41 0 0 1 1.41 1.41v2.55h3.38c.38 0 .74.15 1 .41l6.04 6.04c.27.27.42.63.42 1v4.97a1.41 1.41 0 0 1-1.42 1.41h-1.2"/><path d="M16.89 4.71v8.02M10.89 18.56h7.33M20.1 10.4c.7.75 1.85 1.72 3.5 2.25 1.45.46 2.8.4 3.6.25"/><circle cx="7.44" cy="18.56" r="3.45"/><circle cx="21.67" cy="18.56" r="3.45"/></g></svg>';
const ORDER = '2026-104817', SUM = '3.637,48&nbsp;€';
// copy as an icon button (user 2026-12-08: „replace them with icons“), the tick when done; the name stays in aria-label,
// „Kopieren“ as the tooltip. The kit has no copy icon (guideline 40 maps „copy“ to the NAV-17 chain, which read as „attach“ —
// user chose „a real copy icon“): two sheets drawn on the kit's line grid (24 viewBox, 1.5 line, round caps, 2px corners) —
// a PROPOSAL for the kit, not yet in it
const COPY = '<svg aria-hidden="true" data-icon="kopieren-vorschlag" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="8.75" y="8.75" width="11.5" height="11.5" rx="2"/><path d="M15.25 8.75V5.75a2 2 0 0 0-2-2h-7.5a2 2 0 0 0-2 2v7.5a2 2 0 0 0 2 2h3"/></svg>';
const bank = (label, value, copy, extra) => '<div class="ok-bank__row' + (extra ? ' ' + extra : '') + '"><dt>' + label + '</dt><dd><span class="ok-bank__v">' + value + '</span>' +
  '<button type="button" class="ok-copy" data-copy="' + copy + '" aria-label="' + label + ' kopieren" title="Kopieren"><span class="ok-copy__t">' + COPY + '</span><span class="ok-copy__done" aria-hidden="true">' + TICK + '</span></button></dd></div>';

// ONE SCREEN (user 2026-12-07: „a lot of data and info redundant and useless … the page must not need to be scrollable as it's
// a one time page, everything must be visible at the first view“). Kept only what the customer needs right now: the thank-you
// with order number + e-mail and print (one row), the transfer (amount in the title — said once; QR | four details side by side),
// what happens next (one row of four), an account from a password (one line); „Weiter einkaufen“ sits in the side pane on
// desktop. Dropped: the kicker repeating the heading, lead sentences, the „Betrag“ row, „Oder manuell überweisen“, „Ihre
// Angaben“ (in the e-mail, checked on Prüfen), long notes
// the thank-you as the page's ONE BRAND MOMENT (user 2026-12-08: „plain … redesigned creatively“ · „the card is junior level
// created“): a dark Metzler-teal card (the shop's top bar and footer colour) — left the white kit check circle drawing itself,
// the h1 and one line in white, the kit buttons for dark grounds („Weiter einkaufen“ btn-tonal = the strongest, the account
// btn-white); right a white ORDER TICKET: „Bestellnummer“ large in teal with the bank rows' copy button, a perforation with
// two punched notches, then date and confirmation address, print. Phones: the ticket under the text
const TOP =
  '          <div class="chk-top ok-top">\n' +
  '            <section class="ok-thanks" aria-labelledby="ok-thanks-h">\n' +
  '              <div class="ok-thanks__main">\n' +   /* no check mark (user 2026-12-08: „remove the mark“) */
  '                <h1 class="ok-thanks__h ok-hero__h" id="ok-thanks-h" tabindex="-1">Vielen Dank für Ihre Bestellung!</h1>\n' +
  '                <p class="ok-thanks__sub">Wir haben Ihre Bestellung erhalten – die Bestätigung mit allen Details ist per E&#8209;Mail unterwegs.</p>\n' +
  // actions: „Weiter einkaufen“ (the strongest) · „Bestellstatus ansehen“ only for logged-in customers (?konto=1 in the
  // prototype) — the link to the account's orders; guests get no account offer here (user 2026-12-18: login / sign-up on this
  // page is not feasible) · print as the quiet last one (user 2026-12-09: it prints the whole page, so it sits with the actions)
  '                <div class="ok-thanks__act"><a class="btn btn-primary ok-shop" href="https://edelstahl-tuerklingel.de/" target="_blank" rel="noopener">Weiter einkaufen</a>' +
  '<a class="btn btn-secondary ok-auth-open" href="https://edelstahl-tuerklingel.de/Mein-Konto?bestellungen=1" target="_blank" rel="noopener" data-member hidden>Bestellstatus ansehen</a>' +
  '<button type="button" class="ok-print" data-print>Drucken oder als PDF</button></div>\n' +
  '              </div>\n' +
  '              <div class="ok-ticket">\n' +
  '                <dl class="ok-ticket__key"><dt>Bestellnummer</dt><dd><span>' + ORDER + '</span><button type="button" class="ok-copy" data-copy="' + ORDER + '" aria-label="Bestellnummer kopieren" title="Kopieren"><span class="ok-copy__t">' + COPY + '</span><span class="ok-copy__done" aria-hidden="true">' + TICK + '</span></button></dd></dl>\n' +
  '                <div class="ok-ticket__perf" aria-hidden="true"></div>\n' +
  '                <dl class="ok-ticket__facts"><div><dt>Bestelldatum</dt><dd data-today>08.12.2026</dd></div>' +
  '<div><dt>Bestätigung an</dt><dd>max.mustermann<wbr>@example.de</dd></div>' +
  // paid orders (bestaetigung.js): the payment as a ticket fact — no own card (UX review 2026-12-18: the progress bar's
  // ticked „Zahlung“ says it too; the card only pushed „So geht es weiter“ down)
  '<div data-pay-paid hidden><dt>Zahlung</dt><dd>Bezahlt mit <span data-paid-with></span> · ' + SUM + '</dd></div></dl>\n' +
  '              </div>\n' +
  '            </section>\n' +
  '          </div>\n';

// LAYOUT (user 2026-12-08: „placing product list on the middle section, remove the right pane fully, and add a fixed left pane
// displaying the user info“): desktop = the shell's paper pane mirrored to the window's LEFT edge, sticky, with „Ihre Angaben“
// and the after-order actions; the middle column = thank-you, transfer, the full product list + totals, account, trust box.
// Phones: one column — transfer, products, details, account, actions.
//
// the customer's inputs (user 2026-12-07/08: scannable, sorted by topic, built like the transfer card): „Lieferung“ and
// „Rechnung & Kontakt“, label over value. Design pass (user 2026-12-18: „premium and unique“ · „the mass of borders is not
// professional“ · „the current one is junior level“): no inner lines; the shipping window leads (date in bold, „mit DHL
// Paket“ under it), then the delivery address. The icon rail was removed (user 2026-12-18: „remove the icons“): label over
// value only, E-Mail and Telefon with visible labels again. k = id suffix per copy
const ADDR = 'Max&nbsp;Mustermann, Musterstraße&nbsp;12, 72076&nbsp;Tübingen, Deutschland';
// second pass (user: „now the side section looks plain“): each group is a white surface on the card's paper (fill and the kit
// card shadow, no line), the group title above it; the carrier and the payment method carry their kit logo tiles like the
// Prüfen page („DHL Paket [logo]“) — bestaetigung.js swaps the payment logo for paid orders
const LOGO = (cls, data) => '<span class="ft-pay chk-logo" aria-hidden="true"' + (data ? ' ' + data : '') + '><span class="' + cls + '"></span></span>';
const INFO = (k) =>
  '                <div class="ok-info__box"><h3 class="ok-info__g" id="ok-info-' + k + '1">Lieferung</h3>\n' +
  '                  <dl class="ok-info__list" aria-labelledby="ok-info-' + k + '1">\n' +
  '                    <div class="ok-info__row"><dt>Versanddatum</dt><dd class="ok-info__key">Di.,&nbsp;01.12. – Do.,&nbsp;03.12.2026</dd></div>\n' +
  '                    <div class="ok-info__row"><dt>Versandart</dt><dd class="chk-kv__logo"><span>DHL Paket</span>' + LOGO('ship-dhl') + '</dd></div>\n' +
  '                    <div class="ok-info__row"><dt>Lieferadresse</dt><dd>' + ADDR + '</dd></div>\n' +
  '                  </dl></div>\n' +
  '                <div class="ok-info__box"><h3 class="ok-info__g" id="ok-info-' + k + '2">Rechnung &amp; Kontakt</h3>\n' +
  '                  <dl class="ok-info__list" aria-labelledby="ok-info-' + k + '2">\n' +
  '                    <div class="ok-info__row"><dt>Rechnungsadresse</dt><dd>' + ADDR + '</dd></div>\n' +
  '                    <div class="ok-info__row"><dt>Zahlungsart</dt><dd class="chk-kv__logo"><span data-pay-label>Vorkasse Überweisung</span>' + LOGO('pay-vorkasse', 'data-pay-logo') + '</dd></div>\n' +
  '                    <div class="ok-info__row"><dt>E&#8209;Mail</dt><dd>max.mustermann<wbr>@example.de</dd></div>\n' +
  '                    <div class="ok-info__row"><dt>Telefon</dt><dd>0176&nbsp;1234567</dd></div>\n' +
  '                  </dl></div>\n';

// the product list = Prüfen's (index.html .ck-items: image, name, Stückpreis | Anzahl, Hersteller, Konfiguration, line total),
// titled „Ihre Bestellung“, no „Bearbeiten“ (the order is placed); the totals close the card
const ITEMS = (() => {
  const src = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/\r\n/g, '\n');
  const i0 = src.indexOf('            <section class="ck-items chk-items"'), i1 = src.indexOf('</section>', i0);
  check(i0 > 0 && i1 > i0, 'Prüfen product list');
  let s = src.slice(i0, i1);
  const edit = s.match(/<a class="chk-items__edit"[^>]*>Bearbeiten<\/a>/);
  check(edit && s.includes('>Artikel</h2>'), 'product list head');
  s = s.replace(edit[0], '').replace('>Artikel</h2>', '>Ihre Bestellung</h2>').replace('class="ck-items chk-items"', 'class="ck-items chk-items ok-items"');
  return s +
    '              <div class="ok-total">\n' +
    '                <div class="ok-total__row"><span><a class="nx-link" href="https://edelstahl-tuerklingel.de/zahlung-und-versand" target="_blank" rel="noopener" data-legal="versand">Versandkosten</a></span><span>0,00&nbsp;€</span></div>\n' +
    '                <div class="ok-total__row ok-total__row--sum"><span>Gesamtsumme</span><span>' + SUM + '</span></div>\n' +
    '                <div class="ok-total__row ok-total__row--tax"><span>inkl. 19&nbsp;% USt.</span><span>580,77&nbsp;€</span></div>\n' +
    '              </div>\n' +
    '            </section>\n';
})();

// the left pane (desktop): the shell's sticky summary box, titled „Ihre Angaben“ — only the details, so it fits under the shop
// header on a 900px laptop („Weiter einkaufen“ and print sit in the thank-you row)
const SIDE =
  '          <div class="chk-side ok-side">\n' +
  '          <aside class="nx-csum chk-sum" aria-labelledby="ok-side-h">\n' +
  // the grey card holds a heading + the same sub line as the phone copy, then the two white sections
  '            <div class="chk-sum__head"><h2 class="h4 chk-sum__title" id="ok-side-h">Ihre Angaben</h2><p class="ok-pay__sub">Wie bei der Bestellung angegeben · auch in Ihrer Bestätigungs&#8209;E&#8209;Mail</p></div>\n' +
  INFO('s') +
  '          </aside>\n' +
  '          </div>\n';

const MAIN =
  '          <div class="chk-main ok">\n' +
  // prototype switch „Demo: angemeldet“ (user 2026-12-18): shows the logged-in version (the „Bestellstatus ansehen“ link) —
  // the claude.ai links cannot take ?konto=1. Same corner switch as Adresse / Prüfen; for the visit (sessionStorage
  // chk-konto), ?konto=1 / ?konto=0 from a link — set before the first paint
  '            <div class="chk-vswitch ok-vswitch" title="Demo: angemeldet">\n' +
  '              <div class="form-switch"><input class="form-switch-input" type="checkbox" role="switch" id="ok-konto-sw"><label class="form-switch-label sr-only" for="ok-konto-sw">Demo: angemeldet</label></div>\n' +
  '              <script>\n' +
  '                (function () {\n' +
  '                  var sw = document.getElementById(\'ok-konto-sw\'), m = document.querySelector(\'[data-member]\'), on = false;\n' +
  '                  function set(v) { if (m) m.hidden = !v; try { sessionStorage.setItem(\'chk-konto\', v ? \'1\' : \'0\'); } catch (e) {} }\n' +
  '                  try {\n' +
  '                    var q = new URLSearchParams(location.search).get(\'konto\');\n' +
  '                    on = q ? q === \'1\' : sessionStorage.getItem(\'chk-konto\') === \'1\';\n' +
  '                  } catch (e) {}\n' +
  '                  sw.checked = on; set(on);\n' +
  '                  var w = sw.closest(\'.chk-vswitch\'); if (w && w.parentNode !== document.body) document.body.insertBefore(w, document.body.firstChild);   /* corner of the page */\n' +
  '                  sw.addEventListener(\'change\', function () { set(sw.checked); });\n' +
  '                })();\n' +
  '              </script>\n' +
  '            </div>\n' +
  // the transfer (Vorkasse); paid orders hide it and name the payment in the ticket instead (bestaetigung.js)
  '            <section class="ok-card ok-card--accent ok-pay" aria-labelledby="ok-pay-h" data-pay-vorkasse>\n' +
  // the line under the title („innerhalb von 10 Tagen · Versand nach Zahlungseingang · Bankdaten auch per E-Mail“) was
  // removed (user 2026-12-18: „remove this“) — the title and the bank details stand alone
  '              <div class="ok-pay__hd"><h2 class="ok-pay__h" id="ok-pay-h">Jetzt <span class="ok-nowrap">' + SUM + '</span> überweisen</h2></div>\n' +
  '              <div class="ok-pay__grid">\n' +
  '                <div class="ok-qr" id="ok-qr" data-qr data-name="Metzler GmbH" data-iban="DE12345678901234567890" data-bic="ABCDDEFFXXX" data-amount="3637.48" data-ref="' + ORDER + '" hidden>' +
  '<div class="ok-qr__code" data-qr-code role="img" aria-label="GiroCode: Überweisung von ' + SUM.replace('&nbsp;', ' ') + ' an Metzler GmbH, Verwendungszweck ' + ORDER + '"></div>' +
  '<p class="ok-qr__t">Mit der Banking-App scannen</p></div>\n' +
  '                <dl class="ok-bank">\n' +
  '                  ' + bank('Empfänger', 'Metzler GmbH', 'Metzler GmbH') + '\n' +
  '                  ' + bank('IBAN', 'DE12&nbsp;3456 7890&nbsp;1234 5678&nbsp;90', 'DE12345678901234567890', 'ok-bank__row--mono') + '\n' +
  '                  ' + bank('BIC', 'ABCDDEFFXXX', 'ABCDDEFFXXX', 'ok-bank__row--mono') + '\n' +
  '                  ' + bank('Verwendungszweck', ORDER, ORDER, 'ok-bank__row--key') + '\n' +
  '                </dl>\n' +
  '              </div>\n' +
  // phones: the QR folded away (page and banking app share one screen), on request for a second device or a screenshot import
  '              <button type="button" class="ok-qr-more" aria-expanded="false" aria-controls="ok-qr" data-qr-more hidden>QR-Code anzeigen</button>\n' +
  '            </section>\n' +
  // the progress card „So geht es weiter“ was removed (user 2026-12-18: „not needed“)
  // the whole order to double-check (user 2026-12-08: „the product list is not fully visible … users like to see the full list
  // fast and easy“): the Prüfen list (= the cart's) in the middle, totals under it
  ITEMS +
  // phones: the details in the page flow, after the products (desktop: the left pane)
  '            <section class="ok-card ok-info" aria-labelledby="ok-info-h">\n' +   /* grey parent card, the two sections white inside */
  '              <div class="ok-pay__hd"><h2 class="ok-pay__h" id="ok-info-h">Ihre Angaben</h2>' +
  '<p class="ok-pay__sub">Wie bei der Bestellung angegeben · auch in Ihrer Bestätigungs&#8209;E&#8209;Mail</p></div>\n' +
  '              <div class="ok-info__grid">\n' + INFO('m') +
  '              </div>\n' +
  '            </section>\n';

// header: logo only was the checkout's; after the order the page is back in the shop (user 2026-12-08: „on the thank you page we
// have to have the fixed header“, as the live /Bestellabschluss): the kit shop header (trust bar, logo, search, account, cart,
// categories; sticky), rendered by bundle.js
const hdr = h.match(/  <header class="chk-hdr">[\s\S]*?<\/header>\n/);
check(hdr, 'checkout header');
h = h.replace(hdr[0], '  <div data-metzler-header></div>\n');
// top: the hero instead of the step bar
const t0 = h.indexOf('          <div class="chk-top">\n'), t1 = h.indexOf('          <div class="chk-main">\n');
check(t0 > 0 && t1 > t0, 'top bounds');
h = h.slice(0, t0) + TOP + h.slice(t1);
// main column: up to the phone Vorteile copy (kept)
const a = h.indexOf('          <div class="chk-main">\n'), b = h.indexOf('            <section class="chk-perks chk-perks--main"');
check(a > 0 && b > a, 'main column bounds');
h = h.slice(0, a) + MAIN + h.slice(b);
// side pane: „Ihre Bestellung“, no edit link, no voucher
h = h.replace(/<h2 class="h4 chk-sum__title" id="sum-v1">Bestellübersicht/, '<h2 class="h4 chk-sum__title" id="sum-v1">Ihre Bestellung')
     .replace(/<span class="chk-sumbar__label">Bestellübersicht/, '<span class="chk-sumbar__label">Ihre Bestellung');
const edit = h.match(/<a class="chk-sum__edit"[^>]*>Bearbeiten<\/a>/);   /* gone from Zahlungsart since 2026-12-21; removed here if it comes back */
if (edit) h = h.replace(edit[0], '');
const v0 = h.indexOf('            <div class="chk-voucher" data-voucher>'), v1 = h.indexOf('            <hr class="nx-csum__hr chk-sum__hr">');
if (v0 > 0) { check(v1 > v0, 'voucher bounds'); h = h.slice(0, v0) + h.slice(v1); }   /* Zahlungsart has no voucher since 2026-12-21 (only cart + Prüfen) */
// the side pane: the product summary becomes the left pane with the customer's details (SIDE; products are in the middle now)
const s0 = h.indexOf('          <div class="chk-side">\n'), s1 = h.indexOf('          <!-- checkout footer');
check(s0 > 0 && s1 > s0, 'side pane bounds');
h = h.slice(0, s0) + SIDE + h.slice(s1);
// the product list's styles (Prüfen's items.css), after the shell's
h = h.replace(/(<link rel="stylesheet" href="sidecart\.css\?v=\d+">)/, '$1\n  <link rel="stylesheet" href="items.css?v=26">');
check(h.includes('items.css?v=26'), 'items.css link');
// no „Ihre Vorteile“ box on the confirmation (user 2026-12-08: „remove from this section“ — it reassured a decision already made)
const perks = h.match(/\n\s*<section class="chk-perks chk-perks--main"[^\n]*<\/section>/);
check(perks, 'trust box (page copy)');
h = h.replace(perks[0], '');
// the FULL shop footer (user 2026-12-08: „the footer on the thank you page must be the full version“) — after the order the
// page is back in the shop like its header: the kit footer as on every shop page, last in <body>, not the checkout's reduced
// band inside the grid
const cfoot = h.match(/\n\s*<!-- checkout footer[^\n]*-->\n\s*<div class="chk-foot"><div data-metzler-footer><\/div><\/div>/);
check(cfoot, 'checkout footer');
h = h.replace(cfoot[0], '');
check(h.includes('  </main>\n'), 'main end');
h = h.replace('  </main>\n', '  </main>\n  <div data-metzler-footer></div>\n');
// no order bar on the confirmation
const k0 = h.indexOf('        <div class="kaufleiste chk-bar">'), k1 = h.indexOf('      </div>\n      </div>\n    </section>\n  </main>');
check(k0 > 0 && k1 > k0, 'order bar bounds');
h = h.slice(0, k0) + h.slice(k1);
h = h.replace(/<title>[^<]*<\/title>/, '<title>Bestellbestätigung – Kasse | Metzler (Prototyp)</title>');
h = h.replace(/(<link rel="stylesheet" href="sidecart\.css\?v=\d+">)/, '$1\n  <link rel="stylesheet" href="bestaetigung.css?v=76">');
h = h.replace(/(<script src="zahlungsart\.js\?v=\d+"><\/script>)/, '$1\n  <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"></script>\n  <script src="bestaetigung.js?v=34"></script>');
check(h.includes('bestaetigung.css?v=76') && h.includes('bestaetigung.js?v=34') && h.includes('qrcode.min.js'), 'asset links');
check(!h.includes('chk-steps') && !h.includes('kaufleiste') && !h.includes('data-voucher'), 'shell parts removed');
fs.writeFileSync(path.join(dir, 'bestaetigung.html'), h);
console.log('bestaetigung.html built');
