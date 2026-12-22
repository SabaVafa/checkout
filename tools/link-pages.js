// Publish copies (run right after the regens): every artifact carries the whole linked flow as files —
// adresse.html, zahlungsart.html, pruefen.html (= index.html) next to its own page — so links stay inside the same preview frame.
// Rewrites the four checkout-*.html publish copies and writes the full-document pages to _flow/ (git-ignored).
const fs = require('fs');
const path = require('path');
const dir = process.argv[2], out = path.join(dir, '_flow');
const PAGES = { adresse: 'adresse.html', zahlungsart: 'zahlungsart.html', pruefen: 'pruefen.html', bestaetigung: 'bestaetigung.html' };
function link(t, name) {
  if (t.includes('window.CHK_PAGES')) throw new Error('already linked: ' + name);
  t = t.replace(/href="index\.html"/g, 'href="pruefen.html"');
  if (!t.includes('<script>')) throw new Error('no inline script in ' + name);
  return t.replace('<script>', '<script>\n    window.CHK_PAGES = ' + JSON.stringify(PAGES) + ';');
}
fs.mkdirSync(out, { recursive: true });
for (const f of ['checkout-adresse.html', 'checkout-zahlungsart.html', 'checkout-pruefen.html', 'checkout-abgelehnt.html']) {
  const p = path.join(dir, f);
  fs.writeFileSync(p, link(fs.readFileSync(p, 'utf8'), f));
}
for (const [src, dst] of [['adresse.html', 'adresse.html'], ['zahlungsart.html', 'zahlungsart.html'], ['index.html', 'pruefen.html'], ['bestaetigung.html', 'bestaetigung.html']]) {
  fs.writeFileSync(path.join(out, dst), link(fs.readFileSync(path.join(dir, src), 'utf8'), src));
}
const left = ['checkout-adresse.html', 'checkout-zahlungsart.html', 'checkout-pruefen.html', 'checkout-abgelehnt.html']
  .filter(f => /href="(index\.html|https:\/\/claude\.ai)/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
console.log('flow pages written to ' + out + (left.length ? ', LEFTOVER links in ' + left.join(', ') : ', links all relative'));
