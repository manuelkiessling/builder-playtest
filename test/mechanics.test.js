import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import {
  mechanisms,
  fitsInterface,
  parts,
  active,
  motion,
  step,
  layout,
  seatOf,
  roadLab,
  airLab,
  testBench,
  pulse,
  createField,
  initialBuild,
  stats,
  outputs,
  resolveMounts,
} from "../src/core/index.js";
import { skins, machineView } from "../src/three/index.js";
import { coastMap } from "../src/world/coast.js";
const part = (id, x = 0, z = 0, dir = 0, y = 0) => ({
  id,
  m: {},
  pos: [x, y, z],
  dir,
});
const run = (blocks, seconds = 1, signals) => {
  const state = motion(),
    rig = mechanisms(blocks);
  for (let i = 0; i < seconds * 240; i++)
    step(blocks, state, 1 / 240, signals, rig);
  return state;
};
test("a broken transmission stops supplying torque while wheels remain passive", () => {
  const b = roadLab();
  const wheel = b.find((o) => o.id === 2);
  assert.equal(active(wheel), false);
  const signals = new Map([[wheel, 1]]);
  assert.equal(run(b, 1, signals).range, 0);
  assert.equal(stats(b, signals).load, 0);
  b[3].dir = 0;
  assert.equal(mechanisms(b).nodes[4].issue, "noHub");
  assert.equal(run(b).range, 0);
});
test("opposing motors cancel torque and a doubly connected wheel is ambiguous", () => {
  const b = [
    part(1, 0.21, -1.33),
    part(7),
    part(7, 0.42, 0, 2),
    part(2, -0.315),
    part(2, 0.735, 0, 2),
  ];
  b[0].m.depth = 0.25;
  b[0].pos[2] = -0.405;
  assert.ok(run(b).range < 0.001);
  b[2].dir = 0;
  assert.ok(run(b).z > 0.5);
  b.push(part(8, 0.95));
  assert.equal(mechanisms(b).nodes[4].issue, "ambiguous");
  assert.equal(mechanisms([...b].reverse()).nodes[1].issue, "ambiguous");
});
test("steering servo has travel time, needs a hub and does not apply thrust", () => {
  const b = roadLab(),
    board = layout(b),
    bench = testBench(b, board);
  bench.input.key("d", true);
  const a = bench.advance(0.01).supply.modules[10].angle;
  assert.ok(a < 0 && a > -0.04);
  const rest = pulse(b, board, ["d"]);
  assert.equal(rest.turn, 0);
  assert.equal(rest.speed, 0);
  assert.equal(rest.supply.load, 1);
  assert.equal(Math.round((rest.supply.modules[8].angle * 180) / Math.PI), -32);
  const turn = pulse(b, board, ["d"], { preload: ["w"], seconds: 2 });
  assert.ok(turn.turn < -0.25 && turn.speed > 4);
  assert.equal(turn.supply.modules[8].angle, rest.supply.modules[8].angle);
  b[8].dir = 1;
  assert.equal(mechanisms(b).nodes[8].issue, "noWheel");
  assert.equal(pulse(b, board, ["d"]).supply.modules[10].angle, 0);
});
test("local flow, incidence, drag, loss of lift and matching hinges determine surface forces", () => {
  const b = [part(10), part(11, 0, -0.865), part(1, 1)];
  function sample(vz, vy = 0, u = 0) {
    const s = { ...motion(), vz, vy, y: 1 };
    step(b, s, 1 / 240, new Map([[b[1], u]]));
    return s.parts[0];
  }
  assert.equal(sample(0, 0, 1).lift, 0);
  assert.equal(sample(-10).lift, 0);
  assert.equal(sample(10).lift, sample(5).lift * 4);
  assert.ok(sample(10, 0, 1).lift > sample(10).lift);
  assert.ok(sample(10, 0, 1).drag > sample(10).drag);
  assert.ok(sample(10, -6).stalled);
  assert.ok(sample(10, -6).lift < sample(10, -1.8).lift);
  b[1].dir = 2;
  assert.equal(mechanisms(b).nodes[1].issue, "noPanel");
  assert.equal(sample(10, 0, 1).lift, sample(10).lift);
});
test("thrust alone and wings alone cannot take off, powered wings with landing gear can", () => {
  const b = airLab();
  assert.equal(resolveMounts(b), null);
  for (const id of [3, 10]) {
    const missing = b.map((p) => (p.id === id ? { ...p, id: 0 } : p));
    assert.equal(run(missing, 8).height, 0);
  }
  const s = run(b, 10);
  assert.ok(s.height >= 6 && s.range > 13);
});
test("opposite ailerons bank the build, rear flaps change pitch and climb at identical entry speed", () => {
  const b = airLab(),
    board = layout(b);
  const fly = (key) =>
    pulse(b, board, [key], { preload: ["w"], seconds: 24, takeoff: true })
      .motion;
  const l = fly("a"),
    r = fly("d"),
    up = fly("arrowdown"),
    down = fly("arrowup");
  assert.ok(l.roll < -0.15 && r.roll > 0.15);
  assert.ok(Math.abs(l.roll + r.roll) < 0.02);
  assert.ok(up.pitch > down.pitch + 0.12 && up.y > down.y + 0.5);
  assert.equal(
    r.parts.filter((p, i) => b[i].id === 11 && p.angle < 0).length,
    1,
  );
  assert.equal(
    r.parts.filter((p, i) => b[i].id === 11 && p.angle > 0).length,
    1,
  );
});
test("bench and coast agree from takeoff through a banked turn, including actuator state", () => {
  const b = airLab(),
    board = layout(b),
    g = createField(b, coastMap),
    bench = testBench(b, board);
  assert.equal(g.interact().type, "enter");
  let view;
  for (let i = 0; i < 720; i++) {
    for (const input of [g.controls, bench.input]) {
      if (i === 0) input.key("w", true);
      if (i === 555) input.key("d", true);
      if (i === 574) input.key("d", false);
    }
    view = g.advance(1 / 60);
    const ref = bench.advance(1 / 60);
    assert.equal(view.collision, false);
    if (i % 30 === 0) assert.deepEqual(view.motion, ref.motion);
  }
  assert.ok(view.motion.angle < 0 && view.motion.height > 10);
  assert.equal(g.interact(), null);
  g.recover();
  assert.equal(g.snapshot().motion.roll, 0);
});
for (const [id, skin] of Object.entries(skins))
  test(
    id +
      " consumes shaft, steering and hinge motion and rotates about the physical centre",
    () => {
      for (const b of [roadLab(), airLab()]) {
        const root = new Group(),
          view = machineView(root, b, "field", outputs(b), skin);
        const frame = pulse(b, layout(b), ["d"], {
          preload: ["w"],
          seconds: 6,
        });
        view.present(frame.motion, frame.supply, 1 / 60);
        const pivot = new Vector3(...stats(b).center);
        pivot.y += 0.5;
        assert.ok(
          root
            .localToWorld(pivot.clone())
            .sub(root.position)
            .add(new Vector3(...frame.motion.offset))
            .distanceTo(pivot) < 1e-6,
        );
        b.forEach((p, i) => {
          const n = view.node(i),
            m = frame.supply.modules[i];
          if (parts[p.id].steer)
            assert.equal(n.getObjectByName("knuckle").rotation.y, m.angle);
          if (parts[p.id].vertical)
            assert.equal(n.getObjectByName("rudder").rotation.y, m.angle);
          else if (parts[p.id].flap)
            assert.equal(n.getObjectByName("hinge").rotation.x, -m.angle);
          if (parts[p.id].ground) assert.equal(n.rotation.y, m.angle);
          if (parts[p.id].torque)
            assert.ok(n.getObjectByName("spindle").rotation.x > 0);
        });
        view.dispose();
      }
    },
  );
test("only an aligned rudder behind a fin changes side force, with no free thrust", () => {
  const fin = part(12),
    rudder = part(18, 0, -0.785);
  const blocks = [fin, rudder, part(1, 0, 2)];
  assert.ok(fitsInterface(fin, rudder, 2));
  assert.ok(!fitsInterface(fin, rudder, 0));
  assert.ok(!fitsInterface(part(10), rudder, 2));
  assert.ok(!fitsInterface(fin, part(11), 2));
  function sample(vz, drive, vx = 0) {
    const s = { ...motion(), y: 5, vx, vz };
    step(blocks, s, 1 / 240, new Map([[rudder, drive]]));
    const [side, , axial] = s.parts[0].force ?? [0, 0, 0];
    assert.ok(side * vx + axial * vz <= 0);
    return { side, axial, yaw: s.yawRate };
  }
  assert.equal(sample(0, 1).yaw, 0);
  assert.equal(sample(20, 0).side, 0);
  const right = sample(20, 1),
    left = sample(20, -1);
  assert.ok(
    right.side > 0 && right.yaw < 0 && right.axial < sample(20, 0).axial,
  );
  assert.equal(right.side, -left.side);
  assert.equal(right.side, 4 * sample(10, 1).side);
  assert.ok(sample(20, 0, 3).side < 0 && sample(-20, 0, 3).side < 0);
  rudder.m.span = 0.575;
  assert.equal(sample(20, 1).side, right.side / 2);
  rudder.dir = 2;
  assert.equal(mechanisms(blocks).nodes[1].issue, "noPanel");
  assert.equal(sample(20, 1).side, 0);
  rudder.dir = 0;
  rudder.pos[2] -= 0.1;
  assert.equal(sample(20, 1).side, 0);
});
