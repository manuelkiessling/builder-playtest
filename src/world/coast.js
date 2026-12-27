// Authored map data. Coordinates and collision volumes do not depend on
// tessellation, materials, render distances or the order of draw calls.
export const height = (x, z) =>
  Math.sin(x * 0.05) * 1.3 * Math.sin(z * 0.04) + 1.4 * Math.sin(z * 0.046);
export const bounds = { xmin: -74, xmax: 108, zmin: -60, zmax: 176 };
export const stations = [
  { x: 0, z: 49, resource: 0 },
  { x: 49, z: 108, resource: 1 },
  { x: -48, z: 124, resource: 2 },
].map((s) => ({ ...s, terminalX: s.x + 6.6 }));
export const sheds = [
  [-14, 5],
  [14, 56],
  [24, 55],
  [57, 119],
  [-61, 136],
];
export function road(x, z) {
  return (
    (Math.abs(x) < 5 && z > -29 && z < 142) ||
    (Math.abs(x) < 63 && (Math.abs(z - 108) < 5 || Math.abs(z - 124) < 5)) ||
    (Math.abs(x + 48) < 5 && z > 106 && z < 128) ||
    (Math.abs(x) < 11 && Math.abs(z) < 10)
  );
}
function forest() {
  // Freeze the original map's sequence at the start of tree placement.
  let seed = 245899981;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const trees = [];
  for (let i = 0; i < 810; i++) {
    const x = rand() * 188 - 67,
      z = rand() * 254 - 65;
    if (
      road(x, z) ||
      Math.abs(x) < 10 ||
      Math.abs(z - 108) < 8 ||
      Math.abs(z - 124) < 8 ||
      stations.some((s) => Math.hypot(s.x - x, s.z - z) < 18) ||
      Math.hypot(x, z) < 22
    )
      continue;
    trees.push({ x, z, h: 3 + rand() * 8 });
  }
  return trees;
}
export const trees = forest();
function obstacles() {
  const result = [];
  function block(x, z, r, h) {
    result.push({ x, z, r, top: height(x, z) + h });
  }
  for (const { x, z, h } of trees) block(x, z, 0.32, h);
  for (const [x, z] of sheds)
    for (let a = -3; a <= 3; a += 2)
      for (let b = -3; b <= 3; b += 2) block(x + a, z + b, 1.47, 4.8);
  for (let i = 42; i <= 46; i += 2)
    for (let x = 10; x < 14; x += 1.2) block(x, i, 1.08, 3);
  for (const { x, z, terminalX, resource } of stations) {
    block(terminalX, z, 0.73, 2.4);
    if (resource === 1) block(x + 15, z - 5, 1, 24);
    if (resource === 2) block(x - 18, z + 5, 3, 19);
  }
  return result;
}
// Small-scale roughness is layered on top of the visual ground elevation.
function surface(x, z) {
  if (road(x, z)) return;
  return {
    grip: 0.63,
    bump: 0.04 * Math.sin(x * 2.7 + z) + 0.026 * Math.cos(z * 4.2 - x),
  };
}
export const coastMap = {
  surface,
  height,
  bounds,
  stations,
  obstacles: obstacles(),
  road,
  trees,
  sheds,
};
