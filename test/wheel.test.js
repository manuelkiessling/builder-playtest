import test from "node:test";
import assert from "node:assert/strict";
import { Group, Vector3 } from "three";
import { skins, machineView } from "../src/three/index.js";
import { outputs, motion } from "../src/core/index.js";
for (const [name, skin] of Object.entries(skins))
  test(
    name + " rolling uses the local axle in every mount, in both directions",
    () => {
      for (const dir of [0, 1, 2, 3]) {
        const blocks = [{ id: 2, dir, pos: [0, 0, 0], m: { key: 1 } }],
          root = new Group(),
          state = motion(0.61);
        const model = machineView(root, blocks, "field", outputs(blocks), skin);
        const wheel = model.node(0),
          axle = wheel.getObjectByName("axle");
        for (const spin of [0, Math.PI / 2, -Math.PI / 2]) {
          state.parts = [{ spin }];
          model.present(state, outputs(blocks, undefined, state), 1);
          const up = new Vector3(0, 1, 0).applyQuaternion(axle.quaternion);
          assert.ok(
            up.distanceTo(
              spin > 0 ? new Vector3(0, 0, 1) : new Vector3(0, 1, 0),
            ) < 1e-6,
          );
          assert.equal(wheel.rotation.y, (dir * Math.PI) / 2);
        }
        model.dispose();
      }
    },
  );
