# Wirkt diese Szene fotografiert?

Eine einzelne Aufnahme kann die Illusion überzeugend widerlegen. Sie kann weder ihre Wirkung auf andere Menschen noch ihre Stabilität in Bewegung beweisen. Deshalb liegen technische Fehler, visuelle Befunde und Urteile von Testpersonen getrennt vor.

## Vergleich erzeugen

Im Projekt mit Node 22.12+ oder 24 und Chromium ausführen. Ohne installiertes Chromium zunächst `npx playwright install chromium` verwenden. Der Browserpfad lässt sich über `CHROMIUM` setzen.

```sh
npm ci
npm test
npm run visual -- visual-results/vorher
# Genau eine Hypothese umsetzen. Auflösung und Kameras beibehalten.
BASELINE=visual-results/vorher npm run visual -- visual-results/nachher
npm run visual -- visual-results/sonne side edge front grazing
```

Der lokale Vite-Test verwendet Chromium und die echten Werft-Adapter ohne HUD. Die Testseite bleibt außerhalb des Pages-Builds. Der Standard ist 1280 × 720, mit `WIDTH=896` entsteht die kompakte Prüfreihe. Gleiche Chromium-Version, gleiche GPU und gleiche Breite für Vergleiche verwenden. Die 3D-Renders können je nach Treiber abweichen. Ein exakter Pixelvergleich zwischen unterschiedlichen Geräten wäre unzuverlässig.

- [Szenen](tools/visual-scenes.js) fixieren Kameras, Aufbau, Kartendaten und Eingaben. Die Fahrt beginnt in einem neuen Spiel mit dem Leihaufbau und 120 Schritten zu 1/60 s. Die Sonnenvarianten verändern die Ausrichtung von Licht, Umgebung und Himmel gemeinsam.
- `report.json` enthält den Median der gewichteten RGB-Helligkeit, die Spanne vom 5. bis 95. Perzentil sowie die Anteile ganz dunkler und heller Pixel. Unter 12 Stufen Spanne oder über 10 Prozent am jeweiligen Endpunkt schlägt der Test an. Das sind Warnschwellen für diese Szenen. Auch Lade-, JavaScript- und Shaderfehler werden geprüft. Die Zahlen messen weder fotografische Qualität noch physikalische Leuchtdichten.
- `index.html` zeigt die Bilder. Mit Vergleichslauf werden A und B pro Ansicht zufällig angeordnet. Erst wählen, das stärkste Indiz benennen, dann auflösen. Beobachtungen lassen sich lokal als JSON speichern. Bilder können in voller Größe geöffnet werden. Vor dem Auflösen verraten die Dateinamen der Einzelbilder die Zuordnung.
- Die aufklappbaren Fotos sind Ausschnitte aus zwei unabhängigen echten HDR-Panoramen mit demselben Tonemapping. Sie zeigen andere Orte und Lichtverhältnisse. Besonders nützlich sind Übergänge von Asphalt zu Gras, Materialmaßstab, die Luft zwischen Vorder- und Hintergrund und die Form der Schatten. Für Rad, Sitz und Instrumente fehlen noch maßstäbliche Referenzaufnahmen unter derselben Beleuchtung.

## Wald und Küstenstraße

[Der Vergleich](https://manuelkiessling.github.io/builder-playtest/review/forest/) enthält fünf Paare bei 896 × 504. Mit `WIDTH=896 npm run visual -- visual-results/wald drive needles verge woodland cockpit` lässt sich die aktuelle Fassung nachstellen. Die drei Waldabstände beziehen sich auf die horizontale Entfernung zur selben Tanne. Besonders auf kahle Äste, Streifen in der Krone und den Horizont achten. Die Geometrie der Äste blendet über 16 m ein. Die Kronen und ihre Schatten bleiben bestehen. Die Bilder prüfen keine Framerate. Für Flimmern in Bewegung zusätzlich dieselbe Gruppe von der Straße aus anfahren, wenden und zurückfahren.

## Befunde der Iterationen

| Sicht | Auffälligkeit | Eingriff | Weiter prüfen |
| --- | --- | --- | --- |
| Rad | Reifen und Achse wirkten getrennt. | Verbindung aus der Nachbarschaft ableiten, Nabe und Muttern montieren, Auflage und Nahschatten korrigieren. | Der Reifen verformt sich unter Last nicht. |
| Gesamtaufbau | Gegenlicht ließ den Sitz im Dunst verschwinden. | Vier Sonnenstände vergleichen, Dunst in der Nähe zurücknehmen und mit stationären Leuchten die Montageseite aufhellen. | Die symmetrischen Rahmen und Armlehnen wirken noch gefertigt wie Spielzeug. |
| Nahansicht | Nahezu gleiche Schärfe bis zur Hallenwand. | Fokus am Orbit-Ziel und ein tiefenabhängiger Linsenfilter. Aktive Anschlüsse bleiben scharf. | Kanten vor unscharfem Hintergrund und kleine Schrauben prüfen. |
| Übersicht | Flacher Boden und gleichförmige Helligkeit. | Sonnenrichtung aus der HDR-Aufnahme ableiten, nasse Flächen spiegeln die Werkstatt. | Wiederkehrende Fassaden und saubere Bodenlinien fallen auf. |
| Fahrt | Die Richtung der Reflexe passte nicht zum Himmel. Vereinfachte Baumkronen verloren Nadeln. | Himmel, Sonne und Reflexionslicht koppeln. Dichtere Nahmodelle und daraus gerenderte Fernansichten. | Übergang zwischen den Detailstufen und Funkeln am Straßenrand in Bewegung prüfen. |
| Cockpit und Fußweg | Skalen, Hände, Gang und Sitzhaltung verlieren im Vergleich zu den Oberflächen. | Eigene Instrumentenoberflächen, Arbeitskleidung, Helm und getrennter Bewegungsadapter. | Animation, Griffkontakt und Materialvariation sind die stärksten verbleibenden Hinweise. |

## Abnahmerunde

Die erste Nennung pro Person ist wichtig. Fünf Sekunden ohne Erklärung zeigen, dann das auffälligste Indiz aufschreiben lassen. In der zweiten Runde Einzelheiten in Originalgröße betrachten. Das bevorzugte Bild und die Begründungen je Ansicht auswerten. Ein Sieg gegen die vorige Version sagt nur etwas über den relativen Fortschritt aus. Für die strengere Frage nach Verwechselbarkeit auch passende echte Fotos in zufälliger Reihenfolge zeigen und Treffer und Fehlurteile für beide Gruppen getrennt berichten. Ein solcher Test mit unabhängigen Personen steht aus.

Zum Abschluss dieselbe Montage im Spiel drehen, ein Teil ansetzen und lösen, einsteigen, anfahren, wenden und abheben. Auf flackernde Schatten, wandernde Reflexe, Kanten, LOD-Wechsel, Lesbarkeit und Eingabeverzögerung achten. Eine Verbesserung des Standbilds mit schlechterer Bedienung ist kein Fortschritt für den Playtest.
