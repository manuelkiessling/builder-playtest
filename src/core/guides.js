import { parts } from "./catalog.js";
import {
  dimensions,
  branchKeys,
  mountDraft,
  resolveMounts,
  specFor,
} from "./assembly.js";

// Faces share the build frame. Torque and hinge ports stay coaxial, even
// when the arms around them are adjusted. Structural pads carry equipment.
export function framePart(b) {
  return b.id === 0 || b.id === 1;
}
function axleFace(b, face) {
  return (
    face < 4 &&
    (face % 2 !== b.dir % 2 ||
      (specFor(b).differential && face === (b.dir + 2) % 4))
  );
}
export function fitsInterface(parent, child, face) {
  if (!parent || !Number.isInteger(face) || face < 0 || face > 5) return false;
  const a = specFor(parent),
    b = specFor(child);
  if (b.shell) return !a.ground;
  if (a.shell) return !!b.light;
  if (b.flap)
    return (
      !!a.area && face === (parent.dir + 2) % 4 && child.dir === parent.dir
    );
  if (a.flap || a.ground || a.seat) return false;
  if (b.ground || b.axle === "through" || b.ratios) {
    if (!axleFace(child, face)) return false;
    if (a.axle) return axleFace(parent, face);
    return framePart(parent);
  }
  if (a.axle && b.axle)
    return (
      axleFace(parent, face) &&
      axleFace(child, face < 4 ? (face + 2) % 4 : face)
    );
  if (a.axle) return framePart(child) && !axleFace(parent, face);
  if (b.area)
    return (
      (framePart(parent) || a.area) && face < 4 && face % 2 !== child.dir % 2
    );
  if (b.seat || b.finArea) return face === 4 && (framePart(parent) || a.area);
  if (b.clearance === "back" && face === child.dir) return false;
  if (
    b.clearance === "front" &&
    face === (child.dir < 4 ? (child.dir + 2) % 4 : 9 - child.dir)
  )
    return false;
  return framePart(parent) || !!a.area;
}
export function indexedJoint(parent, b) {
  const child = specFor(b);
  return !!child.flap || !!(child.axle && specFor(parent).axle);
}
export function guidePoints(blocks, hand, anchor) {
  const parent = blocks[anchor],
    { selected: id, dir, moving = -1, params } = hand;
  if (!parent || !parts[id] || id < 0) return [];
  if (moving >= 0 && branchKeys(blocks, blocks[moving].m.key).has(parent.m.key))
    return [];
  const child = { id, dir, m: blocks[moving]?.m ?? params ?? {} };
  const result = [];
  if (
    specFor(parent).ground &&
    specFor(child).axle === "through" &&
    moving < 0 &&
    parent.m.parent != null
  ) {
    const link = blocks.find((p) => p.m.key === parent.m.parent);
    const target = { face: parent.m.face, parent: parent.m.parent };
    if (link && fitsInterface(link, child, target.face)) {
      const draft = mountDraft(blocks, id, dir, target, moving, params);
      if (draft.inserted && !draft.error)
        result.push(
          Object.assign([...draft.next.at(-1).pos], target, { inserted: true }),
        );
    }
    return result;
  }
  for (let face = 0; face < 6; face++) {
    if (!fitsInterface(parent, child, face)) continue;
    const target = { parent: parent.m.key, face };
    const { next, error, inserted } = mountDraft(
      blocks,
      id,
      dir,
      target,
      moving,
      params,
    );
    if (error) continue;
    const pos = next[moving < 0 ? blocks.length : moving].pos;
    result.push(Object.assign([...pos], target, { inserted }));
  }
  return result;
}
// A branch is the chain back to the nearest fork, including all its
// descendants. Never infer a vehicle type, and never rely on array order.
export function branchRoot(blocks, index) {
  let b = blocks[index];
  if (!b) return;
  while (b.m.parent != null) {
    const parent = blocks.find((p) => p.m.key === b.m.parent);
    if (
      !parent ||
      parent.m.parent == null ||
      blocks.filter((p) => p.m.parent === parent.m.key).length !== 1
    )
      break;
    b = parent;
  }
  return b.m.key;
}
export function scopeKeys(blocks, key, detail) {
  if (key == null) return null;
  const members = branchKeys(blocks, key);
  if (detail == null) return members;
  const b = blocks.find((p) => p.m.key === detail);
  if (!b) return members;
  return new Set([
    detail,
    b.m.parent,
    ...blocks.filter((p) => p.m.parent === detail).map((p) => p.m.key),
  ]);
}
// Positions on a mounting rail. Include exact edge and centre alignment
// plus existing imported placements, without drifting after repeated edits.
export function railStops(parent, b, axis) {
  const span = dimensions(parent)[axis],
    extent = dimensions(b)[axis];
  const limit = (span + extent) / 2,
    step = limit > 1.5 ? 0.1 : 0.05;
  const values = [0, b.m.slide?.[axis] ?? 0];
  for (const sign of [-1, 1]) {
    values.push((sign * (span - extent)) / 2);
    for (let v = step; v < limit - 1e-6; v += step) values.push(sign * v);
  }
  return [...new Set(values.map((v) => +v.toFixed(5)))].sort((a, b) => a - b);
}
// A kit is a short bill of materials with relative mounts. Its identity
// disappears at commit. Every part remains addressable, wired and editable.
function axle(steer) {
  const rows = [[steer ? 0 : 14, -1, steer ? 0 : 2]];
  if (!steer) rows.push([13, 0, 2, 3], [7, 1, 2, 1]);
  for (const side of [1, 3]) {
    let p = rows.push([8, 0, side, 0, { width: steer ? 0.16 : 0.26 }]) - 1;
    p = rows.push([15, p, side, 0, { spring: steer ? 29000 : 39000 }]) - 1;
    if (steer) p = rows.push([9, p, side]) - 1;
    p = rows.push([16, p, side, 0, { brake: steer ? 1300 : 920 }]) - 1;
    rows.push([2, p, side]);
  }
  return rows;
}
export const kits = {
  steering: axle(true),
  drive: axle(false),
  surfaces: [
    [10, -1, 1],
    [11, 0, 2, 0, { span: 4.8 }],
    [10, -1, 3],
    [11, 2, 2, 0, { span: 4.8 }],
  ],
  station: [[6, -1, 4]],
};
export function kitDraft(state, index, name) {
  const rows = Object.hasOwn(kits, name) ? kits[name] : null;
  if (!rows || !state.blocks[index]?.m || !framePart(state.blocks[index]))
    return { error: "invalid" };
  const blocks = structuredClone(state.blocks),
    stock = [...state.stock],
    start = blocks.length;
  const base = Math.max(...blocks.map((b) => b.m.key)) + 1;
  const cost = [0, 0, 0];
  for (const [id, parent, face, dir = 0, params = {}] of rows) {
    const target = blocks[parent < 0 ? index : start + parent];
    const b = {
      id,
      dir,
      m: {
        ...params,
        key: base + blocks.length - start,
        parent: target.m.key,
        face,
        slide: [0, 0, 0],
      },
    };
    if (parts[id].seat && blocks.some((o) => parts[o.id].seat))
      return { error: "seat" };
    if (!fitsInterface(target, b, face)) return { error: "socket" };
    parts[id].cost.forEach((v, i) => {
      stock[i] -= v;
      cost[i] += v;
    });
    blocks.push(b);
  }
  const error =
    resolveMounts(blocks) ?? (stock.some((v) => v < 0) ? "stock" : null);
  return { blocks, stock, cost, start, error };
}
// Legacy imports keep array order, part identities and wiring. Never write
// back to the original slot. Only accept a fully connected collision-free tree.
export function importGrid(saved) {
  if (!saved?.blocks?.length || saved.blocks.some((b) => b.m || !parts[b.id]))
    return;
  const state = structuredClone(saved),
    blocks = state.blocks;
  const root =
    blocks.find((b) => b.id === 1) ??
    blocks.find((b) => framePart(b)) ??
    blocks[0];
  const cells = blocks.map((b) => b.pos);
  const queue = [blocks.indexOf(root)];
  root.pos = [0, -0.18, 0];
  root.m = { key: queue[0] + 1 };
  for (const i of queue) {
    blocks.forEach((b, j) => {
      if (b.m) return;
      const [x, y, z] = cells[j].map((v, k) => v - cells[i][k]);
      if (Math.abs(x) + Math.abs(y) + Math.abs(z) !== 1) return;
      b.m = {
        key: j + 1,
        parent: i + 1,
        slide: [0, 0, 0],
        face: x ? (x > 0 ? 1 : 3) : y ? (y > 0 ? 4 : 5) : z > 0 ? 0 : 2,
      };
      queue.push(j);
    });
  }
  if (queue.length === blocks.length && !resolveMounts(blocks)) return state;
}
