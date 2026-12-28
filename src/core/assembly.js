import { parts } from "./catalog.js";

// SI units. [min, max, step, default]. These are the editable degrees of
// freedom of each part, shared by serialization, inspector and solver.
const width = [0.06, 5, 0.01, 0.32],
  height = [0.04, 3, 0.01, 0.24],
  depth = [0.06, 6, 0.01, 0.3];
export const tuning = {
  beam: { width, height, depth },
  battery: {
    width: [...width.slice(0, 3), 0.38],
    height,
    depth: [...depth.slice(0, 3), 2.1],
    power: [25, 400, 5, 170],
  },
  wheel: {
    radius: [0.12, 0.65, 0.01, 0.32],
    width: [0.08, 0.42, 0.01, 0.21],
    grip: [0.55, 1.35, 0.01, 1.18],
  },
  jet: { force: [200, 5000, 50, 1350] },
  rotor: { force: [500, 9000, 100, 4000] },
  motor: { torque: [30, 550, 10, 320] },
  shaft: { width: [0.04, 2, 0.01, 0.22] },
  steering: { steer: [5, 48, 1, 32] },
  wing: {
    span: [0.3, 7, 0.05, 4.9],
    chord: [0.35, 2.4, 0.05, 1.45],
    incidence: [-12, 16, 0.5, 7],
  },
  flap: { span: [0.25, 7, 0.05, 3], flap: [5, 40, 1, 25] },
  rudder: { span: [0.25, 2, 0.05, 1.15], flap: [5, 40, 1, 22] },
  fin: { height: [0.25, 2, 0.05, 1.2], chord: [0.35, 2.4, 0.05, 1.25] },
  gearbox: { finalDrive: [1, 5, 0.1, 3.8] },
  suspension: {
    spring: [8000, 80000, 1000, 32000],
    damping: [200, 6500, 100, 2400],
    travel: [0.06, 0.32, 0.01, 0.16],
  },
  brake: { brake: [150, 2400, 50, 1250] },
  fairing: {
    width,
    height,
    depth,
    rake: [0, 0.48, 0.01, 0.08],
    slope: [0, 0.7, 0.01, 0.04],
    finish: [0, 2, 1, 0],
    inset: [0, 2, 0.01, 0],
  },
};
export const parameters = (b) => tuning[parts[b.id].kind] ?? {};
const specs = new WeakMap();
export function specFor(b) {
  const base = parts[b.id];

  const hit = specs.get(b);
  if (
    hit?.id === b.id &&
    hit.keys.every((k) => Object.is(hit.inputs[k], b.m[k]))
  )
    return hit.value;
  const param = {};
  for (const [k, [min, max, , def]] of Object.entries(parameters(b))) {
    const v = b.m[k];
    param[k] = Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : def;
  }
  const {
    width: w,
    height: h,
    depth: d,
    radius: r,
    span,
    force,
    torque,
    incidence,
    chord,
    finalDrive,
    finish,
    rake,
    slope,
  } = param;
  let value = { ...base, ...param, param };
  function size(a, b, c, mass, drag = 0.08) {
    Object.assign(value, { size: [a, b, c], mass, drag });
  }
  switch (base.kind) {
    case "beam":
      size(w, h, d, Math.max(1, 38 * (w * h + w * d + h * d)));
      break;
    case "battery":
      size(w, h, d, 90 + param.power * 1.35 + 12 * w * h * d);
      break;
    case "wheel":
      size(w, 2 * r, 2 * r, (22 * (r / 0.32) ** 2 * w) / 0.21, 0.27);
      Object.assign(value, {
        inertia: 0.52 * value.mass * r * r,
        rolling: 0.014,
      });
      break;
    case "jet":
      size(0.45, 0.45, 1.05, 27 + force * 0.012, 0.16);
      value.load = force * 0.05;
      break;
    case "lamp":
      size(0.34, 0.085, 0.065, 1.5);
      value.load = 0.06;
      break;
    case "rotor":
      size(2, 2, 0.24, force * 0.012);
      value.load = force * 0.019;
      break;
    case "seat":
      size(0.48, 0.65, 0.54, 96);
      break;
    case "motor":
      size(0.42, 0.34, 0.56, 36 + torque * 0.26);
      Object.assign(value, { load: torque * 0.32, noLoad: 830 });
      break;
    case "shaft":
      size(w, 0.075, 0.075, 9 * w);
      break;
    case "steering":
      size(0.1, 0.18, 0.16, 6);
      break;
    case "wing":
      size(span, 0.115, chord, span * chord * 6, 0);
      value.area = span * chord;
      value.incidence = (incidence * Math.PI) / 180;
      break;
    case "flap":
      size(span, 0.065, 0.28, span * 1.8, 0);
      break;
    case "rudder":
      size(0.065, span, 0.32, span * 1.8, 0);
      break;
    case "fin":
      size(0.085, h, chord, h * chord * 6, 0);
      value.finArea = h * chord;
      break;
    case "gearbox":
      size(0.3, 0.27, 0.29, 54);
      value.ratios = [3.3, 1.92, 1.28, 0.92].map((v) => v * finalDrive);
      break;
    case "differential":
      size(0.32, 0.24, 0.3, 32);
      break;
    case "suspension":
      size(0.16, 0.36, 0.19, 11);
      value.axle = "through";
      break;
    case "brake":
      size(0.08, 0.27, 0.27, 9);
      break;
    case "fairing":
      size(
        w,
        h,
        d,
        2 *
          (w * h + w * d + h * d) *
          (finish === 1 ? 7 : finish === 2 ? 2.3 : 4.2) *
          (1 - 0.3 * rake - 0.2 * slope),
        0.36 - 0.4 * rake - 0.18 * slope,
      );
      break;
  }
  specs.set(b, {
    id: b.id,
    keys: Object.keys(param),
    inputs: { ...b.m },
    value,
  });
  return value;
}
export function dimensions(b) {
  const [x, y, z] = specFor(b).size;
  return b.dir >= 4 ? [x, z, y] : b.dir % 2 ? [z, y, x] : [x, y, z];
}
const normals = [
  [0, 0, 1],
  [1, 0, 0],
  [0, 0, -1],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
];
export function facePoint(parent, b) {
  const a = dimensions(parent),
    c = dimensions(b),
    n = normals[b.m.face];
  if (!n) return;
  const pos = [];
  for (let i = 0; i < 3; i++) {
    const reach = (a[i] + c[i]) / 2,
      offset = b.m.slide?.[i] ?? 0;
    if (!Number.isFinite(offset) || (!n[i] && Math.abs(offset) >= reach - 1e-6))
      return;
    pos.push(
      +(
        parent.pos[i] +
        (n[i] ? n[i] * (reach - (specFor(b).inset ?? 0)) : offset)
      ).toFixed(6),
    );
  }
  return pos;
}
export function branchKeys(blocks, key) {
  const set = new Set([key]);
  for (const k of set)
    for (const b of blocks) if (b.m.parent === k) set.add(b.m.key);
  return set;
}
// Resolve a draft atomically. Structural mounts carry a subtree. Coincident
// ports, including between branches, separately determine torque and control.
export function resolveMounts(blocks) {
  const done = new Map(),
    solids = [];
  if (!blocks.length || blocks.filter((b) => b.m.parent == null).length !== 1)
    return "support";
  while (done.size < blocks.length) {
    const count = done.size;
    for (const b of blocks) {
      if (done.has(b.m.key)) continue;
      if (b.m.parent != null) {
        const parent = done.get(b.m.parent);
        if (!parent) continue;
        const pos = facePoint(parent, b);
        if (!pos) return "overhang";
        b.pos = pos;
      }
      if (!specFor(b).shell) {
        const a = dimensions(b);
        for (const [other, c] of solids)
          if (
            a.every(
              (v, i) =>
                Math.abs(b.pos[i] - other.pos[i]) < (v + c[i]) / 2 - 1e-5,
            )
          )
            return "collision";
        solids.push([b, a]);
      }
      done.set(b.m.key, b);
    }
    if (count === done.size) return "support";
  }
  return null;
}
export function portNeighbor(blocks, b, dir) {
  const size = dimensions(b);
  const i = blocks.findIndex(
    (o) =>
      o !== b &&
      !parts[o.id].shell &&
      o.pos.every(
        (v, k) =>
          Math.abs(v - b.pos[k] - (dir[k] * (size[k] + dimensions(o)[k])) / 2) <
          1e-5,
      ),
  );
  return i < 0 ? undefined : i;
}
export function mountDraft(blocks, id, dir, pos, moving = -1, params = {}) {
  const next = structuredClone(blocks);
  const old = next[moving],
    m = {
      ...params,
      ...old?.m,
      key: old?.m.key ?? Math.max(...blocks.map((b) => b.m.key)) + 1,
      parent: pos?.parent,
      face: pos?.face,
      slide: [0, 0, 0],
    };
  if (m.parent == null) return { error: "socket" };
  const part = { ...old, id, dir, m };
  let inserted = false;
  // A coaxial inline part can be spliced into an occupied mounting face.
  // Keep the existing branch keys, routes and orientations intact.
  if (specFor(part).axle === "through" && old == null) {
    const axis = dir % 2 ? 2 : 0;
    const children = next.filter(
      (o) =>
        o.m.parent === m.parent &&
        o.m.face === m.face &&
        specFor(o).axle &&
        o.dir % 2 === dir % 2 &&
        !(o.m.slide ?? []).some(Boolean),
    );
    if (children.length === 1 && Math.abs(normals[m.face]?.[axis]) === 1) {
      children[0].m.parent = m.key;
      inserted = true;
    }
  }
  next[moving < 0 ? next.length : moving] = part;
  return { next, inserted, error: resolveMounts(next) };
}
