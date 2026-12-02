#!/usr/bin/env node
// kit-check.mjs — the Metzler kit test for every new page, redesign, section or prototype.
// Run it before saying "done". It renders the page in headless Chrome at 1440 · 1024 · 768 · 390 · 320 px and checks
//   ❌ MUST FIX      kit rules: kit header + footer, header not sticky at load, 100rem container aligned with the logo,
//                   no sideways scrolling, no broken images, <img> with width/height, no lazy absolute images (Safari),
//                   one icon style per group (same set/grid, line, size, colour side by side), feature-block rhythm, inline PDF links next to text, alternating section bands,
//                   type ladder (one display-size bold heading per section, statement lines regular weight),
//                   own CSS: rem only, tokens only, no hover lift/scale, no own font-family
//                   no accent stripes (v2.23): no thick coloured edge on one side of a card / box / quote / list item
//   ❓ NOT IN THE KIT icons that are not on the Icons page, colours outside the palette, foreign fonts, own classes
//                   (new elements). Do not keep these silently: ASK THE PERSON whether to use the closest kit part
//                   or to create a new kit element (then it is added to the kit first).
// Usage:  node kit-check.mjs <page.html | http://localhost:…> [--out <dir>] [--widths 1440,390]
//         node kit-check.mjs --kit   → source scan of the kit itself (index.html, COMPONENTS/SECTIONS/FOR-CLAUDE.md, patterns/, tools/sections/src/,
//                                       header/, footer/, starter template) for accent stripes; exit 1 when one is not allow-listed
// Writes <out>/report.md and a screenshot per width (default out: _kit-check next to the page / in the cwd).
// Needs Google Chrome (or Chromium) in /Applications. Exit code 1 when something must be fixed.
// Data: kit-data.json next to this file (generated from the kit by build_data.py — ships with the Claude Design package).

import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const outArg = opt('--out', null);
const WIDTHS = opt('--widths', '1440,1024,768,390,320').split(',').map(Number);

/* ── accent stripes (v2.23) ── user, 19 Nov 2026: „dont use these styles at all, it is so common from ai, make it more like people made“.
   Never a thick coloured edge on one side of a card, box, callout, note, quote, column or list item: border-left / -top /
   -inline-start / -block-start ≥ 0.125rem in a colour, or an inset box-shadow bar ≥ 0.125rem (inset 0.25rem 0 0 …).
   Also as a pseudo-element: ::before / ::after, absolutely positioned at an edge, ≤ 0.375rem wide (full height) or
   ≤ 0.375rem high (full width), with a coloured background (left:0; top:0; bottom:0; width:0.25rem; background:…).
   Allowed: 0.0625rem dividers, transparent (CSS triangles), the selected marker in nav / tabs, focus rings. */
const STRIPE_OK_SEL = /nav|menu|(?<![a-z])tabs?(?![a-z])|tab-|-tab|tablist|is-sel|is-active|\.active|aria-current|aria-selected|:focus/i;
// Offen: live im Shop, Änderung braucht Entwicklung — kit parts that mirror an element on edelstahl-tuerklingel.de keep their stripe
// until the live shop changes (CHANGELOG v2.23). Remove an entry once the live element is fixed.
const STRIPE_ALLOW = [
  { sel: /\.xdm__quote/, why: 'XDM10-Banner quote — live on the Startseite (.xdm__quote, border-left 2px)' },
  { sel: /\.advisor__hint/, why: 'Kaufberater hint — live plugin metzler_advisor (.mtz-advisor__hint)' },
  { sel: /\.advisor__sent/, why: 'Kaufberater „gesendet“ — live plugin metzler_advisor (.mtz-advisor__sent, inset bar)' },
  { sel: /\.advisor__konfigcard/, why: 'Kaufberater config card — live plugin metzler_advisor (.mtz-advisor__konfigcard::before, 4px teal bar)' },
  { sel: /\.price-card/, why: 'Price Card — live on product pages (.pdp-price-card::before, 0.1875rem teal bar)' },
  { sel: /\.cm-row/, why: 'Contact modal row — live (#vdm10-contact-popup .cm-row::after, teal→mint bar on hover)' },
  { sel: /\.fza-item/, why: 'FAQ accordion item — live on product and category pages (.fza-item::before, 0.25rem teal bar on open)' },
];
const toRem = (t) => { const m = String(t).match(/^(-?[\d.]+)(rem|em|px)?$/); if (!m) return null; return m[2] === 'px' ? +m[1] / 16 : +m[1]; };
const splitTop = (v, sep) => { const out = []; let d = 0, cur = ''; for (const ch of v) { if ('({['.includes(ch)) d++; if (')}]'.includes(ch)) d--; if (d === 0 && (sep === ' ' ? /\s/.test(ch) : ch === sep)) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
function stripeDecl(prop, value, block) {
  const v = value.replace(/!important/, '').replace(/^['"`]|['"`],?$/g, '').trim();
  if (/^box-?[sS]hadow$/.test(prop.replace('-s', 'S'))) {
    if (!/\binset\b/.test(v)) return null;
    for (const sh of splitTop(v, ',')) {
      if (!/\binset\b/.test(sh)) continue;
      const nums = splitTop(sh.replace(/\binset\b/, ''), ' ').map(toRem).filter((x) => x !== null);
      if (nums.length < 2) continue;
      const [x, y, blur = 0] = nums;
      if ((Math.abs(x) >= 0.125 || Math.abs(y) >= 0.125) && blur === 0) return `${prop}: ${v}`;
    }
    return null;
  }
  const w = splitTop(v, ' ').map((p) => ({ thin: 0.0625, medium: 0.1875, thick: 0.3125 })[p] ?? toRem(p)).find((x) => x !== null && x !== undefined);
  if (w === undefined || w < 0.125 || /\b(none|hidden)\b|transparent/.test(v)) return null;
  if (/transparent/.test(block)) return null;               // CSS triangle (tooltip / arrow tip)
  return `${prop}: ${v}`;
}
// text: CSS, HTML with <style>, Markdown with css blocks or JS with style objects / template CSS → [{line, sel, decl, allow}]
function accentStripes(text) {
  const t = text.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).replace(/\$\{[^{}]*\}/g, (c) => '$(' + c.slice(2, -1) + ')');
  const hits = [];
  const re = /(?<![\w-])(border-(?:left|top|inline-start|block-start)|border(?:Left|Top|InlineStart|BlockStart)|box-shadow|boxShadow)\s*:\s*(`[^`]*`|'[^']*'|"[^"]*"|[^;}\n]+)/g;
  for (const m of t.matchAll(re)) {
    const open = t.lastIndexOf('{', m.index), close = t.indexOf('}', m.index);
    const prev = Math.max(t.lastIndexOf('}', open - 1), t.lastIndexOf(';', open - 1), t.lastIndexOf('\n\n', open - 1), t.lastIndexOf('>', open - 1));
    const sel = t.slice(prev + 1, open).replace(/\s+/g, ' ').trim().slice(-120);
    if (STRIPE_OK_SEL.test(sel)) continue;
    const decl = stripeDecl(m[1], m[2], t.slice(open + 1, close < 0 ? undefined : close));
    if (!decl) continue;
    const allow = STRIPE_ALLOW.find((a) => a.sel.test(sel));
    hits.push({ line: t.slice(0, m.index).split('\n').length, sel: sel || '(inline style)', decl: decl.slice(0, 90), allow });
  }
  // pseudo-element bars: ::before / ::after, absolute at an edge, thin (≤ 0.375rem) and full length, coloured background
  for (const m of t.matchAll(/([^{}]*::?(?:before|after)[^{}]*)\{([^{}]*)\}/g)) {
    const sel = m[1].replace(/\s+/g, ' ').trim().slice(-120), body = m[2];
    if (STRIPE_OK_SEL.test(sel)) continue;
    const d = (k) => { const x = body.match(new RegExp('(?:^|[;\\s])' + k + '\\s*:\\s*([^;]+)')); return x ? x[1].trim() : null; };
    if (!/^(absolute|fixed)/.test(d('position') || '')) continue;
    const bg = d('background') || d('background-color');
    if (!bg || /^(none|transparent|0)\b/.test(bg) || /gradient\(/.test(bg) && !/var\(--color|#|rgb/.test(bg)) continue;
    const zero = (v) => v !== null && /^0(rem|px|%)?$/.test(v);
    const ins = (d('inset') || '').split(/\s+/);   // inset: top right bottom left
    const edge = { t: zero(d('top')) || zero(ins[0]), r: zero(d('right')) || zero(ins[1] ?? ins[0]), b: zero(d('bottom')) || zero(ins[2] ?? ins[0]), l: zero(d('left')) || zero(ins[3] ?? ins[1] ?? ins[0]) };
    const w = toRem(d('width') || ''), h = toRem(d('height') || '');
    const vert = w !== null && w > 0 && w <= 0.375 && ((edge.t && edge.b) || d('height') === '100%') && (edge.l || edge.r);
    const horz = h !== null && h > 0 && h <= 0.375 && ((edge.l && edge.r) || d('width') === '100%') && (edge.t || edge.b);
    if (!vert && !horz) continue;
    hits.push({ line: t.slice(0, m.index + m[0].indexOf('{')).split('\n').length, sel, decl: `${vert ? 'width: ' + d('width') : 'height: ' + d('height')} bar, background: ${bg}`.slice(0, 90), allow: STRIPE_ALLOW.find((a) => a.sel.test(sel)) });
  }
  return hits;
}
const STRIPE_MSG = 'accent stripe — no thick coloured edge on one side of a card, box, quote or list item (border, inset shadow or ::before/::after bar, v2.23): use a full 0.0625rem neutral border or none, a heading/label, a small kit icon or a status chip';

if (args.includes('--kit')) {
  const KIT = resolve(HERE, '..', '..');
  if (!existsSync(join(KIT, 'index.html')) || !existsSync(join(KIT, 'COMPONENTS.md'))) { console.log('kit sources not found next to this script (--kit runs only inside the Metzler UI Kit folder)'); process.exit(2); }
  const walk = (d) => existsSync(d) ? readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (/^(_kit-check|node_modules|assets|img|images|fonts)$/.test(e.name) ? [] : walk(join(d, e.name))) : /\.(css|html|md|js)$/.test(e.name) ? [join(d, e.name)] : []) : [];
  const files = ['index.html', 'COMPONENTS.md', 'SECTIONS.md', 'FOR-CLAUDE.md', 'metzler-tokens.css'].map((f) => join(KIT, f))
    .concat(walk(join(KIT, 'patterns')), walk(join(KIT, 'tools/sections/src')), walk(join(KIT, 'header')), walk(join(KIT, 'footer')), walk(join(KIT, 'tools/starter/template/src')));
  let bad = 0, allowed = 0;
  console.log('# Kit source check · accent stripes (v2.23)\n');
  // .md: only fenced code blocks count, never prose or a block that shows a WRONG example (line numbers kept)
  const mdCode = (txt) => txt.replace(/```[^\n]*\n([\s\S]*?)```|[^`]+|`/g, (all, code) => code !== undefined && !/WRONG|❌/.test(code) ? all : all.replace(/[^\n]/g, ' '));
  for (const f of files) for (const h of accentStripes(f.endsWith('.md') ? mdCode(readFileSync(f, 'utf8')) : readFileSync(f, 'utf8'))) {
    const at = `${f.slice(KIT.length + 1)}:${h.line}  ${h.sel}  →  \`${h.decl}\``;
    if (h.allow) { allowed++; console.log(`- ⏸ allowed (live shop): ${at} — ${h.allow.why}`); }
    else { bad++; console.log(`- ❌ ${STRIPE_MSG}: ${at}`); }
  }
  console.log(`\n${files.length} files · ${bad} to fix · ${allowed} allowed (live im Shop, Änderung braucht Entwicklung)`);
  process.exit(bad ? 1 : 0);
}

const target = args[0];
if (!target) { console.log('usage: node kit-check.mjs <page.html | URL> [--out dir] [--widths 1440,390]   ·   node kit-check.mjs --kit'); process.exit(2); }
const isUrl = /^https?:\/\//.test(target);
const pagePath = isUrl ? null : resolve(target);
if (!isUrl && !existsSync(pagePath)) { console.log('page not found: ' + pagePath); process.exit(2); }
const URL_ = isUrl ? target : pathToFileURL(pagePath).href;
const OUT = resolve(outArg || (isUrl ? '_kit-check' : join(dirname(pagePath), '_kit-check')));
const DATA = JSON.parse(readFileSync(join(HERE, 'kit-data.json'), 'utf8'));
const KIT_CLASSES = new Set(DATA.classes);
const CHROME = ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);

const must = new Map();   // text → widths
const probeFailed = [];   // v2.50: a broken page check is reported first and fails the run (it hid among 149 items for 4 days)
const ask = new Map();    // key → {what, group}
const GROUPS = {
  icon: ['Icons not from the Icons page', 'Is there a kit icon for it (ICONS.md, old → new table)? If not: draw a new Linien icon and add it to the kit first?'],
  colour: ['Colours outside the kit palette', 'Use the closest kit token — or add the colour to the kit as a new token?'],
  font: ['Fonts that are not the kit font', 'Switch to var(--font-family) (Helvetica Neue / Arial)?'],
  block: ['Own elements (not a kit component or section)', 'For each: is it a kit component under another name (COMPONENTS.md / SECTIONS.md)? If not: keep it only on this page — or add it to the kit as a new element?'],
};
const passed = [];
const addMust = (msg, w = '') => { const s = must.get(msg) || new Set(); if (w) s.add(w); must.set(msg, s); };
const addAsk = (key, what) => { if (!ask.has(key)) ask.set(key, { what, group: key.split(':')[0].replace('iconcode', 'icon') }); };

/* ───────────────────────────── 1 · OWN CSS (source lint) ───────────────────────────── */
// Only the page's own styles: inline <style>, style="…" and linked stylesheets that are not kit files.
const KIT_FILE = /metzler-tokens\.css|bundle\.css|patterns\.css|\/kit-[\w-]+\.css|Metzler%20UI%20Kit|Metzler UI Kit|\/metzler\/project\/|header\/preview|footer\/preview|fonts\.googleapis/i;
async function getText(ref, base) {
  try {
    const u = new URL(ref, base);
    if (u.protocol === 'file:') return readFileSync(fileURLToPath(u), 'utf8');
    const r = await fetch(u); return r.ok ? await r.text() : '';
  } catch { return ''; }
}
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
function lintCss(file, css) {
  const body = strip(css);
  body.split('\n').forEach((line, i) => {
    const where = `${file}:${i + 1}`;
    if (/^\s*@media|^\s*@container/.test(line)) return;
    if (/(?<![\w.#-])\d*\.?\d+px\b/.test(line)) addMust(`px value in own CSS — use rem (16px = 1rem): ${where} \`${line.trim().slice(0, 80)}\``);
    if (/#[0-9a-fA-F]{3,8}\b|\brgba?\(|\bhsla?\(/.test(line) && !/var\(--/.test(line) && !/url\(/.test(line))
      addMust(`raw colour in own CSS — use a kit token var(--color-…): ${where} \`${line.trim().slice(0, 80)}\``);
    // FOR-CLAUDE §3: forbidden font sizes 15 · 17 · 19 · 22 · 28 · 32 · 36 px (rem: 0.9375 · 1.0625 · 1.1875 · 1.375 · 1.75 · 2 · 2.25)
    if (/font-size\s*:\s*(0?\.9375|1\.0625|1\.1875|1\.375|1\.75|2|2\.25)rem\b/.test(line))
      addMust(`font size outside the kit scale (15/17/19/22/28/32/36 px are forbidden — use 12 · 14 · 16 · 18 px or a heading class): ${where} \`${line.trim().slice(0, 80)}\``);
    if (/font-family\s*:/.test(line) && !/var\(--font-family/.test(line) && !/inherit/.test(line))
      addMust(`own font-family — only var(--font-family): ${where} \`${line.trim().slice(0, 80)}\``);
  });
  for (const h of accentStripes(body)) if (!h.allow) addMust(`${STRIPE_MSG}: ${file}:${h.line} "${h.sel.slice(0, 60)}" \`${h.decl}\``);
  for (const m of body.matchAll(/([^{}]*:hover[^{}]*)\{([^}]*)\}/g))
    if (/transform\s*:\s*[^;]*(translate|scale)|\btranslate\s*:|\bscale\s*:|margin-top\s*:\s*-/.test(m[2]))
      addMust(`hover lift / scale in "${m[1].trim().slice(0, 60)}" (${file}) — the kit allows only colour, border or shadow on hover`);
  // v2.33/v2.35: no focus ring on ANY item (buttons, links, menu rows, tabs, toggles, cards) — keyboard focus shows the hover look
  for (const m of body.matchAll(/([^{}]*:focus[^{}]*)\{([^}]*)\}/g))
    if (/outline\s*:(?!\s*none\b)(?!\s*0\s*(;|$))|box-shadow\s*:\s*0\s+0\s+0\s+[0-9.]+rem/.test(m[2]))
      addMust(`focus ring in "${m[1].trim().slice(0, 60)}" (${file}) — no outline / ring on any item; keyboard focus = the item's hover look`);
  return body;
}
let ownCss = '';
let html = isUrl ? await getText(target) : readFileSync(pagePath, 'utf8');
if (html) {
  const inline = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  ownCss += lintCss(isUrl ? 'page <style>' : basename(pagePath) + ' <style>', inline);
  const KIT_STYLES = new Set(DATA.kitStyles || []);   // style="…" that came with copied kit markup (footer badge …)
  const attrs = [...html.matchAll(/\sstyle="([^"]*)"/g)].map((m) => m[1]).filter((v) => !KIT_STYLES.has(v.replace(/\s+/g, '').replace(/;$/, ''))).join(';\n');
  lintCss('style="…" attributes', attrs);
  for (const m of html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/g)) {
    const href = (m[0].match(/href=["']([^"']+)/) || [])[1];
    if (!href || KIT_FILE.test(href) || /^https?:\/\/(?!localhost|127\.)/.test(href)) continue;
    ownCss += lintCss(href, await getText(href, URL_));
  }
}
// own classes = class selectors defined in the page's own CSS that the kit does not define → new elements
const ownClasses = new Set([...ownCss.matchAll(/(?<![\w-])\.(-?[a-zA-Z_][\w-]*)/g)].map((m) => m[1]).filter((c) => !KIT_CLASSES.has(c)));

/* ───────────────────────────── 2 · RENDERED PAGE (Chrome) ───────────────────────────── */
const PROBE = (kitIcons, palette) => `(() => {
  const de = document.documentElement, W = innerWidth, out = { must: [], ask: [], pass: [] };
  const HDR = '.kit-header, [data-metzler-header], .hdr-row1, .hdr-row2, .nav, .mega-menu, .hdr-mobile, .cat-menu, .cat-menu-scrim, .sale-bar, .hdr-compact, #shop-nav, #cat-w, .vt';   // + live-shop header (prototypes built on live pages) and the prototype switch
  const FTR = '.ft, .site-footer, footer, [data-metzler-footer]';
  const THIRD = '.leaflet-container, .gm-style, .mapboxgl-map, .maplibregl-map, .grecaptcha-badge, [id^="usercentrics"], .cmplz-cookiebanner';   // third-party widgets (maps, captcha, consent)
  const inChrome = (e) => e.closest(HDR) || e.closest(FTR) || e.closest(THIRD);
  const vis = (e) => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity !== 0; };
  const name = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '') + (e.id ? '#' + e.id : '');
  const path = (e) => { const p = []; for (let x = e; x && x !== document.body && p.length < 3; x = x.parentElement) p.unshift(name(x)); return p.join(' > '); };

  // header + footer from the kit
  const hdr = document.querySelector('.hdr-row2, .hdr-mobile, .kit-header .hdr-row2');
  if (!hdr) out.must.push('kit header missing — use the kit header (starter: <!-- @kit-header -->, Claude Design: <div data-metzler-header>), never an own header');
  else out.pass.push('kit header present');
  if (!document.querySelector('.ft, .site-footer')) out.must.push('kit footer missing — use the kit footer (starter: <!-- @kit-footer -->, Claude Design: <div data-metzler-footer>)');
  else out.pass.push('kit footer present');
  if (scrollY === 0 && document.querySelector('.hdr-row2.is-stuck, .hdr-compact.visible, .is-sticky')) out.must.push('header is in its sticky state at page load — it may only become sticky after scrolling');

  // Trust-Leiste stays unchanged (v2.5): fixed content, --color-teal; extra states get their own row
  const tealBg = (e) => getComputedStyle(e).backgroundColor === 'rgb(1, 82, 83)';
  const row1 = document.querySelector('.hdr-row1'), mtop = document.querySelector('.hdr-mobile-topbar');
  let tbarBad = '';
  if (row1 && vis(row1) && (['.tbar-col--l', '.tbar-col--c', '.tbar-col--r'].some((c) => !row1.querySelector(c) || !vis(row1.querySelector(c))) || !tealBg(row1))) tbarBad = 'desktop';
  if (scrollY === 0 && mtop && vis(mtop) && (!mtop.querySelector('.tbar-rs') || !vis(mtop.querySelector('.tbar-rs')) || !tealBg(mtop))) tbarBad = 'phone';
  if (tbarBad) out.must.push('green Trust-Leiste changed (' + tbarBad + ': content hidden/replaced or not --color-teal) — it always keeps its fixed content; give a state like Partnerkonto its own row (desktop: first row in .hdr-row2, phones: between trust bar and logo bar)');
  else if ((row1 && vis(row1)) || (mtop && vis(mtop))) out.pass.push('Trust-Leiste unchanged');

  // Hero seals + award labels share one corner (v2.12): Vergleich.org seal (slide 1) and Red Dot · GDA labels (slide 3)
  const hSeal = document.querySelector('#top-hero .hero-seal'), hAw = document.querySelector('#top-hero .hero-awards');
  if (hSeal && hAw) {
    const px = (e, k) => parseFloat(getComputedStyle(e)[k]);
    const off = Math.max(Math.abs(px(hSeal, 'top') - px(hAw, 'top')), Math.abs(px(hSeal, 'right') - px(hAw, 'right')));
    if (!(off <= 2)) out.must.push('hero seal and award labels not in the same corner (top/right differ by ' + (isNaN(off) ? 'auto' : Math.round(off) + ' px') + ') — Vergleich.org seal and Red Dot · GDA labels share the top-right corner of the photo on every width, never at the bottom on phones (v2.12)');
    else out.pass.push('hero seal and award labels in one corner');
  }

  // Buttons are text only (v2.16): no arrow / chevron / icon inside a .btn (only .btn-proceed „Weiter →“ keeps its arrow)
  const arrowBtns = [...document.querySelectorAll('.btn, a.btn, button.btn')].filter((b) => !inChrome(b) && vis(b) && !b.classList.contains('btn-proceed')
    && (/[→›➔➜⟶»]/.test(b.textContent) || b.querySelector('svg[data-icon*="pfeil"], svg[data-icon*="chevron"], svg[data-icon*="arrow"]')));
  if (arrowBtns.length) out.must.push('arrow or chevron inside a button: ' + arrowBtns.slice(0, 3).map((b) => '„' + b.textContent.trim().slice(0, 30) + '“').join(', ') + ' — buttons are text only (v2.16); only .btn-proceed „Weiter →“ keeps its arrow, text links may keep one');
  else if (document.querySelector('.btn')) out.pass.push('buttons text only (no arrows)');

  // Labels at kit size, no control pills on photos (v2.17)
  const smallLabels = [...document.querySelectorAll('.discount-label')].filter((l) => !inChrome(l) && vis(l) && +getComputedStyle(l).opacity > 0.5
    && l.getBoundingClientRect().width < 4.125 * 16 * 0.97);
  if (smallLabels.length) out.must.push('Discount Label scaled down (' + Math.round(smallLabels[0].getBoundingClientRect().width) + ' px instead of 66 px) — kit labels keep their kit size on photos, also on phones (v2.17)');
  else if (document.querySelector('.discount-label')) out.pass.push('Discount Labels at kit size');
  const pills = [...document.querySelectorAll('#top-hero button, .hero__media button, [class*="banner"] button')].filter((b) => !inChrome(b) && vis(b)
    && !b.closest('.hero-tabs, .seg-tabs, [role="tablist"]') && /anhalten|fortsetzen|pausieren|licht (an|aus)/i.test(b.textContent));
  if (pills.length) out.must.push('control pill over a hero/banner photo: „' + pills[0].textContent.trim().slice(0, 30) + '“ — no control pills on photos; motion stays still with reduced motion (v2.17)');

  // container + alignment with the logo
  const cont = [...document.querySelectorAll('main .container, body > section .container, .container')].filter((c) => !inChrome(c) && vis(c));
  const wrong = cont.filter((c) => getComputedStyle(c).maxWidth !== '1600px').slice(0, 3);
  if (!cont.length) out.must.push('no .container in the content — every section needs <div class="container"> (max-width 100rem, padding 0 var(--page-inset))');
  wrong.forEach((c) => out.must.push('container max-width ' + getComputedStyle(c).maxWidth + ' (kit: 100rem) at ' + path(c)));
  const logo = [...document.querySelectorAll('.hdr-row2 .hdr-logo img')].find(vis);   // desktop logo row only (the mobile logo is centred)
  const firsts = cont.map((c) => [...c.children].find(vis)).filter(Boolean);
  if (logo && firsts.length) {
    const lx = Math.round(logo.getBoundingClientRect().left);
    const centred = (f) => { const c = f.parentElement.getBoundingClientRect(), r = f.getBoundingClientRect(), ta = getComputedStyle(f).textAlign;
      return Math.abs((r.left - c.left) - (c.right - r.right)) < 4 && (ta === 'center' || r.left - c.left > 8); };   // centred kit intros (section-intro--center, steps3-intro)
    const off = firsts.filter((f) => Math.abs(f.getBoundingClientRect().left - lx) > 2 && f.getBoundingClientRect().width < W * 0.98 && !centred(f)).slice(0, 2);
    off.forEach((f) => out.must.push('content starts at ' + Math.round(f.getBoundingClientRect().left) + 'px, the header logo at ' + lx + 'px — align it (' + path(f) + ')'));
    if (!off.length) out.pass.push('content aligned with the header logo');
  }

  // sideways scrolling
  if (de.scrollWidth > de.clientWidth + 1) {
    const wide = [...document.querySelectorAll('body *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.right > de.clientWidth + 1 && vis(e) && !e.closest('[class*=track],[class*=slider],[class*=carousel],[class*=scroll],table'); }).slice(0, 3).map(path);
    out.must.push('sideways scrolling (' + de.scrollWidth + 'px > ' + de.clientWidth + 'px): ' + wide.join(' · '));
  } else out.pass.push('no sideways scrolling');

  // images
  const imgs = [...document.images].filter((i) => !inChrome(i));
  const broken = imgs.filter((i) => i.complete && i.getAttribute('src') && !i.naturalWidth && i.loading !== 'lazy').map((i) => i.getAttribute('src').split('/').pop().slice(0, 50));
  if (broken.length) out.must.push(broken.length + ' broken image(s): ' + broken.slice(0, 4).join(', '));
  const noDim = imgs.filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).map((i) => (i.getAttribute('src') || '').split('/').pop().slice(0, 40));
  if (noDim.length) out.must.push(noDim.length + ' <img> without width + height attributes: ' + noDim.slice(0, 4).join(', '));
  const lazyAbs = imgs.filter((i) => i.loading === 'lazy' && /absolute|fixed/.test(getComputedStyle(i).position)).map((i) => (i.getAttribute('src') || '').split('/').pop().slice(0, 40));
  if (lazyAbs.length) out.must.push('decorative / absolute image with loading="lazy" (stays 0px in Safari): ' + lazyAbs.slice(0, 3).join(', '));
  if (!broken.length && !noDim.length && !lazyAbs.length) out.pass.push('images load, all with width/height');

  // icons: only Icons-page icons (data-icon), no icon fonts / libraries
  const KIT = new Set(${JSON.stringify(kitIcons)});
  const svgs = [...document.querySelectorAll('svg')].filter((s) => !inChrome(s) && vis(s) && !s.closest('svg svg') && !s.parentElement.closest('svg'));
  svgs.forEach((s) => {
    const r = s.getBoundingClientRect(); if (r.width > 120 || r.height > 120) return;           // illustrations / diagrams are not icons
    const code = s.getAttribute('data-icon') || s.closest('[data-icon]')?.getAttribute('data-icon');
    if (!code) out.ask.push(['icon:' + s.innerHTML.replace(/\\s+/g, '').slice(0, 60), 'own SVG without data-icon at ' + path(s)]);
    else if (!KIT.has(code)) out.ask.push(['iconcode:' + code, 'data-icon="' + code + '" is not a kit code (' + path(s) + ')']);
  });
  const fonts = [...document.querySelectorAll('i[class*="fa-"], [class*="lucide"], .material-icons, .material-symbols-outlined, [class*="bi-"], [class^="icon-"]')].filter((e) => !inChrome(e));
  if (fonts.length) out.must.push(fonts.length + ' icon(s) from an external icon library (' + name(fonts[0]) + ') — only Icons-page icons');
  if (!fonts.length && !svgs.some((s) => !s.getAttribute('data-icon'))) out.pass.push('icons only from the Icons page');

  // one icon style per group: icons side by side (feature bar, steps, cards, list rows, tabs) must look the same —
  // same set/grid, same rendered line, same size, same colour. Own icons or changed stroke widths next to kit icons fail here.
  // v2.50: <use href="file.svg#id"> (external sprite, e.g. the live shop) is not a selector — look up only #id references
  const byRef = (h) => { if (!h || h[0] !== '#') return null; try { return document.querySelector(h); } catch (e) { return null; } };
  const shape = (s) => { const u = s.querySelector('use'); const sym = u && byRef(u.getAttribute('href') || u.getAttribute('xlink:href'));
    return (sym || s).querySelector('path, rect, circle, line, polyline, polygon, ellipse'); };
  const sig = (s) => {
    const r = s.getBoundingClientRect(), vb = (s.getAttribute('viewBox') || (s.querySelector('use') && byRef(s.querySelector('use').getAttribute('href') || s.querySelector('use').getAttribute('xlink:href'))?.getAttribute('viewBox')) || '').trim().split(/[\\s,]+/).map(Number);
    const p = shape(s); let sw = p ? parseFloat(getComputedStyle(p).strokeWidth) : 0;
    if (p && !p.isConnected) sw = 0;
    if (p && p.closest('symbol')) { const a = p.closest('[stroke-width]'); sw = a ? parseFloat(a.getAttribute('stroke-width')) : sw; }
    let scale = vb[2] ? r.width / vb[2] : 1;
    // the real on-screen line: viewBox scale x inner transforms (some kit files draw in a scaled <g>)
    if (p && p.isConnected && !p.closest('symbol') && p.getScreenCTM) { const m = p.getScreenCTM(); if (m) scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)); }
    const fill = p ? getComputedStyle(p).fill : 'none';
    return { code: s.getAttribute('data-icon') || 'own SVG', grid: vb[2] || 0, size: Math.round(r.width), line: Math.round(sw * scale * 100) / 100, color: getComputedStyle(s).color, filled: !!p && fill !== 'none' && !/rgba\\(0, 0, 0, 0\\)|transparent/.test(fill) };
  };
  const iconOf = (el) => (el.matches('svg') ? el : [...el.querySelectorAll('svg')].find((x) => vis(x) && !x.parentElement.closest('svg') && x.getBoundingClientRect().width <= 120));
  const seen = new Set();
  [...document.querySelectorAll('body *')].filter((e) => !inChrome(e) && vis(e) && e.children.length > 1).forEach((e) => {
    const kids = [...e.children].filter((k) => vis(k) && !/^(SECTION|MAIN|ARTICLE|HEADER|FOOTER|NAV)$/.test(k.tagName) && k.getBoundingClientRect().height <= 480);   // rows, cards, tiles — not whole sections
    const key = (k) => k.tagName + '.' + (typeof k.className === 'string' ? k.className.trim().split(/\\s+/).filter((c) => !/^(is|has|js)-|--active|active/.test(c)).sort().join('.') : '');
    const byKey = new Map(); kids.forEach((k) => { const ic = iconOf(k); if (ic) { const kk = key(k); byKey.set(kk, [...(byKey.get(kk) || []), ic]); } });
    byKey.forEach((ics) => {
      if (ics.length < 2) return;
      const sg = ics.map(sig), a = sg[0];
      // a state (open / active / current) may change the colour; everything else must match
      const state = ics.some((ic) => { const k = [...e.children].find((c) => c.contains(ic)); return k && (/(^|\\s)(is-|has-)|active|open|selected|current|disabled/.test(typeof k.className === 'string' ? k.className : '') || k.matches('[aria-expanded="true"],[aria-current],[aria-selected="true"],:disabled,[aria-disabled="true"]') || k.querySelector('[aria-expanded="true"],[aria-current],[aria-selected="true"],:disabled,[aria-disabled="true"]')); });
      const bad = sg.find((b) => b.grid !== a.grid || Math.abs(b.line - a.line) > 0.12 || Math.abs(b.size - a.size) > 1 || (!state && b.color !== a.color) || (b.code === 'own SVG') !== (a.code === 'own SVG'));
      if (!bad) return;
      const id = path(e); if (seen.has(id)) return; seen.add(id);
      const d = (x) => x.code + ' (grid ' + x.grid + ', line ' + x.line + 'px, ' + x.size + 'px)';
      out.must.push('icons in one group look different — use one kit set, unchanged stroke, one size and one colour: ' + d(a) + ' vs ' + d(bad) + ' at ' + id);
    });
  });
  if (!seen.size) out.pass.push('one icon style per group');
  // icon lists: one family (v2.5) — a list / menu never mixes NAV/SRV/STA icons with feature-tile icons (USP/FEA/CAT)
  let famBad = 0;
  [...document.querySelectorAll('ul, ol, [role="menu"], [role="list"]')].filter((e) => !inChrome(e) && vis(e)).forEach((e) => {
    const codes = [...e.querySelectorAll('svg[data-icon]')].filter(vis).map((x) => x.getAttribute('data-icon'));
    const list = codes.filter((c) => /^(NAV|SRV|STA)-/.test(c)), feat = codes.filter((c) => /^(USP|FEA|CAT)-/.test(c));
    if (list.length && feat.length && famBad < 3) { famBad++; out.must.push('icon list mixes families — in one list or menu use NAV-/SRV-/STA- icons only: ' + feat[0] + ' next to ' + list[0] + ' at ' + path(e)); }
  });
  if (!famBad) out.pass.push('icon lists use one family');
  // status badges in lists stay calm (v2.6): no filled green badge on repeated rows / cards
  const greenBadges = [...document.querySelectorAll('.badge--success')].filter((b) => !inChrome(b) && vis(b) && b.closest('li, tr, [class*="card"], [class*="item"], [class*="row"]'));
  if (greenBadges.length) out.must.push(greenBadges.length + ' filled green status badge(s) in a list — use badge--neutral (+ small teal STA-01-haekchen for a positive state): ' + path(greenBadges[0]));
  else out.pass.push('status badges in lists are calm');
  // header icon states (v2.7/v2.8): on phones the logo-bar icons keep one size — a state never enlarges or swaps an icon
  const mBtns = [...document.querySelectorAll('.hdr-mobile-left > *, .hdr-mobile-right > *')].filter(vis);
  if (mBtns.length > 1) {
    // v2.9: the whole unit counts (icon + label / badge), so a caption below the icon makes it taller and fails
    const hs = mBtns.map((b) => { const parts = [...b.querySelectorAll('*')].filter((c) => vis(c) && !c.closest('.cat-menu-x') && !c.parentElement.closest('svg')); if (!parts.length) return null;
      const rs = parts.map((c) => c.getBoundingClientRect()); return { h: Math.round(Math.max(...rs.map((r) => r.bottom)) - Math.min(...rs.map((r) => r.top))), n: b.getAttribute('aria-label') || name(b) }; }).filter(Boolean);
    const lo = hs.reduce((m, x) => (x.h < m.h ? x : m), hs[0]), hi = hs.reduce((m, x) => (x.h > m.h ? x : m), hs[0]);
    // v2.11: no mini symbol inside a header badge — a glyph under 0.75rem (12 px) can't be read
    const mini = mBtns.flatMap((b) => [...b.querySelectorAll('svg')].filter((x) => vis(x) && !x.closest('.cat-menu-x') && x.getBoundingClientRect().height < 12).map(() => b.getAttribute('aria-label') || name(b)));
    if (mini.length) out.must.push('mini symbol in a phone header badge (under 12 px, unreadable) — use a pill with text, a 1rem letter badge or a plain status dot: ' + mini[0]);
    if (hi.h - lo.h > 4) out.must.push('mobile header icons differ in height — keep the kit icon (1.3125rem); show a state with a label on the icon edge or a corner badge, never a caption below: ' + hi.n + ' ' + hi.h + 'px vs ' + lo.n + ' ' + lo.h + 'px');
    else out.pass.push('mobile header icons one size');
  }
  // v2.18/v2.21: a circle mark on the account icon (ring, initials, filled) looks as big as the cart: visible cart height (box + stroke) + 1–2 px optical overshoot
  [['.hdr-icons', 'desktop'], ['.hdr-mobile-right', 'phone']].forEach(([sel, where]) => {
    const g = document.querySelector(sel); if (!g || !vis(g)) return;
    const svgs = [...g.querySelectorAll(':scope > * svg')].filter(vis); const cart = svgs[svgs.length - 1]; if (!cart || !cart.viewBox || !cart.viewBox.baseVal.height) return;
    const cb = cart.getBoundingClientRect(), vb = cart.viewBox.baseVal, sw = parseFloat(cart.getAttribute('stroke-width')) || 1.5, ink = cb.height * (vb.height + sw) / vb.height;
    const circ = [...g.querySelectorAll('span, div')].find((e) => vis(e) && getComputedStyle(e).borderRadius.startsWith('50%') && Math.abs(e.getBoundingClientRect().width - e.getBoundingClientRect().height) < 1 && e.getBoundingClientRect().height >= 18 && !e.closest('[class*="badge"], [class*="count"]'));
    if (!circ) return;
    const ch = circ.getBoundingClientRect().height;
    // v2.28: a ring / tile border is as bold as the icon lines (screen px of the cart's stroke)
    const bw = parseFloat(getComputedStyle(circ).borderTopWidth) || 0, strokePx = cb.height * sw / vb.height;
    if (bw > 0 && bw < strokePx - 0.5) out.must.push(where + ' account mark border ' + bw + ' px is thinner than the icon lines (' + strokePx.toFixed(1) + ' px) — 0.125rem on phones and desktop');
    if (ch < ink - 0.5 || ch > ink + 3) out.must.push(where + ' account circle ' + Math.round(ch) + ' px vs cart ' + Math.round(ink) + ' px (box + stroke) — a circle reads smaller than the boxy cart: 1–2 px larger than the cart (desktop 1.8125rem, phone 1.5625rem)');
    else out.pass.push(where + ' account circle as tall as the cart');
  });
  // v2.36/v2.41: space under the page title = 2rem, phones 1.25rem (live shop) — content never touches the title
  const pTitle = document.querySelector('.page-title');
  if (pTitle && vis(pTitle)) {
    const sec = pTitle.closest('section, .breadcrumb-bar'); let nx = sec && sec.nextElementSibling;
    while (nx && !vis(nx)) nx = nx.nextElementSibling;
    if (nx) {
      const tops = [...nx.querySelectorAll('*')].filter((e) => vis(e) && e.getBoundingClientRect().height > 0).map((e) => e.getBoundingClientRect().top);
      const gap = Math.round(Math.min(...tops) - pTitle.getBoundingClientRect().bottom);
      if (tops.length && gap < 20) out.must.push('content starts ' + gap + ' px under the page title — kit v2.41: 2rem under the title, phones 1.25rem (as the live shop)');
      else if (tops.length) out.pass.push('space under the page title');
    }
  }
  // v2.38: a floating label that sits inside an empty field is exactly in its middle (kit: input 2.775rem, label top 1.3875rem)
  { let worst = null;
    document.querySelectorAll('.field-wrapper').forEach((fw) => {
      const i = fw.querySelector('input.form-control, textarea.form-control'), l = fw.querySelector(':scope > label');
      if (!i || !l || !vis(i) || i.value !== '' || document.activeElement === i) return;
      const ri = i.getBoundingClientRect(), rl = l.getBoundingClientRect(); if (i.tagName === 'TEXTAREA') return;
      const off = Math.abs((rl.top + rl.bottom) / 2 - (ri.top + ri.bottom) / 2);
      if (off > 1.5 && (!worst || off > worst.off)) worst = { off, id: i.id || name(i) };
    });
    if (worst) out.must.push('field label ' + worst.off.toFixed(1) + ' px off the middle of its input (' + worst.id + ') — kit Form Elements: .form-control line-height 1.25, label top 1.3875rem');
    else if (document.querySelector('.field-wrapper')) out.pass.push('field labels centred'); }
  // v2.47: info popups — content text 1rem, notes / labels 0.875rem, never 12 px text inside an open popup body
  { const bodies = [...document.querySelectorAll('.modal-body, .ps__body')].filter(vis);
    if (bodies.length) {
      const small = [];
      bodies.forEach((b) => b.querySelectorAll('*').forEach((e) => {
        if (!vis(e) || !e.getBoundingClientRect().height || e.closest('.field-wrapper')) return;   // kit floating field label stays 0.75rem
        if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
        const fs = parseFloat(getComputedStyle(e).fontSize);
        if (fs < 12.75) small.push(Math.round(fs) + ' px „' + e.textContent.trim().slice(0, 28) + '“');
      }));
      if (small.length) out.must.push('popup text below 13 px (' + small.length + '): ' + small.slice(0, 3).join(' · ') + ' — kit v2.47: popup content 1rem, notes / labels 0.875rem, never 12 px');
      else out.pass.push('popup text 13 px or larger');
    } }
  // v2.48: info popups — one alignment grid: amounts in table cells right-aligned, no text block narrower than its popup column
  { const bodies = [...document.querySelectorAll('.modal-body, .ps__body')].filter(vis);
    if (bodies.length) {
      const money = /^(ab |bis |je |\\+ ?|− ?|- ?)?\\d{1,3}(\\.\\d{3})*(,\\d{2})?\\s?€/, left = [], narrow = [];
      bodies.forEach((b) => {
        b.querySelectorAll('td, th').forEach((c) => {
          if (!vis(c) || !c.getBoundingClientRect().height) return;
          const t = c.textContent.replace(/\\s+/g, ' ').trim(), ta = getComputedStyle(c).textAlign;
          if (money.test(t) && !/right|end/.test(ta) && c.cellIndex > 0) left.push('„' + t.slice(0, 20) + '“');
        });
        const bw = b.getBoundingClientRect().width;
        b.querySelectorAll('p').forEach((e) => {
          if (!vis(e) || e.closest('.modal-dialog .field-wrapper')) return;
          const cs = getComputedStyle(e), par = e.parentElement.getBoundingClientRect().width, w = e.getBoundingClientRect().width;
          if (cs.maxWidth !== 'none' && par - w > 48 && w < bw * 0.85 && e.textContent.trim().length > 120) narrow.push('„' + e.textContent.trim().slice(0, 24) + '“ ' + Math.round(w) + '/' + Math.round(par) + ' px');
        });
      });
      if (left.length) out.must.push('popup amounts not right-aligned (' + left.length + '): ' + left.slice(0, 3).join(' · ') + ' — kit v2.48: money and periods in popup tables right-aligned, tabular figures, sub line („gratis ab …“) under the amount');
      if (narrow.length) out.must.push('popup text narrower than its column (' + narrow.length + '): ' + narrow.slice(0, 2).join(' · ') + ' — kit v2.48: no max-width on popup text, set the measure with a column grid (heading column + content)');
      if (!left.length && !narrow.length) out.pass.push('popup alignment grid (amounts right, text full column)');
    } }
  // ── v2.50 · test findings that became kit rules (Asana „Design fixes – /sprechanlage-modernisieren“, 24.11.2026) ──
  // pills on cards wrap — never cut by their row; award names as the awards spell them
  { const rowsP = [...new Set([...document.querySelectorAll('[class*="pill"], [class*="tag"]:not([class*="tags"]) , [class*="chip"]')]
      .filter((e) => !inChrome(e) && vis(e) && e.getBoundingClientRect().height < 48).map((e) => e.parentElement).filter(Boolean))]
      .filter((p) => !p.closest('nav, [role="tablist"], .seg-tabs, [class*="filter"], [class*="slider"], [class*="carousel"]'));
    const cutP = [];
    rowsP.forEach((p) => { const cs = getComputedStyle(p); if (!/hidden|auto|scroll|clip/.test(cs.overflowX)) return;
      const pr = p.getBoundingClientRect();
      [...p.children].forEach((k) => { const r = k.getBoundingClientRect(); if (r.width && (r.right > pr.right + 1 || r.left < pr.left - 1)) cutP.push('„' + k.textContent.trim().slice(0, 24) + '“'); }); });
    if (cutP.length) out.must.push('pill cut by its row (' + cutP.length + '): ' + [...new Set(cutP)].slice(0, 3).join(' · ') + ' — kit v2.50: pill rows wrap (flex-wrap: wrap, no nowrap / overflow on the row); drop a pill that is the same on every card');
    else if (rowsP.length) out.pass.push('pills not cut');
    const txt = [...document.querySelectorAll('body *')].filter((e) => !inChrome(e) && vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))
      .map((e) => [...e.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent).join(' ')).join(' \\n ');
    if (/\\bReddot\\b/i.test(txt)) out.must.push('„Reddot“ on the page — kit v2.50: write „Red Dot“ („Red Dot Winner 2026“)');
    if (/German Design Award 2026/.test(txt)) out.must.push('„German Design Award 2026“ — kit v2.50: the XDM10 award is „German Design Award 2027“ (as on the product page and the kit hero-awards)'); }
  // numbers + units stay on one line; no line that starts with „·“
  { const UNIT = /\\d(?:[.,]\\d+)?( )(?:€|%|kg|g|cm|mm|m|V|W|A|Mbps|MP|°C|Zoll|Taster|Stück)(?![a-zäöüß])/g;
    const split = [], dotStart = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement; if (!el || inChrome(el) || !vis(el) || el.closest('script, style, code, pre')) continue;
      const t = n.textContent; let m; UNIT.lastIndex = 0;
      while ((m = UNIT.exec(t)) && split.length < 6) {
        const rg = document.createRange(); rg.setStart(n, m.index); rg.setEnd(n, m.index + m[0].length);
        const rs = [...rg.getClientRects()].filter((r) => r.width > 0); if (rs.length > 1 && Math.abs(rs[0].top - rs[rs.length - 1].top) > 4) split.push('„' + t.slice(Math.max(0, m.index - 8), m.index + m[0].length + 2).trim() + '“'); }
      for (let i = t.indexOf('·'); i >= 0 && dotStart.length < 4; i = t.indexOf('·', i + 1)) {
        const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1); const r = rg.getBoundingClientRect(); if (!r.width) continue;
        const pre = document.createRange(); pre.setStart(n, Math.max(0, i - 2)); pre.setEnd(n, i); const pr = [...pre.getClientRects()].filter((x) => x.width > 0);
        if (i > 1 && pr.length && pr[pr.length - 1].top < r.top - 4) dotStart.push('„' + t.slice(i, i + 24).trim() + '“'); } }
    if (split.length) out.must.push('number and unit on two lines (' + split.length + '): ' + split.slice(0, 3).join(' · ') + ' — kit v2.50: &nbsp; between number and unit, prices white-space: nowrap');
    if (dotStart.length) out.must.push('line starts with „·“ (' + dotStart.length + '): ' + dotStart.slice(0, 2).join(' · ') + ' — kit v2.50: specs as short lines or a list, not „·“-chained sentences');
    if (!split.length && !dotStart.length) out.pass.push('numbers + units on one line'); }
  // words never split mid-word
  { const ba = [...document.querySelectorAll('body *')].filter((e) => !inChrome(e) && vis(e) && !e.closest('code, pre, kbd, samp')
      && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 3) && getComputedStyle(e).wordBreak === 'break-all' && !/mono/i.test(getComputedStyle(e).fontFamily));
    if (ba.length) out.must.push('word-break: break-all on text (' + ba.length + '): ' + path(ba[0]) + ' — kit v2.50: wrap at spaces, hyphens: auto, clamp long titles');
    else out.pass.push('no mid-word breaks'); }
  // ── v2.54 · shop law (knowledge/legal-shop.md): price notes, struck prices, pre-ticked extras, order button, review source ──
  { const bodyTxt = document.body.innerText;
    const struck = [...document.querySelectorAll('del, s, strike, [class*="price"] *, [class*="preis"] *')].filter((e) => !inChrome(e) && vis(e)
      && e.textContent.trim().length < 24 && /\\d\\s?€/.test(e.textContent) && (e.matches('del, s, strike') || /line-through/.test(getComputedStyle(e).textDecorationLine)));
    const refOk = /30\\s*Tage|UVP/i.test(bodyTxt);
    if (struck.length && !refOk) out.must.push('struck price without its reference (' + struck.length + '): „' + struck[0].textContent.trim() + '“ — kit v2.54 (§ 11 PAngV): say what it is — .price-note „Durchgestrichen: niedrigster Preis der letzten 30 Tage vor Aktionsbeginn.“ or „UVP“');
    else if (struck.length) out.pass.push('struck prices explained (30 Tage / UVP)');
    const buy = [...document.querySelectorAll('button, a, input[type="submit"]')].filter((e) => !inChrome(e) && vis(e) && /In den Warenkorb|Hinzufügen|Jetzt kaufen/i.test(e.textContent || e.value || ''));
    const vatOk = /inkl\\.?\\s*(19\\s?%\\s*)?(USt|MwSt)/i.test(bodyTxt) && /Versand/i.test(bodyTxt);
    if (buy.length && /\\d\\s?€/.test(bodyTxt) && !vatOk) out.must.push('prices with a buy / add button but no „inkl. 19% USt., zzgl. Versandkosten“ — kit v2.54 (§ 6 PAngV): note at the price, „Versandkosten“ linked to /zahlung-und-versand');
    else if (buy.length) out.pass.push('price note (USt. + Versand) present');
    const pre = [...document.querySelectorAll('input[type="checkbox"]:checked')].filter((e) => !inChrome(e)).filter((e) => {
      const l = e.closest('label') || (e.id && document.querySelector('label[for="' + e.id + '"]')) || e.parentElement; return l && /\\+\\s?\\d+(?:[.,]\\d+)?\\s?€/.test(l.textContent); });
    if (pre.length) out.must.push('paid extra pre-ticked (' + pre.length + ') — kit v2.54 (§ 312a Abs. 3 BGB): extras that cost money start unticked, the customer adds them');
    if (/Bestellübersicht|Zahlungsart|Lieferadresse/.test(bodyTxt)) {
      const ob = [...document.querySelectorAll('button, a.btn, input[type="submit"]')].filter((e) => !inChrome(e) && vis(e)
        && /^\\s*(Jetzt\\s+)?(bestellen|kaufen|Bestellung (abschicken|absenden))\\s*$/i.test(e.textContent || e.value || ''));
      if (ob.length) out.must.push('order button „' + (ob[0].textContent || ob[0].value).trim() + '“ — kit v2.54 (§ 312j Abs. 3 BGB): the final order button says „Zahlungspflichtig bestellen“'); }
    const rev = [...document.querySelectorAll('body *')].filter((e) => !inChrome(e) && vis(e) && e.children.length < 6 && /\\d[\\d.]*\\s*(Bewertungen|Kundenbewertungen|Rezensionen)/.test(e.textContent) && e.textContent.length < 160);
    if (rev.length && !/Trusted\\s*Shops|eKomi|Google|geprüft|verifiziert|Bewertungsquelle/i.test(bodyTxt)) out.must.push('review score without its source („' + rev[0].textContent.trim().slice(0, 40) + '“) — kit v2.54 (§ 5b Abs. 3 UWG): say where reviews come from, e.g. „… Bewertungen bei Trusted Shops“'); }
  // diagram labels readable (v2.53): ≥ 12 px desktop, ≥ 10 px phones from 375 px (on screen); one drawing for all screens
  { const phone = innerWidth < 768, minPx = phone ? (innerWidth >= 375 ? 10 : 0) : 12, tiny = [];
    [...document.querySelectorAll('svg')].filter((s) => !inChrome(s) && vis(s) && !s.parentElement.closest('svg') && s.getBoundingClientRect().width > 120).forEach((s) => {
      s.querySelectorAll('text').forEach((t) => { const r = t.getBoundingClientRect(); if (!r.width || !t.textContent.trim()) return;
        const m = t.getScreenCTM(); const sc = m ? Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) : 1; const px = parseFloat(getComputedStyle(t).fontSize) * sc;
        if (px < minPx - 0.25) tiny.push(px.toFixed(1) + ' px „' + t.textContent.trim().slice(0, 20) + '“'); }); });
    if (tiny.length) out.must.push('diagram text under ' + minPx + ' px (' + tiny.length + '): ' + tiny.slice(0, 3).join(' · ') + ' — kit v2.53: labels ≥ 12 px desktop / 10 px phones (from 375 px) — make them larger in the drawing, never a separate phone drawing');
    else if (document.querySelector('svg text')) out.pass.push('diagram labels readable');
    if (phone) { const alt = [...document.querySelectorAll('svg')].filter((s) => !inChrome(s) && !s.parentElement.closest('svg') && getComputedStyle(s).display === 'none' && s.querySelector('text')
        && [...s.parentElement.querySelectorAll(':scope > svg')].some((o) => o !== s && vis(o) && o.getBoundingClientRect().width > 120));
      if (alt.length) out.must.push('separate phone drawing: a second diagram is shown instead of the desktop one (' + path(alt[0]) + ' hidden) — kit v2.53: one drawing for every screen, phones get it scaled'); } }
  // photos fill their frame (shop: img[width] { height: auto !important })
  { const cutImg = [...document.images].filter((i) => !inChrome(i) && vis(i) && /cover|contain/.test(getComputedStyle(i).objectFit)).filter((i) => {
      let p = i.parentElement; while (p && p !== document.body && getComputedStyle(p).overflow === 'visible') p = p.parentElement; if (!p || p === document.body) return false;
      const r = i.getBoundingClientRect(), f = p.getBoundingClientRect(); return r.height > f.height + 2 || r.width > f.width + 2; });
    if (cutImg.length) out.must.push('photo larger than its frame — cut instead of fitted (' + cutImg.length + '): ' + (cutImg[0].getAttribute('src') || '').split('/').pop().slice(0, 40) + ' — kit v2.50: in the shop give fill photos height: 100% !important (shop sets img[width] { height: auto !important })');
    else out.pass.push('photos fill their frames'); }
  // split-hero photo: container edge or window edge, never between (≥ 1280 px)
  { const icons = [...document.querySelectorAll('.hdr-row2 a, .hdr-row2 button, .hdr-icons > *')].filter(vis);
    if (innerWidth >= 1280 && icons.length) {
      const cR = Math.max(...icons.map((e) => e.getBoundingClientRect().right)), Wd = de.clientWidth, half = [];
      [...document.images].filter((i) => !inChrome(i) && vis(i) && i.getBoundingClientRect().width >= 300 && !i.closest('[class*=track],[class*=slider],[class*=carousel],[class*=scroll]')).forEach((i) => {
        let right = i.getBoundingClientRect().right; for (let p = i.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflow !== 'visible') right = Math.min(right, p.getBoundingClientRect().right);
        if (right > cR + 3 && right < Wd - 3) half.push((i.getAttribute('src') || '').split('/').pop().slice(0, 36) + ' ends at ' + Math.round(right) + ' px (container ' + Math.round(cR) + ', window ' + Wd + ')'); });
      if (half.length) out.must.push('photo ends between container edge and window edge: ' + half[0] + ' — kit v2.50: end at the container edge (cart-icon line) or bleed to the window edge');
      else out.pass.push('photos end at container or window edge'); } }
  // ── v2.51 · Seitentest „Sprechanlage modernisieren“ (pt-202611240920-lahc, 24.11.2026) ──
  { const WRONG_SPELLINGS = [['Reddot', 'Red Dot'], ['Plug & Play', 'Plug-and-play'], ['Plug&Play', 'Plug-and-play'], ['Hik-Connect App', 'Hik-Connect-App'], ['3 MP Kamera', '3-MP-Kamera'], ['2-Draht-BUS System', '2-Draht-BUS-System'], ['Mbps', 'Mbit/s'], ['inkl. MwSt', 'inkl. MwSt.'], ['zzgl.Versand', 'zzgl. Versand']];
    const nodes = []; const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = tw.nextNode(); n; n = tw.nextNode()) { const el = n.parentElement; if (el && !inChrome(el) && vis(el) && !el.closest('script, style, code, pre, kbd') && n.textContent.trim()) nodes.push(n.textContent); }
    const all = nodes.join(' \\n ').replace(/\\u00a0|\\u202f/g, ' ');
    const em = (all.match(/[^\\n]{0,18}—[^\\n]{0,18}/g) || []);
    if (em.length) out.must.push('„—“ (Geviertstrich) in the text (' + em.length + '): „' + em[0].trim() + '“ — kit v2.51: German dash „ – “ with spaces');
    const ap = (all.match(/\\w'\\w+/g) || []);
    if (ap.length) out.must.push("straight apostrophe (" + ap.length + "): „" + ap.slice(0, 3).join('“ · „') + '“ — kit v2.51: typographic ’ („geht’s“)');
    const glued = (nodes.join(' \\n ').match(/\\d(?:%|€)/g) || []);
    if (glued.length) out.must.push('number glued to % / € (' + glued.length + '): „' + glued.slice(0, 3).join('“ · „') + '“ — kit v2.51: „19 %“, „1.138,15 €“ (&nbsp; / &#8239;)');
    const wrong = WRONG_SPELLINGS.filter(([w]) => all.includes(w));
    if (wrong.length) out.must.push('wrong spelling: ' + wrong.slice(0, 4).map(([w, r]) => '„' + w + '“ → „' + r + '“').join(' · ') + ' — kit v2.51 (list WRONG_SPELLINGS in kit-check.mjs)');
    if (!em.length && !ap.length && !glued.length && !wrong.length) out.pass.push('German typography (dash, apostrophe, % / €, spellings)'); }
  // headings never skip a level; every id once
  { const hs = [...document.querySelectorAll('h1, h2, h3, h4, h5, h6')].filter((h) => !inChrome(h) && vis(h) && h.textContent.trim());
    const skips = []; let prev = 0;
    hs.forEach((h) => { const l = +h.tagName[1]; if (prev && l > prev + 1) skips.push('H' + prev + ' → H' + l + ' „' + h.textContent.trim().slice(0, 28) + '“'); prev = l; });
    if (skips.length) out.must.push('heading level skipped (' + skips.length + '): ' + skips.slice(0, 2).join(' · ') + ' — kit v2.51: H2 → H3, the look comes from a class');
    const ids = {}; [...document.querySelectorAll('[id]')].filter((e) => !inChrome(e)).forEach((e) => { ids[e.id] = (ids[e.id] || 0) + 1; });
    const dup = Object.entries(ids).filter(([, c]) => c > 1);
    if (dup.length) out.must.push('duplicate id (' + dup.length + '): ' + dup.slice(0, 3).map(([i, c]) => '#' + i + ' ' + c + '×').join(' · ') + ' — kit v2.51: every id once (suffix copied shop ids)');
    if (!skips.length && !dup.length) out.pass.push('headings in order, ids unique'); }
  // smallest text 12 px on screen
  { const tiny = [...document.querySelectorAll('body *')].filter((e) => !inChrome(e) && vis(e) && !e.closest('svg, sup, sub, code, pre, [aria-hidden="true"]') && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)
      && parseFloat(getComputedStyle(e).fontSize) < 11.75);
    if (tiny.length) out.must.push('text under 12 px (' + tiny.length + '): ' + tiny.slice(0, 3).map((e) => Math.round(parseFloat(getComputedStyle(e).fontSize) * 10) / 10 + ' px „' + e.textContent.trim().slice(0, 18) + '“').join(' · ') + ' — kit v2.51: nothing under 12 px on screen, phones included');
    else out.pass.push('no text under 12 px'); }
  // hero text without entrance animation
  { const h1 = [...document.querySelectorAll('h1')].find((h) => !inChrome(h) && vis(h));
    if (h1) { const box = h1.closest('section, header, [class*="hero"]') || h1.parentElement;
      const anim = [h1, ...h1.querySelectorAll('*'), ...box.querySelectorAll('p, .btn, a.btn, [class*="kicker"], [class*="chip"]')].filter((e) => getComputedStyle(e).animationName !== 'none');
      if (anim.length) out.must.push('entrance animation on the hero text (' + anim.length + '): ' + path(anim[0]) + ' (' + getComputedStyle(anim[0]).animationName + ') — kit v2.51: hero text visible from the first frame, motion only via kit Reveal');
      else out.pass.push('hero text without animation'); } }
  // images sized for the screen: srcset for big files, phone figures not screen-filling
  { const big = [], tall = [];
    [...document.images].filter((i) => !inChrome(i) && vis(i) && i.naturalWidth).forEach((i) => { const r = i.getBoundingClientRect();
      if (!i.getAttribute('srcset') && !i.closest('picture') && r.width >= 120 && i.naturalWidth > 1200 && i.naturalWidth > 2.5 * r.width * (devicePixelRatio || 1)) big.push((i.getAttribute('src') || '').split('/').pop().slice(0, 36) + ' ' + i.naturalWidth + ' px for ' + Math.round(r.width) + ' px');
      if (innerWidth < 768 && r.height > 0.7 * innerHeight && !i.closest('[class*=hero], [class*=slider], [class*=carousel], [class*=gallery], .modal')) tall.push((i.getAttribute('src') || '').split('/').pop().slice(0, 36) + ' ' + Math.round(r.height) + ' px'); });
    if (big.length) out.must.push('photo much larger than shown, no srcset (' + big.length + '): ' + big.slice(0, 2).join(' · ') + ' — kit v2.51: srcset + sizes (file ≤ 2 × the shown width)');
    if (tall.length) out.must.push('image fills the phone screen (' + tall.length + '): ' + tall.slice(0, 2).join(' · ') + ' — kit v2.51: figures next to content ≤ 12rem wide / 70 % of the screen height');
    if (!big.length && !tall.length) out.pass.push('images sized for the screen'); }
  // anchors land below the sticky header; zoom allowed
  { const tg = [...new Set([...document.querySelectorAll('a[href^="#"]')].filter((a) => !inChrome(a)).map((a) => a.getAttribute('href').slice(1)).filter(Boolean))]
      .map((id) => document.getElementById(id)).filter((t) => t && !inChrome(t) && t.getBoundingClientRect().top + scrollY > 300);
    const low = tg.filter((t) => parseFloat(getComputedStyle(t).scrollMarginTop) < 64);
    if (low.length) out.must.push('anchor target under the sticky header (' + low.length + '): #' + low.slice(0, 3).map((t) => t.id).join(' · #') + ' — kit v2.51: scroll-margin-top ≥ 5rem');
    const vp = (document.querySelector('meta[name="viewport"]') || {}).content || '';
    if (/user-scalable\\s*=\\s*(no|0)|maximum-scale\\s*=\\s*1(\\.0+)?(?![\\d.])/i.test(vp)) out.must.push('zoom blocked in the viewport meta („' + vp.slice(0, 60) + '“) — kit v2.51 / WCAG 1.4.4: no user-scalable=no, no maximum-scale=1 (live shop head → developers)');
    if (!low.length) out.pass.push('anchors land below the header'); }
  // v2.14: phone logo always exactly centred — a mark on the account icon never pushes it aside
  const mLogo = document.querySelector('.hdr-mobile-logo');
  if (mLogo && vis(mLogo) && innerWidth < 768) {
    const r = mLogo.getBoundingClientRect(), off = Math.round((r.left + r.right) / 2 - document.documentElement.clientWidth / 2);
    if (Math.abs(off) > 3) out.must.push('phone header logo not centred (' + off + ' px) — icon groups share the width (.hdr-mobile-left/.hdr-mobile-right flex: 1 1 0) and a mark on the account icon is never wider than the cart');
    else out.pass.push('phone header logo centred');
  }

  // same job, same look (v2.00): icons with the same job (same wrapper class: feature tiles, steps, list ticks, contact rows …)
  // have one size and one line weight on the WHOLE page, not only side by side; and inside one section all stroke icons
  // of one size have the same line weight (a 24-grid line icon next to a 32-grid topic icon at the same size fails).
  const content = [...document.querySelectorAll('svg')].filter((x) => vis(x) && !inChrome(x) && !x.parentElement.closest('svg') && x.getBoundingClientRect().width >= 10 && x.getBoundingClientRect().width <= 120 && !x.closest(THIRD));
  const roleOf = (x) => { const w = x.parentElement; const cls = typeof w.className === 'string' ? w.className.trim().split(/\\s+/).filter((c) => c && !/^(is|has|js)-|--active|active|open|selected|current/.test(c)).sort().join('.') : '';
    return cls ? w.tagName + '.' + cls : ''; };
  const roles = new Map(); content.forEach((x) => { const r = roleOf(x); if (r) roles.set(r, [...(roles.get(r) || []), x]); });
  let jobBad = 0;
  roles.forEach((ics, r) => {
    if (ics.length < 2) return;
    const sg = ics.map(sig).filter((x) => !x.filled && x.line > 0), a = sg[0]; if (!a) return;
    const bad = sg.find((b) => b.grid !== a.grid || Math.abs(b.line - a.line) > 0.12 || Math.abs(b.size - a.size) > 1);
    if (!bad || jobBad > 4) return; jobBad++;
    const d = (x) => x.code + ' (' + x.size + 'px, line ' + x.line + 'px, grid ' + x.grid + ')';
    out.must.push('same job, different look — icons in „' + r.replace(/^[A-Z]+\\./, '.') + '“ must have one size and one line weight on the whole page: ' + d(a) + ' vs ' + d(bad));
  });
  if (!jobBad) out.pass.push('same job, same icon size and line weight on the page');
  // the kit file's stroke stays: CSS must not re-stroke a kit icon (e.g. stroke-width: 1.8 on a 1.5 line icon)
  const restroked = content.filter((x) => x.getAttribute('data-icon')).map((x) => { const p = shape(x); if (!p || p.closest('symbol')) return null;
    const a = p.closest('[stroke-width]'); const vb0 = (x.getAttribute('viewBox') || '').trim().split(/[\\s,]+/).map(Number)[2];
    const want = a ? parseFloat(a.getAttribute('stroke-width')) : vb0 === 24 ? 1.5 : NaN;   // pasted without the attribute: a 24-grid kit line icon is 1.5
    const got = parseFloat(getComputedStyle(p).strokeWidth);
    return !isNaN(want) && !isNaN(got) && Math.abs(got - want) > 0.05 ? x.getAttribute('data-icon') + ' (file ' + want + ', shown ' + got + ')' : null; }).filter(Boolean);
  if (restroked.length) out.must.push(restroked.length + ' kit icon(s) re-stroked by CSS — remove the stroke-width rule, the file stroke stays: ' + [...new Set(restroked)].slice(0, 4).join(', '));
  else if (content.some((x) => x.getAttribute('data-icon'))) out.pass.push('kit icons keep the file stroke');
  let secBad = 0;
  const secs = [...new Set(content.map((x) => x.closest('section, main > *, [class*="section"]') || document.body))];
  secs.forEach((sec) => {
    const sg = content.filter((x) => (x.closest('section, main > *, [class*="section"]') || document.body) === sec).map(sig).filter((x) => !x.filled && x.line > 0);
    const bySize = new Map(); sg.forEach((x) => { const k = Math.round(x.size / 4); bySize.set(k, [...(bySize.get(k) || []), x]); });
    bySize.forEach((g) => {
      const lo = g.reduce((m, x) => (x.line < m.line ? x : m)), hi = g.reduce((m, x) => (x.line > m.line ? x : m));
      if (hi.line - lo.line <= 0.15 || secBad > 4) return; secBad++;
      out.must.push('one section, one icon size, different line weight — ' + lo.code + ' (' + lo.size + 'px, line ' + lo.line + 'px) vs ' + hi.code + ' (' + hi.size + 'px, line ' + hi.line + 'px) in ' + path(sec) + ' — same set at the same size, stroke unchanged');
    });
  });
  if (!secBad) out.pass.push('one line weight per icon size in each section');

  // rhythm: consecutive feature blocks (Section 08 / 09) need air — at least 6rem apart on desktop, 3rem on phones (kit: 8rem / 4rem)
  const blocks = [...document.querySelectorAll('.fd-stage, .fdu-grid')].filter((e) => vis(e) && !inChrome(e));
  const tight = blocks.filter((e) => { const p = e.previousElementSibling; if (!p || !p.matches('.fd-stage, .fdu-grid')) return false;
    return e.getBoundingClientRect().top - p.getBoundingClientRect().bottom < (W >= 900 ? 96 : 48); });
  tight.slice(0, 2).forEach((e) => out.must.push('feature blocks too close (' + Math.round(e.getBoundingClientRect().top - e.previousElementSibling.getBoundingClientRect().bottom) + 'px) — kit rhythm 8rem desktop / 4rem phone, use the kit Section 08 CSS (' + path(e) + ')'));
  if (blocks.length > 1 && !tight.length) out.pass.push('feature blocks with kit rhythm');

  // list markers on the first line (v1.91): a flex list item with a ::before marker and align-items:center puts the
  // marker below the text and drops it to the last line when the item wraps — align flex-start (or baseline) instead
  const lis = [...document.querySelectorAll('li')].filter((e) => vis(e) && !inChrome(e));
  const lowMark = lis.filter((e) => { const cs = getComputedStyle(e); const b = getComputedStyle(e, '::before');
    if (!/flex/.test(cs.display) || cs.alignItems !== 'center' || !b.content || b.content === 'none' || b.content === 'normal') return false;
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
    return e.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) > lh * 1.5; });
  lowMark.slice(0, 2).forEach((e) => out.must.push('list marker not on the first line (wrapped item, align-items:center) — use the kit Lists CSS v1.91 (align-items:flex-start) at ' + path(e)));
  if (lis.length && !lowMark.length) out.pass.push('list markers on the first line');

  // PDF next to a description text = compact inline link (File Download › Inline, v1.85); download cards only in a Downloads list
  const inText = [...document.querySelectorAll('.psx-dl__item')].filter((e) => vis(e) && !inChrome(e) && e.closest('.fd-info, .fdu-body, .steps3-more, .steps3-step, .spec-item, .ph-info, .craft-text'));
  inText.slice(0, 2).forEach((e) => out.must.push('download card next to a description text — use the compact inline PDF link .psx-dl-link (COMPONENTS.md › File Download › Inline) at ' + path(e)));
  if (!inText.length && document.querySelector('.psx-dl-link, .psx-dl__item')) out.pass.push('PDF links in the right form (inline next to text, cards in Downloads)');

  // bands: big content sections alternate white / paper (max. one dark) — two of the same in a row read as one block
  const bands = [...document.querySelectorAll('section.section--lg')].filter((e) => vis(e) && !inChrome(e));
  const bg = (e) => getComputedStyle(e).backgroundColor;
  const same = bands.filter((e, i) => i && bands[i - 1].nextElementSibling === e && bg(e) === bg(bands[i - 1]));
  same.slice(0, 2).forEach((e) => out.must.push('two sections with the same background in a row — alternate section--color-white / section--tinted (' + path(e) + ')'));
  const darks = bands.filter((e) => e.classList.contains('section--dark'));
  if (darks.length > 1) out.must.push(darks.length + ' dark bands — max. one section--dark per page');
  if (bands.length > 2 && !same.length && darks.length <= 1) out.pass.push('section bands alternate (white / paper, max. one dark)');

  // type ladder (v1.89): one display-size bold heading per section (its head); block titles a step down (1.875rem);
  // statement lines regular weight — many same big bold lines look unprofessional
  if (W >= 1024) {
    const cand = [...document.querySelectorAll('h1, h2, h3, h4, [class*="title"], [class*="headline"], [class*="__line"]')]
      .filter((e) => vis(e) && !inChrome(e) && !e.parentElement.closest('h1, h2, h3, h4, [class*="title"], [class*="headline"], [class*="__line"]'));
    const big = cand.filter((e) => { const cs = getComputedStyle(e); return parseFloat(cs.fontSize) >= 36 && parseInt(cs.fontWeight, 10) >= 600; });
    const per = new Map();
    big.forEach((e) => { const s = e.closest('section') || document.body; per.set(s, (per.get(s) || []).concat(e)); });
    let stacked = 0;
    per.forEach((list) => { if (list.length > 1 && stacked < 2) { stacked++; out.must.push(list.length + ' big bold headlines (≥ 2.25rem) in one section — only the section head is display size, block titles 1.875rem (Section 08: .fd-stage--sub) at ' + path(list[1])); } });
    const loud = big.filter((e) => !/^H[1-4]$/.test(e.tagName));
    loud.slice(0, 2).forEach((e) => out.must.push('big bold text that is not a heading (' + Math.round(parseFloat(getComputedStyle(e).fontSize)) + 'px) — only section heads are display size and bold at ' + path(e)));
    if (big.length && !stacked && !loud.length) out.pass.push('clear type ladder (one display heading per section)');
  }

  // answer / info box (v1.95, COMPONENTS.md › Search · Kurzantwort): sentence-case label, no uppercase eyebrow, one primary action
  const kas = [...document.querySelectorAll('.kurzantwort')].filter((e) => vis(e) && !inChrome(e));
  let kaBad = 0;
  kas.forEach((k) => {
    const caps = [...k.querySelectorAll('*')].filter((e) => vis(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 2) && getComputedStyle(e).textTransform === 'uppercase');
    if (caps.length && kaBad < 2) { kaBad++; out.must.push('uppercase label in a Kurzantwort — label line in sentence case with one small icon (COMPONENTS.md › Search · Kurzantwort) at ' + path(caps[0])); }
    const prim = k.querySelectorAll('.btn-primary');
    if (prim.length > 1 && kaBad < 2) { kaBad++; out.must.push(prim.length + ' primary buttons in one Kurzantwort — exactly one, further links as .kurzantwort__link at ' + path(k)); }
  });
  if (kas.length && !kaBad) out.pass.push('answer box in the kit form (Search · Kurzantwort)');

  // buy buttons (v1.97, COMPONENTS.md › Buttons › Buy buttons): text only, live shop text in full, never an icon / short form / „…“
  const BUY = /(warenkorb|zur kasse|wählen|anpassen|ajouter au panier|aggiungi al carrello|krepšel|veuillez choisir|seleziona|pasirinkite|configurer|personalizza)/i;
  const SHORT = /^(hinzufügen|ajouter|aggiungi|įdėti|wählen|auswählen|bitte wählen|veuillez choisir|choisir|seleziona|scegli|pasirinkite|pasirinkti|warenkorb|in den korb)$/i; // v1.98: a bare „Bitte wählen“ does not say what is missing
  const buys = [...document.querySelectorAll('button, a, [role=button], .btn')].filter((b) => {
    if (!vis(b) || inChrome(b)) return false;
    const t = (b.innerText || '').replace(/\\s+/g, ' ').trim();
    if (!t || t.length > 60) return false;
    const bg = getComputedStyle(b).backgroundColor;
    const filled = /rgba?\\(\\s*1,\\s*(82|74|41),\\s*(83|75|42)/.test(bg); // teal / teal-600 / teal-700
    return filled && (BUY.test(t) || SHORT.test(t)) && !b.classList.contains('btn-proceed');
  });
  let buyBad = 0;
  buys.forEach((b) => {
    if (buyBad >= 3) return;
    const t = (b.innerText || '').replace(/\\s+/g, ' ').trim();
    const icon = [...b.querySelectorAll('svg, img, i[class*=icon]')].some((i) => vis(i));
    if (icon) { buyBad++; out.must.push('icon inside the buy button „' + t + '“ — buy buttons are text only (COMPONENTS.md › Buttons › Buy buttons) at ' + path(b)); return; }
    if (SHORT.test(t)) { buyBad++; out.must.push('short buy text „' + t + '“ — say what happens or what is missing („In den Warenkorb“, „Bitte Größe wählen“ …) at ' + path(b)); return; }
    const cut = [b, ...b.querySelectorAll('*')].some((e) => vis(e) && getComputedStyle(e).textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1);
    if (cut) { buyBad++; out.must.push('buy text cut with „…“ in „' + t + '“ — let it wrap to two lines instead at ' + path(b)); }
    else { const lh = parseFloat(getComputedStyle(b).lineHeight) || 18; const lines = Math.round((b.getBoundingClientRect().height - parseFloat(getComputedStyle(b).paddingTop) - parseFloat(getComputedStyle(b).paddingBottom)) / lh); if (lines > 2) { buyBad++; out.must.push('buy text on ' + lines + ' lines „' + t + '“ — use the short form (Farbe wählen, Anpassen) at ' + path(b)); } }
  });
  if (buys.length && !buyBad) out.pass.push('buy buttons text only, full text');

  // colours + fonts of the content
  const PAL = ${JSON.stringify(palette)};
  const rgb = (v) => { const m = v && v.match(/rgba?\\((\\d+),\\s*(\\d+),\\s*(\\d+)(?:,\\s*([\\d.]+))?/); return m && (m[4] === undefined || +m[4] > 0.02) ? [+m[1], +m[2], +m[3]] : null; };
  const known = (c) => PAL.some((p) => Math.abs(p[0] - c[0]) <= 2 && Math.abs(p[1] - c[1]) <= 2 && Math.abs(p[2] - c[2]) <= 2);
  const off = new Map(), fam = new Map();
  [...document.querySelectorAll('body *')].filter((e) => !inChrome(e) && !/^(svg|path|circle|rect|line|polyline|polygon|g|img|picture|source|video|iframe|script|style|br|use|defs|stop)$/i.test(e.tagName) && vis(e)).forEach((e) => {
    const cs = getComputedStyle(e);
    const vals = [['text', cs.color], ['background', cs.backgroundColor]];
    if (parseFloat(cs.borderTopWidth) > 0) vals.push(['border', cs.borderTopColor]);
    vals.forEach(([k, v]) => { const c = rgb(v); if (c && !known(c)) { const key = c.join(','); if (!off.has(key)) off.set(key, k + ' rgb(' + key + ') at ' + path(e)); } });
    if (e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) {
      const f = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim().toLowerCase();
      if (!${JSON.stringify(DATA.fontFamilies)}.includes(f) && !fam.has(f)) fam.set(f, path(e));
    }
  });
  off.forEach((where, key) => out.ask.push(['colour:' + key, where]));
  fam.forEach((where, f) => out.ask.push(['font:' + f, '"' + f + '" at ' + where]));
  if (!off.size) out.pass.push('colours only from the kit palette');
  if (!fam.size) out.pass.push('only the kit font');

  // classes used on the page that the kit does not know (= own elements)
  const used = new Set(); [...document.querySelectorAll('body *')].filter((e) => !inChrome(e)).forEach((e) => typeof e.className === 'string' && e.className.split(/\\s+/).forEach((c) => c && used.add(c)));
  return { out, used: [...used], h: Math.ceil(Math.max(de.scrollHeight, document.body.scrollHeight)) };
})()`;

async function browser() {
  if (!CHROME) { addMust('Google Chrome not found — rendered checks skipped (install Chrome)'); return; }
  mkdirSync(OUT, { recursive: true });
  const profile = mkdtempSync(join(tmpdir(), 'kit-check-'));
  const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const used = new Set();
  try {
    const wsUrl = await new Promise((ok, no) => {
      let buf = ''; const t = setTimeout(() => no(new Error('Chrome did not start')), 15000);
      chrome.stderr.on('data', (d) => { buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (m) { clearTimeout(t); ok(m[1]); } });
    });
    const ws = new WebSocket(wsUrl);
    await new Promise((ok) => ws.addEventListener('open', ok, { once: true }));
    let id = 0; const pending = new Map(); const waiters = [];
    ws.addEventListener('message', (e) => {
      const msg = JSON.parse(e.data);
      if (msg.id && pending.has(msg.id)) { const { ok, no } = pending.get(msg.id); pending.delete(msg.id); msg.error ? no(new Error(msg.error.message)) : ok(msg.result); }
      else if (msg.method) waiters.filter((w) => w.method === msg.method).forEach((w) => { waiters.splice(waiters.indexOf(w), 1); w.ok(msg.params); });
    });
    const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const i = ++id; pending.set(i, { ok, no }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    const once = (method) => new Promise((ok) => waiters.push({ method, ok }));
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    await s('Page.enable'); await s('Runtime.enable');
    const errors = [];
    ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] || m.params.exceptionDetails.text); });
    const palette = [...Object.values(DATA.colours), ...DATA.kitColours];
    for (const width of WIDTHS) {
      await s('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: width < 768 });
      const loaded = once('Page.loadEventFired');
      await s('Page.navigate', { url: URL_ });
      await Promise.race([loaded, new Promise((r) => setTimeout(r, 15000))]);
      // lazy images load, kit Reveal blocks (data-reveal) are shown — the check sees the whole page
      await s('Runtime.evaluate', { expression: 'document.querySelectorAll("img[loading=lazy]").forEach(i=>i.loading="eager"); document.documentElement.classList.remove("js-reveal"); document.querySelectorAll("[data-reveal]").forEach(e=>e.classList.add("is-in"))' });
      await new Promise((r) => setTimeout(r, 1200));
      const { result, exceptionDetails } = await s('Runtime.evaluate', { returnByValue: true, expression: PROBE(DATA.icons, palette) });
      if (!result.value) {
        const why = exceptionDetails ? (exceptionDetails.exception?.description || exceptionDetails.text || '').split('\n')[0] : 'no result';
        probeFailed.push(`${width}px: ${why}`);
        console.error(`\n‼️  KIT CHECK BROKEN at ${width}px — the rendered page checks did not run (${why}). Fix tools/kit-check/kit-check.mjs (inside PROBE every regex backslash must be doubled: \\\\d, \\\\s).\n`);
        continue; }
      const { out, h } = result.value;
      out.must.forEach((m) => addMust(m, width));
      out.ask.forEach(([k, what]) => addAsk(k, what));
      out.pass.forEach((p) => passed.push(`${width}px · ${p}`));
      // v2.51: keyboard focus visible — kit v2.33/v2.35: the item's hover look, never a ring. Real Tab presses through the content (first width only).
      if (width === WIDTHS[0]) {
        const n = (await s('Runtime.evaluate', { returnByValue: true, expression: `(() => {
          const SKIP = '.kit-header, [data-metzler-header], .hdr-row1, .hdr-row2, .nav, .mega-menu, .hdr-mobile, .cat-menu, .sale-bar, .hdr-compact, #shop-nav, #cat-w, .ft, .site-footer, footer, [data-metzler-footer], .vt, [id^="usercentrics"]';
          const vis = (e) => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none'; };
          const sig = (e) => { const box = e.closest('[class*="card"], .p-c, li, tr') || e; const parts = [e, ...[...e.querySelectorAll('*')].slice(0, 6)].concat(box !== e ? [box] : []);
            return parts.map((x) => { const c = getComputedStyle(x); return [c.color, c.backgroundColor, c.boxShadow, c.outlineStyle + c.outlineColor, c.textDecorationLine, c.borderTopColor, c.opacity].join('/'); }).join('|'); };
          const els = [...document.querySelectorAll('a[href], button, summary, [tabindex="0"]')].filter((e) => !e.closest(SKIP) && vis(e) && !e.disabled);
          const ns = document.createElement('style'); ns.textContent = '*, *::before, *::after { transition: none !important; animation: none !important; }'; document.head.appendChild(ns);   // states apply at once (no half-done transition)
          window.__fz = { els, rest: els.map(sig), sig };
          if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
          if (els[0]) els[0].focus({ preventScroll: true });
          return els.length; })()` })).result.value || 0;
        const flat = []; let last = 0;
        for (let k = 0; k < Math.min(n, 45); k++) {
          await s('Input.dispatchKeyEvent', { type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
          await s('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9 });
          await new Promise((r) => setTimeout(r, 120));
          const v = (await s('Runtime.evaluate', { returnByValue: true, expression: `(() => { const a = document.activeElement, f = window.__fz; const i = f ? f.els.indexOf(a) : -1; if (i < 0) return null;
            return { i, same: f.sig(a) === f.rest[i], fv: a.matches(':focus-visible'), name: (a.getAttribute('aria-label') || a.textContent || a.tagName).replace(/\\s+/g, ' ').trim().slice(0, 32) }; })()` })).result.value;
          if (!v) continue; if (v.i < last) break; last = v.i;
          if (v.fv && v.same) flat.push(v.name);
        }
        if (flat.length) addMust(`keyboard focus not visible (${flat.length}): „${[...new Set(flat)].slice(0, 4).join('“ · „')}“ — kit v2.33/v2.35: on keyboard focus show the item's hover look (paper row + teal text, teal-600 button, card shadow), never a ring`, width);
        else if (n) WIDTHS.forEach((w) => passed.push(`${w}px · keyboard focus visible (hover look, Tab test at ${width}px)`));
      }
      result.value.used.forEach((c) => used.add(c));
      const shot = await s('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(h, 16000), scale: 1 } });
      writeFileSync(join(OUT, `${width}.png`), Buffer.from(shot.data, 'base64'));
    }
    [...new Set(errors)].slice(0, 5).forEach((e) => addMust('JavaScript error on the page: ' + e));
    ws.close();
  } finally { chrome.kill(); setTimeout(() => { try { rmSync(profile, { recursive: true, force: true }); } catch {} }, 500); }
  // own elements: classes on the page that the kit does not define (grouped by block)
  const blocks = new Map();
  const STATE = /^(is-|has-|js-|active|open|visible|show|hidden|sr-only|leaflet-|gm-|mapboxgl-|maplibregl-)/;   // state classes + third-party widgets
  [...used].filter((c) => !KIT_CLASSES.has(c) && !STATE.test(c)).forEach((c) => {
    const b = c.split(/__|--/)[0]; blocks.set(b, (blocks.get(b) || new Set()).add(c));
  });
  [...ownClasses].filter((c) => !STATE.test(c)).forEach((c) => { const b = c.split(/__|--/)[0]; blocks.set(b, (blocks.get(b) || new Set()).add(c)); });
  blocks.forEach((set, b) => addAsk('block:' + b, `.${b}${set.size > 1 ? ` (${[...set].slice(1, 4).map((c) => '.' + c).join(', ')}${set.size > 4 ? ' …' : ''})` : ''}`));
}

try { await browser(); } catch (e) { addMust('browser check failed: ' + e.message); }

/* ───────────────────────────── 3 · REPORT ───────────────────────────── */
const date = new Date().toISOString().slice(0, 16).replace('T', ' ');
const L = [`# Kit check · ${isUrl ? target : basename(pagePath)} · ${date}`, '', `Metzler UI Kit v${DATA.kitVersion} · widths ${WIDTHS.join(' · ')} px · screenshots in this folder (${WIDTHS.map((w) => w + '.png').join(', ')})`, ''];
if (probeFailed.length) L.push('## ‼️ Kit check broken — the rendered page checks did NOT run', '', ...probeFailed.map((p) => `- ${p}`), '', 'Nothing below about layout, icons, popups, pills, numbers, diagrams or photos was checked. Fix `tools/kit-check/kit-check.mjs` first (inside PROBE every regex backslash must be doubled).', '');
L.push(`## ❌ Must fix (${must.size})`, '');
if (!must.size) L.push('Nothing — all kit rules hold.', '');
must.forEach((ws, m) => L.push(`- ${m}${ws.size && ws.size < WIDTHS.length ? ` _(at ${[...ws].join(' · ')} px)_` : ''}`));
L.push('', `## ❓ Not in the kit — ask the person before keeping it (${ask.size})`, '');
if (!ask.size) L.push('Nothing — everything on the page is from the kit.', '');
else L.push('Do not decide alone. For each point ask: use the closest kit part, or create a new kit element (then it goes into the kit first: index.html → CHANGELOG → .md exports → Claude Design).', '');
for (const [g, [title, question]] of Object.entries(GROUPS)) {
  const items = [...ask.values()].filter((a) => a.group === g);
  if (!items.length) continue;
  L.push(`### ${title} (${items.length})`, `→ **Ask:** ${question}`, '', ...items.slice(0, 40).map((a) => `- ${a.what}`), ...(items.length > 40 ? [`- … ${items.length - 40} more`] : []), '');
}
const okSet = [...new Set(passed.map((p) => p.replace(/^\d+px · /, '')))].filter((p) => WIDTHS.every((w) => passed.includes(`${w}px · ${p}`)));
L.push('', `## ✅ Passed at every width (${okSet.length})`, '', ...okSet.map((p) => `- ${p}`), '');
L.push('## Still check by hand', '', '- Look at every screenshot (layout, spacing, text wrapping) and click through menus, tabs, accordions, modals, sliders and the sticky header in the browser pane.',
  '- Safari: `~/.claude/skills/metzler-web/tools/safari-check.sh <url>` (WebKit 1440 + 390).', '- Real content only (products, prices, specs from knowledge/), German copy with „Sie“.', '');
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'report.md'), L.join('\n'));
console.log(L.join('\n'));
console.log(`report: ${join(OUT, 'report.md')}`);
process.exitCode = probeFailed.length ? 3 : must.size ? 1 : 0;
