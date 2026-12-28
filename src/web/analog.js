import { clamp } from "../core/index.js";
// Separate dead zones let a pilot steer without accidentally pitching.
const stickAxis = (v) =>
  (Math.sign(v) * Math.max(0, Math.abs(v) - 0.14)) / 0.47;

// The SVG and mesh hit areas share the same local coordinate convention.
export function writeValue(c, input, x, y) {
  x = clamp(x);
  y = clamp(y);
  switch (c.type) {
    case "lever":
      return input.set(c, 0, y * 1.25);
    case "stick":
      return input.set(c, stickAxis(x), stickAxis(y));
    case "wheel":
      return input.set(c, 0, x);
    case "dial":
      return input.set(c, 0, ((Math.atan2(x, y) * 180) / Math.PI + 120) / 240);
    case "stages":
      return input.set(c, 0, (y * 1.25 + 1) / 2);
  }
}
