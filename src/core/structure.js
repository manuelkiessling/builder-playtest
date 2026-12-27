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
export const adjacent = (a, b) =>
  a.reduce((s, n, i) => s + Math.abs(n - b[i]), 0) === 1;
export const connected = (blocks) => {
  if (!blocks.length) return false;
  let seen = new Set([blocks[0]]);
  for (let b of seen)
    for (let other of blocks) if (adjacent(b.pos, other.pos)) seen.add(other);
  return seen.size === blocks.length;
};
export function fits(blocks, pos) {
  return (
    pos[1] >= 0 &&
    !blocks.some((b) => same(b.pos, pos)) &&
    blocks.some((b) => adjacent(b.pos, pos))
  );
}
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
  if (b.m) {
    const dir =
      clearance === "above"
        ? [0, 1, 0]
        : dirs[b.dir].map((v) => (clearance === "back" ? -v : v));
    return portNeighbor(blocks, b, dir) !== undefined;
  }
  if (clearance === "above")
    return blocks.some((other) => same(other.pos, add(b.pos, [0, 1, 0])));

  const end = add(
    b.pos,
    dirs[b.dir].map((x) => (clearance === "back" ? -x : x)),
  );
  return blocks.some((other) => same(other.pos, end));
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
