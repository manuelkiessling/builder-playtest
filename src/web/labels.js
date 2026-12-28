import { parts as specs, goals as objectives } from "../core/index.js";
export const raw = ["Scrap metal", "Copper ore", "Rubber"];
export const base = ["Plate", "Wire", "Seal"];
export const partLabels = [
  ["Beam", "Extends the frame and carries power."],
  ["Battery", "Supplies 170 kW by default to connected parts."],
  [
    "Wheel",
    "Rolls freely. Connect the hub to a shaft for drive. The arrow shows the rolling direction.",
  ],
  [
    "Thruster",
    "Produces 1,350 N of thrust along the arrow. Keep the exhaust clear.",
  ],
  ["Floodlight", "Lights the area ahead of the arrow."],
  [
    "Rotor",
    "Produces 4,000 N of thrust at 76 kW. Point up for lift and keep the blades clear.",
  ],
  [
    "Pilot seat",
    "Controls connected parts in the field. Leave space above the seat.",
  ],
  [
    "Motor",
    "Delivers up to 320 N·m across both shaft ends. Connect shafts on either side of the arrow.",
  ],
  [
    "Shaft",
    "Transfers torque between side ports. Align the arrows in parallel.",
  ],
  [
    "Steering hub",
    "Steers a wheel on the same shaft. Adjust maximum travel. Grip limits cornering speed.",
  ],
  [
    "Wing",
    "Generates lift as it moves along the arrow. Fit a control surface to the trailing edge.",
  ],
  [
    "Control surface",
    "Attach behind a wing with the arrows pointing the same way. Adjust travel from ±5° to ±40°.",
  ],
  [
    "Tail fin",
    "Resists sideways motion. Fit a rudder on the trailing edge for yaw control.",
  ],
  [
    "Gearbox",
    "Amber input, green output. Use a selector to shift through four ratios, with adjustable final drive.",
  ],
  [
    "Open differential",
    "Connect the input at the rear. Both side shafts receive equal torque but can spin at different speeds.",
  ],
  [
    "Suspension",
    "Fit on the shaft inboard of the wheel. Adjust spring rate, damping and travel.",
  ],
  [
    "Disc brake",
    "Fit in line with a shaft or beside a wheel. Applies up to 1,250 N·m of braking torque.",
  ],
  ["Fairing", "A passive shell with adjustable taper, surface and mass."],
  [
    "Rudder",
    "Attach behind a tail fin with matching arrows. Deflects the airflow to turn the nose left or right.",
  ],
].map(([name, info]) => ({ name, info }));
export const goalLabels = [
  { name: "Cover ground", hint: "Move 12 m from the start.", unit: "m" },
  { name: "Take off", hint: "Reach an altitude of 6 m.", unit: "m" },
  {
    name: "Light up the yard",
    hint: "Power three floodlights at full brightness.",
    unit: "×",
  },
  { name: "Free build", hint: "Connect any parts and test your design." },
];
export const types = {
  lever: { label: "Lever", axis: ["Up", "Down"] },
  wheel: { label: "Steering wheel", axis: ["Right", "Left"] },
  stick: { label: "Joystick", axis: ["Forward", "Back", "Right", "Left"] },
  dial: { label: "Dial", axis: ["Increase", "Decrease"] },
  toggle: { label: "Switch", axis: ["Activate"] },
  stages: { label: "Selector", axis: ["Step up", "Step down"] },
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
  ({
    " ": "Space",
    arrowup: "↑",
    arrowdown: "↓",
    arrowright: "→",
    arrowleft: "←",
  })[k] || k.toUpperCase();
export function sources(type) {
  if (type === "output") return { axis: "Signal" };
  const l = types[type].axis;
  if (type === "toggle") return { axis: "On" };
  if (type === "stages")
    return {
      axis: "Position",
      one: "Position 1",
      two: "Position 2",
      three: "Position 3",
    };
  let choices = { axis: type === "stick" ? "Forward / back" : "Position" };
  if (type !== "dial")
    Object.assign(choices, { pos: l[0] + " only", neg: l[1] + " only" });
  if (type === "stick")
    Object.assign(choices, {
      side: "Right / left",
      right: "Right only",
      left: "Left only",
    });
  return {
    ...choices,
    rising: "While increasing",
    falling: "While decreasing",
  };
}
export const keys = ["w", "a", "s", "d", "q", "f", " ", "r"];
export const keyName = (k) => (k === " " ? "Space" : k.toUpperCase());

export const names = {
  lever: "Throttle",
  wheel: "Steering",
  stick: "Flight controls",
  part: (b) => parts[b.id].name,
};
