import { instances, prop, place } from "./props.js";
import { group, box } from "../art.js";

// Factory facade pieces share the same 3 m grid in the source files.
// Wall faces point along -Z. A whole bay fits inside one existing shed.
export function facade(parent, x, y, z, yaw = 0) {
  const f = group(parent, x, y, z);
  f.rotation.y = yaw;
  const asset = "modular_factory_facade";
  const brick = prop(asset, "wall_standard_standard_01");
  if (!brick) return false;
  const wall = (key, x, y, z, angle = 0) =>
    place(f, asset, x, y, z, angle, 1, key);
  for (let level = 0; level < 2; level++) {
    const base = level * 3;
    for (let i = -1; i <= 1; i++) {
      wall("wall_standard_standard_01", i * 3, base, 3.8, Math.PI);
      if (level === 0 && i !== 1) continue;
      wall("wall_window_centered_large_01", i * 3, base, -3.78);
      wall("window_centered_large_01", i * 3, base + 0.59, -3.78);
    }
    for (let sign of [-1, 1]) {
      for (let k = -1; k <= 1; k++) {
        const angle = (-sign * Math.PI) / 2;
        const b = wall(
          "wall_window_centered_large_01",
          4.4 * sign,
          base,
          k * 2.52,
          angle,
        );
        if (b) b.scale.x = 0.84;
        const glass = wall(
          "window_centered_large_01",
          4.4 * sign,
          base + 0.59,
          k * 2.52,
          angle,
        );
        if (glass) glass.scale.x = 0.84;
      }
    }
  }
  wall("wall_door_garage_door_01", -1.5, 0, -3.78);
  wall("door_garage_door_01", -1.5, 0, -3.85);
  for (let i = -1; i <= 1; i++)
    wall("cornice02_standard_standard_01", i * 3, 5.92, -3.95);
  box(f, 0x272b2c, 0, 6.12, 0, 9.34, 0.22, 8.2);
  box(f, 0x292a28, 0, 2.4, 0, 8.69, 5.9, 7.24);
  place(f, "power_box_01", 3.93, 0.74, -4.13, Math.PI);
  return true;
}
function fence(p, n, x, z, angle) {
  const c = group(p, x, 0, z);
  c.rotation.y = angle;
  for (let i = 0; i < n; i++) {
    place(
      c,
      "modular_chainlink_fence",
      2 * i + 1,
      0.05,
      0,
      0,
      1,
      "modular_chainlink_fence_double",
    );
    place(
      c,
      "modular_chainlink_fence",
      2 * i,
      0,
      0,
      0,
      1,
      "modular_chainlink_fence_post",
    );
  }
}
export function workshopProps(scene, sites) {
  const { place: add, finish } = instances(scene);
  const root = group(scene);
  for (const sign of [-1, 1]) {
    for (const z of [-18, 0, 9, 18])
      facade(root, sign * 27, -0.28, z, (sign * Math.PI) / 2);
  }
  for (let i = -1; i <= 1; i++) facade(root, i * 9, -0.08, -15, Math.PI);
  for (let i of [-1, 1]) {
    fence(root, 12, 13 * i, 12, Math.PI / 2);
    add("overhead_crane", i * 10, 1.78, -10, Math.PI / 2);
    for (let x of [-1, 1])
      for (let z of [-1, 1]) {
        box(
          root,
          0x464339,
          i * 10 + x * 1.41,
          2.9,
          -10 + z * 5.88,
          0.27,
          5.8,
          0.29,
        );
      }
    for (let j = 0; j < 4; j++)
      add("concrete_road_barrier", i * (5.1 + j * 1.56), 0, 7, 0.035 * j);
  }
  add("covered_car", -7.42, 0, -4.44, 0.35);
  add("industrial_storage_cart", -5.57, 0.01, -1.15, 0.42);
  add("portable_welding_cart", -5.86, 0, 1.33, -0.94);
  add("tool_cart", 5.4, 0, -3.88, -0.5);
  add("metal_tool_chest", 5.38, 0, -2.74, 0.35);
  add("power_box_01", 4.69, 0, -3.16, 1.35);
  add("portable_generator", 5.73, 0, 3.21, -0.37);
  add("metal_jerrycan_green", 5.12, 0, 3.3, 0.24);
  for (let i = 0; i < 5; i++) {
    add(
      "barrel_03",
      -3.23 + (i % 3) * 0.65,
      0.01,
      -6.8 - Math.floor(i / 3) * 0.68,
      i * 2.37,
    );
    add(
      "wooden_crate_01",
      2.55 + (i % 2) * 0.94,
      0.35 * Math.floor(i / 2),
      -6.86,
      i * 0.09,
    );
  }
  for (const i of [-1, 1]) {
    add("street_lamp_01", i * 8.46, 0, -6.33, i * 0.95);
    add("concrete_road_barrier", i * 6.86, 0, 6.06, 0.04);
  }
  for (let i = 0; i < 3; i++) {
    const [x, , z] = sites[i];
    if (i === 2) {
      for (let j = 0; j < 3; j++) {
        const tyre = add("old_tyre", x, 0.29 + 0.286 * j, z, 0.03 * j, 1.8);
        if (tyre) tyre.rotation.x = Math.PI / 2;
      }
      add("old_tyre", x + 0.5, 0.17, z + 0.52, 0.35, 1.65);
      add("rusted_wheel_rim_01", x - 0.5, 0.16, z + 0.58, 0.42, 1.55);
    }
    if (i === 0) add("metal_tool_chest", x + 0.24, 0.56, z, 0.14);
  }
  finish();
}
export function roadside(
  scene,
  { height, localTrees: trees, sheds, stations, road, layout },
) {
  const { place: add, finish } = instances(scene);
  for (const [x, z] of sheds) {
    if (
      !facade(
        scene,
        x,
        height(x, z) - 0.23,
        z,
        x < 0 ? -Math.PI / 2 : Math.PI / 2,
      )
    ) {
      box(scene, 0x604e40, x, height(x, z) + 2, z, 9, 5, 8);
    }
  }
  let seed = 341;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const sign of [-1, 1]) {
    for (let z = 12; z < 137; z += 3.8) {
      if (Math.abs(z - 108) < 7 || Math.abs(z - 124) < 7) continue;
      for (let j = 0; j < 4; j++) {
        const x = (layout.runway.width / 2 + 1 + rand() ** 2 * 5) * sign,
          t = z + rand() * 2.2;
        if (road(x, t, 0.6)) continue;
        add(
          j === 3 ? "shrub_03" : "grass_medium_02",
          x,
          height(x, t) - 0.056,
          t,
          rand() * 6.28,
          1 + rand() * 1.04,
        );
      }
    }
    for (let i = 0; i < 19; i++) {
      const x = sign * (10.3 + rand() * 12),
        z = 12 + rand() * 28;
      if (!road(x, z, 1.3))
        add(
          "shrub_02",
          x,
          height(x, z) - 0.13,
          z,
          rand() * 6.28,
          0.6 + rand() * 0.82,
        );
    }
    for (let j = 0; j < 4; j++) {
      const x = sign * 24,
        z = j * 24 + 9;
      if (road(x, z, 1)) continue;
      add(
        "street_lamp_01",
        x,
        height(x, z) - 0.09,
        z,
        (-sign * Math.PI) / 2,
        1.24,
      );
    }
  }
  for (const [i, t] of trees.entries()) {
    if (i % 10 === 0)
      add(
        "shrub_02",
        t.x + 0.28,
        height(t.x, t.z) - 0.14,
        t.z,
        rand() * 6,
        0.7 + rand() * 0.65,
      );
    if (i % 17 === 2)
      add(
        "rock_moss_set_01",
        t.x,
        height(t.x, t.z) - 0.36,
        t.z,
        rand() * 6,
        0.66,
        "rock_moss_set_01_rock01",
      );
  }
  for (const { terminalX: x, z } of stations) {
    add("metal_jerrycan_green", x - 0.35, height(x, z) + 0.02, z - 0.54, -0.22);
    add("wooden_crate_01", x + 0.28, height(x, z), z - 0.5, 0.25);
  }
  finish();
}
