# Präzisionsmontage

[Road](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=road) · [Air](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=air) · [Mit einem Akku beginnen](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=blank)

## Vom Aufbau zum einzelnen Bauteil

Unter **My build** liegt zunächst der Akku. Rechts zeigt **Assembly** passende Vorschläge. „Steering axle“, „Powered axle“ und „Pilot seat“ ergeben in drei Schritten einen fahrbereiten Unterbau. Alternativ lässt sich auf derselben Grundplatte ein Tragflächenpaar montieren. Beim Überfahren erscheint die Baugruppe im Modell. Ein Klick verbaut alle zugehörigen Teile und verrechnet deren Material. Einmal Rückgängig nimmt die ganze Gruppe zurück.

Jeder Vorschlag ist eine Stückliste mit relativen Anschlüssen. Die Montage hinterlässt gewöhnliche Einzelteile. Die Übersicht fasst sie anhand der Befestigungen zusammen. Mit F oder Doppelklick öffnest du den Zweig bis zur nächsten Verzweigung. Ein weiterer Schritt zeigt das Bauteil, seine direkten Nachbarn und alle Einstellungen. Esc führt zurück, C zur ganzen Maschine. Das funktioniert auch für eigene Konstruktionen.

An einer tragenden Fläche rastet der Versatz auf einer Montageschiene ein. Neben dem Mittelpunkt, den Kanten und bestehenden Positionen gibt es je nach Größe Schritte von fünf oder zehn Zentimetern. Wellenverbindungen und Scharniere bleiben beim Einsetzen zentriert. Die Vorschau prüft die Anschlussrichtung und den Platz. Eine passende Form garantiert noch keine ausreichende Leistung, Traktion oder Flugstabilität.

## Drei kurze Versuche

1. **Ein Radmodul bauen.** In My build den Akku wählen. Mit T und 2 die Welle holen, links am Punkt oder über Left ansetzen. T zweimal und 3 wechseln zum Rad, wieder links anbringen. Im Inspektor über den Pfeil zurück zur Welle. T zweimal und 3 holen die Federung. „Left · Insert“ schiebt sie zwischen Welle und Rad. Die Welle auswählen und „Mirror branch“ drücken. Das Gegenstück entsteht in einem Schritt. Ctrl/Cmd + Z nimmt die ganze Spiegelung zurück.
2. **Federung vergleichen.** In Road mit X die Hülle ausblenden. Die Federung auswählen, die angezeigte Radlast und den Federweg bei Stillstand ablesen. Die Federrate erhöhen. Mit „Tune opposite side“ verändert sich die andere Seite mit. Über „All adjustments“ Dämpfung und Federweg anpassen. Auf der Teststrecke über die Bodenwellen fahren und die Unterschiede vergleichen.
3. **Die Startstrecke vergleichen.** In Air die Haupttragfläche auswählen und „Tune opposite side“ aktiv lassen. Mit 6°, 7° und 8° Einstellwinkel den Start wiederholen. Im Cockpit startet „Save & launch“ den Feldversuch. E zum Einsteigen, W gedrückt halten. Die Maschine hebt ohne automatische Höhensteuerung ab. ↓ zieht hoch, ↑ drückt die Nase herunter, A und D bewegen die Querruder. C wechselt die Ansicht. Der Versuch endet an den Grenzen des Testgeländes.

Über T wechselt das Fach. „Chassis“ enthält auch die passive Verkleidung. Mit Breite, Länge, Höhe, Verjüngung und Neigung die Hülle anpassen. „Recess“ schiebt sie über das Innenleben. „Finish“ wählt Lack, Glas oder Zierleiste. Die Hülle kommt in die Massen-, Trägheits-, Widerstands- und Kontaktberechnung. Im Cockpit-Prüfstand bleibt sie ausgeblendet, damit man die Leitungen an die richtigen Teile ziehen kann.

## Warum diese Montageform?

| Ansatz | Vorteil | Schwierigkeit im Playtest |
| --- | --- | --- |
| Feineres Weltgitter | Einfache Belegungstests | Ein 2,1 m langes Teil umfasst bei 1 cm Raster 210 Längenschritte. Der Spieler muss ein Ziel zwischen vielen gleichartigen Punkten treffen. |
| Freie Gelenke und Gleichungslöser | Auch geschlossene kinematische Ketten möglich | Zusätzliche Freiheitsgrade und widersprüchliche Zwangsbedingungen beim Ziehen |
| Befestigungsbaum und getrennte Wirkverbindungen | Höchstens sechs Vorschläge am gewählten Teil. Maße und Versatz bleiben änderbar. | Ein starrer Befestigungspfad je Teil. Keine frei schwingenden Mehrlenker. |

Werkfeld verwendet den dritten Ansatz. Ein Teil trägt eine stabile Kennung, das übergeordnete Teil, eine Montagefläche, zwei tangentiale Versätze und seine eigenen Parameter. Die Flächenrichtungen beziehen sich auf das Baukoordinatensystem. Die Maße stammen aus dem lokalen Bauteilsystem. Eine Drehung ändert die Anschlüsse und die Ausdehnung des Bauteils. Der Befestigungsbaum wird bei Änderungen neu ausgewertet. Fehlende Überlappung der Montageflächen, sich durchdringende Festkörper und Zyklen brechen den Befehl ab. Eine Hülle darf Mechanik umschließen. Das Einfügen eines Durchgangsteils erhält bestehende Kennungen und Steuerleitungen. Eine Spiegelung verbraucht Teile und erzeugt neue Anschlüsse. Bereits gespeicherte Pulte müssen für neue Aktoren ergänzt werden.

**My build**, **Road** und **Air** werden separat gespeichert. Bisherige metrische Entwürfe bleiben erhalten. Die früheren Einstiege „antrieb“ und „fahrwerk“ öffnen Road, „flug“ öffnet Air. Falls in diesem Browser noch Rasterentwürfe liegen, bietet „Earlier builds“ eine JSON-Sicherung an. Zusammenhängende Entwürfe, deren Geometrie sich kollisionsfrei auflösen lässt, können als Kopie in den gerade offenen Speicherplatz importiert werden. Dabei ändern sich Maße und eventuell die mechanische Wirkung. Vor dem Import den Zielplatz wählen und anschließend Antrieb und Verkabelung prüfen. Rückgängig stellt den vorherigen Entwurf innerhalb der Sitzung wieder her. Die ursprünglichen Rasterdaten bleiben unverändert.

## Physikalische Regeln

- Die Geometrie bestimmt Schwerpunkt, Hebelarme und Trägheit nach dem Satz von Steiner. Die starre Baugruppe besitzt gemeinsame Bewegungsgleichungen. Rad, Feder, Bremse, Motor und Lenkung haben jeweils eigene Eigenschaften.
- Für die Übertragung müssen zwei passende Portzentren aufeinanderliegen. Das starre Netz teilt Winkelgeschwindigkeiten. Die Übersetzung koppelt zwei Wellen. Das offene Differential koppelt den Eingang an den Mittelwert beider Abgänge. Räder bleiben ohne Drehmomentquelle passiv.
- Die Stützebene wird mit Einfederung, Dämpfung, Anschlägen und Lastverlagerung gelöst. Haftung begrenzt Längs- und Querimpulse gemeinsam. Für lenkbare Räder liefert der Abstand zu fest ausgerichteten Rädern den Ackermann-Ausgleich. Bei 2,40 m Radstand und 1,53 m Spurweite folgt aus 32° mittlerem Einschlag ein kinematischer Radius von 3,84 m an der Hinterachsmitte.
- Je Körperachse wird die projizierte Fläche überlappender Rechtecke streifenweise integriert. Im Überlappungsbereich zählt der höchste lokale Widerstandsbeiwert einmal. Der resultierende Widerstand wächst quadratisch mit der Geschwindigkeit. Die Flächenkräfte von Tragflächen und Leitwerken werden zusätzlich am jeweiligen Hebelarm aus lokaler Anströmung, Einstellwinkel und Klappenausschlag berechnet.
- Der Simulationskern enthält keine Prüfung auf ein Auto, Flugzeug oder auf den Namen einer Vorlage. Die Beispiele in `src/core/fixtures.js` liefern ausschließlich Bauteildaten. `src/core/assembly.js` enthält Maße und Montage, `src/core/mechanics.js` die Verbindungen und Trägheiten. `src/three/precision.js` erzeugt die Darstellung. `src/web/precision.js` übersetzt Eingaben in Werkstattbefehle.

## Reproduzierbare Vergleiche

`npm ci`, dann `npm test`. Für die Browserprüfung Chromium über Playwright installieren. `npm run check:precision` prüft die Werkstatt, das Einfügen, Spiegeln, Neuladen und die Fahrtansicht. `SKIN=yard npm run check:precision` prüft die zweite Darstellung. Mit `SHOT` als Pfad werden Vergleichsbilder abgelegt.

Der Fahrversuch läuft mit 60 Eingabeschritten pro Sekunde und vier Physikschritten je Eingabe. Gemessen wird mit dem vorgeschlagenen Pult und unveränderter Beladung. Das Ergebnis ist ein Simulationsmesswert. Es gibt keine Kalibrierung auf ein bestimmtes Serienfahrzeug.

| Versuch | Messwert |
| --- | ---: |
| Road, Masse einschließlich Sitz und Hülle | 1.165 kg |
| Road, 0 bis 50 km/h im ersten Gang | 2,98 s |
| Road, Bremsweg ab 50 km/h bis unter 0,1 m/s | 11,93 m |
| Road, Verhältnis von Geschwindigkeit zu Gierrate bei Langsamfahrt | 3,95 m |
| Air, 5 cm Höhe über Grund, Start bei Streckenmeter 0 | 336,52 m |
| Air, Geschwindigkeit beim Abheben | 41,35 m/s |

`npm run study:trim` vergleicht sieben Anordnungen mit **30** Eingabeschritten pro Sekunde, gleichem Startzustand und 22 Sekunden Vollschub. Die andere Schrittweite erklärt die kleine Abweichung zur Feldprüfung mit 60 Hz. Die Auswahl bevorzugt bei 7° Einstellwinkel eine Startstrecke unter 350 m auf der bis Streckenmeter 420 reichenden Piste und möglichst wenig Aufnicken.

| Flügelposition z | Einstellwinkel | Schub je Düse | Startstrecke | Max. Betrag des Nickwinkels |
| ---: | ---: | ---: | ---: | ---: |
| +0,02 m | 7° | 1.650 N | 333,14 m | 26,81° |
| −0,10 m | 7° | 1.650 N | 334,70 m | 20,09° |
| **−0,19 m** | **7°** | **1.650 N** | **337,65 m** | **15,80°** |
| −0,19 m | 7° | 1.350 N | 435,36 m | 8,76° |
| −0,19 m | 6° | 1.650 N | 401,20 m | 13,16° |
| −0,19 m | 8° | 1.650 N | 291,78 m | 16,96° |
| −0,19 m | 9° | 1.650 N | 257,46 m | 17,76° |

Die Werte prüfen Kausalität und reproduzierbares Verhalten. Ein Nutzertest muss separat messen, wie lange Einsteiger für eine funktionierende Achse brauchen, wie häufig sie Fehlmontagen selbst erkennen und ob ihnen die Aufgabe Spaß macht. Die Fünf-Minuten-Grenze ist noch offen.

## Quellen und Grenzen

- [CadQuery, Assembly constraints](https://github.com/CadQuery/cadquery/blob/master/doc/assy.rst) und [FreeCAD, AssemblyObject](https://github.com/FreeCAD/FreeCAD/blob/main/src/Mod/Assembly/App/AssemblyObject.h) zeigen die Montage über Ebenen, Achsen und Gelenke sowie die Neuberechnung von Positionen.
- [Jolt, WheelSettings](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/Vehicle/Wheel.h) trennt Aufhängungspunkt, Lenkachse und Radgeometrie. [Jolt, WheeledVehicleController](https://github.com/jrouwe/JoltPhysics/blob/master/Jolt/Physics/Vehicle/WheeledVehicleController.h) beschreibt unter anderem Radträgheit, Schlupf und Bremsmoment.
- [PhysX, Fahrzeugkomponenten](https://github.com/NVIDIAGameWorks/PhysX/blob/4.1/physx/include/vehicle/PxVehicleComponents.h) beschreibt die Abhängigkeit der Lenkgeometrie von Spur und Achsabstand sowie die getrennten Motorkenngrößen.
- [JSBSim, C172P](https://github.com/JSBSim-Team/jsbsim/blob/master/aircraft/c172p/c172p.xml) liefert einen Größenvergleich mit rund 16,2 m² Tragfläche und 10,9 m Spannweite sowie getrennten Auftriebs- und Widerstandstermen. Das Beispiel in Werkfeld hat zwei Schubdüsen und ist kein Nachbau der Cessna.

Die Quellen dienen als technische Referenz. Die Simulation nutzt vereinfachte Reibung und Motorcharakteristik, eine quasistatische Federung und eine begrenzte Fluglage. Die Aufhängung beschreibt die Wirkung einer Radführung ohne die Bewegung jedes einzelnen Querlenkers. Die Karosserie wird durch Hüllmaße angenähert. Lokale Verwirbelungen, freie Gelenkbewegung, Reifentemperaturen, Verformung und Bruch werden nicht berechnet.
