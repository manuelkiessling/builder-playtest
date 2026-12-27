import { dirs, parts } from "./model.js";

export const seatOf = (blocks) => blocks.find((b) => parts[b.id].seat);
export const active = (b) => !!parts[b.id].load;

// Suggest a mixer from attachment points, thrust directions and seat heading.
// The suggestion is editable. Nothing in the simulation checks machine type.
export function suggest(blocks, b) {
  const seat = seatOf(blocks);
  if (!seat || !active(b)) return {};
  const [fx, , fz] = dirs[seat.dir],
    [x, y, z] = dirs[b.dir];
  if (parts[b.id].light) return { f: 1 };
  if (y) return { [y > 0 ? " " : "q"]: 1 };
  const forward = fx * x + fz * z;
  const left = fz * x - fx * z;
  const part = parts[b.id];
  if (part.ratios || part.brake) return {};
  if (part.torque) return { w: forward || left, s: -(forward || left) };
  if (part.steer) return { d: 1, a: -1 };
  if (part.flap) return {};
  const map = {};
  if (forward) map[forward > 0 ? "w" : "s"] = 1;
  else map[left > 0 ? "a" : "d"] = 1;
  return map;
}
export function mixer(blocks) {
  return blocks.map((b) => b.inputs ?? suggest(blocks, b));
}
export function command(map, pressed) {
  let value = 0;
  for (const [key, gain] of Object.entries(map))
    value += (pressed[key] || 0) * gain;
  return Math.max(-1, Math.min(1, value));
}
export function loan() {
  return [
    { id: 1, pos: [0, 0, 0], dir: 0 },
    { id: 6, pos: [0, 1, 0], dir: 0 },
    ...[-1, 1].map((x) => ({ id: 8, pos: [x, 0, -1], dir: 0 })),
    ...[-2, 2].map((x) => ({ id: 2, pos: [x, 0, -1], dir: 0 })),
    { id: 4, pos: [0, 0, 2], dir: 0 },
    { id: 7, pos: [0, 0, -1], dir: 0 },
    { id: 0, pos: [0, 0, 1], dir: 0 },
    ...[-1, 1].map((x) => ({ id: 9, pos: [x, 0, 1], dir: 0 })),
    ...[-2, 2].map((x) => ({ id: 2, pos: [x, 0, 1], dir: 0 })),
  ];
}
