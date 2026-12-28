import { specFor, portNeighbor } from "./assembly.js";
import { parts } from "./catalog.js";
export { parts, goals } from "./catalog.js";
export const dirs = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
];
export const add = (a, b) => a.map((x, i) => x + b[i]);
export const same = (a, b) => a.every((x, i) => x === b[i]);
export function shopping(goal, blocks, stock) {
  let ids = blocks.map((b) => b.id),
    missing = [];
  for (let id of [...goal.need, ...(goal.need.length ? [1] : [])]) {
    let i = ids.indexOf(id);
    if (i === -1) missing.push(id);
    else ids.splice(i, 1);
  }
  let cost = missing.reduce((s, id) => add(s, parts[id].cost), [0, 0, 0]);
  return { missing, deficit: cost.map((x, i) => Math.max(0, x - stock[i])) };
}
export function blocked(blocks, b) {
  const { clearance } = parts[b.id];
  if (!clearance) return false;
  const dir =
    clearance === "above"
      ? [0, 1, 0]
      : dirs[b.dir].map((v) => (clearance === "back" ? -v : v));
  return portNeighbor(blocks, b, dir) !== undefined;
}
export const demandFor = (b, signals) =>
  !parts[b.id].load
    ? 0
    : signals
      ? (signals.get(b) ?? 0)
      : parts[b.id].ratios ||
          parts[b.id].brake ||
          parts[b.id].steer ||
          parts[b.id].flap
        ? 0
        : 1;
export function stats(blocks, signals) {
  let mass = 0,
    power = 0,
    load = 0,
    center = [0, 0, 0];
  for (let b of blocks) {
    let p = specFor(b);
    mass += p.mass;
    power += p.power || 0;
    load += (p.load || 0) * Math.abs(demandFor(b, signals));
    center = add(
      center,
      b.pos.map((x) => x * p.mass),
    );
  }
  center = center.map((x) => x / mass);
  return {
    mass,
    power,
    load,
    center,
    rate: load ? Math.min(power / load, 1) : 1,
  };
}
