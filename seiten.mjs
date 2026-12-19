// Texte der Webseite: eine Seite je Suchthema. start ist die Ansicht, mit der die App dort öffnet.
import { createRequire } from 'node:module';
const { kombis } = createRequire(import.meta.url)('./engine.js');

const tabelle = (kopf, zeilen) => `<table class="tabelle"><tr>${kopf.map(t => `<th>${t}</th>`).join('')}</tr>${zeilen.map(z => `<tr>${z.map(t => `<td>${t}</td>`).join('')}</tr>`).join('')}</table>`;
const eindeutig = [2, 3, 4, 5].map(n => [`${n} Felder`, Array.from({ length: 46 }, (_, s) => [s, kombis(n, s)]).filter(x => x[1].length === 1).map(([s, k]) => `<b>${s}</b> = ${k[0].join('+')}`).join('<br>')]);

export const SEITEN = [
  {
    pfad: '', start: '#/', name: 'Alle Spiele', h1: 'Jeden Tag ein paar Minuten Kopfrechnen',
    titel: 'Kopfrechnen üben: 11 kostenlose Spiele | Kopfnuss',
    beschreibung: 'Kopfrechnen üben ohne Anmeldung und ohne Werbung: Sprint gegen die Uhr, Zahlenkreuzworträtsel, Kakuro, Zahlenmauern und ein IQ-Test zum Üben.',
    einleitung: 'Elf Spiele mit Zahlen, vom Sprint gegen die Uhr bis zum Kreuzworträtsel aus Rechnungen, dazu ein IQ-Training mit Test. Kostenlos, ohne Konto und ohne Werbung.',
    html: `
<section><h2>Kopfrechnen üben: womit anfangen?</h2>
<p>Das Tagestraining wählt jeden Tag drei Spiele aus, eins für Tempo, ein Rätsel und eins für die Konzentration. Zusammen dauert das vier bis zehn Minuten.</p>
<p>Wer nur rechnen will, nimmt den <a href="zetamac/">Sprint</a>: zwei Minuten lang so viele Aufgaben wie möglich. Die Stufe „Leicht“ bleibt bei Plus und Minus bis 40 und dem Einmaleins bis 10.</p></section>
<section><h2>Spiele mit eigener Anleitung</h2>
<ul><li><a href="zahlenkreuzwortraetsel/">Zahlenkreuzworträtsel</a>: Rechnungen, die sich kreuzen</li><li><a href="kakuro/">Kakuro</a>: Summen aus den Ziffern 1 bis 9</li><li><a href="zahlenmauern/">Zahlenmauern</a>: zwei Steine ergeben den darüber</li><li><a href="zahlenfolgen/">Zahlenfolgen</a>: die Regel finden</li><li><a href="schulte-tabelle/">Schulte-Tabelle</a>: Zahlen der Reihe nach antippen</li><li><a href="einmaleins/">Einmaleins</a>: messen, welche Aufgaben dich bremsen</li></ul></section>
<section><h2>Drei Rechenwege, die im Sprint Zeit sparen</h2>
<p><b>Von links rechnen.</b> Bei 47 + 38 erst die Zehner, 47 + 30 = 77, dann die Einer, 77 + 8 = 85. Du musst dir nur eine Zahl merken.</p>
<p><b>Über die runde Zahl gehen.</b> 83 − 29 ist 83 − 30 + 1, also 54. 19 × 7 ist 20 × 7 − 7, also 133.</p>
<p><b>Faktoren zerlegen.</b> 6 × 98 ist 6 × 100 − 12, also 588. 14 × 15 ist 7 × 30, also 210.</p></section>
<section><h2>IQ-Test üben</h2>
<p>Das IQ-Training hat drei Aufgabenarten, wie sie in IQ-Tests und Einstellungstests vorkommen: <b>Matrizen</b> (welche Figur fehlt unten rechts?), <b>Was passt nicht?</b> und <b>Drehen</b> (welche Figur ist dieselbe, nur gedreht?). Nach jeder Antwort steht da, welche Regel gilt.</p>
<p>Der IQ-Test mischt sie mit Zahlenfolgen: 12 Aufgaben in 10 Minuten oder 24 in 20 Minuten. Am Ende stehen eine grobe IQ-Schätzung und die Lösungen. Kopfnuss ist an keiner Vergleichsgruppe geeicht, der Wert ersetzt keinen Test beim Psychologen.</p></section>
<section><h2>Macht Kopfrechnen schlauer?</h2>
<p>Wer Kopfrechnen übt, wird im Kopfrechnen besser. Dass Gehirntraining darüber hinaus allgemein klüger macht, ließ sich in großen Auswertungen kaum zeigen (<a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4968033/">Melby-Lervåg u. a. 2016</a>, <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5724589/">Sala und Gobet 2017</a>). Die Spiele zeigen darum gemessene Zeiten und Punkte. Eine IQ-Schätzung gibt es nur im IQ-Test.</p></section>
<section><h2>Was mit deinen Ergebnissen passiert</h2>
<p>Verlauf und Einmaleins-Karte liegen im Speicher deines Browsers und werden nirgendwohin geschickt. Wenn du die Browserdaten löschst, sind sie weg. Die Seite liegt bei GitHub Pages, GitHub sieht beim Aufruf wie jeder Server deine IP-Adresse.</p>
<p>Für Android gibt es Kopfnuss auch als <a href="https://github.com/BrickyStudios/kopfnuss/releases/latest/download/Kopfnuss.apk">App zum Herunterladen</a>. Sie läuft offline und holt neue Versionen selbst bei GitHub ab. Deine Ergebnisse schickt sie nirgendwohin.</p></section>`,
  },
  {
    pfad: 'zahlenkreuzwortraetsel', start: '#/spiel/kreuz', bild: 'Kleines Zahlenkreuzworträtsel mit sechs Rechnungen, ein Feld ist noch leer', name: 'Zahlenkreuzworträtsel', h1: 'Zahlenkreuzworträtsel',
    titel: 'Zahlenkreuzworträtsel online lösen, kostenlos | Kopfnuss',
    beschreibung: 'Zahlenkreuzworträtsel aus Plus, Minus, Mal und Geteilt. Beliebig viele Rätsel in drei Stufen, jedes mit genau einer Lösung. Ohne Anmeldung.',
    einleitung: 'Ein Kreuzworträtsel aus Rechnungen. Verteil die Zahlen so, dass jede Zeile und jede Spalte stimmt.',
    html: `
<section><h2>So geht das Zahlenkreuzworträtsel</h2>
<p>Im Gitter stehen Rechnungen waagerecht und senkrecht. Wo sich zwei kreuzen, gehört die Zahl zu beiden. Die fehlenden Zahlen liegen als Karten unter dem Gitter, und jede Karte wird genau einmal gebraucht.</p>
<p>Im Bild oben fehlt noch eine Zahl. Senkrecht steht 12 − ? = 5, also gehört dort eine 7 hin.</p></section>
<section><h2>Wie du anfängst</h2>
<ol><li>Such eine Rechnung mit nur einer Lücke. Ihre Zahl steht fest.</li><li>Die neue Zahl gehört meistens auch zu einer zweiten Rechnung. Schau dort als Nächstes.</li><li>Kommst du nicht weiter, nimm eine Rechnung mit × oder ÷. Von den Karten passen dort nur wenige.</li><li>Große Karten passen oft nur in ein Ergebnisfeld bei + und × oder ganz nach vorn bei − und ÷.</li></ol></section>
<section><h2>Die drei Stufen</h2>
${tabelle(['Stufe', 'Rätsel'], [['Leicht', '5 Rechnungen mit + und −, Zahlen bis 20'], ['Mittel', '8 Rechnungen mit +, − und ×, Zahlen bis 60'], ['Schwer', '12 Rechnungen mit allen vier Rechenarten, Zahlen bis 100']])}
<p>Die Rätsel entstehen auf deinem Gerät. Bevor du eines siehst, prüft ein Löser, dass es genau eine Lösung hat. Raten musst du also nie.</p></section>
<section><h2>Unterschied zu Kakuro</h2>
<p>Beim <a href="../kakuro/">Kakuro</a> gibt es nur Summen und nur die Ziffern 1 bis 9. Im Zahlenkreuzworträtsel, auf Englisch Cross Math oder Math Crossword, kommen alle Rechenarten und größere Zahlen vor.</p></section>`,
  },
  {
    pfad: 'kakuro', start: '#/spiel/kakuro', bild: 'Kleines Kakuro, vier Ziffern stehen schon, drei Felder sind leer', name: 'Kakuro', h1: 'Kakuro',
    titel: 'Kakuro online spielen: Regeln und Kombinationen | Kopfnuss',
    beschreibung: 'Kakuro kostenlos online spielen, ohne Anmeldung. Drei Größen, jedes Rätsel mit genau einer Lösung. Dazu Regeln und die Tabelle der eindeutigen Summen.',
    einleitung: 'Die Ziffern 1 bis 9 ergeben zusammen die Summe am Rand. In einer Summe kommt keine Ziffer doppelt vor.',
    html: `
<section><h2>Kakuro-Regeln</h2>
<p>In jedes helle Feld kommt eine Ziffer von 1 bis 9. Die dunklen Felder geben Summen vor: Die Zahl oben rechts gilt für die Zeile rechts daneben, die Zahl unten links für die Spalte darunter. Innerhalb einer Summe darf jede Ziffer nur einmal vorkommen.</p>
<p>Im Bild oben braucht die mittlere Zeile 9. Da stehen schon 3 und 5, also fehlt die 1. Für die Spalte mit der 3 bleibt darunter die 2, denn 1 + 2 ist der einzige Weg.</p></section>
<section><h2>Summen mit nur einer Möglichkeit</h2>
<p>Manche Summen lassen sich nur auf eine Art bilden. Wer sie kennt, findet leichter einen Anfang. Hier stehen sie für zwei bis fünf Felder:</p>
${tabelle(['Felder', 'Summe und Ziffern'], eindeutig)}</section>
<section><h2>Wie du ein Kakuro löst</h2>
<ol><li>Such zuerst Summen aus der Tabelle. Die Ziffern stehen fest, nur die Reihenfolge fehlt.</li><li>Schau auf die Kreuzung zweier Summen. Dort passt nur eine Ziffer, die in beiden vorkommen darf. Trifft eine 4 aus zwei Feldern (1 + 3) auf eine 3 aus zwei Feldern (1 + 2), steht auf der Kreuzung die 1.</li><li>Fehlt in einer Summe nur noch ein Feld, rechne es aus.</li></ol>
<p>Unter dem Gitter zeigt Kopfnuss für das gewählte Feld, welche Zerlegungen der Zeile und der Spalte möglich sind.</p></section>
<section><h2>Die drei Größen</h2>
${tabelle(['Stufe', 'Gitter'], [['Leicht', '4 × 4 Felder'], ['Mittel', '5 × 5 Felder'], ['Schwer', '7 × 7 Felder']])}
<p>Jedes Rätsel hat genau eine Lösung. Wo die Summen allein nicht reichen, stehen ein paar Ziffern schon da.</p></section>`,
  },
  {
    pfad: 'zahlenmauern', start: '#/spiel/mauer', bild: 'Zahlenmauer mit vier Reihen, unten 3, 5, 2 und 4, oben 28, ein Stein ist leer', name: 'Zahlenmauern', h1: 'Zahlenmauern',
    titel: 'Zahlenmauern online lösen: Rechenmauer mit Trick | Kopfnuss',
    beschreibung: 'Zahlenmauern online rechnen, kostenlos und ohne Anmeldung: Rechenmauern mit 4, 5 oder 6 Reihen. Mit Erklärung und Trick für Lücken in der Mitte.',
    einleitung: 'Jeder Stein ist die Summe der zwei Steine darunter. Füll die Lücken.',
    html: `
<section><h2>So funktioniert eine Zahlenmauer</h2>
<p>Auf zwei benachbarten Steinen liegt immer ein dritter. Er trägt ihre Summe. Nach oben rechnest du also plus, nach unten minus.</p>
<p>Im Bild oben fehlt ein Stein. Von unten gerechnet ist er 7 + 6 = 13. Von oben gerechnet ist er 28 − 15, das ergibt auch 13.</p></section>
<section><h2>Trick: die Lücke in der Mitte</h2>
<p>Manchmal kennst du die Spitze und die beiden äußeren Steine unten, aber nicht den mittleren. Bei drei Reihen zählt der mittlere Stein doppelt, weil er in beiden Steinen darüber steckt:</p>
<p><b>Spitze = links + 2 × Mitte + rechts</b></p>
<p>Steht oben 20 und unten 3 und 7, dann ist 2 × Mitte = 20 − 3 − 7 = 10. In der Mitte liegt die 5. Auf Arbeitsblättern kommt das oft vor. In Kopfnuss geht es auch ohne den Trick.</p></section>
<section><h2>Die drei Stufen</h2>
${tabelle(['Stufe', 'Mauer'], [['Leicht', '4 Reihen, unten Zahlen bis 9'], ['Mittel', '5 Reihen, unten Zahlen bis 15'], ['Schwer', '6 Reihen, unten Zahlen bis 25']])}
<p>Jede Mauer lässt sich Schritt für Schritt ausrechnen. Es gibt immer einen Stein, der sich aus zwei bekannten ergibt.</p></section>
<section><h2>Zahlenmauer, Rechenmauer, Zahlenpyramide</h2>
<p>Alle drei Wörter meinen dasselbe Rätsel. In der Grundschule übt man damit Plus und Minus. Mit sechs Reihen und dreistelligen Zahlen müssen auch Erwachsene nachdenken.</p></section>`,
  },
  {
    pfad: 'zahlenfolgen', start: '#/spiel/folge', bild: 'Rechenstäbe der Längen 2, 4, 6 und 8 untereinander, der nächste fehlt', name: 'Zahlenfolgen', h1: 'Zahlenfolgen üben',
    titel: 'Zahlenfolgen üben: Aufgaben mit Lösung und Regeln | Kopfnuss',
    beschreibung: 'Zahlenfolgen und Zahlenreihen online üben, kostenlos und mit Lösung. Die wichtigsten Regeln mit Beispielen und ein Weg, sie schnell zu erkennen.',
    einleitung: 'Finde die Regel und tipp die nächste Zahl.',
    html: `
<section><h2>Zahlenreihen erkennen: in dieser Reihenfolge prüfen</h2>
<ol><li><b>Abstände aufschreiben.</b> Sind sie gleich, ist es eine einfache Plus- oder Minusreihe.</li><li><b>Abstände der Abstände ansehen.</b> Wachsen sie gleichmäßig, geht das auch beim nächsten Schritt so weiter.</li><li><b>Teilen.</b> Verdoppeln oder verdreifachen sich die Zahlen ungefähr, steckt ein Mal darin, vielleicht mit einer kleinen Zahl dazu.</li><li><b>Jede zweite Zahl lesen.</b> Springt die Reihe auf und ab, sind es oft zwei Folgen im Wechsel.</li><li><b>Die beiden davor addieren.</b> Das ist die Regel der Fibonacci-Folge.</li></ol></section>
<section><h2>Typische Regeln mit Beispiel</h2>
${tabelle(['Folge', 'Regel'], [['4, 11, 18, 25, <b>32</b>', 'immer + 7'], ['3, 6, 12, 24, <b>48</b>', 'immer × 2'], ['5, 7, 11, 17, <b>25</b>', 'der Abstand wächst um 2'], ['10, 18, 15, 23, <b>20</b>', 'abwechselnd + 8 und − 3'], ['7, 12, 19, 28, <b>39</b>', 'Quadratzahlen + 3'], ['2, 5, 7, 12, <b>19</b>', 'Summe der beiden davor'], ['3, 7, 15, 31, <b>63</b>', '× 2, dann + 1'], ['4, 40, 9, 37, 14, <b>34</b>', 'zwei Folgen: + 5 und − 3']])}</section>
<section><h2>Wozu Zahlenfolgen üben?</h2>
<p>Solche Reihen kommen in vielen Einstellungstests vor, meist unter Zeitdruck. Hier hast du zwei Minuten und so viele Folgen, wie du schaffst. Kommst du bei einer nicht weiter, zeigt „Regel zeigen“ die Lösung und wie sie entsteht.</p></section>`,
  },
  {
    pfad: 'einmaleins', start: '#/karte', name: 'Einmaleins', h1: 'Einmaleins üben',
    titel: 'Einmaleins üben: zeigt dir deine langsamen Aufgaben | Kopfnuss',
    beschreibung: 'Einmaleins online üben, von 2 × 2 bis 12 × 12. Kopfnuss misst, wie lange du für jede Aufgabe brauchst, und übt die langsamen öfter. Kostenlos.',
    einleitung: 'Die Karte misst, wie lange du für jede Aufgabe von 2 × 2 bis 12 × 12 brauchst.',
    html: `
<section><h2>So übst du das Einmaleins mit Kopfnuss</h2>
<p>Zwischen 2 × 2 und 12 × 12 gibt es 66 verschiedene Aufgaben, wenn 3 × 7 und 7 × 3 als eine zählen. Die meisten kannst du vermutlich schon. Langsam machen dich ein paar wenige.</p>
<ol><li>Starte oben „Einmaleins messen“ und rechne eine oder zwei Runden.</li><li>Die Karte färbt jede Aufgabe nach deiner Zeit. Je kräftiger das Blau, desto länger hast du gebraucht.</li><li>Der Modus „Meine langsamen“ stellt dir genau diese Aufgaben öfter.</li></ol></section>
<section><h2>Merkhilfen für schwere Reihen</h2>
${tabelle(['Reihe', 'Rechenweg'], [['× 5', 'mal 10, dann halbieren: 5 × 8 = 80 ÷ 2 = 40'], ['× 9', 'mal 10, einmal abziehen: 9 × 7 = 70 − 7 = 63'], ['× 11', 'bis 9 die Ziffer doppelt: 11 × 6 = 66'], ['× 12', 'mal 10 und mal 2: 12 × 7 = 70 + 14 = 84'], ['× 4', 'zweimal verdoppeln: 4 × 12 = 24 × 2 = 48']])}
<p><b>Nachbarn einer Quadratzahl.</b> Liegen die Faktoren zwei auseinander, hilft die Zahl dazwischen: 6 × 8 = 7 × 7 − 1 = 48, und 7 × 9 = 8 × 8 − 1 = 63.</p></section>
<section><h2>Auch Geteilt gehört dazu</h2>
<p>56 ÷ 7 ist dieselbe Aufgabe wie 7 × 8, nur rückwärts. In der Karte zählt beides zusammen. Vor dem Start kannst du wählen, ob du Mal, Geteilt oder beides üben willst.</p></section>`,
  },
  {
    pfad: 'schulte-tabelle', start: '#/spiel/jagd', bild: 'Gitter mit gemischten Zahlen, 1 und 2 sind schon gefunden, 3 ist markiert', name: 'Schulte-Tabelle', h1: 'Schulte-Tabelle',
    titel: 'Schulte-Tabelle online: Zahlen von 1 bis 25 finden | Kopfnuss',
    beschreibung: 'Schulte-Tabelle (Schulte Table) kostenlos online: Zahlen von 1 bis 25 der Reihe nach antippen, mit Zeitmessung und Verlauf. Auch als Rechnung.',
    einleitung: 'Tipp die Zahlen der Reihe nach an, so schnell du kannst.',
    html: `
<section><h2>Was ist eine Schulte-Tabelle?</h2>
<p>Ein Quadrat mit gemischten Zahlen, meistens 5 × 5 Felder mit den Zahlen 1 bis 25. Du suchst sie der Reihe nach, und die Uhr läuft mit. In Kopfnuss heißt das Spiel Zahlenjagd.</p></section>
<section><h2>So wirst du schneller</h2>
<p>Schau auf die Mitte und versuch, das ganze Quadrat im Blick zu behalten, statt Zeile für Zeile zu lesen. Wer die 8 sucht, sieht dabei oft schon die 9 und spart sich den nächsten Suchweg.</p></section>
<section><h2>Drei Varianten</h2>
${tabelle(['Art', 'Aufgabe'], [['16 Felder', 'Zahlen von 1 bis 16, gut zum Aufwärmen'], ['25 Felder', 'die klassische Tabelle'], ['Als Rechnung', 'statt der 12 steht dort zum Beispiel 3×4 oder 20−8']])}
<p>Jede Runde mischt die Zahlen neu. Deine Zeiten landen im Verlauf, für jede Variante getrennt.</p></section>`,
  },
  {
    pfad: 'zetamac', start: '#/spiel/sprint', bild: 'Aufgabe 7 × 8 mit der Antwort 56, darüber die ablaufende Zeit', name: 'Zetamac auf Deutsch', h1: 'Kopfrechnen wie bei Zetamac',
    titel: 'Zetamac auf Deutsch: Kopfrechnen auf Zeit | Kopfnuss',
    beschreibung: 'Kopfrechnen auf Zeit mit den Zahlenbereichen von Zetamac, auf Deutsch und fürs Handy. Zeigt nach jeder Runde, welche Aufgaben dich aufgehalten haben.',
    einleitung: 'So viele Aufgaben wie möglich. Die nächste kommt, sobald dein Ergebnis stimmt.',
    html: `
<section><h2>Was gleich ist</h2>
<p>Zetamac ist der Spitzname für das Arithmetic Game auf arithmetic.zetamac.com: zwei Minuten, eine Aufgabe nach der anderen, jede richtige zählt einen Punkt. Die Art „Wie Zetamac“ nutzt dieselben Zahlenbereiche:</p>
${tabelle(['Rechenart', 'Zahlen'], [['Plus', '2 bis 100 und 2 bis 100'], ['Minus', 'Plusaufgaben rückwärts'], ['Mal', '2 bis 12 mal 2 bis 100'], ['Geteilt', 'Malaufgaben rückwärts']])}
<p>Enter brauchst du nicht. Sobald die richtige Zahl dasteht, kommt die nächste Aufgabe. Damit sind deine Punkte gut mit deinem Zetamac-Ergebnis vergleichbar.</p></section>
<section><h2>Was dazukommt</h2>
<ul><li>Nach jeder Runde siehst du die drei Aufgaben, an denen du am längsten gerechnet hast.</li><li>Die <a href="../einmaleins/">Einmaleins-Karte</a> sammelt deine Zeiten über alle Runden.</li><li>„Meine langsamen“ stellt die Aufgaben öfter, die dich bremsen.</li><li>Der Verlauf zeigt deine Ergebnisse als Kurve, getrennt nach Einstellung.</li><li>Am Handy gibt es eigene große Zifferntasten.</li></ul></section>
<section><h2>Eigene Zahlen</h2>
<p>Unter „Eigene Zahlen“ legst du die Bereiche für Plus und Mal selbst fest, zum Beispiel 11 bis 19 mal 11 bis 19 für das große Einmaleins. Eine Runde dauert 30 Sekunden bis 5 Minuten.</p>
<p>Kopfnuss ist ein eigenes Projekt und hat mit zetamac.com nichts zu tun.</p></section>`,
  },
];
