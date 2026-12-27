# Chassis

[Prüfaufbau starten](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=fahrwerk)

Die Bauteile verwenden drei getrennte Schnittstellen. Die Struktur hält die Maschine zusammen. Über das Cockpit laufen normierte Steuersignale. Mechanische Ports übertragen Drehmoment und Drehzahl. Ein Stromanschluss macht ein Rad also noch nicht zum Antriebsrad.

* **Gearbox** verbindet zwei Wellen. Die Eingangsdrehzahl ist gleich der Ausgangsdrehzahl mal Übersetzung. Das Ausgangsdrehmoment wächst um denselben Faktor. Die vier Übersetzungen sind 2,8, 1,65, 1 und 0,68.
* **Open differential** koppelt den Eingang an den Mittelwert der beiden Abtriebsdrehzahlen. Beide Ausgänge erhalten gleich viel Drehmoment. In Kurven kann sich das äußere Rad schneller drehen. Hängt ein Rad in der Luft, kann es hochdrehen und die nutzbare Zugkraft sinkt.
* **Suspension** sitzt direkt über dem Rad. Federkraft und Dämpfung hängen von Einfederweg und Einfedergeschwindigkeit ab. Nach 22 cm Federweg greift der Anschlag.
* **Disc brake** wirkt an der Welle in beide Drehrichtungen. Auch ein frei laufendes Rad kann gebremst werden. Erst der Bodenkontakt bremst die Maschine.

Im Beispiel steuern W/S den Motor und A/D die Lenkung. G schaltet hoch, H herunter. Die Leertaste betätigt die Bremsen. Tab öffnet den Cockpit-Editor. Die Belegungen und Verbindungen sind frei änderbar.

## Nachbau

Mit T zwischen **Basics**, **Engineering** und **Chassis** wechseln. Im Fach Chassis sind die vier Teile oben auf 1 bis 4 angeordnet. Die Bauteile werden aus dem vorhandenen Vorrat bezahlt. In den Laboren gibt es zum Experimentieren schon einen Vorrat. Ein bereits gespeichertes Cockpit behält seine eigenen Kabel. Neue Aktoren dort von Hand anschließen oder über **Load suggested controls** die Vorschläge neu erzeugen.

- Beim Getriebe verläuft die Welle entlang des gelben Pfeils. Die orange Seite ist der Eingang, die grüne der Abtrieb. Beim Differential weist der Pfeil vom Eingang weg, die Ausgänge sitzen seitlich. Die Welle eines Motors verläuft quer zu seinem Pfeil.
- Beim Selector liefert die Stellung 0 das Signal 0, Stellung 3 das Signal 1. Das Getriebe setzt diese vier Stellungen auf die Gänge 1 bis 4 um. Jeder andere Ausgang mit einem Signal zwischen 0 und 1 funktioniert ebenfalls. Für Rückwärtsfahrt die Motordrehrichtung umkehren.
- Über **Brake** lassen sich beide Scheiben gemeinsam prüfen. Zum getrennten Bremsen die Kabel auf zwei Schalter verteilen. Mit einem Regler oder dem Gain eines Kabels lässt sich das Bremsmoment dosieren.
- Nach **Save & launch** am Sitz E drücken. Lose Oberflächen abseits der Straße haben weniger Haftung und kleine Unebenheiten. Auf dem Prüfstand gibt es eine ebene Referenzfläche.

## Physikalische Regeln

[transmission.js](src/core/transmission.js) fasst starr gekoppelte Anschlüsse zu Wellen zusammen. Die Wellenträgheit ist die Summe der angeschlossenen Einzelträgheiten. Zwischen den Wellen gelten für das ideale Getriebe ω₁ = i ω₂ und für das offene Differential ω₀ = (ω₁ + ω₂)/2, jeweils in lokaler Orientierung. Der Löser korrigiert die Geschwindigkeiten über Drehimpulse proportional zu den Koeffizienten der Gleichung. So entstehen Übersetzung und Momentenverteilung aus derselben Bedingung. Die Bremse begrenzt den Gegenimpuls auf das angeforderte Moment mal Zeitschritt. Eine abgetrennte Scheibe wirkt nur auf ihre eigene Welle.

[ground.js](src/core/ground.js) verteilt die verbleibende Normalkraft nach Abzug vertikaler Kräfte auf die tatsächlich belasteten Kontaktpunkte. Federkraft und Dämpfung folgen F = k x + c dx/dt mit k = 560 N/m und c = 39 N·s/m. Ein Anschlag begrenzt den Federweg. Der Aufbau kann sich neigen und Gewicht verlagern. Längs- und Seitenkraft teilen sich die Reibungsgrenze. Jedes belastete Rad erhält aus der Längskraft ein Gegenmoment. Auch ein freies Rad hat Rotationsträgheit und Rollwiderstand.

Der Rahmen hat Haft- und Gleitreibung mit den Spielwerten 0,76 und 0,59 auf festem Untergrund. Der Flugaufbau ohne Räder wiegt rund 199 N. Zum Losbrechen braucht er rund 151 N, die beiden Düsen zusammen liefern nur 110 N. Ein leichterer Aufbau kann durchaus rutschen. Beim Rollen mit Rädern sinkt der Widerstand. Sobald der Auftrieb das Gewicht trägt, entfällt der Bodenkontakt.

## Reproduzierbare Versuche

Im Chassis-Labor Tab drücken, **Brake** auswählen und **Brake · Space** anklicken. Der Prüfstand gibt drei Sekunden Gas, lässt los und bremst bis unter 0,1 m/s oder sechs Sekunden lang. Gemessen wird die Weglänge während des Bremsens. Bei der Ausgangsbelegung und 60 Hz sind es aus etwa 23,6 km/h rund 3,19 m. Mit halbem Gain an beiden Bremsen sind es rund 4,91 m. Ohne Bremsmoment rollt der Aufbau nach sechs Sekunden weiter. Die Messung läuft unabhängig von der Bildrate. **Now** und **Previous** vergleichen zwei Läufe.

Weitere Gegenproben stehen in [chassis.test.js](test/chassis.test.js). Der Browserlauf mit `npm run check:chassis` prüft die Belegung, den Bremsversuch, die Kurvenfahrt und das Schalten in der Welt. Mit `BUILT=1` wird die gebaute Fassung geprüft, mit `SKIN=yard` die Werft.

## Grenzen

Das Modell löst die Auflage quasistatisch mit gedämpfter Einfederung. Es gibt keine getrennten ungefederten Massen, frei schwingende Radaufhängungen, Überschläge oder deformierbaren Boden. Das Getriebe schaltet unmittelbar. Kupplung, Verschleiß, Temperatur und Schlupf in den Zahnrädern fehlen. Die Abmessungen, Massen und Reibwerte dienen dem Spieltest.

Das Fluglabor hat wegen des neuen Fahrwerks einen eigenen Speicherplatz. Bei einem vorhandenen alten Aufbau führt **Open previous flight build** zum alten Stand. Dort lassen sich die Räder von Hand nachrüsten.
