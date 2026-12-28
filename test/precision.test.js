import test from "node:test";
import assert from "node:assert/strict";
import { Group } from "three";
import {
  roadLab,
  trailLab,
  dartLab,
  airLab,
  precisionBlank,
  restingLoads,
  layout,
  createField,
  mechanisms,
  createWorkshop,
  resolveMounts,
  specFor,
  testBench,
  outputs,
} from "../src/core/index.js";
import { coastMap } from "../src/world/coast.js";
import { machineView, skins } from "../src/three/index.js";

function shopFor(blocks) {
  return createWorkshop({ goal: 3, stock: [60, 60, 60], won: [], blocks });
}
function attach(shop, id, anchor, face) {
  const pos = { parent: shop.snapshot().blocks[anchor].m.key, face };
  return shop.place({ id, pos, dir: 0 });
}
test("insert through a live shaft, mirror its branch and resize both sides in one edit", () => {
  const shop = shopFor(precisionBlank());
  assert.equal(attach(shop, 8, 0, 1), null);
  assert.equal(attach(shop, 2, 1, 1), null);
  assert.equal(attach(shop, 15, 1, 1), null);
  assert.equal(attach(shop, 9, 3, 1), null);
  assert.equal(attach(shop, 16, 4, 1), null);
  assert.equal(shop.mirror(1), null);
  const before = shop.snapshot();
  const rig = mechanisms(before.blocks);
  const wheels = rig.nodes.filter((n) => n.spec.ground);
  assert.equal(wheels.length, 2);
  for (const n of wheels) {
    assert.equal(rig.nodes[n.strut].spec.kind, "suspension");
    assert.equal(rig.nodes[n.knuckle].spec.kind, "steering");
  }
  const draft = shop.tune(1, { width: 0.32 }, true, true);
  assert.deepEqual(shop.snapshot(), before);
  assert.equal(shop.tune(1, { width: 0.32 }, true), null);
  assert.deepEqual(shop.snapshot().blocks, draft);
  for (const n of wheels)
    assert.ok(
      Math.abs(
        Math.abs(draft[n.i].pos[0]) - Math.abs(before.blocks[n.i].pos[0]) - 0.1,
      ) < 1e-6,
    );
  shop.undo();
  assert.deepEqual(before, shop.snapshot());
  assert.equal(shop.remove(3), true);
  assert.equal(shop.snapshot().blocks[3].m.parent, 2);
});
test("reject collisions, cycles, off-face offsets and invalid dimensions without history or charges", () => {
  const shop = shopFor(precisionBlank());
  assert.equal(attach(shop, 0, 0, 0), null);
  const before = shop.snapshot();
  assert.equal(attach(shop, 0, 0, 0), "collision");
  assert.equal(shop.tune(0, { power: Infinity }), "invalid");
  assert.equal(shop.tune(1, { slide: [4, 0, 0] }), "overhang");
  assert.equal(
    shop.place({ moving: 1, id: 0, dir: 0, pos: { parent: 2, face: 1 } }),
    "support",
  );
  assert.deepEqual(shop.snapshot(), before);
  shop.undo();
  assert.equal(shop.snapshot().blocks.length, 1);
});
test("physical alignment determines drive, independently of the hierarchy and cockpit IDs", () => {
  const blocks = roadLab();
  layout(blocks);
  const shop = shopFor(blocks);
  const hubs = () =>
    mechanisms(shop.snapshot().blocks).nodes.filter((n) => n.driven);
  assert.equal(hubs().length, 2);
  const i = blocks.findIndex((p) => p.id === 7);
  assert.equal(shop.tune(i, { slide: [0.02, 0, 0] }), null);
  assert.equal(hubs().length, 0);
  assert.equal(shop.snapshot().blocks[i].uid, blocks[i].uid);
  shop.undo();
  assert.equal(hubs().length, 2);
});
test("a shell adds drag and mass, takes no power and can become a skid", () => {
  const shop = shopFor(precisionBlank());
  const before = mechanisms(shop.snapshot().blocks);
  assert.equal(attach(shop, 17, 0, 5), null);
  shop.tune(1, { width: 2, height: 0.55 });
  const b = shop.snapshot().blocks,
    r = mechanisms(b);
  assert.ok(r.mass > before.mass && r.drag[2] > before.drag[2]);
  assert.equal(outputs(b).load, 0);
  assert.equal(specFor(b[1]).axle, undefined);
  const car = roadLab();
  const sample = shopFor(car);
  assert.equal(attach(sample, 17, 0, 5), null);
  sample.tune(car.length, { height: 0.57 });
  const loaded = sample.snapshot().blocks;
  const bench = testBench(loaded, layout(loaded));
  assert.ok(bench.advance(1 / 60).motion.scrape > 1000);
});
function run(blocks) {
  const bench = testBench(blocks, layout(blocks));
  bench.input.key("w", true);
  return bench;
}
test("static reactions balance gravity and added spring stiffness reduces sag", () => {
  const b = roadLab(),
    r = mechanisms(b);
  const loads = restingLoads(b, r);
  assert.ok(
    Math.abs(loads.reduce((sum, p) => sum + p.normal, 0) - r.weight) < 0.01,
  );
  const i = b.findIndex((p) => p.id === 15);
  const shop = shopFor(b);
  assert.equal(shop.tune(i, { spring: 58000 }, true), null);
  const after = shop.snapshot().blocks;
  assert.ok(
    restingLoads(after, mechanisms(after))[r.nodes[i].wheel].compression <
      loads[r.nodes[i].wheel].compression * 0.6,
  );
});
test("road benchmark • 50 km/h, full stop, static support and Ackermann rolling radii", () => {
  const b = roadLab(),
    bench = run(b),
    rig = mechanisms(b);
  let braked, stop;
  for (let i = 1; i <= 480; i++) {
    const { motion: m, speed } = bench.advance(1 / 60);
    assert.equal(m.scrape, 0);
    if (!braked && speed >= 50 / 3.6) {
      braked = m;
      const load = rig.nodes
        .filter((n) => n.spec.ground)
        .reduce((sum, n) => sum + m.parts[n.i].normal, 0);
      assert.ok(Math.abs(load - rig.weight) < 0.01);
      bench.input.key("w", false);
      bench.input.key(" ", true);
    }
    if (braked && speed < 0.1) {
      stop = m.z - braked.z;
      break;
    }
  }
  assert.ok(braked.t > 2 && braked.t < 5 && stop > 9 && stop < 17);
  const corner = run(b);
  let frame;
  for (let i = 1; i <= 115; i++) {
    if (i === 40) {
      corner.input.key("w", false);
      corner.input.key("a", true);
    }
    frame = corner.advance(1 / 60);
  }
  const w = rig.nodes
    .filter((n) => n.spec.ground)
    .map((n) => frame.motion.parts[n.i]);
  assert.ok(w[0].angle > w[2].angle && w[1].spin < w[3].spin);
  const radius = frame.speed / frame.motion.yawRate;
  assert.ok(radius > 3.5 && radius < 4.5);
  console.log({ secondsTo50: braked.t, stop, radius });
});
test("flight benchmark • wheels roll, lift-off within runway, ailerons bank in flight", () => {
  const b = airLab(),
    g = createField(b, coastMap);
  assert.equal(g.interact().type, "enter");
  g.controls.key("w", true);
  let lift, frame;
  for (let i = 1; i <= 1080; i++) {
    frame = g.advance(1 / 60);
    assert.equal(frame.collision, false);
    if (!lift && frame.motion.y > 0.05) lift = frame;
  }
  assert.ok(lift.motion.z > 50 && lift.motion.z < coastMap.layout.runway.end);
  assert.ok(frame.motion.y > 5);
  g.controls.key("a", true);
  for (let i = 0; i < 30; i++) frame = g.advance(1 / 60);
  assert.ok(Math.abs(frame.motion.roll) > 0.06);
  console.log({ liftOff: lift.motion.z, speed: lift.speed });
});
test("takeoff tuning survives in-place edits and changes lift with incidence", () => {
  const b = airLab(),
    w = b.find((n) => n.id === 10);
  const a = specFor(w);
  w.m.incidence = 5;
  assert.ok(specFor(w).incidence < a.incidence);
  assert.equal(resolveMounts(b), null);
});
test("same rig, two skins, no mutation or orphaned nodes", () => {
  for (const b of [roadLab(), airLab()]) {
    const f = run(b).advance(1 / 60);
    const before = structuredClone(f);
    for (const skin of Object.values(skins)) {
      const root = new Group(),
        view = machineView(root, b, "field", f.supply, skin);
      view.present(f.motion, f.supply, 0.01);
      view.dispose();
      assert.deepEqual(f, before);
      assert.equal(root.children.length, 0);
    }
  }
});
test("all four templates generate finite geometry, including the sloped window pillars", () => {
  for (const build of [roadLab, trailLab, airLab, dartLab]) {
    const blocks = build();
    for (const skin of Object.values(skins)) {
      const root = new Group();
      const model = machineView(root, blocks, "build", outputs(blocks), skin);
      root.traverse((node) => {
        const positions = node.geometry?.attributes.position;
        if (positions)
          assert.ok(positions.array.every(Number.isFinite), build.name);
      });
      model.dispose();
    }
  }
});
