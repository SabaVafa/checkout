// adresse.html → checkout-adresse.html (the artifact page: no doctype/html/head/body wrapper, artifact title)
const fs = require("fs");
const dir = process.argv[2];
const drop = [/^<!doctype html>\s*$/i, /^<html[^>]*>\s*$/i, /^\s*<head>\s*$/i, /^\s*<meta charset[^>]*>\s*$/i, /^\s*<meta name="viewport"[^>]*>\s*$/i, /^\s*<\/head>\s*$/i, /^\s*<body>\s*$/i, /^\s*<\/body>\s*$/i, /^\s*<\/html>\s*$/i];
const src = fs.readFileSync(dir + "/adresse.html", "utf8");
const out = src.split(/\r?\n/).filter(l => !drop.some(r => r.test(l))).join("\n").replace(/<title>[^<]*<\/title>/, "<title>Checkout-Schritt Adresse</title>");
fs.writeFileSync(dir + "/checkout-adresse.html", out);
console.log("regenerated checkout-adresse.html, own assets: " + /zahlungsart\.css\?v=\d+/.test(out) + ", pruefen links: " + /(href|src)="pruefen\./.test(out));
