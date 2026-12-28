import { test } from "node:test";
import assert from "node:assert/strict";
import { coastMap as map } from "../src/world/coast.js";
import {
  createField,
  airLab,
  createWorkshop,
  testBench,
  layout,
  roadLab,
} from "../src/core/index.js";
import { keyCommand } from "../src/web/commands.js";
const { runway: r, circuit: c, lane } = map.layout;

test("both approaches and the runway are clear for wide builds", () => {
  for (let z = map.bounds.zmin; z <= map.bounds.zmax; z += 2) {
    for (let x = -15; x <= 15; x += 3) {
      assert.equal(map.height(x, z), 0);
      if (z >= r.start && z <= r.end) {
        assert.ok(map.road(x, z));
        assert.equal(map.surface(x, z), undefined);
      }
    }
  }
  assert.ok(map.obstacles.every((o) => Math.abs(o.x) - o.r > r.width / 2));
});
test("the test loop has two clear straights and paved end turns", () => {
  const clear = (x, z) => {
    assert.ok(map.road(x, z));
    assert.ok(
      map.obstacles.every((o) => Math.hypot(o.x - x, o.z - z) > o.r + 5),
    );
  };
  for (const sign of [-1, 1]) {
    for (let z = c.start; z <= c.end; z += 5) clear(c.x + sign * c.radius, z);
    for (let j = 0; j <= 32; j++) {
      const a = (j * Math.PI) / 32;
      clear(
        c.x + Math.cos(a) * c.radius,
        (sign === 1 ? c.end : c.start) + sign * Math.sin(a) * c.radius,
      );
    }
  }
});
test("each marked speed bump has a smooth approach and the stated peak height", () => {
  for (let z = lane.start; z < lane.end; z += lane.spacing) {
    assert.equal(map.surface(lane.x, z).bump, 0);
    assert.equal(
      map.surface(lane.x, z + lane.length / 2).bump,
      lane.amplitude(z),
    );
    assert.equal(map.surface(lane.x, z + lane.length), undefined);
  }
  assert.ok(map.surface(300, 100).grip < 1);
});
test("straight flight clears the runway and climbs above 90 metres", () => {
  const g = createField(airLab(), map);
  assert.equal(g.interact().type, "enter");
  g.controls.key("w", true);
  let frame;
  for (let i = 0; i < 570; i++) {
    frame = g.advance(1 / 30);
    assert.equal(frame.collision, false);
  }
  assert.ok(frame.motion.z > r.end && frame.motion.y > 90);
  g.recover();
  assert.equal(g.snapshot().motion.z, 0);
});
test("the bench and the field can independently complete a live workshop goal", () => {
  const shop = createWorkshop(),
    b = roadLab(),
    bench = testBench(b, layout(b));
  shop.choose(0);
  bench.input.key("w", true);
  let result;
  for (let i = 0; i < 240; i++) result = bench.advance(1 / 60);
  assert.ok(shop.checkGoal(result.motion));
  const field = createField(airLab(), map);
  field.interact();
  field.controls.key("w", true);
  shop.choose(1);
  for (let i = 0; i < 660; i++) result = field.advance(1 / 60);
  assert.ok(shop.checkGoal(result.motion));
  assert.deepEqual(shop.snapshot().won, [0, 1]);
  assert.equal(keyCommand("workshop", { key: " " }), undefined);
  assert.deepEqual(keyCommand("field", { key: "M", shiftKey: true }), [
    "chart",
  ]);
  assert.equal(keyCommand("field", { key: "m" }), undefined);
});

test("flight range extends in all four directions with a second clear paved runway", () => {
  const { xmin, xmax, zmin, zmax } = map.bounds;
  assert.ok(xmin <= -3200 && xmax >= 3200 && zmin <= -2240 && zmax >= 5440);
  const strip = map.layout.runways[1];
  assert.ok(strip.start > r.end && strip.end - strip.start >= 1200);
  for (let z = strip.start; z <= strip.end; z += 4) {
    for (
      let x = strip.x - strip.width / 2;
      x <= strip.x + strip.width / 2;
      x += 2
    ) {
      assert.equal(map.height(x, z), 0);
      assert.equal(map.surface(x, z), undefined);
    }
  }
  assert.ok(
    map.obstacles.every((o) => Math.abs(o.x - strip.x) - o.r > strip.width / 2),
  );
});
