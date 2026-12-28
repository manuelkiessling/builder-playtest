# Kurven auf der Straße und in der Luft

[GT](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=road) · [Trail](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=trail) · [Kestrel](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=air) · [Dart](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=dart)

**Zum Ausprobieren** im Cockpit mit E einsteigen. Beim GT mit W bis etwa 50 km/h beschleunigen und D halten. Vergleiche die Kurve unter Vollgas mit der Kurve beim Gaswegnehmen. Im Flug W halten und ab 5 m Höhe D oder A dazunehmen. C wechselt die Kamera. Mit Umschalt + M öffnest du die große Karte, mit Home setzt du den Versuch zurück.

Die türkise Spur zeigt den zurückgelegten Weg des Schwerpunkts. Die gestrichelte Vorschau rechnet mit gleichbleibendem Tempo und gleichbleibender Drehrate der Bewegungsrichtung. Sie reicht am Boden vier Sekunden und in der Luft zehn Sekunden voraus, höchstens einen Halbkreis. Orange warnt vor dem Kartenrand. Änderungen am Gas, Bodenkontakt, Hindernisse und Böen werden dabei nicht vorausgesagt. **R** ist der geglättete Radius über Grund. **g** misst die Querbeschleunigung in der horizontalen Ebene. Die Anzeige ist kein Lastvielfaches am Pilotensitz.

## Messreihe

`npm run check:handling` prüft 28 Manöver. `HZ=12 REPORT=messung.json npm run check:handling` prüft zusätzlich das Verhalten bei seltenen Eingaben und speichert Messwerte. Standard sind 60 Eingaben pro Sekunde mit je vier Physikschritten. Die Versuche arbeiten ausschließlich über die Cockpit-Eingänge. [Versuchsablauf](tools/handling.mjs) und [Messung](src/core/track.js) sind von der Darstellung getrennt.

Die Messung integriert die Winkeländerung zwischen aufeinanderfolgenden Geschwindigkeitsvektoren, auch beim Übergang von +180° zu −180°. Der mittlere Radius ist Weglänge geteilt durch Kursänderung in Radiant. Ein Dreher auf der Stelle zählt dadurch nicht als geflogene oder gefahrene Runde. Die folgenden Werte gelten für Rechtskurven bei 60 Hz. Die Gegenrichtung wird ebenfalls geprüft.

### Autos auf ebener, trockener Fläche

| Manöver | GT vorher | GT jetzt | Trail vorher | Trail jetzt |
| --- | ---: | ---: | ---: | ---: |
| 12 km/h, voller Einschlag | 3,94 m | 4,00 m | 2,74 m | 2,76 m |
| 50 km/h, voller Einschlag | 26,99 m | 22,26 m | 24,88 m | 19,81 m |
| 80 km/h, 25 % des Lenkeinschlags | 54,59 m | 46,95 m | 53,50 m | 46,40 m |
| Ab 50 km/h weiter Vollgas, voller Einschlag | 70,68 m | 52,89 m | 35,94 m | 31,41 m |

Vergleich mit [0bd59d5](https://github.com/manuelkiessling/builder-playtest/tree/0bd59d5). Bei konstantem Tempo dosiert ein Testfahrer den Gashebel. Nach drei Sekunden messen wir eine Sekunde lang. Bei 80 km/h würde voller Lenkeinschlag den Trail so stark abbremsen, dass der Geschwindigkeitsvergleich verfälscht wäre. Beim Vollgasversuch messen wir von 1,25 bis 1,50 s nach dem Einlenken. In diesem Fenster erreicht der GT jetzt rund 70 km/h, der Trail 61 km/h.

Ein Plausibilitätsmaß ist die Querbeschleunigung v²/R. Bei 1 g ergeben 50 km/h rund 19,7 m Radius, 80 km/h schon 50,3 m. Für zügige stationäre Kurven gelten 0,85 bis 1,25 g als Testziel. Beim Rangieren liefert der Radstand geteilt durch den Tangens des Lenkwinkels den idealen Radius an der Hinterachse. Der Schwerpunkt liegt davor und beschreibt einen etwas größeren Kreis.

Die Längs- und Seitenkräfte wachsen mit Radlast und relativem Schlupf. Sie teilen sich je Reifen die Grenze μ × Radlast × Bodenfaktor. Die linearen Steifigkeiten sind auf 18 für Längsschlupf und 14 für den Tangens des Schräglaufwinkels normiert. Eine Bezugsgeschwindigkeit von mindestens 0,7 m/s hält den Übergang in den Stand stabil. **Wheel → All adjustments → Tire grip** stellt μ zwischen 0,55 und 1,35 ein, der Standard ist 1,18. Die Zusatzdämpfung um die Hochachse am Boden wurde gesenkt. Beim GT ist die Achsübersetzung von 1,8 auf 1,6 verlängert. Der Sprint auf 100 km/h dauert jetzt 5,57 statt 5,17 Sekunden. Der maximale Lenkwinkel bleibt unabhängig vom Tempo.

### Flugzeuge im Küstengebiet

| Manöver | Kestrel, Radius / Zeit | Dart, Radius / Zeit |
| --- | ---: | ---: |
| Vollschub, ab 5 m Höhe einlenken | 130 m / 26,0 s | 182 m / 26,4 s |
| Vollschub, nach 20 s einlenken | 131 m / 26,5 s | 185 m / 27,4 s |
| Mit Höhenkorrektur durch Testpilot | 171 m / 32,3 s | 206 m / 36,4 s |

Alle Werte beziehen sich auf 360° Kursänderung über Grund. Die horizontale Endposition kann vom Startpunkt abweichen. Bei Vollschub gewinnen die Vorlagen während der Runde rund 220 bis 275 m Höhe. Für den dritten Versuch reduziert der Testpilot bei 50 m Höhe den Schub, stabilisiert vier Sekunden lang und leitet die Kurve über zwei Sekunden ein. Er korrigiert Schub und Höhenruder mit Höhenfehler und Steigrate. Die maximale Abweichung von der Höhe beim Einlenken liegt bei 60 Hz in beiden Richtungen unter 4,3 m. Das ist ein Test der Steuerbarkeit. Die Spielvorlagen haben keinen automatischen Höhenhalter.

Im koordinierten Horizontalflug gilt näherungsweise v²/R = g × tan(Schräglage). Nach acht Sekunden vergleichen wir die tatsächliche Querbeschleunigung mit dieser Referenz. Bei den höhenkorrigierten Manövern liegt das mittlere Verhältnis bei 0,83 bis 0,87. Der Prüfbereich von 0,75 bis 1,25 lässt Abweichungen durch Ruderkräfte, Schiebeflug und Reststeigung zu. Weitere Kriterien sind 80 m Mindestabstand des Schwerpunkts zur Grenze, maximal 62° Schräglage, unter 6 m Höhenabweichung beim geregelten Flug und ein vollständiger Kreis ohne Kollision.

Die lokalen Drehgeschwindigkeiten an Flügel und Leitwerk berücksichtigen die Lage im Raum. Bei Schräglage wirkt auch das Nickmoment auf die Kursänderung der Nase. Kestrel hat mehr Querruderausschlag. Dart hat größere Flügel, mehr Einstellwinkel, geänderte Ruder und etwas weniger Schub. Das erzwungene Nullsetzen der Steiggeschwindigkeit an der 160-m-Grenze entfällt. Die Karte misst 6.400 × 7.680 m.

### Sinkflug und Landung

`node --test test/approach.test.js` prüft beide Flugzeuge in der Spielwelt über die Cockpit-Eingänge bei 30 Hz. Für den ersten Versuch startet das Flugzeug mit W und der Pilot drückt nach 20 Sekunden den Knüppel vier Sekunden ganz vor. Der Test prüft Sinkrate, tatsächlichen Höhenverlust ab dem höchsten Punkt und das Abfangen nach dem Loslassen. Für die Landung startet ein eigener Versuch mit Vollschub. Bei 120 m nimmt der Pilot den Schub zurück und drückt den Knüppel halb nach vorne. Bei 6 m lässt er los und nach dem Aufsetzen bremst er.

| Messung | Kestrel | Dart |
| --- | ---: | ---: |
| Höhenruderausschlag vorher → jetzt | ±12° → ±20° | ±10° → ±22° |
| Vertikalgeschwindigkeit nach 4 s bei Vollschub, vorher → jetzt | +2,3 → −7,6 m/s | +6,2 → −6,2 m/s |
| Sinkrate im letzten Bild vor Bodenkontakt | 0,84 m/s | 0,60 m/s |
| Aufsetzpunkt ab Start | 1.751 m | 1.930 m |
| Seitlicher Abstand zur Mittellinie beim Aufsetzen | 0,55 m | 0,70 m |

Der um 16 mm nach links versetzte Sitz gleicht das einseitige Bugfahrwerk aus. Der Test erlaubt maximal 2 m Abstand von der Mittellinie beim Aufsetzen und Ausrollen, keine erneute Bodenablösung und weniger als 1,5 m/s Sinkgeschwindigkeit unmittelbar vor Bodenkontakt. Die physikalische Reaktion folgt aus der Montage und den einstellbaren Ausschlägen. Die Flughöhen im Test sind Eingaben des Testpiloten.

Die Prüfbereiche sind Entwicklungsziele. Es fehlt eine Kalibrierung anhand realer Fahrzeugdaten und subjektiver Vergleichsfahrten. Das Modell vereinfacht unter anderem Reifensättigung, Aufhängung, Kreiseleffekte, Luftdichte und Fluglage. Die Lage bleibt gedämpft und begrenzt.
