import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createWorkshop,
  sockets,
  initialBuild,
  quickTest,
  createField,
  loan,
  seatOf,
  layout,
  launchIssue,
} from "../src/core/index.js";
import { coastMap } from "../src/world/coast.js";

test("workshop commands are atomic, inventory and undo survive a change of client", () => {
  const shop = createWorkshop();
  const stock = shop.snapshot().stock;
  stock[0] = 100;
  assert.deepEqual(shop.snapshot(), initialBuild());
  assert.equal(shop.remove(1), false);
  assert.equal(shop.place({ id: 2, pos: [0, 0, 0] }), "socket");
  assert.equal(shop.place({ id: 2, pos: [2, 0, 0] }), "stock");
  assert.equal(shop.canUndo, false);
  for (const i of [0, 1, 2, 2]) shop.collect(i);
  const before = shop.snapshot();
  assert.ok(sockets(before.blocks).some(([x]) => x === 2));
  for (const x of [-2, 2])
    assert.equal(shop.place({ id: 2, pos: [x, 0, 0] }), null);
  const built = shop.snapshot();
  assert.deepEqual(built.stock, [2, 1, 2]);
  shop.rotate(3);
  assert.equal(shop.snapshot().blocks[3].dir, 1);
  shop.undo();
  assert.deepEqual(shop.snapshot(), built);
  const trial = quickTest(built.blocks, built.goal);
  let frame;
  for (let i = 0; i < 320 && !frame?.done; i++) frame = trial.advance(1 / 60);
  assert.ok(frame.done && frame.win && frame.range >= 12);
  assert.deepEqual(shop.snapshot(), built);
  shop.remove(4);
  shop.remove(3);
  assert.deepEqual(shop.snapshot(), before);
});

test("saved cockpit follows a moved module and rejects a stale draft", () => {
  const shop = createWorkshop({ ...initialBuild(), blocks: loan() });
  const draft = shop.snapshot().blocks;
  seatOf(draft).board = layout(draft);
  const uid = draft[6].uid;
  assert.ok(shop.saveCockpit(draft));
  assert.equal(shop.place({ id: 4, pos: [1, 0, 1], moving: 6 }), null);
  assert.equal(shop.saveCockpit(draft), false);
  const copy = createWorkshop(
    JSON.parse(JSON.stringify(shop.snapshot())),
  ).snapshot();
  assert.equal(copy.blocks[6].uid, uid);
  assert.ok(
    layout(copy.blocks).some((c) => c.outputs.some((o) => o.to === uid)),
  );
  assert.equal(shop.place({ id: 6, pos: [0, 2, 0] }), "seat");
  assert.equal(shop.place({ id: 0, pos: [0, 2, 0] }), null);
  assert.equal(launchIssue(shop.snapshot().blocks), "noHeadroom");
  assert.throws(
    () => createField(shop.snapshot().blocks, coastMap),
    /noHeadroom/,
  );
});

test("walking, salvage, driving, impact and recovery only need map data", () => {
  const map = {
    ...coastMap,
    height: () => 0,
    stations: [{ terminalX: 0, z: -5, resource: 1 }],
    obstacles: [{ x: 0, z: 6, r: 1, top: 4 }],
  };
  const game = createField(loan(), map);
  assert.equal(game.snapshot().action, "enter");
  for (let i = 0; i < 5; i++) game.advance(0.09, { forward: -1 });
  assert.deepEqual(game.interact(), { type: "collect", resource: 1 });
  assert.equal(game.snapshot().station, undefined);
  game.recover();
  assert.equal(game.snapshot().visited, 1);
  assert.equal(game.interact().type, "enter");
  game.controls.key("w", true);
  let frame = game.advance(0.09);
  for (let i = 0; i < 100 && !frame.collision; i++) {
    if (frame.speed > 2) assert.equal(game.interact(), null);
    frame = game.advance(0.09);
  }
  assert.equal(frame.collision, true);
  // Impact stops one substep. Held input may add speed in the remaining substeps.
  assert.ok(frame.speed < 0.5);
  for (let i = 0; i < 30; i++) frame = game.advance(0.09);
  assert.equal(frame.collision, true);
  assert.ok(frame.motion.z < 4);
  assert.equal(game.interact().type, "exit");
  assert.equal(game.advance(0.01).supply.load, 0);
});

test("a held analog input is independent of pointer coordinates and mesh objects", () => {
  const game = createField(loan(), coastMap);
  game.interact();
  const c = game.board[0];
  assert.ok(game.controls.grab(c));
  assert.equal(game.controls.grab(c), false);
  game.controls.set(c, 0, 0.5);
  assert.equal(game.advance(0.05).supply.load, 3);
  game.controls.release(c);
  for (let i = 0; i < 4; i++) game.advance(0.05);
  assert.equal(game.controls.value(c).y, 0);
});
