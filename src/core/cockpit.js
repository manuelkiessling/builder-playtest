import { buses, circuit, processor } from "./logic.js";
import { parts, dirs, stats } from "./structure.js";
import { suggest, active, seatOf } from "./signals.js";

export const instruments = {
  lever: {
    keys: ["w", "s"],
    mode: "stay",
  },
  wheel: {
    keys: ["d", "a"],
    mode: "spring",
  },
  stick: {
    keys: ["w", "s", "d", "a"],
    mode: "spring",
  },
  dial: {
    keys: ["r", "f"],
    mode: "stay",
  },
  toggle: { keys: ["f"], mode: "stay" },
  stages: {
    keys: ["r", "f"],
    mode: "stay",
  },
};
export const clamp = (n, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, n));
export const instrument = (type, slot) => ({
  type,
  slot,
  name: type,
  mode: instruments[type].mode,
  keys: [...instruments[type].keys],
  outputs: [],
});
export function identify(blocks) {
  for (const b of blocks)
    if (active(b) && !b.uid) b.uid = globalThis.crypto.randomUUID();
}
export function propose(blocks, names = {}) {
  identify(blocks);
  const rest = blocks.map((b) => suggest(blocks, b)),
    result = [];
  function add(type, name, bind, connections, mode) {
    const c = instrument(type, result.length);
    Object.assign(c, {
      name,
      keys: bind,
      outputs: connections,
      mode: mode ?? c.mode,
    });
    result.push(c);
  }
  const surfaces = [];
  const hasRudder = blocks.some((b) => parts[b.id].vertical);
  for (const [type, name, a, b] of [
    ["lever", names.lever ?? "lever", "w", "s"],
    ["wheel", names.wheel ?? "wheel", "d", "a"],
  ]) {
    const outputs = [];
    blocks.forEach((block, i) => {
      const map = rest[i];
      if (!active(block) || (!map[a] && !map[b])) return;
      if (map[a] && map[b] && map[a] !== -map[b]) return;
      if (hasRudder && parts[block.id].steer) {
        surfaces.push({ to: block.uid, source: "side", gain: map[a] });
      } else
        outputs.push({
          to: block.uid,
          source: map[a] && map[b] ? "axis" : map[a] ? "pos" : "neg",
          gain: map[a] || map[b],
        });
      delete map[a];
      delete map[b];
    });
    if (outputs.length) add(type, name, [a, b], outputs, "spring");
  }
  // Classify surfaces by their moment arm about the actual mass centre.
  // Moving the seat alone must not turn a short-span aileron into an elevator.
  const { center } = stats(blocks);
  const seat = seatOf(blocks);
  if (seat)
    for (const b of blocks) {
      if (!parts[b.id].flap) continue;
      const [fx, , fz] = dirs[seat.dir],
        x = b.pos[0] - center[0],
        z = b.pos[2] - center[2];
      const left = x * fz - z * fx,
        fore = x * fx + z * fz;
      const vertical = parts[b.id].vertical;
      const roll = !vertical && Math.abs(left) >= Math.abs(fore) && left !== 0;
      surfaces.push({
        to: b.uid,
        source: vertical || roll ? "side" : "axis",
        gain: roll
          ? Math.sign(left) * (hasRudder ? 0.5 : 1)
          : fore < 0
            ? 1
            : -1,
      });
    }
  if (surfaces.length)
    add(
      "stick",
      names.stick ?? "stick",
      ["arrowup", "arrowdown", "d", "a"],
      surfaces,
      "spring",
    );
  const byKey = new Map();
  blocks.forEach((block, i) => {
    if (!active(block)) return;
    for (const [key, gain] of Object.entries(rest[i])) {
      const mode = parts[block.id].light ? "stay" : "spring";
      const name = key + mode;
      if (!byKey.has(name))
        byKey.set(name, {
          key,
          mode,
          label: names.part?.(block) ?? parts[block.id].kind,
          outputs: [],
        });
      byKey.get(name).outputs.push({ to: block.uid, source: "axis", gain });
    }
  });
  for (const { key, mode, label, outputs } of byKey.values())
    add("toggle", label, [key], outputs, mode);
  for (const [cap, type, name, keys] of [
    ["ratios", "stages", "Gear", ["g", "h"]],
    [
      "brake",
      "toggle",
      "Brake",
      [result.some((c) => c.keys.includes(" ")) ? "b" : " "],
    ],
  ]) {
    const routes = blocks
      .filter((b) => parts[b.id][cap])
      .map((b) => ({ to: b.uid, source: "axis", gain: 1 }));
    if (routes.length)
      add(type, name, keys, routes, cap === "brake" ? "spring" : "stay");
  }
  // Keep the two continuous controls on opposite edges of the first page.
  const stick = result.find((c) => c.type === "stick");
  if (stick && result[0].type === "lever") {
    const other = result.find((c) => c.slot === 3);
    if (other) other.slot = stick.slot;
    stick.slot = 3;
  }
  return result;
}
export function layout(blocks, names) {
  identify(blocks);
  const board = seatOf(blocks).board;
  if (!board) return propose(blocks, names);
  const result = structuredClone(board);
  for (const c of result)
    c.outputs = c.outputs.filter((o) =>
      blocks.some((b) => active(b) && b.uid === o.to),
    );
  return result;
}
export function read(v, source) {
  switch (source) {
    case "pos":
      return Math.max(0, v.y);
    case "neg":
      return Math.max(0, -v.y);
    case "side":
      return v.x;
    case "right":
      return Math.max(0, v.x);
    case "left":
      return Math.max(0, -v.x);
    case "one":
    case "two":
    case "three":
      return Number(
        Math.round(v.y * 3) === ["", "one", "two", "three"].indexOf(source),
      );
    case "rising":
      return Number(v.delta > 0);
    case "falling":
      return Number(v.delta < 0);
    default:
      return v.y;
  }
}
export function controller(board, blocks, nodes = circuit(blocks)) {
  const values = new Map(),
    signals = new Map(),
    pressed = new Set();
  const targets = new Map(blocks.filter(active).map((b) => [b.uid, b]));
  const channels = [...board, ...buses(nodes)];
  const logic = processor(nodes, blocks, board, (c, source) =>
    read(values.get(c), source),
  );
  function reset() {
    logic.reset();
    pressed.clear();
    for (const c of board)
      values.set(
        c,
        Object.assign(values.get(c) ?? {}, {
          x: 0,
          y: 0,
          prev: 0,
          delta: 0,
          grip: false,
        }),
      );
    for (const b of blocks) signals.set(b, 0);
  }
  reset();
  function key(k, down) {
    if (!down) {
      pressed.delete(k);
      return;
    }
    if (pressed.has(k)) return;
    pressed.add(k);
    for (const c of board) {
      const v = values.get(c),
        index = c.keys.indexOf(k);
      if (index < 0 || v.grip) continue;
      if (c.type === "toggle") v.y = c.mode === "stay" ? 1 - v.y : 1;
      else if (c.type === "stages")
        v.y = clamp(Math.round(v.y * 3) + (index ? -1 : 1), 0, 3) / 3;
      else if (c.mode === "step") {
        const axis = index >= 2 ? "x" : "y";
        v[axis] = clamp(
          Math.round(v[axis] * 10 + (index % 2 ? -1 : 1)) / 10,
          c.type === "dial" ? 0 : -1,
        );
      }
    }
  }
  function advance(dt, state) {
    for (const b of blocks) signals.set(b, 0);
    for (const c of board) {
      const v = values.get(c);
      const direction = (i) =>
        Number(pressed.has(c.keys[i])) - Number(pressed.has(c.keys[i + 1]));
      if (!v.grip) {
        if (c.type === "toggle" && c.mode === "spring")
          v.y = Number(pressed.has(c.keys[0]));
        else if (!["toggle", "stages"].includes(c.type) && c.mode !== "step") {
          for (const axis of c.type === "stick" ? ["x", "y"] : ["y"]) {
            // A spring stick can be held at half travel from the keyboard.
            // Panel and pointer input already have continuous travel.
            const fine =
              c.type === "stick" && c.mode === "spring" && pressed.has("shift");
            const input = direction(axis === "x" ? 2 : 0) * (fine ? 0.5 : 1);
            // Ease into lock so a tap makes a small correction. Direct analog
            // input, countersteering and spring return stay responsive.
            if (
              c.type === "wheel" &&
              c.mode === "spring" &&
              input &&
              input * v.y >= 0
            ) {
              v.y = input * Math.min(1, Math.sqrt(Math.abs(v.y)) + 2 * dt) ** 2;
              continue;
            }
            const change =
              c.mode === "spring"
                ? clamp(input - v[axis], -dt * 4.5, dt * 4.5)
                : input * dt * 0.85;
            v[axis] = clamp(v[axis] + change, c.type === "dial" ? 0 : -1);
          }
        }
      }
      v.delta = Math.sign(v.y - v.prev);
      v.prev = v.y;
    }
    logic.advance(state, dt);
    for (const c of channels)
      for (const o of c.outputs) {
        const b = targets.get(o.to);
        if (b) signals.set(b, signals.get(b) + contribution(c, o));
      }
    for (const [b, out] of signals)
      signals.set(b, clamp(out, parts[b.id].signed ? -1 : 0));
    return signals;
  }
  function grab(c) {
    const v = values.get(c);
    if (!v || v.grip) return false;
    v.grip = true;
    if (c.type === "toggle") v.y = c.mode === "stay" ? 1 - v.y : 1;
    return true;
  }
  // Analog inputs are normalized by the device adapter before they arrive.
  function set(c, x, y) {
    const v = values.get(c);
    if (!v?.grip || c.type === "toggle") return;
    if (c.type === "stick") v.x = clamp(x);
    v.y =
      c.type === "stages"
        ? Math.round(clamp(y, 0, 1) * 3) / 3
        : clamp(y, c.type === "dial" ? 0 : -1);
  }
  function release(c) {
    const v = values.get(c);
    if (!v) return;
    v.grip = false;
    if (c.type === "toggle" && c.mode === "spring") v.y = 0;
  }
  function value(c) {
    const { x, y } = values.get(c);
    return { x, y };
  }
  const input = { key, grab, set, release, value, reset };
  function contribution(control, route) {
    const signal =
      control.type === "output"
        ? (logic.values.get(control.id) ?? 0)
        : read(values.get(control), route.source);
    return signal * route.gain;
  }
  return { input, key, advance, reset, signals, contribution, logic, channels };
}
