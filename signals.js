import { dirs, parts, stats } from "./model.js";

export const keys = ["w", "a", "s", "d", "q", "f", " ", "r"];
export const keyName = (k) => (k === " " ? "␣" : k.toUpperCase());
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
  const [cx, , cz] = stats(blocks).center;
  const torque = (b.pos[2] - cz) * x - (b.pos[0] - cx) * z;
  const forward = fx * x + fz * z;
  const left = fz * x - fx * z;
  const map = {};
  if (parts[b.id].ground) {
    if (forward) {
      map.w = forward;
      map.s = -forward;
    }
    const turn = Math.abs(torque) > 0.1 ? Math.sign(torque) : left;
    if (turn) {
      map.a = turn;
      map.d = -turn;
    }
  } else if (forward) map[forward > 0 ? "w" : "s"] = 1;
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
    ...[-1, 1].map((x) => ({ id: 0, pos: [x, 0, 0], dir: 0 })),
    ...[-2, 2].map((x) => ({ id: 2, pos: [x, 0, 0], dir: 0 })),
    { id: 4, pos: [0, 0, 1], dir: 0 },
  ];
}
