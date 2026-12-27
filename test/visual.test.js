import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { catalog } from "../src/three/yard/props.js";
import { measure } from "../tools/visual-metrics.mjs";
import { machineView, skins } from "../src/three/index.js";
import { outputs } from "../src/core/index.js";
import { Group, Scene, Vector3 } from "three";

test("each bundled GLB is self contained, licensed and listed by the loader", () => {
  const dir = new URL("../public/yard/", import.meta.url);
  const files = readdirSync(dir).filter((n) => n.endsWith(".glb"));
  assert.deepEqual(files.sort(), catalog.map((n) => n + ".glb").sort());
  const credits = readFileSync(
    new URL("../ASSETS.md", import.meta.url),
    "utf8",
  );
  for (const f of files) {
    const bytes = readFileSync(new URL(f, dir));
    assert.equal(bytes.toString("utf8", 0, 4), "glTF");
    assert.equal(bytes.readUInt32LE(8), bytes.length);
    const data = JSON.parse(
      bytes.toString("utf8", 20, 20 + bytes.readUInt32LE(12)),
    );
    assert.ok(data.meshes.length > 0);
    for (const item of [...data.buffers, ...data.images])
      assert.ok(!item.uri, f);
    assert.ok(credits.includes("polyhaven.com/a/" + f.slice(0, -4) + ")"), f);
  }
});

test("pixel diagnostics identify flat, black and blown-out frames", () => {
  const pixels = (a, b) =>
    measure({ width: 2, height: 1, data: [a, a, a, 255, b, b, b, 255] });
  assert.equal(pixels(30, 30).range, 0);
  assert.equal(pixels(0, 255).range, 255);
  assert.equal(pixels(0, 255).blackPercent, 50);
  assert.equal(pixels(0, 255).whitePercent, 50);
});

test("brackets face the adjacent cell independent of wheel orientation", () => {
  for (let dir = 0; dir < 4; dir++) {
    const blocks = [
      { id: 2, dir, pos: [0, 0, 0] },
      { id: 0, pos: [1, 0, 0] },
    ];
    const model = machineView(
      new Group(),
      blocks,
      "build",
      outputs(blocks),
      skins.yard,
    );
    const bracket = model.node(0).getObjectByName("bracket");
    bracket.updateWorldMatrix(true, false);
    const axis = new Vector3(0, 1, 0).transformDirection(bracket.matrixWorld);
    assert.ok(axis.distanceTo(new Vector3(1, 0, 0)) < 1e-8);
    model.dispose();
  }
});

test("the workshop and avatar also build without downloaded assets", () => {
  const scene = new Scene();
  skins.yard.setup(scene);
  skins.yard.landscape(scene);
  assert.ok(scene.children.length > 2);
  const actor = skins.yard.character();
  actor.pose(true, 0);
  actor.pose(false, 0.3);
  assert.ok(actor.root.children.length > 0);
});

test("the lighting rig places the HDR solar disk on the direct light axis", async () => {
  const { aim } = await import("../src/three/yard/daylight.js");
  const { DirectionalLight, Euler } = await import("three");
  const scene = new Scene();
  for (const dir of [new Vector3(-19, 9, -12), skins.yard.sunOffset]) {
    const sun = new DirectionalLight();
    aim(scene, sun, dir);
    assert.ok(scene.environmentRotation.equals(scene.backgroundRotation));
    const { x, y, z } = scene.environmentRotation;
    const probe = sun.position
      .clone()
      .normalize()
      .applyEuler(new Euler(-x, -y, -z));
    assert.ok(
      probe.distanceTo(new Vector3(0.80981, 0.03987, 0.58533)) < 0.0001,
    );
  }
});
