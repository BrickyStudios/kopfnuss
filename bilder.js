// Je Spiel ein Bild aus seinem eigenen Material, 160 × 120 auf Karos von 10. Nur Text, darum auch in Node nutzbar.
const BILDER = (() => {
  const text = (x, y, t, g = 12, cls = '') => `<text x="${x}" y="${y + g * 0.35}" font-size="${g}" class="${cls}">${t}</text>`;
  const feld = (x, y, t, cls = '', b = 20, h = b) => `<g class="f ${cls}"><rect x="${x + 0.75}" y="${y + 0.75}" width="${b - 1.5}" height="${h - 1.5}" rx="3"/>${t === '' ? '' : text(x + b / 2, y + h / 2, t, Math.min(13, h * 0.6))}</g>`;
  // Stab mit heller Oberseite, wie von schräg oben gesehen
  const stab = (x, y, n, u = 10, h = 16) => `<g><rect x="${x}" y="${y}" width="${n * u}" height="${h}" rx="2" fill="var(--s${n})"/><path d="M${x + 2} ${y}h${n * u - 4}a2 2 0 0 1 2 2v${h * 0.28 - 2}h${-n * u}v${2 - h * 0.28}a2 2 0 0 1 2-2" fill="#fff" opacity=".3"/>${
    Array.from({ length: n - 1 }, (_, i) => `<path d="M${x + (i + 1) * u} ${y + h * 0.28}v${h * 0.72}" stroke="#000" stroke-opacity=".2"/>`).join('')}</g>`;
  const hinweis = (x, y, re, un, g) => `<g class="f block"><rect x="${x + 0.75}" y="${y + 0.75}" width="${g - 1.5}" height="${g - 1.5}" rx="3"/><path d="M${x + 3} ${y + 3}L${x + g - 3} ${y + g - 3}"/>${re ? text(x + g * 0.7, y + g * 0.3, re, 9) : ''}${un ? text(x + g * 0.32, y + g * 0.72, un, 9) : ''}</g>`;
  const op = (x, y, t) => text(x + 10, y + 10, t, 13, 'leise');
  // Kleine Kreise für Matrizen: n Stück, Füllung k (0 leer, 1 grau, 2 schwarz)
  const kreise = (cx, cy, n, k, r = 3.5) => [[0], [-5, 5], [-8, 0, 8]][n - 1].map(dx => `<circle class="tz${k}" cx="${cx + dx}" cy="${cy}" r="${r}"/>`).join('');
  const kaestchen = (x, y, zellen, u = 12) => zellen.map(([a, b]) => `<rect class="kae" x="${x + a * u + 0.5}" y="${y + b * u + 0.5}" width="${u - 1}" height="${u - 1}" rx="2"/>`).join('');

  const bilder = {
    sprint: `<g opacity=".25">${stab(30, 14, 10, 10, 10)}</g><svg x="30" y="14" width="66" height="10">${stab(0, 0, 10, 10, 10)}</svg>${text(80, 55, '7 × 8', 34)}<path class="schreib" d="M50 106h60"/>${text(80, 90, '56', 28, 'mein')}`,
    schaetzen: `${text(80, 30, '48 × 21', 25)}<path class="strich" d="M20 80h120${Array.from({ length: 13 }, (_, i) => `M${20 + i * 10} 80v${i % 5 ? 4 : 8}`).join('')}"/><path class="strich dick" d="M94 70v20"/>${text(101, 101, '1008', 12)}<path class="spitze" d="M80 78l-6-10h12z"/>${text(74, 59, '1000', 13, 'mein')}`,
    zeichen: `${text(20, 40, 8, 17)}${feld(30, 30, '+', 'mein')}${text(60, 40, 4, 17)}${feld(70, 30, '', 'b-wahl')}${text(100, 40, 3, 17)}${text(115, 40, '=', 17, 'leise')}${text(138, 40, 20, 17)}${['+', '−', '×', '÷'].map((z, i) => feld(25 + i * 30, 75, z, 'b-karte')).join('')}`,
    folge: `${[2, 4, 6, 8].map((n, i) => stab(30, 11 + i * 20, n)).join('')}<rect class="b-luecke" x="30.75" y="91.75" width="98.5" height="14.5" rx="2"/>${text(80, 99, '?', 13, 'mein')}`,
    kreuz: `${[[0, 0, 3, 'fest'], [2, 0, 4, 'mein'], [4, 0, 12, 'fest'], [0, 2, 5, 'mein'], [2, 2, 1, 'fest'], [4, 2, '', 'b-wahl'], [0, 4, 8, 'fest'], [2, 4, 3, 'mein'], [4, 4, 5, 'fest']].map(([x, y, t, c]) => feld(30 + x * 20, 10 + y * 20, t, c)).join('')}${[[1, 0, '×'], [3, 0, '='], [0, 1, '+'], [0, 3, '='], [2, 1, '−'], [2, 3, '='], [4, 1, '−'], [4, 3, '='], [1, 4, '−'], [3, 4, '=']].map(([x, y, t]) => op(30 + x * 20, 10 + y * 20, t)).join('')}`,
    kakuro: `${hinweis(55, 10, null, 4, 25)}${hinweis(80, 10, null, 11, 25)}${hinweis(30, 35, 3, null, 25)}${feld(55, 35, 1, 'mein', 25)}${feld(80, 35, 2, 'mein', 25)}${hinweis(105, 35, null, 3, 25)}${hinweis(30, 60, 9, null, 25)}${feld(55, 60, 3, 'mein', 25)}${feld(80, 60, 5, 'fest', 25)}${feld(105, 60, '', 'b-wahl', 25)}${hinweis(55, 85, 6, null, 25)}${feld(80, 85, '', '', 25)}${feld(105, 85, '', '', 25)}`,
    ziel: `${text(80, 34, 24, 44)}${[[8, 'b-wahl'], [5, 'b-karte'], [3, 'b-wahl'], [2, 'b-karte']].map(([t, c], i) => feld(22 + i * 30, 64, t, c, 26, 24)).join('')}${text(80, 104, '8 × 3 = 24', 13, 'mein')}`,
    mauer: `${[[28], [15, ''], [8, 7, 6], [3, 5, 2, 4]].map((z, y) => z.map((t, x) => feld(66 - y * 14 + x * 28, 16 + y * 22, t, t === '' ? 'b-wahl' : [28, 6, 3, 2, 4].includes(t) ? 'fest' : 'mein', 28, 22)).join('')).join('')}`,
    kette: `${[['7', 0.35], ['+ 5', 0.6], ['× 2', 1]].map(([t, o], i) => `<g opacity="${o}">${feld(12 + i * 33, 14 + i * 20, t, 'b-karte', 38, 28)}</g>`).join('')}${feld(111, 74, '= ?', 'b-wahl', 38, 28)}`,
    spanne: `<g opacity=".45">${[4, 8, 2, 5].map((t, i) => feld(18 + i * 32, 24, t, 'fest', 28)).join('')}</g>${[5, 2, 8, ''].map((t, i) => feld(18 + i * 32, 68, t, t ? 'mein' : 'b-wahl', 28)).join('')}`,
    jagd: `${[7, 2, 11, 5, 1, 9, 4, 12, 10, 6, 3, 8].map((t, i) => `<g${t < 3 ? ' opacity=".4"' : ''}>${feld(19 + (i % 4) * 31, 13 + Math.floor(i / 4) * 32, t, t === 3 ? 'b-wahl' : 'b-karte', 29, 30)}</g>`).join('')}<path class="b-weg" d="M39 52L60 35M67 43L89 80"/>`,
    matrix: [0, 1, 2].map(y => [0, 1, 2].map(x => x + y === 4 ? `<rect class="b-luecke" x="99.75" y="76.75" width="28.5" height="28.5" rx="3"/>${text(114, 91, '?', 15, 'mein')}`
      : feld(35 + x * 32, 12 + y * 32, '', '', 30) + kreise(50 + x * 32, 27 + y * 32, x + 1, y)).join('')).join(''),
    passt: [0, 1, 2, 3, 4].map(i => feld(12 + i * 28, 30, '', i === 3 ? 'b-wahl' : '', 26) + (i === 3 ? '<path class="tz2" d="M103 36l8 14h-16z"/>' : `<circle class="tz1" cx="${25 + i * 28}" cy="43" r="7"/>`)).join('')
      + `${[12, 18, 25, 30].map((n, i) => text(35 + i * 30, 86, n, 14, i === 2 ? 'mein' : '')).join('')}<path class="schreib" d="M86 97h18"/>`,
    drehen: `${kaestchen(26, 28, [[0, 0], [0, 1], [0, 2], [1, 2]])}<path class="schreib" d="M60 44q17-18 34 0"/><path class="spitze" d="M97 47l-9-1 6-7z"/>${kaestchen(102, 50, [[2, 0], [1, 0], [0, 0], [0, 1]])}`,
    iqtest: (() => {
      const p = Array.from({ length: 27 }, (_, i) => { const x = 15 + i * 5; return `${x} ${(96 - 58 * Math.exp(-(((x - 80) / 22) ** 2) / 2)).toFixed(1)}`; });
      return `<path class="iq-flaeche" d="M15 96L${p.slice(0, 18).join('L')}V96z"/><path class="iq-kurve" d="M${p.join('L')}"/><path class="strich" d="M10 96h140"/>${text(80, 108, '100', 10, 'leise')}<path class="strich dick" d="M100 96V52"/>${text(100, 44, 'du', 11, 'mein')}${text(34, 22, 'IQ', 20)}`;
    })(),
    karte: (() => {
      const ton = [[0, 0, 1, 0, 1, 1], [0, 1, 1, 0, 2, 1], [1, 1, 2, 1, 2, 3], [0, 0, 1, 0, 1, 1], [1, 2, 2, 1, 2, 4], [1, 1, 3, 1, 4, 2]];
      return ton.map((z, y) => z.map((k, x) => `<rect x="${34.5 + x * 16}" y="${18.5 + y * 16}" width="15" height="15" rx="2" fill="var(--k${k})"/>`).join('') + text(26, 26 + y * 16, y + 3, 9, 'leise')).join('') + [3, 4, 5, 6, 7, 8].map((n, x) => text(42 + x * 16, 11, n, 9, 'leise')).join('');
    })(),
  };
  return Object.fromEntries(Object.entries(bilder).map(([id, b]) => [id, `<svg viewBox="0 0 160 120" aria-hidden="true">${b}</svg>`]));
})();
if (typeof module !== 'undefined') module.exports = BILDER;
