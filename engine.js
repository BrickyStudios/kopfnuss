// Reine Logik: Aufgaben, Rätsel, Löser. Kein DOM, darum in Node testbar.
const E = (() => {
  // ---------- Zufall ----------
  const rng = seed => () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const hash = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261) >>> 0;
  const int = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (r, arr) => arr[int(r, 0, arr.length - 1)];
  const misch = (r, arr) => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) { const j = int(r, 0, i); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  const wende = (a, op, b) => op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b;
  // Punkt vor Strich
  function rechne(zahlen, ops) {
    const z = [zahlen[0]], o = [];
    ops.forEach((op, i) => {
      if (op === '×' || op === '÷') z.push(wende(z.pop(), op, zahlen[i + 1]));
      else { o.push(op); z.push(zahlen[i + 1]); }
    });
    return o.reduce((v, op, i) => wende(v, op, z[i + 1]), z[0]);
  }

  // ---------- Sprint ----------
  // [a von, a bis, b von, b bis]; "mittel" sind die Grundeinstellungen von Zetamac
  const BEREICHE = {
    leicht: { add: [2, 20, 2, 20], mul: [2, 10, 2, 10] },
    mittel: { add: [2, 100, 2, 100], mul: [2, 12, 2, 100] },
    schwer: { add: [100, 999, 100, 999], mul: [11, 30, 11, 99] },
  };
  const faktKey = (a, b) => a >= 2 && b >= 2 && a <= 12 && b <= 12 ? `${Math.min(a, b)}x${Math.max(a, b)}` : null;
  const PAARE = [];
  for (let a = 2; a <= 12; a++) for (let b = a; b <= 12; b++) PAARE.push([a, b]);

  function bauAufgabe(op, a, b) {
    if (op === '+') return { text: `${a} + ${b}`, l: a + b, fakt: null };
    if (op === '−') return { text: `${a + b} − ${a}`, l: b, fakt: null };
    if (op === '×') return { text: `${a} × ${b}`, l: a * b, fakt: faktKey(a, b) };
    return { text: `${a * b} ÷ ${a}`, l: b, fakt: faktKey(a, b) };
  }
  function aufgabe(r, bereich, ops) {
    const op = pick(r, ops);
    const [a0, a1, b0, b1] = op === '+' || op === '−' ? bereich.add : bereich.mul;
    return bauAufgabe(op, int(r, a0, a1), int(r, b0, b1));
  }
  // Langsame Paare kommen quadratisch öfter dran, ungemessene zählen wie 3 Sekunden
  const gewicht = f => f ? Math.max(0.25, (f.ms / 1000) ** 2) : 9;
  function schwachAufgabe(r, fakten, ops) {
    const g = PAARE.map(([a, b]) => gewicht(fakten[faktKey(a, b)]));
    let x = r() * g.reduce((s, v) => s + v, 0), i = 0;
    while (i < g.length - 1 && (x -= g[i]) > 0) i++;
    const [a, b] = r() < 0.5 ? PAARE[i] : [...PAARE[i]].reverse();
    return bauAufgabe(pick(r, ops), a, b);
  }
  const merke = (alt, ms) => {
    ms = Math.min(ms, 15000); // Kaffeepause zählt nicht als Rechenzeit
    return alt ? { ms: Math.round(alt.ms * 0.7 + ms * 0.3), n: alt.n + 1 } : { ms: Math.round(ms), n: 1 };
  };

  // ---------- Schätzen ----------
  function schaetz(r, stufe) {
    const s = { leicht: 0, mittel: 1, schwer: 2 }[stufe];
    const rund = (a, b) => int(r, a, b);
    const art = pick(r, s === 0 ? ['mal', 'plus', 'prozent'] : ['mal', 'plus', 'prozent', 'durch', 'wurzel']);
    if (art === 'mal') { const a = rund(12, [49, 99, 999][s]), b = rund(11, [19, 99, 99][s]); return { text: `${a} × ${b}`, l: a * b }; }
    if (art === 'plus') { const z = Array.from({ length: 3 + (s > 0) }, () => rund(100, [999, 4999, 49999][s])); return { text: z.join(' + '), l: z.reduce((x, y) => x + y) }; }
    if (art === 'prozent') { const p = rund(3, 97), v = rund(40, [400, 2000, 90000][s]); return { text: `${p} % von ${v}`, l: p * v / 100 }; }
    if (art === 'durch') { const b = rund(7, [0, 49, 97][s]), a = rund(b * 8, b * [0, 99, 900][s]); return { text: `${a} ÷ ${b}`, l: a / b }; }
    const a = rund(50, [0, 2500, 250000][s]); return { text: `√${a}`, l: Math.sqrt(a) };
  }
  // 100 Punkte für genau, 0 ab 25 % daneben
  const schaetzPunkte = (x, l) => Math.max(0, Math.round(100 - Math.abs(x - l) / l * 400));

  // ---------- Rechenzeichen ----------
  function zeichen(r, stufe) {
    const n = stufe === 'schwer' ? 3 : 2, erlaubt = stufe === 'leicht' ? ['+', '−', '×'] : ['+', '−', '×', '÷'];
    for (;;) {
      const z = Array.from({ length: n + 1 }, () => int(r, 2, 12)), ops = Array.from({ length: n }, () => pick(r, erlaubt));
      const l = rechne(z, ops);
      if (Number.isInteger(l) && l >= 0 && l <= 200) return { z, ops, l, erlaubt };
    }
  }
  const zeichenOk = (a, ops) => Math.abs(rechne(a.z, ops) - a.l) < 1e-9;

  // ---------- Zahlenfolgen ----------
  function folge(r, stufe) {
    const bau = (n, f) => { const a = []; for (let i = 0; i < n; i++) a.push(f(i, a)); return a; };
    const arten = {
      plus() { const s = int(r, 1, 30), k = int(r, 3, 19); return [bau(6, i => s + k * i), `immer + ${k}`]; },
      minus() { const k = int(r, 3, 15), s = k * 6 + int(r, 0, 40); return [bau(6, i => s - k * i), `immer − ${k}`]; },
      mal() { const s = int(r, 1, 5), k = int(r, 2, 3); return [bau(6, i => s * k ** i), `immer × ${k}`]; },
      wechsel() { const s = int(r, 5, 30), a = int(r, 5, 15), b = int(r, 1, 4); return [bau(7, (i, v) => i ? v[i - 1] + (i % 2 ? a : -b) : s), `abwechselnd + ${a} und − ${b}`]; },
      wachsend() { const s = int(r, 1, 20), k = int(r, 1, 5); return [bau(6, (i, v) => i ? v[i - 1] + k * i : s), `der Abstand wächst um ${k}`]; },
      quadrat() { const o = int(r, 1, 6), c = int(r, 0, 9); return [bau(6, i => (o + i) ** 2 + c), c ? `Quadratzahlen + ${c}` : 'Quadratzahlen']; },
      fibo() { const a = int(r, 1, 6), b = int(r, 2, 9); return [bau(7, (i, v) => i === 0 ? a : i === 1 ? b : v[i - 1] + v[i - 2]), 'Summe der beiden davor']; },
      malplus() { const s = int(r, 1, 5), c = int(r, 1, 4); return [bau(6, (i, v) => i ? v[i - 1] * 2 + c : s), `× 2, dann + ${c}`]; },
      zwei() { const a = int(r, 1, 20), b = int(r, 30, 60), k = int(r, 2, 9), m = int(r, 2, 9); return [bau(8, i => i % 2 ? b - m * (i >> 1) : a + k * (i >> 1)), `zwei Folgen im Wechsel: + ${k} und − ${m}`]; },
    };
    const namen = { leicht: ['plus', 'minus', 'mal', 'wachsend'], mittel: ['plus', 'minus', 'mal', 'wechsel', 'wachsend', 'quadrat', 'fibo'], schwer: ['wechsel', 'wachsend', 'quadrat', 'fibo', 'malplus', 'zwei'] }[stufe];
    const [werte, regel] = arten[pick(r, namen)]();
    return { zeige: werte.slice(0, -1), l: werte.at(-1), regel };
  }

  // ---------- Kreuzzahlen: gekreuzte Gleichungen ----------
  // Zahlen liegen auf geraden Koordinaten, Zeichen dazwischen. So stoßen Gleichungen nie aneinander.
  const KREUZ = {
    leicht: { n: 5, g: 4, max: 20, ops: ['+', '−'], weg: 0.5 },
    mittel: { n: 8, g: 5, max: 60, ops: ['+', '−', '×'], weg: 0.62 },
    schwer: { n: 12, g: 6, max: 100, ops: ['+', '−', '×', '÷'], weg: 0.75 },
  };
  const gilt = (a, op, b, c) => Math.abs(wende(a, op, b) - c) < 1e-9;
  const umkehr = { '+': '−', '−': '+', '×': '÷', '÷': '×' };
  const bAus = (a, op, c) => op === '+' ? c - a : op === '−' ? a - c : op === '×' ? c / a : a / c;
  // Die eine fehlende Zahl einer Gleichung (Index 0, 1 oder 2)
  const fehlt = (w, op, i) => i === 2 ? wende(w[0], op, w[1]) : i === 1 ? bAus(w[0], op, w[2]) : wende(w[2], umkehr[op], w[1]);

  function dreiFuer(r, [a, b, c], P) {
    for (let t = 0; t < 80; t++) {
      const op = pick(r, P.ops), zuf = () => op === '×' || op === '÷' ? int(r, 2, 12) : int(r, 1, P.max);
      let x = a ?? (op === '÷' && c == null ? null : zuf()), y = b, z = c;
      if (z != null) { if (a == null && b != null) x = fehlt([0, b, z], op, 0); else y ??= bAus(x, op, z); }
      else { y ??= zuf(); x ??= y * int(r, 2, 12); z = wende(x, op, y); }
      if ([x, y, z].every(v => Number.isInteger(v) && v >= 1 && v <= P.max) && gilt(x, op, y, z)
        && !((op === '×' || op === '÷') && (y === 1 || x === 1))) return { op, w: [x, y, z] };
    }
    return null;
  }

  function kreuzGitter(r, P) {
    const wert = new Map(), belegt = { h: new Set(), v: new Set() }, gl = [];
    const id = (x, y) => y * P.g + x;
    const setze = (x, y, d) => {
      const k = [0, 1, 2].map(i => d === 'h' ? [x + i, y] : [x, y + i]);
      if (k.some(([u, v]) => u < 0 || v < 0 || u >= P.g || v >= P.g || belegt[d].has(id(u, v)))) return;
      const ids = k.map(([u, v]) => id(u, v)), e = dreiFuer(r, ids.map(i => wert.get(i)), P);
      if (!e) return;
      ids.forEach((i, j) => { wert.set(i, e.w[j]); belegt[d].add(i); });
      gl.push({ ids, op: e.op, d });
    };
    setze(int(r, 0, P.g - 3), int(r, 0, P.g - 1), 'h');
    for (let t = 0; t < 400 && gl.length && gl.length < P.n; t++) {
      const i = pick(r, [...wert.keys()]), x = i % P.g, y = Math.floor(i / P.g), o = int(r, 0, 2);
      if (belegt.h.has(i)) setze(x, y - o, 'v'); else setze(x - o, y, 'h');
    }
    return gl.length === P.n ? { wert, gl } : null;
  }

  // Zählt Lösungen (höchstens 2) für: verdeckte Felder mit genau den Zahlen aus dem Vorrat füllen
  function kreuzLoesungen(wert, gl, verdeckt) {
    const w = new Map(wert), vorrat = new Map();
    for (const i of verdeckt) { vorrat.set(wert.get(i), (vorrat.get(wert.get(i)) || 0) + 1); w.delete(i); }
    let n = 0, knoten = 0;
    const geh = () => {
      if (n > 1 || ++knoten > 4000) { if (knoten > 4000) n = 2; return; }
      let best = null, offen = 3.5;
      for (const g of gl) {
        const f = g.ids.filter(i => !w.has(i));
        if (!f.length) { if (!gilt(w.get(g.ids[0]), g.op, w.get(g.ids[1]), w.get(g.ids[2]))) return; }
        else if (f.length < offen) { offen = f.length; best = { g, i: f[0] }; }
      }
      if (!best) { n++; return; }
      const { g, i } = best;
      const kand = offen === 1 ? [fehlt(g.ids.map(j => w.get(j)), g.op, g.ids.indexOf(i))] : [...vorrat.keys()];
      for (const v of kand) {
        if (!(vorrat.get(v) > 0)) continue;
        vorrat.set(v, vorrat.get(v) - 1); w.set(i, v);
        geh();
        vorrat.set(v, vorrat.get(v) + 1); w.delete(i);
      }
    };
    geh();
    return n;
  }

  function kreuz(r, stufe) {
    const P = KREUZ[stufe];
    let netz; while (!(netz = kreuzGitter(r, P)));
    const { wert, gl } = netz, verdeckt = [], ziel = Math.round(wert.size * P.weg);
    for (const i of misch(r, [...wert.keys()])) {
      if (verdeckt.length >= ziel) break;
      verdeckt.push(i);
      if (kreuzLoesungen(wert, gl, verdeckt) !== 1) verdeckt.pop();
    }
    // Auf das genutzte Rechteck zuschneiden, Gitter mit Zeichenfeldern aufspannen
    const xs = [...wert.keys()].map(i => i % P.g), ys = [...wert.keys()].map(i => Math.floor(i / P.g));
    const x0 = Math.min(...xs), y0 = Math.min(...ys), b = (Math.max(...xs) - x0) * 2 + 1, h = (Math.max(...ys) - y0) * 2 + 1;
    const um = i => (Math.floor(i / P.g) - y0) * 2 * b + (i % P.g - x0) * 2;
    const zellen = Array(b * h).fill(null);
    for (const [i, v] of wert) zellen[um(i)] = { l: v, fest: !verdeckt.includes(i) };
    const gleichungen = gl.map(g => {
      const ids = g.ids.map(um), s = g.d === 'h' ? 1 : b;
      zellen[ids[0] + s] = { z: g.op }; zellen[ids[1] + s] = { z: '=' };
      return { ids, op: g.op };
    });
    return { b, h, zellen, gl: gleichungen, vorrat: verdeckt.map(i => wert.get(i)).sort((a, c) => a - c) };
  }

  // ---------- Kakuro ----------
  const KOMBI = Array.from({ length: 10 }, () => ({}));
  for (let m = 1; m < 512; m++) {
    let n = 0, s = 0;
    for (let d = 1; d <= 9; d++) if (m >> (d - 1) & 1) { n++; s += d; }
    (KOMBI[n][s] ??= []).push(m);
  }
  const ziffern = m => [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => m >> (d - 1) & 1);
  const kombis = (n, s) => (KOMBI[n]?.[s] || []).map(ziffern);

  function kakuroMuster(r, g, schwarz) {
    for (;;) {
      const weiss = Array(g * g).fill(true);
      for (let i = 0; i < schwarz; i++) { const j = int(r, 0, g * g - 1); weiss[j] = weiss[g * g - 1 - j] = false; }
      const reihen = [];
      for (const d of [1, g]) for (let a = 0; a < g; a++) {
        let lauf = [];
        for (let k = 0; k <= g; k++) {
          const i = d === 1 ? a * g + k : k * g + a;
          if (k < g && weiss[i]) lauf.push(i); else { if (lauf.length) reihen.push({ ids: lauf, d: d === 1 ? 'h' : 'v' }); lauf = []; }
        }
      }
      if (reihen.some(l => l.ids.length < 2)) continue;
      const start = weiss.indexOf(true); if (start < 0) continue;
      const gesehen = new Set([start]), rest = [start];
      while (rest.length) { const i = rest.pop(); for (const l of reihen) if (l.ids.includes(i)) for (const j of l.ids) if (!gesehen.has(j)) { gesehen.add(j); rest.push(j); } }
      if (gesehen.size === weiss.filter(Boolean).length && gesehen.size >= g * g * 0.5) return { weiss, reihen };
    }
  }
  function kakuroLoese(reihen, feste, max = 2) {
    const w = new Map(feste), von = new Map(), lsg = [];
    for (const l of reihen) for (const i of l.ids) von.set(i, [...(von.get(i) || []), l]);
    const alle = [...von.keys()]; let knoten = 0;
    const erlaubt = i => {
      let m = 511;
      for (const l of von.get(i)) {
        let u = 0; for (const j of l.ids) if (w.has(j)) u |= 1 << (w.get(j) - 1);
        let o = 0; for (const k of KOMBI[l.ids.length][l.summe] || []) if ((k & u) === u) o |= k & ~u;
        m &= o;
      }
      return m;
    };
    const geh = () => {
      if (lsg.length >= max || ++knoten > 5000) return;
      let best = -1, bm = 0, bn = 10;
      for (const i of alle) if (!w.has(i)) { const m = erlaubt(i), n = ziffern(m).length; if (n < bn) { best = i; bm = m; bn = n; if (n < 2) break; } }
      if (best < 0) { lsg.push(new Map(w)); return; }
      for (const d of ziffern(bm)) { w.set(best, d); geh(); w.delete(best); }
    };
    geh();
    return { lsg, abbruch: knoten > 5000 };
  }
  // gut: so viele Vorgaben sind in Ordnung, dann wird nicht weitergesucht (hält schwache Handys flott)
  const KAKURO = { leicht: { g: 4, s: 2, gut: 0 }, mittel: { g: 5, s: 3, gut: 1 }, schwer: { g: 7, s: 9, gut: 4 } };
  function kakuro(r, stufe) {
    const { g, s, gut } = KAKURO[stufe];
    let best = null;
    for (let t = 0; t < 12 && !(best && best.feste.size <= gut); t++) {
      const { weiss, reihen } = kakuroMuster(r, g, s), l = new Map();
      const fuelle = i => {
        while (i < g * g && !weiss[i]) i++;
        if (i >= g * g) return true;
        for (const d of misch(r, [1, 2, 3, 4, 5, 6, 7, 8, 9])) {
          if (reihen.some(x => x.ids.includes(i) && x.ids.some(j => l.get(j) === d))) continue;
          l.set(i, d); if (fuelle(i + 1)) return true; l.delete(i);
        }
        return false;
      };
      if (!fuelle(0)) continue;
      const summen = () => { for (const x of reihen) x.summe = x.ids.reduce((a, i) => a + l.get(i), 0); };
      summen();
      // Mehrdeutig? Erst strittige Felder umtauschen, dann notfalls welche vorgeben, bis nur eine Lösung bleibt.
      for (let k = 0; k < 30; k++) {
        const { lsg } = kakuroLoese(reihen, new Map());
        if (lsg.length < 2) break;
        const i = pick(r, [...l.keys()].filter(i => lsg[0].get(i) !== lsg[1].get(i)));
        const frei = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter(d => !reihen.some(x => x.ids.includes(i) && x.ids.some(j => l.get(j) === d)));
        if (frei.length) { l.set(i, pick(r, frei)); summen(); }
      }
      const feste = new Map();
      for (;;) {
        const { lsg, abbruch } = kakuroLoese(reihen, feste);
        if (lsg.length < 2 && !abbruch) break;
        const frei = [...l.keys()].filter(i => !feste.has(i) && (abbruch || lsg[0].get(i) !== lsg[1].get(i)));
        const i = pick(r, frei); feste.set(i, l.get(i));
      }
      if (!best || feste.size < best.feste.size) best = { g, reihen, feste, l };
    }
    return best;
  }

  // ---------- Zielzahl ----------
  function zielzahl(r, stufe) {
    const [gross, klein, schritte, lo, hi] = { leicht: [0, 5, 3, 20, 99], mittel: [1, 5, 4, 100, 500], schwer: [2, 4, 5, 200, 999] }[stufe];
    for (;;) {
      const karten = [...misch(r, [25, 50, 75, 100]).slice(0, gross), ...misch(r, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, klein)];
      const folge = misch(r, karten).slice(0, schritte + 1), weg = [];
      let v = folge[0];
      for (const k of folge.slice(1)) {
        const op = pick(r, ['+', '−', '×', '÷'].filter(o => {
          const e = wende(Math.max(v, k), o, Math.min(v, k));
          return Number.isInteger(e) && e > 0 && e <= 2000 && !((o === '×' || o === '÷') && Math.min(v, k) === 1);
        }));
        const a = Math.max(v, k), b = Math.min(v, k); v = wende(a, op, b);
        weg.push(`${a} ${op} ${b} = ${v}`);
      }
      if (v >= lo && v <= hi && !karten.includes(v)) return { karten, ziel: v, weg };
    }
  }

  // ---------- Zahlenmauer ----------
  // Reihe 0 ist unten. mauerIds liefert [links unten, rechts unten, oben].
  const mauerIds = n => {
    const start = [0]; for (let y = 0; y < n; y++) start.push(start[y] + n - y);
    const t = []; for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1 - y; x++) t.push([start[y] + x, start[y] + x + 1, start[y + 1] + x]);
    return t;
  };
  function mauerLoese(n, gegeben) {
    const w = new Map(gegeben), t = mauerIds(n);
    for (let neu = true; neu;) {
      neu = false;
      for (const [a, b, c] of t) {
        const f = [a, b, c].filter(i => !w.has(i));
        if (f.length !== 1) continue;
        w.set(f[0], f[0] === c ? w.get(a) + w.get(b) : w.get(c) - w.get(f[0] === a ? b : a)); neu = true;
      }
    }
    return w;
  }
  function mauer(r, stufe) {
    const [n, max, extra] = { leicht: [4, 9, 1], mittel: [5, 15, 0], schwer: [6, 25, 0] }[stufe];
    const l = mauerLoese(n, Array.from({ length: n }, (_, i) => [i, int(r, 1, max)]));
    const gegeben = new Map(l);
    for (const i of misch(r, [...l.keys()])) {
      if (gegeben.size <= n + extra) break;
      gegeben.delete(i);
      if (mauerLoese(n, gegeben).size < l.size) gegeben.set(i, l.get(i));
    }
    return { n, l, gegeben };
  }

  // ---------- Gedächtnis ----------
  function kette(r, stufe, n) {
    const erlaubt = { leicht: ['+', '−'], mittel: ['+', '−', '×'], schwer: ['+', '−', '×', '÷'] }[stufe];
    const start = int(r, 3, 15), schritte = []; let v = start;
    while (schritte.length < n) {
      const op = pick(r, erlaubt), z = op === '×' || op === '÷' ? int(r, 2, 4) : int(r, 2, stufe === 'leicht' ? 9 : 19), e = wende(v, op, z);
      if (Number.isInteger(e) && e >= 1 && e <= 150) { schritte.push(`${op} ${z}`); v = e; }
    }
    return { start, schritte, l: v };
  }
  function spanne(r, n) {
    const a = [];
    while (a.length < n) { const d = int(r, 0, 9); if (d !== a.at(-1)) a.push(d); }
    return a;
  }
  function jagd(r, stufe) {
    const g = stufe === 'leicht' ? 4 : 5;
    const text = v => {
      if (stufe !== 'schwer') return String(v);
      const op = pick(r, ['+', '−', '×', '÷'].filter(o => (o !== '+' || v > 1) && (o !== '×' || [2, 3, 4, 5].some(k => v % k === 0 && v > k))));
      if (op === '+') { const a = int(r, 1, v - 1); return `${a}+${v - a}`; }
      if (op === '−') { const b = int(r, 1, 12); return `${v + b}−${b}`; }
      if (op === '×') { const k = pick(r, [2, 3, 4, 5].filter(k => v % k === 0 && v > k)); return `${k}×${v / k}`; }
      const k = int(r, 2, 4); return `${v * k}÷${k}`;
    };
    return { g, felder: misch(r, Array.from({ length: g * g }, (_, i) => i + 1)).map(v => ({ v, text: text(v) })) };
  }

  // ---------- Tagestraining ----------
  const tag = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const tagesprogramm = (datum, gruppen) => { const r = rng(hash(datum)); return gruppen.map(g => pick(r, g)); };
  // Tage in Folge bis heute; ein noch offenes Heute bricht die Serie nicht
  function serie(tage, heute) {
    const s = new Set(tage), d = new Date(heute + 'T12:00'); let n = 0;
    if (!s.has(tag(d))) d.setDate(d.getDate() - 1);
    while (s.has(tag(d))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }

  return { rng, hash, int, pick, misch, wende, rechne, gilt, BEREICHE, PAARE, faktKey, aufgabe, schwachAufgabe, merke, schaetz, schaetzPunkte, zeichen, zeichenOk, folge,
    kreuz, kreuzLoesungen, kakuro, kakuroLoese, kombis, zielzahl, mauer, mauerIds, mauerLoese, kette, spanne, jagd, tag, tagesprogramm, serie };
})();
if (typeof module !== 'undefined') module.exports = E;
