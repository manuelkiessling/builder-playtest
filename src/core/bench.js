import { specFor } from "./assembly.js";
import { originOffset } from "./dynamics.js";
import { mechanisms } from "./mechanics.js";
import { dirs, parts } from "./structure.js";
import { controller } from "./cockpit.js";
import { active, seatOf } from "./signals.js";
import { advanceDrive, frameTime, motion, outputs } from "./simulation.js";

// Draft routes can be tuned during a run. Recreate the controller only
// when instruments themselves change. No fuel, rewards or saved pose.
export function testBench(blocks, board, nodes) {
  const ctrl = controller(board, blocks, nodes);
  let rig = mechanisms(blocks);
  const heading = (-seatOf(blocks).dir * Math.PI) / 2;
  function initial() {
    const s = motion(heading);
    s.offset = originOffset(s, rig.center);
    return s;
  }
  let state = initial();
  function snapshot() {
    return {
      motion: { ...state },
      supply: outputs(blocks, ctrl.signals, state, rig),
      turn: state.angle - heading,
      speed: Math.hypot(state.vx, state.vz),
    };
  }
  return {
    logic: ctrl.logic,
    input: ctrl.input,
    snapshot,
    contribution: ctrl.contribution,
    trace(index, frame) {
      const b = blocks[index],
        module = frame.supply.modules[index],
        spec = specFor(b);
      const inputs = [];
      for (const control of ctrl.channels) {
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
        : module.issue
          ? module.issue
          : spec.ground &&
              (!(frame.motion.parts?.[index]?.normal > 0) ||
                frame.motion.y > 0.01)
            ? "airborne"
            : !spec.signed && requested < 0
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
      state = initial();
      return snapshot();
    },
    advance(seconds) {
      if (blocks.length !== rig.nodes.length) rig = mechanisms(blocks);
      const dt = frameTime(seconds),
        signals = ctrl.advance(dt, state);
      for (let i = 0; i < 4; i++)
        advanceDrive(blocks, rig, state, dt / 4, signals, true);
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
export function pulse(
  blocks,
  board,
  keys,
  { preload = [], seconds = 0, takeoff = false, nodes } = {},
) {
  const bench = testBench(blocks, board, nodes);
  for (const key of preload) bench.input.key(key, true);
  let airborneAt;
  for (let tick = 0; tick < seconds * 60; tick++) {
    const f = bench.advance(1 / 60);
    if (takeoff && f.motion.y > 0.05) airborneAt ??= tick;
    if (takeoff && tick - airborneAt >= 60) break;
  }
  for (const key of keys) bench.input.key(key, true);
  let frame;
  for (let tick = 0; tick < 60; tick++) frame = bench.advance(1 / 60);
  return takeoff ? { ...frame, airborneAt } : frame;
}

// Express placement in the seat frame, independent of the viewing camera.
export function relativeToSeat(b, seat) {
  const [x, up, z] = b.pos.map((v, i) => v - seat.pos[i]);
  const [fx, , fz] = dirs[seat.dir];
  return { left: x * fz - z * fx, front: x * fx + z * fz, up };
}

export function stoppingTest(blocks, board, throttle, brake, nodes) {
  const bench = testBench(blocks, board, nodes);
  bench.input.key(throttle, true);
  let frame;
  for (let i = 0; i < 180; i++) frame = bench.advance(1 / 60);
  const entry = frame.speed;
  bench.input.key(throttle, false);
  bench.input.key(brake, true);
  let distance = 0,
    ticks = 0;
  while (frame.speed > 0.1 && ticks < 360) {
    const { x, z } = frame.motion;
    frame = bench.advance(1 / 60);
    ticks++;
    distance += Math.hypot(frame.motion.x - x, frame.motion.z - z);
  }
  return {
    entry,
    distance,
    seconds: ticks / 60,
    stopped: entry > 0.1 && frame.speed <= 0.1,
  };
}
