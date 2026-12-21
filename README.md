# Metzler checkout — clickable prototype

Prototype of the redesigned checkout for edelstahl-tuerklingel.de (JTL-Shop 5), built from the Metzler Design System.
It is a design reference for the developer, not production code: plain HTML, CSS and JavaScript, no build step. It
sends no data anywhere: everything a buyer enters stays in the page.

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

### Files to ignore

`checkout-adresse.html`, `checkout-zahlungsart.html`, `checkout-pruefen.html` and `checkout-abgelehnt.html` are
generated copies of the pages above for the shared claude.ai prototype links. They differ only in their links and asset
paths. Use the source pages listed in the table.

## Prototype-only parts (not to build)

- **Corner switches** (top left on Adresse, Prüfen and Bestätigung) compare design variants and demo states. The choice stays for the
  visit (sessionStorage) and can be set from the URL:

  | Page | Switch | URL |
  |---|---|---|
  | Adresse | Variante 2: one continuous form | `?adresse=2` |
  | Adresse | Express-Kasse: PayPal above the form | `?express=1` / `?express=0` |
  | Prüfen | Variante 2: details in one row | `?ansicht=reihe` / `?ansicht=karten` |
  | Prüfen | Demo: PayPal does not load | `?zahlung=paypal&paypal=fehler` |
  | Bestätigung | Demo: logged in („Bestellstatus ansehen“ shown) | `?konto=1` / `?konto=0` |

- **Other demo states**

  | URL | State |
  |---|---|
  | `index.html?zahlung=paypal` or `?zahlung=paylater` | Prüfen with PayPal as the payment method |
  | `abgelehnt.html#abgelehnt` | the declined-card state at once (otherwise the first order click declines) |
  | `bestaetigung.html?zahlung=PayPal` (any method name) | paid order instead of the Vorkasse transfer |

- **Toasts** („Prototyp“ notes) stand in for things the shop does: login, opening PayPal, sending forms.
- **Demo data:** order number 2026-104817, the cart of six items, the PLZ → Ort list in `adresse.js`, and the bank
  details. The IBAN (DE12 3456 7890 1234 5678 90) and BIC (ABCDDEFFXXX) are placeholders: use Metzler's real account.
- Legal pages (AGB, Widerruf, Versand) open in a pop-up with a note, because the shop cannot be framed from here.

## Behaviour to build

- **Delivery country with its own shop** (Adresse): Schweiz (metzlergmbh.ch) and Luxemburg (metzlergmbh.lu) show a note under „Land“
  with a button to that country's shop and „Anderes Lieferland wählen“; the step does not continue while one of them is
  the delivery country. Only the delivery country counts — the billing country only when the delivery address is the
  same. Shop URLs and wording come from the live country dialog (see `SHOPS` in `adresse.js`).
- **Payment list** (Zahlungsart): PayPal, Später Bezahlen, card, Apple Pay, Google Pay, Klarna, Vorkasse, each with a
  one-line explanation. On the live shop Apple Pay only appears on Apple devices.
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
