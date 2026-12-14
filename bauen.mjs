// Baut die Webseite nach _site: die App aus index.html, dazu je Seite aus seiten.mjs Kopfdaten und Text. Aufruf: node bauen.mjs
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import assert from 'node:assert';
import { createRequire } from 'node:module';
import { SEITEN } from './seiten.mjs';
const BILDER = createRequire(import.meta.url)('./bilder.js');

const WEB = 'https://brickystudios.github.io/kopfnuss/', REPO = 'https://github.com/BrickyStudios/kopfnuss', ZIEL = new URL('_site/', import.meta.url);
const lies = f => readFileSync(new URL(f, import.meta.url), 'utf8');
const ersetze = (s, alt, neu) => { assert(s.split(alt).length === 2, `nicht genau einmal in index.html: ${alt}`); return s.replace(alt, () => neu); };
// Rechnungen nicht zwischen Zeichen und Zahl umbrechen
const fest = t => t.replace(/ ([×÷]) (?=[\d?])/g, '\u00a0$1\u00a0').replace(/([+−=]) (?=[\d?])/g, '$1\u00a0');
const url = s => WEB + (s.pfad && `${s.pfad}/`);

rmSync(ZIEL, { recursive: true, force: true }); mkdirSync(ZIEL);
for (const f of ['style.css', 'engine.js', 'bilder.js', 'app.js', 'jost.woff2', 'OFL-Jost.txt', 'icon.svg']) cpSync(new URL(f, import.meta.url), new URL(f, ZIEL));
cpSync(new URL('web/', import.meta.url), ZIEL, { recursive: true });

const vorlage = lies('index.html');
for (const s of SEITEN) {
  assert(s.titel.length <= 65 && s.beschreibung.length <= 160, `${s.pfad}: Titel ${s.titel.length}, Beschreibung ${s.beschreibung.length} Zeichen`);
  const auf = s.pfad ? '../' : '';
  const daten = s.pfad
    ? { '@type': 'BreadcrumbList', itemListElement: [SEITEN[0], s].map((x, i) => ({ '@type': 'ListItem', position: i + 1, name: i ? x.name : 'Kopfnuss', item: url(x) })) }
    : { '@type': 'WebApplication', name: 'Kopfnuss', url: WEB, description: s.beschreibung, applicationCategory: 'GameApplication', operatingSystem: 'Android, iOS, Windows, macOS, Linux', inLanguage: 'de', isAccessibleForFree: true, offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, image: `${WEB}og.png`, sameAs: REPO };
  let h = vorlage;
  h = ersetze(h, '<title>Kopfnuss</title>', `<title>${s.titel}</title>
<meta name="description" content="${s.beschreibung}">
<link rel="canonical" href="${url(s)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Kopfnuss">
<meta property="og:locale" content="de_DE">
<meta property="og:title" content="${s.titel}">
<meta property="og:description" content="${s.beschreibung}">
<meta property="og:url" content="${url(s)}">
<meta property="og:image" content="${WEB}og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Kopfnuss: Rechenstäbe auf Karopapier neben einem Zahlenkreuzworträtsel">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#eef0f3" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#131416" media="(prefers-color-scheme: dark)">
<link rel="manifest" href="${auf}manifest.webmanifest">
<link rel="apple-touch-icon" href="${auf}icon-180.png">
<link rel="preload" href="${auf}jost.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...daten })}</script>`);
  h = ersetze(h, '<body>', `<body data-start="${s.start}" data-titel="${s.h1}">`);
  // Was die App gleich selbst zeichnet, steht für Suchmaschinen und ohne JavaScript schon da
  h = ersetze(h, '<main id="app" tabindex="-1"></main>', `<main id="app" tabindex="-1"><div class="vor">${s.bild ? `<div class="vor-bild"><span class="bild" role="img" aria-label="${s.bild}">${BILDER[s.start.split('/')[2]]}</span></div>` : ''}<div><h1>${s.h1}</h1><p>${s.einleitung}</p></div></div></main>
<article class="text">${fest(s.html)}
</article>
<footer class="fuss">
${SEITEN.filter(x => x !== s).map(x => `<a href="${auf}${x.pfad && `${x.pfad}/`}">${x.name}</a>`).join('\n')}
<a href="${REPO}">Quellcode auf GitHub</a>
</footer>`);
  if (s.pfad) { h = h.replace(/(href|src)="(icon\.svg|style\.css|engine\.js|bilder\.js|app\.js)"/g, '$1="../$2"'); mkdirSync(new URL(`${s.pfad}/`, ZIEL)); }
  writeFileSync(new URL(`${s.pfad && `${s.pfad}/`}index.html`, ZIEL), h);
}
const stand = new Date().toISOString().slice(0, 10);
writeFileSync(new URL('sitemap.xml', ZIEL), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SEITEN.map(s => `<url><loc>${url(s)}</loc><lastmod>${stand}</lastmod></url>`).join('\n')}\n</urlset>\n`);

// Interne Verweise müssen auf eine gebaute Seite zeigen
for (const s of SEITEN) for (const [, ziel] of readFileSync(new URL(`${s.pfad && `${s.pfad}/`}index.html`, ZIEL), 'utf8').matchAll(/href="((?!https?:|#|data:)[^"]+)"/g)) {
  const p = new URL(ziel, url(s)).href; assert(p.startsWith(WEB), p);
  const f = p.slice(WEB.length); readFileSync(new URL(!f || f.endsWith('/') ? `${f}index.html` : f, ZIEL));
}
console.log(`${SEITEN.length} Seiten in _site`);
