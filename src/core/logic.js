// Signals are signed scalars. Only the actuator mixer clamps to control range.
// Physical measurements keep their native units until explicitly mapped.
import { parts } from "./structure.js";
import { specFor } from "./assembly.js";
const deg = 180 / Math.PI;
const rpm = 30 / Math.PI;
const sample = (unit, get, cap) => ({ unit, get, cap });
export const sensors = {
  speed: sample("km/h", (s) => 3.6 * Math.hypot(s.vx, s.vz)),
  forward: sample("km/h", (s, m, b, heading) => {
    const yaw = s.angle + heading;
    return 3.6 * (s.vx * Math.sin(yaw) + s.vz * Math.cos(yaw));
  }),
  altitude: sample("m", (s) => s.y),
  climb: sample("m/s", (s) => s.vy),
  pitch: sample("°", (s) => s.pitch * deg),
  roll: sample("°", (s) => s.roll * deg),
  pitchRate: sample("°/s", (s) => s.pitchRate * deg),
  rollRate: sample("°/s", (s) => s.rollRate * deg),
  yawRate: sample("°/s", (s) => -s.yawRate * deg),
  acceleration: sample("m/s²", (s) => s.az ?? 0),
  lateral: sample("m/s²", (s) => -(s.ax ?? 0)),
  lift: sample("N", (s) => s.lift),
  rpm: sample("rpm", (_, m) => m.omega * rpm, "torque"),
  wheel: sample(
    "km/h",
    (_, m, b) => m.spin * specFor(b).radius * 3.6,
    "ground",
  ),
  load: sample("N", (_, m) => m.normal ?? 0, "ground"),
  contact: sample("", (_, m) => Number(m.normal > 0), "ground"),
  travel: sample("mm", (_, m) => (m.compression ?? 0) * 1000, "spring"),
  angle: sample("°", (_, m) => -m.angle * deg, "steer"),
  gear: sample("", (_, m) => m.gear, "ratios"),
  demand: sample("", (_, m) => m.drive, "load"),
};
const limit = (v, min, max) => Math.max(min, Math.min(max, v));
export function interpolate(points, x) {
  if (
    points.length < 2 ||
    points.some(
      ([v, y], i) =>
        !Number.isFinite(v) ||
        !Number.isFinite(y) ||
        (i && v <= points[i - 1][0]),
    )
  )
    return NaN;
  if (x <= points[0][0]) return points[0][1];
  for (let i = 1; i < points.length; i++) {
    const [b, y] = points[i],
      [a, z] = points[i - 1];
    if (x <= b) return z + ((x - a) * (y - z)) / (b - a);
  }
  return points.at(-1)[1];
}
function op(inputs, run, defaults = {}) {
  return { inputs, run, defaults };
}
export const operations = {
  control: op([], null, { source: "axis" }),
  sensor: op([], null, { sensor: "speed" }),
  constant: op([], (_, n) => n.value, { value: 1 }),
  curve: op(["X"], ([x], n) => interpolate(n.points, x), {
    points: [
      [0, 0],
      [50, 0.5],
      [100, 1],
    ],
  }),
  gain: op(["X"], ([x], n) => x * n.gain + n.bias, { gain: 1, bias: 0 }),
  add: op(["A", "B"], ([a, b]) => a + b),
  subtract: op(["A", "B"], ([a, b]) => a - b),
  multiply: op(["A", "B"], ([a, b]) => a * b),
  divide: op(["A", "B"], ([a, b]) => (b === 0 ? NaN : a / b)),
  abs: op(["X"], ([x]) => Math.abs(x)),
  min: op(["A", "B"], ([a, b]) => Math.min(a, b)),
  max: op(["A", "B"], ([a, b]) => Math.max(a, b)),
  clamp: op(["X"], ([x], n) => (n.min > n.max ? NaN : limit(x, n.min, n.max)), {
    min: -1,
    max: 1,
  }),
  threshold: op(
    ["X"],
    ([x], n, m) =>
      n.low > n.high
        ? NaN
        : Number(x >= n.high || (m.value === 1 && x > n.low)),
    { low: 0.4, high: 0.6 },
  ),
  select: op(["Gate", "On", "Off"], ([gate, a, b]) => (gate >= 0.5 ? a : b)),
  smooth: op(
    ["X"],
    ([x], n, m, dt) =>
      n.seconds <= 0
        ? NaN
        : x + ((m.value ?? x) - x) * Math.exp(-dt / n.seconds),
    { seconds: 0.25 },
  ),
  integrate: op(
    ["X"],
    ([x], n, m, dt) =>
      n.min > n.max ? NaN : limit((m.value ?? 0) + x * dt, n.min, n.max),
    { min: -1, max: 1 },
  ),
  rate: op(["X"], ([x], n, m, dt) => {
    const change = x - (m.last ?? x);
    m.last = x;
    return dt > 0 ? change / dt : 0;
  }),
  output: op(["In"], ([x]) => x, { outputs: [] }),
};
export function logicNode(type, x, y, options = {}) {
  const op = operations[type];
  return {
    id: crypto.randomUUID(),
    type,
    x,
    y,
    inputs: op.inputs.map(() => null),
    ...structuredClone(op.defaults),
    ...options,
  };
}
export function buses(nodes = []) {
  return nodes.filter((n) => n.type === "output");
}
export function circuit(blocks) {
  const nodes = structuredClone(
    blocks.find((b) => parts[b.id].seat)?.logic ?? [],
  );
  const targets = new Set(
    blocks.filter((b) => parts[b.id].load).map((b) => b.uid),
  );
  for (const bus of buses(nodes))
    bus.outputs = bus.outputs.filter((o) => targets.has(o.to));
  return nodes;
}
// One producer per input, arbitrary fan-out. Feedback crosses the physics
// boundary, so no cable may depend on its own result in the current tick.
export function connect(nodes, from, to, index) {
  const source = nodes.find((n) => n.id === from),
    target = nodes.find((n) => n.id === to);
  if (
    !source ||
    !target ||
    source.type === "output" ||
    !Object.hasOwn(target.inputs, index)
  )
    return false;
  const seen = new Set(),
    byId = new Map(nodes.map((n) => [n.id, n]));
  function depends(id) {
    if (id === to) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    return byId.get(id)?.inputs.some(depends);
  }
  if (depends(from)) return false;
  target.inputs[index] = from;
  return true;
}
export function removeNode(nodes, id) {
  const i = nodes.findIndex((n) => n.id === id);
  if (i < 0) return;
  nodes.splice(i, 1);
  for (const node of nodes)
    node.inputs = node.inputs.map((k) => (k === id ? null : k));
}
// Compile the topology once per edit. Runtime history never enters the save.
export function processor(nodes, blocks, controls, read) {
  const byId = new Map(nodes.map((n) => [n.id, n])),
    order = [],
    seen = new Set(),
    active = new Set();
  const issues = new Map(),
    values = new Map(),
    memory = new Map();
  const heading =
    ((blocks.find((b) => parts[b.id].seat)?.dir ?? 0) * Math.PI) / 2;
  const partsById = new Map(blocks.map((b, i) => [b.uid, i]));
  function visit(n) {
    if (active.has(n)) {
      issues.set(n.id, "cycle");
      return;
    }
    if (seen.has(n)) return;
    seen.add(n);
    active.add(n);
    for (const id of n.inputs) if (byId.has(id)) visit(byId.get(id));
    active.delete(n);
    order.push(n);
  }
  nodes.forEach(visit);
  const errors = new Map();
  function reset() {
    values.clear();
    errors.clear();
    memory.clear();
  }
  function advance(s, dt) {
    for (const n of order) {
      const { id, type } = n,
        op = operations[type],
        m = memory.get(id) ?? {};
      const inputs = n.inputs.map((k) => values.get(k));
      let error = issues.get(id),
        v;
      if (!error) {
        if (type === "sensor") {
          const sensor = sensors[n.sensor],
            i = partsById.get(n.part),
            b = blocks[i];
          if (
            !sensor ||
            (sensor.cap && (!n.part || !b || !parts[b.id][sensor.cap]))
          )
            error = "part";
          else if (!s || (sensor.cap && !s.parts[i])) v = 0;
          else v = sensor.get(s, s.parts[i], b, heading);
        } else if (type === "control") {
          const c = controls.find((c) => c.uid && c.uid === n.control);
          if (c) v = read(c, n.source);
          else error = "control";
        } else if (
          !op ||
          n.inputs.length !== op.inputs.length ||
          n.inputs.some((k) => !byId.has(k))
        )
          error = "open";
        else if (n.inputs.some((k) => errors.has(k))) error = "upstream";
        else v = op.run(inputs, n, m, dt);
      }
      if (!Number.isFinite(v)) error ??= "invalid";
      if (error) {
        errors.set(id, error);
        values.set(id, 0);
        memory.delete(id);
      } else {
        errors.delete(id);
        values.set(id, v);
        m.value = v;
        memory.set(id, m);
      }
    }
  }
  return { values, errors, advance, reset };
}
