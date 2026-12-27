// Inputs are processed on collection. Costs are in processed units.
export const raw = ["Schrott", "Kupfererz", "Kautschuk"];
export const base = ["Platte", "Leitung", "Dichtung"];
export const parts = [
  {
    name: "Träger",
    cost: [1, 0, 0],
    mass: 1,
    info: "Verlängert die Konstruktion und leitet Strom.",
  },
  {
    name: "Akku",
    cost: [2, 3, 0],
    mass: 2,
    power: 8,
    info: "Versorgt alle verbundenen Module mit 8 kW.",
  },
  {
    name: "Antriebsrad",
    cost: [1, 1, 2],
    mass: 1,
    load: 3,
    force: 18,
    ground: true,
    info: "Schiebt am Boden in Pfeilrichtung. Paarweise montieren für Geradeauslauf.",
  },
  {
    name: "Schubdüse",
    cost: [2, 2, 1],
    mass: 1.5,
    load: 5,
    force: 55,
    info: "Wirkt in Pfeilrichtung, auch in der Luft.",
  },
  {
    name: "Strahler",
    cost: [1, 2, 0],
    mass: 0.5,
    load: 2,
    light: 1,
    info: "Beleuchtet die Umgebung in Pfeilrichtung.",
  },
  {
    name: "Rotor",
    cost: [2, 1, 2],
    mass: 1,
    load: 4,
    force: 108,
    info: "108 N Schub bei 4 kW. Zum Abheben nach oben ausrichten und die Rotorfläche frei halten.",
  },
  {
    name: "Steuersitz",
    cost: [1, 1, 0],
    mass: 1,
    seat: true,
    info: "Gibt dir in der Welt Kontrolle über die angeschlossenen Module. Halte den Platz darüber frei.",
  },
];
export const goals = [
  {
    name: "Strecke machen",
    hint: "Bewege dich 12 m über den Boden.",
    need: [2, 2],
    metric: "range",
    target: 12,
    unit: "m",
  },
  {
    name: "Abheben",
    hint: "Erreiche 6 m Höhe.",
    need: [5, 5],
    metric: "height",
    target: 6,
    unit: "m",
  },
  {
    name: "Licht ins Dunkel",
    hint: "Betreibe 3 Strahler mit voller Leistung.",
    need: [4, 4, 4],
    metric: "light",
    target: 3,
    unit: "×",
  },
  {
    name: "Freies Bauen",
    hint: "Verbinde beliebige Module und teste sie.",
    need: [],
  },
];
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
  if (parts[b.id].seat)
    return blocks.some((other) => same(other.pos, add(b.pos, [0, 1, 0])));
  if (b.id < 3) return false;
  const end = add(
    b.pos,
    dirs[b.dir].map((x) => (b.id === 3 ? -x : x)),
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
