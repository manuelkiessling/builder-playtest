import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import { V, rollWheel } from "../src/three/art.js";
import { skins } from "../src/three/index.js";
import { dirs } from "../src/core/model.js";

function near(actual, expected) {
  assert.ok(actual.distanceTo(expected) < 1e-8, actual.toArray().join(", "));
}

for (const [skin, { module3 }] of Object.entries(skins)) {
  test(
    skin +
      " wheel hubs stay on the axle and tread rolls forward in all four mounts",
    () => {
      const template = module3(2);
      for (const dir of dirs.slice(0, 4)) {
        const rig = new Group();
        rig.rotation.y = 0.61;
        const wheel = template.clone();
        rig.add(wheel);
        wheel.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dir));
        const tire = wheel.getObjectByName("axle").children[0];
        const hub = tire.localToWorld(V(0, 0.41, 0));
        const forward = wheel.getWorldDirection(V());
        const travel = forward.clone().multiplyScalar(Math.PI / 4);
        rollWheel(wheel, travel.x, travel.z, rig.rotation.y, rig.rotation.y);
        near(tire.localToWorld(V(0, 0.41, 0)), hub);
        // A quarter revolution moves the top of the tire to its front.
        near(tire.localToWorld(V(0.5, 0, 0)), forward.multiplyScalar(0.5));
        rollWheel(wheel, -travel.x, -travel.z, rig.rotation.y, rig.rotation.y);
        near(tire.localToWorld(V(0.5, 0, 0)), V(0, 0.5, 0));
      }
    },
  );

  test(skin + " opposite wheels counter-rotate when turning in place", () => {
    for (const x of [-2, 2]) {
      const wheel = module3(2);
      wheel.position.x = x;
      rollWheel(wheel, 0, 0, 0, 0.25);
      assert.equal(wheel.getObjectByName("axle").rotation.x, -x / 2);
    }
  });
}
