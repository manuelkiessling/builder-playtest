import test from "node:test";
import assert from "node:assert/strict";
import {
  precisionBlank,
  roadLab,
  airLab,
  createWorkshop,
  mechanisms,
  guidePoints,
  kitDraft,
  branchRoot,
  scopeKeys,
  importGrid,
  initialBuild,
  railStops,
  layout,
  testBench,
  pulse,
} from "../src/core/index.js";
import { workspaceId, labs } from "../src/web/mechanics.js";
import { focusStack } from "../src/web/scope.js";
const empty = () => ({
  blocks: precisionBlank(),
  goal: 3,
  stock: [40, 40, 40],
  won: [],
});
test("all entry points share metric parts, existing URLs resolve to the three slots", () => {
  for (const [alias, id] of [
    ["antrieb", "road"],
    ["fahrwerk", "road"],
    ["flug", "air"],
    [null, "blank"],
    ["blank", "blank"],
    ["toString", "blank"],
  ])
    assert.equal(workspaceId(alias), id);
  assert.equal(Object.keys(labs).length, 3);
  for (const lab of Object.values(labs))
    assert.ok(lab.build().every((b) => b.m));
});
test("kit preview, stock and history use the same transaction, producing ordinary functional parts", () => {
  const shop = createWorkshop(empty());
  for (const key of ["steering", "drive", "station"]) {
    const before = shop.snapshot(),
      draft = kitDraft(before, 0, key);
    assert.deepEqual(shop.snapshot(), before);
    assert.equal(shop.assemble(0, key), null);
    assert.deepEqual(shop.snapshot().blocks, draft.blocks);
    assert.deepEqual(shop.snapshot().stock, draft.stock);
    assert.ok(shop.undo());
    assert.deepEqual(shop.snapshot(), before);
    assert.ok(shop.redo());
  }
  const after = shop.snapshot();
  assert.equal(after.blocks.length, 24);
  const rig = mechanisms(after.blocks);
  assert.equal(rig.nodes.filter((n) => n.driven).length, 2);
  assert.equal(rig.nodes.filter((n) => n.knuckle != null).length, 2);
  assert.equal(shop.assemble(0, "drive"), "collision");
  assert.deepEqual(shop.snapshot(), after);
  const bench = testBench(after.blocks, layout(after.blocks));
  bench.input.key("w", true);
  let f;
  for (let i = 0; i < 120; i++) f = bench.advance(1 / 60);
  assert.ok(f.speed > 5);
  const poor = createWorkshop({ ...empty(), stock: [1, 1, 1] });
  assert.equal(poor.assemble(0, "drive"), "stock");
  assert.equal(poor.canUndo, false);
});
test("only aligned wheel sockets and matching flap hinges are offered", () => {
  const b = precisionBlank(),
    shop = createWorkshop(empty());
  const pick = (selected, dir = 0) =>
    guidePoints(b, { selected, dir }, 0).map((p) => p.face);
  assert.deepEqual(pick(2), [1, 3]);
  assert.deepEqual(pick(2, 1), [0, 2]);
  assert.deepEqual(pick(11), []);
  assert.deepEqual(pick(6), [4]);
  assert.equal(
    shop.place({ id: 2, dir: 0, pos: { parent: 1, face: 4 } }),
    "interface",
  );
  assert.equal(shop.canUndo, false);
  assert.equal(shop.assemble(0, "surfaces"), null);
  assert.equal(
    mechanisms(shop.snapshot().blocks).nodes.filter((n) => n.hinge != null)
      .length,
    2,
  );
});
test("a wheel can be picked directly to splice in a brake, retaining identity", () => {
  const shop = createWorkshop(empty());
  shop.place({ id: 8, pos: { parent: 1, face: 1 } });
  shop.place({ id: 2, pos: { parent: 2, face: 1 } });
  const before = shop.snapshot(),
    targets = guidePoints(before.blocks, { selected: 16, dir: 0 }, 2);
  assert.equal(targets.length, 1);
  assert.ok(targets[0].inserted);
  assert.equal(shop.place({ id: 16, pos: targets[0] }), null);
  assert.equal(shop.snapshot().blocks[2].m.parent, 4);
  shop.undo();
  assert.deepEqual(shop.snapshot(), before);
});
test("focus is reversible and follows the mounting tree independently of array order", () => {
  const b = roadLab(),
    state = structuredClone(b),
    stack = focusStack();
  assert.equal(stack.read(b).keys, null);
  stack.open(b, 7);
  const group = stack.read(b);
  assert.equal(group.keys.size, 5);
  assert.equal(group.branch, 7);
  const reversed = [...b].reverse();
  assert.equal(branchRoot(reversed, b.length - 8), 7);
  stack.open(b, 7);
  assert.equal(stack.read(b).keys.size, 3);
  stack.back();
  assert.deepEqual(stack.read(b), group);
  stack.back();
  assert.equal(stack.read(b).keys, null);
  assert.deepEqual(b, state);
  const air = airLab();
  assert.equal(scopeKeys(air, branchRoot(air, 4)).size, 2);
});
test("rail stops retain the original value and legacy import never rewrites its source", () => {
  const b = airLab(),
    stops = railStops(b[0], b[4], 2);
  assert.ok(stops.includes(0) && stops.includes(-0.19));
  const old = initialBuild(),
    before = structuredClone(old);
  assert.ok(importGrid(old).blocks.every((b) => b.m));
  assert.deepEqual(old, before);
  old.blocks[1].pos = [8, 0, 9];
  assert.equal(importGrid(old), undefined);
});
test("control checks wait for the assembled wings to lift off", () => {
  const b = airLab(),
    frame = pulse(b, layout(b), ["arrowdown"], {
      preload: ["w"],
      takeoff: true,
      seconds: 24,
    });
  assert.ok(frame.airborneAt > 360 && frame.airborneAt < 1440);
  assert.ok(frame.motion.pitch > 0.1);
});
