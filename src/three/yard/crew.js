import * as T from "three";
import { group, box, tube } from "../art.js";
import {
  dark,
  metal,
  alloy,
  ivory,
  oxide,
  gold,
  rust,
  finish,
} from "./materials.js";
import { hardware as instruments } from "../hardware.js";
export function hardware(parent, board, ctrl, keyLabel) {
  const sync = instruments(parent, board, ctrl, keyLabel, {
    paint: ivory,
    metal: oxide,
    ink: dark,
    gray: rust,
  });
  for (const m of parent.children) {
    for (const side of [-1, 1]) {
      box(m, metal, side * 0.091, -0.011, -0.014, 0.006, 0.192, 0.007, 0.002);
      tube(
        m,
        metal,
        side * 0.082,
        -0.056,
        -0.016,
        0.005,
        0.009,
        0.005,
        6,
      ).rotation.x = Math.PI / 2;
      box(m, dark, side * 0.082, -0.056, -0.021, 0.007, 0.001, 0.001);
    }
    box(m, ivory, 0, 0.084, -0.016, 0.156, 0.003, 0.003);
    box(m, oxide, -0.09, -0.02, -0.016, 0.002, 0.18, 0.004);
  }
  finish(parent);
  return sync;
}
export function character() {
  const root = new T.Group(),
    body = group(root),
    legs = [],
    arms = [];
  const suit = 0x5b6150,
    leather = 0x37291b;
  tube(body, suit, 0, 1.05, 0, 0.199, 0.56, 0.27, 24);
  tube(body, leather, 0, 0.855, 0, 0.231, 0.083, 0.231, 28);
  box(body, suit, 0, 0.795, 0, 0.43, 0.183, 0.327, 0.055);
  tube(body, dark, 0, 1.332, 0, 0.163, 0.093, 0.147, 24);

  box(body, leather, 0, 1.492, 0, 0.283, 0.316, 0.291, 0.12);
  box(body, gold, 0, 1.62, 0, 0.336, 0.198, 0.367, 0.09);
  tube(body, gold, 0, 1.579, 0.015, 0.201, 0.026, 0.186, 36);
  box(body, metal, 0, 1.657, 0.023, 0.064, 0.139, 0.278, 0.031);
  box(body, dark, 0, 1.493, 0.126, 0.301, 0.131, 0.098, 0.045);
  for (const i of [-1, 1]) {
    tube(body, dark, 0.161 * i, 1.497, 0, 0.08, 0.066, 0.08, 24).rotation.z =
      Math.PI / 2;
    box(body, oxide, i * 0.192, 1.484, 0, 0.047, 0.124, 0.092, 0.02);
    box(body, leather, 0.128 * i, 1.08, -0.333, 0.047, 0.481, 0.024, 0.009);
    box(body, metal, 0.128 * i, 1.05, -0.352, 0.058, 0.049, 0.024, 0.006);
  }
  box(body, suit, 0, 1.066, -0.249, 0.387, 0.482, 0.191, 0.064);
  box(body, suit, 0, 0.985, -0.361, 0.298, 0.192, 0.088, 0.032);
  box(body, ivory, 0, 1.235, -0.348, 0.279, 0.032, 0.018, 0.006);

  for (let i of [-1, 1]) {
    const arm = group(body, i * 0.282, 1.272, 0),
      leg = group(body, i * 0.135, 0.76, 0);
    arms.push(arm);
    legs.push(leg);
    box(arm, suit, 0, -0.077, 0, 0.189, 0.39, 0.221, 0.092);
    tube(arm, suit, 0, -0.37, 0, 0.067, 0.312, 0.097, 16);
    box(arm, leather, 0, -0.536, 0.01, 0.132, 0.179, 0.146, 0.054);
    tube(arm, oxide, 0, -0.172, 0, 0.104, 0.096, 0.105, 18);
    tube(arm, ivory, 0, -0.175, 0, 0.105, 0.032, 0.106, 18);
    tube(arm, ivory, 0, -0.37, 0, 0.1, 0.047);
    tube(leg, suit, 0, -0.2, 0, 0.093, 0.37, 0.128, 18);
    const knee = group(leg, 0, -0.38, 0);
    tube(knee, dark, 0, -0.165, 0, 0.09, 0.36, 0.12, 6);
    box(knee, leather, 0, -0.32, 0.045, 0.21, 0.14, 0.32, 0.025);
  }
  return {
    root: finish(root),
    pose(seated, stride) {
      body.position.y = seated ? -0.72 : Math.abs(stride) * 0.08;
      legs.forEach((leg, i) => {
        leg.rotation.x = seated ? -1.5 : stride * (i ? 1 : -1);
        leg.children[1].rotation.x = seated
          ? 1.5
          : Math.max(0, -leg.rotation.x);
        arms[i].rotation.x = seated ? -0.8 : -leg.rotation.x;
      });
    },
  };
}
