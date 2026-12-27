import * as T from "three";
import { coast, character, height, bounds, stations } from "./coast.js";
import { parts, blocked, step, stats, dirs } from "./model.js";
import { seatOf, keys, keyName } from "./signals.js";
import { V, module3, rollWheel, group } from "./art.js";
import { configure } from "./editor.js";
import { layout, controller, keyboard } from "./cockpit.js";
import { mountPanel, writeValue } from "./instruments.js";
import { hardware, disposeHardware } from "./hardware.js";
const $ = (s) => document.querySelector(s);
let terrain;
export function expedition({ blocks, renderer, exit, reward, save, loan }) {
  terrain ??= coast();
  const { scene, sun, obstacles } = terrain;
  const camera = new T.PerspectiveCamera(62, 1, 0.05, 280);
  const rig = new T.Group(),
    player = character();
  scene.add(rig, player.root);
  const seat = seatOf(blocks),
    heading = (seat.dir * Math.PI) / 2;
  const actor = player.root;
  const s = {
    x: 0,
    z: 0,
    y: 0,
    t: 0,
    angle: -heading,
    vx: 0,
    vz: 0,
    vy: 0,
    range: 0,
    height: 0,
    light: 0,
  };
  const mount = V(...seat.pos);
  mount.y += 0.54;
  const beacon = new T.Mesh(
    new T.RingGeometry(1.45, 1.58, 48),
    new T.MeshBasicMaterial({ color: 0x47ffde, side: T.DoubleSide }),
  );
  beacon.rotation.x = -Math.PI / 2;
  scene.add(beacon);
  let board = layout(blocks),
    ctrl = controller(board, blocks),
    draw,
    pressed = {},
    touch = {},
    seated = false,
    first = false,
    azimuth = 0,
    pitch = 0.29,
    drag,
    paused = false,
    station = 0,
    visited = new Set(),
    clock = 0,
    hit = 0;
  const objects = blocks.map((b) => {
    const o = module3(b.id);
    rig.add(o);
    o.position.set(...b.pos);
    o.position.y += 0.5;
    o.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dirs[b.dir]));
    if (b.id === 4) {
      const light = new T.SpotLight(0xffdf8d, 0, 24, 0.52, 0.45, 1.2);
      light.position.z = 0.52;
      light.target.position.z = 10;
      o.add(light, light.target);
      o.userData.light = light;
    }
    if (b.id === 3) {
      const flame = new T.Mesh(
        new T.ConeGeometry(0.26, 1.4, 8),
        new T.MeshBasicMaterial({ color: 0x4fe9ff }),
      );
      flame.rotation.x = -Math.PI / 2;
      flame.position.z = -1.05;
      o.add(flame);
      o.userData.jet = flame;
    }
    return o;
  });
  const handles = group(rig, ...seat.pos);
  handles.rotation.y = heading;
  handles.position.y += 0.5;
  let page = 0,
    sync = hardware(handles, board, ctrl);
  const size = Math.max(2, ...blocks.map((b) => Math.hypot(...b.pos)));
  const panel = $("#field");
  document.body.classList.add("out");
  panel.innerHTML =
    '<div class="fieldTop"><button id="return">← Werkbank</button><div id="mission"></div><button id="wire">Cockpit</button><button id="view">Sicht</button></div><div id="marker"></div><div id="telemetry"></div><div id="driveKeys"></div><div class="rideDeck"></div><button id="page" hidden></button><button id="interact"></button><button id="recover">Zurücksetzen</button>';
  const keysDown = () => {
    pressed = {};
    touch = {};
    drag = null;
    grips.clear();
    ctrl.reset();
  };
  const inputs = () => ({
    ...pressed,
    ...Object.fromEntries(Object.values(touch).map((k) => [k, 1])),
  });
  const point = (p, x = s.x, z = s.z, a = s.angle) =>
    V(...p)
      .applyAxisAngle(V(0, 1, 0), a)
      .add(V(x, 0, z));
  const seatPosition = () => point(seat.pos);
  function updateRig() {
    rig.position.set(s.x, height(s.x, s.z) + s.y, s.z);
    rig.rotation.y = s.angle;
  }
  function free(x, z, y, r) {
    return (
      x > bounds.xmin &&
      x < bounds.xmax &&
      z > bounds.zmin &&
      z < bounds.zmax &&
      !obstacles.some(
        (o) =>
          o.top > y &&
          Math.abs(o.x - x) < o.r + r &&
          Math.hypot(o.x - x, o.z - z) < o.r + r,
      )
    );
  }
  function footFree(x, z) {
    return (
      free(x, z, height(x, z), 0.32) &&
      !blocks.some((b) => {
        if (b.pos[1] + s.y >= 1.8) return false;
        let p = point(b.pos);
        return Math.hypot(x - p.x, z - p.z) < 0.92;
      })
    );
  }
  function dismount() {
    const p = seatPosition();
    for (let r = 1; r < size * 2 + 5; r += 0.4)
      for (let i = 0; i < 16; i++) {
        let a = s.angle + heading + Math.PI + (i * Math.PI) / 8,
          x = p.x + r * Math.sin(a),
          z = p.z + r * Math.cos(a);
        if (!footFree(x, z)) continue;
        actor.position.set(x, height(x, z), z);
        azimuth = Math.atan2(p.x - x, p.z - z);
        actor.rotation.y = azimuth;
        seated = false;
        first = false;
        keysDown();
        controls();
        return true;
      }
    return false;
  }
  function recover() {
    Object.assign(s, {
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      angle: -heading,
    });
    updateRig();
    dismount();
  }
  function nearSeat() {
    let p = seatPosition();
    return (
      Math.hypot(p.x - actor.position.x, p.z - actor.position.z) <= 3.2 ||
      blocks.some((b) => {
        let q = point(b.pos);
        return (
          Math.hypot(q.x - actor.position.x, q.z - actor.position.z) < 1.55
        );
      })
    );
  }
  function nearStation() {
    return (
      !seated &&
      stations.find(
        (t) =>
          !visited.has(t) &&
          Math.hypot(t.x + 6.6 - actor.position.x, t.z - actor.position.z) < 3,
      )
    );
  }
  function interact() {
    if (paused) return;
    if (seated) {
      if (s.y > 0.18 || Math.hypot(s.vx, s.vz) > 2) return;
      dismount();
    } else if (nearStation()) {
      const t = nearStation();
      visited.add(t);
      reward(t.resource);
      station = stations.findIndex((t) => !visited.has(t));
    } else if (nearSeat()) {
      seated = true;
      keysDown();
      azimuth = 0;
      first = matchMedia("(pointer:fine) and (min-width: 860px)").matches;
      pitch = first ? 0.17 : 0.25;
      controls();
    }
  }
  function controls() {
    const deck = $(".rideDeck");
    panel.classList.toggle("inSeat", seated);
    deck.replaceChildren();

    const pages = [...new Set(board.map((c) => Math.floor(c.slot / 4)))].sort(
      (a, b) => a - b,
    );
    if (!pages.includes(page)) page = pages[0] ?? 0;
    $("#page").hidden = !seated || pages.length <= 1;
    $("#page").textContent =
      "Pult " + (pages.indexOf(page) + 1) + " / " + pages.length + " ›";
    $("#page").onclick = () => {
      for (let v of ctrl.values.values()) v.grip = false;
      page = pages[(pages.indexOf(page) + 1) % pages.length];
      controls();
    };
    draw = seated
      ? mountPanel(
          deck,
          board.filter((c) => Math.floor(c.slot / 4) === page),
          ctrl,
          page,
        )
      : null;
    $("#driveKeys").replaceChildren();
    if (seated) return;
    for (const k of "wasd") {
      const b = document.createElement("button");
      b.dataset.key = k;
      b.textContent = keyName(k);
      b.onpointerdown = (e) => {
        e.preventDefault();
        b.setPointerCapture(e.pointerId);
        touch[e.pointerId] = k;
      };
      b.onlostpointercapture =
        b.onpointercancel =
        b.onpointerup =
          (e) => {
            delete touch[e.pointerId];
          };
      $("#driveKeys").append(b);
    }
  }
  function wire() {
    paused = true;
    keysDown();
    configure(
      blocks,
      () => {
        board = layout(blocks);
        ctrl = controller(board, blocks);
        sync = hardware(handles, board, ctrl);
        save();
        controls();
        paused = false;
      },
      { borrowed: loan },
    );
  }
  function look() {
    if (grips.size) return;
    first = !first;
    pitch = first ? 0.17 : 0.29;
    if (seated) azimuth = 0;
  }
  $("#wire").onclick = wire;
  $("#interact").onclick = interact;
  $("#view").onclick = look;
  $("#recover").onclick = recover;
  const canvas = renderer.domElement;
  const listeners = new AbortController();
  function listen(el, name, fn) {
    el.addEventListener(name, fn, { signal: listeners.signal });
  }
  listen(window, "blur", keysDown);
  listen(window, "keydown", (e) => {
    if (paused || e.repeat) return;
    let k = e.key.toLowerCase();
    if (seated && keyboard.includes(k)) {
      ctrl.key(k, true);
      e.preventDefault();
    } else if (!seated && keys.includes(k)) {
      pressed[k] = 1;

      e.preventDefault();
    }
    if (k === "e") interact();
    if (k === "c") look();
    if (k === "tab") {
      e.preventDefault();
      wire();
    }
  });
  listen(window, "keyup", (e) => {
    ctrl.key(e.key.toLowerCase(), false);
    delete pressed[e.key.toLowerCase()];
  });
  const picker = new T.Raycaster(),
    grips = new Map();
  function pickInstrument(e, start) {
    if (!first || !seated || !handles.visible) return false;
    picker.setFromCamera(
      {
        x: (e.clientX / innerWidth) * 2 - 1,
        y: 1 - (e.clientY / innerHeight) * 2,
      },
      camera,
    );
    let selected = grips.get(e.pointerId);
    if (start) {
      const hit = picker.intersectObjects(
        handles.children.filter((m) => m.visible),
      )[0];
      if (!hit) return false;
      let obj = hit.object;
      while (obj.parent !== handles) obj = obj.parent;
      const c = board[handles.children.indexOf(obj)],
        v = ctrl.values.get(c);
      if (v.grip) return false;
      selected = { c, v, obj };
      grips.set(e.pointerId, selected);
      v.grip = true;
      if (c.type === "toggle") v.y = c.mode === "stay" ? 1 - v.y : 1;
    }
    if (!selected) return false;
    const { c, v, obj } = selected;
    const ray = picker.ray
      .clone()
      .applyMatrix4(obj.matrixWorld.clone().invert());
    const point = ray.intersectPlane(new T.Plane(V(0, 0, 1), 0.01), V());
    if (point) writeValue(c, v, -point.x / 0.078, point.y / 0.066);
    return true;
  }
  listen(canvas, "pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    if (!pickInstrument(e, true)) drag = e;
  });
  listen(canvas, "pointermove", (e) => {
    if (grips.has(e.pointerId)) {
      pickInstrument(e, false);
      return;
    }
    if (drag?.pointerId !== e.pointerId) {
      if (first && seated && handles.visible) {
        picker.setFromCamera(
          {
            x: (e.clientX / innerWidth) * 2 - 1,
            y: 1 - (e.clientY / innerHeight) * 2,
          },
          camera,
        );
        canvas.style.cursor = picker.intersectObjects(
          handles.children.filter((m) => m.visible),
        ).length
          ? "pointer"
          : "";
      } else canvas.style.cursor = "";
      return;
    }
    azimuth -= (e.clientX - drag.clientX) * 0.006;
    pitch = clamp(pitch + (e.clientY - drag.clientY) * 0.005, -0.32, 1.12);
    drag = e;
  });
  listen(canvas, "lostpointercapture", (e) => {
    const g = grips.get(e.pointerId);
    if (g) {
      g.v.grip = false;
      grips.delete(e.pointerId);
    }
    if (e.pointerId === drag?.pointerId) drag = null;
  });
  $("#return").onclick = () => {
    listeners.abort();
    disposeHardware(handles);
    canvas.style.cursor = "";
    scene.remove(rig, actor, beacon);
    beacon.geometry.dispose();
    beacon.material.dispose();
    for (let o of objects) {
      o.userData.jet?.geometry.dispose();
      o.userData.jet?.material.dispose();
      o.userData.light?.dispose();
    }
    document.body.classList.remove("out");
    panel.innerHTML = "";
    exit();
  };
  recover();
  function drive(dt, signals) {
    const old = { x: s.x, z: s.z, angle: s.angle };
    step(blocks, s, dt, signals);
    if (s.y > 48) {
      s.y = 48;
      s.vy = Math.min(0, s.vy);
    }
    if (s.y === 0) {
      // Resist lateral sliding only where a wheel actually touches the ground.
      const wheels = blocks.filter((b) => b.id === 2 && !b.pos[1]);
      for (let w of wheels) {
        let a = s.angle + (w.dir * Math.PI) / 2,
          c = Math.cos(a),
          n = Math.sin(a);
        let slip =
          (s.vx * c - s.vz * n) * Math.min(1, (dt * 6) / wheels.length);
        s.vx -= slip * c;
        s.vz += slip * n;
      }
      if (!seated || (wheels.length && wheels.every((b) => !signals.get(b)))) {
        s.vx *= Math.exp(-dt * 3);
        s.vz *= Math.exp(-dt * 3);
      }
    }
    let crash = blocks.some((b) => {
      let p = point(b.pos);
      return !free(p.x, p.z, height(s.x, s.z) + s.y + b.pos[1], 0.58);
    });
    if (crash) {
      Object.assign(s, old);
      s.vx = s.vz = 0;
      hit = 0.7;
    }
  }
  function frame(dt) {
    dt = Math.min(0.09, dt);
    if (paused) return;
    clock += dt;
    hit -= dt;
    const input = inputs();
    for (let b of panel.querySelectorAll("[data-key]"))
      b.classList.toggle("held", !!input[b.dataset.key]);
    const signals = ctrl.advance(dt);
    const physical = first && seated && innerWidth >= 860;
    $(".rideDeck").hidden = physical;
    if (!physical) draw?.();
    handles.visible = !(first && seated && !physical);
    sync(page);
    for (let i = 0; i < 4; i++) drive(dt / 4, signals);
    const { load, power, rate } = stats(blocks, signals);
    objects.forEach((o, i) => {
      let b = blocks[i],
        v = blocked(blocks, b) ? 0 : rate * signals.get(b);
      if (b.id === 2 && !b.pos[1] && !s.y)
        rollWheel(
          o,
          s.x - rig.position.x,
          s.z - rig.position.z,
          rig.rotation.y,
          s.angle,
        );
      if (b.id === 5) o.children[0].rotation.y += v * dt * 21;
      if (b.id === 3) o.userData.jet.visible = v > 0;
      if (b.id === 4) o.userData.light.intensity = v * 110;
    });
    updateRig();
    if (seated) {
      actor.position.copy(rig.localToWorld(mount.clone()));
      actor.rotation.y = s.angle + heading;
      player.pose(true, 0);
    } else {
      let x = (input.a || 0) - (input.d || 0),
        z = (input.w || 0) - (input.s || 0);
      let move = V(x, 0, z)
        .normalize()
        .applyAxisAngle(V(0, 1, 0), azimuth)
        .multiplyScalar(dt * 4.8);
      let p = actor.position;
      if (footFree(p.x + move.x, p.z)) p.x += move.x;
      if (footFree(p.x, p.z + move.z)) p.z += move.z;
      p.y = height(p.x, p.z);
      if (x || z) actor.rotation.y = Math.atan2(move.x, move.z);
      player.pose(false, x || z ? Math.sin(clock * 12) * 0.55 : 0);
    }
    actor.visible = !first;
    const yaw = azimuth + (seated ? s.angle + heading : 0);
    const direction = V(
      Math.sin(yaw) * Math.cos(pitch),
      -Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    );
    let aspect = innerWidth / innerHeight;
    camera.aspect = aspect;
    camera.fov = first && aspect < 1 ? 79 : 62;
    camera.updateProjectionMatrix();
    const eye = actor.position.clone().add(V(0, seated ? 0.89 : 1.55, 0));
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
      // Pull the camera forward if a trunk or building would hide the character.
      for (const o of obstacles) {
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
      camera.position.copy(focus).addScaledVector(direction, -distance);
      camera.position.y = Math.max(
        camera.position.y,
        height(camera.position.x, camera.position.z) + 0.55,
      );
      camera.lookAt(focus);
    }
    sun.target.position.copy(actor.position);
    sun.position.copy(actor.position).add(V(-18, 34, -8));
    let t = nearStation() || stations[station],
      speed = Math.hypot(s.vx, s.vz);
    if (t) {
      beacon.visible = true;
      beacon.position.set(t.x + 6.6, height(t.x + 6.6, t.z) + 0.19, t.z);
      let rel = beacon.position.clone().sub(actor.position),
        bearing = Math.atan2(rel.x, rel.z) - yaw;
      const mission = $("#mission");
      if (!mission.firstElementChild)
        mission.innerHTML = "<b>↑</b><span></span>";
      mission.firstElementChild.style.transform = "rotate(" + -bearing + "rad)";
      mission.lastElementChild.textContent =
        t.name + " · " + Math.round(rel.length()) + " m";
    } else {
      $("#mission").textContent = "Alle Vorräte geborgen";
      beacon.visible = false;
    }
    let action = seated
      ? s.y > 0.18
        ? "Erst landen"
        : speed > 2
          ? "Erst anhalten"
          : "Aussteigen"
      : nearStation()
        ? "Bergen +6"
        : nearSeat()
          ? "Einsteigen"
          : "Zum Sitz · " +
            Math.round(actor.position.distanceTo(seatPosition())) +
            " m";
    camera.updateMatrixWorld();
    let sign = $("#marker");
    const mark =
      !seated &&
      !nearSeat() &&
      !nearStation() &&
      actor.position.distanceTo(seatPosition()) > 4 &&
      (!t || actor.position.distanceTo(beacon.position) > 18);
    let point3 = mark
      ? rig.localToWorld(mount.clone())
      : beacon.position.clone();
    const distance = point3.distanceTo(actor.position);
    point3.y += mark ? 1.4 : 2.5;
    const screen = point3.project(camera);
    sign.textContent = "";
    if (
      (mark || t) &&
      screen.z < 1 &&
      screen.z > 0 &&
      Math.abs(screen.x) < 0.75 &&
      Math.abs(screen.y) < 0.64 &&
      distance < 30
    ) {
      sign.textContent = mark
        ? "Steuersitz"
        : nearStation()
          ? "Material aufnehmen"
          : t.name + " · zu Fuß bergen";
      sign.style.left = (0.5 + 0.5 * screen.x) * 100 + "%";
      sign.style.top = (0.5 - 0.5 * screen.y) * 100 + "%";
    }
    $("#interact").textContent = "E · " + action;
    $("#interact").disabled = seated
      ? s.y > 0.18 || speed > 2
      : !nearStation() && !nearSeat();
    $("#telemetry").textContent =
      (loan ? "Leihaufbau · " : "") +
      (seated
        ? Math.round(speed * 3.6) +
          " km/h · " +
          Math.round(s.y) +
          " m · " +
          Number(load.toFixed(1)) +
          " / " +
          power +
          " kW"
        : "Zu Fuß · Blick ziehen") +
      " · " +
      visited.size +
      "/3" +
      (hit > 0 ? " · Hindernis" : "");
    renderer.shadowMap.needsUpdate = true;
    renderer.render(scene, camera);
  }
  return { frame };
}
