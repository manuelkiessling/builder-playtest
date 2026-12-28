// Fixed input scripts exercise the public bench and the actual obstacle map.
// Set REPORT=path.json to retain the results of a tuning pass.
import { writeFileSync } from "node:fs";
import {
  roadLab,
  trailLab,
  airLab,
  dartLab,
  testBench,
  layout,
  createField,
  trackSegment,
  gravity,
} from "../src/core/index.js";
import { coastMap } from "../src/world/coast.js";

const hz = Number(process.env.HZ || 60);
if (!Number.isInteger(hz) || hz < 12 || hz > 240)
  throw Error("HZ must be 12–240");
const dt = 1 / hz;
const results = [],
  failures = [];
const deg = 180 / Math.PI;
function record(metrics, passed) {
  results.push(metrics);
  if (!passed) failures.push(metrics);
}
function drive(make, name, kmh, steering, power) {
  const b = make(),
    board = layout(b),
    bench = testBench(b, board);
  const throttle = board.find((c) => c.type === "lever");
  const input = bench.input;
  input.key("w", true);
  let f = bench.snapshot();
  while (f.speed * 3.6 < kmh && f.motion.t < 12) f = bench.advance(dt);
  if (f.speed * 3.6 < kmh) throw Error(name + " failed to reach " + kmh);
  const wheel = board.find((c) => c.type === "wheel");
  // A fixed handwheel angle for the high-speed sweep. Pegging the rack
  // scrubs more power than the short-geared rig can supply at 80 km/h.
  if (kmh === 80) {
    input.grab(wheel);
    input.set(wheel, 0, steering === "d" ? 0.25 : -0.25);
  } else input.key(steering, true);
  if (!power) input.grab(throttle);
  let distance = 0,
    angle = 0,
    elapsed = 0,
    maxSlip = 0,
    bias = 0;
  const steps = Math.round((power ? 1.5 : 4) * hz);
  for (let i = 0; i < steps; i++) {
    // A test driver meters the existing lever. Never set velocity or pose.
    if (!power) {
      const error = kmh / 3.6 - f.speed;
      bias = Math.min(1, Math.max(-1, bias + error * dt * 1.5));
      input.set(throttle, 0, error * 0.9 + bias);
    }
    const prev = f.motion;
    f = bench.advance(dt);
    const s = f.motion;
    if (i >= steps - (power ? Math.round(0.25 * hz) : hz)) {
      const seg = trackSegment(prev, s);
      if (!seg) throw Error(name + " lost speed");
      distance += seg.distance;
      angle += seg.angle;
      elapsed += dt;
      const slip = Math.atan2(s.vx, s.vz) - s.angle;
      maxSlip = Math.max(
        maxSlip,
        Math.abs(Math.atan2(Math.sin(slip), Math.cos(slip))) * deg,
      );
    }
  }
  const turn = angle * (steering === "d" ? -1 : 1);
  const radius = distance / turn,
    g = (distance * turn) / (gravity * elapsed ** 2),
    speed = (distance * 3.6) / elapsed;
  const expected =
    kmh === 12 ? (make === roadLab ? [3.5, 4.6] : [2.3, 3.3]) : null;
  record(
    {
      name,
      key: steering,
      mode: power ? "power" : "steady",
      kmh,
      speed,
      radius,
      g,
      maxSlip,
    },
    turn > 0 &&
      maxSlip < (expected ? 25 : 12) &&
      (power
        ? speed > kmh && speed < kmh + 30 && g > 0.67 && g < 1.25
        : Math.abs(speed - kmh) < 1 &&
          (expected
            ? radius > expected[0] && radius < expected[1]
            : g > 0.85 && g < 1.25)),
  );
}
function fly(make, name, steering, mode) {
  const trim = mode === "trim";
  const field = createField(make(), coastMap);
  field.interact();
  field.controls.key("w", true);
  const { xmin, xmax, zmin, zmax } = coastMap.bounds;
  let f = field.snapshot();
  while (
    (mode === "late" ? f.motion.t < 20 - 1e-6 : f.motion.y < (trim ? 50 : 5)) &&
    f.motion.t < 25 &&
    !f.collision
  )
    f = field.advance(dt);
  // Test-only pilot. Level off before banking, then taper entry power.
  // The public controller clamps these analog commands at the stick stops.
  const sign = steering === "d" ? -1 : 1;
  const throttle = field.board.find((c) => c.type === "lever");
  const stick = field.board.find((c) => c.type === "stick");
  const altitude = () => f.motion.y + f.ground;
  function pilot(target, side, power, pitch) {
    const offset = altitude() - target;
    field.controls.set(throttle, 0, power - 0.04 * f.motion.vy - 0.01 * offset);
    field.controls.set(stick, side, pitch + 0.1 * f.motion.vy + 0.035 * offset);
  }
  if (trim) {
    field.controls.grab(throttle);
    field.controls.grab(stick);
    for (let i = 0; i < 4 * hz; i++) {
      pilot(70, 0, 0.24, 0);
      f = field.advance(dt);
      if (f.collision) throw Error(name + " hit an obstacle on approach");
    }
  } else field.controls.key(steering, true);
  const entry = f.motion,
    initialHeight = altitude();
  let excursion = 0;
  let distance = 0,
    angle = 0,
    margin = Infinity,
    bank = 0,
    slip = 0,
    ratio = 0,
    samples = 0;
  while (
    angle < Math.PI * 2 &&
    f.motion.t - entry.t < 40 &&
    f.motion.y > 0.5 &&
    !f.collision
  ) {
    if (trim) {
      const t = f.motion.t - entry.t;
      const power =
        (make === airLab ? 0.4 : 0.32) + 0.5 * Math.max(0, 1 - t / 6);
      pilot(
        initialHeight,
        -sign * Math.min(1, t / 2),
        power,
        make === airLab ? 0.4 : 0,
      );
    }
    const prev = f.motion;
    f = field.advance(dt);
    const s = f.motion,
      seg = trackSegment(prev, s);
    if (!seg || f.collision) break;
    distance += seg.distance;
    angle += sign * seg.angle;
    excursion = Math.max(excursion, Math.abs(altitude() - initialHeight));
    margin = Math.min(margin, s.x - xmin, xmax - s.x, s.z - zmin, zmax - s.z);
    bank = Math.max(bank, Math.abs(s.roll * deg));
    slip = Math.max(
      slip,
      Math.abs(
        Math.atan2(
          s.vx * Math.cos(s.angle) - s.vz * Math.sin(s.angle),
          s.vz * Math.cos(s.angle) + s.vx * Math.sin(s.angle),
        ),
      ),
    );
    // Compare the settled turn with the coordinated level-turn approximation.
    if (s.t - entry.t > 8 && Math.abs(s.roll) > 0.2) {
      ratio += Math.abs(seg.lateralG / Math.tan(s.roll));
      samples++;
    }
  }
  const seconds = f.motion.t - entry.t;
  const radius = distance / angle,
    coordinated = ratio / samples;
  record(
    {
      name,
      key: steering,
      mode,
      excursion,
      deltaH: altitude() - initialHeight,
      start: entry.t,
      course: angle * deg,
      seconds,
      radius,
      margin,
      bank,
      slip: slip * deg,
      coordinated,
    },
    !f.collision &&
      f.motion.y > 1 &&
      angle >= Math.PI * 2 &&
      seconds < (trim ? 40 : 32) &&
      (!trim || excursion < 6) &&
      margin > 80 &&
      bank < 62 &&
      slip < 0.2 &&
      radius > 90 &&
      radius < 215 &&
      coordinated > 0.75 &&
      coordinated < 1.25,
  );
}
for (const key of ["d", "a"]) {
  for (const [build, name] of [
    [roadLab, "GT"],
    [trailLab, "Trail"],
  ]) {
    for (const kmh of [12, 50, 80]) drive(build, name, kmh, key, false);
    drive(build, name, 50, key, true);
  }
  for (const [build, name] of [
    [airLab, "Kestrel"],
    [dartLab, "Dart"],
  ]) {
    for (const mode of ["early", "late", "trim"]) fly(build, name, key, mode);
  }
}
for (const air of [false, true])
  console.table(
    results
      .filter((r) => "course" in r === air)
      .map((r) =>
        Object.fromEntries(
          Object.entries(r).map(([k, v]) => [
            k,
            typeof v === "number" ? +v.toFixed(2) : v,
          ]),
        ),
      ),
  );
if (process.env.REPORT)
  writeFileSync(
    process.env.REPORT,
    JSON.stringify({ hz, results }, null, 2) + "\n",
  );
if (failures.length) {
  console.error("Outside handling targets", failures);
  process.exitCode = 1;
}
