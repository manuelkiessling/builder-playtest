import * as T from "three";

// Two wooded ridgelines beyond the playable terrain. At the skyline only
// the central slice of the existing atlas is needed, with no shadow pass.
export function ridge(scene, map, bounds) {
  const centerX = (bounds.xmin + bounds.xmax) / 2,
    centerZ = (bounds.zmin + bounds.zmax) / 2;
  const pos = [],
    rgb = [],
    indices = [];
  let seed = 873212;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const count = 1400;
  let forest;
  const pose = new T.Object3D();
  if (map) {
    const plane = new T.PlaneGeometry(0.61, 1).translate(0, 0.5, 0);
    const uv = plane.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) + 2) / 4, uv.getY(i) / 4);
    forest = new T.InstancedMesh(
      plane,
      new T.MeshBasicMaterial({ map, alphaTest: 0.22, side: T.DoubleSide }),
      count * 2,
    );
    scene.add(forest);
  }
  for (const band of [0, 1]) {
    const edgeX = (bounds.xmax - bounds.xmin) / 2 + 48 + band * 51,
      edgeZ = (bounds.zmax - bounds.zmin) / 2 + 48 + band * 47;
    const base = pos.length / 3;
    for (let i = 0; i <= count; i++) {
      const angle = (2 * Math.PI * (i % count)) / count;
      const dx = Math.cos(angle),
        dz = Math.sin(angle);
      const distance = 1 / Math.max(Math.abs(dx) / edgeX, Math.abs(dz) / edgeZ);
      const hill =
        10 +
        band * 15 +
        4 * Math.sin(angle * 7 + band) +
        3 * Math.cos(angle * 13) +
        1.55 * Math.cos(angle * 28 + band) +
        Math.sin(angle * 56);
      if (forest && i < count) {
        const d = distance + 9 + r() * 2;
        pose.position.set(centerX + dx * d, hill - 1.6, centerZ + dz * d);
        pose.rotation.y = Math.PI / 2 - angle;
        const h = 3.5 + 5 * r();
        pose.scale.set(h * (0.94 + r() * 0.6), h, 1);
        pose.updateMatrix();
        forest.setMatrixAt(band * count + i, pose.matrix);
        forest.setColorAt(
          band * count + i,
          new T.Color(band ? 0xbac0c9 : 0x98b4af),
        );
      }
      const tone = new T.Color(band ? 0x59636b : 0x374844).multiplyScalar(
        0.78 + r() * 0.13,
      );
      for (const [y, offset, light] of [
        [-5, 0, 0.4],
        [hill, 9, 0.82],
        [hill + 0.65 + r() * (forest ? 0.54 : 1.75), 11, 1.1],
      ]) {
        pos.push(
          centerX + dx * (distance + offset),
          y,
          centerZ + dz * (distance + offset),
        );
        rgb.push(tone.r * light, tone.g * light, tone.b * light);
      }
      if (i < count)
        for (let k = 0; k < 2; k++) {
          const a = base + 3 * i + k;
          indices.push(a, a + 1, a + 3, a + 3, a + 1, a + 4);
        }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new T.Float32BufferAttribute(rgb, 3));
  geo.setIndex(indices);
  scene.add(
    new T.Mesh(
      geo,
      new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
    ),
  );
}
