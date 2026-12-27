import { airLab, layout, testBench, resolveMounts } from "../src/core/index.js";

// Vary one degree of freedom per comparison. Use the public controller
// instead of injecting lift or resetting pitch when leaving the ground.
const rows = [];
for (const [z, incidence, force = 1650] of [
  [0.02, 7],
  [-0.1, 7],
  [-0.19, 7],
  [-0.19, 7, 1350],
  [-0.19, 6],
  [-0.19, 8],
  [-0.19, 9],
]) {
  const b = airLab();
  for (const p of b) {
    if (p.id === 3) p.m.force = force;
    if (p.id === 10 && p.m.parent === 1) {
      p.m.slide[2] = z;
      p.m.incidence = incidence;
    }
  }
  const error = resolveMounts(b);
  if (error) throw new Error(error);
  const sim = testBench(b, layout(b));
  sim.input.key("w", true);
  let run,
    peak = 0,
    altitude;
  for (let i = 1; i <= 660; i++) {
    const { motion: m } = sim.advance(1 / 30);
    if (m.y > 0.05) run ??= m.z;
    peak = Math.max(peak, (Math.abs(m.pitch) * 180) / Math.PI);
    altitude = m.y;
  }
  rows.push({
    z,
    incidence,
    force,
    run: run?.toFixed(2),
    peak: peak.toFixed(2),
    altitude: altitude.toFixed(2),
  });
}
console.table(rows);
