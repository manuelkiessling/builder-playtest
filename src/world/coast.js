// All dimensions in metres. +Z is north, +X is west.
// Both renderers, the navigation chart and ground contacts use this layout.
export const bounds = { xmin: -3200, xmax: 3200, zmin: -2240, zmax: 5440 };
const runway = { x: 0, start: -60, end: 420, width: 32 };
const runways = [runway, { x: 0, start: 1200, end: 2640, width: 44 }];
const circuit = { x: -144, start: 0, end: 224, radius: 64, width: 14 };
const lane = {
  x: 136,
  start: 16,
  end: 208,
  width: 12,
  spacing: 8,
  length: 2,
  amplitude: (z) => (z < 100 ? 0.045 : 0.105),
};
const pad = { x: 72, z: 88, radius: 36 };
const roads = [
  [-80, 144, -6, 6],
  [-80, 144, 218, 230],
  [66, 78, 0, 224],
  [130, 142, 0, 224],
  [84, 142, 82, 94],
  [-80, -50, 142, 158],
  [16, 54, -34, 32],
];
const stations = [
  { x: 72, z: 44, terminalX: 82, resource: 0 },
  { x: 72, z: 182, terminalX: 82, resource: 1 },
  { x: -80, z: 150, terminalX: -69, resource: 2 },
];
const sheds = [
  [48, -22],
  [48, 20],
  [96, 50],
  [96, 192],
  [-54, 166],
  [-54, 134],
];
const timber = { x: 91, z: 40 };
const layout = { runway, runways, circuit, pad, lane, roads, timber };

function trackDistance(x, z) {
  const north = Math.max(circuit.start - z, 0, z - circuit.end);
  return Math.abs(Math.hypot(x - circuit.x, north) - circuit.radius);
}
function road(x, z, margin = 0) {
  for (const strip of runways)
    if (
      Math.abs(x - strip.x) <= strip.width / 2 + margin &&
      z >= strip.start - margin &&
      z <= strip.end + margin
    )
      return true;
  if (trackDistance(x, z) <= circuit.width / 2 + margin) return true;
  if (Math.hypot(x - pad.x, z - pad.z) <= pad.radius + margin) return true;
  for (const [left, right, south, north] of roads)
    if (
      x >= left - margin &&
      x <= right + margin &&
      z >= south - margin &&
      z <= north + margin
    )
      return true;
  return false;
}
const smooth = (t) => {
  t = Math.min(1, Math.max(0, t));
  return t * t * (3 - 2 * t);
};
export function height(x, z) {
  const hills = smooth(Math.max(Math.abs(x) - 244, z - 454, -z - 108) / 115);
  const approach = smooth((Math.abs(x) - 36) / 62);
  const shore = smooth((bounds.xmin + 64 - x) / 72);
  // Long ridges give pilots bearings outside the flat test grounds.
  const uplands =
    smooth((Math.abs(x) - 330) / 720) *
    (26 + 15 * Math.cos(x * 0.006 + z * 0.003) + 10 * Math.sin(z * 0.008));
  return (
    hills *
      approach *
      (8 +
        uplands +
        Math.sin(x * 0.024) * 5 * Math.sin(z * 0.028) +
        3 * Math.sin(z * 0.033)) *
      (1 - shore) -
    shore * 3
  );
}
function forest() {
  let seed = 245899981;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees = [];
  const buckets = new Map();
  function crowded(x, z) {
    const ix = Math.floor(x / 8),
      iz = Math.floor(z / 8);
    for (let i = ix - 1; i <= ix + 1; i++)
      for (let j = iz - 1; j <= iz + 1; j++) {
        if (
          buckets
            .get(i * 2048 + j)
            ?.some((t) => (t.x - x) ** 2 + (t.z - z) ** 2 < 16)
        )
          return true;
      }
    const key = ix * 2048 + iz;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push({ x, z });
    return false;
  }
  function grove(cx, cz) {
    const spread = 12 + rand() * 43;
    for (let j = 0; j < 20; j++) {
      const angle = rand() * Math.PI * 2,
        r = spread * Math.sqrt(rand());
      const x = cx + Math.cos(angle) * r,
        z = cz + Math.sin(angle) * r;
      if (
        Math.abs(x) < 40 ||
        x < bounds.xmin + 59 ||
        x > bounds.xmax ||
        z < bounds.zmin ||
        z > bounds.zmax ||
        road(x, z, 10) ||
        (x > -110 && x < 160 && z > -40 && z < 244) ||
        crowded(x, z)
      )
        continue;
      trees.push({ x, z, h: 4 + rand() * 10 });
    }
  }
  // Dense woods around the works, larger clearings between outlying groves.
  for (let i = 0; i < 265; i++)
    grove(-572 + rand() * 1196, -434 + rand() * 1504);
  const localTrees = trees.slice();
  for (let i = 0; i < 1500; i++) {
    const x = bounds.xmin + rand() * (bounds.xmax - bounds.xmin),
      z = bounds.zmin + rand() * (bounds.zmax - bounds.zmin);
    if (Math.abs(x) > 640 || z < -448 || z > 1088) grove(x, z);
  }
  return { trees, localTrees };
}
const { trees, localTrees } = forest();
function obstacles() {
  const result = [];
  function block(x, z, r, h) {
    result.push({ x, z, r, top: height(x, z) + h });
  }
  for (const { x, z, h } of trees) block(x, z, 0.32, h);
  for (const [x, z] of sheds)
    for (let a = -3; a <= 3; a += 2)
      for (let b = -3; b <= 3; b += 2) block(x + a, z + b, 1.47, 4.8);
  for (let i = -2; i <= 2; i += 2)
    for (let x = -1.5; x <= 1.5; x += 1.5)
      block(timber.x + x, timber.z + i, 1.08, 3);
  for (const { x, z, terminalX, resource } of stations) {
    block(terminalX, z, 0.78, 4);
    if (resource === 1) block(x + 15, z - 5, 1, 24);
    if (resource === 2) block(x + 24, z + 26, 3, 19);
  }
  return result;
}
function surface(x, z) {
  if (
    Math.abs(x - lane.x) < lane.width / 2 &&
    z >= lane.start &&
    z < lane.end
  ) {
    const t = (z - lane.start) % lane.spacing;
    if (t < lane.length)
      return {
        bump: lane.amplitude(z) * Math.sin((t * Math.PI) / lane.length) ** 2,
      };
  }
  if (road(x, z)) return;
  return {
    grip: 0.78,
    bump: 0.04 * Math.sin(x * 2.7 + z) + 0.026 * Math.cos(z * 4.2 - x),
  };
}
export { road, stations, sheds, trees };
export const coastMap = {
  layout,
  height,
  road,
  surface,
  stations,
  bounds,
  sheds,
  trees,
  localTrees,
  obstacles: obstacles(),
};
