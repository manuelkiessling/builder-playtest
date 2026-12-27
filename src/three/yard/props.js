import * as T from "three";
export const catalog = [
  "fir_sapling_medium",
  "barrel_03",
  "concrete_road_barrier",
  "covered_car",
  "grass_medium_02",
  "industrial_storage_cart",
  "metal_jerrycan_green",
  "metal_tool_chest",
  "modular_chainlink_fence",
  "modular_factory_facade",
  "old_tyre",
  "overhead_crane",
  "portable_generator",
  "portable_searchlight",
  "portable_welding_cart",
  "power_box_01",
  "rock_moss_set_01",
  "rusted_wheel_rim_01",
  "shrub_02",
  "shrub_03",
  "street_lamp_01",
  "tool_cart",
  "wooden_crate_01",
];
const raw = new Map(),
  templates = new Map();
export function loadProps(url, names, anisotropy) {
  let loader;
  const getLoader = () =>
    (loader ??= import("three/addons/loaders/GLTFLoader.js").then(
      ({ GLTFLoader }) => new GLTFLoader(),
    ));
  return names.map((name) => async () => {
    const { scene } = await (await getLoader()).loadAsync(url(name + ".glb"));
    scene.traverse((o) => {
      if (!o.isMesh) return;
      if (o.morphTargetInfluences?.length) {
        // Static variants are frozen at their authored weights before instancing.
        const geo = o.geometry.clone(),
          position = geo.attributes.position,
          p = new T.Vector3();
        for (let i = 0; i < position.count; i++) {
          o.getVertexPosition(i, p);
          position.setXYZ(i, p.x, p.y, p.z);
        }
        geo.morphAttributes = {};
        geo.computeVertexNormals();
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
        o.geometry = geo;
        o.updateMorphTargets();
      }
      o.receiveShadow = o.castShadow = true;
      if (/^(fir_|grass_|shrub_)/.test(name)) {
        o.material.transparent = false;
        o.material.depthWrite = true;
        o.material.alphaTest = 0.19;
      }
      if (o.material.map) o.material.map.anisotropy = anisotropy;
      if (o.material.alphaTest > 0) o.material.alphaToCoverage = true;
    });
    raw.set(name, scene);
  });
}
// Nail the origin to the centre of the base. Source meshes, including compound
// glTF nodes, may have arbitrary pivots and non-identity parent transforms.
export function prop(name, section = "") {
  const key = name + "/" + section;
  if (!templates.has(key)) {
    const source = raw.get(name);
    if (!source) return;
    const node = section ? source.getObjectByName(section) : source;
    if (!node) return;
    source.updateMatrixWorld(true);
    const pivot = new T.Group(),
      model = node.clone();
    if (section)
      node.matrixWorld.decompose(model.position, model.quaternion, model.scale);
    const box = new T.Box3().setFromObject(model);
    model.position.sub(box.getCenter(new T.Vector3()).setY(box.min.y));
    pivot.add(model);
    pivot.userData.size = box.getSize(new T.Vector3()).toArray();
    templates.set(key, pivot);
  }
  return templates.get(key).clone();
}
export function place(parent, name, x, y, z, yaw = 0, scale = 1, section) {
  const obj = prop(name, section);
  if (!obj) return;
  obj.position.set(x, y, z);
  obj.rotation.y = yaw;
  if (Array.isArray(scale)) obj.scale.set(...scale);
  else obj.scale.setScalar(scale);
  parent.add(obj);
  return obj;
}
// Bake static props into batches by geometry and material; moving parts and
// interaction targets are intentionally never registered in this collection.
export function instances(parent) {
  const root = new T.Group();
  return {
    place: (...args) => place(root, ...args),
    finish() {
      const batches = new Map();
      root.updateMatrixWorld();
      root.traverse((o) => {
        if (!o.isMesh) return;
        const p = o.matrixWorld.elements;
        const key = [
          o.geometry.uuid,
          o.material.uuid,
          Math.floor(p[12] / 32),
          Math.floor(p[14] / 32),
        ].join(":");
        if (!batches.has(key)) batches.set(key, { o, matrices: [] });
        batches.get(key).matrices.push(o.matrixWorld);
      });
      for (const { o, matrices } of batches.values()) {
        const mesh = new T.InstancedMesh(
          o.geometry,
          o.material,
          matrices.length,
        );
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
        mesh.castShadow = mesh.receiveShadow = true;
        parent.add(mesh);
      }
    },
  };
}
