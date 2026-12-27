import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { compactDisplay } from "../src/web/quality.js";
import { renderSize } from "../src/three/resolution.js";
import { compactMaterials, compactModels } from "../src/three/yard/compact.js";
import { parts } from "../src/core/index.js";
import { skinsFor, skins } from "../src/three/index.js";

test("480p is independent of 4K desktop scaling and viewport rotation", () => {
  for (const viewport of [
    [3840, 2160, 1],
    [1920, 1080, 2],
    [3840, 2160, 2],
    [1280, 720, 1],
  ]) {
    assert.deepEqual(renderSize(...viewport), [854, 480]);
  }
  assert.deepEqual(renderSize(1512, 982, 2), [740, 480]);
  assert.deepEqual(renderSize(428, 746, 3), [480, 836]);
  assert.deepEqual(renderSize(746, 428, 3), [836, 480]);
  assert.deepEqual(renderSize(640, 360, 1), [640, 360]);
});

test("phones and touch iPads select compact assets, Retina desktops retain full effects", () => {
  const mac = {
    userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
    maxTouchPoints: 0,
  };
  const screen = { width: 1920, height: 1080 };
  assert.equal(compactDisplay(mac, screen), false);
  assert.equal(compactDisplay({ ...mac, maxTouchPoints: 5 }, screen), true);
  assert.equal(
    compactDisplay(
      { userAgent: "AppleWebKit (iPhone)", maxTouchPoints: 0 },
      screen,
    ),
    true,
  );
  assert.equal(compactDisplay(mac, screen, "lite"), true);
  assert.equal(skinsFor(false).yard, skins.yard);
  assert.equal(skinsFor(true).yard.module3, skins.yard.module3);
  assert.notEqual(skinsFor(true).yard.render, skins.yard.render);
});

test("the mobile pack is complete and stays under 4 MiB", () => {
  const path = new URL("../public/yard/compact/", import.meta.url);
  const expected = [
    "sky.hdr",
    "aerial_grass_rock_diff.jpg",
    ...Object.keys(compactModels).map((n) => n + ".glb"),
    ...Object.keys(compactMaterials).flatMap((n) =>
      ["diff", "nor_gl", "arm"].map((k) => n + "_" + k + ".jpg"),
    ),
    ...parts.map((_, i) => "thumb-" + i + ".png"),
  ];
  assert.deepEqual(readdirSync(path).sort(), expected.sort());
  let bytes = 0;
  for (const file of expected) {
    const url = new URL(file, path);
    bytes += statSync(url).size;
    if (file.endsWith(".glb")) {
      const data = readFileSync(url);
      const scene = JSON.parse(
        data.toString("utf8", 20, 20 + data.readUint32LE(12)),
      );
      assert.ok(scene.images.every((img) => !img.uri));
    }
  }
  assert.ok(bytes < 4 * 1024 * 1024);
});
