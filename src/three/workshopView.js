import { precisionMesh } from "./precision.js";
import { benchView } from "./benchView.js";
import * as T from "three";
import { renderSize } from "./resolution.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { V, group, sites } from "./art.js";
import { machineView } from "./machine.js";
import {
  parts,
  dirs,
  dimensions,
  mountDraft,
  branchKeys,
} from "../core/index.js";

export function workshopView(
  host,
  skin,
  { resolution = 960, canvas: surface } = {},
) {
  let borrowed = false;
  let dirty = true,
    hover = -1,
    targets = [];
  let scene;
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 240),
    renderer = new T.WebGLRenderer({
      canvas: surface,
      antialias: true,
      alpha: true,
    });
  const canvas = renderer.domElement;
  host.append(canvas);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  const workshops = new Map();
  function workshopScene() {
    if (!workshops.has(skin)) {
      const scene = new T.Scene();
      skin.setup(scene);
      skin.landscape(scene);
      workshops.set(skin, scene);
    }
    return workshops.get(skin);
  }
  scene = workshopScene();
  const controls = new OrbitControls(camera, canvas);
  controls.maxPolarAngle = 1.42;
  controls.minPolarAngle = 0.12;
  controls.minZoom = 0.65;
  controls.maxZoom = 18;
  let current = [],
    transition,
    locked = false,
    localKey,
    draftAt;
  controls.addEventListener("start", () => (transition = null));
  const owned = [];
  controls.enableDamping = true;
  controls.dampingFactor = 0.16;
  controls.mouseButtons.MIDDLE = T.MOUSE.PAN;
  controls.mouseButtons.RIGHT = T.MOUSE.PAN;
  const rig = group(scene),
    ghosts = group(scene);

  function resize() {
    if (borrowed) return;
    let ratio = innerWidth / innerHeight,
      w = Math.min(24, Math.max(14.5, ratio * 13.4)),
      h = w / ratio;
    if (ratio > 1.95) {
      h = 12.4;
      w = h * ratio;
    }
    Object.assign(camera, {
      left: -w / 2,
      right: w / 2,
      top: h / 2,
      bottom: -h / 2,
    });
    camera.updateProjectionMatrix();
    const [width, height] = renderSize(
      innerWidth,
      innerHeight,
      devicePixelRatio,
      resolution,
    );
    // Keep pixel ratio at one. Pointer events, OrbitControls and DOM labels
    // use CSS pixels and must never be rescaled to this smaller buffer.
    if (canvas.width !== width || canvas.height !== height)
      renderer.setSize(width, height, false);
    canvas.style.width = innerWidth + "px";
    canvas.style.height = innerHeight + "px";
  }
  function bounds(scope) {
    const box = new T.Box3();
    for (const b of current) {
      if (scope?.keys && !scope.keys.has(b.m.key)) continue;
      const center = V(...b.pos);
      center.y += skin.mountHeight ?? 0.54;
      const size = V(...dimensions(b));
      box.union(new T.Box3().setFromCenterAndSize(center, size));
    }
    const center = box.getCenter(V()),
      extent = box.getSize(V());
    const length = Math.max(extent.x, extent.z, extent.y);
    const zoom = T.MathUtils.clamp(
      Math.min(camera.right * 0.57, camera.top * 0.92) /
        Math.max(length * 0.535, 0.35),
      0.66,
      scope?.detail != null ? 15 : scope?.branch != null ? 10 : 4,
    );
    return { center, zoom };
  }
  function home() {
    transition = null;
    controls.reset();
    const { center, zoom } = bounds();
    camera.zoom = zoom;
    controls.target.copy(center);
    camera.position.copy(center).add(V(17, 9, 21));
    camera.updateProjectionMatrix();
    controls.update();
    dirty = true;
  }
  function frameScope(scope) {
    const { center, zoom } = bounds(scope);
    transition = {
      center,
      zoom,
      start: performance.now(),
      from: controls.target.clone(),
      old: camera.zoom,
    };
    dirty = true;
  }
  function ease() {
    if (!transition) return;
    const { from, old, center, zoom, start } = transition;
    const t = Math.min(1, (performance.now() - start) / 290),
      k = t * t * (3 - 2 * t);
    const delta = camera.position.clone().sub(controls.target);
    controls.target.lerpVectors(from, center, k);
    camera.position.copy(controls.target).add(delta);
    camera.zoom = old * (zoom / old) ** k;
    camera.updateProjectionMatrix();
    if (t === 1) transition = null;
    dirty = true;
  }
  window.addEventListener("resize", () => {
    resize();
    dirty = true;
  });
  resize();
  home();
  function thumbnails() {
    const preview = new T.Scene(),
      pc = new T.OrthographicCamera(-0.9, 0.9, 0.9, -0.9, 0.01, 20);
    skin.setup(preview);
    pc.position.set(2, 1.8, 3);
    pc.lookAt(0, 0, 0);
    const size = Math.floor(144 * Math.min(1.7, devicePixelRatio));
    renderer.setSize(size, size, false);
    const images = parts.map((p, id) => {
      const obj = p.shell
        ? precisionMesh(
            { id, m: { width: 1, height: 0.45, depth: 1, rake: 0.17 } },
            skin,
            owned,
          )
        : skin.module3(id);
      preview.add(obj);
      renderer.render(preview, pc);
      preview.remove(obj);
      return canvas.toDataURL();
    });
    resize();
    return images;
  }

  const images = new Map();
  function reskin(next) {
    skin = next;
    renderer.toneMapping = skin.toneMapping ?? T.NoToneMapping;
    renderer.toneMappingExposure = skin.exposure ?? 1;
    scene = workshopScene();
    scene.add(rig, ghosts);
    if (!images.has(skin)) images.set(skin, thumbnails());
    return images.get(skin);
  }
  const arrow = new T.ArrowHelper(V(0, 0, 1), V(), 0.88, 0xfffc8c, 0.25, 0.23);
  const dot = new T.Mesh(
    new T.SphereGeometry(0.14, 16, 12),
    new T.MeshBasicMaterial({ color: 0x76fff0, depthTest: false }),
  );
  dot.renderOrder = 3;
  const border = new T.Mesh(
    new T.SphereGeometry(0.17, 16, 12),
    new T.MeshBasicMaterial({ color: 0x174358, depthTest: false }),
  );
  border.renderOrder = 2;
  const highlight = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(1.07, 1.07, 1.07)),
    new T.LineBasicMaterial({ color: 0xffec6a }),
  );
  highlight.raycast = () => {};
  const pointerBox = highlight.clone();
  pointerBox.material = new T.LineBasicMaterial({
    color: 0x84ffeb,
    transparent: true,
    opacity: 0.85,
    depthTest: false,
  });
  pointerBox.renderOrder = 5;
  pointerBox.raycast = () => {};
  function hoverPart(index) {
    const node = index === undefined ? null : machine?.node(index);
    if (pointerBox.parent === (node ?? null)) return;
    pointerBox.removeFromParent();
    if (node) node.add(pointerBox);
    dirty = true;
  }
  const translucent = new T.MeshStandardMaterial({
    color: 0x49ffda,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
  });
  const previewGroup = new T.Group(),
    previewOwned = [];
  const kitMaterial = new T.MeshStandardMaterial({
    color: 0x5cf5c5,
    transparent: true,
    opacity: 0.57,
    depthWrite: false,
    roughness: 0.5,
  });
  function kitPreview(added) {
    for (const item of previewOwned.splice(0)) item.dispose();
    previewGroup.clear();
    previewGroup.removeFromParent();
    dirty = true;
    if (!added) return;
    ghosts.add(previewGroup);
    for (const b of added) {
      const obj = precisionMesh(b, skin, previewOwned);
      obj.traverse((n) => {
        if (n.isMesh) {
          n.material = kitMaterial;
          n.castShadow = false;
        }
      });
      obj.position.set(...b.pos);
      obj.position.y += skin.mountHeight ?? 0.54;
      obj.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dirs[b.dir]));
      if (b.dir === 2) obj.rotation.set(0, Math.PI, 0);
      previewGroup.add(obj);
    }
  }
  let previewObj;
  let machine;
  function rebuild({
    blocks,
    supply,
    edit,
    moving,
    selected,
    dir,
    positions,
    cutaway,
    params,
    scope,
    anchor,
  }) {
    current = blocks;
    locked = anchor >= 0;
    localKey = undefined;
    kitPreview();
    if (!machine) home();
    const movingKeys =
      moving >= 0 ? branchKeys(blocks, blocks[moving].m.key) : new Set();
    draftAt = (p) =>
      p && mountDraft(blocks, selected, dir, p, moving, params).next;
    for (const item of owned.splice(0)) item.dispose();
    dirty = true;
    renderer.shadowMap.needsUpdate = true;
    hoverPart();
    machine?.dispose();
    ghosts.clear();
    targets = [];
    hover = -1;
    previewObj = null;

    machine = machineView(rig, blocks, "build", supply, skin);
    blocks.forEach(({ id }, i) => {
      const o = machine.node(i);
      if (edit === i) o.add(highlight);
      else if (edit >= 0 && !scope?.keys) {
        const a = supply.modules[edit],
          b = supply.modules[i];
        if (
          (a.network >= 0 && a.network === b.network) ||
          a.strut === i ||
          b.strut === edit ||
          a.panel === i ||
          b.panel === edit
        ) {
          const line = pointerBox.clone();
          line.raycast = () => {};
          o.add(line);
        }
      }
      if (
        movingKeys.has(blocks[i].m.key) ||
        (scope?.keys && !scope.keys.has(blocks[i].m.key)) ||
        (cutaway && parts[id].shell && i !== edit)
      )
        o.visible = false;
      if (parts[id].directions > 1 && i === edit && !parts[id].shell) {
        const a = arrow.clone();
        a.position.set(0, 0.12, 0.17);
        if (parts[id].ratios) {
          a.setDirection(V(1, 0, 0));
          a.position.set(0, 0.32, 0);
        }
        if (supply.modules[i].blocked) a.setColor(0xff352e);
        else if (supply.modules[i].issue) a.setColor(0xff932d);
        a.traverse((m) => (m.raycast = () => {}));
        o.add(a);
      }
    });
    if (selected >= 0) {
      for (const p of positions) {
        const t = group(ghosts, ...p);
        t.position.y += skin.mountHeight ?? 0.54;
        t.add(dot.clone(), border.clone());
        t.scale.setScalar(0.36);
        t.visible = locked;
        targets.push({ p, t });
      }
      previewObj = precisionMesh(
        { id: selected, dir, m: blocks[moving]?.m ?? params ?? {} },
        skin,
        owned,
      );
      previewObj.traverse((m) => {
        if (m.isMesh) {
          m.material = translucent;
          m.castShadow = false;
        }
      });
      if (parts[selected].directions > 1) {
        const guide = arrow.clone();
        guide.position.set(0, 0.12, 0.17);
        if (parts[selected].ratios) {
          guide.setDirection(V(1, 0, 0));
          guide.position.set(0, 0.32, 0);
        }
        previewObj.add(guide);
      }
      previewObj.visible = false;
      ghosts.add(previewObj);
      previewObj.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dirs[dir]));
      if (dir === 2) previewObj.rotation.set(0, Math.PI, 0);
    }
  }
  // OrbitControls uses a virtual orthographic camera for consistent zoom and pan.
  // Draw, labels and picking all use the same physical lens.
  const lens = new T.PerspectiveCamera(36, 1, 0.04, 240);
  let projection = camera;
  function updateProjection() {
    projection = camera;
    if (!skin.lens || innerWidth < 860) return;
    lens.fov = skin.lens;

    lens.aspect = innerWidth / innerHeight;
    const distance =
      camera.top / (camera.zoom * Math.tan((lens.fov * Math.PI) / 360));
    lens.position
      .copy(camera.position)
      .sub(controls.target)
      .setLength(distance)
      .add(controls.target);
    lens.lookAt(controls.target);
    lens.userData.focusDistance = targets.length ? 0 : distance;
    lens.updateProjectionMatrix();
    lens.updateMatrixWorld();
    projection = lens;
  }
  function screen(v) {
    let p = v.clone().project(projection);
    return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
  }
  function nearest(e) {
    let best = 22,
      j = -1,
      near = 76,
      key;
    if (!locked) {
      for (const { t, p } of targets) {
        const [x, y] = screen(t.position),
          d = Math.hypot(x - e.clientX, y - e.clientY);
        if (d < near) {
          near = d;
          key = p.parent;
        }
      }
      if (localKey !== key) {
        localKey = key;
        for (const { p, t } of targets) t.visible = key === p.parent;
        dirty = true;
      }
    }
    targets.forEach(({ t }, i) => {
      if (!t.visible) return;
      let [x, y] = screen(t.position),
        d = Math.hypot(x - e.clientX, y - e.clientY);
      if (d < best) {
        best = d;
        j = i;
      }
    });
    return j;
  }
  function showTarget(i) {
    if (i === hover || !previewObj) return;
    hover = i;
    dirty = true;
    previewObj.visible = i >= 0;
    if (i >= 0) previewObj.position.copy(targets[i].t.position);
    const next = draftAt(i >= 0 ? targets[i].p : null);
    current.forEach((b, j) => {
      const o = machine.node(j);
      if (!o.visible) return;
      o.position.set(...(next?.[j]?.pos ?? b.pos));
      o.position.y += skin.mountHeight ?? 0.54;
    });
    renderer.shadowMap.needsUpdate = true;
  }
  const ray = new T.Raycaster();

  function pick(e) {
    const j = nearest(e);
    if (j >= 0) return { position: targets[j].p };
    ray.setFromCamera(
      {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      },
      projection,
    );
    rig.updateMatrixWorld(true);
    let hit = ray.intersectObject(rig).find(({ object }) => {
      for (let node = object; node && node !== rig; node = node.parent)
        if (!node.visible) return false;
      return true;
    })?.object;
    if (hit) {
      while (hit.parent !== rig) hit = hit.parent;

      return { index: machine.indexOf(hit) };
    }
    let p = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), -0.4), V());
    let site = sites.findIndex(
      ([x, , z]) => p && Math.hypot(x - p.x, z - p.z) < 1.55,
    );

    return { site };
  }
  controls.addEventListener("change", () => (dirty = true));
  function draw() {
    if (borrowed) return;
    ease();
    controls.update();
    if (!dirty) return;
    dirty = false;
    camera.updateMatrixWorld();
    updateProjection();
    if (skin.render) skin.render(renderer, scene, projection);
    else renderer.render(scene, projection);
    return sites.map(([x, , z]) => screen(V(x, 1.6, z)));
  }
  return {
    renderer,
    canvas,
    home,

    pick,
    rebuild,
    draw,
    reskin,
    preview(host, orbit, activeSkin, blocks, initial) {
      borrowed = true;
      const view = benchView(
        renderer,
        host,
        orbit,
        activeSkin,
        blocks,
        initial,
        resolution,
      );
      return {
        ...view,
        dispose() {
          view.dispose();
          borrowed = false;
          resize();
          renderer.shadowMap.needsUpdate = true;
          dirty = true;
        },
      };
    },
    setResolution(value) {
      resolution = value;
      resize();
      dirty = true;
    },
    get skin() {
      return skin;
    },
    enable(value) {
      controls.enabled = value;
    },
    hover: hoverPart,
    frameScope,
    kitPreview,
    showTarget(pos) {
      showTarget(
        pos
          ? targets.findIndex(
              (t) => t.p.parent === pos.parent && t.p.face === pos.face,
            )
          : -1,
      );
    },
    previewStatus(reason) {
      const color =
        reason === "stock"
          ? 0xff6a57
          : reason === "ready"
            ? 0x49ffda
            : 0xffbb4e;
      if (translucent.color.getHex() !== color) {
        translucent.color.setHex(color);
        dirty = true;
      }
    },
    get target() {
      return targets[hover]?.p;
    },
    snap(i) {
      machine.snap(i, () => (dirty = true));
    },
  };
}
