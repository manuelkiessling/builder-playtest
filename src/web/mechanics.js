import {
  loan,
  roadLab,
  airLab,
  precisionBlank,
  chassisLab,
  wingLab,
  mechanisms,
  parts,
  seatOf,
  specFor,
} from "../core/index.js";
export const labs = {
  road: {
    label: "Road · Fine",
    build: roadLab,
    hint: "W/S drive · A/D steer · G/H shift · Space brake",
  },
  air: {
    label: "Air · Fine",
    build: airLab,
    hint: "W thrust · ↓ pitch up · ↑ pitch down · A/D roll",
  },
  blank: {
    label: "Blank · Fine",
    build: precisionBlank,
    hint: "Select a face to start building",
  },
  antrieb: {
    label: "Drive",
    build: loan,
    hint: "W/S drive · A/D steer · F lights",
  },
  fahrwerk: {
    label: "Chassis",
    build: chassisLab,
    hint: "W/S drive · A/D steer · G/H shift · Space brake",
  },
  flug: {
    label: "Flight",
    build: wingLab,
    hint: "W thrust · ↓ pitch up · ↑ pitch down · A/D roll",
  },
};
export const issues = {
  noSpringWheel: "Check suspension alignment with the wheel",
  noHub: "No wheel on motor · Align shafts across the arrow",
  noWheel: "Fit the steering hub beside a wheel",
  noPanel: "Fit the control surface behind a wing with matching arrows",
  ambiguous: "Connect the wheel on one side only",
  airborne: "No ground contact",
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
        (wheels.length === 1 ? " wheel · " : " wheels · ") +
        powered +
        " driven · " +
        wheels.filter((n) => n.knuckle !== undefined).length +
        " steered",
    );
    if (!powered && !nodes.some((n) => n.spec.force || n.spec.torque))
      rows.push("Connect a motor through a shaft for drive.");
  }
  const wings = nodes.filter((n) => n.spec.area);
  if (wings.length)
    rows.push(
      wings.length +
        (wings.length === 1 ? " wing · " : " wings · ") +
        wings.filter((n) => n.hinge !== undefined).length +
        " attached control surfaces",
    );
  const warnings = [
    ...new Set(nodes.map((n) => issues[n.issue]).filter(Boolean)),
  ];
  if (wings.length && !rig.contacts)
    warnings.push("Frame on ground · Fit wheels to reduce friction");
  if (seat?.board) {
    const linked = new Set(
      seat.board.flatMap((c) => c.outputs.map((o) => o.to)),
    );
    if (nodes.some((n) => n.spec.load && !linked.has(blocks[n.i].uid)))
      warnings.push("Unassigned parts · Connect them in the cockpit editor");
    if (wheels.some((n) => linked.has(blocks[n.i].uid)))
      warnings.unshift(
        "Wheels are passive. Reconnect the motor in the cockpit editor.",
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
  const gear = blocks.findIndex((b) => parts[b.id].ratios);
  const split = blocks.findIndex((b) => parts[b.id].differential);
  const springs = blocks.flatMap((b, i) => (parts[b.id].spring ? [i] : []));
  const brakes = blocks.flatMap((b, i) => (parts[b.id].brake ? [i] : []));
  return (s, compact = false) => {
    const values = [];
    if (motor >= 0 && !compact) {
      const m = s.parts[motor];
      values.push(
        "Motor · " + Math.round(m?.torque ?? 0) + " N·m",
        Math.round(((m?.omega ?? 0) * 30) / Math.PI) + " rpm",
      );
    }
    if (steering >= 0 && !compact)
      values.push("Steering " + degrees(-(s.parts[steering]?.angle ?? 0)));
    if (gear >= 0) {
      const g = s.parts[gear];
      values.push(
        "Gear " +
          (g?.gear ?? 1) +
          " · " +
          +(g?.ratio ?? specFor(blocks[gear]).ratios[0]).toFixed(2) +
          ":1",
      );
    }
    if (!compact && split >= 0) {
      const [a, b] = s.parts[split]?.rpmPorts ?? [0, 0];
      values.push(
        "Differential A/B " + Math.round(a) + " / " + Math.round(b) + " rpm",
      );
    }
    if (!compact && springs.length)
      values.push(
        "Max compression " +
          Math.round(
            Math.max(...springs.map((i) => s.parts[i]?.compression || 0)) * 100,
          ) +
          " cm",
      );
    if (brakes.length)
      values.push(
        "Brakes " +
          Math.round(
            brakes.reduce((v, i) => v + (s.parts[i]?.brakeTorque || 0), 0),
          ) +
          " N·m",
      );
    if (s.scrape > 1) values.push("Frame load " + Math.round(s.scrape) + " N");
    if (air) {
      if (!compact)
        values.push(
          "Lift " + Math.round(s.lift) + " N / Weight " + weight + " N",
        );
      values.push("Pitch " + degrees(s.pitch), "Roll " + degrees(s.roll));
      if (s.parts.some((m) => m.stalled)) values.push("Stall");
    }
    return values.join("  ·  ");
  };
}
