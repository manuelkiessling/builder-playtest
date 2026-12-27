import { readFileSync, readdirSync } from "node:fs";
import { chooseTextures } from "../src/web/graphics.js";

import { test } from "node:test";
import assert from "node:assert/strict";
import { mobileDisplay } from "../src/web/resolution.js";
import { renderSize } from "../src/three/resolution.js";
test("960p default and selectable targets are independent of 4K desktop scaling and viewport rotation", () => {
  for (const viewport of [
    [3840, 2160, 1],
    [1920, 1080, 2],
    [3840, 2160, 2],
  ]) {
    assert.deepEqual(renderSize(...viewport), [1706, 960]);
    for (const [target, long] of [
      [270, 480],
      [360, 640],
      [480, 854],
      [720, 1280],
      [1080, 1920],
    ])
      assert.deepEqual(renderSize(...viewport, target), [long, target]);
  }
  assert.deepEqual(renderSize(1512, 982, 2, 480), [740, 480]);
  assert.deepEqual(renderSize(428, 746, 3, 480), [480, 836]);
  assert.deepEqual(renderSize(746, 428, 3, 480), [836, 480]);
  assert.deepEqual(renderSize(640, 360, 1), [640, 360]);
});

test("mobile detection for the initial resolution includes touch iPads, excludes Retina desktops", () => {
  const mac = {
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    maxTouchPoints: 0,
  };
  const screen = { width: 1920, height: 1080 };
  assert.equal(mobileDisplay(mac, screen), false);
  assert.equal(mobileDisplay({ ...mac, maxTouchPoints: 5 }, screen), true);
  assert.equal(
    mobileDisplay(
      { userAgent: "AppleWebKit (iPhone)", maxTouchPoints: 0 },
      screen,
    ),
    true,
  );
});

test("the loader treats memory, upload time and explicit choice independently from render resolution", () => {
  const profile = {
    mode: "auto",
    ram: 8,
    uploadMs: 2,
    maxSize: 16384,
    mobile: false,
  };
  const texture = (args) => chooseTextures({ ...profile, ...args });
  assert.equal(texture({ mobile: true }), "full");
  assert.equal(texture({ ram: 4 }), "compact");
  assert.equal(texture({ ram: undefined, mobile: true }), "compact");
  assert.equal(texture({ ram: undefined, mobile: false }), "full");
  assert.equal(texture({ uploadMs: 32 }), "compact");
  assert.equal(texture({ maxSize: 4096 }), "compact");
  assert.equal(texture({ mode: "full", mobile: true, ram: 2 }), "full");
  assert.equal(texture({ mode: "full", retry: true }), "compact");
  assert.equal(texture({ mode: "compact" }), "compact");
});

test("both sets contain the same assets and byte-identical mesh data, including fir needles", () => {
  const full = new URL("../public/yard/", import.meta.url),
    small = new URL("compact/", full);
  const files = readdirSync(full)
    .filter((file) => file !== "compact")
    .sort();
  assert.deepEqual(readdirSync(small).sort(), files);
  function geometry(path) {
    const b = readFileSync(path),
      n = b.readUInt32LE(12);
    const { nodes, meshes, accessors, bufferViews, images } = JSON.parse(
      b.toString("utf8", 20, n + 20),
    );
    assert.ok(images.every((img) => !img.uri));
    const buffers = accessors.map((a) => {
      const v = bufferViews[a.bufferView],
        start = n + 28 + (v.byteOffset ?? 0);
      return b.subarray(start, start + v.byteLength);
    });
    return { nodes, meshes, accessors, buffers };
  }
  for (const file of files.filter((x) => x.endsWith(".glb"))) {
    assert.deepEqual(
      geometry(new URL(file, small)),
      geometry(new URL(file, full)),
      file,
    );
  }
});
