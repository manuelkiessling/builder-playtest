import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createWorkshop,
  initialBuild,
  createField,
  roadLab,
  seatOf,
  layout,
} from "../src/core/index.js";
import { coastMap } from "../src/world/coast.js";

test("workshop commands are atomic, inventory and undo survive a change of client", () => {
  const shop = createWorkshop();
  const stock = shop.snapshot().stock;
  stock[0] = 100;
  assert.deepEqual(shop.snapshot(), initialBuild());
  assert.equal(shop.remove(1), false);
  assert.equal(shop.place({ id: 2, pos: {} }), "socket");
  assert.equal(shop.canUndo, false);
  shop.collect(1);
  const before = shop.snapshot();
  assert.equal(shop.place({ id: 2, pos: { parent: 1, face: 1 } }), null);
  assert.deepEqual(shop.snapshot().stock, [39, 42, 38]);
  const built = shop.snapshot();
  shop.rotate(1);
  assert.equal(shop.snapshot().blocks[1].dir, 1);
  shop.undo();
  assert.deepEqual(shop.snapshot(), built);
  shop.remove(1);
  assert.deepEqual(shop.snapshot(), before);
});
test("saved cockpit follows a moved module and rejects a stale draft", () => {
  const shop = createWorkshop(initialBuild(roadLab())),
    draft = shop.snapshot().blocks;
  seatOf(draft).board = layout(draft);
  const lamp = draft.findIndex((b) => b.id === 4),
    uid = draft[lamp].uid;
  assert.ok(shop.saveCockpit(draft));
  assert.equal(
    shop.place({ id: 4, pos: { parent: 1, face: 1 }, moving: lamp }),
    null,
  );
  assert.equal(shop.saveCockpit(draft), false);
  const copy = createWorkshop(
    JSON.parse(JSON.stringify(shop.snapshot())),
  ).snapshot();
  assert.equal(copy.blocks[lamp].uid, uid);
  assert.ok(
    layout(copy.blocks).some((c) => c.outputs.some((o) => o.to === uid)),
  );
  assert.equal(shop.place({ id: 6, pos: { parent: 1, face: 4 } }), "seat");
});
test("walking, salvage, driving, impact and recovery only need map data", () => {
  const map = {
    ...coastMap,
    height: () => 0,
    stations: [{ terminalX: -1.8, z: -4, resource: 1 }],
    obstacles: [{ x: 0, z: 6, r: 1, top: 4 }],
  };
  const game = createField(roadLab(), map);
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
  assert.equal(frame.speed, 0);
  for (let i = 0; i < 30; i++) frame = game.advance(0.09);
  assert.equal(frame.collision, true);
  assert.ok(frame.motion.z < 4);
  assert.equal(game.interact().type, "exit");
  assert.equal(game.advance(0.01).supply.load, 0);
});

test("a held analog input is independent of pointer coordinates and mesh objects", () => {
  const game = createField(roadLab(), coastMap);
  game.interact();
  const c = game.board[0];
  assert.ok(game.controls.grab(c));
  assert.equal(game.controls.grab(c), false);
  game.controls.set(c, 0, 0.5);
  assert.equal(game.advance(0.05).supply.load, 80);
  game.controls.release(c);
  for (let i = 0; i < 4; i++) game.advance(0.05);
  assert.equal(game.controls.value(c).y, 0);
});
