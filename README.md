# Werkfeld

[Playtest im Browser öffnen](https://manuelkiessling.github.io/builder-playtest/)

Ein Experiment mit frei kombinierbaren Modulen in einer dreidimensionalen Inselwelt. Der Simulator kennt keine Fahrzeugklassen. Er wertet eine zusammenhängende Menge von Bauteilen aus.

## Spielen

Wähle ein Ziel oder den freien Modus. Tippe auf die Fundstellen der Insel. Aus Schrott, Kupfererz und Kautschuk entstehen beim Sammeln automatisch Platten, Leitungen und Dichtungen. Tippe auf ein Modul, dann auf einen türkisfarbenen Anschluss. Alternativ kannst du das Modul direkt aus der Leiste zum Anschluss ziehen. Ein Tipp auf ein verbautes Teil öffnet die Werkzeuge zum Drehen, Versetzen und Ausbauen.

Ein Finger dreht die Ansicht. Zwei Finger verschieben und zoomen sie. Am PC funktionieren Maus und Mausrad, 1 bis 7 für die Module, R zum Drehen, Z für Rückgängig, C zum Zentrieren und die Leertaste für den Test. Der Aufbau bleibt lokal im jeweiligen Browser gespeichert.

## Vom Prüfstand auf die Küstenstraße

**Schnelltest** gibt allen Modulen gleichzeitig für höchstens fünf Sekunden volle Anforderung. **In die Welt** nutzt dasselbe Kraftmodell mit den Signalen des Sitzes. Du kannst einen Leihaufbau ausprobieren, ohne deinen Entwurf zu ändern.

Für eine erste eigene Fahrt setze ein Rad an jedes Ende des Startträgers und einen Steuersitz auf den Akku. Lass über dem Sitz Platz. Die Sitzrichtung legt den Blick nach vorn fest. Nähere dich dem Sitz, steige mit E ein und wechsle mit C die Ansicht. Ziehen dreht den Blick. Auf dem Handy entsprechen die Bildschirmtasten den Tastatureingaben.

Unter **Signale** kannst du für jeden Verbraucher eine oder mehrere der acht verfügbaren Eingaben auswählen. Grün bedeutet vorwärts bzw. aktiv, Orange rückwärts und Grau getrennt. „Halten“ mischt die aktiven Eingaben. „Schalter“ hält den letzten Befehl, bis du erneut drückst. Beim Aussteigen, Öffnen der Belegung oder Fokusverlust werden alle Ausgänge ausgeschaltet. Auf der Tastatur öffnet Tab die Belegung.

Beim ersten Aufbau bekommt jedes Rad W und S anhand seiner Orientierung. Ein Rad rechts vom Schwerpunkt kann bei A vorwärts laufen, während das linke rückwärts läuft. Das Drehmoment aus beiden Kräften dreht den Aufbau. Lösche beide A-Verbindungen und beobachte den Unterschied. Alternativ lege A auf eine seitliche Düse. Wenn du eine Belegung übernimmst, bleibt sie beim Versetzen eines Teils erhalten. Mit „Aus der Anordnung ableiten“ erstellst du einen neuen Vorschlag.

Folge dem Pfeil, halte an und steige aus. Gehe zu Fuß zum gelben Terminal und nimm mit E sechs Bausteine auf. Jede Station ist pro Ausflug einmal nutzbar. Zurücksetzen versetzt dich und deinen Aufbau zum Start. Die Rückkehr zur Werkbank beendet den Ausflug. Eigene Belegungen, Aufbau und Bauvorräte bleiben im Browser gespeichert. Standort, Schaltzustand und Änderungen am Leihaufbau verfallen.

## Was wir prüfen wollen

- Kann jemand ohne Erklärung in fünf Minuten eine funktionierende Konstruktion bauen? Miss ab dem ersten Blick auf die Insel.
- Kann die Person vor dem Start erklären, was passiert, wenn nur ein Rad umgedreht wird?
- Wechselt sie freiwillig das Ziel und verwendet Teile ihres ersten Entwurfs weiter?
- Wann fühlt sich Sammeln wie ein überflüssiger Klick an? Was würde eine begrenzte Fundstelle oder ein weiter Weg verändern?

## Modell und Grenzen

1. Eine Fundstelle liefert drei Einheiten eines verarbeiteten Materials. Es gibt noch keine Knappheit, Wegezeiten oder Produktionswarteschlangen.
2. Ein Modul hat Materialkosten, Masse und optionale Eigenschaften wie Leistung, Bedarf, Kraft oder Licht. Die Fertigung zieht die benötigten Bausteine beim Anbringen ab. Ausbauen erstattet sie vollständig.
3. Belegte Nachbarzellen teilen eine mechanische und elektrische Verbindung. Räumliche Belegung, Bodenhöhe und Zusammenhalt beschränken den Bau. Die Orientierung legt fest, wo Schub wirkt und ob ein Ausgang blockiert ist.
4. Der Strom verteilt sich proportional auf alle Verbraucher. Das vereinfachte Bewegungsmodell berücksichtigt Schwerkraft, Luftwiderstand, Bodenkontakt, Schwerpunkt und Drehung um die Hochachse. Die Küstenkarte begrenzt die Bewegung und prüft einfache Kollisionen mit Bäumen, Gebäuden und Stationen. Kippen, Federung, Materialschäden und individuelle Radaufhängungen sind nicht simuliert. Die Konstruktion folgt der Höhe an ihrem Ursprung. Die Karte hat eine Fluggrenze von 48 m.
5. Ein Ziel enthält einen Messwert, eine Schwelle und einen optionalen Materialvorschlag. Die Auswertung prüft nur das Ergebnis. Der Vorschlag ist keine vollständige Suche nach passenden Konstruktionen.

Ein sinnvoller nächster Versuch wäre eine Pumpe. Sie benötigt denselben Strom wie der Strahler und verarbeitet zusätzlich Flüssigkeit. Erst daran lässt sich prüfen, welche neuen Anschlusstypen das System wirklich braucht.

## Entwicklung und Veröffentlichung

Node.js 22.12+ oder 24 verwenden. Mit npm ci installieren und npm run dev starten. npm test prüft das Domänenmodell. npm run build schreibt die statische Ausgabe mit relativen Pfaden nach docs. Quellcode und aktualisiertes docs gemeinsam auf main pushen. GitHub Pages veröffentlicht main /docs.

- model.js enthält Regeln und Simulation ohne Browserabhängigkeiten.
- signals.js schlägt Tastenbelegungen vor und mischt Moduleingaben.
- expedition.js enthält die Eingaben, den Sitzwechsel und die Nutzung in der Welt.
- coast.js erzeugt Küstengebiet, Hindernisse und Spielfigur.
- art.js erzeugt die Insel und die Geometrie der Module in Three.js.
- main.js verbindet die 3D-Ansicht mit Eingaben, Planung, Speicherung und Testlauf.
- style.css enthält die Layouts für Desktop, Hoch- und Querformat.
