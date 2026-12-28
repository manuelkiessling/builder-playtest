import { test } from "node:test";
import assert from "node:assert/strict";
import {
  trackSegment,
  trackPreview,
  trackRecorder,
  gravity,
  roadLab,
  step,
  motion,
  mechanisms,
  specFor,
} from "../src/core/index.js";

const point = (t, dir) => ({
  t,
  x: 0,
  z: 0,
  y: 0,
  vx: 10 * Math.sin(dir),
  vz: 10 * Math.cos(dir),
});
const close = (v, target) =>
  assert.ok(Math.abs(v - target) < 1e-8, v + " vs " + target);
test("track measures course through the south wrap and ignores a spinning nose", () => {
  const a = point(0, Math.PI - 0.1),
    b = point(0.4, -Math.PI + 0.1);
  const turn = trackSegment(a, b);
  close(turn.angle, 0.2);
  close(turn.radius, 20);
  close(turn.lateralG, 5 / gravity);
  assert.equal(trackSegment(a, { ...a, t: 1, angle: 2 }).radius, Infinity);
  assert.equal(trackSegment(a, { ...b, vx: 0, vz: 0 }), null);
  assert.equal(trackSegment(a, a), null);
});
test("projection keeps track tangent, sign, radius and half-turn horizon", () => {
  const p = point(0, 0);
  assert.deepEqual(trackPreview(p, 0, 4).at(-1), { x: 0, z: 40 });
  for (const sign of [-1, 1]) {
    const arc = trackPreview(p, sign * 0.5, 9);
    close(arc[12].x, sign * 20);
    close(arc[12].z, 20);
    close(arc.at(-1).x, sign * 40);
    close(arc.at(-1).z, 0);
  }
});
test("track history is bounded, independent of render frequency and clears on recovery", () => {
  for (const hz of [15, 60]) {
    const observe = trackRecorder();
    let last;
    for (let i = 0; i < 80 * hz; i++) {
      const t = i / hz;
      last =
        observe({
          ...point(t, -t * 0.5),
          x: 20 * Math.cos(t * 0.5),
          z: 20 * Math.sin(t * 0.5),
        }) ?? last;
    }
    assert.equal(last.trail.length, 480);
    close(last.radius, 20);
    const home = observe(point(0, 0));
    assert.equal(home.trail.length, 1);
    assert.equal(home.radius, Infinity);
  }
});
test("tire tuning changes cornering force and each loaded contact respects combined friction", () => {
  const b = roadLab();
  const wheels = b.filter((p) => p.id === 2);
  function skid(grip, surface) {
    for (const p of wheels) p.m.grip = grip;
    const rig = mechanisms(b),
      s = motion();
    const signals = new Map(
      b.filter((p) => p.id === 7 || p.id === 9).map((p) => [p, 1]),
    );
    s.vz = 15;
    for (let i = 0; i < 120; i++) {
      step(b, s, 1 / 240, signals, rig, () => ({ grip: surface }));
      for (const p of wheels) {
        const m = s.parts[b.indexOf(p)];
        if (!m.normal) continue;
        assert.equal(specFor(p).grip, grip);
        assert.ok(Math.hypot(...m.force) <= surface * grip * m.normal + 1e-6);
      }
    }
    return -s.vx;
  }
  const dry = skid(1.18, 1);
  assert.ok(dry > skid(0.65, 1) * 1.3);
  assert.ok(dry > skid(1.18, 0.55) * 1.3);
});
