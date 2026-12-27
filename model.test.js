import { test } from "node:test";
import assert from "node:assert/strict";
import { connected, fits, goals, shopping, stats, step } from "./model.js";
const frame = [
  { id: 0, pos: [-1, 0, 0] },
  { id: 1, pos: [0, 0, 0] },
  { id: 0, pos: [1, 0, 0] },
];
const pair = (id, dir) => [
  ...frame,
  ...[-2, 2].map((x) => ({ id, dir, pos: [x, 0, 0] })),
];
function simulate(blocks) {
  let s = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    range: 0,
    height: 0,
    light: 0,
    angle: 0,
    t: 0,
  };
  for (let i = 0; i < 300; i++) step(blocks, s, 1 / 60);
  return s;
}
test("Placement requires contact and clearance", () => {
  assert.ok(fits(frame, [1, 1, 0]));
  for (let pos of [
    [0, 0, 0],
    [0, -1, 0],
    [2, 1, 0],
  ])
    assert.ok(!fits(frame, pos));
  assert.ok(!connected([frame[0], frame[2]]));
});
test("Costs reflect inventory and installed modules", () => {
  assert.deepEqual(shopping(goals[0], frame, [1, 0, 0]).deficit, [1, 2, 4]);
  assert.deepEqual(shopping(goals[0], pair(2, 0), [0, 0, 0]).missing, []);
});
test("Forces depend on direction, contact, balance and power", () => {
  assert.ok(simulate(pair(2, 0)).range >= 12);
  assert.ok(simulate(pair(5, 4)).height >= 6);
  assert.equal(simulate(pair(5, 5)).height, 0);
  let wheels = pair(2, 0);
  wheels.at(-1).dir = 2;
  assert.equal(simulate(wheels).range, 0);
  assert.ok(Math.abs(simulate(wheels).angle) > 1);
  assert.equal(stats(pair(3, 4)).rate, 0.8);
  assert.equal(simulate(pair(2, 0).filter((b) => b.id !== 1)).range, 0);
});
test("A covered rotor draws electricity but produces no lift", () => {
  const blocks = pair(5, 4);
  blocks.push({ id: 0, pos: [-2, 1, 0] });
  assert.equal(simulate(blocks).height, 0);
  assert.equal(stats(blocks).load, 8);
});
test("Enough light can come from independent arrangements", () => {
  let lights = pair(4, 0);
  lights.push({ id: 4, pos: [0, 1, 0], dir: 4 });
  assert.equal(simulate(lights).light, 3);
});
