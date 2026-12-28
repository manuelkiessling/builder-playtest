import { test } from "node:test";
import assert from "node:assert/strict";
import { roadLab, layout, seatOf, blocked, pulse } from "../src/core/index.js";
test("idle seat, steering servos and lights share one electrical bus", () => {
  const b = roadLab(),
    run = (...keys) => pulse(b, layout(b), keys);
  assert.equal(run().supply.load, 0);
  assert.ok(run("w").motion.z > 1);
  assert.ok(run("s").motion.z < 0);
  assert.equal(run("d").turn, 0);
  assert.ok(run("w", "a").turn > 0);
  assert.ok(run("w", "d").turn < 0);
  assert.equal(run("f").motion.light, 4);
  assert.ok(Math.abs(run("w", "f").supply.load - 160.24) < 0.001);
});
test("manual cockpit routes override proposals including disconnected outputs", () => {
  const b = roadLab(),
    board = layout(b);
  seatOf(b).board = board;
  board[0].keys = ["q", "w"];
  assert.ok(pulse(b, layout(b), ["q"]).motion.z > 1);
  board[0].outputs = [];
  assert.equal(pulse(b, layout(b), ["q"]).speed, 0);
});
test("seat needs headroom and its direction defines suggested forward", () => {
  const b = roadLab(),
    seat = seatOf(b);
  seat.dir = 2;
  assert.ok(pulse(b, layout(b), ["w"]).motion.z > 0);
  b.push({
    id: 0,
    m: {},
    dir: 0,
    pos: seat.pos.map((v, k) => (k === 1 ? v + 0.445 : v)),
  });
  assert.ok(blocked(b, seat));
});
