# Bedienung von Werkfeld

[Werkstatt in der Werft](https://manuelkiessling.github.io/builder-playtest/?skin=yard) · [Werkstatt in der Bucht](https://manuelkiessling.github.io/builder-playtest/?skin=bay) · [Rotorlabor](https://manuelkiessling.github.io/builder-playtest/?skin=bay&labor=rotoren)

## Drei Zoomstufen in derselben Werkstatt

„My build“ öffnet den eigenen Aufbau. „GT“, „Trail“, „Kestrel“ und „Dart“ öffnen umbaubare Beispiele. Wische auf dem Handy innerhalb der Bauhierarchie nach oben oder unten. Ziehe Regler waagerecht. In der Übersicht kannst du eine Baugruppe komplett aus Einzelteilen montieren. Zeige auf eine Gruppe im rechten Bereich, um die Vorschau zu sehen. Nach einem Klick gehört jedes Teil zur Maschine. Mit F am Bauteil oder mit Doppelklick öffnest du die Baugruppe und anschließend das Detail. In der Detailansicht sind auch die direkten Nachbarn sichtbar. Mit Esc gehst du eine Stufe zurück, mit C zur Gesamtansicht. X blendet die Verkleidung aus.

## Ein Teil, zwei Wege

Ziehe ein bereits montiertes Rad auf einen anderen Anschluss. Drehe es unterwegs mit R oder dem Mausrad. Erst wenn du es loslässt, ändert sich die Maschine. Einmal Rückgängig bringt das Rad einschließlich seiner Ausrichtung an den alten Ort. Für dasselbe Manöver kannst du auch auf das Rad zeigen, G drücken, R drücken und den Zielpunkt anklicken. Auch mit Touch gibt es genau diesen zweiten Weg über das ausgewählte Rad, „Move“, die Drehtaste und den Zielpunkt.

**Die Reihenfolge entscheidet.** Beim Drehen hat das Teil in der Hand Vorrang. Mit leerer Hand gilt das Teil unter dem Mauszeiger, sonst das ausgewählte Teil. Ein heller Rahmen zeigt, worauf du zeigst. Die Auswahl bleibt gelb. Während du platzierst, zeigt das transparente Modell die künftige Pose. Orange weist auf Probleme wie fehlenden Bodenkontakt oder eine verdeckte Öffnung hin. Solche Versuche sind erlaubt. Rot bedeutet, dass Material für die Montage fehlt.

![Vorschau beim Versetzen eines Rads. Am gewählten Anschluss fehlt der Bodenkontakt.](research/versetzen.png)

## Werkstatt

| Absicht | Maus und Tastatur | Touch |
| --- | --- | --- |
| Zwischen Basics, Engineering und Chassis wechseln | T | Letzte Kachel in der Modulleiste |
| Etwas Neues montieren | 1–7 und Anschluss anklicken oder aus der Leiste ziehen | Modul, dann Anschluss antippen |
| Ein Teil versetzen | Direkt ziehen oder G und Ziel anklicken | Teil → Move → Ziel |
| Ausrichtung durchschalten | R, zurück mit ⇧ R. Beim Ziehen Mausrad, sonst ⇧ und Mausrad | Beide gebogenen Pfeile in der Werkzeugleiste |
| Gleiches Teil aufnehmen | Q am Bauteil oder ⇧ D | Teil → Symbol mit zwei Rechtecken |
| Mehrere Exemplare setzen | Beim Setzen ⇧ halten oder mit ⇧ P die Serie umschalten | „Repeat“ aktivieren, Ziele antippen |
| Ausbauen | Entf oder Rückschritt bei leerer Hand | Teil → Papierkorb |
| Verwerfen | Esc oder Rechtsklick. Bei direktem Ziehen auch außerhalb der Anschlüsse loslassen | × |
| Rückgängig und Wiederholen | Strg Z und Strg ⇧ Z, auch Strg Y. Auf dem Mac ⌘ statt Strg | Die zwei Verlaufspfeile rechts |
| Ansicht drehen | Auf freier Fläche ziehen, mit Alt auch über einem Bauteil | Mit einem Finger ziehen |
| Verschieben und zoomen | Mittlere oder rechte Taste ziehen, Mausrad zum Zoomen | Zwei Finger parallel bewegen oder spreizen |
| Baugruppe und Detail öffnen | F oder Doppelklick, Esc zurück, C zur Übersicht | Teil → Branch → Detail, zurück über den Pfeil |
| Ziel und Material | B öffnet Ziele, Fundstelle anklicken | Bauziel und Fundstelle antippen |
| Cockpit und Welt | Tab öffnet den Editor, Enter die Auswahl für die Spielwelt | Cockpit bauen und In die Welt |
| Hilfe | ? oder F1 | Fragezeichen |

Q übernimmt Bauart und Ausrichtung. Jedes Exemplar kostet Material und bekommt eigene Anschlüsse. Bereits verlegte Kabel gehören zum Original. Beim Versetzen bleibt die Identität des Originals erhalten. Tragende Teile lassen sich erst lösen, wenn der übrige Aufbau zusammenhängend und am Boden bleibt. Esc, Fokusverlust oder Abbruch einer Ziehgeste hinterlassen keinen halben Umbau.

## Cockpit und Welt

Umschalt + M oder ein Klick auf die Karte wechselt zwischen Nahansicht und Übersicht. Esc schließt die Übersicht. Die Simulation läuft weiter. Ziele gelten auf dem Prüfstand und in der Welt mit einem eigenen Aufbau.

| Absicht | Maus und Tastatur | Touch |
| --- | --- | --- |
| Instrument anordnen | Instrument ziehen oder Verschieben und Ziel wählen | Instrument → Verschieben → Platz |
| Instrument umbenennen | F2 oder Namen anklicken | Namen antippen |
| Zuordnen | Vom Anschluss unten auf ein Modul ziehen oder das Modul anklicken | Instrument und Modul antippen |
| Gruppe bilden | ⇧ und Klick, ⇧ und Rahmen ziehen, Strg A für alle | Mehrfach aktivieren, Module antippen. Alternativ eine vorgegebene Gruppe wählen |
| Markierte verbinden | Enter oder die Schaltfläche für die Gruppe | Auf den Anschluss unten oder „verbinden“ tippen |
| Einstellen | + und − verändern die Stärke um fünf Prozentpunkte. Strg I kehrt die Wirkung um | Schieberegler und „Umkehren“ |
| Leitung lösen | Rechtsklick am Anschluss oder Entf für die Auswahl | Anschluss wählen und Trennen |
| Live testen | Belegte Taste oder ⇧ Enter. Pos1 setzt den Versuch zurück | Testen, Instrument bewegen und Nullstellen |
| Prüfstand ausrichten | C zentriert, Ende aktiviert Draufsicht | Zentrieren und Draufsicht |
| Zurück oder übernehmen | Esc verlässt zuerst den Test oder den aktuellen Bearbeitungsschritt. Strg S speichert | Bearbeiten, Abbrechen oder Speichern |
| Einsteigen und bedienen | E interagiert, C wechselt die Sicht, Bild ↓ das Pult. Belegte Tasten steuern die Maschine | Bildschirmtasten und Instrumente |
| Zurücksetzen und verlassen | Pos1 setzt die Maschine zurück, Esc führt zur Werkbank. Tab öffnet das Cockpit | Zurücksetzen, Werkbank oder Cockpit |

In einem Textfeld gehören die Tasten dem Text. Während einer Tastenbelegung erhält das Instrument die nächste Taste. Im Test und auf der Strecke kann etwa R frei den Hubregler steuern. In der Werkstatt dreht dieselbe Taste ein Teil.

## Vorbilder und Grenzen

- [Factorio, Controls](https://wiki.factorio.com/Controls) verwendet R und ⇧ R für beide Drehrichtungen sowie Q als Pipette beziehungsweise zum Leeren der Hand. Werkfeld übernimmt die räumliche Zuordnung. Ein Rotor hat zusätzlich zwei vertikale Richtungen.
- [Unity, Scene view navigation](https://docs.unity3d.com/6000.0/Documentation/Manual/SceneViewNavigation.html) nutzt die mittlere Taste zum Verschieben, Alt mit der linken Taste zum Umkreisen und F zum Fokussieren. Die rechte Taste zum Verschieben bleibt für den bisherigen Werkfeld-Ablauf verfügbar.
- [W3C, WCAG 2.2, Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) beschreibt eine einfache Zeigeralternative zum Ziehen. Deshalb gibt es für Versetzen, Instrumententausch und Verkabeln einen Weg über Quelle und Ziel. Das ist keine Zertifizierung der Barrierefreiheit.

## Was als Nächstes beobachtet werden sollte

Lass einen neuen Spieler ein Rad versetzen, die Richtung korrigieren, ein zweites Rad ergänzen, eine zu starke Lenkung abschwächen und eine Änderung zurücknehmen. Zuerst ohne Hinweise, dann mit der eingebauten Hilfe. Besonders auf unbeabsichtigtes Drehen der Kamera, Änderungen am falschen Teil und verlorene Kabel achten. Bei getrennten Versuchen mit Touch soll derselbe Endzustand erreichbar sein. Beobachtete Fehlgriffe, Rückfragen und Zeit bis zum ersten selbständigen Versuch getrennt erfassen. Der automatische Test überprüft die Zielzustände. Ob die Kürzel ohne Erklärung gefunden werden, bleibt eine Frage für echte Spieltests.
