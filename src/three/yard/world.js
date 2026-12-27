import { ridge } from "./ridge.js";
import { wetSurface } from "./pavement.js";
import { forest, understory, verge as growVerge } from "./trees.js";
// Shipyard. All assets use metres, +Z forward and the same slot origin as Bucht.
import * as T from "three";
import { prop } from "./props.js";
import { group, box, tube, batch, sites } from "../art.js";

import { terrain } from "../terrain.js";

import { surfaces } from "./surfaces.js";
import { workshopProps, roadside } from "./industry.js";

import {
  timber,
  dark,
  metal,
  alloy,
  ivory,
  oxide,
  gold,
  rust,
  finish,
} from "./materials.js";
import { aim, sunOffset, setup, worklights } from "./daylight.js";
function container(g, x, z, col) {
  const c = group(g, x, 0, z);
  box(c, col, 0, 1.3, 0, 5.9, 2.6, 2.36);
  for (let i of [-1, 1]) {
    for (let j = -13; j <= 13; j++)
      box(c, col, j * 0.21, 1.3, i * 1.2, 0.09, 2.44, 0.05);
    for (let j of [-1, 1]) {
      box(c, rust, j * 2.96, 1.31, i * 1.16, 0.11, 2.62, 0.12);
      box(c, metal, i * 2.97, 1.31, j * 0.62, 0.05, 2.33, 0.047);
    }
  }
  for (let j = -13; j <= 13; j++)
    box(c, col, j * 0.21, 2.61, 0, 0.08, 0.05, 2.13);
}
export function landscape(scene) {
  worklights(scene);
  const { concrete } = surfaces;
  scene.background = surfaces.sky ?? new T.Color(0x919495);
  scene.backgroundIntensity = 0.69;
  scene.fog = new T.Fog(0xbfad9a, 20, 69);
  const g = group(scene);
  const pad = new T.Mesh(
    new T.PlaneGeometry(90, 90).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ ...concrete, color: 0xbbbab2, roughness: 1 }),
  );
  const uv = pad.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 25, uv.getY(i) * 25);
  wetSurface(pad.material, scene);
  pad.receiveShadow = true;
  scene.add(pad);
  for (let x = -5; x <= 5; x++) {
    box(g, dark, x * 4, 0.001, 0, 0.017, 0.002, 48);
    box(g, dark, 0, 0.001, x * 4, 48, 0.002, 0.017);
  }
  for (let i = 0; i < 4; i++) {
    const edge = group(g);
    edge.rotation.y = (i * Math.PI) / 2;
    box(edge, gold, 0, 0.006, 4.4, 8.94, 0.008, 0.105);
    for (const j of [-1, 1]) {
      box(edge, dark, 3.72 * j, 0.012, 4.48, 1.15, 0.011, 0.44);
      for (let k = -2; k <= 2; k++)
        box(
          edge,
          gold,
          3.72 * j + k * 0.21,
          0.021,
          4.48,
          0.117,
          0.012,
          0.49,
        ).rotation.y = 0.51;
    }
    for (let j = -4; j <= 4; j++)
      box(edge, alloy, j, 0.012, 4.18, 0.032, 0.01, 0.21);
  }
  for (const i of [-1, 1]) {
    if (i > 0)
      for (let n = -2; n <= 2; n++) {
        container(g, n * 6.17, i * 11, n % 2 ? rust : 0x435456);
        container(g, n * 6.17, i * 14, n % 2 ? 0x524736 : rust);
      }
    for (let n = 0; n < 6; n++)
      tube(
        g,
        n % 2 ? metal : rust,
        i * (9 + n * 0.46),
        0.25,
        -1,
        0.215,
        13,
        0.215,
        24,
      ).rotation.x = Math.PI / 2;
    for (let n = -3; n <= 3; n++)
      box(g, rust, 8 * i, 0.075, n * 2, 0.24, 0.15, 1.94);
  }
  for (const [i, p] of sites.entries()) {
    const depot = group(g, ...p);
    depot.rotation.y = i * 0.31 - 0.24;
    for (let j = -4; j <= 4; j++)
      box(depot, 0x846443, j * 0.195, 0.134, 0, 0.17, 0.066, 1.55);
    for (let j = -1; j <= 1; j++) {
      box(depot, timber, 0, 0.05, j * 0.66, 1.77, 0.1, 0.137);
      if (i === 2 && prop("old_tyre")) continue;
      if (i === 0) {
        for (let k = 0; k < 4; k++)
          box(
            depot,
            k % 2 ? rust : metal,
            j * 0.5,
            0.21 + k * 0.1,
            0,
            0.46,
            0.085,
            1.45,
          ).rotation.y = 0.023 * k;
      } else if (i === 1) {
        tube(depot, rust, j * 0.53, 0.66, 0, 0.23, 0.96, 0.23, 28);
        for (let k = 0; k < 4; k++)
          tube(
            depot,
            metal,
            j * 0.53,
            0.23 + 0.282 * k,
            0,
            0.245,
            0.038,
            0.245,
            28,
          );
      } else {
        for (let k = 0; k < (j === 1 ? 2 : 4); k++) {
          tube(
            depot,
            dark,
            j * 0.56,
            0.319 + k * 0.216,
            0,
            0.278,
            0.21,
            0.278,
            24,
          );
          tube(
            depot,
            metal,
            j * 0.56,
            0.428 + k * 0.216,
            0,
            0.143,
            0.012,
            0.143,
            24,
          );
        }
      }
    }
  }
  batch(finish(g));
  workshopProps(scene, sites);
}
export function coast({ height, stations, road, trees, sheds }, renderer) {
  const { meadow, sky, environment } = surfaces;
  const scene = new T.Scene(),
    g = group(scene),
    sun = setup(scene);
  Object.assign(sun.shadow.camera, {
    left: -23,
    right: 23,
    top: 23,
    bottom: -23,
    far: 110,
  });

  aim(scene, sun, sunOffset);
  scene.add(sun.target);
  scene.fog = new T.FogExp2(0xb3a99a, 0.0075);
  scene.background = sky ?? environment ?? new T.Color(0xd4cbbf);
  scene.backgroundBlurriness = 0;
  scene.backgroundIntensity = 0.69;
  let seed = 341;
  const ground = terrain(
    scene,
    height,
    road,
    0xc3bdb3,
    0xd3c0a3,
    0xb3ba95,
    () => (seed = (seed * 16807) % 2147483647) / 2147483647,
  );
  box(g, 0x3c5456, 0, -3.3, 40, 600, 0.3, 600);
  // Keep the two ground materials to two draw calls. Texture density is in metres.
  const geo = ground.geometry;
  const { position, uv } = geo.attributes;
  const pavement = [],
    verge = [];
  for (let i = 0; i < position.count; i += 3) {
    const x =
      Math.floor(
        (position.getX(i) + position.getX(i + 1) + position.getX(i + 2)) / 3,
      ) + 0.5;
    const z =
      Math.floor(
        (position.getZ(i) + position.getZ(i + 1) + position.getZ(i + 2)) / 3,
      ) + 0.5;
    const paved = road(x, z);
    const scale = paved ? 5 : 11;
    for (let j = i; j < i + 3; j++)
      uv.setXY(j, position.getX(j) / scale, -position.getZ(j) / scale);
    (paved ? pavement : verge).push(i, i + 1, i + 2);
  }
  geo.setIndex(pavement.concat(verge));
  geo.addGroup(0, pavement.length, 0);
  geo.addGroup(pavement.length, verge.length, 1);
  Object.assign(ground.material, surfaces.road, { flatShading: false });
  wetSurface(ground.material);
  ground.material = [
    ground.material,
    new T.MeshStandardMaterial({ map: meadow ?? null, vertexColors: true }),
  ];
  for (let z = -28; z < 142; z += 2) {
    for (const i of [-1, 1, 0]) {
      const x = 4.75 * i;
      const line = box(
        g,
        i ? ivory : gold,
        x,
        height(x, z) + 0.034,
        z,
        i ? 0.065 : 0.16,
        0.023,
        i ? 2.02 : 1,
      );
      line.rotation.x = (height(x, z - 1) - height(x, z + 1)) * 0.5;
      if (i && z % 10 === 0) {
        const post = group(g, i * 5.7, height(i * 5.7, z), z);
        box(post, dark, 0, 0.64, 0, 0.22, 1.4, 0.22);
        box(post, oxide, 0, 1.21, 0, 0.23, 0.27, 0.23);
      }
    }
  }
  const updateVegetation = forest(scene, trees, height);
  ridge(scene, surfaces.fir_sapling_medium);
  growVerge(scene, height, road);
  understory(scene, { height, road, trees, sheds, stations });
  roadside(scene, { height, trees, sheds, stations });
  for (const { x, z, resource, terminalX } of stations) {
    const terminal = group(g, terminalX, height(terminalX, z), z);
    tube(terminal, gold, 0, 1.18, 0, 0.75, 2.4, 0.75, 6);
    for (let i = 0; i < 5; i++)
      tube(terminal, dark, 0, i * 0.46 + 0.14, 0, 0.79, 0.19, 0.79, 6);
    for (let i = 0; i < 3; i++)
      for (let j of [-1, 1])
        box(
          terminal,
          gold,
          j * 0.34,
          3 + i * 0.51,
          0,
          0.91,
          0.16,
          0.13,
        ).rotation.z = j * 0.53;
    if (resource) {
      const a = resource === 1 ? x + 15 : x - 18,
        b = resource === 1 ? z - 5 : z + 5;
      const mast = group(g, a, height(a, b), b);
      const radius = resource === 1 ? 1 : 3,
        h = resource === 1 ? 24 : 19;
      tube(mast, metal, 0, h / 2, 0, radius, h, radius, 8);
      for (let i = 0; i < 8; i++)
        tube(
          mast,
          oxide,
          0,
          h - i * 0.68,
          0,
          radius * 1.04,
          0.16,
          radius * 1.04,
          8,
        );
    }
  }
  for (let i = 0; i < 4; i++) {
    box(g, dark, 11.8, height(10, 44) + 0.32 + i * 0.7, 44, 4.6, 0.68, 5.7);
    box(
      g,
      timber,
      11.8,
      height(10, 44) + 0.32 + i * 0.7,
      41.1,
      4.55,
      0.09,
      0.08,
    );
  }
  batch(finish(g));
  return { scene, sun, updateVegetation };
}
