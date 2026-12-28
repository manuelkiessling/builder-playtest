# Werkfeld

**Werkstatt** · [My build](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=blank) · [GT](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=road) · [Trail](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=trail) · [Kestrel](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=air) · [Dart](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=dart) · [Montage, Quellen und Messreihen](PRECISION.md)

Alle fünf Speicherplätze benutzen denselben Baukasten. Es gilt ausschließlich das aktuelle Bauformat. Ältere Fassungen liegen in der Git-Historie. Mit F oder Doppelklick vom gesamten Aufbau zur Baugruppe und weiter zum Detail wechseln. Esc geht einen Schritt zurück. C zeigt die ganze Maschine. X blendet die Verkleidung aus.

[Bedienung für Maus, Tastatur und Touch](BEDIENUNG.md)

[Werft spielen](https://manuelkiessling.github.io/builder-playtest/?skin=yard) · [Bucht spielen](https://manuelkiessling.github.io/builder-playtest/?skin=bay)

Oben rechts lässt sich die Darstellung auch während der Fahrt wechseln. Die Werft lädt beim ersten Aufruf je nach Texturauflösung rund 48 oder 21 MB Grafikdaten. Die Bucht bleibt die leichte Standardansicht. Die Bedienung ist für Maus und Tastatur ausgelegt. Auf kleinen Displays gibt es Touch-Steuerung und ein kompaktes Pult.

Ein Experiment mit frei kombinierbaren Modulen in einer dreidimensionalen Inselwelt. Der Simulator kennt keine Fahrzeugklassen. Er wertet eine zusammenhängende Menge von Bauteilen aus.

[Wald und Straße im Vorher-Nachher-Vergleich](https://manuelkiessling.github.io/builder-playtest/review/forest/) · [Lichtvergleich mit sieben Ansichten](https://manuelkiessling.github.io/builder-playtest/review/) · [Bildprüfung selbst ausführen](BILDPRUEFUNG.md)

## Auflösung und Geräte

Über die **p-Anzeige** oben lässt sich die Renderauflösung jederzeit zwischen 270p, 360p, 480p, 720p, 960p und 1080p wechseln. Die Einstellung gilt für beide Skins und wird im Browser gespeichert. Voreingestellt sind 960p am Desktop und 480p auf Mobilgeräten. Bei 16∶9 sind das 1706 × 960 oder 854 × 480 Pixel. Die kurze Bildseite ist auf die vorhandenen Gerätepixel begrenzt. Die Oberfläche bleibt in Bildschirmauflösung.

An der Werkbank öffnet der Eintrag **Textures …** im selben Menü die Messergebnisse und die Auswahl für die Werft. **Automatic** prüft vor dem Laden die gemeldete Speichergröße, WebGL-Grenzen und einen kleinen Textur-Upload. Bei fehlender Speicherangabe wählt es auf Mobilgeräten vorsichtshalber kleinere Texturen. **High** und **Low memory** überschreiben die Automatik. Die Auswahl lädt die Werkbank neu, damit jeweils nur ein Textursatz im Speicher liegt. Beide Stufen verwenden dieselben Modelle, Lichtquellen, Schatten, Spiegelungen, Bäume und Bildfilter.

Nach abgebrochenem Werft-Start bietet der Tab einen Neustart mit 270p und kleinen Texturen an. Das überschreibt keine gespeicherte Einstellung. Die [Bucht](https://manuelkiessling.github.io/builder-playtest/?skin=bay) bleibt direkt erreichbar.

## Spielen

Wähle ein Ziel oder den freien Modus. Tippe auf die Fundstellen der Insel. Aus Schrott, Kupfererz und Kautschuk entstehen beim Sammeln automatisch Platten, Leitungen und Dichtungen. Tippe auf ein Modul, dann auf einen türkisfarbenen Anschluss. Alternativ kannst du das Modul direkt aus der Leiste zum Anschluss ziehen. Ein Tipp auf ein verbautes Teil öffnet die Werkzeuge zum Drehen, Versetzen und Ausbauen.

Ziehe ein montiertes Teil direkt auf einen freien Anschluss. R und Umschalt+R drehen in beide Richtungen. Während des Ziehens geht das auch mit dem Mausrad. Mit G nimmst du ein Bauteil zum Versetzen auf, mit Q ein gleich ausgerichtetes Exemplar aus dem Vorrat. Umschalt beim Setzen hält das Modul für weitere Exemplare bereit. Esc bricht ab. Strg beziehungsweise ⌘ mit Z macht einen Schritt rückgängig, mit Umschalt und Z wiederholt ihn.

Auf freier Fläche dreht Ziehen die Kamera, mit Alt auch über einem Teil. Das Mausrad zoomt, mittlere und rechte Maustaste verschieben die Ansicht. F fokussiert ein Teil, C setzt die Ansicht zurück. Mit T wechselst du zwischen Basics, Engineering und Chassis. Mit 1–7 wählst du ein Modul in der aktuellen Gruppe. Tab öffnet den Cockpitbau, Enter die Auswahl für die Spielwelt. Die Hilfe erreichst du mit ?.

Bei Touch lässt sich in beiden oberen Boxen vertikal scrollen. Zum Versetzen ein Teil antippen, „Move“ wählen und den Zielanschluss antippen. Ein Finger dreht die Ansicht. Zwei Finger verschieben und zoomen sie. Der Aufbau bleibt lokal im jeweiligen Browser gespeichert.

## Vier Vorlagen

Die Werkstatt speichert jeden Entwurf automatisch im `localStorage` dieses Browsers. Bay und Yard teilen sich den Stand. Ein Hard Reload behält ihn bei. **Official blueprint → Restore official blueprint** lädt die ausgewählte Vorlage mit ihren ursprünglichen Teilen, Einstellungen, Cockpit, Vorräten und Zielen. **Restore previous version** im selben Dialog holt deinen Entwurf auch nach einem Reload zurück. Pro Vorlage und Version gibt es genau eine Sicherung. Bei jedem Wechsel ersetzt der bisher aktive Stand diese Sicherung. Wenn du die Websitedaten löschst, gehen beide Stände verloren.

[Kurvenvergleich und Messverfahren](KURVEN.md) · Auf der Karte zeigt die türkise Linie deine Spur und die gestrichelte Linie den geschätzten weiteren Weg. **R** ist der momentane Kurvenradius. Die Anzeige in **g** beschreibt die horizontale Querbeschleunigung. Markiere in der Werkstatt ein Rad und öffne **All adjustments → Tire grip** für die Haftung. Die aktuellen Vorlagen GT, Kestrel und Dart haben eigene neue Speicherstände.

GT hat Heckantrieb und eine lange Übersetzung. Trail nutzt zwei Motoren, zwei Differentiale, große Reifen und 32 cm Federweg. Teste beide auf der Bodenwellenstrecke mit derselben Geschwindigkeit. W und S regeln den Antrieb, A und D lenken. G und H schalten, die Leertaste bremst. Bei kurzen Tastendrücken lenkst du fein, nach 0,5 s bis zum vollen Anschlag. Der eingestellte Winkel bleibt auch bei hohem Tempo verfügbar. Wenn die Reifen rutschen, kann weniger Einschlag eine engere Kurve ergeben.

Kestrel trägt lange Flügel und zwei seitliche Düsen. Dart trägt kurze Flügel und ein zentrales Hecktriebwerk. Nach dem Einsteigen mit E reicht jeweils W zum Start. Ziehe mit ↓ für einen kürzeren Start und lass nach dem Abheben los. ↑ senkt die Nase. A und D lenken am Boden das Bugrad. Im Flug steuert dieselbe Stickachse die Querruder und das senkrechte Seitenruder. Auf dem Touchscreen liegt der Schub links und der Stick rechts. Die Anzeige nennt Ruderwinkel, Richtung der Nase und Schräglage. Die Welt misst 6,4 × 7,68 km. Vom Startpunkt bleiben 5,44 km nach Norden und 2,24 km nach Süden. Umschalt + M zeigt im Flug die Gesamtkarte und am Boden nahe dem Start das Testgelände. Für eine erste volle Runde W halten und bei etwa 5 m Höhe A oder D dazunehmen. Unter Vollschub steigt die Maschine in der Kurve weiter.

**Übungslandung auf North Field** · Starte mit W und fliege mit der unveränderten Kestrel oder Dart geradeaus nach Norden. Bei 120 m Höhe W loslassen, mit S den Schub ganz zurücknehmen und gleichzeitig **Umschalt + ↑** halten. Das entspricht halbem Knüppelweg nach vorne. Am Touchscreen den Stick auf 50 % stellen. Bei etwa 6 m Höhe den Knüppel zentrieren, nach Bodenkontakt mit der Leertaste bremsen. Die Landebahn liegt zwischen 1.200 und 2.640 m nördlich des Startpunkts. Auf der Karte zeigt ein negativer Wert in m/s den Sinkflug an. Bei anderen Flugzuständen und eigenen Entwürfen ändern sich die passenden Höhen und Ruderausschläge.

Umschalt halbiert bei federzentrierten Joysticks den Tastaturausschlag in beiden Achsen, auch auf dem Prüfstand. Der volle Weg bleibt ohne Umschalt verfügbar. Die neuen Flugzeugvorlagen haben eigene Speicherstände (Version 5).

## Vom Prüfstand aufs Testgelände

Teste deine Steuerung mit Tab im Cockpit. Ziele werden bei eigenen Aufbauten auf dem Prüfstand und in der Welt erkannt. **Enter world** nutzt dasselbe Kraftmodell mit den Signalen des Sitzes. Du kannst einen Leihaufbau ausprobieren, ohne deinen Entwurf zu ändern.

Für die erste Fahrt in **My build** rechts „Steering axle“, „Powered axle“ und „Pilot seat“ anklicken. Die Vorschau zeigt beim Überfahren die Einzelteile. Nach dem Einbau lassen sich alle 24 Teile einzeln prüfen. Lass über dem Sitz Platz. Die Sitzrichtung legt den Blick nach vorn fest. Nähere dich dem Sitz, steige mit E ein und wechsle mit C die Ansicht. Ziehen dreht den Blick. Auf dem Handy entsprechen die Bildschirmtasten den Tastatureingaben.

**Orientierung** · Die Karte links oben zeigt Norden oben und die Blick- oder Fahrtrichtung in Grad. Mit Umschalt + M oder einem Klick öffnest du die Übersicht. Esc schließt sie. Die Steuerung bleibt aktiv. Auf den letzten 80 Metern vor dem Kartenrand erscheint die Entfernung zur Grenze. Beim Fliegen wird die Steig- oder Sinkgeschwindigkeit angezeigt.

- Geradeaus führt die 480 × 32 m lange Piste nach Norden (36). Der Gegenanflug aus Norden nutzt die 18. Die gelben Querlinien führen von der Bahn zu den anderen Prüfstrecken.
- Rechts vom Start liegt ein Rundkurs mit zwei 224 m langen Geraden, 64 m Kurvenradius und rot-weißen Randmarkierungen.
- Links geht es zur Kreisfläche mit Radien von 10, 20 und 30 m. Noch weiter westlich liegen 24 Bodenwellen für den direkten Federungsvergleich. Im Süden sind sie 4,5 cm hoch, im Norden 10,5 cm.

Mit Home kehrst du an den Start zurück. `npm run check:range` prüft den Ladevorgang, die Karte und den Startlauf.

## Cockpit bauen

Mit **Tab → Signals** kannst du Sensoren, Kennlinien und Regelkreise verkabeln. [Anleitung und Messwerte für Lenkung, Tempomat und Rolldämpfung](SIGNALE.md)

[17 Rotoren in der Bucht](https://manuelkiessling.github.io/builder-playtest/?skin=bay&labor=rotoren) · [17 Rotoren in der Werft](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=rotoren) · [Freiwilliger Spieltest](https://manuelkiessling.github.io/builder-playtest/?skin=bay&labor=rotoren&studie=1) · [Recherche und Messprotokoll](SPIELGEFUEHL.md)

Das **Rotor lab** findest du auch unter **Enter world**. Es hat einen eigenen lokalen Speicherstand. Im Spieltest startest du immer mit einem frischen Labor und kannst das Ergebnis auf Wunsch als JSON herunterladen.

Öffne **Edit cockpit** an der Werkbank oder drücke im Gelände Tab. Ohne eigenen Sitz bearbeitest du den Leihaufbau. Der Cockpitbau ist kostenlos. Auf dem Desktop stehen Maus und Tastatur im Mittelpunkt.

1. Ziehe ein Instrument auf einen freien Platz. Du kannst es benennen, tauschen und wieder entfernen. Jede Reihe mit bis zu vier Instrumenten wird im Spiel zu einem umschaltbaren Pult. Die Tastatur wirkt über alle Pulte hinweg.
2. Klicke unter **Inputs** auf eine Taste und drücke die gewünschte Belegung. Entf löscht sie. C, E und Tab bleiben für Sicht, Interaktion und Cockpit reserviert. Mehrere Instrumente dürfen auf dieselbe Taste reagieren.
3. Wähle ein Instrument und klicke direkt auf ein Modul oder ziehe das Kabel vom benannten Anschluss unten auf das Ziel. Mit Umschalt und Klick oder Auswahlrahmen markierst du mehrere Module. Für eine ganze Seite wählst du zum Beispiel **Left · 8** und **Connect 8**. Links und rechts gelten vom Sitz aus. Rechtsklick trennt das gewählte Instrument vom Modul. Strg+Z macht eine Änderung rückgängig, Strg+Umschalt+Z wiederholt sie.
4. Stelle das Signal und die Stärke ein. Negative Werte kehren die Wirkung um. Alle Beiträge werden vor der Begrenzung addiert. Motoren, Lenkmodule und Klappen erlauben −100 bis +100 Prozent, andere Verbraucher 0 bis 100 Prozent. Räder sind passiv. Auch die Energieanforderung folgt der Stärke.
5. Drücke eine belegte Taste für den **Live test**, etwa R im Labor, oder klicke **Test** und bediene die Instrumente mit der Maus. Bewege den Zeiger auf einen Anschluss, um die Quellen zu verfolgen. Esc wechselt zur Bearbeitung. Für einen direkten Vergleich drücke im Abschnitt **Vergleich** dieselbe Testtaste vor und nach einer Änderung. **Save & launch** übernimmt das Pult und lädt die Küstenstraße.
6. Steige mit E ein. Auf breiten Desktop-Bildschirmen startest du in der Ich-Perspektive. Ziehe die 3D-Instrumente direkt mit der Maus oder verwende die zugewiesenen Tasten. C wechselt die Sicht. In der Außenansicht und auf kleinen Displays erscheint eine kompakte Leiste.

### Drei Experimente

- **Lenken während der Fahrt** · In GT D im Stand testen, dann W dazu halten. Beide Lenkmodule markieren und die Stärke halbieren. Mit W + D im Vergleich prüfen, wie sich die Kurve verändert.
- **Ein Steuerknüppel für zwei Achsen** · Im Fluglabor im Cockpit den Stick wählen und W + D vergleichen. Die Verstärkung für „Rudder“ auf null setzen und wiederholen. Beobachte, wie sich die Drehung der Nase bei gleicher Querruderstellung verändert.
- **Lichtstufen.** Verbinde einen Stufenschalter mit einem oder mehreren Strahlern. „Stellung“ liefert 0, ein Drittel, zwei Drittel oder volle Leistung. „Nur Stufe 2“ aktiviert ausschließlich die zweite Position.

Regler, Drehregler, Lenkrad und Stick können zurückfedern, ihre Stellung behalten oder sich per Tastendruck in Zehn-Prozent-Schritten bewegen. „Bei Zunahme“ und „Bei Abnahme“ wirken, während sich der Hauptwert verändert. Kippschalter rasten ein oder arbeiten als Taster. Beim Aussteigen, Öffnen des Editors oder Fokusverlust werden die Betriebswerte zurückgesetzt.

Die Belegung bleibt beim Versetzen eines Moduls erhalten. Neu gebaute Module müssen bei einem gespeicherten Pult von Hand verbunden werden. „Vorschlag laden“ erzeugt einen neuen Ausgangspunkt. Die Konfiguration des eigenen Sitzes und die des Leihaufbaus sind getrennt im Browser gespeichert.

Folge dem Pfeil, halte an und steige aus. Gehe zu Fuß zum gelben Terminal und nimm mit E sechs Bausteine auf. Jede Station ist pro Ausflug einmal nutzbar. Zurücksetzen versetzt dich und deinen Aufbau zum Start. Die Rückkehr zur Werkbank beendet den Ausflug.

## Was wir prüfen wollen

- Kann jemand ohne Erklärung in fünf Minuten eine funktionierende Konstruktion bauen? Miss ab dem ersten Blick auf die Insel.
- Kann die Person vor dem Start erklären, was passiert, wenn nur ein Rad umgedreht wird?
- Wechselt sie freiwillig das Ziel und verwendet Teile ihres ersten Entwurfs weiter?
- Wann fühlt sich Sammeln wie ein überflüssiger Klick an? Was würde eine begrenzte Fundstelle oder ein weiter Weg verändern?

## Modell und Grenzen

1. Eine Fundstelle liefert drei Einheiten eines verarbeiteten Materials. Es gibt noch keine Knappheit, Wegezeiten oder Produktionswarteschlangen.
2. Ein Modul hat Materialkosten, Masse und optionale Eigenschaften wie Leistung, Bedarf, Kraft oder Licht. Die Fertigung zieht die benötigten Bausteine beim Anbringen ab. Ausbauen erstattet sie vollständig.
3. Benachbarte Teile teilen Befestigung und Strom. Drehmoment fließt nur über passende Naben und Wellen. Klappen brauchen eine Tragfläche mit passender Hinterkante. Räumliche Belegung, Bodenhöhe und Zusammenhalt beschränken den Bau. Die Orientierung legt fest, wo Schub wirkt und ob ein Ausgang blockiert ist.
4. Der Strom verteilt sich proportional auf alle Verbraucher. Das vereinfachte Bewegungsmodell berücksichtigt Schwerkraft, Luftwiderstand, Bodenkontakt, Schwerpunkt, Trägheit, Reifenschlupf, Anströmung und Drehung um drei Achsen. Die Küstenkarte begrenzt die Bewegung und prüft einfache Kollisionen mit Bäumen, Gebäuden und Stationen. Reifen und Federbeine sind nachgiebig. Überschläge und Schäden fehlen. Die Konstruktion folgt der Höhe an ihrem Ursprung. Die bisherige Höhenbegrenzung entfällt.
5. Ein Ziel enthält einen Messwert, eine Schwelle und einen optionalen Materialvorschlag. Die Auswertung prüft nur das Ergebnis. Der Vorschlag ist keine vollständige Suche nach passenden Konstruktionen.

Ein sinnvoller nächster Versuch wäre eine Pumpe. Sie benötigt denselben Strom wie der Strahler und verarbeitet zusätzlich Flüssigkeit. Erst daran lässt sich prüfen, welche neuen Anschlusstypen das System wirklich braucht.

## Entwicklung und Veröffentlichung

Node.js 22.12+ oder 24 verwenden. Mit npm ci installieren und npm run dev starten. npm test prüft das Domänenmodell. npm run build schreibt die statische Ausgabe mit relativen Pfaden nach docs. Quellcode und aktualisiertes docs gemeinsam auf main pushen. GitHub Pages veröffentlicht main /docs.

- [Architektur und Erweiterung](ARCHITEKTUR.md)
- [Recherche zu fotorealistischer Echtzeitgrafik](FOTOREALISMUS.md)
- [Reproduzierbare Bildprüfung mit Fotoreferenzen](BILDPRUEFUNG.md)
- [Modelle, Texturen und Lizenzen](ASSETS.md)


### Browserprüfungen

`npm run check:chassis` prüft das [Fahrwerk und die Bremsprobe](FAHRWERK.md). `npm run check:mechanics` prüft Antrieb und Flug, den Gruppenwechsel, den Prüfstand und die Welt. `SKIN=yard` verwendet die Werft.

`npm run check:input` prüft die Desktop- und Touch-Abläufe mit Chromium. `BUILT=1` verwendet die Ausgabe in docs, `WEBKIT=1` führt den Touch-Teil mit installiertem Playwright-WebKit aus. Mit `SHOT` lässt sich ein Verzeichnis für Kontrollbilder angeben.

Mit `npm run check:feel` prüft Playwright den Cockpitbau einschließlich Gruppenverdrahtung, Live-Test und lokaler Spieltest-Auswertung. `BUILT=1 npm run check:feel` prüft die gebaute Fassung. [Versuchsaufbau und Vergleich mit dem alten Editor](SPIELGEFUEHL.md)

Nach `npm ci`, `npx playwright install chromium webkit` und `npm run build` prüfen `npm run check:display` und `npm run check:mobile` die gebaute Anwendung. Die erste Prüfung startet Chromium mit einem 4K-Fenster und prüft das Treffen eines 3D-Moduls sowie die Puffergröße in der Spielwelt. Die zweite startet WebKit mit dem iPhone-13-Pro-Max-Profil und prüft die Asset-Auswahl, beide Ausrichtungen, Skinwechsel, Einstieg und den Wiederanlauf. Das Profil simuliert kein iOS-Speicherlimit. Die Bildgalerie verwendet eigene feste Kameraauflösungen für reproduzierbare Vergleiche.

Die kleineren Texturen liegen eingecheckt vor. Für die Neuberechnung nach Modelländerungen zusätzlich `npm --prefix tools/compact ci` und `npm --prefix tools/compact run build` ausführen. Anschließend den normalen Pages-Build erneuern.
