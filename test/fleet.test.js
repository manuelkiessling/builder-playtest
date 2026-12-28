import { test } from "node:test";
import assert from "node:assert/strict";
import {
  airLab,
  dartLab,
  roadLab,
  trailLab,
  createField,
  mechanisms,
  layout,
  controller,
  motion,
  step,
  resolveMounts,
  launchIssue,
} from "../src/core/index.js";
import { coastMap } from "../src/world/coast.js";
function start(b) {
  assert.equal(resolveMounts(b), null);
  assert.equal(launchIssue(b), null);
  const rig = mechanisms(b);
  assert.ok(rig.nodes.every((n) => !n.blocked && !n.issue));
  const field = createField(b, coastMap);
  assert.equal(field.interact().type, "enter");
  field.controls.key("w", true);
  return field;
}
for (const [name, build] of [
  ["Kestrel", airLab],
  ["Dart", dartLab],
]) {
  for (const pull of [false, true])
    test(name + " runway start " + (pull ? "W + Down" : "W"), () => {
      const b = build(),
        field = start(b);
      if (pull) field.controls.key("arrowdown", true);
      const stick = field.board.find((c) => c.type === "stick");
      assert.equal(stick.outputs.filter((o) => o.source === "side").length, 2);
      let lift,
        rotated = false,
        last;
      for (let i = 1; i <= 60 * 15; i++) {
        last = field.advance(1 / 60);
        const m = last.motion;
        assert.ok(!last.collision);
        if (!lift && m.y === 0 && m.pitch > 0.02) rotated = true;
        if (m.y > 0.05)
          lift ??= { run: m.z, time: i / 60, speed: last.speed * 3.6 };
        if (lift) assert.ok(m.y > 0.04);
      }
      console.log(name, pull, lift, last.motion.y);
      if (pull) assert.ok(rotated);
      assert.ok(lift?.run < coastMap.layout.runway.end * 0.8);
      assert.ok(last.motion.y > 10 && Math.abs(last.motion.roll) < 0.12);
    });
}
for (const [name, build, driveCount] of [
  ["GT", roadLab, 2],
  ["Trail", trailLab, 4],
]) {
  test(name + " straight acceleration in first gear", () => {
    const b = build(),
      field = start(b);
    assert.equal(
      mechanisms(b).nodes.filter((n) => n.driven).length,
      driveCount,
    );
    let last, hundred;
    for (let i = 1; i <= 60 * 10; i++) {
      last = field.advance(1 / 60);
      if (last.speed * 3.6 >= 100) hundred ??= i / 60;
      assert.equal(last.collision, false);
    }
    console.log(name, hundred ?? "below 100", last.speed * 3.6);
    assert.ok(Math.abs(last.motion.x) < 1);
    assert.ok(last.speed * 3.6 > (driveCount === 4 ? 86 : 135));
  });
  test(
    name + " rough-ground steering, both directions, no hidden yaw input",
    () => {
      for (const key of ["a", "d"]) {
        const b = build(),
          rig = mechanisms(b),
          input = controller(layout(b), b);
        const front = rig.nodes.filter(
          (n) => n.spec.ground && n.knuckle != null,
        );
        const s = motion();
        s.vz = 16;
        // Match tyre speeds and let the drivetrain settle before turning.
        s.speeds = rig.segments.map(() => 16 / front[0].spec.radius);
        let missed = 0,
          lost = 0;
        for (let i = 0; i < 150; i++) {
          if (i === 30) input.key(key, true);
          const sig = input.advance(1 / 60);
          for (let j = 0; j < 4; j++) {
            step(b, s, 1 / 240, sig, rig, (x, z) =>
              coastMap.surface(300 + x, 300 + z),
            );
            const contact = front.filter((n) => s.parts[n.i].normal > 1).length;
            if (!contact) lost++;
            if (contact < 2) missed++;
          }
        }
        const sign = key === "a" ? 1 : -1;
        console.log(name, key, {
          missed,
          lost,
          turn: (s.angle * 180) / Math.PI,
          x: s.x,
        });
        assert.equal(lost, 0);
        assert.ok(missed < (driveCount === 4 ? 30 : 120));
        assert.ok(sign * s.angle > 0.78 && sign * s.x > 10);
      }
    },
  );
}
