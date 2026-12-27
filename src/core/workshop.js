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
  const rest = blocks.filter((_, i) => i !== index);
  return !!blocks[index] && connected(rest) && rest.some((b) => b.pos[1] === 0);
}
export function sockets(blocks, moving = -1) {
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
  function place({ id, pos, dir = parts[id]?.defaultDir, moving = -1 }) {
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
  return {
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
      remember();
      state.stock = add(state.stock, parts[state.blocks[i].id].cost);
      state.blocks.splice(i, 1);
      return true;
    },
    rotate(i, delta = 1) {
      const b = state.blocks[i];
      if (!b || parts[b.id].directions === 1) return;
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
