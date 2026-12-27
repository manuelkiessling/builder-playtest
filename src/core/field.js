import { supportedAxes, transform, originOffset } from "./dynamics.js";
import { mechanisms } from "./mechanics.js";
import { motion, outputs, frameTime, advanceDrive } from "./simulation.js";
import { seatOf } from "./signals.js";
import { layout, controller } from "./cockpit.js";
import { launchIssue } from "./workshop.js";

// Positive yaw turns +Z towards +X. All distances are metres, angles radians.
// The simulation works in world coordinates, never in scene-graph coordinates.
function rotate(x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return { x: x * c + z * s, z: z * c - x * s };
}

export function createField(blocks, map, names) {
  const issue = launchIssue(blocks);
  if (issue) throw new Error(issue);
  const { stations, height, bounds, obstacles } = map;
  // Broad phase. Long flights should not multiply the number of obstacle
  // checks for every part on every physics substep.
  const cells = new Map(),
    cell = (v) => Math.floor(v / 32);
  for (const o of obstacles) {
    for (let i = cell(o.x - o.r - 1); i <= cell(o.x + o.r + 1); i++)
      for (let j = cell(o.z - o.r - 1); j <= cell(o.z + o.r + 1); j++) {
        const key = i + ":" + j;
        if (!cells.has(key)) cells.set(key, []);
        cells.get(key).push(o);
      }
  }
  const seat = seatOf(blocks),
    heading = (seat.dir * Math.PI) / 2;
  let s = motion(-heading);
  const actor = { x: 0, y: 0, z: 0, yaw: 0, seated: false, walking: false };
  const size = Math.max(2, ...blocks.map((b) => Math.hypot(...b.pos)));
  const rig = mechanisms(blocks);
  // Sample the oriented footprint once per build. Keep each sample within
  // the broad phase's one metre margin, including long tips and thin covers.
  const hull = rig.metric
    ? rig.nodes.flatMap(({ size: [w, h, d], i }) => {
        const samples = [],
          nx = Math.ceil(w / 0.6),
          nz = Math.ceil(d / 0.6);
        const [x, y, z] = blocks[i].pos;
        for (let a = 0; a < nx; a++)
          for (let b = 0; b < nz; b++) {
            samples.push({
              pos: [
                x + w * ((a + 0.5) / nx - 0.5),
                y + 0.5 - h / 2,
                z + d * ((b + 0.5) / nz - 0.5),
              ],
              radius: Math.hypot(w / nx, d / nz) / 2,
            });
          }
        return samples;
      })
    : blocks;
  const visited = new Set();
  let hit = 0,
    board,
    ctrl,
    supply;
  function configure() {
    board = layout(blocks, names);
    ctrl = controller(board, blocks);
    supply = outputs(blocks, ctrl.signals, s, rig);
  }
  configure();
  function point([x, y, z], axes = supportedAxes(s)) {
    const p = transform(axes, [x, y + 0.5, z]);
    return {
      x: p[0] + s.x + s.offset[0],
      y: p[1] + s.y + (s.ride || 0) + s.offset[1] - 0.5,
      z: p[2] + s.z + s.offset[2],
    };
  }
  function free(x, z, y, r) {
    return (
      x > bounds.xmin &&
      x < bounds.xmax &&
      z > bounds.zmin &&
      z < bounds.zmax &&
      !cells
        .get(cell(x) + ":" + cell(z))
        ?.some(
          (o) =>
            o.top > y &&
            Math.abs(o.x - x) < o.r + r &&
            Math.hypot(o.x - x, o.z - z) < o.r + r,
        )
    );
  }
  function footFree(x, z) {
    return (
      free(x, z, height(x, z), 0.32) &&
      !hull.some((b) => {
        if (b.pos[1] + s.y >= 1.8) return false;
        const p = point(b.pos);
        return (
          Math.hypot(x - p.x, z - p.z) < (rig.metric ? b.radius + 0.32 : 0.92)
        );
      })
    );
  }
  function dismount() {
    const p = point(seat.pos);
    for (let r = 1; r < size * 2 + 5; r += 0.4)
      for (let i = 0; i < 16; i++) {
        const a = s.angle + heading + Math.PI + (i * Math.PI) / 8,
          x = p.x + r * Math.sin(a),
          z = p.z + r * Math.cos(a);
        if (!footFree(x, z)) continue;
        // Reject narrow gaps inside the footprint. A pilot must be able to
        // walk away from the build, including between two rows of wheels.
        if (
          blocks.some((b) => {
            if (b.pos[1] >= 1.8) return false;
            const q = point(b.pos);
            return (q.x - x) * Math.sin(a) + (q.z - z) * Math.cos(a) > -0.8;
          })
        )
          continue;
        Object.assign(actor, {
          x,
          z,
          y: height(x, z),
          yaw: Math.atan2(p.x - x, p.z - z),
          seated: false,
          walking: false,
        });
        ctrl.reset();
        return true;
      }
    return false;
  }
  function recover() {
    s = motion(-heading);
    s.offset = originOffset(s, rig.center);
    dismount();
    supply = outputs(blocks, ctrl.signals, s, rig);
  }
  function nearSeat() {
    const p = point(seat.pos);
    return (
      Math.hypot(p.x - actor.x, p.z - actor.z) <= 3.2 ||
      blocks.some((b) => {
        const q = point(b.pos);
        return Math.hypot(q.x - actor.x, q.z - actor.z) < 1.55;
      })
    );
  }
  function nearStation() {
    return actor.seated
      ? undefined
      : stations.find(
          (t) =>
            !visited.has(t) &&
            Math.hypot(t.terminalX - actor.x, t.z - actor.z) < 3,
        );
  }
  function action() {
    if (actor.seated)
      return s.y > 0.18 ? "land" : Math.hypot(s.vx, s.vz) > 2 ? "stop" : "exit";
    if (nearStation()) return "collect";
    return nearSeat() ? "enter" : "approach";
  }
  function interact() {
    const type = action();
    if (type === "exit" && dismount()) return { type };
    if (type === "enter") {
      actor.seated = true;
      ctrl.reset();
      syncSeat();
      return { type };
    }
    if (type === "collect") {
      const t = nearStation();
      visited.add(t);
      return { type, resource: t.resource };
    }
    return null;
  }
  function syncSeat() {
    const { x, y, z } = point(seat.pos);
    Object.assign(actor, {
      x,
      z,
      y: height(s.x, s.z) + y + 0.54,
      yaw: s.angle + heading,
      walking: false,
    });
  }
  function walk(dt, { forward = 0, left = 0, yaw = 0 }) {
    const scale = (dt * 4.8) / (Math.hypot(left, forward) || 1);
    const move = rotate(left * scale, forward * scale, yaw);
    if (footFree(actor.x + move.x, actor.z)) actor.x += move.x;
    if (footFree(actor.x, actor.z + move.z)) actor.z += move.z;
    actor.y = height(actor.x, actor.z);
    actor.walking = !!(forward || left);
    if (actor.walking) actor.yaw = Math.atan2(move.x, move.z);
  }
  function drive(dt, signals) {
    const old = { x: s.x, z: s.z, angle: s.angle, y: s.y };
    advanceDrive(blocks, rig, s, dt, signals, actor.seated, map.surface);
    const axes = supportedAxes(s),
      floor = height(s.x, s.z);
    // Height in the motion record is measured above local terrain.
    // Flying over a slope must not impart an artificial climb.
    if (old.y > 0.001 && s.y > 0) {
      s.y = Math.max(0, s.y + height(old.x, old.z) - floor);
      if (!s.y) s.vy = Math.max(0, s.vy);
    }
    if (
      hull.some((b) => {
        const p = point(b.pos, axes);
        return !free(p.x, p.z, floor + p.y, b.radius ?? 0.58);
      })
    ) {
      Object.assign(s, old);
      s.offset = originOffset(s, rig.center);
      s.vx = s.vz = s.yawRate = 0;
      hit = 0.7;
      return true;
    }
  }
  function snapshot() {
    const target = nearStation() || stations.find((t) => !visited.has(t));
    return {
      motion: { ...s },
      ground: height(s.x, s.z),
      actor: { ...actor },
      supply,
      collision: hit > 0,
      action: action(),
      visited: visited.size,
      station: target && { ...target },
      speed: Math.hypot(s.vx, s.vz),
    };
  }
  function advance(seconds, input = {}) {
    const dt = frameTime(seconds);
    hit -= dt;
    if (!actor.seated) ctrl.reset();
    const signals = ctrl.advance(dt);
    let impact = false;
    for (let i = 0; i < 4; i++) {
      if (drive(dt / 4, signals)) impact = true;
      if (impact) s.vx = s.vz = s.yawRate = 0;
    }
    supply = outputs(blocks, signals, s, rig);
    if (actor.seated) syncSeat();
    else walk(dt, input);
    return snapshot();
  }
  recover();
  return {
    advance,
    snapshot,
    interact,
    recover,
    configure,
    get board() {
      return board;
    },
    get controls() {
      return ctrl.input;
    },
  };
}
