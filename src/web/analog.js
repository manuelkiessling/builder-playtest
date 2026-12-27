import { clamp } from "../core/index.js";
// The SVG and mesh hit areas share the same local coordinate convention.
export function writeValue(c, input, x, y) {
  x = clamp(x);
  y = clamp(y);
  switch (c.type) {
    case "lever":
      return input.set(c, 0, y * 1.25);
    case "stick":
      return input.set(c, x * 1.65, y * 1.65);
    case "wheel":
      return input.set(c, 0, x);
    case "dial":
      return input.set(c, 0, ((Math.atan2(x, y) * 180) / Math.PI + 120) / 240);
    case "stages":
      return input.set(c, 0, (y * 1.25 + 1) / 2);
  }
}
