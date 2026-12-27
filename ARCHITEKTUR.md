# Baukasten und Darstellung

Zwei Clients können dieselbe Konstruktion auswerten. Ein Browser erzeugt daraus eine bedienbare 3D-Szene. Die Tests spielen identische Eingaben ohne Grafik und ohne DOM ab.

## Schichten

| Bereich | Verantwortung | Darf zugreifen auf |
| --- | --- | --- |
| [src/core](src/core/index.js) | Bauteilkatalog, Kommandos, Inventar, Verbindungen, Cockpit, Signale, Kräfte, Bewegung, Interaktion und Ziele | Nur eigene Module und JavaScript |
| [src/world](src/world/coast.js) | Höhenfunktion, Straßen, Grenzen, Stationen und feste Hindernisse der Küstenkarte | Nur eigene Module und JavaScript |
| [src/three](src/three/index.js) | 3D-Ansichten, Kamera, Picking, Animation, Licht und Skins | Öffentliche Kern-API, übergebene Karten und Grafikbibliotheken |
| [src/web](src/web) | Spielablauf im Browser, Maus, Tasten, Touch, Editor, deutsche Texte, HUD, Speicherung, Audio und Auswahl des Skins | Öffentliche Kern- und Renderer-API, Kartendaten und Browser |

Der Browser stellt die Abhängigkeiten zusammen. Ein anderer 3D-Client kann direkt die Kern-API und Karten verwenden. Ein anderer Three.js-Look kann zusätzlich die Kamera-, Picking- und Animationsadapter weiterverwenden.

## Datenfluss

1. Ein Bauzustand besteht unter anderem aus Bestand und einer Liste von Modulen. Der stabile Katalogindex ist die gespeicherte ID. Positionen bezeichnen Zellen in Metern, die Richtung ist ein Index in `dirs`. Nachbarn teilen eine Verbindung. Die Geometrie eines Modells beeinflusst weder Kosten noch Kollisionsprüfung.
2. `createWorkshop` besitzt Inventar und Historie. Änderungen laufen über Kommandos wie `place`, `rotate`, `remove`, `collect` und `undo`. Der Client übersetzt einen Mausklick in Zelle oder Modulindex und einen Fehlercode in einen Hinweis.
3. Der Steuersitz verarbeitet Eingabesignale und verknüpft Instrumentenwerte mit Ausgängen. `outputs` liefert pro Listenplatz ein eingefrorenes Objekt mit `kind`, `blocked` und `output`. Die Reihenfolge gilt für einen Aufbau. Nach Umbau wird die Zuordnung neu erzeugt.
4. `quickTest` und `createField` nutzen dasselbe Kraftmodell. Die Welt ergänzt Laufen, Einsteigen, Stationsfortschritt und Kollisionen. Zeit kommt vom aufrufenden Client. Die Simulation begrenzt einen Schritt auf 90 ms und integriert in vier Teilschritten.
5. Die Ansichten lesen Zustandsbilder. Die Maschine erhält Position und Drehung, die Teile erhalten Leistung und Bewegung. Lokale Achsen, Kupplungen, Rotorphasen, Licht und Effekte liegen im Renderer. Beim Wechsel wird die Ansicht ersetzt. Die laufende Simulation und der Controller bleiben bestehen. Die Darstellungswahl liegt separat vom Spielstand im Browser.

## Minimaler Client ohne Grafik

Vom Repository-Stamm mit Node.js als ES-Modul ausführbar.

```js
import { createField, loan } from "./src/core/index.js"
import { coastMap } from "./src/world/coast.js"

const game = createField(loan(), coastMap)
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
- `module3(id)` liefert jedes Mal ein eigenes Objekt. +Y zeigt nach oben, +Z nach vorn. Die gemeinsame Animation sucht die Radachse unter `axle` und den Rotorkopf unter `rotor`. Alternative Montage, Nachbarverbindungen, Bodenkontakt, Kameralinse, Materialladen und Effektkette sind optionale Funktionen oder Werte im Adapter. Das sind Konventionen des Three.js-Clients.
- Namen und CSS in [theme.js](src/web/theme.js) und [skins.css](src/web/skins.css) ergänzen. Präsentationsdaten gehören weder in den Katalog noch in gespeicherte Baupläne.

## Prüfen

`npm test` prüft unter anderem die Imports der Schichten und vergleicht 180 Fahrtzustände ohne Ansicht, mit beiden Modellsätzen und bei einem Wechsel während der Fahrt. Für WebGL, Texturen und Shader gibt es zusätzlich [den Bildvergleich](BILDPRUEFUNG.md). Die Quelltextprüfung ist eine Leitplanke für statisch erkennbare Abhängigkeiten. Sie ersetzt keine Prüfung des Datenflusses bei neuen Schnittstellen.

## Grafik und Speicher

Beide Geräteklassen verwenden denselben Adapter. Der [Web-Client](src/web/graphics.js) wählt die Texturauflösung vor dem ersten Asset-Abruf. Der [WebGL-Test](src/three/probe.js) verwendet die spätere Spielfläche. Die Texturstufe bestimmt nur das Basisverzeichnis im Asset-Loader. Der Renderer bekommt keine Geräteklasse übergeben.

Die [Auflösungsberechnung](src/three/resolution.js) trennt CSS-Koordinaten und interne Pixel. Der Auflösungswechsel passt den gemeinsamen Renderer und die bildschirmbezogenen Effektpuffer an. Beide Szenen, die Steuerung und der Simulationszustand bleiben erhalten.

Die Küstenansicht kann mit `updateVegetation(camera)` die Instanzen für die aktuelle Kamera vorbereiten. Die Werft behält die räumlich geschichtete Krone und ihren Schatten bei und ergänzt im Nahbereich echte Äste und Nadeln. Die Sichtbarkeit fließt weder in die Karte noch in Kollisionen ein.
