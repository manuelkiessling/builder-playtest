import test from "node:test";
import assert from "node:assert/strict";
import { stats, step, blocked } from "../src/core/model.js";
import { loan, mixer, command, seatOf } from "../src/core/signals.js";
function run(blocks, pressed) {
  const s = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    angle: 0,
    t: 0,
    range: 0,
    height: 0,
  };
  const maps = mixer(blocks);
  const signals = new Map(blocks.map((b, i) => [b, command(maps[i], pressed)]));
  for (let i = 0; i < 60; i++) step(blocks, s, 1 / 60, signals);
  return { ...s, load: stats(blocks, signals).load };
}
test("idle seat, steering servos and light share one electrical bus", () => {
  let b = loan();
  assert.equal(run(b, {}).load, 0);
  assert.ok(run(b, { w: 1 }).z > 1);
  assert.ok(run(b, { s: 1 }).z < 0);
  assert.equal(run(b, { d: 1 }).angle, 0);
  assert.ok(run(b, { w: 1, a: 1 }).angle > 0);
  assert.ok(run(b, { w: 1, d: 1 }).angle < 0);
  assert.equal(run(b, { f: 1 }).light, 1);
  assert.equal(run(b, { w: 1, f: 1 }).load, 8);
});
test("manual assignments override proposals, including completely disconnected outputs", () => {
  let b = loan();
  for (let p of b) if (p.id === 7) p.inputs = { q: -1 };
  assert.equal(run(b, { w: 1 }).range, 0);
  assert.ok(run(b, { q: 1 }).z < 0);
  b.find((p) => p.id === 4).inputs = {};
  assert.equal(run(b, { f: 1 }).light, 0);
});
test("seat requires headroom and its direction defines suggested forward", () => {
  let b = loan();
  seatOf(b).dir = 2;
  assert.ok(run(b, { w: 1 }).z < 0);
  b.push({ id: 0, pos: [0, 2, 0], dir: 0 });
  assert.ok(blocked(b, seatOf(b)));
});
