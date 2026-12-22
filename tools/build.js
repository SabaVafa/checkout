// Regenerates every generated page after a change to a source page or its shared CSS / JS version numbers:
//   1. the four checkout-*.html publish copies (index, adresse, zahlungsart, abgelehnt without the document wrapper)
//   2. bestaetigung.html (built from zahlungsart.html's shell and index.html's product list)
//   3. _flow/ — the linked full pages every shared prototype link carries (git-ignored)
// Run from anywhere: node tools/build.js
const { execFileSync } = require('child_process');
const path = require('path');
const root = path.join(__dirname, '..');
for (const s of ['copy-pruefen.js', 'copy-adresse.js', 'copy-zahlungsart.js', 'copy-abgelehnt.js', 'build-bestaetigung.js', 'link-pages.js']) {
  process.stdout.write(s + ': ');
  execFileSync(process.execPath, [path.join(__dirname, s), root], { stdio: 'inherit' });
}
