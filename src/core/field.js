import { step } from "./model.js";
import { parts } from "./catalog.js";
import { motion, outputs, frameTime } from "./simulation.js";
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
  const seat = seatOf(blocks),
    heading = (seat.dir * Math.PI) / 2;
  const s = motion(-heading);
  const actor = { x: 0, y: 0, z: 0, yaw: 0, seated: false, walking: false };
  const size = Math.max(2, ...blocks.map((b) => Math.hypot(...b.pos)));
  const wheels = blocks.filter((b) => parts[b.id].ground && !b.pos[1]);
  const visited = new Set();
  let hit = 0,
    board,
    ctrl,
    supply;
  function configure() {
    board = layout(blocks, names);
    ctrl = controller(board, blocks);
    supply = outputs(blocks, ctrl.signals);
  }
  configure();
  function point([x, , z]) {
    const p = rotate(x, z, s.angle);
    return { x: p.x + s.x, z: p.z + s.z };
  }
  function free(x, z, y, r) {
    return (
      x > bounds.xmin &&
      x < bounds.xmax &&
      z > bounds.zmin &&
      z < bounds.zmax &&
      !obstacles.some(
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
      !blocks.some((b) => {
        if (b.pos[1] + s.y >= 1.8) return false;
        const p = point(b.pos);
        return Math.hypot(x - p.x, z - p.z) < 0.92;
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
    Object.assign(s, {
      x: 0,
      z: 0,
      y: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      angle: -heading,
    });
    dismount();
    supply = outputs(blocks, ctrl.signals);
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
    const { x, z } = point(seat.pos);
    Object.assign(actor, {
      x,
      z,
      y: height(s.x, s.z) + s.y + seat.pos[1] + 0.54,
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
    const old = { x: s.x, z: s.z, angle: s.angle };
    step(blocks, s, dt, signals);
    if (s.y > 48) {
      s.y = 48;
      s.vy = Math.min(0, s.vy);
    }
    if (s.y === 0) {
      for (const w of wheels) {
        const a = s.angle + (w.dir * Math.PI) / 2,
          c = Math.cos(a),
          n = Math.sin(a);
        const slip =
          (s.vx * c - s.vz * n) * Math.min(1, (dt * 6) / wheels.length);
        s.vx -= slip * c;
        s.vz += slip * n;
      }
      if (
        !actor.seated ||
        (wheels.length && wheels.every((b) => !signals.get(b)))
      ) {
        s.vx *= Math.exp(-dt * 3);
        s.vz *= Math.exp(-dt * 3);
      }
    }
    if (
      blocks.some((b) => {
        const p = point(b.pos);
        return !free(p.x, p.z, height(s.x, s.z) + s.y + b.pos[1], 0.58);
      })
    ) {
      Object.assign(s, old);
      s.vx = s.vz = 0;
      hit = 0.7;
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
    for (let i = 0; i < 4; i++) drive(dt / 4, signals);
    supply = outputs(blocks, signals);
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
