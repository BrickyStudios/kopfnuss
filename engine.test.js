const test = require('node:test'), assert = require('node:assert/strict'), E = require('./engine.js');
const STUFEN = ['leicht', 'mittel', 'schwer'], N = 200;
const je = (f, n = N) => { for (const s of STUFEN) for (let i = 0; i < n; i++) f(E.rng(i * 7 + 1), s, i); };
const werte = t => { const m = t.match(/^(\d+) (.) (\d+)$/); return E.wende(+m[1], m[2], +m[3]); };

test('Punkt vor Strich', () => {
  assert.equal(E.rechne([2, 3, 4], ['+', '×']), 14);
  assert.equal(E.rechne([8, 4, 2, 5], ['÷', '×', '−']), -1);
});
test('Sprint: Text und Lösung passen', () => {
  je((r, s) => { const a = E.aufgabe(r, E.BEREICHE[s], ['+', '−', '×', '÷']); assert.equal(werte(a.text), a.l, a.text); });
});
test('Schwachstellen: langsame Paare kommen öfter', () => {
  const f = {}; for (const [a, b] of E.PAARE) f[E.faktKey(a, b)] = { ms: 900, n: 3 };
  f['7x8'] = { ms: 9000, n: 3 };
  const r = E.rng(5); let n = 0;
  for (let i = 0; i < 1000; i++) if (E.schwachAufgabe(r, f, ['×']).fakt === '7x8') n++;
  assert.ok(n > 400, `nur ${n}`);
});
test('Schätzen: Ergebnis positiv, Punkte fallen mit dem Abstand', () => {
  je((r, s) => { const a = E.schaetz(r, s); assert.ok(a.l > 0 && Number.isFinite(a.l), a.text); });
  assert.deepEqual([100, 110, 130].map(x => E.schaetzPunkte(x, 100)), [100, 60, 0]);
});
test('Rechenzeichen und Folgen', () => {
  je((r, s) => {
    const a = E.zeichen(r, s); assert.ok(E.zeichenOk(a, a.ops));
    const f = E.folge(r, s); assert.ok(f.zeige.length >= 5 && [...f.zeige, f.l].every(v => Number.isInteger(v) && v >= 0), f.zeige + ' / ' + f.regel);
  });
});
test('Kreuzzahlen: jede Gleichung stimmt, genau eine Lösung', () => {
  je((r, s) => {
    const k = E.kreuz(r, s), l = new Map(), offen = [];
    k.zellen.forEach((z, i) => { if (z?.l != null) { l.set(i, z.l); if (!z.fest) offen.push(i); } });
    for (const g of k.gl) assert.ok(E.gilt(l.get(g.ids[0]), g.op, l.get(g.ids[1]), l.get(g.ids[2])));
    assert.equal(E.kreuzLoesungen(l, k.gl, offen), 1);
    assert.equal(k.vorrat.length, offen.length);
    assert.ok(offen.length >= 4);
  });
});
test('Kakuro: genau eine Lösung, wenige Vorgaben', () => {
  const vor = { leicht: 0, mittel: 0, schwer: 0 };
  je((r, s) => {
    const k = E.kakuro(r, s), { lsg, abbruch } = E.kakuroLoese(k.reihen, k.feste);
    assert.ok(!abbruch); assert.equal(lsg.length, 1);
    for (const [i, d] of lsg[0]) assert.equal(d, k.l.get(i));
    vor[s] += k.feste.size / 60;
  }, 60);
  console.log('Kakuro, Vorgaben im Schnitt:', vor);
});
test('Zielzahl: der Lösungsweg trifft das Ziel mit vorhandenen Karten', () => {
  je((r, s) => {
    const z = E.zielzahl(r, s); let pool = [...z.karten];
    for (const w of z.weg) {
      const [a, op, b, , e] = w.split(' ');
      for (const x of [a, b]) { const i = pool.indexOf(+x); assert.ok(i >= 0, w); pool.splice(i, 1); }
      assert.equal(E.wende(+a, op, +b), +e); pool.push(+e);
    }
    assert.ok(pool.includes(z.ziel));
  });
});
test('Zahlenmauer: aus den Vorgaben folgt alles', () => {
  je((r, s) => { const m = E.mauer(r, s); assert.deepEqual([...E.mauerLoese(m.n, m.gegeben)].sort(), [...m.l].sort()); assert.ok(m.gegeben.size < m.l.size); });
});
test('Gedächtnis: Kette rechnet richtig, Jagd hat jede Zahl einmal', () => {
  je((r, s, i) => {
    const k = E.kette(r, s, 3 + i % 8);
    assert.equal(k.schritte.reduce((v, t) => { const [op, z] = t.split(' '); return E.wende(v, op, +z); }, k.start), k.l);
    const j = E.jagd(r, s);
    for (const f of j.felder) { const m = f.text.match(/^(\d+)(?:(\D)(\d+))?$/); assert.equal(m[2] ? E.wende(+m[1], m[2], +m[3]) : +m[1], f.v); }
    assert.equal(new Set(j.felder.map(f => f.v)).size, j.g ** 2);
  });
});
test('Tag, Serie, Programm', () => {
  assert.equal(E.serie(['2026-12-12', '2026-12-13'], '2026-12-14'), 2);
  assert.equal(E.serie(['2026-12-12', '2026-12-14'], '2026-12-14'), 1);
  assert.equal(E.serie(['2026-02-28', '2026-03-01'], '2026-03-01'), 2);
  assert.equal(E.serie([], '2026-12-14'), 0);
  assert.deepEqual(E.tagesprogramm('2026-12-14', [['a', 'b'], ['c', 'd']]), E.tagesprogramm('2026-12-14', [['a', 'b'], ['c', 'd']]));
});
test('Rätsel entstehen in unter einer Sekunde', () => {
  for (const f of ['kreuz', 'kakuro', 'mauer', 'zielzahl']) for (const s of STUFEN) {
    let max = 0, sum = 0;
    for (let i = 0; i < 60; i++) { const t = performance.now(); E[f](E.rng(i + 999), s); const d = performance.now() - t; sum += d; max = Math.max(max, d); }
    console.log(f, s, `Schnitt ${(sum / 60).toFixed(1)} ms, längstens ${max.toFixed(0)} ms`);
    assert.ok(max < 1000);
  }
});
