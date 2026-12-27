import { kitDraft, fitsInterface } from "./guides.js";
import {
  branchKeys,
  resolveMounts,
  parameters,
  facePoint,
  mountDraft,
} from "./assembly.js";
import { parts, goals } from "./catalog.js";
import { add, connected, dirs, fits, same, blocked } from "./model.js";
import { seatOf } from "./signals.js";

export const harvest = 3,
  salvage = 6;
export const initialBuild = () => ({
  stock: [1, 0, 0],
  blocks: [
    { id: 8, pos: [-1, 0, 0], dir: 0 },
    { id: 7, pos: [0, 0, 0], dir: 0 },
    { id: 1, pos: [0, 0, -1], dir: 0 },
    { id: 8, pos: [1, 0, 0], dir: 0 },
  ],
  goal: 0,
  won: [],
});
export const shortage = (stock, id) =>
  parts[id].cost.map((n, i) => Math.max(0, n - stock[i]));
export function nextDirection(id, dir, delta = 1) {
  const n = parts[id].directions;
  return (dir + (delta < 0 ? -1 : 1) + n) % n;
}
export function launchIssue(blocks) {
  const seat = seatOf(blocks);
  if (!seat) return "noSeat";
  if (blocked(blocks, seat)) return "noHeadroom";
  return null;
}
export function detachable(blocks, index) {
  if (blocks[index]?.m) return blocks[index].m.parent != null;
  const rest = blocks.filter((_, i) => i !== index);
  return !!blocks[index] && connected(rest) && rest.some((b) => b.pos[1] === 0);
}
export function sockets(blocks, moving = -1, hand = {}) {
  if (blocks[0]?.m) {
    const old = blocks[moving],
      exclude = old ? branchKeys(blocks, old.m.key) : new Set(),
      result = [];
    if (hand.selected == null || hand.selected < 0) return result;
    for (const [i, parent] of blocks.entries()) {
      if (exclude.has(parent.m.key) || (hand.anchor >= 0 && hand.anchor !== i))
        continue;
      for (let face = 0; face < 6; face++) {
        const pos = facePoint(parent, {
          id: hand.selected,
          dir: hand.dir,
          m: { ...hand.params, ...old?.m, face, slide: [0, 0, 0] },
        });
        if (pos)
          result.push(Object.assign(pos, { face, parent: parent.m.key }));
      }
    }
    return result;
  }
  const rest = blocks.filter((_, i) => i !== moving);
  const result = [];
  for (const b of rest)
    for (const d of dirs) {
      const p = add(b.pos, d);
      if (fits(rest, p) && !result.some((t) => same(t, p))) result.push(p);
    }
  return result;
}

// The state and undo stack are private. Failed commands leave both unchanged.
export function createWorkshop(saved = initialBuild()) {
  let state = structuredClone(saved);
  const history = [],
    future = [];
  function remember() {
    future.length = 0;
    history.push(structuredClone(state));
    if (history.length > 60) history.shift();
  }
  function place({
    id,
    pos,
    dir = parts[id]?.defaultDir,
    moving = -1,
    params,
  }) {
    const blocks = state.blocks;
    if (
      !Number.isInteger(id) ||
      !parts[id] ||
      !Number.isInteger(dir) ||
      dir < 0 ||
      dir >= parts[id].directions
    )
      return "invalid";
    if (moving !== -1) {
      if (blocks[moving]?.id !== id || !detachable(blocks, moving))
        return "support";
    } else if (parts[id].seat && seatOf(blocks)) return "seat";
    if (blocks[0]?.m) {
      if (moving < 0 && shortage(state.stock, id).some(Boolean)) return "stock";
      const { error, next } = mountDraft(blocks, id, dir, pos, moving, params);
      if (error) return error;
      if (
        !fitsInterface(
          blocks.find((p) => p.m.key === pos.parent),
          next[moving < 0 ? blocks.length : moving],
          pos.face,
        )
      )
        return "interface";
      remember();
      state.blocks = next;
      if (moving < 0)
        state.stock = state.stock.map((n, i) => n - parts[id].cost[i]);
      return null;
    }
    if (parts[id].shell) return "invalid";
    if (
      !Array.isArray(pos) ||
      pos.length !== 3 ||
      !pos.every(Number.isInteger) ||
      !fits(
        blocks.filter((_, i) => i !== moving),
        pos,
      )
    )
      return "socket";
    if (moving < 0 && shortage(state.stock, id).some(Boolean)) return "stock";
    if (
      moving >= 0 &&
      same(blocks[moving].pos, pos) &&
      dir === blocks[moving].dir
    )
      return null;
    remember();
    if (moving >= 0) blocks[moving] = { ...blocks[moving], pos: [...pos], dir };
    else {
      state.stock = state.stock.map((n, i) => n - parts[id].cost[i]);
      blocks.push({ id, pos: [...pos], dir });
    }
    return null;
  }
  function commit(blocks) {
    const error = resolveMounts(blocks);
    if (error) return error;
    remember();
    state.blocks = blocks;
    return null;
  }
  return {
    assemble(index, name) {
      const draft = kitDraft(state, index, name);
      if (draft.error) return draft.error;
      remember();
      state.blocks = draft.blocks;
      state.stock = draft.stock;
      return null;
    },
    tune(index, patch, pair = false, preview = false) {
      const blocks = structuredClone(state.blocks),
        b = blocks[index];
      if (!b?.m) return "invalid";
      for (const [k, v] of Object.entries(patch)) {
        if (
          k === "slide" &&
          b.m.parent != null &&
          Array.isArray(v) &&
          v.length === 3 &&
          v.every(Number.isFinite)
        )
          continue;
        const range = parameters(b)[k];
        if (!range || !Number.isFinite(v) || v < range[0] || v > range[1])
          return "invalid";
      }
      for (const o of blocks) {
        if (
          o !== b &&
          !(
            pair &&
            o.id === b.id &&
            Math.abs(o.pos[0] + b.pos[0]) < 1e-5 &&
            o.pos[1] === b.pos[1] &&
            o.pos[2] === b.pos[2]
          )
        )
          continue;
        o.m = { ...o.m, ...structuredClone(patch) };
        if (o !== b && patch.slide) o.m.slide[0] *= -1;
      }
      if (preview) return resolveMounts(blocks) ?? blocks;
      return commit(blocks);
    },
    mirror(index) {
      const blocks = structuredClone(state.blocks),
        b = blocks[index];
      if (b?.m?.parent == null) return "support";
      const parent = blocks.find((p) => p.m.key === b.m.parent);
      if (parent.pos[0] !== 0) return "center";
      const keys = branchKeys(blocks, b.m.key),
        stock = [...state.stock],
        offset = Math.max(...blocks.map((p) => p.m.key));
      for (const part of blocks.filter((p) => keys.has(p.m.key))) {
        if (parts[part.id].seat) return "seat";
        const { id, dir } = part,
          m = structuredClone(part.m);
        m.key += offset;
        if (keys.has(m.parent)) m.parent += offset;
        if (m.face === 1 || m.face === 3) m.face = 4 - m.face;
        if (m.slide) m.slide[0] *= -1;
        blocks.push({ id, dir: dir === 1 || dir === 3 ? 4 - dir : dir, m });
        parts[id].cost.forEach((v, i) => (stock[i] -= v));
      }
      if (stock.some((v) => v < 0)) return "stock";
      const issue = commit(blocks);
      if (!issue) state.stock = stock;
      return issue;
    },
    snapshot: () => structuredClone(state),
    get canUndo() {
      return history.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },
    redo() {
      if (!future.length) return false;
      history.push(state);
      state = future.pop();
      return true;
    },
    undo() {
      if (!history.length) return false;
      future.push(state);
      state = history.pop();
      return true;
    },
    reset(template = initialBuild()) {
      remember();
      state = structuredClone(template);
    },
    choose(i) {
      if (goals[i]) for (const item of [state, ...future]) item.goal = i;
    },
    collect(i) {
      if (state.stock[i] === undefined) return;
      remember();
      state.stock[i] += harvest;
    },
    reward(i) {
      if (state.stock[i] !== undefined)
        for (const item of [state, ...history, ...future])
          item.stock[i] += salvage;
    },
    checkGoal(motion) {
      const i = state.goal,
        goal = goals[i];
      if (
        !goal?.metric ||
        state.won.includes(i) ||
        !(motion[goal.metric] >= goal.target)
      )
        return false;
      for (const item of [state, ...history, ...future])
        if (!item.won.includes(i)) item.won.push(i);
      return true;
    },
    place,
    remove(i) {
      if (!detachable(state.blocks, i)) return false;
      if (state.blocks[i].m) {
        const blocks = structuredClone(state.blocks);
        const [old] = blocks.splice(i, 1);
        for (const child of blocks)
          if (child.m.parent === old.m.key) {
            child.m.parent = old.m.parent;
          }
        if (commit(blocks)) return false;
        state.stock = add(state.stock, parts[old.id].cost);
        return true;
      }
      remember();
      state.stock = add(state.stock, parts[state.blocks[i].id].cost);
      state.blocks.splice(i, 1);
      return true;
    },
    rotate(i, delta = 1) {
      const b = state.blocks[i];
      if (!b || parts[b.id].directions === 1) return;
      if (b.m) {
        const blocks = structuredClone(state.blocks);
        blocks[i].dir = nextDirection(b.id, b.dir, delta);
        return commit(blocks);
      }
      remember();
      b.dir = nextDirection(b.id, b.dir, delta);
    },
    // Import only wiring from a draft of this build, never stock or placement.
    saveCockpit(draft) {
      if (
        !seatOf(draft) ||
        draft.length !== state.blocks.length ||
        draft.some((b, i) => {
          const original = state.blocks[i];
          return (
            b.dir !== original.dir ||
            b.id !== original.id ||
            !same(b.pos, original.pos) ||
            (original.uid && b.uid !== original.uid)
          );
        })
      )
        return false;
      const board = seatOf(draft).board;
      if (
        board &&
        JSON.stringify(board) !== JSON.stringify(seatOf(state.blocks).board)
      )
        remember();
      draft.forEach((b, i) => {
        if (b.uid) state.blocks[i].uid = b.uid;
      });

      if (board) seatOf(state.blocks).board = structuredClone(board);
      return true;
    },
  };
}
