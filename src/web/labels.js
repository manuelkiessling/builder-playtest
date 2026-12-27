import { parts as specs, goals as objectives } from "../core/index.js";
export const raw = ["Schrott", "Kupfererz", "Kautschuk"];
export const base = ["Platte", "Leitung", "Dichtung"];
export const partLabels = [
  { name: "Träger", info: "Verlängert die Konstruktion und leitet Strom." },
  { name: "Akku", info: "Versorgt alle verbundenen Module mit 8 kW." },
  {
    name: "Rad",
    info: "Rollt passiv. Seitlich an Motor, Welle oder Lenkmodul stecken. Pfeil zeigt die Rollrichtung.",
  },
  { name: "Schubdüse", info: "Wirkt in Pfeilrichtung, auch in der Luft." },
  { name: "Strahler", info: "Beleuchtet die Umgebung in Pfeilrichtung." },
  {
    name: "Rotor",
    info: "108 N Schub bei 4 kW. Zum Abheben nach oben ausrichten und die Rotorfläche frei halten.",
  },
  {
    name: "Steuersitz",
    info: "Gibt dir in der Welt Kontrolle über die angeschlossenen Module. Halte den Platz darüber frei.",
  },
  {
    name: "E-Motor",
    info: "42 Nm auf beiden Seiten zusammen. Wellen links und rechts quer zum Pfeil ansetzen.",
  },
  {
    name: "Welle",
    info: "Überträgt Drehmoment seitlich von Nabe zu Nabe. Pfeile parallel ausrichten.",
  },
  {
    name: "Lenkmodul",
    info: "Schlägt direkt seitlich montierte Räder bis 32° ein. Leitet auch Drehmoment weiter.",
  },
  {
    name: "Tragfläche",
    info: "Auftrieb bei Fahrt in Pfeilrichtung. Klappe an die Hinterkante setzen.",
  },
  {
    name: "Klappe",
    info: "Hinter eine Tragfläche mit gleichem Pfeil setzen. ±28° über das Cockpit.",
  },
  {
    name: "Leitwerk",
    info: "Erzeugt bei seitlicher Anströmung eine Gegenkraft. Am Heck stabilisiert es den Kurs.",
  },
];
export const goalLabels = [
  {
    name: "Strecke machen",
    hint: "Bewege dich 12 m über den Boden.",
    unit: "m",
  },
  { name: "Abheben", hint: "Erreiche 6 m Höhe.", unit: "m" },
  {
    name: "Licht ins Dunkel",
    hint: "Betreibe 3 Strahler mit voller Leistung.",
    unit: "×",
  },
  { name: "Freies Bauen", hint: "Verbinde beliebige Module und teste sie." },
];
export const types = {
  lever: { label: "Regler", axis: ["Hoch", "Runter"] },
  wheel: { label: "Lenkrad", axis: ["Rechts", "Links"] },
  stick: { label: "Steuerknüppel", axis: ["Vor", "Zurück", "Rechts", "Links"] },
  dial: { label: "Drehregler", axis: ["Mehr", "Weniger"] },
  toggle: { label: "Schalter", axis: ["Schalten"] },
  stages: { label: "Stufenschalter", axis: ["Höher", "Tiefer"] },
};
export const parts = specs.map((p, i) => ({ ...p, ...partLabels[i] }));
export const goals = objectives.map((g, i) => ({ ...g, ...goalLabels[i] }));
export const keyboard = [
  ..."abdfghijklmnopqrstuvwxyz0123456789 ",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
];
export const keyLabel = (k) =>
  ({ " ": "␣", arrowup: "↑", arrowdown: "↓", arrowright: "→", arrowleft: "←" })[
    k
  ] || k.toUpperCase();
export function sources(type) {
  const l = types[type].axis;
  if (type === "toggle") return { axis: "Ein" };
  if (type === "stages")
    return {
      axis: "Stellung",
      one: "Nur Stufe 1",
      two: "Nur Stufe 2",
      three: "Nur Stufe 3",
    };
  let choices = { axis: type === "stick" ? "Vor / zurück" : "Stellung" };
  if (type !== "dial")
    Object.assign(choices, { pos: "Nur " + l[0], neg: "Nur " + l[1] });
  if (type === "stick")
    Object.assign(choices, {
      side: "Rechts / links",
      right: "Nur rechts",
      left: "Nur links",
    });
  return { ...choices, rising: "Bei Zunahme", falling: "Bei Abnahme" };
}
export const keys = ["w", "a", "s", "d", "q", "f", " ", "r"];
export const keyName = (k) => (k === " " ? "␣" : k.toUpperCase());

export const names = {
  lever: "Fahrt",
  wheel: "Lenkung",
  stick: "Flugsteuerung",
  part: (b) => parts[b.id].name,
};
