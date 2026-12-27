import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createWorkshop,
  initialBuild,
  loan,
  seatOf,
  layout,
} from "../src/core/index.js";
import { construction } from "../src/web/construction.js";
import { commands, keyCommand } from "../src/web/commands.js";
import { press, detents } from "../src/web/pointer.js";

function fixture() {
  const start = { ...initialBuild(), blocks: loan(), stock: [15, 15, 15] };
  seatOf(start.blocks).board = layout(start.blocks);
  const shop = createWorkshop(start);
  return { start, shop, build: construction(shop) };
}
test("a move is provisional and preserves identity, stock and connections across undo and redo", () => {
  const { start, shop, build } = fixture();
  assert.equal(build.move(0), "support");
  assert.equal(build.hand.moving, -1);
  build.move(4);
  build.turn(5, -1);
  assert.equal(build.hand.dir, 3);
  assert.equal(build.drop([0, 0, 0]), "socket");
  assert.deepEqual(shop.snapshot(), start);
  assert.equal(shop.canUndo, false);
  assert.equal(build.preview(start, [1, 1, 0]), "airborne");
  build.drop([1, 1, 0]);
  const end = shop.snapshot();
  assert.deepEqual(end.blocks[4], {
    ...start.blocks[4],
    pos: [1, 1, 0],
    dir: 3,
  });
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
  build.turn(4);
  assert.ok(!shop.canRedo);
});
test("copy and repeat create paid instances, never duplicate seat or wiring IDs", () => {
  const { build, shop, start } = fixture();
  assert.equal(build.copy(1), "seat");
  build.copy(4);
  build.turn(-1, -1);
  assert.equal(build.drop([3, 0, -1], true), undefined);
  assert.equal(build.hand.selected, 2);
  build.drop([-3, 0, -1]);
  assert.equal(build.hand.selected, -1);
  const end = shop.snapshot();
  assert.deepEqual(end.stock, [13, 13, 11]);
  assert.ok(end.blocks.slice(-2).every((b) => b.dir === 3 && !b.uid));
  assert.deepEqual(seatOf(end.blocks).board, seatOf(start.blocks).board);
});
test("unaffordable or blocked preview has no side effects", () => {
  const shop = createWorkshop(),
    build = construction(shop);
  build.take(5);
  assert.equal(build.preview(shop.snapshot(), [1, 1, 0]), "stock");
  assert.equal(build.drop([1, 1, 0]), "stock");
  assert.equal(shop.canUndo, false);
  for (const i of [0, 1, 2]) shop.collect(i);
  build.turn(-1);
  assert.equal(build.preview(shop.snapshot(), [1, 1, 0]), "blocked");
  build.idle();
  assert.equal(shop.snapshot().blocks.length, 4);
});
test("world rewards and completion survive replay of workshop edits", () => {
  const { shop } = fixture();
  shop.rotate(4);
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
