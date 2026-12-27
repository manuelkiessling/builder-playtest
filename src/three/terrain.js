import * as T from "three";
export function terrain(scene, height, road, asphalt, sand, grass, rand) {
  // A single terrain mesh paints the roads directly onto the elevation field.
  const geo = new T.PlaneGeometry(208, 264, 208, 264)
    .rotateX(-Math.PI / 2)
    .translate(24, 0, 58);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)));
  const ground = geo.toNonIndexed(),
    points = ground.attributes.position,
    colors = [];
  for (let i = 0; i < points.count; i += 3) {
    let x =
      Math.floor(
        (points.getX(i) + points.getX(i + 1) + points.getX(i + 2)) / 3,
      ) + 0.5;
    let z =
      Math.floor(
        (points.getZ(i) + points.getZ(i + 1) + points.getZ(i + 2)) / 3,
      ) + 0.5;
    let color = new T.Color(
      road(x, z) ? asphalt : x < -69 ? sand : grass,
    ).multiplyScalar(0.91 + 0.14 * rand());
    for (let j = 0; j < 3; j++) colors.push(...color.toArray());
  }
  ground.computeVertexNormals();
  ground.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  let floor = new T.Mesh(
    ground,
    new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
  );
  floor.receiveShadow = true;
  scene.add(floor);
  return floor;
}
