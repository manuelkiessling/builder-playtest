import { test } from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { conifers, detailWeight } from "../src/three/yard/canopy.js";

test("detail progresses smoothly over 16 metres with no switch at the old 15 m threshold", () => {
  for (const height of [3, 7, 11]) {
    assert.equal(detailWeight(15.1, height), 1);
    const end = 30 + height * 1.5;
    assert.equal(detailWeight(end, height), 0);
    assert.equal(detailWeight(end - 8, height), 0.5);
    assert.equal(detailWeight(end - 16, height), 1);
    for (let d = 0; d <= 50; d += 0.1) {
      const step = detailWeight(d, height) - detailWeight(d + 0.1, height);
      assert.ok(step >= 0 && step < 0.01);
    }
  }
});

test("camera travel preserves the full crown and shadow, culls extra detail and reverses exactly", () => {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 16 / 9, 0.05, 280);
  const model = new T.Group();
  model.add(
    new T.Mesh(
      new T.BoxGeometry(1, 8, 1).translate(0, 4, 0),
      new T.MeshStandardMaterial(),
    ),
  );
  model.userData.size = [1, 8, 1];
  const trees = Object.freeze([
    Object.freeze({ x: 0, z: 0, h: 8 }),
    Object.freeze({ x: 0, z: 75, h: 8 }),
  ]);
  const update = conifers(scene, trees, () => 0, model, new T.Texture());
  const [canopy, branches] = scene.children;
  const transforms = canopy.instanceMatrix.array.slice();
  function sample(z) {
    camera.position.set(0, 3.77, z);
    camera.updateMatrixWorld();
    update(camera);
    assert.equal(canopy.count, trees.length);
    assert.equal(canopy.castShadow, true);
    assert.equal(branches.castShadow, false);
    assert.deepEqual(canopy.instanceMatrix.array, transforms);
    assert.ok(branches.count <= 1);
    return branches.count ? branches.geometry.attributes.detail.getX(0) : 0;
  }
  assert.deepEqual(
    [45, 34, 26, 15, 5, 15, 26, 34, 45].map(sample),
    [0, 0.5, 1, 1, 1, 1, 1, 0.5, 0],
  );
});
