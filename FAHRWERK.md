# Chassis

[Prüfaufbau starten](https://manuelkiessling.github.io/builder-playtest/?skin=yard&labor=fahrwerk)

Die Bauteile verwenden drei getrennte Schnittstellen. Die Struktur hält die Maschine zusammen. Über das Cockpit laufen normierte Steuersignale. Mechanische Ports übertragen Drehmoment und Drehzahl. Ein Stromanschluss macht ein Rad also noch nicht zum Antriebsrad.

* **Gearbox** verbindet zwei Wellen. Die Eingangsdrehzahl ist gleich der Ausgangsdrehzahl mal Übersetzung. Das Ausgangsdrehmoment wächst um denselben Faktor. Die vier Übersetzungen sind 2,8, 1,65, 1 und 0,68.
* **Open differential** koppelt den Eingang an den Mittelwert der beiden Abtriebsdrehzahlen. Beide Ausgänge erhalten gleich viel Drehmoment. In Kurven kann sich das äußere Rad schneller drehen. Hängt ein Rad in der Luft, kann es hochdrehen und die nutzbare Zugkraft sinkt.
* **Suspension** sitzt direkt über dem Rad. Federkraft und Dämpfung hängen von Einfederweg und Einfedergeschwindigkeit ab. Nach 22 cm Federweg greift der Anschlag.
* **Disc brake** wirkt an der Welle in beide Drehrichtungen. Auch ein frei laufendes Rad kann gebremst werden. Erst der Bodenkontakt bremst die Maschine.

Im Beispiel steuern W/S den Motor und A/D die Lenkung. G schaltet hoch, H herunter. Die Leertaste betätigt die Bremsen. Tab öffnet den Cockpit-Editor. Die Belegungen und Verbindungen sind frei änderbar.
