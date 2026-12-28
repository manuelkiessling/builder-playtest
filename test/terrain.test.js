import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { coastMap } from "../src/world/coast.js";
import { terrain } from "../src/three/terrain.js";

test("terrain detail follows a long flight, keeping the same shared edges and releasing departing buffers", () => {
  const scene = new T.Scene();
  const { material, updateTerrain } = terrain(scene, coastMap, 0, 1, 2);
  const tiles = scene.children.filter((m) => m.material === material);
  const original = tiles.map((t) => t.geometry);
  function visit(x, z) {
    updateTerrain({ position: { x, y: 45, z } });
    const near = tiles.filter((t, i) => t.geometry !== original[i]);
    assert.ok(near.length > 0 && near.length < 20);
    const tile = near.find(
      (m) =>
        x >= m.position.x &&
        x < m.position.x + 256 &&
        z >= m.position.z &&
        z < m.position.z + 256,
    );
    assert.ok(tile);
    return tile;
  }
  const first = visit(0, 0);
  let disposed = false;
  first.geometry.addEventListener("dispose", () => (disposed = true));
  const edge = (geo) => {
    const data = geo.attributes.position;
    const points = [];
    for (let i = 0; i < data.count; i++) {
      const x = data.getX(i),
        z = data.getZ(i);
      if (!x || !z || x === 256 || z === 256) points.push([x, data.getY(i), z]);
    }
    return points.sort();
  };
  const last = visit(-2900, 5100);
  assert.ok(disposed);
  assert.equal(first.geometry, original[tiles.indexOf(first)]);
  assert.deepEqual(edge(last.geometry), edge(original[tiles.indexOf(last)]));
  visit(3100, -2100);
  visit(0, 0);
});
