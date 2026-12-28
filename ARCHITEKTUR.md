# Baukasten und Darstellung

Zwei Clients können dieselbe Konstruktion auswerten. Ein Browser erzeugt daraus eine bedienbare 3D-Szene. Die Tests spielen identische Eingaben ohne Grafik und ohne DOM ab.

## Schichten

| Bereich | Verantwortung | Darf zugreifen auf |
| --- | --- | --- |
| [src/core](src/core/index.js) | Bauteilkatalog, Kommandos, Inventar, Verbindungen, Cockpit, Signale, Kräfte, Bewegung, Interaktion und Ziele | Nur eigene Module und JavaScript |
| [src/world](src/world/coast.js) | Höhenfunktion, Straßen, Grenzen, Stationen und feste Hindernisse der Küstenkarte | Nur eigene Module und JavaScript |
| [src/three](src/three/index.js) | 3D-Ansichten, Kamera, Picking, Animation, Licht und Skins | Öffentliche Kern-API, übergebene Karten und Grafikbibliotheken |
| [src/web](src/web) | Spielablauf im Browser, Maus, Tasten, Touch, Editor, englische Texte, HUD, Speicherung, Audio und Auswahl des Skins | Öffentliche Kern- und Renderer-API, Kartendaten und Browser |

Der Browser stellt die Abhängigkeiten zusammen. Ein anderer 3D-Client kann direkt die Kern-API und Karten verwenden. Ein anderer Three.js-Look kann zusätzlich die Kamera-, Picking- und Animationsadapter weiterverwenden.

## Mechanik

[Die Bauregeln und Experimente](MECHANIK.md) sind für beide Skins identisch. Der [Katalog](src/core/catalog.js) enthält ausschließlich Fachwerte. [structure.js](src/core/structure.js) liefert Anschlussprüfung und Strombedarf. [mechanics.js](src/core/mechanics.js) übersetzt einen Bauzustand in Wellen, Scharniere, Kontaktpunkte, Schwerpunkt und Trägheit. [dynamics.js](src/core/dynamics.js) integriert diesen Graphen mit dem aktuellen Signalzustand. Beim Umbau wird der Graph neu erzeugt. Während des Betriebs ändern sich die Zustandswerte. Die Laboraufbauten sind normale Listen von Bauteilen. [transmission.js](src/core/transmission.js) trennt starre Wellenabschnitte von den Zwangsbedingungen zwischen ihnen. [ground.js](src/core/ground.js) koppelt die Wellen über Reibung an die Kontaktpunkte. Das Gelände liefert nur Rauheit und Haftung. Übersetzungen, Lastverteilung und der [Bremsversuch](FAHRWERK.md) bleiben unabhängig von den Skins.

## Datenfluss

1. Ein Bauzustand besteht unter anderem aus Bestand und einer Liste von Modulen. Der stabile Katalogindex ist die gespeicherte ID. Das Feld `m` enthält den Montageschlüssel, die Referenz auf das tragende Teil, die Fläche, den Versatz und Parameter. Die Montage bestimmt die Position in Metern. Die Richtung ist ein Index in `dirs`. Die Geometrie eines Modells beeinflusst weder Kosten noch Kollisionsprüfung.
2. `createWorkshop` besitzt Inventar und Historie. Änderungen laufen über Kommandos wie `place`, `rotate`, `remove`, `collect` und `undo`. Der Client übersetzt einen Mausklick in Anschluss oder Modulindex und einen Fehlercode in einen Hinweis.
3. Der Steuersitz verarbeitet Eingabesignale und verknüpft Instrumentenwerte mit Ausgängen. `outputs` liefert pro Listenplatz ein eingefrorenes Objekt mit `kind`, `blocked`, `output` und je nach Fähigkeit auch `network`, `angle`, `omega`, `spin`, `torque`, `lift`, `force` und `issue`. Die Kraftvektoren stehen in lokalen Koordinaten und werden erst im Client auf das Bild projiziert. Die Reihenfolge gilt für einen Aufbau. Nach Umbau wird die Zuordnung neu erzeugt.
4. `testBench` und `createField` nutzen dasselbe Kraftmodell. Die Welt ergänzt Laufen, Einsteigen, Stationsfortschritt und Kollisionen. Zeit kommt vom aufrufenden Client. Die Simulation begrenzt einen Schritt auf 90 ms und integriert in vier Teilschritten.
5. Die Ansichten lesen Zustandsbilder. Die Maschine erhält Position und Drehung, die Teile erhalten Leistung und Bewegung. Der Renderer übersetzt die berechneten Winkel und Drehzahlen in lokale Transformationen und gestaltet Licht und Effekte. Beim Wechsel wird die Ansicht ersetzt. Die laufende Simulation und der Controller bleiben bestehen. Die Darstellungswahl liegt separat vom Spielstand im Browser.

## Befehle und Eingaben

1. [commands.js](src/web/commands.js) ordnet Kürzel einem aktiven Bereich zu. Werkstatt, Cockpit und Spielwelt können dieselbe Taste verschieden verwenden. Schaltflächen binden dieselben Aktionen. Jede Ansicht besitzt ihre eigenen Empfänger. Eine Eingabe im Namensfeld, ein offener Dialog und eine laufende Tastenbelegung haben Vorrang. Die frei konfigurierbaren Maschinenbefehle bleiben beim Controller.
2. [pointer.js](src/web/pointer.js) unterscheidet Klick und Ziehen anhand des Wegs in CSS-Pixeln. Ein einmal überschrittener Schwellwert bleibt bis zum Loslassen gesetzt. Der Adapter [workshopInput.js](src/web/workshopInput.js) übernimmt Gesten am Teil vor der Kamerasteuerung. Die Kamera behält den freien Raum und die Mehrfingergesten. Nur der 3D-Adapter kennt Kameraprojektion und Treffergeometrie.
3. [construction.js](src/web/construction.js) hält den vorläufigen Bedienzustand ohne DOM und Grafik. Eine Bewegung übernimmt die Identität des Originals erst mit der finalen Platzierung. Im Entwurf wird das Original am alten Ort ausgeblendet. Der echte Bauzustand bleibt bis zum Ablegen unverändert. Damit laufen Ziehen, G mit Zielklick und die Touch-Schritte durch dieselbe Operation. Eine Kopie übernimmt ausschließlich Bauart und Ausrichtung.
4. [workshop.js](src/core/workshop.js) prüft Verbindung, Material und Einbauort. Ein erfolgreicher Vorgang ergibt genau einen Verlaufseintrag, eine ungültige Platzierung oder Rückkehr an dieselbe Stelle mit gleicher Richtung keinen. Eine neue Änderung verwirft den Wiederherstellungsverlauf. Im Gelände eingesammelte Vorräte und erreichte Ziele überleben das Rückgängigmachen von Montagevorgängen. Die Historie bleibt auf die Sitzung beschränkt.

Die [Vertragstests](test/input.test.js) laufen ohne Browser. Der [Browsertest](tools/input-check.mjs) verwendet echte Zeiger- und Tastaturereignisse und vergleicht den gespeicherten Bauzustand für dieselbe Radmontage per Maus und per Touch.

## Prüfstand und Verkabelung

- [bench.js](src/core/bench.js) arbeitet mit dem Entwurf eines Pults. Eine Mehrfachauswahl ist eine Menge stabiler Modul-IDs. `connectTargets` ergänzt fehlende Leitungen für das gewählte Signal. Der Spielstand enthält gewöhnliche Verbindungen und keine Kamera- oder Auswahlzustände. `relativeToSeat` bestimmt die räumliche Seite unabhängig von der Ansicht.
- `testBench` verbindet den normalen Controller mit `advanceDrive` aus [simulation.js](src/core/simulation.js). Dieselbe Funktion bewegt die Maschine in der Welt. Das Testen beginnt auf einer freien Ebene und verändert weder die Weltposition noch den Fortschritt. Der separate `pulse` führt 60 Schritte mit je 1/60 s aus. `trace` erklärt im aktuellen Schritt die Beiträge der Instrumente und die Begrenzung eines Ausgangs. Die [Tests](test/bench.test.js) vergleichen die Zustände des Prüfstands und der Spielwelt einschließlich aller vier Sitzrichtungen.
- [benchView.js](src/three/benchView.js) nutzt die Module und Animationen von `machineView`, projiziert Anschlüsse und Kraftrichtungen und liefert beim Anklicken einen Modulindex. Die Ansicht leiht den vorhandenen WebGL-Renderer bis zum Schließen des Editors aus. Die Welt pausiert währenddessen.
- [wiring.js](src/web/wiring.js) übernimmt Zeigergesten, Beschriftungen, Kabel und Auswahl. [editor.js](src/web/editor.js) verwaltet die Entwurfshistorie. Erst Speichern schreibt den Entwurf auf den Sitz. [trial.js](src/web/trial.js) ist ein optionaler Beobachter für das [Rotorlabor](src/core/fixtures.js). Die Übungsaufgabe wird über URL-Parameter aktiviert und kennt keinen externen Datendienst.

## Minimaler Client ohne Grafik

Vom Repository-Stamm mit Node.js als ES-Modul ausführbar.

```js
import { createField, roadLab } from "./src/core/index.js"
import { coastMap } from "./src/world/coast.js"

const game = createField(roadLab(), coastMap)
game.interact()
game.controls.key("w", true)
for (let i = 0; i < 120; i++) game.advance(1 / 60)
game.controls.key("w", false)
const { motion, supply } = game.snapshot()
console.log(motion.z, supply.modules)
```

## Dritte Darstellung hinzufügen

- In [skins.js](src/three/skins.js) einen Adapter registrieren. Die Werft trennt [Welt](src/three/yard/world.js), [Bauteile](src/three/yard/modules.js), [Figur und Instrumente](src/three/yard/crew.js) sowie [Bildaufbereitung](src/three/yard/pipeline.js). Die Bucht verwendet die einfachere direkte Ausgabe.
- `setup(scene)` setzt Licht. `landscape(scene)` baut die Werkbank. `coast(map, renderer)` liefert Szene und Sonne. `character()` erzeugt eine Figur mit `root` und `pose`. `hardware` instanziiert Instrumente und gibt eine Funktion zur Aktualisierung zurück.
- `module3(id)` liefert jedes Mal ein eigenes Objekt. +Y zeigt nach oben, +Z nach vorn. Die gemeinsame Animation sucht die Radachse unter `axle` und den Rotorkopf unter `rotor`. Die Welle heißt `spindle`, das Lenkgelenk `knuckle` und das Klappenscharnier `hinge`. Alternative Montage, Nachbarverbindungen, Bodenkontakt, Kameralinse, Materialladen und Effektkette sind optionale Funktionen oder Werte im Adapter. Das sind Konventionen des Three.js-Clients.
- Namen und CSS in [theme.js](src/web/theme.js) und [skins.css](src/web/skins.css) ergänzen. Präsentationsdaten gehören weder in den Katalog noch in gespeicherte Baupläne.

## Prüfen

`npm test` prüft unter anderem die Imports der Schichten und vergleicht 180 Fahrtzustände ohne Ansicht, mit beiden Modellsätzen und bei einem Wechsel während der Fahrt. Für WebGL, Texturen und Shader gibt es zusätzlich [den Bildvergleich](BILDPRUEFUNG.md). Die Quelltextprüfung ist eine Leitplanke für statisch erkennbare Abhängigkeiten. Sie ersetzt keine Prüfung des Datenflusses bei neuen Schnittstellen.

## Grafik und Speicher

Beide Geräteklassen verwenden denselben Adapter. Der [Web-Client](src/web/graphics.js) wählt die Texturauflösung vor dem ersten Asset-Abruf. Der [WebGL-Test](src/three/probe.js) verwendet die spätere Spielfläche. Die Texturstufe bestimmt nur das Basisverzeichnis im Asset-Loader. Der Renderer bekommt keine Geräteklasse übergeben.

Die [Auflösungsberechnung](src/three/resolution.js) trennt CSS-Koordinaten und interne Pixel. Der Auflösungswechsel passt den gemeinsamen Renderer und die bildschirmbezogenen Effektpuffer an. Beide Szenen, die Steuerung und der Simulationszustand bleiben erhalten.

Die Küstenansicht kann mit `updateVegetation(camera)` die Instanzen für die aktuelle Kamera vorbereiten. Die Werft behält die räumlich geschichtete Krone und ihren Schatten bei und ergänzt im Nahbereich echte Äste und Nadeln. Die Sichtbarkeit fließt weder in die Karte noch in Kollisionen ein.

## Testgelände und Startvorgang

[coast.js](src/world/coast.js) beschreibt Gelände, Wege, Landebahn, Prüfstrecken, Materialstationen und Hindernisse in Metern. [terrain.js](src/three/terrain.js) trennt die Straßenflächen vom gröberen Höhennetz. [testGround.js](src/three/testGround.js) und [chart.js](src/web/chart.js) verwenden dieselben Maße für Bodenmarkierungen und Orientierung. Die Simulation grenzt die Kollisionsprüfung über ein Raster ein. Die Kamera kann dadurch unabhängig von den Kollisionen die Sichtweite mit der Flughöhe ändern.

Die HTML-Datei verdeckt das UI bis zum ersten gerenderten Frame. Der Client setzt das Skin-Attribut vor dem Laden der Materialien. Erst nach der ersten Zeichnung der Werkstatt oder eines direkt geöffneten Cockpits hebt [theme.js](src/web/theme.js) die Abdeckung im nächsten Animationsframe auf. Die Wiederherstellung bleibt auch bei einem unterbrochenen Start erreichbar.
