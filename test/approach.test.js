import { test } from "node:test";
import assert from "node:assert/strict";
import { airLab, dartLab, createField } from "../src/core/index.js";
import { coastMap as map } from "../src/world/coast.js";

const hz = 30;
function takeoff(build) {
  const g = createField(build(), map);
  assert.equal(g.interact().type, "enter");
  g.controls.key("w", true);
  function fly() {
    const f = g.advance(1 / hz);
    assert.ok(!f.collision);
    return f.motion;
  }
  return { key: g.controls.key, fly };
}
for (const [name, build] of [
  ["Kestrel", airLab],
  ["Dart", dartLab],
]) {
  test(name + " can push over at full throttle and recover on release", () => {
    const { key, fly } = takeoff(build);
    let s;
    for (let i = 0; i < 20 * hz; i++) s = fly();
    assert.ok(s.vy > 5 && s.y > 100);
    key("arrowup", true);
    let peak = s.y;
    for (let i = 0; i < 4 * hz; i++) {
      s = fly();
      peak = Math.max(peak, s.y);
    }
    console.log(
      name,
      "4 s forward",
      s.vy,
      "m/s",
      (s.pitch * 180) / Math.PI,
      "degrees",
    );
    assert.ok(s.vy < -5 && s.pitch < -0.15 && peak - s.y > 3);
    key("arrowup", false);
    for (let i = 0; i < 2 * hz; i++) s = fly();
    assert.ok(s.y > 90 && s.vy > 0);
  });

  test(name + " glides on half stick, flares and stops on North Field", () => {
    const { fly, key } = takeoff(build);
    const strip = map.layout.runways[1];
    let s = fly();
    while (s.y < 120 && s.t < 25) s = fly();
    assert.ok(s.y >= 120);
    key("w", false);
    key("s", true);
    key("shift", true);
    key("arrowup", true);
    while (s.y > 6 && s.t < 80) s = fly();
    assert.ok(s.y <= 6 && s.vy < -2 && s.vy > -5);
    key("arrowup", false);
    key("shift", false);
    let prev;
    while (s.y > 0 && s.t < 90) {
      prev = s;
      s = fly();
    }
    assert.equal(s.y, 0);
    assert.ok(prev.vy > -1.5 && prev.pitch > 0);
    assert.ok(
      s.z > strip.start && s.z < strip.end && Math.abs(s.x - strip.x) < 2,
    );
    console.log(name, "touchdown at", s.z, "m", prev.vy, "m/s");
    key(" ", true);
    while (s.vz > 1 && s.t < 110) {
      s = fly();
      assert.equal(s.y, 0);
      assert.ok(Math.abs(s.x - strip.x) < 2);
    }
    assert.ok(s.vz <= 1 && s.z < strip.end);
  });
}
