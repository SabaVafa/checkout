# Metzler checkout — clickable prototype

Prototype of the redesigned checkout for edelstahl-tuerklingel.de (JTL-Shop 5), built from the Metzler Design System.
It is a design reference for the developer, not production code: plain HTML, CSS and JavaScript, nothing to build
before running it (one script regenerates the copied pages, see Generated files). It sends no data anywhere: everything
a buyer enters stays in the page.

The cart (Warenkorb) lives in its own prototype, not in this repository.

## Run it

```
python -m http.server 8080
```

Then open http://localhost:8080/ — the root page is step 3 („Prüfen“); the step bar links to the other pages.

## Pages and flow

| Step | File | Own styles / script | What it shows |
|---|---|---|---|
| 1 Adresse | `adresse.html` | `adresse.css`, `adresse2.css`, `adresse.js` | contact, billing and delivery address, optional account |
| 2 Zahlungsart | `zahlungsart.html` | — | shipping method and the payment list |
| 3 Prüfen | `index.html` | `pruefen.css`, `pruefen.js` | review of all entries, order button |
| Karte abgelehnt | `abgelehnt.html` | `abgelehnt.css`, `abgelehnt.js` | Prüfen after a declined card: retry, other card, other method |
| Bestätigung | `bestaetigung.html` | `bestaetigung.css`, `bestaetigung.js` | thank-you page (Vorkasse transfer or paid order) |

Shared files:

- `zahlungsart.css` / `zahlungsart.js` — the checkout shell (header, step bar, order summary, voucher, phone order bar,
  legal pop-ups, field errors). Loaded by Adresse, Zahlungsart, Karte abgelehnt and Bestätigung.
- `sidecart.css`, `items.css`, `trust.css` / `trust.js`, `warranty.css` / `warranty.js`, `touch.css` — summary list,
  product list, trust box, warranty sheet, touch target sizes.
- `metzler/project/claude-code/` — the Metzler Design System runtime (tokens, `bundle.css`, `bundle.js` with the kit
  header and footer). Do not edit; it comes from the kit.
- `cards/`, `products/`, `trust/`, `badges/`, `legal/` — images and logos.

Every CSS / JS link carries a `?v=` number; it was raised on each change to bust caches.

### Generated files

`bestaetigung.html` is generated: its shell (header, summary, assets) comes from `zahlungsart.html`, its product list
from `index.html`, and its own content from `tools/build-bestaetigung.js`. Change the script or the source pages, not
`bestaetigung.html` itself.

`checkout-adresse.html`, `checkout-zahlungsart.html`, `checkout-pruefen.html` and `checkout-abgelehnt.html` are
generated copies of the pages above for the shared claude.ai prototype links. They differ only in their links and asset
paths. Use the source pages listed in the table.

After changing a source page, run:

```
node tools/build.js
```

It rewrites the generated pages and `_flow/` (the linked pages the shared prototype links carry; not in git).

## Prototype-only parts (not to build)

- **Corner switches** (a white pill in the bottom-left corner on Prüfen and Bestätigung, on every width; on phones it floats
  above the Prüfen order bar) compare design variants and demo states. Adresse has none: its
  form is one continuous card (`adresse2.css` on top of `adresse.css`) with the PayPal Express-Kasse above it. The choice stays for the
  visit (sessionStorage) and can be set from the URL:

  | Page | Switch | URL |
  |---|---|---|
  | Prüfen | Variante 2: details in one row | `?ansicht=reihe` / `?ansicht=karten` |
  | Prüfen | Demo: PayPal does not load | `?zahlung=paypal&paypal=fehler` |
  | Bestätigung | Demo: logged in („Bestellstatus ansehen“ shown) | `?konto=1` / `?konto=0` |

- **Other demo states**

  | URL | State |
  |---|---|
  | `index.html?zahlung=paypal` or `?zahlung=paylater` | Prüfen with PayPal as the payment method |
  | `abgelehnt.html#abgelehnt` | the declined-card state at once (otherwise the first order click declines) |
  | `bestaetigung.html?zahlung=PayPal` (any method name) | paid order instead of the Vorkasse transfer |
  | `adresse.html?versand=spedition` or `#spedition` | a Fahrradgarage (Speditionsversand) in the cart; pick e.g. Vereinigtes Königreich as billing country |

- **Toasts** („Prototyp“ notes) stand in for things the shop does: login, opening PayPal, sending forms.
- **Demo data:** order number 2026-104817, the cart (10 Artikel in 9 Positionen, one of them a set), the shipping
  dates, the PLZ → Ort list in `adresse.js`, and the bank details. The IBAN (DE12 3456 7890 1234 5678 90) and BIC (ABCDDEFFXXX) are placeholders: use Metzler's real account.
- Legal pages (AGB, Widerruf, Versand) open in a pop-up with a note, because the shop cannot be framed from here.

## Behaviour to build

- **Delivery country with its own shop** (Adresse): Schweiz (metzlergmbh.ch) and Luxemburg (metzlergmbh.lu) show a note under „Land“
  with a button to that country's shop and „Anderes Lieferland wählen“; the step does not continue while one of them is
  the delivery country. Only the delivery country counts — the billing country only when the delivery address is the
  same. Shop URLs and wording come from the live country dialog (see `SHOPS` in `adresse.js`).
- **Items that ship only to some countries** (Adresse; demo `?versand=spedition`). The live shop silently hides
  „Lieferadresse entspricht der Rechnungsadresse“ and opens a delivery form set to Deutschland, with no reason given.
  Here, when the billing country is outside the item's countries:
  - a note under the billing „Land“ says why: „Lieferung nach Deutschland oder Österreich – Die Fahrradgarage liefern
    wir per Spedition nach Deutschland und Österreich. Bitte geben Sie unten eine Lieferadresse in einem dieser Länder an.
    Für eine Lieferung in andere Länder kontaktieren Sie uns bitte.“ „kontaktieren Sie uns“ links to the shop's contact
    page (new tab), as on the Zahlung & Versand page — other countries are possible on request, so the note never says
    „nur“; then the link „Warenkorb bearbeiten“ (no button: the delivery form opens right below). It is the kit's info
    alert (`.alert-info .alert--flat`, the checkout's light „Hauch“ look) with `.alert__link`s;
  - „Lieferadresse entspricht …“ is hidden and the delivery address opens, without moving the focus;
  - the delivery address has the line „Nur Deutschland oder Österreich möglich (Speditionsversand).“ under its heading;
    its „Land“ lists only those countries and starts at „Land wählen“ (no silent preset; „Bitte wählen“ if left empty);
  - back to a deliverable billing country with nothing typed into the delivery form: „Lieferadresse entspricht …“ is ticked
    again and the form closes.
  The cart item carries the rule (`data-versand`; `RULES` in `adresse.js`); the most limited item decides. Spedition: DE,
  AT. Sperrgut follows the same pattern with its own list (DE, AT, BE, FR, IT, LU, NL). In the side list the item says
  „Speditionsversand (DE + AT)“.
- **Payment list** (Zahlungsart): PayPal, Später Bezahlen, card, Apple Pay, Google Pay, Klarna, Vorkasse — name and
  logo only, no explanation line (decided; the `pay-opt__sub` texts in the markup are hidden and are not to be built).
  Choosing the card opens its form. On the live shop Apple Pay only appears on Apple devices.
- **No payment chosen** (Zahlungsart, Karte abgelehnt): nothing is preselected. „Weiter“ without a choice shows „Bitte
  wählen Sie eine Zahlungsart.“ in a red kit alert right under the „Zahlungsart“ heading, above the options; every
  option's radio turns red, the page scrolls to the heading and the first option gets the focus. Choosing one clears it.
- **Card form** (opens inside the chosen „Kredit- und Debitkarte“ tile, in the order of the card itself):
  - the 9 accepted card logos above the number; the recognised brand stays in colour with a tick, the others grey out;
  - the number is grouped while typing (4-4-4-4, Amex 4-6-5, Diners 4-6-4); after 6 digits the bank and card type show
    under it („Visa Debitkarte · Sparkasse“, from the payment provider's BIN lookup);
  - Ablaufdatum gets its slash automatically („4“ becomes „04/“); the Sicherheitsnummer takes 3 digits, or 4 for Amex
    with the hint „4 Ziffern auf der Vorderseite“;
  - each field is checked when it is left: „Karte nicht akzeptiert“, „Unvollständige Eingabe“, „Nummer prüfen“ (check
    digit), „Ungültig“, „Abgelaufen“; „Weiter“ marks all and focuses the first error;
  - „Adresse des Karteninhabers gleicht Rechnungsadresse“ is ticked; unticked shows Straße und Hausnummer, PLZ, Ort, Land.
- **PayPal does not load** (Prüfen): after a few seconds without PayPal's script, instead of an endless spinner, the
  order button area shows it — a short warning line above the button („PayPal lädt gerade nicht – es wurde nichts
  bezahlt.“), the button becomes „Erneut mit PayPal versuchen“, and a text link „Andere Zahlungsart wählen“ sits under it
  (side panel on desktop, the bottom bar on phones).
- **Declined card** (Karte abgelehnt): the buyer stays on the review step with the order still open; retry, another card
  or another method for the same order.
- **Thank-you page** (Bestätigung): Vorkasse shows the transfer card (GiroCode QR, copy buttons) under the thank-you
  card, then the order. Paid orders show „Bezahlt mit … · amount“ in the order ticket instead of the transfer card. „Bestellstatus ansehen“ is shown only to logged-in customers and links to their orders; guests
  get no login or sign-up offer on this page.
- **Phones:** on Adresse and Zahlungsart the step button sits in the page under the form; on Prüfen and Karte abgelehnt
  the order button is in a fixed bar at the bottom.
- **Shipping line** (order summary on every step, and the phone order bar on Prüfen), the same as the cart: row 1
  „Versandkosten“ (link to Zahlung & Versand) and the amount; row 2 a detail row like „inkl. 19 % USt.“: „DHL-Versand“
  on the left in grey, the date „Di., 01.12. – Do., 03.12.“ on the right in the amounts column (black, regular weight,
  no year). „Versand“ because it is the shipping date, not a delivery date. The order ships when its last product is
  ready, so the range runs from the latest start to the latest end of the products' shipping windows. The carrier is not
  placed next to „Versandkosten“, where it read like part of the cost. On Bestätigung the shipping method and date are
  in „Ihre Angaben“.
- **Set** (Metzler Set): one entry with the set's own product photo, the „−10 % im Set“ badge, the items inside it with
  their set prices, and the set total with „Set-Vorteil“. In the side list of Adresse and Zahlungsart it is one grouped
  block.
- **Lieferadresse on Prüfen:** when it is the same as the Rechnungsadresse, its group starts closed and says so in one
  line („Lieferadresse entspricht der Rechnungsadresse“).
- **Gutschein:** „Gutschein einlösen“ is offered in the cart and on Prüfen only, not on Adresse and Zahlungsart.
- **Benefits box** (Trusted Shops, rating, Kundenservice, Versandkostenfrei): wording as on the live shop, except
  „Versandkostenfrei“, which follows the shipping rules of the Zahlung & Versand page: free from 99,00 € to Germany and
  Austria, Sperrgut always free, Spedition excluded. Same tone as the live box, but the live box says „innerhalb von
  Deutschland“ and „ausgenommen Sperrgut“, which is not correct.

## Open decisions

- **Vorkasse deadline:** the pages say „innerhalb von 10 Tagen“ and that the order is cancelled after that. This is a
  proposal; Metzler has not decided it. The cancellation must be set up in the shop or JTL-Wawi, and the AGB wording
  must match.
- **Orders link:** `https://edelstahl-tuerklingel.de/Mein-Konto?bestellungen=1` is the usual JTL-Shop 5 address of the
  order list; check it on the live shop.

## Known issues (check of 18 Dec 2026)

Automated accessibility scan (desktop 1366 px and phone 375 px, all states above): no contrast failures, every field and
button has a name, no duplicate IDs, one h1 per page, no sideways scrolling. Not tested: a real screen reader and a full
keyboard walk-through. Open points:

| Point | Where |
|---|---|
| Struck price „statt 209,00 €“ has no reference („UVP“ or lowest price of the last 30 days, § 11 PAngV) | product list, all pages |
| Search field without a label; header icons, pop-up close and footer rating arrows under 44 px | kit header, modal, footer |

The copy icon is drawn on the kit's grid and proposed as a kit addition (`data-icon="kopieren-vorschlag"`); it and the
icons of the removed progress bar are in `icons-for-designer/`.
