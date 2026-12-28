// Construction helpers produce ordinary, editable wiring. The solver does not
// branch on examples, machine classes or node coordinates.
import { logicNode, removeNode, buses } from "./logic.js";
// Lift one axis and its existing signed routes into an editable path.
// The direct route is moved, not copied: the actuator must only receive it once.
export function insertPath(nodes, control, routes, name, mode = "direct") {
  if (
    !routes.length ||
    !routes.every(
      (o) => o.source === routes[0].source && control.outputs.includes(o),
    )
  )
    return;
  control.uid ??= crypto.randomUUID();
  const top = nodes.length ? Math.max(...nodes.map((n) => n.y)) + 210 : 0;
  function add(type, x, y, options = {}, ...inputs) {
    const n = logicNode(type, x, top + y, options);
    inputs.forEach((v, i) => (n.inputs[i] = v.id));
    nodes.push(n);
    return n;
  }
  const input = add("control", 0, 0, {
    control: control.uid,
    source: routes[0].source,
  });
  let result = input;
  if (mode === "speed") {
    const speed = add("sensor", 0, 172);
    const curve = add(
      "curve",
      215,
      172,
      {
        points: [
          [0, 1],
          [50, 0.6],
          [100, 0.25],
        ],
      },
      speed,
    );
    result = add("multiply", 430, 0, {}, input, curve);
  }
  if (mode === "hold") {
    // A proportional path handles large errors. Bounded integral action
    // compensates for sustained loads without winding up at full throttle.
    const target = add("gain", 215, 0, { gain: 80 }, input);
    const speed = add("sensor", 215, 172, { sensor: "forward" });
    const error = add("subtract", 430, 0, {}, target, speed);
    const p = add("gain", 860, 0, { gain: 0.08 }, error);
    const sum = add("integrate", 645, 172, { min: -3, max: 3 }, error);
    const i = add("gain", 860, 172, { gain: 0.025 }, sum);
    result = add("add", 1075, 0, {}, p, i);
  }
  if (mode === "damping") {
    const rate = add("sensor", 0, 172, { sensor: "rollRate" });
    const feedback = add("gain", 215, 172, { gain: 0.018 }, rate);
    result = add("subtract", 430, 0, {}, input, feedback);
  }
  const bus = add(
    "output",
    result.x + 230,
    0,
    {
      name,
      origin: input.id,
      outputs: routes.map((o) => ({ ...o, source: "axis" })),
    },
    result,
  );
  control.outputs = control.outputs.filter((o) => !routes.includes(o));
  return bus;
}
export function restoreDirect(nodes, board, bus) {
  const input = nodes.find((n) => n.id === bus.origin);
  const c = board.find((c) => c.uid && c.uid === input?.control);
  if (!c) return false;
  for (const route of bus.outputs)
    if (!c.outputs.some((o) => o.to === route.to && o.source === input.source))
      c.outputs.push({ ...route, source: input.source });
  removeNode(nodes, bus.id);
  return true;
}
// Follow the graph for diagnostics and control-specific bench comparisons.
export function routesFor(c, nodes) {
  const seen = new Set(),
    byId = new Map(nodes.map((n) => [n.id, n]));
  function uses(id) {
    const n = byId.get(id);
    if (!n || seen.has(n)) return false;
    seen.add(id);
    return n.type === "control"
      ? !!c.uid && n.control === c.uid
      : n.inputs.some(uses);
  }
  return c.outputs.concat(
    buses(nodes).flatMap((bus) => {
      seen.clear();
      return uses(bus.id) ? bus.outputs : [];
    }),
  );
}
