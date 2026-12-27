import { step, stats, blocked } from "./model.js";
import { goals, parts } from "./catalog.js";

export const motion = (angle = 0) => ({
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  angle,
  t: 0,
  range: 0,
  height: 0,
  light: 0,
});
export const frameTime = (seconds) => Math.max(0, Math.min(0.09, seconds));

// One plain data record per assembly slot. The renderer owns all transforms,
// asset nodes, materials, animation curves and visual effect lifetimes.
export function outputs(blocks, signals) {
  const { load, power, rate } = stats(blocks, signals);
  const modules = blocks.map((b) => {
    const obstructed = blocked(blocks, b);
    const demand = signals ? (signals.get(b) ?? 0) : 1;
    return Object.freeze({
      kind: parts[b.id].kind,
      blocked: obstructed,
      output: obstructed ? 0 : demand * rate,
    });
  });
  return Object.freeze({ load, power, rate, modules: Object.freeze(modules) });
}
export function quickTest(blocks, goal) {
  const state = motion(),
    objective = goals[goal];
  const supply = outputs(blocks);
  function snapshot() {
    return {
      ...state,
      ...supply,
      done: state.t >= 5 || state.range >= 13 || state.height >= 9,
      win: !!objective.metric && state[objective.metric] >= objective.target,
      offCenter: Math.abs(state.angle) > 0.75,
    };
  }
  return {
    snapshot,
    advance(seconds) {
      const dt = frameTime(seconds);
      for (let i = 0; i < 4; i++) step(blocks, state, dt / 4);
      return snapshot();
    },
  };
}
