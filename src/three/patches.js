// Fixed world-space patches let Three cull entire stands in both the
// camera and shadow passes. A small query radius covers nearby detail.
export function patches(items, size = 384) {
  const tiles = new Map();
  for (const item of items) {
    const i = Math.floor(item.x / size),
      j = Math.floor(item.z / size);
    const key = i + ":" + j;
    if (!tiles.has(key))
      tiles.set(key, {
        items: [],
        near(p, radius) {
          return (
            Math.abs(p.x - (i + 0.5) * size) <= size / 2 + radius &&
            Math.abs(p.z - (j + 0.5) * size) <= size / 2 + radius
          );
        },
      });
    tiles.get(key).items.push(item);
  }
  return [...tiles.values()];
}
