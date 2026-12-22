// index.html → checkout-pruefen.html (the artifact page: no doctype/html/head/body wrapper, shorter title)
const fs = require("fs");
const dir = process.argv[2];
const drop = [/^<!doctype html>\s*$/i, /^<html[^>]*>\s*$/i, /^\s*<head>\s*$/i, /^\s*<meta charset[^>]*>\s*$/i, /^\s*<meta name="viewport"[^>]*>\s*$/i, /^\s*<\/head>\s*$/i, /^\s*<body>\s*$/i, /^\s*<\/body>\s*$/i, /^\s*<\/html>\s*$/i];
const src = fs.readFileSync(dir + "/index.html", "utf8");
const out = src.split(/\r?\n/).filter(l => !drop.some(r => r.test(l))).join("\n").replace(/<title>[^<]*<\/title>/, "<title>Checkout-Schritt Prüfen</title>");
fs.writeFileSync(dir + "/checkout-pruefen.html", out);
const v = (out.match(/pruefen\.css\?v=(\d+)/) || [])[1];
console.log("regenerated, asset version " + v + ", Warenkorb in summary: " + out.includes("chk-sum__cart") + ", left group gone: " + !out.includes("v1-cart-t"));
