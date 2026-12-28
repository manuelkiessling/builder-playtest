import * as T from "three";

// Three crossed cutouts per tree. A stable seed keeps the silhouette intact
// when a trip starts again. No output of this step feeds back into the map.
function fallback(scene, trees, height) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  let seed = 381;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.lineCap = "round";
  for (let i = 0; i < 115; i++) {
    const y = 790 - i * 6.8 + random() * 11;
    const radius =
      (0.18 + random() * 0.82) * (16 + Math.pow(y / 800, 0.8) * 199);
    const sign = i % 2 ? -1 : 1;
    const drop = random() * 0.48 - 0.12;
    const tone = 13 + random() * 15;
    for (let j = 0; j < 90; j++) {
      const t = j / 90;
      const x = 256 + sign * t * radius;
      const base = y + drop * t * radius + Math.sin(t * 3) * radius * 0.16;
      const len = (1.15 - t) * (0.3 + random() * 0.7) * (10 + radius * 0.31);
      const stem = sign * len * (random() * 0.9 + 0.35);
      const dy = len * (random() * 1.9 - 1);
      ctx.strokeStyle =
        "hsl(" + (84 + random() * 37) + " 23% " + (tone + t * 7) + "%)";
      ctx.lineWidth = 2 + random() * 5;
      ctx.beginPath();
      ctx.moveTo(x, base);
      ctx.lineTo(x + stem, base + dy);
      ctx.stroke();
      ctx.lineWidth = 1.6;
      for (let k = 0; k < 8; k++) {
        ctx.beginPath();
        ctx.moveTo(x + (stem * k) / 8, base + (dy * k) / 8);
        ctx.lineTo(
          x + (stem * k) / 8 + sign * random() * 9,
          base + (dy * k) / 8 + random() * 17 - 9,
        );
        ctx.stroke();
      }
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const crowns = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshStandardMaterial({
      map,
      alphaTest: 0.31,
      side: T.DoubleSide,
      roughness: 1,
    }),
    trees.length * 3,
  );
  const trunks = new T.InstancedMesh(
    new T.CylinderGeometry(0.016, 0.245, 1, 7),
    new T.MeshStandardMaterial({ color: 0x58493b }),
    trees.length,
  );
  const tmp = new T.Object3D();
  trees.forEach(({ x, z, h }, i) => {
    tmp.position.set(x, height(x, z) + h * 0.49, z);
    tmp.scale.set(1, h, 1);
    tmp.rotation.set(0, 0, 0);
    tmp.updateMatrix();
    trunks.setMatrixAt(i, tmp.matrix);
    const hue = new T.Color().setHSL(
      0.23 + random() * 0.08,
      0.16,
      0.53 + random() * 0.38,
    );
    for (let j = 0; j < 3; j++) {
      tmp.scale.set(h * (0.53 + random() * 0.22), h, 1);
      tmp.rotation.y = x * z + (j * Math.PI) / 3;
      tmp.updateMatrix();
      crowns.setMatrixAt(i * 3 + j, tmp.matrix);
      crowns.setColorAt(i * 3 + j, hue);
    }
  });
  crowns.castShadow = trunks.castShadow = true;
  scene.add(crowns, trunks);
}

import { prop } from "./props.js";
import { surfaces } from "./surfaces.js";
import { conifers, stand } from "./canopy.js";
export function forest(scene, trees, height) {
  const tree = prop("fir_sapling_medium"),
    map = surfaces.fir_sapling_medium;
  if (!tree || !map) return fallback(scene, trees, height);
  return conifers(scene, trees, height, tree, map);
}

// Irregular tufts with darker roots and pale seed heads where the asphalt
// meets the verge. Short batches keep distant shadow and camera work local.
export function verge(scene, height, road, layout) {
  const tufts = 240;
  let seed = 43021;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const material = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 1,
  });
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      "outgoingLight+=diffuseColor.rgb*vec3(.39,.28,.13);\n#include <opaque_fragment>",
    );
  };
  for (
    let start = layout.runway.start;
    start < layout.runway.end;
    start += 16
  ) {
    const coords = [],
      colors = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < tufts; i++) {
        const distance = rand() ** 1.5 * 8;
        const x = side * (layout.runway.width / 2 + distance),
          z = start + rand() * 16;
        if (road(x, z)) continue;
        const variation = 0.72 + 0.23 * Math.sin(z * 0.57 + x) + rand() * 0.32;
        const size =
          (0.07 + rand() ** 2 * 0.43) * Math.min(1, distance * 2) * variation;
        const col = new T.Color().setHSL(
          0.145 + rand() * 0.092,
          0.25 + rand() * 0.27,
          0.26 + rand() * 0.26,
        );
        for (let j = 0; j < 9; j++) {
          const dx = rand() - 0.5,
            dz = rand() - 0.5,
            px = x + dx * 0.38,
            pz = z + dz * 0.38;
          const y = height(px, pz) - 0.02;
          const width = 0.008 + rand() * 0.014,
            angle = rand() * 6.28;
          const u = Math.sin(angle) * width,
            v = Math.cos(angle) * width;
          coords.push(
            px - u,
            y,
            pz - v,
            px + u,
            y,
            pz + v,
            px + dx * size,
            y + size * (0.6 + 0.7 * rand()),
            pz + dz * size,
          );
          for (const k of [0.17, 0.19, 0.81])
            colors.push(col.r * k, col.g * k, col.b * k);
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(coords, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const grass = new T.Mesh(geo, material);
    grass.receiveShadow = true;
    scene.add(grass);
  }
}

// Suckers and leaf clusters have no rigid trunk. Anchor the taller growth
// to mapped trees. Leave all terminals, doors and intersections clear.
export function understory(
  scene,
  { height, road, localTrees: trees, sheds, stations, layout },
) {
  const leaves = stand(scene, surfaces.tree_small_02, 0.942);
  const grass = stand(scene, surfaces.grass_medium_01, 2.23);
  const weed = stand(scene, surfaces.weed_plant_02, 4.015);
  let seed = 81293;
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const palette = [
    0xe0ceba, 0xfdd782, 0xbcc4a1, 0xc0ad8e, 0xffad6a, 0xadc2b1,
  ].map((c) => new T.Color(c).multiplyScalar(1.52));
  const clear = (x, z) =>
    !road(x, z) &&
    !stations.some((t) => Math.hypot(x - t.terminalX, z - t.z) < 3) &&
    !sheds.some(([a, b]) => Math.abs(a - x) < 5.4 && Math.abs(z - b) < 5.4);
  function shrub(x, z, h) {
    const tint = palette[Math.floor(r() * palette.length)];
    leaves(
      x,
      height(x, z) - h * 0.32,
      z,
      h,
      h * (0.83 + r() * 0.43),
      r() * 6.28,
      tint,
    );
  }
  for (const { x, z, h } of trees) {
    if (!clear(x, z)) continue;
    if (r() < 0.29) shrub(x, z, h * (0.78 + r() * 0.72));
    for (let i = 0; i < 2; i++) {
      const a = x + r() * 7 - 3.5,
        b = z + r() * 7 - 3.5;
      if (clear(a, b)) shrub(a, b, 0.62 + r() * 2.4);
    }
  }
  // Alternate dense thickets and breaks along the main and side roads.
  function bank(x, z, d) {
    if (!clear(x, z)) return;
    const density =
      0.47 +
      0.23 * Math.cos(x * 0.68 + z * 0.37) +
      0.19 * Math.sin(0.28 * x - 0.41 * z);
    if (d > 2.65 && r() < density ** 2 * 0.22) {
      const h = (0.72 + r() * 1.85) * (0.5 + density);
      shrub(x, z, h);
      if (clear(x + 0.66, z + 1)) shrub(x + 0.66, z + 1, h * 0.68);
    }
    const size = (0.19 + r() * 0.6) * (0.35 + density) * Math.min(d + 0.13, 1);
    const tint = palette[Math.floor(r() * 4)];
    if (r() < 0.21)
      weed(
        x,
        height(x, z) - 0.06,
        z,
        size * 0.74,
        size * 0.43,
        r() * 6.28,
        tint,
      );
    else grass(x, height(x, z) - 0.055, z, size, size * 0.8, r() * 6.28, tint);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2400; i++) {
      const d = r() ** 1.5 * 10;
      bank(
        side * (layout.runway.width / 2 + d),
        r() * (layout.runway.end - layout.runway.start) + layout.runway.start,
        d,
      );
    }
    for (const cross of [0, layout.circuit.end]) {
      for (let i = 0; i < 1100; i++) {
        const d = r() ** 1.6 * 7;
        bank(r() * 220 - 80, cross + side * (6 + d), d);
      }
    }
  }
  for (const patch of [leaves, grass, weed]) patch.finish?.();
}
