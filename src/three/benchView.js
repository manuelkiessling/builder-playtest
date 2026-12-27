import { dimensions } from "../core/index.js";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { machineView } from "./machine.js";
import { renderSize } from "./resolution.js";
import { active, dirs, seatOf } from "../core/index.js";

// Render into the existing WebGL context. Only canvas ownership is borrowed,
// never a second copy of the skin's textures or the player's field rig.
export function benchView(
  renderer,
  host,
  orbit,
  skin,
  blocks,
  initial,
  resolution,
) {
  const scene = new T.Scene(),
    rig = new T.Group();
  scene.add(rig);
  skin.setup(scene);
  const sun = scene.children.find((o) => o.isDirectionalLight);
  const offset = sun.position.clone();
  scene.add(sun.target);
  const grid = new T.GridHelper(120, 120, 0x537989, 0x415564);
  grid.material.transparent = true;
  grid.material.opacity = 0.52;
  scene.add(grid);
  const model = machineView(rig, blocks, "field", initial.supply, skin);
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 500);
  const controls = new OrbitControls(camera, orbit);
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minPolarAngle = 0.001;
  controls.minZoom = 0.42;
  controls.maxZoom = 6;
  controls.mouseButtons.MIDDLE = T.MOUSE.PAN;
  controls.mouseButtons.RIGHT = T.MOUSE.PAN;
  const tracked = new T.Vector3();
  const canvas = renderer.domElement;
  const bounds = new T.Box3().setFromPoints(
    blocks.flatMap((b) =>
      b.m
        ? [-1, 1].map(
            (s) =>
              new T.Vector3(
                ...b.pos.map((v, i) => v + (s * dimensions(b)[i]) / 2),
              ),
          )
        : [new T.Vector3(...b.pos)],
    ),
  );
  const center = bounds
    .getCenter(new T.Vector3())
    .add(new T.Vector3(0, 0.5, 0));
  const span = bounds.getSize(new T.Vector3());
  if (blocks[0]?.m)
    blocks.forEach((b, i) => {
      if (initial.supply.modules[i].kind === "fairing")
        model.node(i).visible = false;
    });
  const targets = blocks
    .map((b, i) => ({ b, i, node: model.node(i) }))
    .filter(({ b }) => active(b));
  const ray = new T.Raycaster(),
    cursor = new T.Vector2();
  let dirty = true,
    width = 0,
    height = 0,
    last;
  const change = () => (dirty = true);
  controls.addEventListener("change", change);
  function reset(top = false) {
    controls.target.copy(tracked);
    camera.position
      .copy(controls.target)
      .add(
        (top ? new T.Vector3(0, 1, -0.001) : new T.Vector3(0.38, 0.77, -1))
          .normalize()
          .multiplyScalar(110),
      );
    camera.zoom = blocks[0]?.m ? (top ? 1 : 1.26) : 1;
    camera.updateProjectionMatrix();
    controls.update();
    change();
  }
  reset();
  function project(point) {
    const q = point.clone().project(camera);
    return { x: ((1 + q.x) * width) / 2, y: ((1 - q.y) * height) / 2 };
  }
  function draw(frame, dt) {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    if (w !== width || h !== height) {
      width = w;
      height = h;
      renderer.setSize(
        ...renderSize(w, h, devicePixelRatio, resolution),
        false,
      );
      const ratio = w / h;
      const size = Math.max(
        3.9,
        ((Math.hypot(span.x, span.z) + 2.4) / ratio) * 1.22,
        span.y + 2.7 + 0.58 * span.z,
        0.48 * span.x + 2.3,
      );
      Object.assign(camera, {
        top: size / 2,
        bottom: -size / 2,
        right: (size * ratio) / 2,
        left: (-size * ratio) / 2,
      });
      camera.updateProjectionMatrix();
      dirty = true;
    }
    if (!dirty && frame === last) return;
    if (last !== frame) {
      const m = frame.motion;
      if (!m.t) {
        rig.position.set(m.x, m.y, m.z);
        rig.rotation.y = m.angle;
      }
      model.present(m, frame.supply, dt);
      const focus = center
        .clone()
        .applyQuaternion(rig.quaternion)
        .add(rig.position);
      camera.position.sub(tracked).add(focus);
      controls.target.sub(tracked).add(focus);
      tracked.copy(focus);
      grid.position.set(Math.round(focus.x), 0, Math.round(focus.z));
      sun.position.copy(focus).add(offset);
      sun.target.position.copy(focus);
      controls.update();
      last = frame;
    }
    dirty = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
    return targets.map(({ i, node }) => ({
      i,
      ...project(node.getWorldPosition(new T.Vector3())),
    }));
  }
  // Directions are supplied by the solver, including lateral tyre forces.
  // Limit screen length on large loads. Projection preserves foreshortening.
  function forces(frame) {
    const arrows = [];
    frame.supply.modules.forEach(({ force, stalled }, i) => {
      if (!force) return;
      const v = new T.Vector3(...force);
      const load = v.length();
      if (load < 0.5) return;
      const world = model.node(i).getWorldPosition(new T.Vector3());
      const a = project(world);
      const b = project(
        world.add(v.applyQuaternion(rig.quaternion).normalize()),
      );
      const scale =
        Math.min(68, load * 1.65) /
        ((height * camera.zoom) / (camera.top - camera.bottom));
      const dx = (b.x - a.x) * scale,
        dy = (b.y - a.y) * scale;
      if (Math.hypot(dx, dy) > 7) arrows.push({ ...a, dx, dy, stalled });
    });
    return arrows;
  }
  function pick(x, y) {
    cursor.set((2 * x) / width - 1, 1 - (2 * y) / height);
    ray.setFromCamera(cursor, camera);
    let hit = ray.intersectObject(rig, true).find(({ object }) => {
      for (let p = object; p && p !== rig; p = p.parent)
        if (!p.visible) return false;
      return true;
    })?.object;
    if (!hit) return;
    while (hit.parent !== rig) hit = hit.parent;
    return targets.find((t) => t.node === hit)?.i;
  }
  const parent = canvas.parentElement;
  host.prepend(canvas);
  const observer = new ResizeObserver(() => {
    width = 0;
  });
  observer.observe(host);
  return {
    draw,
    forces,
    heading() {
      const ahead = new T.Vector3(...dirs[seatOf(blocks).dir]).applyQuaternion(
        rig.quaternion,
      );
      const a = project(rig.position),
        b = project(ahead.add(rig.position));
      return Math.atan2(b.x - a.x, a.y - b.y);
    },
    reset,
    pick,
    dispose() {
      observer.disconnect();
      controls.dispose();
      grid.dispose();
      sun.shadow.dispose();
      model.dispose();
      parent.append(canvas);
    },
  };
}
