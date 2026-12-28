import { dirs, parts } from "./structure.js";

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
