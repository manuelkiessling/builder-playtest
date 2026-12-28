import { test } from "node:test";
import assert from "node:assert/strict";
import { airLab, roadLab, seatOf } from "../src/core/index.js";
import {
  layout,
  controller,
  instrument,
  identify,
} from "../src/core/cockpit.js";
function fixture(type) {
  const blocks = roadLab();
  identify(blocks);
  const c = instrument(type, 0);
  const motor = blocks.find((b) => b.id === 7);
  c.outputs.push({ to: motor.uid, gain: 1, source: "axis" });
  const ctl = controller([c], blocks);
  return { c, ctl, advance: (dt = 0.1) => ctl.advance(dt).get(motor) };
}
test("throttle and steering have independent targets and reset safely", () => {
  const b = roadLab(),
    board = layout(b),
    ctl = controller(board, b);
  ctl.key("w", true);
  ctl.key("a", true);
  ctl.advance(0.25);
  assert.equal(ctl.signals.get(b.find((p) => p.id === 7)), 1);
  assert.equal(ctl.signals.get(b[5]), 0);
  ctl.key("w", false);
  ctl.advance(0.25);
  assert.equal(ctl.signals.get(b.find((p) => p.id === 9)), -1);
  ctl.reset();
  ctl.advance(0.1);
  assert.equal(ctl.signals.get(b.find((p) => p.id === 7)), 0);
});
test("continuous, stepped and self-centering keyboard inputs", () => {
  const { c, ctl, advance } = fixture("lever");
  ctl.key("w", true);
  assert.equal(advance(), 0.085);
  ctl.key("w", false);
  assert.equal(advance(), 0.085);
  c.mode = "spring";
  assert.equal(advance(), 0);
  c.mode = "step";
  ctl.key("s", true);
  ctl.key("s", true);
  assert.equal(advance(), -0.1);
  ctl.key("s", false);
  ctl.key("s", true);
  assert.equal(advance(), -0.2);
});
test("two-axis stick and independent directional outputs", () => {
  const { c, ctl, advance } = fixture("stick");
  c.outputs[0].source = "side";
  c.outputs[0].gain = -0.5;
  ctl.key("d", true);
  ctl.key("w", true);
  assert.equal(advance(0.25), -0.5);
  assert.equal(ctl.input.value(c).y, 1);
  c.outputs[0].source = "left";
  assert.equal(advance(), 0);
  c.outputs[0].source = "pos";
  assert.equal(advance(), -0.5);
});
test("stage gate can trigger only on position 2", () => {
  const { c, ctl, advance } = fixture("stages");
  c.outputs[0].source = "two";
  for (const expected of [0, 1, 0, 0]) {
    ctl.key("r", true);
    ctl.key("r", false);
    assert.equal(advance(), expected);
  }
});
test("rotary movement and switch latch", () => {
  const { c, ctl, advance } = fixture("dial");
  c.outputs[0].source = "rising";
  ctl.key("r", true);
  assert.equal(advance(), 1);
  ctl.key("r", false);
  assert.equal(advance(), 0);
  const sw = fixture("toggle");
  sw.ctl.key("f", true);
  sw.ctl.key("f", false);
  assert.equal(sw.advance(), 1);
  sw.ctl.key("f", true);
  assert.equal(sw.advance(), 0);
});
test("wiring survives saving and moving, and never jumps to a replacement", () => {
  const b = roadLab();
  seatOf(b).board = layout(b);
  const restored = JSON.parse(JSON.stringify(b));
  const motor = restored.splice(4, 1)[0];
  restored.push({ ...motor, pos: [-3, 0, 0] });
  let c = controller(layout(restored), restored);
  c.key("w", true);
  assert.equal(c.advance(0.3).get(restored.at(-1)), 1);
  restored[restored.length - 1] = { ...motor, uid: undefined };
  c = controller(layout(restored), restored);
  c.key("w", true);
  assert.equal(c.advance(0.3).get(restored.at(-1)), 0);
});
test("two grips steer the nose wheel and rudder while holding independent thrust", () => {
  const b = airLab(),
    board = layout(b),
    ctl = controller(board, b);
  const stick = board.find((c) => c.type === "stick"),
    lever = board.find((c) => c.type === "lever");
  assert.ok(!board.some((c) => c.type === "wheel"));
  assert.equal(lever.slot, 0);
  assert.equal(stick.slot, 3);
  const jet = b.find((p) => p.id === 3),
    nose = b.find((p) => p.id === 9),
    rudder = b.find((p) => p.id === 18);
  const route = stick.outputs.find((o) => o.to === rudder.uid);
  ctl.input.grab(lever);
  ctl.input.set(lever, 0, 0.8);
  ctl.input.grab(stick);
  ctl.input.set(stick, 0.6, 0.2);
  ctl.advance(0.1);
  assert.equal(ctl.signals.get(jet), 0.8);
  assert.equal(ctl.signals.get(nose), 0.6);
  assert.equal(ctl.signals.get(rudder), 0.6);
  route.gain = -0.5;
  ctl.advance(0.1);
  assert.equal(ctl.signals.get(rudder), -0.3);
  assert.equal(ctl.signals.get(nose), 0.6);
  ctl.input.release(stick);
  ctl.advance(0.2);
  assert.equal(ctl.signals.get(nose), 0);
  assert.equal(ctl.signals.get(rudder), 0);
  assert.equal(ctl.signals.get(jet), 0.8);
});
