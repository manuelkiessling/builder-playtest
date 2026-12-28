import { patches } from "../patches.js";
import * as T from "three";

// Enough overlap for a moving chase camera. Real branches and needles
// fade in over the permanent crown. Reversing never changes the silhouette.
export function detailWeight(distance, height) {
  const end = 30 + height * 1.5;
  return 1 - T.MathUtils.smoothstep(distance, end - 16, end);
}

// A 4x4 atlas contains six depth slices along Z, six along X, four
// horizontal ones. Each has its own projection rather than a repeated
// silhouette. See tools/bake-foliage.mjs. Geometry is one metre tall.
export function volume(width) {
  const positions = [],
    uv = [],
    indices = [];
  for (let i = 0; i < 16; i++) {
    const top = i >= 12,
      side = i >= 6;
    const depth = top ? 0.5 - (i - 12 + 0.5) / 4 : 0.5 - ((i % 6) + 0.5) / 6;
    const base = positions.length / 3;
    for (const [u, v] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ]) {
      const x = width * (u - 0.5);
      if (top) positions.push(x, 0.5 + depth, width * (0.5 - v));
      else if (side) positions.push(width * depth, v, -x);
      else positions.push(x, v, width * depth);
      uv.push(((i % 4) + u) / 4, (Math.floor(i / 4) + v) / 4);
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function dissolve(material) {
  material.customProgramCacheKey = () => "canopy-branches";
  const shade = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    shade.call(material, shader, renderer);
    shader.vertexShader =
      "attribute float detail; varying float coverage;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n coverage=detail;",
      );
    shader.fragmentShader =
      "varying float coverage;\n" +
      shader.fragmentShader.replace(
        "#include <map_fragment>",
        `
      float threshold=fract(52.982 * fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
      if(threshold >= coverage) discard;
      #include <map_fragment>`,
      );
  };
  return material;
}

function foliage(map) {
  const material = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.42,
  });
  material.onBeforeCompile = (shader) => {
    // Rounded crown normals prevent alternating bright and dark vertical
    // bands. Let some sunlight through on the reverse side of the leaves.
    shader.vertexShader =
      "varying float facing; varying float altitude;\n" +
      shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `#include <beginnormal_vertex>
      vec3 centre=(instanceMatrix*vec4(0.,.5,0.,1.)).xyz;
      vec3 axis=normalize(mat3(instanceMatrix)*normal);
      facing=smoothstep(.15,.64,abs(dot(normalize(cameraPosition-centre),axis)));
      altitude=position.y;
      objectNormal = normalize(vec3(position.x, .26 + .39 * position.y, position.z));`,
      );
    shader.vertexShader = shader.vertexShader.replace(
      "#include <project_vertex>",
      `#include <project_vertex>
      if(facing==0.) gl_Position=vec4(2.,2.,2.,1.);`,
    );
    shader.fragmentShader =
      "varying float facing; varying float altitude;\n" +
      shader.fragmentShader
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
      diffuseColor.rgb *= mix(.59,1.32,altitude)*mix(1.,1.85,1.-diffuseColor.a);
      // Break up the alpha threshold of opaque texels as a slice turns
      // edge-on. The pattern stays anchored to the plant when travelling.
      vec2 cell=floor(vMapUv*1024.);
      float offset=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
      diffuseColor.a *= mix(.10+.31*offset,1.,facing);`,
        )
        .replace(
          "#include <normal_fragment_begin>",
          `#include <normal_fragment_begin>
      normal *= faceDirection;`,
        )
        .replace(
          "#include <opaque_fragment>",
          `outgoingLight += diffuseColor.rgb*vec3(.85,.78,.62);
      #include <opaque_fragment>`,
        );
  };
  return material;
}

// Immutable understory batches. Cull by patch instead of submitting all
// meadow geometry for a camera that sees only a corner of the map.
export function stand(scene, map, width) {
  if (!map) return () => {};
  const geo = volume(width),
    mat = foliage(map),
    patches = new Map();
  const obj = new T.Object3D();
  function add(x, y, z, height, spread, angle, tint) {
    const key = Math.floor(x / 36) + "/" + Math.floor(z / 36);
    if (!patches.has(key)) patches.set(key, []);
    const patch = patches.get(key);
    obj.position.set(x, y, z);
    obj.rotation.y = angle;
    obj.scale.set(spread, height, spread);
    obj.updateMatrix();
    patch.push([obj.matrix.clone(), tint]);
  }
  add.finish = () => {
    for (const patch of patches.values()) {
      const mesh = new T.InstancedMesh(geo, mat, patch.length);
      patch.forEach(([matrix, tint], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, tint);
      });
      mesh.castShadow = width < 2;
      mesh.receiveShadow = true;
      scene.add(mesh);
    }
  };
  return add;
}

export function conifers(scene, trees, height, model, map) {
  const tiles = patches(trees);
  const crown = volume(0.598),
    bark = foliage(map);
  const pose = new T.Object3D();
  // Close branches never extend beyond 51 m, hence at most four tiles.
  const count = tiles
    .map((t) => t.items.length)
    .sort((a, b) => b - a)
    .slice(0, 4)
    .reduce((a, b) => a + b, 0);
  for (const tile of tiles) {
    const proxy = new T.InstancedMesh(crown, bark, tile.items.length);
    proxy.castShadow = proxy.receiveShadow = true;
    scene.add(proxy);
    tile.instances = tile.items.map(({ x, z, h }, i) => {
      const y = height(x, z) - 0.23;
      pose.position.set(x, y, z);
      pose.rotation.y = x * z;
      pose.scale.set(
        h * (1 + 0.21 * Math.sin(z)),
        h,
        h * (1 + 0.21 * Math.cos(x)),
      );
      pose.updateMatrix();
      proxy.setMatrixAt(i, pose.matrix);
      const tint = 0.87 + 0.31 * Math.sin(x * 4.2 + z);
      proxy.setColorAt(i, new T.Color(1.09 * tint, 1.31 * tint, 1.12));
      const sphere = new T.Sphere(new T.Vector3(x, y + 0.5 * h, z), 0.75 * h);
      return { sphere, h, matrix: pose.matrix.clone() };
    });
  }
  const close = [];
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    const scale = 1 / model.userData.size[1];
    geo.scale(scale, scale, scale);
    const mesh = new T.InstancedMesh(geo, dissolve(o.material.clone()), count);
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    close.push(mesh);
    scene.add(mesh);
  });
  function weights(mesh) {
    const attribute = new T.InstancedBufferAttribute(
      new Float32Array(count),
      1,
    );
    attribute.setUsage(T.DynamicDrawUsage);
    mesh.geometry.setAttribute("detail", attribute);
    return attribute;
  }
  const nearWeights = close.map(weights);
  const frustum = new T.Frustum(),
    vp = new T.Matrix4();
  return (camera) => {
    frustum.setFromProjectionMatrix(
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    let n = 0;
    for (const tile of tiles) {
      if (!tile.near(camera.position, 60)) continue;
      for (const { sphere, h, matrix } of tile.instances) {
        const weight = detailWeight(
          sphere.center.distanceTo(camera.position),
          h,
        );

        if (!weight || !frustum.intersectsSphere(sphere)) continue;
        for (let j = 0; j < close.length; j++) {
          close[j].setMatrixAt(n, matrix);
          nearWeights[j].setX(n, weight);
        }
        n++;
      }
    }

    for (const mesh of close) {
      mesh.count = n;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.geometry.attributes.detail.needsUpdate = true;
    }
  };
}
