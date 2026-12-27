import { dirs, parts } from "./model.js";
import { controller } from "./cockpit.js";
import { active, seatOf } from "./signals.js";
import {
  advanceDrive,
  frameTime,
  groundWheels,
  motion,
  outputs,
} from "./simulation.js";

// Draft routes can be tuned during a run. Recreate the controller only
// when instruments themselves change. No fuel, rewards or saved pose.
export function testBench(blocks, board) {
  const ctrl = controller(board, blocks),
    wheels = groundWheels(blocks);
  const heading = (-seatOf(blocks).dir * Math.PI) / 2;
  let state = motion(heading);
  function snapshot() {
    return {
      motion: { ...state },
      supply: outputs(blocks, ctrl.signals),
      turn: state.angle - heading,
      speed: Math.hypot(state.vx, state.vz),
    };
  }
  return {
    input: ctrl.input,
    snapshot,
    contribution: ctrl.contribution,
    trace(index, frame) {
      const b = blocks[index],
        module = frame.supply.modules[index],
        spec = parts[b.id];
      const inputs = [];
      for (const control of board) {
        const routes = control.outputs.filter((route) => route.to === b.uid);
        if (routes.length)
          inputs.push({
            control,
            value: routes.reduce(
              (total, route) => total + ctrl.contribution(control, route),
              0,
            ),
          });
      }
      const requested = inputs.reduce((sum, it) => sum + it.value, 0);
      const reason = module.blocked
        ? "blocked"
        : spec.ground && (b.pos[1] !== 0 || frame.motion.y > 0.01)
          ? "airborne"
          : !spec.ground && requested < 0
            ? "reverse"
            : !requested && inputs.some((it) => it.value !== 0)
              ? "cancelled"
              : Math.abs(requested) > 1
                ? "clamped"
                : requested && frame.supply.rate < 1
                  ? "power"
                  : null;
      return { inputs, requested, output: module.output, reason };
    },
    reset() {
      ctrl.reset();
      state = motion(heading);
      return snapshot();
    },
    advance(seconds) {
      const dt = frameTime(seconds),
        signals = ctrl.advance(dt);
      for (let i = 0; i < 4; i++)
        advanceDrive(blocks, wheels, state, dt / 4, signals, true);
      return snapshot();
    },
  };
}

// A group is a selection of stable module IDs. Persist ordinary routes, so
// moving a block or changing a renderer cannot silently retarget a cable.
export function connectTargets(control, blocks, ids, source = "axis") {
  const existing = new Set(
    control.outputs.filter((o) => o.source === source).map((o) => o.to),
  );
  const routes = blocks
    .filter((b) => active(b) && b.uid && ids.has(b.uid) && !existing.has(b.uid))
    .map((b) => ({ to: b.uid, source, gain: 1 }));
  control.outputs.push(...routes);
  return routes;
}

// A controlled comparison independent of the display rate and the live run.
export function pulse(blocks, board, keys) {
  const bench = testBench(blocks, board);
  for (const key of keys) bench.input.key(key, true);
  let frame;
  for (let tick = 0; tick < 60; tick++) frame = bench.advance(1 / 60);
  return frame;
}

// Express placement in the seat frame, independent of the viewing camera.
export function relativeToSeat(b, seat) {
  const [x, up, z] = b.pos.map((v, i) => v - seat.pos[i]);
  const [fx, , fz] = dirs[seat.dir];
  return { left: x * fz - z * fx, front: x * fx + z * fz, up };
}
