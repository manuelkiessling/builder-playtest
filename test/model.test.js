import { controller, layout } from "../src/core/cockpit.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  connected,
  fits,
  goals,
  shopping,
  stats,
  step,
} from "../src/core/model.js";
import { initialBuild } from "../src/core/workshop.js";
const frame = [
  { id: 0, pos: [-1, 0, 0] },
  { id: 1, pos: [0, 0, 0] },
  { id: 0, pos: [1, 0, 0] },
];
const pair = (id, dir) => [
  ...(id === 2 ? initialBuild().blocks : frame),
  ...[-2, 2].map((x) => ({ id, dir, pos: [x, 0, 0] })),
];
function simulate(blocks, signals) {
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
  for (let i = 0; i < 300; i++) step(blocks, s, 1 / 60, signals);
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
  assert.deepEqual(
    shopping(goals[0], initialBuild().blocks, [1, 0, 0]).deficit,
    [2, 3, 4],
  );
  assert.deepEqual(shopping(goals[0], pair(2, 0), [0, 0, 0]).missing, [6]);
});
test("Forces depend on direction, contact, balance and power", () => {
  assert.ok(simulate(pair(2, 0)).range >= 12);
  assert.ok(simulate(pair(5, 4)).height >= 6);
  assert.equal(simulate(pair(5, 5)).height, 0);
  let wheels = pair(2, 0);
  wheels.at(-1).dir = 2;
  assert.ok(simulate(wheels).range > 12);
  assert.ok(Math.abs(simulate(wheels).angle) < 1e-9);
  assert.equal(stats(pair(3, 4)).rate, 0.8);
  assert.equal(simulate(pair(2, 0).filter((b) => b.id !== 1)).range, 0);
});
test("A covered rotor draws electricity but produces no lift", () => {
  const blocks = [
    ...frame,
    { id: 5, dir: 4, pos: [-2, 0, 0] },
    { id: 0, pos: [-2, 1, 0] },
  ];
  assert.equal(simulate(blocks).height, 0);
  assert.equal(stats(blocks).load, 4);
  blocks.pop();
  assert.ok(simulate(blocks).height >= 6);
});
test("two rotors lift an 18 kg build on one battery in both modes", () => {
  const blocks = [
    ...pair(5, 4),
    { id: 6, pos: [0, 1, 0], dir: 0 },
    ...[-1, 1].flatMap((z) =>
      [-2, -1, 0, 1, 2].map((x) => ({ id: 0, pos: [x, 0, z] })),
    ),
    { id: 0, pos: [0, 0, 2] },
  ];
  assert.equal(stats(blocks).mass, 18);
  assert.equal(stats(blocks).load, 8);
  assert.ok(simulate(blocks).height >= 6);
  const controls = controller(layout(blocks), blocks);
  assert.equal(simulate(blocks, controls.advance(0.1)).height, 0);
  controls.key(" ", true);
  assert.ok(simulate(blocks, controls.advance(0.1)).height >= 6);
});
test("Enough light can come from independent arrangements", () => {
  let lights = pair(4, 0);
  lights.push({ id: 4, pos: [0, 1, 0], dir: 4 });
  assert.equal(simulate(lights).light, 3);
});
