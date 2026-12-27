import { instrument } from "./cockpit.js";

// A connected stress case for selecting individual, mirrored and grouped
// actuators. Uses the ordinary part catalogue and unmodified supply limits.
export function rotorLab() {
  const blocks = [];
  const lift = instrument("dial", 0);
  lift.name = "Hub";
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
