# Wie wird aus Verkabeln ein Spiel?

> Dieses Versuchsprotokoll beschreibt die frühere Version mit direkt angesteuerten Rädern. Für die aktuellen Lenk- und Flugversuche gelten die [Messungen mit Wellen, Lenkmodulen und Klappen](MECHANIK.md).

[Freies Rotorlabor](https://manuelkiessling.github.io/builder-playtest/?skin=bay&labor=rotoren) · [Unvorbereiteter Spieltest](https://manuelkiessling.github.io/builder-playtest/?skin=bay&labor=rotoren&studie=1) · [Werft](https://manuelkiessling.github.io/builder-playtest/?skin=yard)

Wer den Erstkontakt testen möchte, öffnet zuerst den Spieltest. Weiter unten steht der Lösungsweg.

## Die Wette für diese Runde

Eine gute Minute an der Maschine enthält mehrere eigene Ideen. Eine schlechte Minute kann aus siebzehn korrekten Zuordnungen bestehen, die alle dieselbe Idee wiederholen. Darum lautet die Leitfrage für jede Funktion **Welche Entscheidung kann der Spieler dadurch als Nächstes besser treffen?**

Mein Zielgefühl ist der Moment, in dem ich vorhersage, dass der Wagen nach rechts dreht, die Taste drücke, eine zu harte Drehung sehe, die Lenkung halbiere und beim zweiten Versuch den gewünschten Bogen bekomme. Dieser Moment braucht räumliche Orientierung, eine verständliche Ursache, eine spürbare Folge und einen billigen zweiten Versuch.

| Absicht | Das soll Können verlangen | Das darf die Oberfläche übernehmen |
| --- | --- | --- |
| Einen Antrieb bauen | Kraft, Gewicht, Platz, Richtung und Strom abwägen | Befestigungspunkt finden, Passung und freie Fläche zeigen |
| Eine Seite steuern | Aktoren auswählen und die Wirkung festlegen | Die räumliche Auswahl über alle passenden Teile wiederholen |
| Eine Kurve treffen | Beiträge von Antrieb und Lenkung dosieren | Gleichzeitig betroffene Räder zeigen und Vorzeichen beim Skalieren erhalten |
| Einen Fehler finden | Hypothese über das Verhalten formulieren | Leitungen verfolgen, tatsächliche Leistung und Grenzen offenlegen |
| Eine Idee übertragen | Über die sinnvolle Verwendung der Baugruppe entscheiden | Interne Verbindungen beim Kopieren erhalten, offene Anschlüsse zeigen |

Die aktuelle Umsetzung erprobt die mittleren drei Zeilen im Cockpit. Platzierung und wiederverwendbare Baugruppen sind die nächsten Versuche.

## Was die Recherche nahelegt

Die folgenden Quellen beantworten unterschiedliche Fragen. Studien zu Motivation, gestalterische Modelle, Bedienrichtlinien und Berichte anderer Entwickler haben unterschiedliche Beweiskraft. Keine dieser Quellen untersucht genau diesen Baukasten. Deshalb folgt aus jeder Übertragung eine prüfbare Vermutung.

### 1. Was soll schwer sein?

[Ryan, Rigby und Przybylski, 2006, The Motivational Pull of Video Games](https://selfdeterminationtheory.org/SDT/documents/2006_RyanRigbyPrzybylski_MandE.pdf) untersuchen in vier Studien unter anderem den Zusammenhang zwischen erlebter Kompetenz, Autonomie und Spielfreude. Auch die Verständlichkeit der Steuerung spielt eine Rolle. Daraus folgt für Werkfeld die Hypothese, dass Spieler länger freiwillig experimentieren, wenn sie die Wirkung einer eigenen Entscheidung erkennen und die Konstruktion auch gegen einen Vorschlag des Spiels bauen können. Ein automatisch perfektes Cockpit würde genau diese Gelegenheit nehmen. Ein editierbarer Vorschlag kann den ersten Erfolg beschleunigen.

[Hunicke, LeBlanc und Zubek, 2004, MDA](https://users.cs.northwestern.edu/~hunicke/MDA.pdf) trennen Regeln, entstehendes Spielverhalten und gewünschtes Erleben. Für uns sind Entdecken, Herausforderung und persönlicher Ausdruck drei eigene Ziele. Für jedes Ziel lässt sich eine konkrete Spielregel benennen.

- **Entdecken** entsteht, wenn ein scheinbar besserer Aufbau sich unerwartet verhält. Ein weiterer Rotor kann die gemeinsame Leistungsreserve aufbrauchen. Die Anzeige macht die Drosselung sichtbar.
- **Herausforderung** entsteht, wenn zwei plausible Lösungswege unterschiedliche Nachteile haben. Bei voller Fahrt bleibt auf der bereits ausgelasteten Seite wenig Reserve für zusätzliche Lenkung. Die Beiträge addieren sich und werden begrenzt.
- **Ausdruck** entsteht, wenn der Spieler denselben Aufbau mit einem Steuerknüppel, zwei unabhängigen Hebeln oder Lenkrad und Fahrregler beherrschen kann. Die Mechanik braucht dafür keine Fahrzeugklasse.

[Juul, 2003, The Game, the Player, the World](https://www.jesperjuul.net/text/gameplayerworld/) beschreibt unter anderem Einsatz, variable Ergebnisse und die Bindung an ein Ergebnis. Das ist ein theoretisches Modell. Der konkrete Versuch hier trennt folgenloses Experimentieren am Prüfstand von der Bewährung im Gelände. Ein guter Baukasten sollte auch überraschende Lösungen zulassen. Das Abfliegen einer bestimmten Route kann ein Ziel sein, die Form der Maschine bleibt offen.

### 2. Wie behält man siebzehn identische Teile auseinander?

[Shneiderman, 1983, Direct Manipulation](https://www.cs.umd.edu/~ben/papers/Shneiderman1983Direct.pdf) beschreibt sichtbare Gegenstände, direkte Aktionen und schnell rückgängig zu machende Schritte. Er nennt auch Risiken einer unpassenden grafischen Darstellung. Siebzehn gleichartige Namen durch siebzehn kreuzende Kabel zu ersetzen würde das Problem verschieben. [The Eyes Have It, 1996](https://www.cs.umd.edu/~ben/papers/Shneiderman1996eyes.pdf) ergänzt die Abfolge aus Übersicht, Eingrenzen und Details bei Bedarf.

**Umsetzung.** Die echte Konstruktion bleibt im Bild. Die Draufsicht, Drehen und Zoomen dienen der Orientierung. Nur die Leitungen des gewählten Instruments sind sichtbar. Das Anfahren eines Anschlusses hebt dessen beteiligte Instrumente hervor. Ein Punkt kennzeichnet einen bereits anderweitig belegten Anschluss. Plus und Minus unterscheiden das Vorzeichen auch ohne Farbe. Die Begriffe links und rechts beziehen sich auf den Sitz und bleiben beim Kameraschwenk stabil. Bei Überdeckungen verbinden gestrichelte Linien versetzte Anschlüsse mit ihrem Bauteil. Bei sehr dicht gestapelten Modulen bleiben Perspektivwechsel und Zoom wichtig.

**Gegenprobe.** Nach einer Kameradrehung einen einzelnen Rotor auf der linken Seite hinten finden. Wer die falsche Seite anschließt, hat möglicherweise die räumliche Referenz verloren. Der Gruppenknopf allein kann diesen Fehler im Standardversuch verdecken. Der Pfeil „Vorn“ in der Ecke der Ansicht zeigt die Sitzrichtung. Zu prüfen bleibt, ob er auch beim Drehen auffällt.

[Green und Blackwell, 1998, Cognitive Dimensions of Information Artefacts](https://www.cl.cam.ac.uk/~afb21/CognitiveDimensions/CDtutorial.pdf) bieten dafür präzisere Begriffe. *Repetition viscosity* beschreibt, wie eine gedankliche Änderung viele ähnliche Handgriffe erfordert. *Hidden dependencies* betreffen Beziehungen, die man beim Ändern übersehen kann. *Progressive evaluation* fragt, wann sich unfertige Arbeit bereits prüfen lässt. Die drei Gegenmaßnahmen sind Gruppenaktionen mit einem gemeinsamen Undo, Rückverfolgung vom Modul zu seinen Quellen und ein Test direkt im Entwurf. Die Auswahl ist eine Momentaufnahme. Ein später montierter Rotor soll sich nie überraschend selbst einschalten.

### 3. Wie viel Handarbeit macht Spaß?

[Node-RED, Wires](https://nodered.org/docs/user-guide/editor/workspace/wires) zeigt direkte Verbindungen und schnelles Weiterverbinden. [Factorio, Friday Facts 255](https://www.factorio.com/blog/post/fff-255) beschreibt Auswahl und Wiederverwendung ganzer Konstruktionen. Beides sind Praxisbeispiele. Für die erste Verbindung kann das Ziehen eines Kabels die Beziehung räumlich erklären. Beim achten Kabel ist dieselbe Geste oft nur Wiederholung. Deshalb kann man auch klicken, mit Umschalt ein Rechteck ziehen oder eine Seite beziehungsweise Bauart wählen. Die Vorschau markiert zuerst die Gruppe, erst der nächste Klick verbindet sie. Damit bleibt eine Überraschung vor dem Ändern sichtbar.

[WCAG 2.2, Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) motiviert eine Alternative zum präzisen Ziehen. [Nielsen Norman Group zu Fitts’ Gesetz](https://www.nngroup.com/articles/fitts-law/) erklärt die Bedeutung von Zielgröße und Entfernung. Hier haben Anschlüsse eine eigene Klickfläche in Bildschirmpixeln, unabhängig von der internen Renderauflösung. Auch das Modul selbst ist anklickbar. Das ist keine Aussage zur vollständigen Barrierefreiheit.

### 4. Wie erklärt das Spiel seine Physik?

[Ko und Myers, 2004, Designing the Whyline](https://faculty.washington.edu/ajko/papers/Ko2004Whyline.pdf) zeigen in der Programmierumgebung Alice, wie sich Fehlersuche an Fragen über eingetretenes und ausgebliebenes Verhalten ausrichten lässt. Die berichteten Ergebnisse sind nicht auf Spielzeiten übertragbar. [Victor, Learnable Programming](https://worrydream.com/LearnableProgramming/) macht einen verwandten Gestaltungsvorschlag für sichtbare Zustände und Zeitverläufe. [Factorio, Friday Facts 384](https://www.factorio.com/blog/post/fff-384) zeigt Signalwerte direkt am Ort der Einstellung. Das erspart den Wechsel zwischen Konfiguration und Beobachtung.

Hier sind drei Stellen der Kette getrennt beobachtbar. Das Instrument zeigt die Eingabe, der Anschluss beim Überfahren die einzelnen Beiträge, das Modul im Live-Test den tatsächlichen Ausgang nach Begrenzung, Blockierung und Stromverteilung. Pfeile zeigen die projizierte Kraftrichtung. Bei Blick entlang der Kraftachse helfen Höhe und Prozentwert. Eine negative Radanforderung kann wirksam sein, ein Rotor hat keinen Rückwärtslauf. Ein Rad ohne Bodenkontakt kann Leistung anfordern, ohne die Maschine anzutreiben.

![Der Hubregler speist genau die acht linken Rotoren mit voller Leistung.](research/rotoren.png)

Ein konkretes Experiment mit dem Rotorlabor bringt alle 17 Rotoren auf volle Anforderung. Der Bedarf steigt auf 68 kW bei 64 kW Angebot. Die elektrische Auslastung begrenzt jeden Ausgang auf rund 94 Prozent. Bei acht Rotoren stehen 32 kW Bedarf und 64 kW Angebot gegenüber. So lässt sich erklären, weshalb ein einzelner Anschluss nach dem Zuschalten anderer Verbraucher schwächer wird. Im heutigen Modell gibt es Hub und Gierbewegung, keine vollständige Flugphysik mit Rollen und Nicken. Den Test mit einseitigem Schub daher nur als Signal- und Leistungstest interpretieren.

## Drei Längen der Rückmeldung

1. **Während der Handlung** bleibt der Ursprung sichtbar. Ein Kabel folgt der Maus. Die Auswahl zeigt den Umfang der nächsten Änderung. Rechtsklick trennt am aktuellen Instrument, Strg+Z setzt die letzte Änderung zurück, Strg+Umschalt+Z wiederholt sie.
2. **Während des Fahrens am Prüfstand** startet die erste belegte Taste den Live-Test. Die Maschine folgt der Eingabe. Über die Instrumente geht das auch per Maus nach Klick auf Testen. Die Verkabelung lässt sich unter Last justieren. Nullstellen löscht die Betriebswerte, Esc wechselt zur Bearbeitung. Ein Eingriff in das Instrument selbst kann einen neuen Testzustand erzeugen.
3. **Zwischen zwei Entwürfen** simuliert die Taste im Abschnitt „Vergleich aus dem Stand“ genau eine Sekunde ohne den Live-Lauf zu verändern. Der letzte Wert derselben Taste bleibt als Referenz. Ein Welttest bleibt für Hindernisse, Sicht, tatsächliches Navigieren und Sammeln erforderlich.

![In der Werft zeigt die Lenkung entgegengesetzte Wirkungen an den Rädern.](research/lenkung.png)

## Der Messaufbau

[Rodden, Hutchinson und Fu, 2010, HEART](https://research.google/pubs/measuring-the-user-experience-on-a-large-scale-user-centered-metrics-for-web-applications/) schlagen vor, vom Ziel über beobachtbare Signale zur Metrik zu gehen. [Nielsens Beitrag zur Erfolgsrate](https://www.nngroup.com/articles/success-rate-the-simplest-usability-metric/) hilft bei der Definition der Aufgabe. Ein grüner Test der Software und ein gelungener erster Spielabend beantworten verschiedene Fragen.

### A. Reproduzierbare technische Gegenproben

Alle Versuche starten mit einem definierten Aufbau. Für die Bedienaufgabe verwende ich Chromium mit 1366 × 768 CSS-Pixeln, Maus und Tastatur. Der alte und neue Editor erhalten dasselbe 5 × 5 Feld mit 17 Rotoren, acht Akkus und einem Sitz mit unverdrahtetem Hubregler. Gezählt wird ab geöffnetem Cockpit. Ein Klick auf eine Aktion oder das Setzen eines Auswahlwerts gilt jeweils als eine Bedienoperation. Die Mauswege innerhalb eines Menüs zählen nicht extra.

| Versuch | Beobachtung | Aussage |
| --- | --- | --- |
| Stand `84a2dd0`, die acht linken Rotoren in Reihenfolge verbinden | 8 × Modul hinzufügen, 8 × Ziel ändern, 8 richtige Ziele | 16 Operationen auf diesem Weg |
| Neuer Editor, gleiche Ziele | „Links · 8“, dann „8 verbinden“, 8 richtige IDs, 0 fremde | 2 Operationen auf diesem Weg |
| Live-Test mit R bis 100 % | 8 aktive Anschlüsse, 32 kW, übrige still | Ein Tastendruck zusätzlich, kein Weltwechsel |
| D aus dem Stand, Leihaufbau | 128° rechts, nach Umpolen 128° links, nach Halbieren 64° links | Richtungswechsel und Wirkung der Verstärkung sind isoliert erkennbar |
| Flacher Prüfstand gegen freie Fahrt | 4 Sitzrichtungen × 130 Schritte mit je 1/60 s, Bewegungs- und Versorgungszustand in jedem Schritt gleich | Übereinstimmung auf dieser Eingabefolge vor Kollisionen |

**Grenzen.** Das Ergebnis ist pfadabhängig. Eine passendere automatisch vorgeschlagene Reihenfolge kann den alten Ablauf verkürzen. Die gezielt symmetrische Aufgabe begünstigt den neuen Gruppenknopf. Das Verhältnis ist keine Aussage über menschliche Bearbeitungszeit oder Spaß. Rendering per Software eignet sich hier für Korrektheit, nicht für Aussagen über Latenz auf einem bestimmten Rechner. Die gemeinsam genutzte Bewegungsfunktion kann in beiden Modi denselben physikalischen Fehler enthalten. Deshalb testen wir zusätzlich erwartete Richtungen, Leistungsgrenzen und die Wirkung eines blockierten Rotors.

Reproduktion mit installiertem Playwright-Chromium oder über die Variable `CHROMIUM` mit dem Pfad zu einem lokalen Chromium:

```sh
npm ci
npm test
SHOT=/tmp/werkfeld-bilder npm run check:feel
npm run build
BUILT=1 npm run check:feel
```

[Die Browsertests](tools/feel-check.mjs) prüfen auch Kabelziehen, Auswahlrahmen, Trennen, Undo und Redo, Rücksetzen, Abbruch, Laden, Einsteigen, erneutes Bearbeiten in der Welt und den lokalen Ergebnisexport. [Kernprüfungen](test/bench.test.js) kommen ohne Browser aus. Für den alten Ablauf nach dem Installieren im aktuellen Arbeitsverzeichnis:

```sh
old=$(mktemp -d)
git archive 84a2dd0 docs | tar -x -C "$old"
python3 -m http.server 8091 --bind 127.0.0.1 --directory "$old"
```

In einem zweiten Terminal im aktuellen Repository `node tools/feel-before.mjs 'http://127.0.0.1:8091/docs/?skin=bay'` aufrufen. Das Skript setzt den Versuchsaufbau nur in einem neuen Browserkontext.

### B. Was Menschen erleben

[Game Experience Questionnaire](https://pure.tue.nl/ws/files/21666907/Game_Experience_Questionnaire_English.pdf), [Intrinsic Motivation Inventory](https://selfdeterminationtheory.org/intrinsic-motivation-inventory/) und [NASA-TLX](https://www.nasa.gov/human-systems-integration-division/nasa-task-load-index-tlx/) geben Anlass, Freude, Kompetenz, Herausforderung, Anstrengung und Frustration auseinanderzuhalten. Ein kurzer Versuch soll keine lange Befragung erfordern. Die drei freiwilligen Fragen im Spiel sind eigene Einzelitems auf einer Skala von 1 bis 5. Sie ergeben keinen validierten Fragebogen und keinen Gesamtscore. Insbesondere kann eine anstrengende Aufgabe Spaß machen.

**Ablauf für einen Erstkontakt.** In einem frischen Tab den [Spieltest](https://manuelkiessling.github.io/builder-playtest/?skin=bay&labor=rotoren&studie=1) öffnen. Aufgabe lesen lassen. Keine Tasten erklären, keine Gruppen zeigen. Erst bei Start beginnt die Messung. Die Aufgabe endet bei exakt acht richtigen Ziel-IDs am Drehregler, mindestens 60 Prozent tatsächlicher Leistung an jedem davon und Stille an allen übrigen Modulen. Der Weg ist frei. Es gibt keinen eingeblendeten Countdown. Wer feststeckt, kann „Aufgabe abbrechen“ wählen und genauso Feedback geben. Der normale Werkstattentwurf und die gespeicherte Laborverkabelung bleiben getrennt.

Die JSON-Datei entsteht nur beim Herunterladen. Das Spiel übermittelt keine Antworten oder Eingabeprotokolle. Schließen ohne Export liefert keine Daten. Dadurch können vor allem frühe Abbrüche fehlen. In einer moderierten Sitzung die Zahl aller Versuche separat notieren.

| Feld | Definition |
| --- | --- |
| `success` | Ziel erreicht oder explizit abgebrochen |
| `wiredMs`, `wiringActions` | Bis zur ersten exakt richtigen Zielmenge, sonst nicht vorhanden |
| `totalMs`, `actions` | Bis zum Ende einschließlich Test. Gezählt werden Zeigertasten und Tastendrücke ohne Wiederholungen und reine Modifikatoren. Der Zähler umfasst auch Kameragesten, keine Rohdaten |
| `wrong`, `undo` | Hinzugekommene falsche Ziel-IDs am Drehregler, auch erneutes Verbinden, sowie ausgelöste Rückgängig-Eingaben. Ein falscher Gruppenbefehl kann acht falsche Ziele ergeben |
| `fun`, `control`, `effort` | Freiwillige Angaben zu Spaß, Vorhersagbarkeit und Bedienanstrengung. Fehlende Antworten offenlassen |

**Nicht im automatischen Kurztest enthalten.** Nach der Aufgabe eine Vorhersage erfragen und erst dann ausprobieren lassen. Erklären lassen, woran die Person ihre Erwartung festgemacht hat. Freies Weiterbauen anbieten und beobachten, welche zweite Variante aus eigenem Antrieb entsteht. Bei Zeitmessung auf lautes Denken während des Versuchs verzichten und Verständnisfragen danach stellen.

| Gegenprobe für die nächste Runde | Was sie aufdeckt | Erfolgskriterium |
| --- | --- | --- |
| Nur die vier äußeren Ecken anschließen | Abhängigkeit von einem passenden Gruppenknopf | Genau vier richtige Rotoren, auch nach Drehen der Ansicht |
| Lenkung absichtlich vertauschen und wiederherstellen | Verständnis für Richtung, Auswahl und mehrere Quellen | Vorhersage korrekt und D dreht wieder rechts, W bleibt vorwärts |
| Alle 17 zuschalten | Lesbarkeit von Stromgrenze und tatsächlicher Leistung | Vor dem Ablesen eine Prognose, danach Erklärung für die rund 94 % |
| Mit denselben Teilen eine zweite Bedienung bauen | Eigeninitiative und Ausdruck | Eigenständige alternative Lösung, freiwilliges Weiterspielen getrennt festhalten |
| Vom Startträger zum ersten kontrollierten Manöver | Übertragbarkeit auf den vollständigen Spielablauf | Material finden, montieren, einsteigen, lenken und anhalten innerhalb von fünf Minuten |

**Entscheidungsregel für die nächste Iteration.** Als erste formative Runde sechs neue Personen mit unterschiedlicher Bauerfahrung beobachten. Wenn zwei an derselben Stelle Hilfe brauchen, den Ablauf dort erneut entwerfen. Ein einziges unbemerktes Überschreiben des Entwurfs blockiert die Freigabe. Für die nächste Variante frische Erstkontakte und bei wiederholten Aufgaben vertauschte Reihenfolgen mit spiegelbildlichen Aufgaben verwenden. Erfolge als Bruch mit Nenner, Abbrüche und Hilfen separat, Zeiten erfolgreicher Versuche als Median und Spannweite sowie alle drei Antworten einzeln berichten. Ein Zeitgewinn bei schlechterer Vorhersage oder geringerer Spielfreude ist Anlass zur Untersuchung. Das sind vorab gesetzte Entwicklungskriterien, keine statistische Wirksamkeitsstudie. Bislang liegen technische Durchläufe und keine Spielerdaten vor.

## Die nächsten Bauversuche in Reihenfolge

1. **Montage am tatsächlichen Teil.** Beim Annähern mit der Maus den passenden Befestigungspunkt hervorheben. Eine transparente Vorschau zeigt Anschluss, Richtung und den freizuhaltenden Raum. Die Vorschau bleibt am gewählten Punkt hängen, bis die Absicht zum Wechsel eindeutig ist. Mausrad oder Taste wechselt zwischen überlappenden Punkten. Bei Konflikten den konkreten Nachbarn markieren. Messen, wie oft das nächste Kommando ein eben gesetztes Teil wieder entfernt.
2. **Wiederholen und spiegeln.** Die letzte Montage samt Ausrichtung auf die Gegenseite übertragen. Vor dem Bestätigen beide Befestigungen, Materialkosten und Kraftpfeile zeigen. Drehrichtung, Sitzbezug und Vorzeichen einzeln prüfen. Eine Änderung in der Historie. Testfall sind zwei gegenüberliegende Räder und ein Hindernis an einem der beiden Plätze.
3. **Baugruppen mit offenen Anschlüssen.** Eine Auswahl mit internen Leitungen als Einheit sichern. Beim Einsetzen neue stabile Identitäten vergeben, interne Ziele umschreiben und externe Leitungen als offene, typisierte Anschlüsse anzeigen. Das gleiche Schubmodul sollte sich an einem Bodenfahrgestell und einem Versuchsträger verwenden lassen. Auch bei späterer Demontage darf keine Leitung stillschweigend auf ein Ersatzteil springen.
4. **Absicht und Materialfluss.** Eine gewünschte Wirkung wie „heben“ oder „einen Bereich ausleuchten“ bestimmt Vorschläge. Der Bauplan aggregiert Bedarf über Teilbaugruppen, zeigt Fundorte und rechnet vorhandene Vorräte an. Wiederholte Zwischenschritte automatisch ausführen. Die Wahl zwischen leichter, kräftiger oder sparsamer bleibt beim Spieler. Am fertigen Entwurf Bedarf und Wirkung dem ersten Plan gegenüberstellen.

Die wichtigste offene Frage ist, ob der schnelle zweite Versuch den Spieler zu einer eigenen dritten Idee verführt. Genau das kann ein automatisierter Klicktest allein nicht beantworten.
