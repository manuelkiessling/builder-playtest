import { mechanisms } from "./mechanics.js";
import { step } from "./dynamics.js";
import { stats, demandFor } from "./structure.js";
import { parts } from "./catalog.js";

export const motion = (angle = 0) => ({
  x: 0,
  y: 0,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  angle,
  pitch: 0,
  roll: 0,
  pitchRate: 0,
  rollRate: 0,
  yawRate: 0,
  lift: 0,
  parts: [],
  t: 0,
  range: 0,
  height: 0,
  light: 0,
});
export const frameTime = (seconds) => Math.max(0, Math.min(0.09, seconds));

// One plain data record per assembly slot. The renderer owns all transforms,
// asset nodes, materials, animation curves and visual effect lifetimes.
export function outputs(blocks, signals, state, rig = mechanisms(blocks)) {
  const { load, power, rate } = stats(blocks, signals);
  const modules = blocks.map((b, i) => {
    const node = rig.nodes[i],
      obstructed = node.blocked;
    const demand = demandFor(b, signals);
    return Object.freeze({
      kind: parts[b.id].kind,
      blocked: obstructed,
      output: obstructed || !parts[b.id].load ? 0 : demand * rate,
      ...state?.parts?.[i],
      issue: node.issue,
      driven: node.driven,
      knuckle: node.knuckle,
      panel: node.panel,
      strut: node.strut,
      network: node.network,
    });
  });
  return Object.freeze({ load, power, rate, modules: Object.freeze(modules) });
}
// Shared between a seated pilot in the world and the isolated flat test floor.
// Terrain, collision response, missions and avatars stay in the field.
export function advanceDrive(blocks, rig, s, dt, signals, seated, surface) {
  step(blocks, s, dt, signals, rig, surface);
  if (s.y > 160) {
    s.y = 160;
    s.vy = Math.min(0, s.vy);
  }
  if (s.y === 0 && !seated) {
    s.vx *= Math.exp(-dt * 3);
    s.vz *= Math.exp(-dt * 3);
  }
}
