import { test } from "node:test";
import assert from "node:assert/strict";
import {
  airLab,
  dartLab,
  roadLab,
  createWorkshop,
  initialBuild,
  createField,
  seatOf,
  layout,
  controller,
  motion,
  connect,
  removeNode,
  processor,
  interpolate,
  testBench,
  pulse,
  logicNode,
  insertPath,
  restoreDirect,
  routesFor,
  circuit,
  parts,
} from "../src/core/index.js";
import { coastMap } from "../src/world/coast.js";
const node = (type, ...inputs) =>
  logicNode(type, 0, 0, { inputs: inputs.map((n) => n.id) });
function steering() {
  const b = roadLab(),
    seat = seatOf(b),
    board = layout(b),
    wheel = board.find((c) => c.type === "wheel"),
    logic = [];
  const output = insertPath(logic, wheel, wheel.outputs, "Steering", "speed");
  Object.assign(seat, { board, logic });
  return { b, board, wheel, logic, output };
}
test("editable steering curve scales only the transferred cables, preserves signs and can be reverted", () => {
  const { b, board, wheel, logic, output } = steering();
  assert.equal(output.outputs.length, 2);
  assert.equal(wheel.outputs.length, 0);
  assert.equal(routesFor(wheel, logic).length, 2);
  assert.equal(routesFor(board[0], logic).length, 1);
  board.reverse();
  logic.reverse();
  const ctrl = controller(board, b, logic);
  const hub = b.find((p) => p.id === 9);
  ctrl.input.grab(wheel);
  for (const sign of [-1, 1]) {
    ctrl.input.set(wheel, 0, sign);
    for (const [kmh, scale] of [
      [0, 1],
      [25, 0.8],
      [50, 0.6],
      [75, 0.425],
      [100, 0.25],
      [170, 0.25],
    ]) {
      const value = ctrl
        .advance(1 / 60, { ...motion(), vz: -kmh / 3.6 })
        .get(hub);
      assert.ok(Math.abs(value - scale * sign) < 1e-8);
    }
  }
  assert.ok(restoreDirect(logic, board, output));
  assert.equal(wheel.outputs.length, 2);
  const direct = controller(board, b, logic);
  direct.key("d", true);
  assert.equal(direct.advance(0.5, { ...motion(), vz: 100 }).get(hub), 1);
});
test("bench, pulse and field use the same controller and previous physics sample", () => {
  const { b, board, logic, output } = steering();
  const bench = testBench(b, board),
    field = createField(b, coastMap);
  assert.equal(field.interact().type, "enter");
  let frame;
  for (let i = 0; i < 60 * 6; i++) {
    for (const input of [field.controls, bench.input]) {
      if (!i) input.key("w", true);
      if (i === 300) input.key("d", true);
    }
    const last = frame?.speed ?? 0;
    frame = bench.advance(1 / 60);
    const other = field.advance(1 / 60);
    assert.equal(other.collision, false);
    assert.equal(
      bench.logic.values.get(logic.find((n) => n.type === "sensor").id),
      last * 3.6,
    );
    if (i % 30 === 0) assert.deepEqual(frame.motion, other.motion);
  }
  const hub = b.findIndex((p) => p.id === 9);
  assert.ok(frame.speed * 3.6 > 100);
  assert.equal(bench.logic.values.get(output.id), 0.25);
  assert.equal(bench.trace(hub, frame).requested, 0.25);
  assert.ok(
    Math.abs((frame.motion.parts[hub].angle * 180) / Math.PI + 8) < 1e-6,
  );
  assert.deepEqual(
    pulse(b, board, ["d"], { preload: ["w"], seconds: 5 }),
    frame,
  );
});
test("cycles are refused, missing inputs and arithmetic faults mute only their descendants", () => {
  const a = node("constant"),
    zero = node("constant");
  zero.value = 0;
  const ratio = node("divide", a, zero),
    offset = node("gain", ratio),
    branch = node("abs", a);
  offset.bias = 1;
  const nodes = [offset, ratio, branch, zero, a];
  assert.equal(connect(nodes, offset.id, ratio.id, 0), false);
  assert.equal(ratio.inputs[0], a.id);
  const p = processor(nodes, [], []);
  p.advance(motion(), 0.01);
  assert.equal(p.values.get(offset.id), 0);
  assert.equal(p.errors.get(ratio.id), "invalid");
  assert.equal(p.values.get(branch.id), 1);
  zero.value = 0.25;
  p.advance(motion(), 0.01);
  assert.equal(p.values.get(offset.id), 5);
  assert.equal(p.errors.size, 0);
  removeNode(nodes, zero.id);
  const edited = processor(nodes, [], []);
  edited.advance(motion(), 0.01);
  assert.equal(edited.errors.get(ratio.id), "open");
  assert.equal(edited.values.get(offset.id), 0);
  assert.equal(edited.values.get(branch.id), 1);
  assert.ok(
    Number.isNaN(
      interpolate(
        [
          [0, 1],
          [0, 2],
        ],
        0,
      ),
    ),
  );
});
test("memory is local to the controller, uses elapsed time, resets and cannot leak into saves", () => {
  const a = node("constant"),
    integ = node("integrate", a),
    filter = node("smooth", a),
    rate = node("rate", a),
    gate = node("threshold", a),
    choose = node("select", gate, integ, filter);
  const nodes = [choose, a, rate, gate, integ, filter],
    run = processor(nodes, [], []);
  const value = (n) => run.values.get(n.id);
  a.value = 0;
  run.advance(motion(), 0.1);
  a.value = 1;
  run.advance(motion(), 0.25);
  assert.equal(value(integ), 0.25);
  assert.equal(value(rate), 4);
  assert.equal(value(filter), 1 - Math.exp(-1));
  assert.equal(value(choose), 0.25);
  a.value = 0.5;
  run.advance(motion(), 0.5);
  assert.equal(value(gate), 1);
  assert.equal(value(choose), 0.5);
  a.value = 0.3;
  run.advance(motion(), 10);
  assert.equal(value(integ), 1);
  assert.equal(value(choose), value(filter));
  a.value = 0.5;
  const copy = structuredClone(nodes);
  run.reset();
  run.advance(motion(), 0.1);
  assert.equal(value(gate), 0);
  assert.equal(value(integ), 0.05);
  assert.equal(value(rate), 0);
  assert.equal(value(choose), 0.5);
  assert.deepEqual(nodes, copy);
});
test("a wheel sensor tracks its physical part across reorder and disappears safely on removal", () => {
  const b = roadLab(),
    board = layout(b),
    wheel = b.find((p) => p.id === 2);
  wheel.uid = crypto.randomUUID();
  const sensor = node("sensor");
  Object.assign(sensor, { sensor: "wheel", part: wheel.uid });
  const scale = node("abs", sensor);
  const ctl = controller(board, b, [sensor, scale]);
  ctl.key("w", true);
  let frame = {
    ...motion(),
    parts: b.map((p) => ({ spin: p === wheel ? -10 : 0 })),
  };
  ctl.advance(0.01, frame);
  assert.ok(Math.abs(ctl.logic.values.get(scale.id) - 12.24) < 0.001);
  b.reverse();
  frame.parts.reverse();
  const other = controller(board, b, [sensor, scale]);
  other.advance(0.01, frame);
  assert.equal(
    other.logic.values.get(scale.id),
    ctl.logic.values.get(scale.id),
  );
  const missing = controller(
    board,
    b.filter((p) => p !== wheel),
    [sensor, scale],
  );
  missing.advance(0.01, frame);
  assert.equal(missing.logic.errors.get(sensor.id), "part");
  assert.equal(missing.logic.values.get(scale.id), 0);
});
test("autonomous sensor output runs only in an occupied seat and is limited after mixing", () => {
  const b = roadLab(),
    seat = seatOf(b);
  seat.board = layout(b);
  const a = node("constant"),
    bus = node("output", a);
  a.value = 4;
  const motor = b.findIndex((p) => parts[p.id].torque);
  bus.outputs.push({ to: b[motor].uid, source: "axis", gain: 1 });
  seat.logic = [a, bus];
  const field = createField(b, coastMap);
  for (let i = 0; i < 30; i++)
    assert.equal(field.advance(1 / 60).supply.modules[motor].output, 0);
  assert.equal(field.interact().type, "enter");
  assert.equal(field.advance(1 / 60).supply.modules[motor].output, 1);
});
test("workshop undo, redo, JSON and part removal keep circuit and board in sync", () => {
  const { b, board, logic } = steering();
  const shop = createWorkshop(initialBuild(b));
  const draft = shop.snapshot().blocks;
  seatOf(draft).logic[2].points[1][1] = 0.42;
  assert.ok(shop.saveCockpit(draft));
  assert.ok(shop.undo());
  assert.deepEqual(circuit(shop.snapshot().blocks), logic);
  assert.ok(shop.redo());
  const copy = JSON.parse(JSON.stringify(shop.snapshot().blocks));
  assert.equal(circuit(copy)[2].points[1][1], 0.42);
  assert.deepEqual(layout(copy), board);
  const removed = copy.findIndex((b) => b.id === 9);
  copy.splice(removed, 1);
  assert.equal(circuit(copy).at(-1).outputs.length, 1);
});
for (const make of [airLab, dartLab])
  test(
    make.name +
      " roll-rate feedback reduces peak rate while retaining yaw and pitch routes",
    () => {
      function fly(damped) {
        const b = make(),
          board = layout(b),
          stick = board.find((c) => c.type === "stick"),
          nodes = [];
        if (damped) {
          const outer = stick.outputs.filter(
            (o) =>
              o.source === "side" && b.find((p) => p.uid === o.to).id === 11,
          );
          insertPath(nodes, stick, outer, "Roll", "damping");
          assert.equal(stick.outputs.length, 4);
          assert.equal(routesFor(stick, nodes).length, 6);
        }
        const sim = testBench(b, board, nodes),
          start = make === airLab ? 10 : 13;
        sim.input.key("w", true);
        let peak = 0,
          last;
        for (let i = 0; i < 60 * (start + 3); i++) {
          if (i === 60 * start) sim.input.key("d", true);
          last = sim.advance(1 / 60).motion;
          if (i >= 60 * start) peak = Math.max(peak, Math.abs(last.rollRate));
        }
        assert.ok(last.angle < -0.2 && last.y > 5 && last.roll > 0.3);
        return (peak * 180) / Math.PI;
      }
      const direct = fly(false),
        damped = fly(true);
      console.log(make.name, "roll rate °/s", direct, damped);
      assert.ok(damped < direct * 0.8);
    },
  );
test("a speed governor built from the same blocks follows changing targets and brakes on overshoot", () => {
  const b = roadLab(),
    board = layout(b),
    lever = board[0],
    nodes = [];
  const bus = insertPath(nodes, lever, lever.outputs, "Motor", "hold");
  const sim = testBench(b, board, nodes);
  sim.input.grab(lever);
  for (const target of [40, 80, 20, 0, -40]) {
    sim.input.set(lever, 0, target / 80);
    let frame;
    for (let i = 0; i < 300; i++) {
      frame = sim.advance(1 / 60);
      if (!i && target === 20) assert.ok(sim.logic.values.get(bus.id) < 0);
    }
    const speed = frame.motion.vz * 3.6;
    console.log("Speed target", target, "measured", speed);
    assert.ok(Math.abs(speed - target) < 1);
  }
});
