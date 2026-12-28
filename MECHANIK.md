# Vom Steuersignal zur Bewegung

[Antrieb in der Werft](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=road) · [Flug in der Bucht](https://manuelkiessling.github.io/builder-playtest/?skin=bay&labor=air) · [Eigener Bau](https://manuelkiessling.github.io/builder-playtest/)

**Erste Probe** · Im Antriebslabor Tab drücken und D halten. Beobachte den Einschlag und die Geschwindigkeit. Jetzt W dazu drücken. Die Pfeile an den Rädern zeigen, welche Kräfte am Boden entstehen. Mit Pos1 den Versuch zurücksetzen. Mit Esc zurück zur Verkabelung.

**Zweite Probe** · Im Fluglabor mit Tab den Prüfstand öffnen und W halten. Vergleiche den Auftrieb mit dem Gewicht. Nach dem Abheben kurz ↓ ziehen, dann loslassen. A und D bewegen die äußeren Klappen gegenläufig und schlagen zugleich das Seitenruder aus. Im Cockpit kannst du ein einzelnes Kabel umpolen und die Wirkung bei gleicher Anfahrt vergleichen.

Die Labore enthalten gewöhnliche, frei veränderbare Bauteile mit eigenem Vorrat, Cockpit und lokalem Speicherstand. „Start over“ stellt den jeweiligen Ausgangsaufbau wieder her. In der Werkstatt wechselt **T** zwischen Basics, Engineering und Chassis. Mit **1–7** nimmst du ein Teil aus der sichtbaren Gruppe auf. Auf Touch übernimmt die letzte Kachel den Gruppenwechsel. **R** dreht ausrichtbare Teile. Die gelben Pfeile zeigen die Bezugsrichtung. Ein Klick hebt die verbundene Welle oder das passende Scharnier hervor. Orange warnt vor Montageproblemen, die sich später beheben lassen.

## Vier Regeln für beliebige Maschinen

1. **Befestigung und Strom.** Über Montageflächen verbundene Teile halten zusammen und teilen sich die verfügbare elektrische Leistung. Akkus liefern zusammen das Budget. Reicht es nicht, sinkt der verfügbare Anteil proportional für alle Verbraucher.
2. **Steuersignale.** Ein Instrument liest Eingaben. Jedes Kabel wählt eine Achse oder Teilfunktion und eine Verstärkung mit Vorzeichen. Der Controller summiert die Beiträge pro stabiler Modul-ID und begrenzt das Ergebnis. Der Aktor setzt es in Drehmoment, Sollwinkel, Schub oder Licht um. Passive Teile haben keinen Kabelanschluss.
3. **Mechanische Kopplung.** Zwei seitliche Anschlüsse übertragen Rotation bei parallelen Achsen. Eine Radnabe schließt eine Welle ab. Ein Lenkmodul überträgt außerdem seinen Winkel über zwischengeschaltete Teile auf die Nabe. Eine Klappe braucht unmittelbar vor sich eine gleich gerichtete Tragfläche. Eine mechanisch wirkungslose Montage bleibt erlaubt.
4. **Wechselwirkung mit der Umgebung.** Jede Kraft greift am jeweiligen Bauteil an. Der Hebelarm zum Massenschwerpunkt bestimmt das Moment. Die Summe aller Kräfte und Momente verändert Bewegung und Lage. Ohne Kontakt wirkt keine Reifenkraft, ohne Vorwärtsströmung kein Flügelauftrieb. Die Simulation fragt nie nach dem Namen des Aufbaus.

## Die Teile im Technikfach

Im dritten Fach gibt es die [Bauteile für Getriebe, Differential, Federung und Bremsen](FAHRWERK.md).

| Taste | Bauteil | Eingang | Wirkung bei voller Versorgung |
| --- | --- | --- | --- |
| 1 | E-Motor | −1 bis +1 | 30 bis 550 N·m einstellbar. Erst begrenzt das Drehmoment, dann die Leistung und schließlich die Leerlaufdrehzahl von 830 rad/s. Beide Enden teilen das verfügbare Moment. |
| 2 | Welle | Seitliche Drehanschlüsse | Eine gemeinsame Winkelgeschwindigkeit für den ganzen Strang. Eine um 90° verdrehte Welle unterbricht ihn. |
| 3 | Lenkmodul | −1 bis +1 und seitliche Welle | Ab Werk 32° Einschlag mit begrenzter Stellgeschwindigkeit und vollem Weg bei jedem Tempo. Es kann gleichzeitig antreiben und lenken, wenn ein Motor angeschlossen ist. |
| 4 | Tragfläche | Lokale Anströmung und Scharnier | Ab Werk 4,90 m Spannweite je Segment, 1,45 m Tiefe und 7° Einstellwinkel. Auftrieb und Widerstand hängen von Anstellwinkel und Geschwindigkeit ab. |
| 5 | Klappe | −1 bis +1 | Ab Werk 25° Ausschlag. Positiv senkt die Hinterkante. Das verändert Auftrieb und Widerstand des zugehörigen Segments. |
| 6 | Leitwerk | Seitliche Anströmung | 1,5 m² senkrechte Fläche. Am Heck wirkt sie stabilisierend, vorn kann sie eine Drehung verstärken. |
| 7 | Seitenruder | −1 bis +1 | An die Hinterkante des senkrechten Leitwerks setzen. Pfeile parallel ausrichten. Höhe und maximaler Ausschlag sind einstellbar. |

Das **Rad** bleibt im Basisfach auf 3. Es hat standardmäßig 0,32 m Radius. Seine Drehachse liegt quer zum Pfeil. Drehen um 180° vertauscht die lokale Achsenrichtung und lässt die Rollrichtung der gesamten Welle erhalten. Zwei Wellenenden am selben Rad sind mehrdeutig und werden abgekoppelt.

## Nachbauen und verändern

**Fahren und lenken.** Eine angetriebene Reihe lässt sich aus Rad, Welle, Motor, Welle und Rad bauen. Alle Pfeile zeigen nach vorn. Den Akku mittig davor setzen, den Sitz darüber. Vor dem Akku folgt eine zweite Reihe aus Rad, Lenkmodul, Träger, Lenkmodul und Rad. Die Lenkmodule dürfen frei mitrollen. Setze dort einen zweiten Motor anstelle des Trägers ein und beobachte die Stromreserve. Ein gemeinsamer Regler kann beide antreiben.

**Fliegen.** Kestrel hat zwei seitliche Düsen und 23,13 m² Hauptflügelfläche. Dart hat ein zentrales Hecktriebwerk und 10,56 m² Hauptflügelfläche. Beide haben drei frei drehende Räder. Das Nickmoment muss beim Start das Gegenmoment der verbleibenden Radlast um die hintere Aufstandslinie überwinden. Die Geometrie begrenzt die Rotation durch die Bodenfreiheit am Heck. Die vorgeschlagene Zuordnung der Klappen zu Roll- und Nickachse folgt dem Hebelarm zum Schwerpunkt im Koordinatensystem des Sitzes.

| Instrument | Belegung des Vorschlags | Verkabelung |
| --- | --- | --- |
| Fahrt | W / S | Motoren vor und zurück. Vorwärts gerichtete Düsen erhalten nur den positiven Anteil. |
| Lenkrad | D / A | Bei GT und Trail beide vorderen Lenkmodule gleichsinnig, positiv nach rechts. |
| Steuerknüppel längs | ↑ drücken / ↓ ziehen | Die hinteren Klappen arbeiten gleichsinnig. Hochgestellte Hinterkanten nehmen dem Heck Auftrieb, die Nase steigt. |
| Steuerknüppel quer | D / A | Die äußeren Klappen arbeiten gegensinnig. Bei Kestrel und Dart lenkt der Stick zugleich Bugrad und Seitenruder. |

Der **Vorschlag** nutzt die Sitzrichtung und die Lage der Klappen relativ zum Schwerpunkt. Überwiegt bei einer horizontalen Klappe der seitliche Abstand, wählt er die Querachse. Sonst wählt er die Längsachse mit dem zur Lage passenden Vorzeichen. Mit Seitenruder liegen Lenkmodule und Seitenruder auf der Querachse des Sticks. Die beiden Querruderkabel haben dann jeweils 50 % Verstärkung mit umgekehrten Vorzeichen. Jedes Kabel ist einzeln änderbar. Ein gespeichertes Cockpit behält seine Verbindungen bei einem Umbau. Neue Aktoren selbst verkabeln oder „Load suggested controls“ wählen.

**Seitenkraft und Giermoment.** Das Scharnier verändert die seitliche Kraft des Leitwerks. Wirksam ist der vom Ruder abgedeckte Anteil der Flossenhöhe. Der lokale Luftstrom enthält die Drehbewegung des Hecks. Die Seitenkraft wirkt quer dazu, der Widerstand entgegen der Strömung. Bei einem Ausschlag nach rechts wird das Heck nach links gedrückt und die Nase dreht nach rechts. Ohne Fahrtwind bleibt die aerodynamische Wirkung aus. Die Schräglage kippt den Auftrieb in die Kurve. Die vereinfachte Rollstabilisierung berücksichtigt die Dämpfung durch die angeströmten Flächen und deren Abstand zur Rollachse.

## Prüfstand und Messungen

Der **Live-Test** im Cockpit benutzt nur die tatsächlichen Eingaben. Pfeile zeigen die resultierenden Kräfte pro Teil, einschließlich Seitenführung und Luftwiderstand. Lange Pfeile werden für die Lesbarkeit gekürzt. Orange an einer Fläche bedeutet Strömungsabriss. Die Anzeige vergleicht den vertikalen Beitrag der Tragflächen mit dem Gewicht. Motordaten und Lenkwinkel in der Statuszeile beziehen sich jeweils auf das erste Modul. Einzelwerte erscheinen am Anschluss.

Der kurze **Vergleich in Bewegung** nutzt, wenn vorhanden, die erste Taste eines separaten, mit einem Antrieb verbundenen Reglers. Er beschleunigt vor dem Lenkradversuch 0,75 Sekunden. So lässt sich der Einfluss der Verstärkung vor Erreichen der Haftgrenze leichter vergleichen. Für den Steuerknüppel wartet er bis zu 24 Sekunden auf das Abheben und anschließend eine weitere Sekunde. Der eigentliche Tastendruck dauert eine Sekunde. Die eingesetzten Tasten stehen am Vergleich. Ohne passenden Regler erfolgt der Vergleich aus dem Stand. **Save & launch** lädt das Küstentestgelände. **E** steigt ein und aus, **C** schaltet die Ansicht um.

Die [Vergleichsfahrten und Startversuche](PRECISION.md) sind automatisiert.

## Implementierung und Grenzen

- [Katalog](src/core/catalog.js) und [Montage](src/core/mechanics.js) definieren die Fähigkeiten. Bei einem neuen Bauteil mit bestehenden Eigenschaften genügen die passenden Katalogwerte für seine Mechanik. Für eine neue Kopplung werden die zulässigen Nachbarn und Fehlercodes beim Aufbau des Graphen ermittelt. Eigene Testfälle sollten mindestens den wirksamen, abgetrennten und verdrehten Einbau abdecken.
- [Dynamik](src/core/dynamics.js) integriert Wellen mit Trägheit, Reaktionsmoment und Reibung. Der Unterschied zwischen Umfangs- und Bodengeschwindigkeit erzeugt Längskraft. Längs- und Seitenkraft teilen ein begrenztes Haftungsbudget. Die lokale Strömung berücksichtigt die Rotation um den Schwerpunkt. Der Staudruck ist proportional zum Quadrat der Geschwindigkeit. Die vereinfachte Auftriebskurve fällt jenseits von etwa 17° ab.
- [Cockpit](src/core/cockpit.js), [Prüfstand](src/core/bench.js) und [Welt](src/core/field.js) laufen ohne Browser. [Three.js](src/three/machine.js) setzt Zustandsdaten in sichtbare Bewegungen um. Die [Tests](test/mechanics.test.js) laufen mit `npm test`. `npm run check:mechanics` prüft die Bedienung im Browser. `SKIN=yard` wählt die Werft und `BUILT=1` die gebaute Fassung.
- Noch vereinfacht sind das Strombudget, ideale Getriebe ohne Schaltzeit und die quasistatische Bodenauflage ohne Überschlag. Die Luft ist windstill. Die Aerodynamik nutzt einzelne Flächensegmente ohne gegenseitige Strömungsabschattung. Nick- und Rollwinkel sind gedämpft und begrenzt. Die Welt prüft die Positionen der Bauteile gegen einfache Hindernisse und begrenzt die Flughöhe auf 160 m über Gelände. Die Kennwerte dienen dem Spieltest.
