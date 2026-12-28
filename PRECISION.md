# Präzisionsmontage

[GT](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=road) · [Trail](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=trail) · [Kestrel](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=air) · [Dart](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=dart) · [Mit einem Akku beginnen](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=blank)

## Vom Aufbau zum einzelnen Bauteil

Unter **My build** liegt zunächst der Akku. Rechts zeigt **Assembly** passende Vorschläge. „Steering axle“, „Powered axle“ und „Pilot seat“ ergeben in drei Schritten einen fahrbereiten Unterbau. Alternativ lässt sich auf derselben Grundplatte ein Tragflächenpaar montieren. Beim Überfahren erscheint die Baugruppe im Modell. Ein Klick verbaut alle zugehörigen Teile und verrechnet deren Material. Einmal Rückgängig nimmt die ganze Gruppe zurück.

Jeder Vorschlag ist eine Stückliste mit relativen Anschlüssen. Die Montage hinterlässt gewöhnliche Einzelteile. Die Übersicht fasst sie anhand der Befestigungen zusammen. Mit F oder Doppelklick öffnest du den Zweig bis zur nächsten Verzweigung. Ein weiterer Schritt zeigt das Bauteil, seine direkten Nachbarn und alle Einstellungen. Esc führt zurück, C zur ganzen Maschine. Das funktioniert auch für eigene Konstruktionen.

An einer tragenden Fläche rastet der Versatz auf einer Montageschiene ein. Neben dem Mittelpunkt, den Kanten und bestehenden Positionen gibt es je nach Größe Schritte von fünf oder zehn Zentimetern. Wellenverbindungen und Scharniere bleiben beim Einsetzen zentriert. Die Vorschau prüft die Anschlussrichtung und den Platz. Eine passende Form garantiert noch keine ausreichende Leistung, Traktion oder Flugstabilität.

## Drei kurze Versuche

1. **Ein Radmodul bauen.** In My build den Akku wählen. Mit T und 2 die Welle holen, links am Punkt oder über Left ansetzen. T zweimal und 3 wechseln zum Rad, wieder links anbringen. Im Inspektor über den Pfeil zurück zur Welle. T zweimal und 3 holen die Federung. „Left · Insert“ schiebt sie zwischen Welle und Rad. Die Welle auswählen und „Mirror branch“ drücken. Das Gegenstück entsteht in einem Schritt. Ctrl/Cmd + Z nimmt die ganze Spiegelung zurück.
2. **Federung vergleichen.** In GT mit X die Hülle ausblenden. Die Federung auswählen, die angezeigte Radlast und den Federweg bei Stillstand ablesen. Die Federrate erhöhen. Mit „Tune opposite side“ verändert sich die andere Seite mit. Über „All adjustments“ Dämpfung und Federweg anpassen. Auf der Teststrecke über die Bodenwellen fahren und die Unterschiede vergleichen.
3. **Die Startstrecke vergleichen.** In Kestrel die Haupttragfläche auswählen und „Tune opposite side“ aktiv lassen. Mit 6°, 7° und 8° Einstellwinkel den Start wiederholen. Im Cockpit startet „Save & launch“ den Feldversuch. E zum Einsteigen, W gedrückt halten. Die Maschine hebt ohne automatische Höhensteuerung ab. ↓ zieht hoch, ↑ drückt die Nase herunter, A und D bewegen die Querruder. C wechselt die Ansicht. Der Versuch endet an den Grenzen des Testgeländes.

Über T wechselt das Fach. „Chassis“ enthält auch die passive Verkleidung. Mit Breite, Länge, Höhe, Verjüngung und Neigung die Hülle anpassen. „Recess“ schiebt sie über das Innenleben. „Finish“ wählt Lack, Glas oder Zierleiste. Die Hülle kommt in die Massen-, Trägheits-, Widerstands- und Kontaktberechnung. Im Cockpit-Prüfstand bleibt sie ausgeblendet, damit man die Leitungen an die richtigen Teile ziehen kann.

## Warum diese Montageform?

| Ansatz | Vorteil | Schwierigkeit im Playtest |
| --- | --- | --- |
| Feineres Weltgitter | Einfache Belegungstests | Ein 2,1 m langes Teil umfasst bei 1 cm Raster 210 Längenschritte. Der Spieler muss ein Ziel zwischen vielen gleichartigen Punkten treffen. |
| Freie Gelenke und Gleichungslöser | Auch geschlossene kinematische Ketten möglich | Zusätzliche Freiheitsgrade und widersprüchliche Zwangsbedingungen beim Ziehen |
| Befestigungsbaum und getrennte Wirkverbindungen | Höchstens sechs Vorschläge am gewählten Teil. Maße und Versatz bleiben änderbar. | Ein starrer Befestigungspfad je Teil. Keine frei schwingenden Mehrlenker. |

Werkfeld verwendet den dritten Ansatz. Ein Teil trägt eine stabile Kennung, das übergeordnete Teil, eine Montagefläche, zwei tangentiale Versätze und seine eigenen Parameter. Die Flächenrichtungen beziehen sich auf das Baukoordinatensystem. Die Maße stammen aus dem lokalen Bauteilsystem. Eine Drehung ändert die Anschlüsse und die Ausdehnung des Bauteils. Der Befestigungsbaum wird bei Änderungen neu ausgewertet. Fehlende Überlappung der Montageflächen, sich durchdringende Festkörper und Zyklen brechen den Befehl ab. Eine Hülle darf Mechanik umschließen. Das Einfügen eines Durchgangsteils erhält bestehende Kennungen und Steuerleitungen. Eine Spiegelung verbraucht Teile und erzeugt neue Anschlüsse. Bereits gespeicherte Pulte müssen für neue Aktoren ergänzt werden.

Alle fünf Speicherplätze verwenden denselben aktuellen Stand. Die Funktion `buildKey` in `src/web/storage.js` bildet den Namensraum für Werkstatt, Leihaufbau und Rotorlabor. Bei inkompatiblen Änderungen oder neuen Vorlagen wird er gewechselt. Für ältere Versionen dient die Git-Historie.

## Physikalische Regeln

- Die Geometrie bestimmt Schwerpunkt, Hebelarme und Trägheit nach dem Satz von Steiner. Die starre Baugruppe besitzt gemeinsame Bewegungsgleichungen. Rad, Feder, Bremse, Motor und Lenkung haben jeweils eigene Eigenschaften.
- Für die Übertragung müssen zwei passende Portzentren aufeinanderliegen. Das starre Netz teilt Winkelgeschwindigkeiten. Die Übersetzung koppelt zwei Wellen. Das offene Differential koppelt den Eingang an den Mittelwert beider Abgänge. Räder bleiben ohne Drehmomentquelle passiv.
- Die Stützebene wird mit Einfederung, Dämpfung, Anschlägen und Lastverlagerung gelöst. Haftung begrenzt Längs- und Querimpulse gemeinsam. Für lenkbare Räder liefert der Abstand zu fest ausgerichteten Rädern den Ackermann-Ausgleich. Bei 2,40 m Radstand und 1,53 m Spurweite folgt aus 32° mittlerem Einschlag ein kinematischer Radius von 3,84 m an der Hinterachsmitte.
- Je Körperachse wird die projizierte Fläche überlappender Rechtecke streifenweise integriert. Im Überlappungsbereich zählt der höchste lokale Widerstandsbeiwert einmal. Der resultierende Widerstand wächst quadratisch mit der Geschwindigkeit. Die Flächenkräfte von Tragflächen und Leitwerken werden zusätzlich am jeweiligen Hebelarm aus lokaler Anströmung, Einstellwinkel und Klappenausschlag berechnet.
- Der Simulationskern enthält keine Prüfung auf ein Auto, Flugzeug oder auf den Namen einer Vorlage. Die Beispiele in `src/core/fixtures.js` liefern ausschließlich Bauteildaten. `src/core/assembly.js` enthält Maße und Montage, `src/core/mechanics.js` die Verbindungen und Trägheiten. `src/three/precision.js` erzeugt die Darstellung. `src/web/precision.js` übersetzt Eingaben in Werkstattbefehle.

## Reproduzierbare Vergleiche

`npm ci`, dann `npm test`. Für die Browserprüfung Chromium über Playwright installieren. `npm run check:precision` prüft die Werkstatt, das Einfügen, Spiegeln, Neuladen und die Fahrtansicht. `SKIN=yard npm run check:precision` prüft die zweite Darstellung. Mit `SHOT` als Pfad werden Vergleichsbilder abgelegt.

Der Fahrversuch läuft mit 60 Eingabeschritten pro Sekunde und vier Physikschritten je Eingabe. Gemessen wird mit dem vorgeschlagenen Pult und unveränderter Beladung. Das Ergebnis ist ein Simulationsmesswert. Es gibt keine Kalibrierung auf ein bestimmtes Serienfahrzeug.

| Versuchsaufbau | Messwert |
| --- | ---: |
| GT, 0 bis 100 km/h im ersten Gang | 5,57 s |
| GT, Bremsweg ab 50 km/h bis unter 0,1 m/s | 10,85 m |
| GT und Trail nach zehn Sekunden W ohne Schalten | 142 und 97 km/h |
| Kestrel, Startstrecke mit W bzw. W + ↓ | 120 und 97 m |
| Dart, Startstrecke mit W bzw. W + ↓ | 153 und 133 m |

`node --test test/fleet.test.js` prüft alle vier Vorlagen im aktuellen Modell. Der Flugversuch misst ab Streckenmeter 0 bis 5 cm Höhe und prüft anschließend bis Sekunde 15, dass die Maschine in der Luft bleibt.

Im Lenkversuch beginnen beide Fahrzeuge mit 16 m/s. Nach einer halben Sekunde ohne Antrieb folgen zwei Sekunden A oder D. Das Geländeprofil verwendet 300 m Versatz in beiden Achsen. Beim Linkslenken mit 100 % Verstärkung unterschritt ein Vorderrad die Lastschwelle von 1 N beim GT in 59 von 600 Schritten und beim Trail in 0 von 600 Schritten. Die Drehung um die Hochachse betrug rund 58° und 70°. Mit 50 % Verstärkung waren es 59° und 70°. Zusätzlich prüft der Test den Lenkwinkel beider Vorderräder bei 0, 60 und 100 km/h.

### Kurvenflug mit dem vorgeschlagenen Pult

W ab Start halten. Bei Kestrel ab Sekunde 10, bei Dart ab Sekunde 13 zusätzlich D für 3 s halten. Die Tabelle zeigt die Änderung der Nasenrichtung und der horizontalen Bewegungsrichtung, die Schräglage beim Loslassen und den seitlichen Versatz gegenüber dem Weiterflug mit konstanter Anfangsgeschwindigkeit.

| Vorlage | Nase nach rechts | Kurs nach rechts | Schräglage | Versatz |
| --- | ---: | ---: | ---: | ---: |
| Kestrel | 29,1° | 24,3° | 42,9° | 13,3 m |
| Dart | 20,4° | 21,1° | 44,0° | 15,3 m |

Der Test wiederholt das Manöver mit A und prüft in beiden Richtungen, dass die Schräglage zwei Sekunden nach dem Loslassen unter 0,18 rad liegt.

Ein zweiter Versuch prüft die nutzbare Fläche der Karte. Ab 1 m Flughöhe bleibt D bei vollem Schub gedrückt. Beide Flugzeuge müssen ihren Kurs über Grund um volle 360° ändern, in der Luft bleiben und die Kartengrenzen einhalten. [Weitere Messungen mit unterschiedlichen Eingaben](KURVEN.md).

`npm run check:stick` prüft in Chromium mit emuliertem iPhone 13 Pro Max im Hoch- und Querformat, dass der Schub bei rechts, links und mittig gehaltenem Stick erhalten bleibt.

`npm run study:trim` variiert Flügelposition, Einstellwinkel und Schub. `npm run check:scroll` spielt in Chromium mit einem emulierten iPhone vertikale Wischgesten und eine horizontale Einstellung durch.

Die Werte prüfen Kausalität und reproduzierbares Verhalten. Ein Nutzertest muss separat messen, wie lange Einsteiger für eine funktionierende Achse brauchen, wie häufig sie Fehlmontagen selbst erkennen und ob ihnen die Aufgabe Spaß macht. Die Fünf-Minuten-Grenze ist noch offen.

## Quellen und Grenzen

- [CadQuery, Assembly constraints](https://github.com/CadQuery/cadquery/blob/master/doc/assy.rst) und [FreeCAD, AssemblyObject](https://github.com/FreeCAD/FreeCAD/blob/main/src/Mod/Assembly/App/AssemblyObject.h) zeigen die Montage über Ebenen, Achsen und Gelenke sowie die Neuberechnung von Positionen.
- [Jolt, WheelSettings](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/Vehicle/Wheel.h) trennt Aufhängungspunkt, Lenkachse und Radgeometrie. [Jolt, WheeledVehicleController](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/Vehicle/WheeledVehicleController.h) beschreibt unter anderem Radträgheit, Schlupf und Bremsmoment.
- [PhysX, Fahrzeugkomponenten](https://github.com/NVIDIAGameWorks/PhysX/blob/4.1/physx/include/vehicle/PxVehicleComponents.h) beschreibt die Abhängigkeit der Lenkgeometrie von Spur und Achsabstand sowie die getrennten Motorkenngrößen.
- [JSBSim, C172P](https://github.com/JSBSim-Team/jsbsim/blob/master/aircraft/c172p/c172p.xml) liefert einen Größenvergleich mit rund 16,2 m² Tragfläche und 10,9 m Spannweite sowie getrennten Auftriebs- und Widerstandstermen. Das Beispiel in Werkfeld hat zwei Schubdüsen und ist kein Nachbau der Cessna.

Die Quellen dienen als technische Referenz. Die Simulation nutzt vereinfachte Reibung und Motorcharakteristik, eine quasistatische Federung und eine begrenzte Fluglage. Die Aufhängung beschreibt die Wirkung einer Radführung ohne die Bewegung jedes einzelnen Querlenkers. Die Karosserie wird durch Hüllmaße angenähert. Lokale Verwirbelungen, freie Gelenkbewegung, Reifentemperaturen, Verformung und Bruch werden nicht berechnet.
