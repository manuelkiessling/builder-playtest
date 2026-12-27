import * as T from "three";
import { surfaces } from "./surfaces.js";

// Brightest solar pixel shared by the two Industrial Sunset 02 panoramas.
// Longitude = 2π(u-.5), elevation = π(.5-v). Keep sky and IBL in lockstep.
const longitude = 0.625864,
  elevation = 0.039884;
const source = new T.Vector3(
  Math.cos(longitude) * Math.cos(elevation),
  Math.sin(elevation),
  Math.sin(longitude) * Math.cos(elevation),
);
export const sunOffset = new T.Vector3(19, 9, 38);
export function aim(scene, sun, direction) {
  sun.position.copy(direction);
  const worldToProbe = new T.Quaternion();
  // Only adjusting yaw and pitch avoids a roll in the panorama.
  const yaw = longitude - Math.atan2(direction.z, direction.x);
  const aroundY = new T.Quaternion().setFromAxisAngle(
    new T.Vector3(0, 1, 0),
    yaw,
  );
  const sky = source.clone().applyQuaternion(aroundY);
  const raise = new T.Quaternion().setFromUnitVectors(
    sky,
    direction.clone().normalize(),
  );
  worldToProbe.copy(raise.multiply(aroundY)).invert();
  const e = new T.Euler().setFromQuaternion(worldToProbe);
  scene.environmentRotation.set(-e.x, -e.y, -e.z);
  scene.backgroundRotation.copy(scene.environmentRotation);
}
export function setup(scene, compact = false) {
  const { environment } = surfaces;
  scene.environment = environment ?? null;
  scene.environmentIntensity = 0.69;
  scene.add(
    new T.HemisphereLight(0xb2cdff, 0xd99061, environment ? 0.17 : 1.55),
  );
  const sun = new T.DirectionalLight(0xffbf81, 7.2);
  sun.name = "late-sun";
  aim(scene, sun, new T.Vector3(-19, 9, -12));
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -14,
    right: 14,
    top: 14,
    bottom: -14,
    near: 1,
    far: 60,
  });
  sun.shadow.mapSize.setScalar(compact ? 768 : 2048);
  sun.shadow.normalBias = 0.008;
  sun.shadow.bias = -0.000115;
  sun.shadow.radius = 2.1;
  scene.add(sun);
  return sun;
}

// A pair of floodlights on the edge of the service bay. Physical locations
// are fixed in the world so the moving subject and camera can leave the light.
export function worklights(scene, compact = false) {
  for (const [x, z, candela, tint] of [
    [5, 2.52, 77, 0xffd69f],
    [-5.7, 3.8, 31, 0xc0e1ff],
  ]) {
    const stand = new T.Group();
    stand.position.set(x, 0, z);
    scene.add(stand);
    const steel = new T.MeshStandardMaterial({
      color: 0x343834,
      metalness: 0.83,
      roughness: 0.46,
    });
    const paint = new T.MeshStandardMaterial({
      color: 0xc78728,
      metalness: 0.48,
      roughness: 0.51,
    });
    const glass = new T.MeshBasicMaterial({
      color: new T.Color(tint).multiplyScalar(5.5),
    });
    const pole = new T.Mesh(
      new T.CylinderGeometry(0.026, 0.039, 2.63, 12),
      steel,
    );
    pole.position.y = 1.315;
    stand.add(pole);
    for (let i = 0; i < 3; i++) {
      const pivot = new T.Group();
      pivot.rotation.y = (2 * Math.PI * i) / 3;
      stand.add(pivot);
      const foot = new T.Mesh(
        new T.CylinderGeometry(0.019, 0.024, 0.72, 8),
        paint,
      );
      foot.position.set(0.248, 0.26, 0);
      foot.rotation.z = 0.78;
      pivot.add(foot);
    }
    const mount = new T.Group();
    stand.add(mount);
    mount.position.y = 2.61;
    mount.lookAt(0, 0.52, 0);
    for (const i of [-1, 1]) {
      const body = new T.Mesh(new T.BoxGeometry(0.37, 0.259, 0.128), paint);
      body.position.x = 0.197 * i;
      mount.add(body);
      const diffuser = new T.Mesh(
        new T.BoxGeometry(0.328, 0.217, 0.015),
        glass,
      );
      diffuser.position.set(0.197 * i, 0, 0.068);
      mount.add(diffuser);
    }
    const lamp = new T.SpotLight(tint, candela, 12, 0.64, 0.7, 2);
    lamp.position.set(x, 2.61, z);
    lamp.target.position.set(x * 0.15, 0.49, 0);
    lamp.castShadow = !compact && x > 0;
    lamp.shadow.mapSize.set(1024, 1024);
    lamp.shadow.camera.near = 0.35;
    lamp.shadow.bias = -0.00022;
    lamp.shadow.normalBias = 0.008;
    lamp.shadow.radius = 3.6;
    scene.add(lamp, lamp.target);
  }
}
