import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createWorkshop,
  initialBuild,
  roadLab,
  seatOf,
  layout,
} from "../src/core/index.js";
import { construction } from "../src/web/construction.js";
import { commands, keyCommand } from "../src/web/commands.js";
import { press, detents } from "../src/web/pointer.js";

function fixture() {
  const start = { ...initialBuild(), blocks: roadLab(), stock: [15, 15, 15] };
  seatOf(start.blocks).board = layout(start.blocks);
  const shop = createWorkshop(start);
  return { start, shop, build: construction(shop) };
}
test("a move is provisional and preserves identity, stock and connections across undo and redo", () => {
  const { start, shop, build } = fixture();
  assert.equal(build.move(0), "support");
  assert.equal(build.hand.moving, -1);
  const lamp = start.blocks.findIndex((b) => b.id === 4);
  build.move(lamp);
  build.turn(-1, -1);
  build.turn(-1, -1);
  build.turn(-1, -1);
  assert.equal(build.hand.dir, 3);
  assert.equal(build.drop({}), "socket");
  assert.deepEqual(shop.snapshot(), start);
  assert.equal(shop.canUndo, false);
  const pos = { parent: 1, face: 1 };
  assert.equal(build.preview(start, pos), "blocked");
  assert.equal(build.drop(pos), "interface");
  build.turn(-1, 1);
  build.turn(-1, 1);
  assert.equal(build.drop(pos), undefined);
  const end = shop.snapshot();
  assert.equal(end.blocks[lamp].uid, start.blocks[lamp].uid);
  assert.equal(end.blocks[lamp].dir, 5);
  assert.deepEqual(end.stock, start.stock);
  assert.deepEqual(seatOf(end.blocks).board, seatOf(start.blocks).board);
  assert.ok(shop.undo());
  assert.deepEqual(shop.snapshot(), start);
  assert.ok(!shop.undo());
  assert.ok(shop.redo());
  assert.deepEqual(shop.snapshot(), end);
  shop.undo();
  assert.equal(shop.remove(0), false);
  assert.ok(shop.canRedo);
  build.turn(lamp);
  assert.ok(!shop.canRedo);
});
test("copy and repeat create paid instances, never duplicate seat or wiring IDs", () => {
  const { build, shop, start } = fixture();
  assert.equal(build.copy(5), "seat");
  assert.equal(shop.tune(0, { width: 0.6 }), null);
  build.copy(10);
  build.turn(-1, -1);
  assert.equal(build.drop({ parent: 1, face: 5 }, true), "interface");
  build.turn(-1, -1);
  for (const face of [1, 3])
    assert.equal(build.drop({ parent: 1, face }, face === 1), undefined);
  assert.equal(build.hand.selected, -1);
  const end = shop.snapshot();
  assert.deepEqual(end.stock, [13, 13, 11]);
  assert.ok(end.blocks.slice(-2).every((b) => b.dir === 2 && !b.uid));
  assert.deepEqual(seatOf(end.blocks).board, seatOf(start.blocks).board);
});
test("unaffordable or blocked preview has no side effects", () => {
  const shop = createWorkshop({ ...initialBuild(), stock: [0, 0, 0] }),
    build = construction(shop);
  build.take(5);
  const pos = { parent: 1, face: 5 };
  assert.equal(build.preview(shop.snapshot(), pos), "stock");
  assert.equal(build.drop(pos), "stock");
  assert.equal(shop.canUndo, false);
  for (const i of [0, 1, 2]) shop.collect(i);
  assert.equal(build.preview(shop.snapshot(), pos), "blocked");
  assert.equal(shop.snapshot().blocks.length, 1);
});
test("world rewards and completion survive replay of workshop edits", () => {
  const { shop } = fixture();
  shop.rotate(10);
  shop.undo();
  shop.reward(0);
  shop.choose(1);
  assert.equal(shop.checkGoal({ height: 5 }), false);
  assert.equal(shop.checkGoal({ height: 6 }), true);
  assert.equal(shop.checkGoal({ height: 7 }), false);
  shop.redo();
  assert.equal(shop.snapshot().stock[0], 21);
  assert.deepEqual(shop.snapshot().won, [1]);
  shop.undo();
  assert.equal(shop.snapshot().stock[0], 21);
});
test("shortcuts have explicit scopes, skip native modifiers and share button actions", () => {
  assert.deepEqual(keyCommand("workshop", { key: "R", shiftKey: true }), [
    "reverse",
  ]);
  assert.deepEqual(keyCommand("workshop", { key: "7" }), ["palette", 6]);
  assert.equal(keyCommand("cockpit", { key: "r" }), undefined);
  assert.equal(keyCommand("field", { key: "1" }), undefined);
  assert.equal(keyCommand("workshop", { key: "r", ctrlKey: true }), undefined);
  assert.equal(keyCommand("workshop", { key: "r", altKey: true }), undefined);
  assert.deepEqual(
    keyCommand("cockpit", { key: "Z", shiftKey: true, metaKey: true }),
    ["redo"],
  );
  const log = [],
    el = {},
    bus = commands("workshop", { move: (i) => log.push(i) });
  bus.bind(el, "move", 7);
  el.onclick();
  bus.key({ key: "g", preventDefault() {} }, 7);
  assert.deepEqual(log, [7, 7]);
});
test("returning the pointer to its origin after dragging never counts as tapping", () => {
  const e = { pointerId: 8, clientX: 10, clientY: 20, pointerType: "touch" };
  const drag = press(e);
  assert.equal(drag.update({ ...e, clientX: 16 }), false);
  assert.equal(drag.update({ ...e, pointerId: 10, clientX: 90 }), false);
  assert.ok(drag.update({ ...e, clientX: 25 }));
  assert.ok(drag.update(e));
  const steps = detents();
  assert.equal(steps({ deltaY: 32, timeStamp: 50 }), 0);
  assert.equal(steps({ deltaY: 32, timeStamp: 80 }), 1);
  assert.equal(steps({ deltaY: -300, timeStamp: 115 }), -1);
});
