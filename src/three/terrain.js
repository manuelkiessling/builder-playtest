import * as T from "three";

// Terrain resolution is independent of the width of the roads. A shared
// indexed height field and a precise flat pavement mesh keep the coast small.
export function terrain(
  scene,
  { bounds, height, layout },
  asphalt,
  sand,
  grass,
  rand,
) {
  const { xmin, xmax, zmin, zmax } = bounds;
  const w = xmax - xmin + 128,
    d = zmax - zmin + 128;
  const geo = new T.PlaneGeometry(w, d, w / 4, d / 4)
    .rotateX(-Math.PI / 2)
    .translate((xmin + xmax) / 2, 0, (zmin + zmax) / 2);
  const { position, uv } = geo.attributes;
  const colors = new Float32Array(position.count * 3);
  const color = new T.Color();
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i);
    position.setY(i, height(x, z));
    uv.setXY(i, x / 11, -z / 11);
    color
      .set(x < xmin + 42 ? sand : grass)
      .multiplyScalar(0.9 + 0.18 * rand())
      .toArray(colors, i * 3);
  }
  geo.setAttribute("color", new T.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const land = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
  );
  land.receiveShadow = true;
  const verts = [],
    coords = [],
    indices = [];
  function quad(a, b, c, d) {
    const base = verts.length / 3;
    for (const [x, z] of [a, b, c, d]) {
      verts.push(x, 0.006, z);
      coords.push(x / 5, -z / 5);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  function rectangle(a, b, s, n) {
    quad([a, s], [a, n], [b, n], [b, s]);
  }
  const { runway: r, circuit: c, pad, roads } = layout;
  rectangle(r.x - r.width / 2, r.x + r.width / 2, r.start, r.end);
  for (const road of roads) rectangle(...road);
  function arc(x, z, radius, halfWidth, from, to) {
    const point = (a, r) => [x + Math.cos(a) * r, z + Math.sin(a) * r];
    const outer = radius + halfWidth,
      inner = radius - halfWidth;
    for (let i = 0; i < 100; i++) {
      const a = from + (i * (to - from)) / 100,
        b = from + ((i + 1) * (to - from)) / 100;
      quad(point(a, outer), point(a, inner), point(b, inner), point(b, outer));
    }
  }
  arc(pad.x, pad.z, pad.radius / 2, pad.radius / 2, 0, Math.PI * 2);
  for (const sign of [-1, 1]) {
    const x = c.x + sign * c.radius;
    rectangle(x - c.width / 2, x + c.width / 2, c.start, c.end);
  }
  arc(c.x, c.end, c.radius, c.width / 2, 0, Math.PI);
  arc(c.x, c.start, c.radius, c.width / 2, Math.PI, Math.PI * 2);
  const paved = new T.BufferGeometry();
  paved.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  paved.setAttribute("uv", new T.Float32BufferAttribute(coords, 2));
  paved.setIndex(indices);
  paved.computeVertexNormals();
  const road = new T.Mesh(
    paved,
    new T.MeshStandardMaterial({
      color: asphalt,
      polygonOffset: true,
      polygonOffsetFactor: 0,
      polygonOffsetUnits: -1,
    }),
  );
  road.receiveShadow = true;
  scene.add(land, road);
  return { land, road };
}
