import { Group } from "three";
import { skins, machineView } from "../src/three/index.js";

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  step,
  mechanisms,
  motion,
  layout,
  roadLab,
  airLab,
  stoppingTest,
  parts,
  specFor,
  resolveMounts,
  testBench,
} from "../src/core/index.js";

function run(b, seconds = 1, settings = { 7: 1, 3: 1 }, s = motion(), surface) {
  const rig = mechanisms(b);
  const input = new Map(
    b.map((p) => [
      p,
      settings instanceof Map ? settings.get(p) || 0 : settings[p.id] || 0,
    ]),
  );
  for (let i = 0; i < 240 * seconds; i++)
    step(b, s, 1 / 240, input, rig, surface);
  return s;
}
test("landing gear changes contact, without a motor or drive signal", () => {
  const b = airLab();
  const bare = run(
    b.filter((p) => p.id !== 2),
    5,
  );
  assert.ok(bare.scrape > 150 && bare.range < 0.001);
  assert.equal(resolveMounts(b), null);
  const rolling = run(b, 1);
  assert.equal(rolling.scrape, 0);
  assert.ok(rolling.parts.filter((p) => p.spin > 0).length === 3);
  assert.ok(run(b, 11).height > 6);
});
test("frame friction has a breakaway threshold, then brings the build to rest", () => {
  const b = [
    { id: 1, m: { power: 240 }, pos: [0, 0, 0], dir: 0 },
    { id: 3, m: { force: 4750 }, pos: [0, 0, -1.575], dir: 0 },
  ];
  assert.ok(run(b, 1, { 3: 0.25 }).range < 1e-6);
  const s = run(b);
  assert.ok(s.vz > 2);
  assert.ok(Math.abs(run(b, 3, {}, s).vz) < 1e-5);
});
test("short gearing increases launch torque, tall gearing raises top speed", () => {
  const b = roadLab();
  assert.equal(resolveMounts(b), null);
  b[3].m.finalDrive = 4.8;
  const low = run(b),
    high = run(b, 1, { 7: 1, 13: 1 });
  assert.ok(low.vz > high.vz * 1.5);
  assert.equal(high.parts[3].gear, 4);
  assert.ok(run(b, 7, { 7: 1, 13: 1 }).vz > run(b, 7).vz);
  const g = low.parts[3];
  assert.ok(Math.abs(g.rpmPorts[0] * g.ratio - g.rpmPorts[1]) < 0.05);
  assert.ok(Math.abs(g.portTorque[0] + g.portTorque[1] * g.ratio) < 1e-6);
});
test("differential keeps mean speed and equal torque during a turn", () => {
  const b = roadLab(),
    s = run(b, 1, { 7: 1, 9: 1 });
  const diff = s.parts[1],
    [a, c, input] = diff.rpmPorts;
  assert.ok(Math.abs(a - c) > 10);
  assert.ok(Math.abs((a + c) / 2 - input) < 0.001);
  assert.equal(diff.portTorque[0], diff.portTorque[1]);
  assert.ok(diff.portTorque[0] > 0);
  b[3].dir = 0;
  assert.equal(mechanisms(b).nodes[4].issue, "noHub");
  assert.ok(run(b).range < 0.001);
});
test("unloaded output spins up and limits torque on the other side", () => {
  const b = roadLab();
  b.splice(14, 1);
  const s = run(b, 2),
    [a, c] = s.parts[1].rpmPorts;
  assert.ok(Math.abs(a - c) > 100);
  assert.ok(s.parts[1].portTorque[0] < 2);
  assert.ok(s.range < 0.2);
});
test("spring loads support the build, damp a bump and settle at a new compression", () => {
  const b = roadLab(),
    s = run(b, 1, {});
  const load = s.parts.reduce(
    (v, p, i) => v + (b[i].id === 2 ? p.normal : 0),
    0,
  );
  assert.ok(Math.abs(load - mechanisms(b).weight) < 1e-5);
  const bump = (x, z) => ({ bump: x > 0 && z < 0 ? 0.065 : 0 });
  const rest = s.parts[14];
  assert.ok(
    Math.abs(rest.normal - rest.compression * specFor(b[12]).spring) < 0.02,
  );
  const initial = run(b, 1 / 240, {}, s, bump).parts[14];
  const settled = run(b, 1, {}, s, bump).parts[14];
  assert.ok(initial.normal > settled.normal && settled.normal > rest.normal);
  assert.ok(
    settled.compression > initial.compression &&
      initial.compression > rest.compression,
  );
  assert.ok(settled.compression <= specFor(b[12]).travel);
});
test("brake gain changes stopping distance through the cockpit routes", () => {
  const b = roadLab(),
    board = layout(b);
  const brake = board.find((c) => c.keys[0] === " ");
  assert.equal(brake.outputs.length, 4);
  const [full, half, off] = [1, 0.5, 0].map((gain) => {
    brake.outputs.forEach((o) => (o.gain = gain));
    return stoppingTest(b, board, "w", " ");
  });
  assert.equal(full.entry, half.entry);
  assert.ok(full.stopped && half.stopped && !off.stopped);
  assert.ok(full.distance < half.distance && half.distance < off.distance);
});
test("a disconnected brake cannot decelerate the vehicle", () => {
  const b = roadLab();
  b.push({ id: 16, m: {}, pos: [0, 1, -1], dir: 0 });
  const coast = () => run(b, 2);
  const braking = run(b, 1, new Map([[b.at(-1), 1]]), coast());
  assert.equal(braking.vz, run(b, 1, {}, coast()).vz);
  assert.equal(braking.parts.at(-1).brakeTorque, 0);
});
test("the selector shifts without changing the saved build", () => {
  const b = roadLab(),
    board = layout(b),
    sim = testBench(b, board);
  for (const [key, gear] of [
    ["g", 2],
    ["g", 3],
    ["h", 2],
    ["h", 1],
  ]) {
    sim.input.key(key, true);
    const frame = sim.advance(1 / 60);
    assert.equal(frame.motion.parts[3].gear, gear);
    sim.input.key(key, false);
  }
  assert.equal(b[1].board, undefined);
});

test("reversing on loose ground increases stopping distance without changing brake torque limits", () => {
  const b = roadLab();
  function brake(grip) {
    const s = run(b, 2, { 7: -1 });
    const start = s.z;
    run(b, 1.8, { 16: 1 }, s, () => ({ grip }));
    return { travel: start - s.z, speed: s.vz };
  }
  const road = brake(1),
    mud = brake(0.3);
  assert.ok(Math.abs(road.speed) < 0.01 && mud.speed < -1);
  assert.ok(mud.travel > road.travel);
});
test("braking transfers load from the rear wheels to the front", () => {
  const b = roadLab(),
    s = run(b, 2);
  const rear = s.parts[14].normal,
    front = s.parts[10].normal;
  run(b, 0.3, { 16: 1 }, s);
  assert.ok(s.parts[14].normal < rear && s.parts[10].normal > front);
  assert.ok(s.parts[9].brakeTorque <= specFor(b[9]).brake + 1e-6);
});

for (const [name, skin] of Object.entries(skins))
  test(
    name + " displays output shaft rotation, travel and brake motion",
    () => {
      const b = roadLab(),
        sim = testBench(b, layout(b));
      const root = new Group();
      const view = machineView(root, b, "field", sim.snapshot().supply, skin);
      sim.input.key("w", true);
      for (let i = 0; i < 60; i++) sim.advance(1 / 60);
      sim.input.key("w", false);
      sim.input.key(" ", true);
      const frame = sim.advance(1 / 60);
      view.present(frame.motion, frame.supply, 1 / 60);
      assert.notEqual(view.node(3).getObjectByName("output").rotation.x, 0);
      assert.notEqual(view.node(1).getObjectByName("pinion").rotation.z, 0);
      assert.ok(view.node(9).getObjectByName("padA").position.x < 0.1);
      assert.equal(
        view.node(10).position.y,
        0.5 + b[10].pos[1] - frame.motion.parts[10].extension,
      );
      assert.equal(
        view.node(7).getObjectByName("piston").position.y,
        -frame.motion.parts[10].extension / view.node(7).scale.y,
      );
      view.dispose();
      assert.equal(root.children.length, 0);
    },
  );
