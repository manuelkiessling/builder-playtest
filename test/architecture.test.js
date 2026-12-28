import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { Group } from "three";
import {
  createField,
  roadLab,
  motion,
  step,
  outputs,
} from "../src/core/index.js";
import { coastMap } from "../src/world/coast.js";
import { machineView, skins } from "../src/three/index.js";

test("core and map data have no external, renderer or browser dependencies", () => {
  for (const layer of ["core", "world"]) {
    const dir = new URL("../src/" + layer + "/", import.meta.url);
    for (const name of readdirSync(dir, { recursive: true }).filter((n) =>
      n.endsWith(".js"),
    )) {
      const file = new URL(name, dir);
      const source = readFileSync(file, "utf8");
      for (const [, path] of source.matchAll(
        /(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g,
      )) {
        assert.ok(
          path.startsWith(".") && new URL(path, file).href.startsWith(dir.href),
          name + " imports " + path,
        );
      }
      assert.doesNotMatch(
        source,
        /\b(document|window|localStorage|AudioContext|requestAnimationFrame|WebGLRenderer|THREE|HTMLElement)\b/,
        name,
      );
    }
  }
});

function drive(pickSkin) {
  const blocks = roadLab();
  const game = createField(blocks, coastMap);
  const { controls } = game;
  game.interact();
  controls.key("w", true);
  controls.key("f", true);
  const original = structuredClone(blocks);
  let view, skin;
  const results = [];
  for (let i = 0; i < 180; i++) {
    if (i === 60) controls.key("d", true);
    if (i === 78) controls.key("d", false);
    if (i === 122) controls.key("w", false);
    const frame = game.advance(1 / 60);
    const next = pickSkin(i);
    if (next !== skin) {
      view?.dispose();
      skin = next;
      view = machineView(new Group(), blocks, "field", frame.supply, skin);
    }
    const before = structuredClone(frame);
    view?.present(frame.motion, frame.supply, 1 / 60, frame.ground);
    assert.deepEqual(frame, before);
    results.push(frame);
  }
  view?.dispose();
  assert.deepEqual(blocks, original);
  assert.ok(results[59].speed > 2);
  assert.ok(Math.abs(results[59].supply.load - 160.24) < 1e-6);
  assert.equal(results.at(-1).supply.load, 0.24);
  return results;
}

test("180 driving frames match headless playback with each skin and live replacements", () => {
  const reference = drive(() => undefined);
  for (const skin of Object.values(skins))
    assert.deepEqual(
      drive(() => skin),
      reference,
    );
  assert.deepEqual(
    drive((i) => (i < 48 || i > 99 ? skins.yard : skins.bay)),
    reference,
  );
});

test("both sets of animated assets consume the same test frames and release their nodes", () => {
  const blocks = [
    ...roadLab(),
    { id: 5, m: {}, pos: [1, 1, 0], dir: 4 },
    { id: 3, m: {}, pos: [-1, 1, 0], dir: 0 },
  ];
  const s = motion();
  for (let i = 0; i < 4; i++) step(blocks, s, 0.02);
  const frame = { ...s, ...outputs(blocks, undefined, s) };
  const before = structuredClone(frame);
  const rigs = Object.values(skins).map((skin) => {
    const root = new Group();
    const machine = machineView(root, blocks, "bench", outputs(blocks), skin);
    machine.present(frame, frame, 0.08);
    assert.equal(
      root.position.y,
      frame.y + frame.offset[1] + (frame.ride || 0),
    );
    assert.ok(
      machine.node(blocks.length - 2).getObjectByName("rotor").rotation.y > 0,
    );
    assert.ok(
      machine.node(blocks.length - 1).getObjectByName("exhaust").scale.y > 0,
    );
    const beam = machine.node(blocks.length - 2).getObjectByName("rotor")
      .children.length;
    machine.dispose();
    assert.equal(root.children.length, 0);
    return beam;
  });
  assert.ok(rigs.every((n) => n > 0));
  assert.deepEqual(frame, before);
});

test("web uses the public adapters and the renderer never imports the web client", () => {
  const src = new URL("../src/", import.meta.url);
  for (const layer of ["three", "web"]) {
    const dir = new URL(layer + "/", src);
    for (const name of readdirSync(dir, { recursive: true }).filter((n) =>
      n.endsWith(".js"),
    )) {
      const file = new URL(name, dir);
      const source = readFileSync(file, "utf8");
      for (const [, path] of source.matchAll(
        /(?:\bfrom\s*|\bimport\s*\(?\s*)["']([^"']+)["']/g,
      )) {
        if (!path.startsWith(".")) {
          if (layer === "web")
            assert.doesNotMatch(path, /^(?:three(?:\/|$)|n8ao|postprocessing)/);
          continue;
        }
        const target = new URL(path, file).href;
        const api = ["core/index.js"];
        if (layer === "web") api.push("three/index.js", "world/coast.js");
        assert.ok(
          target.startsWith(dir.href) ||
            api.some((p) => new URL(p, src).href === target),
          name + " imports " + path,
        );
      }
    }
  }
});
