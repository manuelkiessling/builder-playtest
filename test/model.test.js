import { test } from "node:test";
import assert from "node:assert/strict";
import {
  initialBuild,
  createWorkshop,
  shopping,
  goals,
  roadLab,
  stats,
  step,
  motion,
  mechanisms,
} from "../src/core/index.js";
test("Shopping accounts for installed modules and available stock", () => {
  assert.deepEqual(
    shopping(goals[0], initialBuild().blocks, [1, 0, 0]).deficit,
    [6, 6, 5],
  );
  assert.deepEqual(shopping(goals[0], roadLab(), [0, 0, 0]).missing, []);
});
function lift(dir, cover = false, power = 170) {
  const shop = createWorkshop();
  shop.tune(0, { power });
  for (const face of [1, 3])
    assert.equal(shop.place({ id: 5, dir, pos: { parent: 1, face } }), null);
  if (cover)
    for (const parent of [2, 3])
      assert.equal(shop.place({ id: 17, pos: { parent, face: 4 } }), null);
  const b = shop.snapshot().blocks;
  if (cover)
    for (const fan of b.filter((p) => p.id === 5))
      b.push({
        id: 0,
        dir: 0,
        m: {},
        pos: fan.pos.map((v, k) => (k === 1 ? v + 0.24 : v)),
      });
  const rig = mechanisms(b),
    s = motion();
  for (let i = 0; i < 120; i++) step(b, s, 1 / 120, undefined, rig);
  return { ...stats(b), ...s };
}
test("Rotors lift according to orientation, payload and bus capacity", () => {
  assert.ok(lift(4).height > 1);
  assert.equal(lift(5).height, 0);
  assert.equal(lift(4, false, 25).height, 0);
});
test("Obstructed rotors still draw power", () => {
  const s = lift(4, true);
  assert.equal(s.height, 0);
  assert.equal(s.load, 152);
});
