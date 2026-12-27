import { test } from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import {
  mechanisms,
  parts,
  active,
  motion,
  step,
  layout,
  seatOf,
  loan,
  wingLab,
  quickTest,
  testBench,
  pulse,
  createField,
  initialBuild,
  stats,
  outputs,
  connected,
} from "../src/core/index.js";
import { skins, machineView } from "../src/three/index.js";
import { coastMap } from "../src/world/coast.js";
const part = (id, x = 0, z = 0, dir = 0, y = 0) => ({
  id,
  pos: [x, y, z],
  dir,
});
const chassis = () => [...initialBuild().blocks, part(2, -2), part(2, 2)];
const run = (blocks, seconds = 1, signals) => {
  const state = motion(),
    rig = mechanisms(blocks);
  for (let i = 0; i < seconds * 240; i++)
    step(blocks, state, 1 / 240, signals, rig);
  return state;
};
test("structural contact and power cannot replace an aligned mechanical path", () => {
  const b = chassis();
  assert.ok(connected(b));
  const s = run(b);
  assert.ok(
    s.z > 1 && s.parts[1].torque > 0 && s.parts[1].torque < parts[7].torque,
  );
  assert.ok(
    s.parts[4].traction > 0 &&
      Math.abs(s.parts[4].traction - s.parts[5].traction) < 1e-4,
  );
  assert.equal(s.parts[1].omega, s.parts[4].omega);
  assert.equal(s.parts[1].omega, s.parts[0].omega);
  b[0].dir = 1;
  assert.deepEqual(
    mechanisms(b)
      .nodes.filter((n) => n.driven)
      .map((n) => n.i),
    [5],
  );
  b[3].id = 0;
  assert.ok(connected(b));
  assert.equal(mechanisms(b).nodes[1].issue, "noHub");
  const free = run(b);
  assert.equal(free.z, 0);
  assert.ok(free.parts[1].omega > s.parts[1].omega);
  assert.equal(free.parts[4].spin, 0);
  assert.equal(run(chassis().filter((b) => b.id !== 1)).range, 0);
});
test("a passive wheel ignores legacy direct input and invalid cables cannot jump to replacement motors", () => {
  const b = loan(),
    wheel = b[4];
  wheel.uid = "old";
  assert.equal(active(wheel), false);
  const signals = new Map([[wheel, 1]]);
  assert.equal(run(b, 1, signals).range, 0);
  assert.equal(stats(b, signals).load, 0);
  const old = layout(b);
  old[0].outputs.push({ to: wheel.uid, gain: 1, source: "axis" });
  seatOf(b).board = old;
  assert.deepEqual(
    layout(b)[0].outputs.map((r) => r.to),
    [b[7].uid],
  );
  assert.equal(old[0].outputs.length, 2);
});
test("opposing motors cancel torque, mirrored wheels keep rolling, a double-ended hub is ambiguous", () => {
  const b = [
    part(1, 0, -1),
    part(7),
    part(7, 1, 0, 2),
    part(2, -1),
    part(2, 2, 0, 2),
  ];
  assert.equal(run(b).range, 0);
  b[2].dir = 0;
  assert.ok(run(b).z > 1);
  b.push(part(8, 3));
  assert.equal(mechanisms(b).nodes[4].issue, "ambiguous");
  assert.equal(mechanisms([...b].reverse()).nodes[1].issue, "ambiguous");
});
test("steering servo has travel time, needs a direct hub and does not apply thrust", () => {
  const b = loan(),
    board = layout(b),
    bench = testBench(b, board);
  bench.input.key("d", true);
  const a = bench.advance(0.01).supply.modules[11].angle;
  assert.ok(a < 0 && a > -0.04);
  const rest = pulse(b, board, ["d"]);
  assert.equal(rest.turn, 0);
  assert.equal(rest.speed, 0);
  assert.equal(rest.supply.load, 1);
  assert.equal(rest.supply.modules[11].angle, rest.supply.modules[9].angle);
  assert.equal(
    Math.round((rest.supply.modules[11].angle * 180) / Math.PI),
    -32,
  );
  const turn = pulse(b, board, ["d"], { preload: ["w"], seconds: 2 });
  assert.ok(turn.turn < -0.25 && turn.speed > 4);
  b[9].dir = 1;
  assert.equal(mechanisms(b).nodes[9].issue, "noWheel");
  assert.equal(pulse(b, board, ["d"]).supply.modules[11].angle, 0);
});
test("a powered steering knuckle passes torque and changes wheel heading independently", () => {
  const b = chassis();
  b[0].id = 9;
  const a = run(
    b,
    0.35,
    new Map([
      [b[0], 0.5],
      [b[1], 1],
    ]),
  );
  assert.ok(a.parts[4].traction > 0);
  assert.equal(a.parts[4].angle, (-16 * Math.PI) / 180);
  assert.equal(a.parts[5].angle, 0);
});
test("local flow, incidence, drag, loss of lift and matching hinges determine surface forces", () => {
  const b = [part(10), part(11, 0, -1), part(1, 1)];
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
test("thrust alone and wings alone cannot take off, quick test allows a takeoff run", () => {
  const b = wingLab();
  assert.ok(connected(b));
  for (const id of [3, 10]) {
    const missing = b.map((p) => (p.id === id ? { ...p, id: 0 } : p));
    assert.equal(run(missing, 8).height, 0);
  }
  const test = quickTest(b, 1);
  let s;
  for (let i = 0; i < 650 && !s?.done; i++) s = test.advance(1 / 60);
  assert.ok(s.done && s.win && s.height >= 6 && s.range > 13);
});
test("opposite ailerons bank the build, rear flaps change pitch and climb at identical entry speed", () => {
  const b = wingLab(),
    board = layout(b);
  const fly = (key) =>
    pulse(b, board, [key], { preload: ["w"], seconds: 6 }).motion;
  const l = fly("a"),
    r = fly("d"),
    up = fly("arrowdown"),
    down = fly("arrowup");
  assert.ok(l.roll < -0.15 && r.roll > 0.15);
  assert.ok(Math.abs(l.roll + r.roll) < 1e-8);
  assert.ok(up.pitch > 0.4 && down.pitch < -0.25 && up.y > down.y + 2);
  assert.equal(r.parts.filter((p) => p.angle < 0).length, 1);
  assert.equal(r.parts.filter((p) => p.angle > 0).length, 1);
});
test("bench and coast agree from takeoff through a banked turn, including actuator state", () => {
  const b = wingLab(),
    board = layout(b),
    g = createField(b, coastMap),
    bench = testBench(b, board);
  assert.equal(g.interact().type, "enter");
  let view;
  for (let i = 0; i < 720; i++) {
    for (const input of [g.controls, bench.input]) {
      if (i === 0) input.key("w", true);
      if (i === 354) input.key("d", true);
      if (i === 414) input.key("d", false);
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
      for (const b of [loan(), wingLab()]) {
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
          if (parts[p.id].flap)
            assert.equal(n.getObjectByName("hinge").rotation.x, -m.angle);
          if (parts[p.id].ground) assert.equal(n.rotation.y, m.angle);
          if (parts[p.id].torque)
            assert.ok(n.getObjectByName("spindle").rotation.x > 0);
        });
        view.dispose();
      }
    },
  );
