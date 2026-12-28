import * as T from "three";

const size = 256;
const detail = 4;
const distant = 16;

// Both resolutions share the same 4 m perimeter. Subdivide only the
// outer edges of coarse triangles, so neighbouring tiles cannot open cracks.
function grid(step) {
  const geo = new T.PlaneGeometry(size, size, size / step, size / step)
    .rotateX(-Math.PI / 2)
    .translate(size / 2, 0, size / 2);
  if (step === detail) return geo;
  const pos = Array.from(geo.attributes.position.array),
    indices = [];
  const original = geo.index.array;
  for (let i = 0; i < original.length; i += 3) {
    const ring = [];
    for (let k = 0; k < 3; k++) {
      const a = original[i + k],
        b = original[i + ((k + 1) % 3)];
      const x = pos[3 * a],
        z = pos[3 * a + 2],
        dx = pos[3 * b] - x,
        dz = pos[3 * b + 2] - z;
      ring.push(a);
      if (
        (dx === 0 && (x === 0 || x === size)) ||
        (dz === 0 && (z === 0 || z === size))
      ) {
        for (let j = detail; j < step; j += detail) {
          ring.push(pos.length / 3);
          pos.push(x + (dx * j) / step, 0, z + (dz * j) / step);
        }
      }
    }
    if (ring.length === 3) indices.push(...ring);
    else {
      const centre = pos.length / 3;
      const mean = (axis) =>
        ring.reduce((sum, id) => sum + pos[id * 3 + axis], 0) / ring.length;
      pos.push(mean(0), 0, mean(2));
      ring.forEach((v, j) =>
        indices.push(centre, v, ring[(j + 1) % ring.length]),
      );
    }
  }
  geo.setIndex(indices);
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute(
    "uv",
    new T.BufferAttribute(new Float32Array((pos.length / 3) * 2), 2),
  );
  geo.deleteAttribute("normal");
  return geo;
}

function landscape(scene, { bounds, height, layout }, sand, grass) {
  const { xmin, xmax, zmin, zmax } = bounds;
  const far = grid(distant),
    near = grid(detail);
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    // At kilometre distances the depth buffer cannot separate millimetres
    // of paint, pavement and soil. Keep the paint at its real depth.
    polygonOffset: true,
    polygonOffsetUnits: 8,
  });
  // Even with depth bias, distant coplanar surfaces can alternate by
  // scanline on a shallow approach. Cut the strips out of the grass.
  const strips = layout.runways.map(
    (r) => new T.Vector4(r.x, r.width / 2, r.start, r.end),
  );
  material.customProgramCacheKey = () => "runway-cutouts-" + strips.length;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.strips = { value: strips };
    shader.vertexShader =
      "varying vec2 site;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nsite = position.xz + modelMatrix[3].xz;",
      );
    shader.fragmentShader =
      `varying vec2 site;
      uniform vec4 strips[${strips.length}];
      ` +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `
      #include <clipping_planes_fragment>
      for(int i=0;i<${strips.length};i++){
        vec4 r=strips[i];
        if(abs(site.x-r.x)<r.y && site.y>r.z && site.y<r.w) discard;
      }`,
      );
  };
  const color = new T.Color();
  function sample(geometry, ox, oz) {
    const geo = geometry.clone();
    const { position, uv } = geo.attributes;
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const x = ox + position.getX(i),
        z = oz + position.getZ(i);
      position.setY(i, height(x, z));
      uv.setXY(i, x / 11, -z / 11);
      // World-locked colour variation survives tile changes and return trips.
      const hash = Math.imul(x, 73856093) ^ Math.imul(z, 19349663);
      color
        .set(x < xmin + 42 ? sand : grass)
        .multiplyScalar(0.9 + (0.18 * ((hash >>> 8) & 255)) / 255)
        .toArray(colors, i * 3);
    }
    geo.setAttribute("color", new T.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    geo.computeBoundingSphere();
    return geo;
  }
  const tiles = [];
  for (let x = xmin - size / 2; x < xmax; x += size)
    for (let z = zmin - size / 2; z < zmax; z += size) {
      const base = sample(far, x, z);
      const mesh = new T.Mesh(base, material);
      mesh.position.set(x, 0, z);
      mesh.receiveShadow = true;
      scene.add(mesh);
      tiles.push({ mesh, base, x, z });
    }
  // The detailed working set follows the camera. Release old GPU buffers
  // on departure, including after fast travel back to the workshop runway.
  function updateTerrain({ position: p }) {
    for (const { mesh, base, x, z } of tiles) {
      const d = Math.hypot(p.x - x - size / 2, p.z - z - size / 2, p.y);
      if (mesh.geometry === base && d < 450) mesh.geometry = sample(near, x, z);
      else if (mesh.geometry !== base && d > 530) {
        mesh.geometry.dispose();
        mesh.geometry = base;
      }
    }
  }
  return { material, updateTerrain };
}

export function terrain(scene, map, asphalt, sand, grass) {
  const { layout } = map;
  const { material, updateTerrain } = landscape(scene, map, sand, grass);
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
  const { runways, circuit: c, pad, roads } = layout;
  for (const r of runways)
    for (let z = r.start; z < r.end; z += 48)
      rectangle(
        r.x - r.width / 2,
        r.x + r.width / 2,
        z,
        Math.min(r.end, z + 48),
      );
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
      polygonOffsetUnits: 3,
    }),
  );
  road.receiveShadow = true;
  scene.add(road);
  return { material, road, updateTerrain };
}
