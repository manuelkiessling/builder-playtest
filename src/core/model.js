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
  if (clearance === "above")
    return blocks.some((other) => same(other.pos, add(b.pos, [0, 1, 0])));

  const end = add(
    b.pos,
    dirs[b.dir].map((x) => (clearance === "back" ? -x : x)),
  );
  return blocks.some((other) => same(other.pos, end));
}
export function stats(blocks, signals) {
  let mass = 0,
    power = 0,
    load = 0,
    center = [0, 0, 0];
  for (let b of blocks) {
    let p = parts[b.id];
    mass += p.mass;
    power += p.power || 0;
    load += (p.load || 0) * (signals ? Math.abs(signals.get(b) || 0) : 1);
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
export function step(blocks, s, dt, signals) {
  let { rate, center, mass } = stats(blocks, signals),
    a = [0, -9.81, 0],
    yaw = 0;
  s.light = 0;
  for (let b of blocks) {
    let p = parts[b.id];
    if (blocked(blocks, b)) continue;
    const drive = signals ? signals.get(b) || 0 : 1;
    s.light += (p.light || 0) * rate * drive;
    if (!p.force || (p.ground && (s.y > 0.01 || b.pos[1] !== 0))) continue;
    let f = dirs[b.dir].map((x) => (x * p.force * rate * drive) / mass);
    a = add(a, f);
    yaw += (b.pos[2] - center[2]) * f[0] - (b.pos[0] - center[0]) * f[2];
  }
  s.angle += yaw * 0.26 * dt;
  let c = Math.cos(s.angle),
    n = Math.sin(s.angle);
  s.vx += (c * a[0] + n * a[2] - 0.5 * s.vx) * dt;
  s.vz += (c * a[2] - n * a[0] - 0.5 * s.vz) * dt;
  s.vy += (a[1] - 0.45 * s.vy) * dt;
  s.x += s.vx * dt;
  s.z += s.vz * dt;
  s.y += s.vy * dt;
  if (s.y < 0) {
    s.y = 0;
    s.vy = 0;
  }
  s.range = Math.max(s.range, Math.hypot(s.x, s.z));
  s.height = Math.max(s.height, s.y);
  s.t += dt;
}
