import { loan, wingLab, mechanisms, parts, seatOf } from "../core/index.js";
export const labs = {
  antrieb: {
    label: "Antrieb",
    build: loan,
    hint: "W/S fahren · A/D lenken · F Licht",
  },
  flug: {
    label: "Flug",
    build: wingLab,
    hint: "W Schub · ↓ ziehen · ↑ drücken · A/D rollen",
  },
};
export const issues = {
  noHub: "Motor ohne Rad · Wellen quer zum Pfeil ausrichten",
  noWheel: "Lenkmodul direkt neben ein Rad setzen",
  noPanel: "Klappe hinter Tragfläche setzen · gleiche Richtung",
  ambiguous: "Rad nur von einer Seite anschließen",
  airborne: "Kein Bodenkontakt",
};
export function describe(blocks) {
  const rig = mechanisms(blocks),
    { nodes } = rig,
    seat = seatOf(blocks);
  const rows = [];
  const wheels = nodes.filter((n) => n.spec.ground);
  if (wheels.length) {
    const powered = wheels.filter((n) => n.driven).length;
    rows.push(
      wheels.length +
        (wheels.length === 1 ? " Rad · " : " Räder · ") +
        powered +
        " angetrieben · " +
        wheels.filter((n) => n.knuckle !== undefined).length +
        " gelenkt",
    );
    if (!powered && !nodes.some((n) => n.spec.force || n.spec.torque))
      rows.push("Für Antrieb einen Motor über Wellen verbinden.");
  }
  const wings = nodes.filter((n) => n.spec.area);
  if (wings.length)
    rows.push(
      wings.length +
        (wings.length === 1 ? " Fläche · " : " Flächen · ") +
        wings.filter((n) => n.hinge !== undefined).length +
        " Klappen gekoppelt",
    );
  const warnings = [
    ...new Set(nodes.map((n) => issues[n.issue]).filter(Boolean)),
  ];
  if (seat?.board) {
    const linked = new Set(
      seat.board.flatMap((c) => c.outputs.map((o) => o.to)),
    );
    if (nodes.some((n) => n.spec.load && !linked.has(blocks[n.i].uid)))
      warnings.push("Freie Aktoren · im Cockpit verkabeln");
    if (wheels.some((n) => linked.has(blocks[n.i].uid)))
      warnings.unshift(
        "Räder sind jetzt passiv. Motorkabel im Cockpit neu setzen.",
      );
  }
  return (
    rows.map((t) => "<p>" + t + "</p>").join("") +
    warnings.map((t) => '<p class="warn">' + t + "</p>").join("")
  );
}
const degrees = (a) => Math.round(((a ?? 0) * 180) / Math.PI) + "°";
export function telemetry(blocks) {
  const weight = Math.round(mechanisms(blocks).weight);
  const air = blocks.some((b) => parts[b.id].area);
  const motor = blocks.findIndex((b) => parts[b.id].torque);
  const steering = blocks.findIndex((b) => parts[b.id].steer);
  return (s, compact = false) => {
    const values = [];
    if (motor >= 0 && !compact) {
      const m = s.parts[motor];
      values.push(
        "Motor 1 · " + Math.round(m?.torque ?? 0) + " Nm",
        Math.round(((m?.omega ?? 0) * 30) / Math.PI) + " U/min",
      );
    }
    if (steering >= 0 && !compact)
      values.push("Lenkung 1 · " + degrees(-(s.parts[steering]?.angle ?? 0)));
    if (air) {
      if (!compact)
        values.push(
          "Auftrieb " + Math.round(s.lift) + " N / Gewicht " + weight + " N",
        );
      values.push("Nick " + degrees(s.pitch), "Roll " + degrees(s.roll));
      if (s.parts.some((m) => m.stalled)) values.push("Strömungsabriss");
    }
    return values.join("  ·  ");
  };
}
