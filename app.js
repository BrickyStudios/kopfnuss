'use strict';
const app = document.getElementById('app');

// ---------- Bausteine ----------
function h(tag, props = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') e.style.cssText = v;
    else if (k in e && k !== 'list') e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...kinder.flat(9).filter(x => x != null && x !== false));
  return e;
}
const stab = (n, cls = '') => h('span', { className: `stab ${cls}`, style: `--n:${n};--f:var(--s${n})`, ariaHidden: 'true' });
const bild = id => h('span', { className: 'bild', innerHTML: BILDER[id] });
const symbol = pfad => h('span', { style: 'display:contents', innerHTML: `<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="${pfad}"/></svg>` });
const HAKEN = 'M20 6 9 17l-5-5', LOESCHEN = 'M10 5a2 2 0 0 0-1.344.519l-6.328 5.74a1 1 0 0 0 0 1.481l6.328 5.741A2 2 0 0 0 10 19h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zM12 9l6 6M18 9l-6 6'; // lucide
const minSek = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const zahl = (x, n = 0) => x.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });
const heute = () => E.tag(new Date());

// ---------- Speicher ----------
const FACH = 'kopfnuss.v1';
let D = laden();
function laden() {
  const leer = { laeufe: [], fakten: {}, tage: {}, stufe: {}, sprint: { dauer: 120, ops: ['+', '−', '×', '÷'], eigene: { add: [2, 100, 2, 100], mul: [2, 12, 2, 100] } } };
  let roh = null;
  try { roh = localStorage.getItem(FACH); return roh ? { ...leer, ...JSON.parse(roh) } : leer; }
  catch { // Unlesbaren Stand aufheben statt überschreiben
    try { if (roh) localStorage.setItem(FACH + '.kaputt', roh); } catch { /* Speicher gesperrt: ohne Verlauf spielen */ }
    return leer;
  }
}
function speichern() { try { localStorage.setItem(FACH, JSON.stringify(D)); } catch { /* Speicher gesperrt oder voll */ } }

// ---------- Bildschirm: Tasten und Uhren hängen am aktuellen Schirm ----------
let onKey = null, reste = [];
const takt = (f, ms) => { const t = setInterval(f, ms); reste.push(() => clearInterval(t)); return () => clearInterval(t); };
const spaeter = (f, ms) => { const t = setTimeout(f, ms); reste.push(() => clearTimeout(t)); return () => clearTimeout(t); };
function zeige(...kinder) {
  reste.forEach(f => f()); reste = []; onKey = null;
  app.replaceChildren(...kinder.flat().filter(Boolean)); scrollTo(0, 0);
}
const TASTE = { Backspace: '⌫', '*': '×', x: '×', '/': '÷', ':': '÷', '-': '−' };
addEventListener('keydown', e => {
  if (!onKey || e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input')) return;
  if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('button, a')) return;
  if (onKey(TASTE[e.key] ?? e.key)) e.preventDefault();
});
const tastatur = (tasten = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', 'Enter'], immer = false) =>
  h('div', { className: `tasten${immer ? ' immer' : ''}` }, tasten.map(t => h('button', {
    className: 'taste', type: 'button', ariaLabel: { '⌫': 'Löschen', Enter: 'Fertig' }[t], onclick: () => onKey?.(t),
  }, t === 'Enter' ? symbol(HAKEN) : t === '⌫' ? symbol(LOESCHEN) : t)));

// Zahlenfeld: beiAenderung nach jeder Ziffer, beiEnter nur mit Inhalt
function zahlenfeld(beiAenderung, beiEnter) {
  let s = '';
  const el = h('output', { className: 'eingabe', ariaLabel: 'Deine Eingabe' });
  const setz = v => { s = v; el.textContent = v; };
  onKey = k => {
    if (/^\d$/.test(k)) { if (s.length < 8) { setz(s + k); beiAenderung?.(+s); } }
    else if (k === '⌫') setz(s.slice(0, -1));
    else if (k === 'Enter') { if (s) beiEnter?.(+s); }
    else return false;
    return true;
  };
  return { el, leeren: () => setz(''), wert: () => s };
}
// Kurze Bewegung von vorn abspielen: wackel, neu, rein oder wachsen
function anstoss(el, art) { el.classList.remove(art); void el.offsetWidth; el.classList.add(art); }
// Feld beschriften, neuer Inhalt springt kurz auf
function schreib(el, t) { t = String(t ?? ''); if (el.textContent === t) return; el.textContent = t; if (t) anstoss(el, 'rein'); }

// Gelöste Aufgaben als Stäbe: volle Zehner, dahinter der angefangene Stab, der mit jeder Aufgabe wächst
const staebe = n => [...Array(Math.floor(n / 10)).fill(10), n % 10].filter(Boolean);
function zaehler() {
  let n = 0; const el = h('div', { className: 'zaehler', role: 'img', ariaLabel: '0 gelöst' });
  const plus = () => {
    const l = n++ % 10 + 1; el.ariaLabel = `${n} gelöst`; el.dataset.n = n;
    if (l === 1) el.append(stab(1)); else el.lastChild.style.cssText = `--n:${l};--f:var(--s${l})`;
    anstoss(el.lastChild, 'wachsen');
  };
  return { el, plus, n: () => n };
}

// Ablaufende Zeit als Zehnerstab
function countdown(sek, ende) {
  const el = h('span', { className: 'stab uhr', style: '--f:var(--s10)', role: 'timer', ariaLabel: `${sek} Sekunden` });
  const bis = performance.now() + sek * 1000;
  const stopp = takt(() => {
    const rest = bis - performance.now();
    el.style.setProperty('--rest', `${Math.max(0, rest / sek / 10)}%`);
    if (rest <= 0) { stopp(); ende(); }
  }, 100);
  return { el: h('div', { className: 'spur' }, el), stopp };
}

// ---------- Spiele ----------
// Jedes start(c) füllt c.feld und ruft am Ende c.fertig(wert, zusatz) oder c.aufgegeben(zusatz).
// tief: kleinerer Wert ist besser (Zeiten).
const STUFEN = { leicht: 'Leicht', mittel: 'Mittel', schwer: 'Schwer' };
// regeln und beispiel stehen vor dem Spiel und aufklappbar im Spiel; als Funktion hängen sie an der Stufe
const SPIELE = {
  sprint: {
    name: 'Sprint', kurz: 'Aufgaben gegen die Uhr', gruppe: 'Tempo', min: 2, einheit: 'Aufgaben', standard: 'mittel',
    text: 'So viele Aufgaben wie möglich, bis die Zeit um ist.',
    regeln: ['Rechne die Aufgabe im Kopf und tipp das Ergebnis ein.', 'Stimmt die Zahl, steht sofort die nächste Aufgabe da. Bestätigen musst du nichts.', 'Der Balken oben zeigt, wie viel Zeit noch bleibt.'],
    beispiel: '7 × 8 erscheint. Du tippst 56, und die nächste Aufgabe kommt.',
    stufen: { leicht: 'Leicht', mittel: 'Wie Zetamac', schwer: 'Schwer', eigene: 'Eigene Zahlen', einmaleins: 'Meine langsamen' },
    start: sprint,
  },
  schaetzen: {
    name: 'Schätzen', kurz: 'Möglichst nah ans Ergebnis', gruppe: 'Tempo', min: 1, einheit: 'von 100 Punkten', start: schaetzen,
    text: 'Zehn Aufgaben mit krummen Zahlen, je 12 Sekunden. Je näher du am Ergebnis liegst, desto mehr Punkte.',
    regeln: ['Runde die Zahlen und rechne grob.', 'Tipp dein Ergebnis ein und bestätige mit dem Haken oder mit Enter.', 'Ein Treffer gibt 100 Punkte. Ab 25 % daneben gibt es keine.'],
    beispiel: '48 × 21 ist ungefähr 50 × 20 = 1000. Richtig wäre 1008, deine 1000 bringen 97 Punkte.',
  },
  zeichen: {
    name: 'Rechenzeichen', kurz: 'Plus, minus, mal und geteilt einsetzen', gruppe: 'Tempo', min: 2, einheit: 'Aufgaben', start: rechenzeichen,
    text: 'Zwischen den Zahlen fehlen die Rechenzeichen. Setz sie so ein, dass die Rechnung stimmt.',
    regeln: ['Tipp die Zeichen von links nach rechts an.', 'Es gilt Punkt vor Strich: Mal und Geteilt rechnest du zuerst.', 'Stimmt die Rechnung, kommt die nächste. Sonst wackelt sie, und du setzt die Zeichen neu.'],
    beispiel: '8 ▢ 4 ▢ 3 = 20. Lösung: 8 + 4 × 3, denn 4 × 3 = 12 und 8 + 12 = 20.',
  },
  folge: {
    name: 'Zahlenfolgen', kurz: 'Regel finden, nächste Zahl tippen', gruppe: 'Tempo', min: 2, einheit: 'Folgen', start: zahlenfolgen,
    text: 'Die Zahlen folgen einer Regel. Finde sie und tipp die nächste Zahl ein.',
    regeln: ['Schau, wie du von einer Zahl zur nächsten kommst, zum Beispiel „immer + 5“ oder „immer × 2“.', 'Tipp die Zahl ein, die als Nächstes käme. Stimmt sie, kommt die nächste Folge.', 'Kommst du nicht drauf, verrät „Regel zeigen“ die Lösung.'],
    beispiel: '3, 6, 12, 24, ? Jede Zahl ist doppelt so groß wie die davor, also kommt 48.',
  },
  kreuz: {
    name: 'Kreuzzahlen', kurz: 'Kreuzworträtsel aus Rechnungen', gruppe: 'Rätsel', min: 4, tief: true, start: kreuzzahlen,
    text: 'Ein Kreuzworträtsel aus Rechnungen. Verteil die Zahlen so, dass jede Zeile und jede Spalte stimmt.',
    regeln: ['Die Rechnungen laufen von links nach rechts und von oben nach unten und kreuzen sich.', 'Unten liegen Zahlenkarten. Tipp ein leeres Feld an und dann die Karte, die hineingehört.', 'Jede Karte gehört in genau ein Feld. Grün heißt: Diese Rechnung stimmt. Rot heißt: Hier passt etwas nicht.', 'Fertig bist du, wenn alle Rechnungen stimmen.'],
    beispiel: 'Im Gitter steht 3 + ▢ = 7. Die Karte 4 gehört in das leere Feld.',
  },
  kakuro: {
    name: 'Kakuro', kurz: 'Summen aus den Ziffern 1 bis 9', gruppe: 'Rätsel', min: 5, tief: true, start: kakuro,
    text: 'In jedes weiße Feld kommt eine Ziffer von 1 bis 9, sodass die Summen am Rand stimmen.',
    regeln: ['Die Zahlen in den dunklen Feldern sind Summen. Oben rechts steht die Summe der Felder rechts daneben, unten links die Summe der Felder darunter.', 'Innerhalb einer Summe kommt keine Ziffer doppelt vor.', 'Tipp ein Feld an. Unter dem Gitter steht dann, welche Ziffern in Frage kommen.'],
    beispiel: 'Rechts neben einer 4 liegen zwei Felder. 2 + 2 fällt weg, weil die 2 doppelt wäre. Also stehen dort 1 und 3.',
  },
  ziel: {
    name: 'Zielzahl', kurz: 'Karten bis zur Zielzahl verrechnen', gruppe: 'Rätsel', min: 2, tief: true, start: zielzahl,
    text: 'Verrechne die Karten, bis genau die Zielzahl herauskommt. Du musst nicht alle benutzen.',
    regeln: ['Tipp eine Karte an, dann ein Rechenzeichen, dann eine zweite Karte.', 'Aus den beiden wird eine neue Karte mit dem Ergebnis. Mit ihr rechnest du weiter.', 'Geschafft hast du es, wenn eine Karte die Zielzahl zeigt.', '„Schritt zurück“ nimmt den letzten Schritt zurück.'],
    beispiel: 'Ziel 24, Karten 8, 5, 3 und 2. Tipp 8, dann ×, dann 3. Die neue Karte zeigt 24.',
  },
  mauer: {
    name: 'Zahlenmauer', kurz: 'Zwei Steine ergeben den darüber', gruppe: 'Rätsel', min: 3, tief: true, start: zahlenmauer,
    text: 'Jeder Stein ist die Summe der zwei Steine direkt darunter. Füll die Lücken.',
    regeln: ['Tipp einen leeren Stein an und tipp seine Zahl ein.', 'Mit dem Haken oder Enter springst du zum nächsten Stein.', 'Fehlt ein Stein unten, rechnest du Minus: oberer Stein weniger sein Nachbar.', 'Rot heißt: Diese drei Steine passen nicht zusammen.'],
    beispiel: 'Unten liegen 3 und 5, darüber steht 8. Steht oben 15 und links darunter 8, dann gehört rechts darunter 15 − 8 = 7.',
  },
  kette: {
    name: 'Kettenrechnung', kurz: 'Schritt für Schritt im Kopf', gruppe: 'Konzentration', min: 3, einheit: 'Schritte am Stück', start: kettenrechnung,
    text: 'Die Rechenschritte erscheinen einzeln. Rechne im Kopf mit und nenn am Ende das Ergebnis.',
    regeln: ['Zuerst erscheint eine Startzahl, danach einzeln Schritte wie „+ 5“ oder „× 2“.', 'Rechne im Kopf mit, ohne aufzuschreiben.', 'Am Ende tippst du das Ergebnis ein und bestätigst mit dem Haken oder mit Enter.', 'Nach jeder richtigen Antwort wird die Kette einen Schritt länger. Nach drei Fehlern ist Schluss.'],
    beispiel: '7, dann + 5, dann × 2. Im Kopf: 7 + 5 = 12, und 12 × 2 = 24. Du tippst 24.',
  },
  spanne: {
    name: 'Zahlenspanne', kurz: 'Ziffern merken, auch rückwärts', gruppe: 'Konzentration', min: 2, einheit: 'Ziffern gemerkt', start: zahlenspanne,
    text: 'Merk dir die Ziffern und tipp sie danach ein, vorwärts, rückwärts oder der Größe nach.',
    stufen: { leicht: 'Vorwärts', mittel: 'Rückwärts', schwer: 'Sortiert' },
    regeln: s => ['Ziffern erscheinen einzeln, jede für eine Sekunde.', `Merk sie dir und tipp sie danach ${{ leicht: 'in derselben Reihenfolge', mittel: 'rückwärts', schwer: 'der Größe nach ein, die kleinste zuerst' }[s]}${s === 'schwer' ? '.' : ' ein.'}`,
      'Richtig: Die nächste Reihe hat eine Ziffer mehr. Nach zwei Fehlern in Folge ist Schluss.'],
    beispiel: s => `4, 8, 2, 5 erscheinen. Du tippst ${{ leicht: '4825', mittel: '5284', schwer: '2458' }[s]}.`,
  },
  jagd: {
    name: 'Zahlenjagd', kurz: 'Von 1 bis 25 der Reihe nach', gruppe: 'Konzentration', min: 1, tief: true, start: zahlenjagd,
    text: 'Tipp die Zahlen der Reihe nach an, so schnell du kannst.',
    stufen: { leicht: '16 Felder', mittel: '25 Felder', schwer: 'Als Rechnung' },
    regeln: s => [`Im Gitter stehen die Zahlen von 1 bis ${s === 'leicht' ? 16 : 25} durcheinander.`, s === 'schwer' && 'Jedes Feld zeigt eine Rechnung. Ihr Ergebnis ist die Zahl, um die es geht.',
      'Tipp sie der Reihe nach an: erst die 1, dann die 2 und so weiter. Oben steht die Zahl, die du gerade suchst.', 'Die Uhr läuft, bis du die letzte Zahl gefunden hast.'],
    beispiel: s => s === 'schwer' ? 'Oben steht 12. Das Feld „3×4“ ergibt 12, also tippst du es an.' : 'Oben steht 1. Du suchst die 1 im Gitter und tippst sie an. Dann steht oben 2.',
  },
  iqtest: {
    name: 'IQ-Test', kurz: 'Alle vier Aufgabenarten, am Ende eine IQ-Schätzung', gruppe: 'IQ-Training', min: 10, einheit: 'geschätzter IQ', start: iqtest,
    text: 'Matrizen, Zahlenfolgen, gedrehte Figuren und „Was passt nicht?“. Die Aufgaben werden nach hinten schwerer.',
    stufen: { kurz: 'Kurz: 12 Aufgaben, 10 min', lang: 'Lang: 24 Aufgaben, 20 min' }, stufenTitel: 'Länge', standard: 'kurz', fmt: w => `IQ ${w}`, staebe: false,
    regeln: ['Tipp bei jeder Aufgabe eine Antwort an. Danach kommt sofort die nächste, ohne Auflösung.', 'Weißt du etwas nicht, rate oder tipp „Weiß ich nicht“. Eine falsche Antwort kostet nicht mehr als eine leere.',
      'Die Uhr läuft für den ganzen Test. Was am Ende offen ist, zählt als falsch.', 'Danach siehst du deine IQ-Schätzung und zu jeder Aufgabe die Lösung.'],
    hinweis: 'Kopfnuss ist an keiner Vergleichsgruppe geeicht. Die Zahl ist eine grobe Schätzung und ersetzt keinen Test beim Psychologen. Wer die Aufgabenarten übt, schneidet in IQ-Tests besser ab, auch in echten.',
  },
  matrix: {
    name: 'Matrizen', kurz: 'Die fehlende Figur finden', gruppe: 'IQ-Training', min: 3, einheit: 'von 10 richtig', start: iqUeben('matrix'),
    text: 'Neun Felder mit Figuren, unten rechts fehlt eins. Matrizen kommen aus dem Raven-Test und stehen auch im CFT und im I-S-T.',
    stufen: { leicht: 'Leicht: 1 Regel', mittel: 'Mittel: 2 Regeln', schwer: 'Schwer: 3 Regeln' }, stufenTitel: 'Stufe',
    regeln: ['Schau dir jede Zeile von links nach rechts an: Was ändert sich, was bleibt gleich?', 'Es gibt vier Merkmale: Form, Anzahl, Füllung und Größe.', 'Unten rechts fehlt eine Figur. Wähl die Antwort, die zu allen Regeln passt.', 'Nach jeder Antwort steht da, welche Regeln gelten. Eine Runde hat zehn Aufgaben.'],
    beispiel: 'Zeile 1: ein Kreis, zwei Kreise, drei Kreise. Zeile 3: ein Stern, zwei Sterne, ? Gesucht sind drei Sterne.',
  },
  passt: {
    name: 'Was passt nicht?', kurz: 'Eins von fünf ist anders', gruppe: 'IQ-Training', min: 2, einheit: 'von 10 richtig', start: iqUeben('passt'),
    text: 'Vier Figuren oder Zahlen haben etwas gemeinsam, eine nicht. Finde die eine.',
    stufen: { leicht: 'Figuren', mittel: 'Zahlen', schwer: 'Gemischt, schwer' },
    regeln: ['Schau, was vier der fünf gemeinsam haben, und tipp die an, die nicht dazugehört.', 'Bei Figuren zählen Form, Anzahl, Füllung und Größe.', 'Bei Zahlen zum Beispiel: gerade, durch 3 teilbar, Quadratzahl oder Primzahl.', 'Nach jeder Antwort steht da, was die anderen gemeinsam haben. Eine Runde hat zehn Aufgaben.'],
    beispiel: '12, 18, 25, 30, 42. Alle außer 25 sind gerade, also passt die 25 nicht.',
  },
  drehen: {
    name: 'Drehen', kurz: 'Dieselbe Figur, nur gedreht', gruppe: 'IQ-Training', min: 2, einheit: 'von 10 richtig', start: iqUeben('drehen'),
    text: 'Räumliches Denken: Erkenne eine Figur aus Kästchen wieder, auch wenn sie gedreht ist.',
    regeln: s => ['Unten ist genau eine Antwort dieselbe Figur wie oben, nur gedreht.', 'Die anderen sind gespiegelt. Ein Spiegelbild kannst du drehen, so viel du willst, es passt nie.', s === 'schwer' && 'Auf Schwer sitzt bei einer Antwort außerdem ein Kästchen an anderer Stelle.', 'Merk dir eine auffällige Stelle, etwa einen Überstand, und such sie in jeder Antwort.'],
    beispiel: 'Ein L, das auf dem Kopf steht, ist dasselbe L. Ein J ist das gespiegelte L und passt nicht.',
  },
};
// Das Tagestraining nimmt je eine dieser Gruppen. IQ-Training bleibt draußen, sonst ändern sich alte Tage.
const GRUPPEN = ['Tempo', 'Rätsel', 'Konzentration'], ALLE_GRUPPEN = [...GRUPPEN, 'IQ-Training'];
const inGruppe = g => Object.keys(SPIELE).filter(id => SPIELE[id].gruppe === g);
const stufenVon = id => SPIELE[id].stufen || STUFEN;
const stufeVon = id => D.stufe[id] in stufenVon(id) ? D.stufe[id] : SPIELE[id].standard || 'leicht';
const wertText = (id, w) => SPIELE[id].fmt ? SPIELE[id].fmt(w) : SPIELE[id].tief ? `${minSek(w)} min` : `${zahl(w)} ${SPIELE[id].einheit}`;
const besser = (id, a, b) => SPIELE[id].tief ? a < b : a > b;
const bester = (id, k) => D.laeufe.filter(l => l.id === id && l.k === k).reduce((b, l) => b == null || besser(id, l.w, b) ? l.w : b, null);

function sprintOps(stufe) {
  if (stufe !== 'einmaleins') return D.sprint.ops;
  const o = D.sprint.ops.filter(x => x === '×' || x === '÷');
  return o.length ? o : ['×'];
}
// Nur Läufe mit gleicher Einstellung sind vergleichbar
function schluessel(id, stufe) {
  if (id !== 'sprint') return stufe;
  const s = D.sprint;
  return [stufe, s.dauer, sprintOps(stufe).join(''), stufe === 'eigene' ? [...s.eigene.add, ...s.eigene.mul].join(',') : ''].join('|');
}
function schluesselText(id, k) {
  const [stufe, dauer, ops, bereich] = k.split('|');
  return [stufenVon(id)[stufe], dauer && `${dauer} s`, ops && ops.split('').join(' '), bereich].filter(Boolean).join(', ');
}

function sprint(c) {
  const { dauer, eigene } = D.sprint, ops = sprintOps(c.stufe), bereich = c.stufe === 'eigene' ? eigene : E.BEREICHE[c.stufe];
  const text = h('div', { className: 'aufgabe', role: 'status' }), liste = [];
  let a = { text: '' }, seit;
  const z = zaehler();
  const neu = () => {
    let b; let t = 0;
    do b = c.stufe === 'einmaleins' ? E.schwachAufgabe(c.r, D.fakten, ops) : E.aufgabe(c.r, bereich, ops); while (b.text === a.text && ++t < 20);
    a = b; text.textContent = a.text; text.classList.toggle('lang', a.text.length > 9); feld.leeren(); anstoss(text, 'neu'); seit = performance.now();
  };
  const feld = zahlenfeld(x => {
    if (x !== a.l) return;
    const ms = performance.now() - seit;
    liste.push({ ...a, ms }); z.plus();
    if (a.fakt) D.fakten[a.fakt] = E.merke(D.fakten[a.fakt], ms);
    neu();
  });
  const uhr = countdown(dauer, () => {
    const langsam = [...liste].sort((x, y) => y.ms - x.ms).slice(0, 3);
    c.fertig(liste.length, langsam.length ? [h('h2', {}, 'Daran hast du am längsten gerechnet'),
      h('ul', { className: 'liste' }, langsam.map(x => h('li', {}, h('span', {}, `${x.text} = ${x.l}`), h('span', {}, `${zahl(x.ms / 1000, 1)} s`))))] : null);
  });
  c.feld.append(uhr.el, text, feld.el, z.el, tastatur());
  neu();
}

function schaetzen(c) {
  const text = h('div', { className: 'aufgabe', role: 'status' }), meldung = h('p', { className: 'meldung', role: 'status' }), zeit = h('div'), liste = [];
  let a, uhr, offen;
  const neu = () => {
    if (liste.length === 10) return c.fertig(Math.round(liste.reduce((s, x) => s + x.p, 0) / 10), h('ul', { className: 'liste' },
      liste.map(x => h('li', {}, h('span', {}, `${x.text} = ${zahl(x.l, x.l % 1 ? 1 : 0)}`), h('span', {}, x.x == null ? 'keine Antwort' : `deine Zahl ${zahl(x.x)}`)))));
    a = E.schaetz(c.r, c.stufe); offen = true; text.textContent = a.text; text.classList.toggle('lang', a.text.length > 9); anstoss(text, 'neu');
    meldung.textContent = `Aufgabe ${liste.length + 1} von 10`; meldung.className = 'meldung'; feld.leeren();
    uhr = countdown(12, () => werte(feld.wert() ? +feld.wert() : null)); zeit.replaceChildren(uhr.el);
  };
  const werte = x => {
    if (!offen) return;
    offen = false; uhr.stopp();
    const p = x == null ? 0 : E.schaetzPunkte(x, a.l); liste.push({ ...a, x, p });
    meldung.textContent = `Genau: ${zahl(a.l, a.l % 1 ? 1 : 0)}. ${x == null ? 'Zeit vorbei, 0 Punkte' : `${zahl(Math.abs(x - a.l) / a.l * 100, 1)} % daneben, ${p} Punkte`}`;
    meldung.className = `meldung ${p >= 60 ? 'gut' : 'schlecht'}`;
    spaeter(neu, 1900);
  };
  const feld = zahlenfeld(null, werte);
  c.feld.append(zeit, text, feld.el, meldung, tastatur());
  neu();
}

function rechenzeichen(c) {
  const text = h('div', { className: 'aufgabe rechnung', role: 'status' }), knoepfe = h('div', { className: 'karten gross' });
  const z = zaehler(); let a, ops, sperre = false;
  const male = () => {
    text.classList.toggle('lang', a.z.length > 3);
    text.replaceChildren(...a.z.flatMap((z, i) => i ? [' ', ops[i - 1] ? h('span', { className: 'eigen' }, ops[i - 1]) : h('span', { className: 'luecke', ariaLabel: 'Lücke' }), ' ', String(z)] : [String(z)]), ` = ${a.l}`);
  };
  const neu = () => {
    a = E.zeichen(c.r, c.stufe); ops = []; sperre = false; male();
    knoepfe.replaceChildren(...a.erlaubt.map(o => h('button', { className: 'karte', type: 'button', onclick: () => onKey(o) }, o)), h('button', { className: 'karte', type: 'button', ariaLabel: 'Löschen', onclick: () => onKey('⌫') }, symbol(LOESCHEN)));
  };
  onKey = k => {
    if (sperre) return true;
    if (k === '⌫') { ops.pop(); male(); return true; }
    if (!'+−×÷'.includes(k)) return false;
    if (!a.erlaubt.includes(k)) return true;
    ops.push(k); male();
    if (ops.length < a.ops.length) return true;
    sperre = true;
    if (E.zeichenOk(a, ops)) { z.plus(); spaeter(neu, 180); }
    else { anstoss(text, 'wackel'); spaeter(() => { ops = []; sperre = false; male(); }, 450); }
    return true;
  };
  c.feld.append(countdown(120, () => c.fertig(z.n())).el, text, knoepfe, z.el);
  neu();
}

function zahlenfolgen(c) {
  const text = h('div', { className: 'aufgabe lang', role: 'status' }), meldung = h('p', { className: 'meldung', role: 'status' });
  const z = zaehler(); let a, sperre = false;
  const neu = () => { a = E.folge(c.r, c.stufe); anstoss(text, 'neu'); sperre = false; text.textContent = `${a.zeige.join(', ')}, ?`; meldung.textContent = ''; feld.leeren(); };
  const feld = zahlenfeld(x => { if (!sperre && x === a.l) { z.plus(); neu(); } });
  const weiter = h('button', { className: 'knopf', type: 'button', onclick: () => {
    if (sperre) return;
    sperre = true; meldung.textContent = `${a.l}. Regel: ${a.regel}`; spaeter(neu, 2600);
  } }, 'Regel zeigen');
  c.feld.append(countdown(120, () => c.fertig(z.n())).el, text, feld.el, z.el, meldung, tastatur(), h('div', { className: 'knopfreihe', style: 'justify-content:center' }, weiter));
  neu();
}

// Gemeinsame Fußzeile der Rätsel: Tipp kostet 20 Sekunden, Lösung beendet ohne Wertung
const raetselKnoepfe = (c, tipp, loesung, extra) => h('div', { className: 'knopfreihe', style: 'justify-content:center' },
  tipp && h('button', { className: 'knopf', type: 'button', onclick: () => { c.strafe(20); tipp(); } }, 'Tipp (+20 s)'),
  h('button', { className: 'knopf', type: 'button', onclick: loesung }, 'Lösung zeigen'), extra);

function kreuzzahlen(c) {
  const k = E.kreuz(c.r, c.stufe), w = new Map(), felder = new Map(), offen = [];
  k.zellen.forEach((z, i) => { if (z?.l != null) { w.set(i, z.fest ? z.l : null); if (!z.fest) offen.push(i); } });
  let wahl = offen[0], puffer = '';
  const gitter = h('div', { className: 'gitter', style: `--b:${k.b};--r:${k.h}` }), vorrat = h('div', { className: 'karten' });
  k.zellen.forEach((z, i) => {
    let e;
    if (!z) e = h('span');
    else if (z.z) e = h('span', { className: 'zeichen' }, z.z);
    else if (z.fest) e = h('span', { className: 'fest' }, z.l);
    else {
      e = h('button', { className: 'feld', type: 'button', onclick: () => { if (wahl === i && w.get(i) != null) w.set(i, null); wahl = i; male(); } });
      felder.set(i, e);
    }
    gitter.append(e);
  });
  const uebrig = () => { const v = [...k.vorrat]; for (const i of offen) if (w.get(i) != null) v.splice(v.indexOf(w.get(i)), 1); return v; };
  const stand = g => g.ids.some(i => w.get(i) == null) ? null : E.gilt(w.get(g.ids[0]), g.op, w.get(g.ids[1]), w.get(g.ids[2]));
  const leg = v => {
    if (wahl == null) return;
    w.set(wahl, v); puffer = '';
    const j = offen.indexOf(wahl); wahl = [...offen.slice(j), ...offen.slice(0, j)].find(i => w.get(i) == null) ?? wahl;
    const geloest = k.gl.every(g => stand(g)); if (geloest) wahl = null;
    male();
    if (geloest) c.fertigZeit(gitter);
  };
  const male = () => {
    for (const [i, e] of felder) {
      const s = k.gl.filter(g => g.ids.includes(i)).map(stand);
      schreib(e, w.get(i)); e.ariaPressed = String(i === wahl); e.ariaLabel = w.get(i) == null ? 'Leeres Feld' : String(w.get(i));
      e.classList.toggle('falsch', s.includes(false)); e.classList.toggle('stimmt', s.every(x => x === true));
    }
    vorrat.replaceChildren(...uebrig().map(v => h('button', { className: 'karte', type: 'button', onclick: () => leg(v) }, v)));
  };
  onKey = t => {
    const schritt = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[t];
    if (schritt) {
      let x = wahl % k.b, y = Math.floor(wahl / k.b);
      while ((x += schritt[0]) >= 0 && x < k.b && (y += schritt[1]) >= 0 && y < k.h) if (felder.has(y * k.b + x)) { wahl = y * k.b + x; break; }
      puffer = ''; male(); return true;
    }
    if (t === '⌫') { puffer = ''; w.set(wahl, null); male(); return true; }
    // Ziffern sammeln, bis die Karte feststeht; bei 1 und 14 nimmt Enter die kürzere
    if (t === 'Enter') { if (uebrig().includes(+puffer)) leg(+puffer); return true; }
    if (!/^\d$/.test(t)) return false;
    const passt = p => [...new Set(uebrig())].filter(v => String(v).startsWith(p));
    puffer = passt(puffer + t).length ? puffer + t : passt(t).length ? t : '';
    const p = passt(puffer); if (p.length === 1 && String(p[0]) === puffer) leg(p[0]);
    return true;
  };
  const tipp = () => {
    const i = w.get(wahl) !== k.zellen[wahl].l ? wahl : offen.find(j => w.get(j) !== k.zellen[j].l), l = k.zellen[i].l;
    w.set(i, null);
    if (!uebrig().includes(l)) w.set(offen.find(j => w.get(j) === l && k.zellen[j].l !== l), null); // Karte liegt woanders falsch
    wahl = i; leg(l);
  };
  c.feld.append(gitter, h('p', { className: 'meldung leise' }, 'Tipp ein leeres Feld an, dann die Zahl, die hineingehört.'), vorrat, raetselKnoepfe(c, tipp, () => { for (const i of offen) w.set(i, k.zellen[i].l); wahl = null; male(); vorrat.remove(); c.aufgegeben(gitter); }));
  male();
}

function kakuro(c) {
  const k = E.kakuro(c.r, c.stufe), b = k.g + 1, w = new Map(k.feste), felder = new Map();
  const offen = [...k.l.keys()].filter(i => !k.feste.has(i));
  let wahl = offen[0];
  const gitter = h('div', { className: 'gitter', style: `--b:${b};--r:${b + 2}` }), hilfe = h('p', { className: 'meldung leise' });
  // Die Summe steht im schwarzen Feld links neben (h) oder über (v) dem ersten Feld
  const summe = (x, y, d) => k.reihen.find(l => l.d === d && l.ids[0] === (d === 'h' ? (x < k.g ? (y - 1) * k.g + x : -1) : (y < k.g ? y * k.g + x - 1 : -1)))?.summe;
  for (let y = 0; y < b; y++) for (let x = 0; x < b; x++) {
    const i = (y - 1) * k.g + x - 1;
    if (x && y && k.l.has(i)) {
      const e = k.feste.has(i) ? h('span', { className: 'fest' }, k.feste.get(i)) : h('button', { className: 'feld', type: 'button', onclick: () => { wahl = i; male(); } });
      if (!k.feste.has(i)) felder.set(i, e);
      gitter.append(e);
    } else {
      const re = y ? summe(x, y, 'h') : null, un = x ? summe(x, y, 'v') : null;
      gitter.append(re || un ? h('span', { className: 'hinweis' }, re && h('span', { className: 're' }, re), un && h('span', { className: 'un' }, un)) : h('span'));
    }
  }
  const falsch = l => {
    const z = l.ids.map(i => w.get(i)).filter(Boolean), s = z.reduce((a, d) => a + d, 0);
    return new Set(z).size < z.length || s > l.summe || (z.length === l.ids.length && s !== l.summe);
  };
  const male = () => {
    const rot = new Set(k.reihen.filter(falsch).flatMap(l => l.ids));
    for (const [i, e] of felder) { schreib(e, w.get(i)); e.ariaPressed = String(i === wahl); e.ariaLabel = w.get(i) ? String(w.get(i)) : 'Leeres Feld'; e.classList.toggle('falsch', rot.has(i)); }
    hilfe.replaceChildren(...k.reihen.filter(l => l.ids.includes(wahl)).map(l => {
      const m = E.kombis(l.ids.length, l.summe);
      return h('span', { style: 'display:block' }, `${l.d === 'h' ? 'Zeile' : 'Spalte'} ${l.summe}: ${m.length * l.ids.length <= 14 ? m.map(z => z.join('+')).join(' oder ') : `${m.length} Möglichkeiten`}`);
    }));
  };
  const setz = d => { w.set(wahl, d); const geloest = k.reihen.every(l => l.ids.every(i => w.get(i)) && !falsch(l)); if (geloest) wahl = null; male(); if (geloest) c.fertigZeit(gitter); };
  onKey = t => {
    const s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[t];
    if (s) {
      let x = wahl % k.g, y = Math.floor(wahl / k.g);
      while ((x += s[0]) >= 0 && x < k.g && (y += s[1]) >= 0 && y < k.g) if (felder.has(y * k.g + x)) { wahl = y * k.g + x; break; }
      male(); return true;
    }
    if (t === '⌫') { w.delete(wahl); male(); return true; }
    if (!/^[1-9]$/.test(t)) return false;
    setz(+t); return true;
  };
  const tipp = () => { if (w.get(wahl) === k.l.get(wahl)) wahl = offen.find(i => w.get(i) !== k.l.get(i)); setz(k.l.get(wahl)); };
  const tasten = tastatur(['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫'], true);
  c.feld.append(gitter, hilfe, tasten, raetselKnoepfe(c, tipp, () => { for (const i of offen) w.set(i, k.l.get(i)); wahl = null; male(); c.aufgegeben(gitter); }));
  male();
}

function zielzahl(c) {
  const z = E.zielzahl(c.r, c.stufe), alt = [];
  let pool = z.karten.map(v => ({ v })), eins = null, op = null, weg = [];
  const karten = h('div', { className: 'karten gross' }), ops = h('div', { className: 'karten gross' }), meldung = h('p', { className: 'meldung', role: 'status' }), liste = h('ul', { className: 'liste' });
  const schritt = h('p', { className: 'meldung leise' });
  const rueck = h('button', { className: 'knopf', type: 'button', onclick: () => zurueck() }, 'Schritt zurück');
  const male = () => {
    karten.replaceChildren(...pool.map(k => h('button', { className: 'karte', type: 'button', ariaPressed: String(k === eins), onclick: () => nimm(k) }, k.v)));
    ops.replaceChildren(...['+', '−', '×', '÷'].map(o => h('button', { className: 'karte', type: 'button', ariaPressed: String(o === op), disabled: !eins, onclick: () => { op = o; male(); } }, o)));
    rueck.disabled = !alt.length;
    schritt.textContent = !eins ? 'Tipp eine Karte an.' : !op ? `${eins.v} gewählt. Jetzt ein Rechenzeichen.` : `${eins.v} ${op} … Jetzt die zweite Karte.`;
    liste.replaceChildren(...weg.map(t => h('li', {}, t)));
  };
  const zurueck = () => { if (!alt.length) return; ({ pool, weg } = alt.pop()); eins = op = null; meldung.textContent = ''; male(); };
  const nimm = k => {
    meldung.textContent = '';
    if (!eins || !op || k === eins) { eins = k === eins ? null : k; op = null; return male(); }
    const e = E.wende(eins.v, op, k.v);
    if (!Number.isInteger(e) || e <= 0) { meldung.textContent = e > 0 ? `${eins.v} ÷ ${k.v} geht nicht auf.` : 'Das Ergebnis muss größer als 0 sein.'; op = null; return male(); }
    alt.push({ pool, weg });
    const neu = { v: e };
    weg = [...weg, `${eins.v} ${op} ${k.v} = ${e}`]; pool = [...pool.filter(x => x !== eins && x !== k), neu]; eins = neu; op = null;
    male();
    if (e === z.ziel) c.fertigZeit(h('ul', { className: 'liste' }, weg.map(t => h('li', {}, t))));
  };
  onKey = t => { if (t === '⌫') { zurueck(); return true; } if ('+−×÷'.includes(t)) { if (eins) { op = t; male(); } return true; } return false; };
  c.feld.append(h('div', { className: 'aufgabe', style: 'margin-bottom:.4rem' }, z.ziel), karten, ops, schritt, meldung, liste,
    raetselKnoepfe(c, null, () => c.aufgegeben(h('ul', { className: 'liste' }, z.weg.map(t => h('li', {}, t)))), rueck));
  male();
}

function zahlenmauer(c) {
  const m = E.mauer(c.r, c.stufe), w = new Map([...m.gegeben].map(([i, v]) => [i, String(v)])), steine = new Map(), t3 = E.mauerIds(m.n);
  const offen = [...m.l.keys()].filter(i => !m.gegeben.has(i));
  let wahl = offen[0];
  const bau = h('div', { className: 'mauer', style: `--b:${m.n}` });
  for (let y = 0, i = 0; y < m.n; y++) {
    const reihe = h('div');
    for (let x = 0; x < m.n - y; x++, i++) {
      const id = i, e = m.gegeben.has(id) ? h('span', { className: 'stein' }, m.gegeben.get(id)) : h('button', { className: 'stein', type: 'button', onclick: () => { wahl = id; male(); } });
      if (!m.gegeben.has(id)) steine.set(id, e);
      reihe.append(e);
    }
    bau.prepend(reihe);
  }
  const voll = t => t.every(i => w.get(i)), ok = ([a, b, o]) => +w.get(a) + +w.get(b) === +w.get(o);
  const male = () => {
    const rot = new Set(t3.filter(t => voll(t) && !ok(t) && !t.includes(wahl)).flat()), geloest = t3.every(t => voll(t) && ok(t));
    for (const [i, e] of steine) { schreib(e, w.get(i)); e.ariaPressed = String(i === wahl && !geloest); e.ariaLabel = w.get(i) || 'Leerer Stein'; e.classList.toggle('falsch', rot.has(i)); }
    if (geloest) c.fertigZeit(bau);
  };
  onKey = t => {
    const s = w.get(wahl) || '';
    if (/^\d$/.test(t)) { if (s.length < 4) w.set(wahl, s + t); }
    else if (t === '⌫') w.set(wahl, s.slice(0, -1));
    else if (t === 'Enter' || t === 'ArrowRight' || t === 'ArrowDown') wahl = offen[(offen.indexOf(wahl) + 1) % offen.length];
    else if (t === 'ArrowLeft' || t === 'ArrowUp') wahl = offen[(offen.indexOf(wahl) + offen.length - 1) % offen.length];
    else return false;
    male(); return true;
  };
  const tipp = () => { if (+w.get(wahl) === m.l.get(wahl)) wahl = offen.find(i => +w.get(i) !== m.l.get(i)); w.set(wahl, String(m.l.get(wahl))); male(); };
  c.feld.append(bau, h('p', { className: 'meldung leise' }, 'Tipp einen leeren Stein an und tipp seine Zahl ein.'), tastatur(), raetselKnoepfe(c, tipp, () => { for (const [i, e] of steine) { e.textContent = m.l.get(i); e.ariaPressed = 'false'; e.classList.remove('falsch'); } c.aufgegeben(bau); }));
  male();
}

function kettenrechnung(c) {
  const ms = { leicht: 2500, mittel: 2200, schwer: 2000 }[c.stufe], feld = h('div', { className: 'feldraum' }), meldung = h('p', { className: 'meldung', role: 'status' });
  let n = 3, beste = 0, fehler = 0;
  const runde = () => {
    const k = E.kette(c.r, c.stufe, n), folge = [String(k.start), ...k.schritte], text = h('div', { className: 'aufgabe' });
    meldung.textContent = `${n} Schritte. ${['Drei Fehler beenden das Spiel.', 'Noch zwei Fehler möglich.', 'Der nächste Fehler beendet das Spiel.'][fehler]}`; meldung.className = 'meldung';
    feld.replaceChildren(text); onKey = null;
    const zeig = i => {
      if (i < folge.length) { text.textContent = ''; spaeter(() => { text.textContent = folge[i]; anstoss(text, 'neu'); }, 120); return spaeter(() => zeig(i + 1), ms); }
      let fertig = false;
      const ein = zahlenfeld(null, x => {
        if (fertig) return; fertig = true;
        const ok = x === k.l; if (ok) { beste = Math.max(beste, n); n++; } else fehler++;
        meldung.textContent = ok ? 'Richtig.' : `Richtig wäre ${k.l}: ${folge.join(' ')}`; meldung.className = `meldung ${ok ? 'gut' : 'schlecht'}`;
        spaeter(() => fehler === 3 ? c.fertig(beste) : runde(), ok ? 900 : 3200);
      });
      text.textContent = '= ?'; feld.append(ein.el, tastatur());
    };
    spaeter(() => zeig(0), 700);
  };
  c.feld.append(meldung, feld); runde();
}

function zahlenspanne(c) {
  const feld = h('div', { className: 'feldraum' }), meldung = h('p', { className: 'meldung', role: 'status' });
  let n = c.stufe === 'leicht' ? 4 : 3, beste = 0, fehler = 0;
  const art = { leicht: 'in derselben Reihenfolge', mittel: 'rückwärts', schwer: 'von klein nach groß' }[c.stufe];
  const runde = () => {
    const z = E.spanne(c.r, n), soll = (c.stufe === 'leicht' ? z : c.stufe === 'mittel' ? [...z].reverse() : [...z].sort((a, b) => a - b)).join('');
    const text = h('div', { className: 'aufgabe' });
    meldung.textContent = `${n} Ziffern. Danach ${art} eintippen.`; meldung.className = 'meldung'; feld.replaceChildren(text); onKey = null;
    const zeig = i => {
      if (i < n) { text.textContent = ''; spaeter(() => { text.textContent = z[i]; anstoss(text, 'neu'); }, 150); return spaeter(() => zeig(i + 1), 1000); }
      let s = ''; const ein = h('output', { className: 'eingabe', ariaLabel: 'Deine Eingabe' });
      text.textContent = '?'; feld.append(ein, tastatur());
      onKey = k => {
        if (k === '⌫') s = s.slice(0, -1); else if (/^\d$/.test(k) && s.length < n) s += k; else return false;
        ein.textContent = s;
        if (s.length === n) {
          onKey = null; const ok = s === soll; if (ok) { beste = n; n++; fehler = 0; } else fehler++;
          meldung.textContent = ok ? 'Richtig.' : `Richtig wäre ${soll}.${fehler === 1 ? ' Ein zweiter Versuch mit gleicher Länge.' : ''}`; meldung.className = `meldung ${ok ? 'gut' : 'schlecht'}`;
          spaeter(() => fehler === 2 ? c.fertig(beste) : runde(), ok ? 900 : 2600);
        }
        return true;
      };
    };
    spaeter(() => zeig(0), 900);
  };
  c.feld.append(meldung, feld); runde();
}

function zahlenjagd(c) {
  const j = E.jagd(c.r, c.stufe), such = h('div', { className: 'aufgabe', style: 'margin:.6rem 0 0', role: 'status' }, '1');
  let n = 1;
  c.feld.append(such, h('div', { className: `gitter jagd${c.stufe === 'schwer' ? ' rechnung' : ''}`, style: `--b:${j.g}` }, j.felder.map(f => {
    const e = h('button', { className: 'feld', type: 'button', onclick: () => {
      if (f.v !== n) { if (f.v > n) anstoss(e, 'wackel'); return; }
      e.classList.add('weg'); n++;
      if (n > j.g ** 2) c.fertigZeit(); else such.textContent = n;
    } }, f.text);
    return e;
  })));
}

// ---------- IQ-Training ----------
// Figuren auf 100 × 100: ein bis drei Formen, Radius je Größe
const ORTE = [[[50, 50]], [[29, 50], [71, 50]], [[50, 28], [28, 70], [72, 70]]], RADIEN = [8, 12, 16];
function figurSvg(f) {
  const rad = RADIEN[f.groesse], ecke = (x, y, q, w) => `${(x + q * Math.cos(w * Math.PI / 180)).toFixed(1)},${(y + q * Math.sin(w * Math.PI / 180)).toFixed(1)}`;
  const form = ([x, y]) => {
    if (f.form === 0) return `<circle cx="${x}" cy="${y}" r="${rad}"/>`;
    if (f.form === 2) return `<rect x="${x - rad * 0.85}" y="${y - rad * 0.85}" width="${rad * 1.7}" height="${rad * 1.7}"/>`;
    const p = f.form === 1 ? [0, 1, 2].map(i => ecke(x, y + rad * 0.2, rad * 1.2, -90 + i * 120)) : Array.from({ length: 10 }, (_, i) => ecke(x, y, i % 2 ? rad * 0.5 : rad * 1.2, -90 + i * 36));
    return `<polygon points="${p.join(' ')}"/>`;
  };
  return `<svg viewBox="0 0 100 100" class="fig fuell${f.fuell}" aria-hidden="true">${ORTE[f.anzahl - 1].map(form).join('')}</svg>`;
}
// Kästchenfigur um ihren Mittelpunkt gedreht. halb: halbe Bildbreite, für alle Antworten einer Aufgabe gleich, sonst verrät die Größe etwas.
const mitte = z => [0, 1].map(k => z.reduce((s, p) => s + p[k], 0) / z.length + 0.5);
const reichweite = z => { const [mx, my] = mitte(z); return Math.max(...z.flatMap(([x, y]) => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]].map(([a, b]) => Math.hypot(a - mx, b - my)))); };
function kaestchenSvg({ zellen, winkel }, halb) {
  const [mx, my] = mitte(zellen);
  return `<svg viewBox="${-halb} ${-halb} ${2 * halb} ${2 * halb}" class="dreh" aria-hidden="true"><g transform="rotate(${winkel}) translate(${-mx} ${-my})">${zellen.map(([x, y]) => `<rect x="${x + 0.05}" y="${y + 0.05}" width=".9" height=".9" rx=".12"/>`).join('')}</g></svg>`;
}
const BUCHSTABEN = 'ABCDEFGH';
const FRAGEN = { matrix: 'Welche Figur gehört unten rechts hin?', passt: 'Was passt nicht zu den anderen?', drehen: 'Welche Antwort ist die Figur oben, nur gedreht?', folge: 'Welche Zahl kommt als Nächstes?' };
const IQ_NAMEN = { matrix: 'Matrizen', folge: 'Zahlenfolgen', drehen: 'Drehen', passt: 'Was passt nicht?' };

// Eine Aufgabe mit Antwortknöpfen A, B, C …; beiWahl bekommt den Index
function iqFrage(art, a, beiWahl) {
  const halb = art === 'drehen' && Math.max(...[a.vorlage, ...a.optionen].map(o => reichweite(o.zellen))) + 0.15;
  const zeichne = o => typeof o === 'number' ? h('span', { className: 'zahlwahl' }, zahl(o))
    : art === 'drehen' ? h('span', { className: 'fig-rahmen', innerHTML: kaestchenSvg(o, halb) }) : h('span', { className: 'fig-rahmen', role: 'img', ariaLabel: E.figurText(o), innerHTML: figurSvg(o) });
  const oben = art === 'matrix' ? h('div', { className: 'matrix papier' }, a.zellen.map(zeichne), h('span', { className: 'fig-rahmen offen', ariaLabel: 'gesucht' }, '?'))
    : art === 'drehen' ? h('div', { className: 'vorlage', role: 'img', ariaLabel: 'Vorlage' }, zeichne(a.vorlage))
    : art === 'folge' ? h('div', { className: 'aufgabe lang' }, `${a.zeige.join(', ')}, ?`) : null;
  const knoepfe = a.optionen.map((o, i) => h('button', { className: 'antwort', type: 'button', ariaLabel: `${BUCHSTABEN[i]}: ${typeof o === 'number' ? o : art === 'drehen' ? 'Figur' : E.figurText(o)}`, onclick: () => beiWahl(i) },
    h('span', { className: 'buchstabe' }, BUCHSTABEN[i]), zeichne(o)));
  onKey = t => { const i = BUCHSTABEN.indexOf(String(t).toUpperCase()); if (t.length !== 1 || i < 0 || i >= knoepfe.length) return false; knoepfe[i].click(); return true; };
  return { el: h('div', { className: 'iq' }, h('p', { className: 'frage' }, FRAGEN[art]), oben, h('div', { className: `antworten n${knoepfe.length}` }, knoepfe)), knoepfe };
}

// Üben: zehn Aufgaben einer Art, nach jeder Antwort die Regel
function iqUeben(art) {
  return c => {
    const raum = h('div'), stand = h('p', { className: 'meldung leise', role: 'status' }), erkl = h('p', { className: 'erklaerung', role: 'status' }), z = zaehler();
    let n = 0, richtig = 0;
    const weiter = h('button', { className: 'knopf haupt', type: 'button', hidden: true, onclick: () => neu() }, 'Weiter');
    const neu = () => {
      if (n === 10) return c.fertig(richtig);
      const a = E.iqArten[art](c.r, c.stufe);
      let aus = false;
      const f = iqFrage(art, a, i => {
        if (aus) return; aus = true;
        f.knoepfe.forEach(k => { k.disabled = true; });
        f.knoepfe[a.l].classList.add('stimmt');
        if (i === a.l) { richtig++; z.plus(); } else f.knoepfe[i].classList.add('falsch');
        erkl.className = `erklaerung ${i === a.l ? 'gut' : 'schlecht'}`;
        erkl.replaceChildren(h('b', {}, i === a.l ? 'Richtig. ' : `Leider falsch, richtig ist ${BUCHSTABEN[a.l]}. `), a.erklaerung);
        weiter.textContent = n < 10 ? 'Weiter' : 'Auswertung'; weiter.hidden = false; weiter.focus({ preventScroll: true });
        onKey = t => { if (t !== 'Enter') return false; neu(); return true; };
      });
      n++; stand.textContent = `Aufgabe ${n} von 10`; erkl.replaceChildren(); weiter.hidden = true;
      raum.replaceChildren(f.el); anstoss(f.el, 'neu'); scrollTo(0, 0);
    };
    c.feld.append(stand, raum, erkl, h('div', { className: 'knopfreihe', style: 'justify-content:center;margin-top:1rem' }, weiter), z.el);
    neu();
  };
}

// Test: alle Arten gemischt, keine Auflösung bis zum Ende
function iqtest(c) {
  const lang = c.stufe === 'lang', aufgaben = E.iqTest(c.r, lang), antworten = [];
  const raum = h('div'), stand = h('p', { className: 'meldung leise', role: 'status' });
  const naechste = () => {
    if (antworten.length === aufgaben.length) return auswerten();
    const a = aufgaben[antworten.length], f = iqFrage(a.art, a, i => { antworten.push(i); naechste(); });
    stand.textContent = `Aufgabe ${antworten.length + 1} von ${aufgaben.length}`;
    raum.replaceChildren(f.el); anstoss(f.el, 'neu'); scrollTo(0, 0);
  };
  const auswerten = () => {
    uhr.stopp();
    const ok = aufgaben.map((a, i) => antworten[i] === a.l), richtig = ok.filter(Boolean).length;
    const s = E.iqSchaetzung(aufgaben.map((a, i) => ({ stufe: a.stufe, wahl: a.optionen.length, richtig: ok[i] })));
    c.fertig(s.iq, [
      h('p', { className: 'zweit-text', style: 'margin-top:1.5rem' }, `${richtig} von ${aufgaben.length} Aufgaben richtig. Spielraum der Schätzung: ${s.von} bis ${s.bis}.`),
      h('p', { className: 'anmerkung' }, SPIELE.iqtest.hinweis),
      h('h2', {}, 'Nach Aufgabenart'),
      h('ul', { className: 'liste' }, Object.entries(IQ_NAMEN).map(([art, name]) => {
        const meine = aufgaben.map((a, i) => a.art === art && i).filter(i => i !== false);
        return h('li', {}, h('a', { href: `#/spiel/${art}` }, `${name} üben`), h('span', {}, `${meine.filter(i => ok[i]).length} von ${meine.length}`));
      })),
      h('h2', {}, 'Lösungen'),
      h('ol', { className: 'loesungen' }, aufgaben.map((a, i) => h('li', {},
        h('b', {}, `${i + 1}. ${IQ_NAMEN[a.art]} (${STUFEN[a.stufe]}): `, h('span', { className: ok[i] ? 'gut' : 'schlecht' }, ok[i] ? 'richtig' : antworten[i] == null ? 'offen' : `falsch (${BUCHSTABEN[antworten[i]]})`)),
        `Richtig ist ${BUCHSTABEN[a.l]}. ${a.erklaerung}`))),
    ]);
  };
  const uhr = countdown(lang ? 1200 : 600, () => { while (antworten.length < aufgaben.length) antworten.push(null); auswerten(); });
  const passe = h('button', { className: 'knopf', type: 'button', onclick: () => { antworten.push(null); naechste(); } }, 'Weiß ich nicht');
  c.feld.append(uhr.el, stand, raum, h('div', { className: 'knopfreihe', style: 'justify-content:center;margin-top:1.25rem' }, passe));
  naechste();
}

// ---------- Ablauf eines Spiels ----------
const anleitung = (s, stufe) => {
  const regeln = typeof s.regeln === 'function' ? s.regeln(stufe) : s.regeln, bsp = typeof s.beispiel === 'function' ? s.beispiel(stufe) : s.beispiel;
  return [h('ol', { className: 'regeln' }, regeln.filter(Boolean).map(t => h('li', {}, t))), bsp && h('p', { className: 'beispiel' }, h('b', {}, 'Beispiel: '), bsp)];
};
const wahlReihe = (titel, werte, aktiv, klick) => h('fieldset', {}, h('legend', {}, titel), h('div', { className: 'wahl' },
  Object.entries(werte).map(([k, t]) => h('button', { type: 'button', ariaPressed: String(aktiv(k)), onclick: () => klick(k) }, t))));

function vorSpiel(id, tages) {
  const s = SPIELE[id], stufe = stufeVon(id), k = schluessel(id, stufe), b = bester(id, k);
  const neu = f => v => { f(v); speichern(); vorSpiel(id, tages); };
  const start = () => spiele(id, stufe, tages);
  let bereiche = null;
  if (id === 'sprint' && stufe === 'eigene') {
    const eig = D.sprint.eigene, reihe = (name, art) => h('div', { className: 'bereich' }, h('span', {}, name), [0, 1, 2, 3].flatMap(i => [
      h('input', { type: 'number', inputMode: 'numeric', min: 1, max: 9999, value: eig[art][i], ariaLabel: `${name}, ${i < 2 ? 'erste' : 'zweite'} Zahl ${i % 2 ? 'bis' : 'von'}`, onchange: e => {
        eig[art][i] = Math.min(9999, Math.max(1, Math.round(+e.target.value) || 1));
        const p = i < 2 ? 0 : 2; if (eig[art][p] > eig[art][p + 1]) eig[art][i % 2 ? p : p + 1] = eig[art][i];
        speichern(); vorSpiel(id, tages);
      } }), i < 3 && h('span', {}, ['–', 'und', '–'][i])]));
    bereiche = h('fieldset', {}, h('legend', {}, 'Zahlen'), reihe('Plus und Minus', 'add'), reihe('Mal und Geteilt', 'mul'));
  }
  zeige(h('div', { className: 'vor' }, h('div', { className: 'vor-bild' }, bild(id)), h('div', {},
    h('h1', {}, titel(s.name)), h('p', {}, s.text),
    wahlReihe(s.stufenTitel || (s.stufen ? 'Art' : 'Stufe'), stufenVon(id), x => x === stufe, neu(x => { D.stufe[id] = x; })),
    id === 'sprint' && [
      stufe === 'einmaleins' && h('p', { className: 'zweit-text', style: 'margin-top:.6rem' }, 'Einmaleins von 2 bis 12. Aufgaben, für die du lange brauchst, kommen öfter.'),
      wahlReihe('Dauer', { 30: '30 s', 60: '1 min', 120: '2 min', 300: '5 min' }, x => +x === D.sprint.dauer, neu(x => { D.sprint.dauer = +x; })),
      wahlReihe('Rechenarten', Object.fromEntries((stufe === 'einmaleins' ? ['×', '÷'] : ['+', '−', '×', '÷']).map(o => [o, o])), x => sprintOps(stufe).includes(x), neu(x => {
        const an = sprintOps(stufe).includes(x) ? D.sprint.ops.filter(o => o !== x) : ['+', '−', '×', '÷'].filter(o => o === x || D.sprint.ops.includes(o));
        if (an.length) D.sprint.ops = an;
      })), bereiche],
    h('div', { className: 'anleitung' }, h('h2', {}, 'So geht’s'), anleitung(s, stufe), s.hinweis && h('p', { className: 'anmerkung' }, s.hinweis)),
    h('div', { className: 'knopfreihe los' }, h('button', { className: 'knopf haupt', type: 'button', onclick: start }, 'Los'),
      h('span', { className: 'zweit-text' }, b == null ? 'Noch kein Ergebnis' : `Bestwert: ${wertText(id, b)}`)))));
  onKey = t => { if (t !== 'Enter') return false; start(); return true; };
}

function spiele(id, stufe, tages) {
  const s = SPIELE[id], k = schluessel(id, stufe), feld = h('div', { className: 'feldraum' }), zeit = h('output', { ariaLabel: 'Zeit' });
  document.body.classList.add('spielt', 'unterwegs');
  zeige(h('div', { className: 'schmal' }, h('div', { className: 'leiste' }, h('a', { href: '#/', onclick: e => { if (location.hash === '#/') { e.preventDefault(); route(); } } }, 'Beenden'), h('span', {}, s.name), zeit), feld,
    h('details', { className: 'hilfe' }, h('summary', {}, 'So geht’s'), anleitung(s, stufe))));
  const t0 = performance.now(); let strafe = 0, aus = false;
  const sekunden = () => Math.round((performance.now() - t0) / 1000) + strafe;
  if (s.tief) { const m = () => { zeit.textContent = minSek(sekunden()); }; m(); takt(m, 500); }
  const ende = (kopf, zusatz) => {
    if (tages) { const t = D.tage[tages] ||= []; if (!t.includes(id)) t.push(id); }
    speichern(); document.body.classList.remove('spielt');
    const offen = tages && programm(tages).some(x => !D.tage[tages].includes(x));
    const nochmal = () => spiele(id, stufe, null);
    zeige(h('div', { className: 'schmal ergebnis' }, kopf, h('div', { className: 'knopfreihe' },
      tages ? h('a', { className: 'knopf haupt', href: offen ? '#/heute' : '#/', onclick: e => { if (location.hash === '#/heute' && offen) { e.preventDefault(); route(); } } }, offen ? 'Nächstes Spiel' : 'Training fertig')
        : h('button', { className: 'knopf haupt', type: 'button', onclick: nochmal }, 'Nochmal'),
      !tages && h('a', { className: 'knopf', href: '#/' }, 'Alle Spiele')), zusatz));
    app.focus({ preventScroll: true });
  };
  const c = {
    feld, stufe, r: E.rng(tages ? E.hash(tages + id + stufe) : Math.random() * 2 ** 32),
    strafe: x => { strafe += x; },
    fertig(w, zusatz) {
      if (aus) return; aus = true;
      const vorher = bester(id, k); D.laeufe.push({ id, k, w, t: Date.now() });
      const rekord = vorher != null && besser(id, w, vorher);
      ende([h('h1', { className: 'punkte' }, s.tief ? minSek(w) : zahl(w)), h('p', { className: 'einheit' }, s.tief ? `Minuten, ${s.name} ${stufenVon(id)[stufe]}` : s.einheit),
        !s.tief && s.staebe !== false && w > 0 && h('div', { className: 'gelegt-rahmen' }, h('div', { className: 'papier gelegt' }, staebe(w).map((n, i) => { const e = stab(n); e.style.setProperty('--i', i); return e; }))),
        h('p', { className: rekord ? 'bestwert' : 'zweit-text', style: 'margin-top:1rem' }, vorher == null ? 'Dein erstes Ergebnis mit dieser Einstellung.' : rekord ? `Neuer Bestwert. Vorher: ${wertText(id, vorher)}` : `Bestwert: ${wertText(id, vorher)}`)], zusatz);
    },
    fertigZeit(zusatz) {
      const w = sekunden(), teile = feld.querySelectorAll('.feld, .fest, .stein'); feld.inert = true; onKey = null;
      teile.forEach((e, i) => { e.style.animationDelay = `${i / teile.length * 350}ms`; }); feld.classList.add('geloest'); // Welle durchs gelöste Rätsel
      spaeter(() => c.fertig(w, zusatz), 850);
    },
    aufgegeben(zusatz) { if (aus) return; aus = true; ende([h('h1', {}, 'So geht es auf'), h('p', { className: 'zweit-text', style: 'margin-top:.6rem' }, 'Ohne Wertung.')], zusatz); },
  };
  s.start(c);
}

// ---------- Seiten ----------
const programm = datum => E.tagesprogramm(datum, GRUPPEN.map(inGruppe));
// Zählt Spiele statt das Programm neu zu berechnen: neue Spiele ändern alte Tage sonst rückwirkend
const fertigeTage = () => Object.keys(D.tage).filter(t => D.tage[t].length >= GRUPPEN.length);

let zuletzt = null, startHoehe = 0; // Spiel, dessen Bild zwischen Startseite und Spielseite wandert, und Scrollstand davor
function startseite() {
  const tag = heute(), p = programm(tag), da = D.tage[tag] || [], fertig = p.every(id => da.includes(id)), n = E.serie(fertigeTage(), tag);
  const reihe = n > 1 ? `${n} Tage in Folge geschafft.` : '', dauer = p.reduce((s, id) => s + SPIELE[id].min, 0);
  let ab = 0;
  const zug = p.map((id, i) => {
    const { min, name } = SPIELE[id], weg = da.includes(id), e = stab(min), links = 10 - ab - min < ab;
    if (weg) e.append(symbol(HAKEN));
    const li = h('li', { className: links ? 'links' : '', style: `--ab:${ab};--n:${min};--i:${i}` }, e, h('span', { className: 'name' }, name, h('span', {}, weg ? 'erledigt' : `${min} min`)));
    ab += min; return li;
  });
  zeige(
    h('section', { className: 'heute' },
      h('div', {},
        h('h1', {}, fertig ? 'Für heute fertig' : D.laeufe.length ? 'Dein Training für heute' : 'Jeden Tag ein paar Minuten Kopfrechnen'),
        h('p', {}, fertig ? `${reihe} Morgen liegen drei neue Spiele bereit.` : D.laeufe.length ? `Drei Spiele, zusammen etwa ${dauer} Minuten. ${reihe}`
          : 'Elf Spiele mit Zahlen, vom Sprint gegen die Uhr bis zum Kreuzworträtsel aus Rechnungen, dazu ein IQ-Training mit Test. Kostenlos, ohne Konto und ohne Werbung.'),
        h('div', { className: 'knopfreihe' }, !fertig && h('a', { className: 'knopf haupt', href: '#/heute' }, da.length ? 'Weitermachen' : 'Training starten'),
          h('a', { className: 'knopf', href: '#/spiel/iqtest' }, 'IQ-Test machen'))),
      h('div', { className: 'tag' }, h('ol', { className: 'papier zug', ariaLabel: 'Spiele für heute' }, zug))),
    ALLE_GRUPPEN.map(g => h('section', { className: 'gruppe' }, h('h2', {}, g), h('ul', {}, inGruppe(g).map(id => {
      const s = SPIELE[id], b = bild(id);
      if (id === zuletzt) b.style.viewTransitionName = 'bild';
      return h('li', {}, h('a', { className: 'spiel', href: `#/spiel/${id}`, onclick: () => {
        for (const x of app.querySelectorAll('.spiel .bild')) x.style.viewTransitionName = '';
        b.style.viewTransitionName = 'bild'; startHoehe = scrollY;
      } }, b, h('b', {}, s.name), h('small', {}, s.kurz), h('span', { className: 'dauer' }, stab(s.min), `${s.min} min`)));
    })))));
  scrollTo(0, startHoehe); startHoehe = 0;
}

const GRENZEN = [1500, 2500, 4000, 6000];
function karte() {
  const ton = f => GRENZEN.filter(g => f.ms >= g).length, n = E.PAARE.filter(([a, b]) => D.fakten[E.faktKey(a, b)]).length;
  const info = h('p', { role: 'status', className: 'ansage' }, n ? 'Tipp ein Feld an.' : 'Noch nichts gemessen.');
  const zeig = (a, b) => { const f = D.fakten[E.faktKey(a, b)]; info.textContent = `${a} × ${b} = ${a * b}. ${f ? `Du brauchst etwa ${zahl(f.ms / 1000, 1)} s, gemessen ${f.n}-mal.` : 'Noch nicht gemessen.'}`; };
  const z = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  zeige(h('h1', {}, titel('Deine Einmaleins-Karte')),
    h('p', { className: 'zweit-text', style: 'margin-top:.75rem;max-width:40rem' }, `Je kräftiger ein Feld, desto länger brauchst du. ${n} von ${E.PAARE.length} Aufgaben sind gemessen.`),
    h('div', { className: 'messung' }, h('table', { className: 'einmaleins' },
      h('tr', {}, h('th', {}, '×'), z.map(b => h('th', { scope: 'col' }, b))),
      z.map(a => h('tr', {}, h('th', { scope: 'row' }, a), z.map(b => {
        const f = D.fakten[E.faktKey(a, b)];
        return h('td', {}, h('button', { type: 'button', className: f ? `k k${ton(f)}` : '', ariaLabel: `${a} mal ${b}, ${f ? `${zahl(f.ms / 1000, 1)} Sekunden` : 'nicht gemessen'}`, onclick: () => zeig(a, b), onpointerenter: () => zeig(a, b) }, a * b));
      })))),
    h('div', {}, info,
    h('div', { className: 'legende' }, ['unter 1,5 s', 'bis 2,5 s', 'bis 4 s', 'bis 6 s', 'über 6 s'].map((t, i) => h('span', {}, h('i', { className: `k${i}` }), t)), h('span', {}, h('i', { className: 'leer' }), 'nicht gemessen')),
    h('div', { className: 'knopfreihe' }, h('a', { className: 'knopf haupt', href: '#/spiel/sprint', onclick: () => { D.stufe.sprint = 'einmaleins'; speichern(); } }, n ? 'Langsame Aufgaben üben' : 'Einmaleins messen')))));
}

let verlaufWahl = null;
function verlauf() {
  // Eine Reihe je Spiel und Einstellung, zuletzt gespielte zuerst
  const reihen = new Map();
  for (const l of [...D.laeufe].reverse()) { const s = `${l.id}/${l.k}`; reihen.set(s, [l, ...(reihen.get(s) || [])]); }
  if (!reihen.size) return zeige(h('h1', {}, 'Verlauf'), h('p', { className: 'zweit-text', style: 'margin-top:.75rem' }, 'Hier erscheinen deine Ergebnisse nach dem ersten Spiel.'), h('div', { className: 'knopfreihe' }, h('a', { className: 'knopf haupt', href: '#/spiel/sprint' }, 'Sprint spielen')));
  if (!reihen.has(verlaufWahl)) verlaufWahl = [...reihen.keys()][0];
  const laeufe = reihen.get(verlaufWahl).slice(-40), { id, k } = laeufe[0], alle = reihen.get(verlaufWahl);
  const datum = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  const schnitt = a => a.reduce((s, l) => s + l.w, 0) / a.length;
  const info = h('p', { role: 'status', style: 'margin-top:1rem;min-height:1.6rem' });
  const ruhe = () => { info.textContent = `Bestwert ${wertText(id, bester(id, k))}, Schnitt der letzten ${Math.min(5, alle.length)}: ${wertText(id, schnitt(alle.slice(-5)))}`; };
  zeige(h('h1', {}, 'Verlauf'),
    h('select', { className: 'auswahl', ariaLabel: 'Spiel', onchange: e => { verlaufWahl = e.target.value; verlauf(); } },
      [...reihen.keys()].map(s => { const [i, ...r] = s.split('/'); return h('option', { value: s, selected: s === verlaufWahl }, `${SPIELE[i].name}: ${schluesselText(i, r.join('/'))}`); })),
    info, laeufe.length > 1 ? kurve(id, laeufe, l => { l ? info.textContent = `${datum(l.t)}: ${wertText(id, l.w)}` : ruhe(); }) : h('p', { className: 'zweit-text' }, 'Ab dem zweiten Ergebnis siehst du hier eine Kurve.'),
    h('details', {}, h('summary', {}, 'Alle Ergebnisse'), h('table', { className: 'tabelle' }, h('tr', {}, h('th', {}, 'Tag'), h('th', {}, 'Ergebnis')), [...alle].reverse().map(l => h('tr', {}, h('td', {}, datum(l.t)), h('td', {}, wertText(id, l.w)))))));
  ruhe();
}
function kurve(id, laeufe, beiWahl) {
  const B = Math.min(innerWidth - 40, 1144), H = 240, li = 46, re = 10, ob = 12, un = 26, max = Math.max(1, ...laeufe.map(l => l.w)) * 1.1;
  const x = i => li + (B - li - re) * i / (laeufe.length - 1), y = w => H - un - (H - un - ob) * w / max, beschr = w => SPIELE[id].tief ? minSek(w) : zahl(w);
  const datum = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' });
  const el = h('div', { className: 'papier kurve' }); // Nur Zahlen und Datumstexte, daher innerHTML unbedenklich
  el.innerHTML = `<svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Verlauf von ${laeufe.length} Ergebnissen">
    ${[0, max / 2.2, max / 1.1].map(w => `<line x1="${li}" x2="${B - re}" y1="${y(w)}" y2="${y(w)}"/><text x="${li - 8}" y="${y(w) + 5}" text-anchor="end">${beschr(w)}</text>`).join('')}
    <text x="${li}" y="${H - 6}">${datum(laeufe[0].t)}</text><text x="${B - re}" y="${H - 6}" text-anchor="end">${datum(laeufe.at(-1).t)}</text>
    <path d="M${laeufe.map((l, i) => `${x(i)} ${y(l.w)}`).join('L')}"/>${laeufe.map((l, i) => `<circle cx="${x(i)}" cy="${y(l.w)}" r="4.5"/>`).join('')}</svg>`;
  const svg = el.firstElementChild, punkte = [...svg.querySelectorAll('circle')];
  const finde = e => { const px = (e.clientX - svg.getBoundingClientRect().left) / svg.clientWidth * B, i = Math.min(laeufe.length - 1, Math.max(0, Math.round((px - li) / (B - li - re) * (laeufe.length - 1)))); punkte.forEach((p, j) => p.setAttribute('r', j === i ? 8 : 4.5)); beiWahl(laeufe[i]); };
  svg.addEventListener('pointermove', finde); svg.addEventListener('pointerdown', finde);
  svg.addEventListener('pointerleave', () => { punkte.forEach(p => p.setAttribute('r', 4.5)); beiWahl(null); });
  return el;
}

// ---------- Wege ----------
// Unterseiten der Webseite (seiten.mjs) beginnen über data-start bei ihrem Spiel und haben eine eigene Überschrift
const START = document.body.dataset.start || '#/', TITEL = document.title;
const titel = sonst => document.body.classList.contains('unterwegs') ? sonst : document.body.dataset.titel || sonst;
function route() {
  const ziel = location.hash || START, [, ort = '', id] = ziel.split('/'), spiel = ort === 'spiel' && Object.hasOwn(SPIELE, id);
  document.body.classList.remove('spielt'); document.body.classList.toggle('unterwegs', ziel !== START);
  document.title = ziel === START ? TITEL : `${spiel ? SPIELE[id].name : { karte: 'Einmaleins-Karte', verlauf: 'Verlauf' }[ort] || 'Spiele'} | Kopfnuss`;
  for (const a of document.querySelectorAll('nav a')) a.hash === `#/${ort}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  if (ort === 'karte') return karte();
  if (ort === 'verlauf') return verlauf();
  if (spiel) { zuletzt = id; return vorSpiel(id, null); }
  if (ort === 'heute') {
    const tag = heute(), naechstes = programm(tag).find(x => !(D.tage[tag] || []).includes(x));
    if (naechstes) return vorSpiel(naechstes, tag);
    return location.replace('#/');
  }
  startseite();
}
addEventListener('hashchange', () => {
  document.body.classList.remove('erst');
  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(route).ready.catch(() => {}); /* schnell weitergeklickt */ else route();
});
document.body.classList.add('erst'); // Stäbe legen sich nur beim Öffnen hin
route();
