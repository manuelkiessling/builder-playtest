import { parts } from "./model.js";
import { mixer, active, seatOf } from "./signals.js";

export const types = {
  lever: {
    label: "Regler",
    axis: ["Hoch", "Runter"],
    keys: ["w", "s"],
    mode: "stay",
  },
  wheel: {
    label: "Lenkrad",
    axis: ["Rechts", "Links"],
    keys: ["d", "a"],
    mode: "spring",
  },
  stick: {
    label: "Steuerknüppel",
    axis: ["Vor", "Zurück", "Rechts", "Links"],
    keys: ["w", "s", "d", "a"],
    mode: "spring",
  },
  dial: {
    label: "Drehregler",
    axis: ["Mehr", "Weniger"],
    keys: ["r", "f"],
    mode: "stay",
  },
  toggle: { label: "Schalter", axis: ["Schalten"], keys: ["f"], mode: "stay" },
  stages: {
    label: "Stufenschalter",
    axis: ["Höher", "Tiefer"],
    keys: ["r", "f"],
    mode: "stay",
  },
};
export const keyboard = [
  ..."abdfghijklmnopqrstuvwxyz0123456789 ",
  "arrowup",
  "arrowdown",
  "arrowleft",
  "arrowright",
];
export const keyLabel = (k) =>
  ({ " ": "␣", arrowup: "↑", arrowdown: "↓", arrowright: "→", arrowleft: "←" })[
    k
  ] || k.toUpperCase();
export const clamp = (n, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, n));
export const instrument = (type, slot) => ({
  type,
  slot,
  name: types[type].label,
  mode: types[type].mode,
  keys: [...types[type].keys],
  outputs: [],
});
export function identify(blocks) {
  for (const b of blocks)
    if (active(b) && !b.uid) b.uid = globalThis.crypto.randomUUID();
}
export function propose(blocks) {
  identify(blocks);
  const maps = mixer(blocks),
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
  // Migrate matching pairs of legacy bindings into analog axes. Keep other
  // bindings as independent switches, including reverse-only commands.
  const rest = maps.map((m) => ({ ...m }));
  for (const [type, name, a, b] of [
    ["lever", "Fahrt", "w", "s"],
    ["wheel", "Lenkung", "d", "a"],
  ]) {
    const outputs = [];
    blocks.forEach((block, i) => {
      const map = rest[i];
      if (!active(block) || block.toggle || (!map[a] && !map[b])) return;
      if (map[a] && map[b] && map[a] !== -map[b]) return;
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
  const byKey = new Map();
  blocks.forEach((block, i) => {
    if (!active(block)) return;
    for (const [key, gain] of Object.entries(rest[i])) {
      const mode =
        (block.toggle ?? !!parts[block.id].light) ? "stay" : "spring";
      const name = key + mode;
      if (!byKey.has(name))
        byKey.set(name, {
          key,
          mode,
          label: parts[block.id].name,
          outputs: [],
        });
      byKey.get(name).outputs.push({ to: block.uid, source: "axis", gain });
    }
  });
  for (const { key, mode, label, outputs } of byKey.values())
    add("toggle", label, [key], outputs, mode);
  return result;
}
export function layout(blocks) {
  identify(blocks);
  const board = seatOf(blocks).board;
  if (!board) return propose(blocks);
  const result = structuredClone(board);
  for (const c of result)
    c.outputs = c.outputs.filter((o) => blocks.some((b) => b.uid === o.to));
  return result;
}
export function sources(type) {
  const l = types[type].axis;
  if (type === "toggle") return { axis: "Ein" };
  if (type === "stages")
    return {
      axis: "Stellung",
      one: "Nur Stufe 1",
      two: "Nur Stufe 2",
      three: "Nur Stufe 3",
    };
  let choices = { axis: type === "stick" ? "Vor / zurück" : "Stellung" };
  if (type !== "dial")
    Object.assign(choices, { pos: "Nur " + l[0], neg: "Nur " + l[1] });
  if (type === "stick")
    Object.assign(choices, {
      side: "Rechts / links",
      right: "Nur rechts",
      left: "Nur links",
    });
  return { ...choices, rising: "Bei Zunahme", falling: "Bei Abnahme" };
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
export function controller(board, blocks) {
  const values = new Map(),
    signals = new Map(),
    pressed = new Set();
  const targets = new Map(blocks.filter(active).map((b) => [b.uid, b]));
  function reset() {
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
  function advance(dt) {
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
            const input = direction(axis === "x" ? 2 : 0);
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
      for (const o of c.outputs) {
        const b = targets.get(o.to);
        if (b) signals.set(b, signals.get(b) + read(v, o.source) * o.gain);
      }
    }
    for (const [b, out] of signals)
      signals.set(b, clamp(out, parts[b.id].ground ? -1 : 0));
    return signals;
  }
  return { values, key, advance, reset, signals };
}
