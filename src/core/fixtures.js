import { instrument } from "./cockpit.js";

// A connected stress case for selecting individual, mirrored and grouped
// actuators. Uses the ordinary part catalogue and unmodified supply limits.
export function rotorLab() {
  const blocks = [];
  const lift = instrument("dial", 0);
  lift.name = "Lift";
  for (let z = -2; z <= 2; z++)
    for (let x = -2; x <= 2; x++) {
      if ((x && z) || (!x && z === 2))
        blocks.push({
          id: 5,
          dir: 4,
          pos: [x, 0, z],
          uid: "hub-" + x + "-" + z,
        });
      else blocks.push({ id: 1, dir: 0, pos: [x, 0, z] });
    }
  blocks.push({ id: 6, dir: 0, pos: [0, 1, 0], board: [lift] });
  return blocks;
}

// An editable set of ordinary blocks. All behaviour comes from the same
// mechanical ports and aerodynamic surfaces used by custom builds.
export function wingLab() {
  const blocks = [];
  const put = (id, x, z, y = 0) => blocks.push({ id, pos: [x, y, z], dir: 0 });
  put(1, 0, 0);
  put(6, 0, 0, 1);
  put(1, 0, -1);
  put(0, 0, -2);
  put(0, 0, -3);
  put(12, 0, -3, 1);
  put(0, 0, 1);
  put(0, 0, 2);
  for (const side of [-1, 1]) {
    for (let i = 1; i <= 4; i++) put(10, i * side, 0);
    put(11, 3 * side, -1);
    put(3, side, -1);
    put(10, side, -3);
    put(11, side, -4);
  }
  put(2, -2, 1);
  put(2, 2, 1);
  put(2, 0, -4);
  return blocks;
}

export function chassisLab() {
  const blocks = [];
  const put = (id, x, z, dir = 0, y = 0) =>
    blocks.push({ id, pos: [x, y, z], dir });
  put(1, 0, 0);
  put(6, 0, 0, 0, 1);
  put(7, 0, -3, 1);
  put(13, 0, -2, 3);
  put(14, 0, -1);
  put(0, 0, 1);
  for (const side of [-1, 1]) {
    put(16, side, -1);
    put(9, side, 1);
    for (const z of [-1, 1]) {
      put(2, side * 2, z);
      put(15, side * 2, z, 0, 1);
    }
  }
  return blocks;
}
