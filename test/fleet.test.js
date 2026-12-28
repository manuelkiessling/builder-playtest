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
  trackSegment,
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
      assert.deepEqual(
        stick.outputs
          .filter((o) => o.source === "side")
          .map((o) => b.find((p) => p.uid === o.to).id)
          .sort((a, b) => a - b),
        [9, 11, 11, 18],
      );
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
      for (const gain of [1, 0.5])
        for (const key of ["a", "d"]) {
          const b = build(),
            rig = mechanisms(b),
            board = layout(b);
          const wheel = board.find((c) => c.type === "wheel");
          for (const route of wheel.outputs) route.gain = gain;
          const input = controller(board, b);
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
              const contact = front.filter(
                (n) => s.parts[n.i].normal > 1,
              ).length;
              if (!contact) lost++;
              if (contact < 2) missed++;
            }
          }
          const sign = key === "a" ? 1 : -1;
          console.log(name, key, gain, {
            missed,
            lost,
            turn: (s.angle * 180) / Math.PI,
            x: s.x,
          });
          assert.equal(lost, 0);
          assert.ok(missed < (driveCount === 4 ? 30 : 120));
          // Full lock can scrub more speed than a smaller input at 16 m/s.
          assert.ok(sign * s.angle > 0.78);
          assert.ok(sign * s.x > (gain === 1 ? 9 : 10));
        }
    },
  );
}
for (const [make, entry] of [
  [airLab, 10],
  [dartLab, 13],
]) {
  test(
    make.name +
      " turns the nose and flight path both ways and levels on release",
    () => {
      for (const key of ["a", "d"]) {
        const blocks = make(),
          field = start(blocks);
        const sign = key === "a" ? 1 : -1;
        const run = (seconds) => {
          let s;
          for (let i = 0; i < 60 * seconds; i++) {
            const frame = field.advance(1 / 60);
            assert.equal(frame.collision, false);
            s = frame.motion;
          }
          return s;
        };
        const entryState = run(entry);
        assert.ok(entryState.y > 2);
        field.controls.key(key, true);
        const early = run(1);
        assert.ok(sign * (early.angle - entryState.angle) > 0.015);
        const turn = run(2);
        const yaw = sign * (turn.angle - entryState.angle);
        const course =
          sign *
          (Math.atan2(turn.vx, turn.vz) -
            Math.atan2(entryState.vx, entryState.vz));
        const bank = -sign * turn.roll;
        const lateral = sign * (turn.x - entryState.x - entryState.vx * 3);
        console.log(make.name, key, "3s", {
          yaw: (yaw * 180) / Math.PI,
          course: (course * 180) / Math.PI,
          bank: (bank * 180) / Math.PI,
          lateral,
        });
        assert.ok(yaw > 0.15 && course > 0.15 && lateral > 5);
        assert.ok(bank > 0.3 && bank < 0.8 && turn.y > entryState.y);
        field.controls.key(key, false);
        const level = run(2);
        assert.ok(Math.abs(level.roll) < 0.18);
        assert.equal(
          level.parts[blocks.findIndex((p) => p.id === 18)].angle,
          0,
        );
      }
    },
  );
}
for (const make of [roadLab, trailLab]) {
  test(
    make.name + " keeps full rack and Ackermann wheel angles at speed",
    () => {
      const b = make(),
        rig = mechanisms(b),
        input = controller(layout(b), b);
      const hubs = rig.nodes.filter((n) => n.spec.steer);
      const wheels = rig.nodes.filter(
        (n) => n.knuckle != null && n.spec.ground,
      );
      input.key("d", true);
      const tap = input.advance(0.1).get(b[hubs[0].i]);
      assert.ok(tap > 0 && tap < 0.1);
      const sig = input.advance(0.4);
      const positions = [0, 60, 100].map((speed) => {
        const s = motion();
        s.vz = speed / 3.6;
        for (let i = 0; i < 75; i++) step(b, s, 1 / 240, sig, rig);
        for (const h of hubs)
          assert.equal(s.parts[h.i].angle, (-h.spec.steer * Math.PI) / 180);
        return wheels.map((n) => s.parts[n.i].angle);
      });
      assert.notEqual(positions[0][0], positions[0][1]);
      assert.deepEqual(positions[0], positions[1]);
      assert.deepEqual(positions[0], positions[2]);
    },
  );
}
for (const make of [airLab, dartLab]) {
  test(
    make.name +
      " completes a full ground track turn in the world on throttle and stick alone",
    () => {
      const field = start(make());
      let last,
        course = 0,
        distance = 0;
      for (let i = 0; i < 60 * 42; i++) {
        const frame = field.advance(1 / 60);
        assert.equal(frame.collision, false);
        const s = frame.motion;
        if (!last) {
          if (s.y >= 1) {
            field.controls.key("d", true);
            last = s;
          }
          continue;
        }
        assert.ok(s.y > 0.5);
        const seg = trackSegment(last, s);
        assert.ok(seg);
        course -= seg.angle;
        distance += seg.distance;
        last = s;
        if (course >= 2 * Math.PI) {
          console.log(make.name, "360°", s.t, distance / course);
          assert.ok(distance / course < 215);
          return;
        }
      }
      assert.fail("full circle not completed");
    },
  );
}
