# Wie die Werft glaubwürdig wird

**Entscheidung für den nächsten Playtest**
Wir behalten Three.js r180 mit WebGL 2 als Basis. Der nächste Qualitätsnachweis ist ein fertig ausgearbeiteter Abschnitt mit einem Rad, einem Träger, einem Cockpit und etwa 30 Metern Straße. Der Spieler sieht dieselben Bauteile aus der Bauansicht, zu Fuß, beim Einsteigen und während der Fahrt. Zwei echte Panoramen dienen als Umgebungsreferenzen. Für die Nahansichten fehlen noch abgestimmte Detailfotos.

[Werft ausprobieren](https://manuelkiessling.github.io/builder-playtest/?skin=yard) · [Bucht vergleichen](https://manuelkiessling.github.io/builder-playtest/?skin=bay) · [Architektur](ARCHITEKTUR.md)

## Was der laufende Versuch zeigt

Die Werft ersetzt Modelle, Montagebewegung, Figur, Cockpitoberflächen, HUD, Umgebung und Licht. Die Sonne wirft dynamische Schatten. Eine HDR-Aufnahme liefert Himmelslicht und Reflexionen. AgX bildet den Helligkeitsumfang auf den Bildschirm ab. Beton und rostiger Stahl verwenden getrennte Farbdaten, Normalen sowie eine gepackte Textur für Umgebungsverdeckung, Rauheit und Metallanteil. Die Vegetation behält geschichtete Kronen und ergänzt 3D-Geometrie im Nahbereich. Instanzierte Sträucher und Grasbüschel ergänzen den Straßenrand. Dieselbe Karte liefert beiden Darstellungen die Kollisionskörper.

Die Werft kombiniert 23 glTF-Modelldateien mit prozeduralen Teilen. Sichtbare Naben, Schrauben und Befestigungen schließen die Übergänge an den modularen Zellen. Die Reifengeometrie bleibt starr. Rahmen, Instrumente, Spielfigur und deren Bewegung sind noch erkennbar stilisiert. Der [Bildvergleich](BILDPRUEFUNG.md) beschreibt die Befunde und die nächsten Versuche.

## Lichtstudie nach dem ersten Bildvergleich

Das Leitbild für die Werft ist spätes Gegenlicht nach einem Regenschauer. Der Hof und die Straße haben eigene Sonnenstände. Die [Lichtsteuerung](src/three/yard/daylight.js) richtet den hellsten Bereich des fotografierten Himmels an der gerichteten Sonne aus. Dieselbe Rotation gilt für die Spiegelungen. Ein warmer und ein kühler Baustrahler beleuchten den Montageplatz aus festen Positionen. Mit der Kamera dreht sich kein Aufhelllicht.

[Der Dunst](src/three/yard/atmosphere.js) nutzt die Tiefe des sichtbaren Pixels und zwanzig Abfragen der Sonnenschattenkarte entlang des Blickstrahls. Dichte und Lichtanteil fallen mit Höhe und Entfernung vom Boden ab. Der erste Versuch legte einen hellen Schleier über die Nabe. Die aktuelle Fassung reduziert die Streuung in den ersten Metern. Das Verfahren ist eine Näherung für einfache Lichtstreuung mit begrenzter Reichweite.

[Der Boden](src/three/yard/pavement.js) variiert Rauheit und Farbe in Weltkoordinaten. Auf dem ebenen Hof spiegelt eine zweite Kamera die aktuelle Szene in halber Breite und Höhe. Blickwinkel, Oberflächennormale und lokale Nässe bestimmen den sichtbaren Anteil. Die gewölbte Straße nutzt die Umgebungsaufnahme und gerichtete Glanzlichter. Sie hat keine planare Spiegelung. Die Spiegelkamera entfällt auch bei orthografischer Ansicht.

Ein [tiefenabhängiger Linsenfilter](src/three/yard/lens.js) fokussiert bei Nahaufnahmen das Orbit-Ziel. Bei aktiver Anschlusswahl bleibt die Szene scharf. In der Fahrt sind die Instrumente und die Straße gleichzeitig lesbar. Eine dezente Lichtüberstrahlung ergänzt die Ausgabe im linearen Farbraum. Die [Galerie](https://manuelkiessling.github.io/builder-playtest/review/) vergleicht den vorausgehenden Werft-Stand mit der Lichtstudie. Alle Bilder sind direkte WebGL-Ausgaben.

## Welche Verfahren die Studios einsetzen

| Quelle aus der Produktion | Verfahren | Konsequenz für Werkfeld |
| --- | --- | --- |
| [DICE, GDC – Photogrammetry and Star Wars Battlefront](https://www.gdcvault.com/play/1023272/Photogrammetry-and-Star-Wars-Battlefront) | Fotogrammetrie als Teil einer künstlerisch geführten Produktion | Schotter, Bordsteine und Beton aus Scans ableiten. Mechanische Passflächen und bewegliche Teile präzise konstruieren. Beleuchtung aus den Farbtexturen entfernen, damit ein Teil in der Halle und im Freien funktioniert. |
| [Epic – Real Shading in Unreal Engine 4, PDF](https://blog.selfshadow.com/publications/s2013-shading-course/karis/s2013_pbs_epic_notes_v2.pdf) und [Materialpraxis](https://dev.epicgames.com/documentation/en-us/unreal-engine/physically-based-materials-in-unreal-engine) | Physikalisch basierte Materialien, vorgefiltertes Umgebungslicht und gemessene Materialwerte | Ein Lichtaufbau für alle Bauteile. Fingerfett und Abrieb vor allem über Rauheit zeigen. An einer abgescheuerten Lackkante wechselt die sichtbare Oberfläche zwischen Lack, Metall und Oxid. |
| [Guerrilla – GPU-Based Procedural Placement in Horizon Zero Dawn](https://www.guerrilla-games.com/read/gpu-based-procedural-placement-in-horizon-zero-dawn) | Künstler legen Regeln für die Umgebung fest. Die Engine verteilt Details um den Spieler. | Bewuchs folgt Feuchtigkeit, Böschungen und Trittspuren. Reifenlaufwege bleiben frei. Dekoration darf mit der Detailstufe verschwinden, Hindernisse bleiben im Kartenmodell. |
| [Guerrilla – The Real-Time Volumetric Cloudscapes of Horizon Zero Dawn](https://www.guerrilla-games.com/read/the-real-time-volumetric-cloudscapes-of-horizon-zero-dawn) | Wolkenformen und Beleuchtung orientieren sich an realen Himmeln und Tageszeiten. | Zunächst eine feste Wetterlage herstellen. Sonnenrichtung, Himmel, Schattenfarbe, Reflexionen und Fernkontrast müssen dasselbe Wetter zeigen. Dynamische Wolken lohnen sich bei wechselndem Wetter oder längeren Flügen. |
| [Naughty Dog – Temporal Antialiasing in Uncharted 4, SIGGRAPH 2016](https://advances.realtimerendering.com/s2016/index.html) | Zeitliche Stabilisierung der Bildfolge mit besonderer Behandlung problematischer Szenen | Drahtgitter, dünne Rotorblätter, Laub und Chromkanten in Bewegung testen. Geisterbilder bei Richtungswechseln sind ein eigenes Abnahmekriterium. |
| [Ubisoft – Ray Tracing the World of Assassin’s Creed Shadows, SIGGRAPH 2025, PDF](https://advances.realtimerendering.com/s2025/content/Advances%202025%20-%20Raytracing%20the%20world%20of%20Assassin's%20Creed%20Shadows.pdf) | Dynamische indirekte Beleuchtung mit kameranahen, gestaffelten Lichtproben, Zwischenspeichern und vereinfachter Geometrie | Pro Bereich passende Reflexionen und indirektes Licht bereitstellen. Für den ersten Übergang vom Hof in die Halle genügen vorab berechnete Lichtdaten. Das volle Verfahren ist ein eigenes Renderer-Projekt. |

## Das Auge des Spielers als Maßstab

**1. Erst ein Bauteil unter Streiflicht.** Ein gebrauchtes Antriebsrad aus drei Entfernungen fotografieren. Die Silhouette braucht Reifenwulst, Profil, Felgenbett, Nabe und sichtbare Auflagefläche. In der mittleren Entfernung zählen Fasen, Ventil, Schraubenköpfe und die Trennfuge zur Achse. Erst in der Nähe werden Gussstruktur, feine Risse und Prägungen wichtig. Große Formen modellieren, mittlere Details vom hochauflösenden Modell in Normalen und AO backen, feine Struktur über zusätzliche kachelbare Texturen lösen. Material an der Silhouette braucht echte Geometrie.

**2. Gebrauchsspuren mit Ursache.** Oft berührte Regler werden speckig. Regen sammelt sich in Vertiefungen. Unter geschützten Schraubenköpfen bleibt Lack, an Werkzeugkontaktstellen wird Metall blank. Rostspuren verlaufen unter Befestigungen nach unten. Auf dem Boden ergänzen sich großflächige Farbvariation, Reifenspuren, feine Körnung und wenige Ölflecken. Ein einheitlicher Schmutzfilter verwischt diese Unterschiede.

**3. Montage sichtbar machen.** Ein Führungsbolzen trifft die Aufnahme, eine Hülse bewegt sich bis zum Anschlag und eine Klemme schließt. Die Kontaktflächen folgen dem bereits festgelegten Raster. Spieler montieren weiterhin ein einziges Modul. Die Grafik kann eine Verriegelung mit mehreren beweglichen Teilen zeigen. Ein neuer Skin liest dieselben Anschlusspositionen. Die Physik wartet auf keinen Animationsclip.

**4. Gewicht und Maßstab.** Ein kontrollierter Griff zum Hebel, der Weg bis zum Anschlag und die Bewegung der Kleidung tragen in der Ich-Perspektive mehr zur Glaubwürdigkeit bei als zusätzliche Landschaftsdetails. Für Hände und Füße eignen sich Animationsclips mit inverser Kinematik zu markierten Griff- und Trittpositionen. Kameravibration aus der Bewegung ableiten, Eingabe und Zielpunkt stabil halten. Bei einem Profilrad muss die optische Winkelgeschwindigkeit zur zurückgelegten Strecke passen.

**5. Spielbarkeit in der Nahaufnahme.** Den Blick beim Bauen optional in eine perspektivische Nahansicht führen. Die heutige orthografische Übersicht bleibt für präzises Platzieren nützlich. Kontrast und scharfe Beschriftung am aktiven Anschluss erhalten. Kleine Markierungen, Gravuren und eine lokale Hervorhebung reichen. Tiefenunschärfe und Bewegungsunschärfe bei aktiver Montage ausschalten. Körnung, Vignette, Bloom und Farbsäume nur nach einem direkten Vergleich einsetzen.

## Umsetzung mit unserem Stack

### Modelle und Materialien

- In Blender im Metermaß arbeiten. Pro Modul eine GLB-Datei mit lokalem Ursprung, dokumentierter Vorwärtsachse, beweglichen Unterobjekten und drei Detailstufen erstellen. Für die Spiellogik bleibt ein Modul genau eine belegte Zelle. Radachse und Rotor brauchen eigene Drehpunkte. Die Kollisionsform bleibt unabhängig vom sichtbaren Mesh.
- Statische Flächen und die bewegliche Maschine getrennt behandeln. Für feste Hallen sind gebackene Licht- und Kontaktinformationen sinnvoll. Bei frei versetzbaren Teilen nur Eigenverschattung backen. Ein Schatten des alten Nachbarteils darf nach dem Ausbau nicht sichtbar bleiben.
- Farbtexturen und farbige Emission in sRGB lesen. Normalen, Rauheit, Metallanteil und AO als Daten behandeln. Bei glTF liegt AO in Rot, Rauheit in Grün und Metallanteil in Blau. Für Normalen die OpenGL-Konvention verwenden. Lack, Gummi und Rost sind an der Oberfläche überwiegend nichtmetallisch. Blankes Metall erhält eine metallische Antwort. Für klar lackierte Flächen gezielt eine zweite Reflexionsschicht verwenden.
- [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html) mit Meshopt oder Draco nach Messung von Download und Dekodierzeit einsetzen. [KTX2Loader](https://threejs.org/docs/pages/KTX2Loader.html) mit lokalem Basis-Transcoder und Geräteerkennung einbinden. UASTC zuerst für Normalen und gepackte Daten testen, ETC1S für weniger empfindliche Farbflächen. Kompressionsartefakte auf glänzenden Flächen unter bewegtem Licht prüfen.

Quellen sind die [glTF-2.0-Spezifikation](https://registry.khronos.org/glTF/specs/2.0/glTF-2.0.html), der [KTX Artist Guide von Khronos](https://github.com/KhronosGroup/3D-Formats-Guidelines/blob/main/KTXArtistGuide.md) und die [Three.js-Farbraumdokumentation für r180](https://github.com/mrdoob/three.js/blob/r180/manual/en/color-management.html).

### Licht, Kontakt und Reflexionen

- Energie und Farbe an neutralem Grau, einer matten Kugel und einer Chromkugel kontrollieren. Die kalibrierte Belichtung für den Außenversuch fixieren. In einer Halle eine langsame, begrenzte Anpassung testen. Licht und Reflexionen an der Tür müssen plausibel ineinander übergehen.
- [MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html) erhält über [Scene.environment](https://threejs.org/docs/pages/Scene.html) die HDR-Umgebung. [PMREM](https://threejs.org/docs/pages/PMREMGenerator.html) liefert die zur Rauheit passenden vorgefilterten Reflexionen. Das [offizielle Three.js-Fahrzeugbeispiel für r180](https://github.com/mrdoob/three.js/blob/r180/examples/webgl_materials_car.html) kombiniert HDR, Lack, GLB und eine vorberechnete Kontaktfläche. Bei uns ändern sich Radstand und Umriss. Daher unter jedem Kontaktpunkt eine eigene kleine Verschattung erzeugen und beim Abheben ausblenden.
- Den Schattenbereich eng um die Maschine führen. Für lange Sichtweiten [kaskadierte Schatten](https://threejs.org/docs/pages/CSM.html) testen. Erst danach [GTAO in r180](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/postprocessing/GTAOPass.js) in reduzierter Auflösung gegen die günstigere Kontaktlösung vergleichen. Sein Radius muss zu Fugen und Radgröße passen. Dunkle Säume an Silhouetten und doppelt abgedunkelte AO vermeiden.
- Spiegelungen brauchen verlässliche Daten außerhalb des Bildes. Lokale Umgebungskarten für Halle und Hof sind die Grundlage. Bildschirmbasierte Reflexionen können sichtbare Details in nassen Spuren ergänzen. Eine Fläche kann so keine Objekte reflektieren, die bereits außerhalb des Bilds liegen. Eine dynamische Cube Camera kostet bis zu sechs zusätzliche Ansichten pro Aktualisierung.

### Bildstabilität und Backend

Der [Werft-Renderer](src/three/yard/pipeline.js) verwendet bei Unterstützung für Fließkomma-Farbpuffer N8AO für Kontaktverschattung, einen eigenen Shader für warme Lichter, kühlere Schatten und Randabfall sowie SMAA und den [OutputPass](https://threejs.org/docs/pages/OutputPass.html) für Tonemapping und Ausgabekonvertierung. Ohne die WebGL-Erweiterung wird die Szene direkt gezeichnet. DOM-Text bleibt außerhalb dieser Filter. Schmale Kanten und Vegetation können in der Bewegung noch flimmern.

**Wichtige Grenze in r180** – Der [TAARenderPass](https://github.com/mrdoob/three.js/blob/r180/examples/jsm/postprocessing/TAARenderPass.js) sammelt versetzte Bilder einer ruhenden Szene ohne Reprojektion. Das ist für ein stehendes Modell brauchbar. Bei Fahrt und rotierenden Teilen braucht zeitliche Rekonstruktion Bewegungsvektoren, Tiefe, eine Historie und Regeln für neu sichtbare Pixel. Das [TRAA-Beispiel derselben Three.js-Version](https://github.com/mrdoob/three.js/blob/r180/examples/webgpu_postprocessing_traa.html) zeigt den Weg mit WebGPURenderer, TSL und mehreren Renderzielen. Beim Skin- oder Kamerawechsel muss die alte Historie verworfen werden.

WebGPU als getrennten Versuch mit denselben Eingabedaten aufsetzen. [WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html) kann auf WebGL 2 ausweichen. Unterstützung für konkrete Effekte und Geräte muss einzeln geprüft werden. Der Wechsel bringt weder eine vollständige dynamische Beleuchtung wie [Lumen](https://dev.epicgames.com/documentation/en-us/unreal-engine/lumen-technical-details-in-unreal-engine) noch eine Geometrie-Pipeline wie [Nanite](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-virtualized-geometry-in-unreal-engine) automatisch mit. [MDN dokumentiert die Verfügbarkeit von WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API).

## Kosten, Messung und Reihenfolge

Die 48 lokalen Werft-Dateien umfassen je nach Texturauflösung rund **48,5 oder 21,4 MB**. Sie laden bei der ersten Wahl der Werft. Die originalen Testpanoramen bleiben außerhalb des Builds. Die Vergleichsseite enthält gerenderte Ausschnitte. Der tatsächliche Speicherverbrauch umfasst entpackte Texturen, Mipmaps, Geometrie sowie Licht- und Effektpuffer. Ein einziger 4096²-Textursatz aus drei RGBA8-Maps mit Mipmaps läge bereits bei **256 MiB**. Das sind Größenordnungen, keine gemessenen GPU-Belegungen. [MDN WebGL Best Practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices) empfiehlt unter anderem ein Speicherbudget pro Pixel, komprimierte Texturen und gebündelte Zeichenaufrufe.

| Schritt | Experiment | Abnahme |
| --- | --- | --- |
| 1 | Ein Rad und seinen Anschluss als hochwertiges GLB unter zwei Lichtbedingungen ausarbeiten | Profil, Lack und Gummi lassen sich aus einem Meter Entfernung unterscheiden. Kontaktfläche und Drehpunkt bleiben beim Lenken plausibel. |
| 2 | Direkter Vergleich mit und ohne Kontaktverschattung, lokalem Umgebungslicht und Bodenübergängen | Keine schwebenden Räder, festgebackenen Fremdschatten oder sichtbare Wiederholung im Vordergrund. |
| 3 | Sitz, Hände, Hebel und Instrumente im selben Detailgrad ausarbeiten | Kein Durchdringen der Griffe. Alle Belegungen bleiben frei. Schrift bleibt während der Fahrt lesbar. |
| 4 | Dieselbe 30-Meter-Fahrt mit wechselnden Detailstufen und Instancing abspielen | Kosten pro Effekt, Flimmern und sichtbare Umschaltungen aus der Fahrerperspektive dokumentieren. |
| 5 | WebGL 2 gegen WebGPU mit zeitlicher Rekonstruktion vergleichen | Nur übernehmen, wenn die Bilder in Bewegung stabiler sind und auf den Zielgeräten im Budget bleiben. |

Als **vorgeschlagenes Messziel** gelten 60 Bilder pro Sekunde bei 1920 × 1080 auf einem noch festzulegenden Desktop und 30 auf einem Referenzhandy mit reduzierter Auflösung. Pro Einstellung die gleiche Fahrt 60 Sekunden nach Aufwärmen aufzeichnen. Median und 95. Perzentil der Framezeiten, Draw Calls, Dreiecke, Download, Zeit bis zur Bedienbarkeit und Speicher beobachten. GPU-Zeiten separat erfassen, sofern Timer Queries verfügbar sind. Der bisherige Browsercheck unter Software-Rendering prüft Funktion und Darstellung. Er erlaubt keine Aussage zur Bildrate auf realer Spielehardware.

## Herkunft der eingebundenen Daten

[Quellen, Mitwirkende und Aufbereitung](ASSETS.md) für alle Modelle, PBR-Materialien, HDR-Panoramen und Referenzaufnahmen. Die Dateien werden lokal ausgeliefert. Zur Spielzeit gibt es keine Anfrage an Poly Haven.


## Laufzeitbudget

Bei 16∶9 belegt der Renderpuffer mit 960p rund 1,64 Millionen Pixel. 480p reduziert das auf etwa 410.000 Pixel. Der Aufwand für Modelle, Materialtexturen und Schattenkarten bleibt gleich.

Beide Texturstufen enthalten je 23 GLBs, 19 Materialbilder, vier Pflanzenatlanten und zwei HDR-Panoramen. Die 114 Farb- und Datenbilder einschließlich der eingebetteten Texturen benötigen rechnerisch rund 504 beziehungsweise 104 MiB bei RGBA8 mit Mipmaps. Die Abschätzung schließt Geometrie, HDR, Decoder, Schatten und Effektpuffer aus.

Vor der ersten Asset-Anfrage testet der Loader einen Upload von 1 MiB mit Mipmap-Erzeugung und synchronisierendem Lesen eines Pixels. Nach dem Aufwärmen zählt der Median aus drei Durchläufen. Der Wert beschreibt diesen einzelnen Vorgang. Freies VRAM lässt sich im Browser nicht zuverlässig abfragen.

Im Automatikmodus führen höchstens 4 GB gemeldeter Gerätespeicher, eine maximale Texturkante bis 4096 Pixel, ein fehlgeschlagener Test oder mehr als 25 ms beim Upload zur kleineren Texturstufe. Fehlt die RAM-Angabe auf einem Mobilgerät, greift ebenfalls die kleinere Stufe. Die Grenzwerte sind vorläufige Heuristiken. Auf einem Desktop mit unbekannter Speichermenge entscheiden die WebGL-Ergebnisse. Beim manuellen Wiederanlauf nach einem Startabbruch gelten für diesen Start 270p und kleine Texturen.
