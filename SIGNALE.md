# Eigene Regelungen im Cockpit

[GT](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=road) · [Trail](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=trail) · [Kestrel](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=air) · [Dart](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=dart)

**Tab → Signals** öffnet die Schaltung des Sitzes. Die Beispiele erscheinen, wenn es passende Direktverbindungen gibt. Mit einem Klick auf den Hintergrund kommst du zur Übersicht und zu weiteren passenden Beispielen. Jedes Beispiel verschiebt nur die betroffenen Kabel. Alle anderen Verbindungen bleiben aktiv. Änderungen werden erst mit **Save** oder **Save & launch** übernommen.

## Vom Lenkrad zur Kennlinie

1. Im GT **Speed steering** wählen. Die oberen Blöcke zeigen das Lenkrad, die Multiplikation und den Ausgang zu den Lenkmodulen. Darunter wird die Geschwindigkeit in einen Faktor umgerechnet.
2. **Test** drücken. W zum Beschleunigen halten, dann D dazunehmen. Die animierten Kabel zeigen den Signalfluss. Eine negative Zahl bedeutet die entgegengesetzte Richtung. Wähle **Curve**, um die letzten fünf Sekunden des Ausgangssignals und den aktuellen Arbeitspunkt zu sehen.
3. Verändere die mittlere Stützstelle bei 50 km/h. Setze Y beispielsweise von 0,6 auf 0,4. Der Wert lässt sich eingeben oder mit der Maus ziehen. X muss von links nach rechts zunehmen. Zwischen den Punkten wird linear interpoliert, außerhalb gilt der jeweilige Randwert.
4. Über **3D wiring** kannst du dieselbe laufende Simulation ansehen. Für die konkreten Kabel wähle den Ausgang und **Wire parts in 3D**. Mit **Home** setzt du den Versuch zurück. **Esc** beendet den Test.
5. Mit **Restore direct wiring** am Ausgang kannst du die Zielbauteile wieder direkt an den Eingang hängen. Die übrigen Blöcke bleiben zum Weiterbauen liegen. **Undo** nimmt auch das Einfügen einer ganzen Beispielschaltung zurück.

| Geschwindigkeit | Faktor der Beispielkurve | GT bei vollem Lenkradeinschlag |
| ---: | ---: | ---: |
| 0 km/h | 1,00 | 32° |
| 25 km/h | 0,80 | 25,6° |
| 50 km/h | 0,60 | 19,2° |
| 100 km/h und mehr | 0,25 | 8° |

Die Werte beziehen sich auf das Lenkmodul bei voller Versorgung nach der Stellzeit. Innen- und Außenrad bekommen durch die Ackermann-Geometrie verschiedene Winkel. Ohne Schaltung bleibt der eingestellte Lenkweg bei jedem Tempo verfügbar.

## Von Hand aufbauen

Wähle im normalen Cockpit das Lenkrad und **Steering hubs · 2**. Mit **Process signal** führst du diese Kabel durch eine neue Schaltung. Wähle am Eingang des Ausgangsblocks rechts **+** und füge **Multiply** ein. A ist jetzt mit dem Lenkrad verbunden. Über **+ Sensor → Ground speed** legst du den Messwert an. Klicke den rechten Port dieses Sensors an und wähle **+ Math → Curve**. Verbinde die Kurve mit B. Trage die gewünschten X- und Y-Werte ein.

Für einen unabhängigen Aufbau kannst du auch mit beliebigen Eingängen beginnen. **+ Output** erzeugt einen neuen Ausgang. Über **Wire parts in 3D** klickst du die Zielbauteile am Modell an oder wählst eine Gruppe. Jeder Ausgang kann beliebig viele Teile mit eigener Verstärkung versorgen. Ein zusätzlicher Ausgang wird zu bestehenden Signalen addiert. Nutze **Process signal**, wenn du ein vorhandenes Kabel ersetzen willst.

- Ziehe vom rechten zum linken Port oder klicke beide nacheinander an. Ein Ausgang darf sich verzweigen. Eine neue Verbindung ersetzt die bisherige am gewählten Eingang.
- Ein Klick auf einen belegten Eingang ohne aktives Kabel zieht dieses ab. Entf entfernt den gewählten Block. Strg/⌘ + Z und Strg/⌘ + Umschalt + Z nehmen Änderungen zurück oder stellen sie wieder her.
- Ziehe Blöcke oder den Hintergrund. Das Mausrad zoomt zum Zeiger. **Fit** oder C zeigt alles. **Arrange** ordnet die Blöcke automatisch nach ihren Abhängigkeiten.

## Zwei echte Rückkopplungen

**Speed hold** im GT macht den Regler zum Geschwindigkeitsgeber. Volle Auslenkung entspricht 80 km/h, die Mitte dem Stillstand. Vorzeichen beziehen sich auf die Sitzrichtung. Für eine gehaltene Sollgeschwindigkeit am Hebel **Hold position** wählen. Mit der normalen Rückstellfeder bedeutet Loslassen einen Sollwert von 0 km/h. Bei zu hoher Geschwindigkeit erzeugt der Motor Gegenmoment. Die Bremse bleibt unabhängig.

Das Beispiel zieht die gemessene Vorwärtsgeschwindigkeit vom Ziel ab. Ein Zweig multipliziert die Abweichung mit 0,08. Ein zweiter integriert sie über die Zeit, begrenzt das Integral auf ±3 und multipliziert mit 0,025. Die Summe treibt den Motor. Eine zu hohe Verstärkung kann den Regelkreis zum Schwingen bringen. Die Werte sind für den GT erprobt.

**Roll damping** in Kestrel und Dart zieht die mit 0,018 gewichtete Rollrate in Grad pro Sekunde vom seitlichen Stickwert ab. Das Ergebnis erreicht die gegenläufigen Querruder. Seitenruder, Bugrad und Höhenruder behalten ihre eigenen Kabel. Eine Rollrate von null ergibt keine Korrektur, auch wenn die Maschine geneigt ist. Für eine Regelung auf eine bestimmte Schräglage braucht man zusätzlich den Rollwinkel.

## Was die Bausteine messen und rechnen

| Gruppe | Verfügbare Werte |
| --- | --- |
| Bewegung | Horizontales Tempo und vorzeichenbehaftete Vorwärtsgeschwindigkeit in km/h, Höhe über Gelände in m, Steigrate in m/s |
| Lage und Kräfte | Nick- und Rollwinkel in Grad, Nick-, Roll- und Gierrate in Grad pro Sekunde, Längs- und Querbeschleunigung in m/s², Auftrieb in N |
| Bauteil | Motordrehzahl in rpm, Radumfangsgeschwindigkeit in km/h, Radlast in N, Bodenkontakt 0/1, Federkompression in mm, Lenkwinkel in Grad, Gang und Ansteuersignal |
| Cockpit | Die Achsen und Teilfunktionen der vorhandenen Instrumente sowie Konstanten |

Wähle das Bauteil in der Draufsicht anhand seiner Position und Werkstattnummer. Ein durchdrehendes Rad kann eine höhere Umfangsgeschwindigkeit als die Maschine melden. Im Stand kann es sich ebenfalls drehen. **Ground speed** bleibt dabei null.

**Math** enthält Verstärkung mit Offset, Kurve, die vier Grundrechenarten, Betrag, Minimum, Maximum und Begrenzung. **Logic** enthält einen Schwellwert mit getrennten Ein- und Ausschaltgrenzen, einen Umschalter, zeitliche Glättung, ein begrenztes Integral und die Änderung pro Sekunde. Alle Werte sind Skalare. Einheiten werden an Sensoren angezeigt. Für die Umrechnung ist der Erbauer verantwortlich.

## Laufzeit und Tests

Der [Rechenkern](src/core/logic.js) sortiert die Abhängigkeiten einmal pro Aufbau. Pro Steuerungsschritt sieht er die Eingaben und den letzten abgeschlossenen Physikzustand. Seine Ausgänge werden wie direkte Instrumentensignale gewichtet, pro Bauteil summiert und auf dessen Stellbereich begrenzt. Erst dann folgen Versorgung und Mechanik. Ohne besetzten Sitz werden die Signale zurückgesetzt. Direkte Zyklen in den Kabeln werden abgewiesen. Die Rückkopplung läuft über die simulierte Maschine. Ein offener Eingang, eine fehlende Quelle oder ein ungültiges Ergebnis wie Division durch null schaltet den betroffenen Pfad stumm.

Die [Beispiele](src/core/circuits.js) erzeugen gewöhnliche Blöcke und Kabel. Der Sitz speichert Einstellungen, Positionen und stabile Verweise. Laufende Messreihen und Reglerzustände bleiben im jeweiligen Versuch. Prüfstand und Welt verwenden denselben Controller.

`node --test test/logic.test.js` prüft unter anderem die Übereinstimmung von Welt und Prüfstand, verlorene Quellen, deaktivierte Sitzsteuerung, Verlaufsspeicher, die Kennlinie und beide Regelkreise. Bei der Tempofolge 40, 80, 20, 0 und −40 km/h liegt der GT fünf Sekunden nach jeder Änderung weniger als 1 km/h vom Ziel entfernt. Beim dreisekündigen Rechtsmanöver mit W ab Start und D ab Sekunde 10 bzw. 13 sinkt die maximale Rollrate der Kestrel von 32,7 auf 21,1 °/s und die der Dart von 35,3 auf 21,8 °/s. Die Werte gelten für die unveränderten Vorlagen im Simulator bei 60 Eingabeschritten pro Sekunde.

`npm run check:signals` baut die erste Schaltung in Chromium von Hand, prüft das Beispiel, ändert die Kurve, fährt den Test, prüft die Zielverkabelung in 3D und öffnet den gespeicherten Stand erneut. `BUILT=1` verwendet die gebaute Fassung und `SKIN=yard` die Werft.
