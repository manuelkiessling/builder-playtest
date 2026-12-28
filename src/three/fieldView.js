import { patches } from "./patches.js";
import * as T from "three";
import { group, V } from "./art.js";
import { machineView } from "./machine.js";
import { disposeHardware } from "./hardware.js";
import { seatOf } from "../core/index.js";

const maps = new WeakMap();
export function fieldView(renderer, skin, map, blocks, initial, keyLabel) {
  renderer.toneMapping = skin.toneMapping ?? T.NoToneMapping;
  renderer.toneMappingExposure = skin.exposure ?? 1;
  const terrains = maps.get(map) ?? new Map();
  maps.set(map, terrains);
  if (!terrains.has(skin)) terrains.set(skin, skin.coast(map, renderer));
  const { scene, sun, updateVegetation, updateTerrain } = terrains.get(skin);
  const { height } = map;
  const obstacles = patches(map.obstacles);
  const camera = new T.PerspectiveCamera(62, 1, 0.05, 860);
  const rig = group(scene),
    player = skin.character(),
    actor = player.root;
  scene.add(actor);
  const seat = seatOf(blocks);
  const size = Math.max(2, ...blocks.map((b) => Math.hypot(...b.pos)));
  const machine = machineView(rig, blocks, "field", initial.supply, skin);
  rig.position.set(
    initial.motion.x,
    initial.motion.y + initial.ground,
    initial.motion.z,
  );
  rig.rotation.y = initial.motion.angle;
  const mount = V(...seat.pos);
  mount.y += 0.18;
  const beacon = new T.Mesh(
    new T.RingGeometry(1.45, 1.58, 48),
    new T.MeshBasicMaterial({ color: 0x47ffde, side: T.DoubleSide }),
  );
  beacon.rotation.x = -Math.PI / 2;
  scene.add(beacon);

  const handles = group(rig, ...seat.pos);
  handles.rotation.y = (seat.dir * Math.PI) / 2;
  handles.position.y += 0.392;
  handles.scale.setScalar(0.68);
  let sync;
  function panel(board, ctrl) {
    sync = skin.hardware(handles, board, ctrl, keyLabel);
  }
  function dispose() {
    disposeHardware(handles);
    machine.dispose();
    scene.remove(rig, actor, beacon);
    beacon.geometry.dispose();
    beacon.material.dispose();
  }
  const picker = new T.Raycaster();
  function pick(e, index) {
    if (!handles.visible) return;
    picker.setFromCamera(
      {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      },
      camera,
    );
    if (index === undefined) {
      const hit = picker.intersectObjects(
        handles.children.filter((m) => m.visible),
      )[0];
      if (!hit) return;
      let obj = hit.object;
      while (obj.parent !== handles) obj = obj.parent;
      index = handles.children.indexOf(obj);
    }
    const obj = handles.children[index];
    const ray = picker.ray
      .clone()
      .applyMatrix4(obj.matrixWorld.clone().invert());
    const point = ray.intersectPlane(new T.Plane(V(0, 0, 1), 0.01), V());
    if (point) return { index, x: -point.x / 0.078, y: point.y / 0.066 };
  }
  function present(view, dt, { azimuth, pitch, first, physical, page }) {
    const { motion: s, actor: person, station: t } = view;
    const { seated } = person;
    machine.present(s, view.supply, dt, view.ground);
    actor.position.set(person.x, person.y, person.z);
    if (seated) {
      actor.position.copy(rig.localToWorld(mount.clone()));
      actor.quaternion.copy(rig.quaternion).multiply(handles.quaternion);
    } else actor.rotation.set(0, person.yaw, 0);
    actor.scale.setScalar(seated ? 0.68 : 1);
    player.pose(seated, person.walking ? Math.sin(s.t * 12) * 0.55 : 0);
    handles.visible = !(first && seated && !physical);
    sync(page);
    actor.visible = !first;
    const yaw = azimuth + (seated ? person.yaw : 0);
    const direction = V(
      Math.sin(yaw) * Math.cos(pitch),
      -Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    );
    let aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    const altitude = T.MathUtils.smoothstep(view.motion.y, 1, 55);
    // Cull the distant tree and prop batches behind the ground-level fog.
    const horizon = 1 + Math.max(0, s.y - 120) / 550;
    camera.near = first ? 0.05 : T.MathUtils.lerp(0.05, 0.9, altitude);
    camera.far = T.MathUtils.lerp(290, 1750, altitude) * horizon;
    camera.fov = first && aspect < 1 ? 79 : 62;
    camera.updateProjectionMatrix();
    const eye = actor.position
      .clone()
      .add(V(0, seated ? 0.798 : 1.55, 0).applyQuaternion(actor.quaternion));
    camera.up.set(0, 1, 0);
    if (first && seated) {
      camera.up.applyQuaternion(actor.quaternion);
      direction
        .set(
          Math.sin(azimuth) * Math.cos(pitch),
          -Math.sin(pitch),
          Math.cos(azimuth) * Math.cos(pitch),
        )
        .applyQuaternion(actor.quaternion);
    }
    if (first) {
      camera.position.copy(eye);
      camera.lookAt(eye.add(direction));
    } else {
      let focus = seated
        ? rig.position
            .clone()
            .lerp(actor.position, 0.45)
            .add(V(0, 1.1, 0))
        : eye;
      let distance =
        (seated ? Math.max(6, size * 2.35) : 4.4) * Math.max(1, 0.82 / aspect);
      // Leave room above the tail to see the touchdown zone on final.
      if (seated) focus.y += 0.16 * distance * altitude;
      // Pull the camera forward if a trunk or building would hide the character.
      for (const tile of obstacles) {
        if (!tile.near(focus, distance + 5)) continue;
        for (const o of tile.items) {
          const x = focus.x - o.x,
            z = focus.z - o.z;
          const depth =
            (x * direction.x + z * direction.z) / Math.cos(pitch) ** 2;
          if (
            depth > 0 &&
            depth < distance + o.r &&
            focus.y - depth * direction.y < o.top &&
            Math.hypot(x - depth * direction.x, z - depth * direction.z) <
              o.r + 0.32
          )
            distance = Math.min(distance, Math.max(0.75, depth - o.r - 0.4));
        }
      }
      camera.position.copy(focus).addScaledVector(direction, -distance);
      camera.position.y = Math.max(
        camera.position.y,
        height(camera.position.x, camera.position.z) + 0.55,
      );
      camera.lookAt(focus);
    }
    // Increase visibility with altitude so a pilot can make out the
    // runway from the downwind leg. Keep the original close-up haze.

    if (scene.fog?.isFogExp2)
      scene.fog.density = T.MathUtils.lerp(0.0075, 0.00105, altitude) / horizon;
    if (scene.fog?.isFog)
      scene.fog.far = T.MathUtils.lerp(170, 1540, altitude) * horizon;
    sun.target.position.copy(actor.position);
    sun.position.copy(actor.position).add(skin.sunOffset ?? V(-18, 34, -8));

    beacon.visible = !!t;
    if (t)
      beacon.position.set(t.terminalX, height(t.terminalX, t.z) + 0.19, t.z);
    const rel = beacon.position.clone().sub(actor.position);
    const seatDistance = actor.position.distanceTo(
      rig.localToWorld(mount.clone()),
    );
    const bearing = Math.atan2(rel.x, rel.z) - yaw;
    camera.updateMatrixWorld();
    updateTerrain(camera);
    updateVegetation?.(camera);
    const mark =
      view.action === "approach" &&
      seatDistance > 4 &&
      (!t || rel.length() > 18);
    let point3 = mark
      ? rig.localToWorld(mount.clone())
      : beacon.position.clone();
    const distance = point3.distanceTo(actor.position);
    point3.y += mark ? 1.4 : 2.5;
    const screen = point3.project(camera);

    const visible =
      (mark || !!t) &&
      screen.z < 1 &&
      screen.z > 0 &&
      Math.abs(screen.x) < 0.75 &&
      Math.abs(screen.y) < 0.64 &&
      distance < 30;
    renderer.shadowMap.needsUpdate = true;
    if (skin.render) skin.render(renderer, scene, camera);
    else renderer.render(scene, camera);
    return {
      bearing,
      seatDistance,
      stationDistance: rel.length(),
      mark,
      visible,
      x: 0.5 + 0.5 * screen.x,
      y: 0.5 - 0.5 * screen.y,
    };
  }
  return { dispose, pick, panel, present };
}
