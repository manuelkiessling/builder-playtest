import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createField,
  roadLab,
  layout,
  seatOf,
  connectTargets,
  testBench,
  rotorLab,
  relativeToSeat,
  instrument,
  pulse,
} from "../src/core/index.js";
import { coastMap } from "../src/world/coast.js";

test("the test floor and a seated driver turning on a clear road agree every frame", () => {
  for (const heading of [0, 1, 2, 3]) {
    const blocks = roadLab();
    seatOf(blocks).dir = heading;
    const board = layout(blocks);
    seatOf(blocks).board = structuredClone(board);
    const original = structuredClone(blocks);
    const field = createField(blocks, coastMap);
    assert.equal(field.interact().type, "enter");
    const bench = testBench(blocks, board);
    for (let i = 0; i < 130; i++) {
      for (const input of [field.controls, bench.input]) {
        if (!i) input.key("w", true);
        if (i === 21) input.key("d", true);
        if (i === 55) input.key("f", true);
        if (i === 75) input.key("d", false);
        if (i === 87) input.key("w", false);
      }
      const a = field.advance(1 / 60),
        b = bench.advance(1 / 60);
      assert.ok(!a.collision);
      assert.deepEqual(b.motion, a.motion);
      assert.deepEqual(b.supply, a.supply);
    }
    assert.deepEqual(bench.reset(), testBench(blocks, board).snapshot());
    assert.deepEqual(blocks, original);
  }
});

test("17 rotors, left eight exactly once, same wiring after moving, capacity and clearance limit real output", () => {
  const blocks = rotorLab(),
    board = layout(blocks),
    c = board[0];
  const targets = blocks.filter((b) => b.uid && b.pos[0] > 0),
    ids = new Set(targets.map((b) => b.uid));
  assert.equal(connectTargets(c, blocks, ids).length, 8);
  assert.deepEqual(connectTargets(c, blocks, ids), []);
  const bench = testBench(blocks, board);
  bench.input.key("r", true);
  let frame;
  for (let i = 0; i < 85; i++) frame = bench.advance(1 / 60);
  assert.deepEqual(
    blocks.filter((_, i) => frame.supply.modules[i].output > 0),
    targets,
  );
  assert.equal(frame.supply.load, 608);
  assert.ok(frame.motion.y > 0);
  const all = new Set(blocks.map((b) => b.uid));
  assert.equal(connectTargets(c, blocks, all).length, 9);
  assert.equal(c.outputs.length, 17);
  frame = bench.advance(0.01);
  assert.equal(frame.supply.rate, 650 / 1292);
  blocks.push({
    id: 0,
    dir: 0,
    m: {},
    pos: targets[1].pos.map((v, k) => (k === 1 ? v + 0.24 : v)),
  });
  const blocked =
    bench.advance(0.01).supply.modules[blocks.indexOf(targets[1])];
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.output, 0);
  assert.deepEqual(seatOf(blocks).board[0].outputs, []);
});

test("repeated impulses isolate edits from time, field state and keyboard state", () => {
  const blocks = roadLab(),
    board = layout(blocks);
  const before = pulse(blocks, board, ["w", "d"]);
  assert.ok(before.turn < 0);
  assert.deepEqual(pulse(blocks, board, ["w", "d"]), before);
  board.find((c) => c.type === "wheel").outputs.forEach((o) => (o.gain *= -1));
  assert.ok(
    Math.abs(pulse(blocks, board, ["w", "d"]).turn + before.turn) < 0.005,
  );
  assert.ok(Math.abs(before.motion.t - 1) < 1e-10);
});

test("left follows the seat, independently of part and camera orientation", () => {
  const b = { pos: [3, 0, 2] },
    seat = { pos: [1, 1, 1] };
  assert.deepEqual(
    [0, 1, 2, 3].map((dir) => relativeToSeat(b, { ...seat, dir }).left),
    [2, -1, -2, 1],
  );
});
test("a silent rotor can be traced to cancellation, reverse input or saturation", () => {
  const blocks = rotorLab(),
    board = layout(blocks);
  const other = instrument("dial", 1);
  board.push(other);
  const i = blocks.findIndex((b) => b.uid);
  for (const c of board) connectTargets(c, blocks, new Set([blocks[i].uid]));
  other.outputs[0].gain = -1;
  const bench = testBench(blocks, board);
  bench.input.key("r", true);
  const trace = () => bench.trace(i, bench.advance(1 / 60));
  assert.equal(trace().reason, "cancelled");
  board[0].outputs[0].gain = 0;
  assert.equal(trace().reason, "reverse");
  other.outputs[0].gain = 1;
  board[0].outputs[0].gain = 1;
  for (let j = 0; j < 80; j++) bench.advance(1 / 60);
  const end = trace();
  assert.equal(end.reason, "clamped");
  assert.equal(end.output, 1);
  assert.equal(end.requested, 2);
});
