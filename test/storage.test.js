import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSlot, buildKey } from "../src/web/storage.js";

function storage(t) {
  const descriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    "localStorage",
  );
  const values = new Map();
  const fake = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  };
  Object.defineProperty(globalThis, "localStorage", {
    configurable: true,
    value: fake,
  });
  t.after(() => {
    if (descriptor)
      Object.defineProperty(globalThis, "localStorage", descriptor);
    else delete globalThis.localStorage;
  });
  return fake;
}

const template = { blocks: [{ id: 1 }], stock: [40, 40, 40], goal: 3, won: [] };
const custom = {
  blocks: [{ id: 2, board: [{ key: "f" }] }],
  stock: [0, 1, 2],
  goal: 1,
  won: [1],
};
const open = (slot = "road", revision = 3) =>
  buildSlot(buildKey(slot, revision), template);

test("one backup per blueprint revision survives editing and reloading without entering the workshop", (t) => {
  storage(t);
  const slot = open();
  assert.deepEqual(slot.initial, template);
  slot.save(custom);
  assert.ok(slot.replace(custom, template));
  const edited = { ...template, goal: 0 };
  slot.save(edited);
  const reload = open();
  assert.deepEqual(reload.initial, edited);
  assert.deepEqual(reload.previous, custom);
  assert.ok(reload.replace(reload.initial, reload.previous));
  assert.deepEqual(open().initial, custom);
  assert.deepEqual(open().previous, edited);
  for (const other of [open("trail"), open("road", 4)]) {
    assert.deepEqual(other.initial, template);
    assert.equal(other.previous, undefined);
  }
});

test("a failed backup preserves both stored versions", (t) => {
  const fake = storage(t);
  const slot = open();
  slot.replace(custom, template);
  fake.setItem = () => {
    throw new Error("Quota exceeded");
  };
  assert.equal(slot.replace(template, custom), false);
  assert.deepEqual(slot.previous, custom);
  assert.deepEqual(open().previous, custom);
  assert.deepEqual(open().initial, template);
});
