# Vom Steuersignal zur Bewegung

[Antrieb in der Werft](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=antrieb) · [Flug in der Bucht](https://manuelkiessling.github.io/builder-playtest/?skin=bay&labor=flug) · [Eigener Bau](https://manuelkiessling.github.io/builder-playtest/)

**Erste Probe** · Im Antriebslabor Tab drücken und D halten. Beobachte den Einschlag und die Geschwindigkeit. Jetzt W dazu drücken. Die Pfeile an den Rädern zeigen, welche Kräfte am Boden entstehen. Mit Pos1 den Versuch zurücksetzen. Mit Esc zurück zur Verkabelung.

**Zweite Probe** · Im Fluglabor mit Tab den Prüfstand öffnen und W halten. Vergleiche den Auftrieb mit dem Gewicht. Nach dem Abheben kurz ↓ ziehen, dann loslassen. A und D bewegen die äußeren Klappen gegenläufig. Im Cockpit kannst du ein einzelnes Kabel umpolen und die Wirkung bei gleicher Anfahrt vergleichen.

Die Labore enthalten gewöhnliche, frei veränderbare Bauteile mit eigenem Vorrat, Cockpit und lokalem Speicherstand. „Start over“ stellt den jeweiligen Ausgangsaufbau wieder her. In der Werkstatt wechselt **T** zwischen Basics, Engineering und Chassis. Mit **1–7** nimmst du ein Teil aus der sichtbaren Gruppe auf. Auf Touch übernimmt die letzte Kachel den Gruppenwechsel. **R** dreht ausrichtbare Teile. Die gelben Pfeile zeigen die Bezugsrichtung. Ein Klick hebt die verbundene Welle oder das passende Scharnier hervor. Orange warnt vor Montageproblemen, die sich später beheben lassen.

## Vier Regeln für beliebige Maschinen

1. **Befestigung und Strom.** Eine Zelle entspricht einem Meter. Flächig benachbarte Teile halten zusammen und teilen sich die verfügbare elektrische Leistung. Akkus liefern zusammen das Budget. Reicht es nicht, sinkt der verfügbare Anteil proportional für alle Verbraucher.
2. **Steuersignale.** Ein Instrument liest Eingaben. Jedes Kabel wählt eine Achse oder Teilfunktion und eine Verstärkung mit Vorzeichen. Der Controller summiert die Beiträge pro stabiler Modul-ID und begrenzt das Ergebnis. Der Aktor setzt es in Drehmoment, Sollwinkel, Schub oder Licht um. Passive Teile haben keinen Kabelanschluss.
3. **Mechanische Kopplung.** Zwei seitliche Anschlüsse übertragen Rotation bei parallelen Achsen. Eine Radnabe schließt eine Welle ab. Ein Lenkmodul überträgt außerdem seinen Winkel auf direkt benachbarte Naben. Eine Klappe braucht unmittelbar vor sich eine gleich gerichtete Tragfläche. Eine mechanisch wirkungslose Montage bleibt erlaubt.
4. **Wechselwirkung mit der Umgebung.** Jede Kraft greift am jeweiligen Bauteil an. Der Hebelarm zum Massenschwerpunkt bestimmt das Moment. Die Summe aller Kräfte und Momente verändert Bewegung und Lage. Ohne Kontakt wirkt keine Reifenkraft, ohne Vorwärtsströmung kein Flügelauftrieb. Die Simulation fragt nie nach dem Namen des Aufbaus.

## Die Teile im Technikfach

Im dritten Fach gibt es die [Bauteile für Getriebe, Differential, Federung und Bremsen](FAHRWERK.md).

| Taste | Bauteil | Eingang | Wirkung bei voller Versorgung |
| --- | --- | --- | --- |
| 1 | E-Motor | −1 bis +1 | Bis 42 Nm beim Anfahren, Drehmoment nimmt bis zur Leerlaufdrehzahl von 42 rad/s ab. Beide Enden teilen das verfügbare Moment. |
| 2 | Welle | Seitliche Drehanschlüsse | Eine gemeinsame Winkelgeschwindigkeit für den ganzen Strang. Eine um 90° verdrehte Welle unterbricht ihn. |
| 3 | Lenkmodul | −1 bis +1 und seitliche Welle | Bis 32° Einschlag mit begrenzter Stellgeschwindigkeit. Es kann gleichzeitig antreiben und lenken, wenn ein Motor angeschlossen ist. |
| 4 | Tragfläche | Lokale Anströmung und Scharnier | 1,15 m² wirksame Fläche und rund 6° Einstellwinkel. Auftrieb und Widerstand hängen von Anstellwinkel und Geschwindigkeit ab. |
| 5 | Klappe | −1 bis +1 | Bis 28° Ausschlag. Positiv senkt die Hinterkante. Das verändert Auftrieb und Widerstand des zugehörigen Segments. |
| 6 | Leitwerk | Seitliche Anströmung | 1,5 m² senkrechte Fläche. Am Heck wirkt sie stabilisierend, vorn kann sie eine Drehung verstärken. |

Das **Rad** bleibt im Basisfach auf 3. Es hat 0,5 m Radius. Seine Drehachse liegt quer zum Pfeil. Drehen um 180° vertauscht die lokale Achsenrichtung und lässt die Rollrichtung der gesamten Welle erhalten. Zwei Wellenenden am selben Rad sind mehrdeutig und werden abgekoppelt.

## Nachbauen und verändern

**Fahren und lenken.** Eine angetriebene Reihe lässt sich aus Rad, Welle, Motor, Welle und Rad bauen. Alle Pfeile zeigen nach vorn. Den Akku mittig davor setzen, den Sitz darüber. Vor dem Akku folgt eine zweite Reihe aus Rad, Lenkmodul, Träger, Lenkmodul und Rad. Die Lenkmodule dürfen frei mitrollen. Setze dort einen zweiten Motor anstelle des Trägers ein und beobachte die Stromreserve. Ein gemeinsamer Regler kann beide antreiben.

**Fliegen.** Im Fluglabor bilden acht gleich gerichtete Flächen den Hauptflügel. Zwei weitere liegen drei Zellen dahinter am Heck. Die Düsen sitzen hinter den inneren Segmenten, mit freien Auslässen nach hinten und Schub nach vorn. Zwei Akkus versorgen Düsen und Servos. Ein passives Seitenleitwerk sitzt über dem Heck. Drei frei drehende Räder tragen den Aufbau auf der Startbahn. Ohne sie hält die Haftreibung den Rumpf am Boden.

| Instrument | Belegung des Vorschlags | Verkabelung |
| --- | --- | --- |
| Fahrt | W / S | Motoren vor und zurück. Vorwärts gerichtete Düsen erhalten nur den positiven Anteil. |
| Lenkrad | D / A | Beide vorderen Lenkmodule gleichsinnig, positiv nach rechts. |
| Steuerknüppel längs | ↑ drücken / ↓ ziehen | Die hinteren Klappen arbeiten gleichsinnig. Hochgestellte Hinterkanten nehmen dem Heck Auftrieb, die Nase steigt. |
| Steuerknüppel quer | D / A | Die Klappen außen arbeiten gegensinnig. Für eine Rechtsrolle steigt der Auftrieb links und sinkt rechts. |

Der **Vorschlag** nutzt die Sitzrichtung und die Lage der Klappen. Überwiegt ihr seitlicher Abstand zum Sitz, wählt er die Querachse. Sonst wählt er die Längsachse mit dem zur Lage passenden Vorzeichen. Bei Mischformen können mehrere Instrumente dieselben Tasten benutzen. Für unabhängige Bedienung eigene Tasten wählen. Ein gespeichertes Cockpit behält seine Verbindungen bei einem Umbau. Neue Aktoren selbst verkabeln oder bewusst „Load suggested controls“ wählen. Alte Räder behalten ihre Position und Orientierung. Frühere Kabel zu Rädern werden beim Öffnen ausgefiltert. Für alte Aufbauten Motor und gegebenenfalls Wellen und Lenkmodule nachrüsten.

## Prüfstand und Messungen

Die **Leertaste** startet in der Werkstatt den Schnelltest. Antriebe und Licht erhalten volle Anforderung, Servos bleiben neutral. Mit Tragflächen stehen bis zu zehn Sekunden für den Startlauf zur Verfügung. Der **Live-Test** im Cockpit benutzt nur die tatsächlichen Eingaben. Pfeile zeigen die resultierenden Kräfte pro Teil, einschließlich Seitenführung und Luftwiderstand. Lange Pfeile werden für die Lesbarkeit gekürzt. Orange an einer Fläche bedeutet Strömungsabriss. Die Anzeige vergleicht den vertikalen Beitrag der Tragflächen mit dem Gewicht. Motordaten und Lenkwinkel in der Statuszeile beziehen sich jeweils auf das erste Modul. Einzelwerte erscheinen am Anschluss.

Der kurze **Vergleich in Bewegung** nutzt, wenn vorhanden, die erste Taste eines separaten, mit einem Antrieb verbundenen Reglers. Er beschleunigt zwei Sekunden, bei Tragflächen sechs, und hält anschließend die gewählte Steuertaste eine Sekunde zusätzlich. Die eingesetzten Tasten stehen am Vergleich. Ohne passenden Regler erfolgt der Vergleich aus dem Stand. **Save & launch** lädt die Küstenstraße. **E** steigt ein und aus, **C** schaltet die Ansicht um.

| Gegenprobe im unveränderten Labor | Erwartung bei 60 Simulationsbildern pro Sekunde |
| --- | --- |
| Antrieb, D eine Sekunde im Stand | 32° Einschlag, 0° Kursänderung |
| Antrieb, zwei Sekunden W, dann W + D für eine Sekunde | Rund 25° rechts. Bei umgepolten Lenkmodulen rund 25° links, bei halber Stärke rund 23° links. |
| Flug, sechs Sekunden W, dann eine Sekunde W + ↓ oder W + ↑ | Rund +39° oder −20° Nickwinkel |
| Flug, Antrieb entfernen oder Tragflächen durch Träger ersetzen | Keine Höhe im achtsekündigen Versuch |
| Flug mit demselben Steuerverlauf im Prüfstand und in der Welt | Gleiche Bewegung bis zu äußeren Eingriffen wie Kollisionen |

## Implementierung und Grenzen

- [Katalog](src/core/catalog.js) und [Montage](src/core/mechanics.js) definieren die Fähigkeiten. Bei einem neuen Bauteil mit bestehenden Eigenschaften genügen die passenden Katalogwerte für seine Mechanik. Für eine neue Kopplung werden die zulässigen Nachbarn und Fehlercodes beim Aufbau des Graphen ermittelt. Eigene Testfälle sollten mindestens den wirksamen, abgetrennten und verdrehten Einbau abdecken.
- [Dynamik](src/core/dynamics.js) integriert Wellen mit Trägheit, Reaktionsmoment und Reibung. Der Unterschied zwischen Umfangs- und Bodengeschwindigkeit erzeugt Längskraft. Längs- und Seitenkraft teilen ein begrenztes Haftungsbudget. Die lokale Strömung berücksichtigt die Rotation um den Schwerpunkt. Der Staudruck ist proportional zum Quadrat der Geschwindigkeit. Die vereinfachte Auftriebskurve fällt jenseits von etwa 17° ab.
- [Cockpit](src/core/cockpit.js), [Prüfstand](src/core/bench.js) und [Welt](src/core/field.js) laufen ohne Browser. [Three.js](src/three/machine.js) setzt Zustandsdaten in sichtbare Bewegungen um. Die [Tests](test/mechanics.test.js) laufen mit `npm test`. `npm run check:mechanics` prüft die Bedienung im Browser. `SKIN=yard` wählt die Werft und `BUILT=1` die gebaute Fassung.
- Noch vereinfacht sind das Strombudget, ideale Getriebe ohne Schaltzeit und die quasistatische Bodenauflage ohne Überschlag. Die Luft ist windstill. Die Aerodynamik nutzt einzelne Flächensegmente ohne gegenseitige Strömungsabschattung. Nick- und Rollwinkel sind gedämpft und begrenzt. Die Welt prüft die Positionen der Bauteile gegen einfache Hindernisse und begrenzt die Flughöhe auf 48 m über Gelände. Die Kennwerte dienen dem Spieltest.
