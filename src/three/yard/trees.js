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
      tmp.scale.set(h * (0.38 + random() * 0.24), h, 1);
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
// Render a distant cutout from the same model and light as the near mesh.
// One bake per world, no offline sprite dependency or simulation state.
export function forest(scene, trees, height, renderer) {
  const tree = prop("fir_sapling_medium");
  if (!tree || !renderer) return fallback(scene, trees, height);
  const h = tree.userData.size[1],
    w = h * 0.64;
  const stage = new T.Scene();
  stage.environment = scene.environment;
  stage.environmentRotation.copy(scene.environmentRotation);
  stage.environmentIntensity = scene.environmentIntensity;
  for (const o of scene.children)
    if (o.isLight) {
      const light = o.clone();
      light.castShadow = false;
      stage.add(light);
    }
  const camera = new T.OrthographicCamera(
    -w / 2,
    w / 2,
    h / 2,
    -h / 2,
    0.1,
    32,
  );
  camera.position.set(0, h / 2, 10);
  stage.add(tree);
  const target = new T.WebGLRenderTarget(512, 800, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
    samples: 4,
  });
  const alpha = renderer.getClearAlpha(),
    prior = renderer.getRenderTarget();
  renderer.setRenderTarget(target);
  renderer.setClearAlpha(0);
  renderer.render(stage, camera);
  renderer.setRenderTarget(prior);
  renderer.setClearAlpha(alpha);
  const geo = new T.PlaneGeometry(w, h).translate(0, h / 2, 0);
  const leaf = new T.MeshBasicMaterial({
    map: target.texture,
    side: T.DoubleSide,
    alphaTest: 0.12,
  });
  const far = new T.Group();
  for (let j = 0; j < 3; j++) {
    const card = new T.Mesh(geo, leaf);
    card.rotation.y = (j * Math.PI) / 3;
    card.castShadow = true;
    far.add(card);
  }
  for (const { x, z, h: heightMetres } of trees) {
    const lod = new T.LOD();
    lod.position.set(x, height(x, z) - 0.23, z);
    lod.rotation.y = x * z;
    const scale = heightMetres / h;
    lod.scale.set(
      scale * (1 + 0.21 * Math.sin(z)),
      scale,
      scale * (1 + 0.21 * Math.cos(x)),
    );
    const close = tree.clone();
    close.visible = false;
    lod.addLevel(close, 0);
    lod.addLevel(far.clone(), 15, 0.12);
    scene.add(lod);
  }
}

// Irregular tufts with darker roots and pale seed heads where the asphalt
// meets the verge. Short batches keep distant shadow and camera work local.
export function verge(scene, height, road) {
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
  for (let start = -30; start < 142; start += 16) {
    const coords = [],
      colors = [];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 980; i++) {
        const distance = rand() ** 1.5 * 8;
        const x = side * (4.97 + distance),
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
          const width = 0.017 + rand() * 0.025,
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
