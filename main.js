import { configure } from "./editor.js";
import { expedition } from "./expedition.js";
import { seatOf, loan, active } from "./signals.js";
import "./style.css";
import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
  Play,
  Undo2,
  Scan,
  RotateCcw,
  Volume2,
  VolumeX,
  ChevronDown,
  Target,
  Layers,
  Orbit,
  CircleDot,
  Square,
  Move3d,
  Trash2,
  X,
  Zap,
} from "lucide";
import {
  V,
  group,
  setup,
  landscape,
  sites,
  module3,
  rollWheel,
} from "./art.js";
import {
  raw,
  base,
  parts,
  goals,
  dirs,
  add,
  same,
  connected,
  fits,
  blocked,
  shopping,
  stats,
  step,
} from "./model.js";
const $ = (s) => document.querySelector(s),
  icon = (d, c = "currentColor") =>
    '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="' +
    c +
    '" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
    d
      .map(
        ([tag, a]) =>
          "<" +
          tag +
          " " +
          Object.entries(a)
            .map(([k, v]) => k + '="' + v + '"')
            .join(" ") +
          "/>",
      )
      .join("") +
    "</svg>";
const colors = ["#8198ae", "#ff9143", "#536876"],
  symbols = [Layers, Orbit, CircleDot],
  sym = (i) => icon(symbols[i], colors[i]);
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 240),
  renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
const canvas = renderer.domElement;
$("#world").append(canvas);
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;
setup(scene);
landscape(scene);
const controls = new OrbitControls(camera, canvas);
controls.maxPolarAngle = 1.42;
controls.minPolarAngle = 0.12;
controls.minZoom = 0.65;
controls.maxZoom = 6;
controls.enableDamping = true;
controls.dampingFactor = 0.16;
controls.mouseButtons.RIGHT = T.MOUSE.PAN;
const rig = group(scene),
  ghosts = group(scene);
let focusZoom = 0;
function resize() {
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
  renderer.setPixelRatio(Math.min(1.7, devicePixelRatio));
  renderer.setSize(innerWidth, innerHeight);
}
function home() {
  focusZoom = 0;
  controls.reset();
  camera.position.set(13, 17, 22);
  controls.target.set(0, 0.15, 0);
  camera.zoom = 1;
  camera.updateProjectionMatrix();
  controls.update();
}
onresize = resize;
resize();
home();
const preview = new T.Scene(),
  pc = new T.OrthographicCamera(-0.9, 0.9, 0.9, -0.9, 0.01, 20);
setup(preview);
pc.position.set(2, 1.8, 3);
pc.lookAt(0, 0, 0);
renderer.setSize(144, 144);
const thumbs = parts.map((p, id) => {
  const obj = module3(id);
  preview.add(obj);
  renderer.render(preview, pc);
  preview.remove(obj);
  return canvas.toDataURL();
});
resize();
const initial = () => ({
  stock: [1, 0, 0],
  blocks: [
    { id: 0, pos: [-1, 0, 0], dir: 0 },
    { id: 1, pos: [0, 0, 0], dir: 0 },
    { id: 0, pos: [1, 0, 0], dir: 0 },
  ],
  goal: 0,
  won: [],
});
let moving = -1;
let state = initial(),
  history = [],
  selected = -1,
  dir = 0,
  edit = -1,
  sim = null,
  ac,
  muted = false,
  timeout,
  targets = [],
  hover = -1,
  dirty = true;
try {
  state = JSON.parse(localStorage.werkfeld2) || state;
} catch {}
function save() {
  try {
    localStorage.werkfeld2 = JSON.stringify(state);
  } catch {}
}
function remember() {
  history.push(structuredClone(state));
  if (history.length > 60) history.shift();
}
function undo() {
  if (sim || !history.length) return;
  state = history.pop();
  cancel();
  sound(340);
}
function sound(hz = 560) {
  if (muted || !window.AudioContext) return;
  ac ??= new AudioContext();
  if (ac.state === "suspended") ac.resume();
  let t = ac.currentTime,
    o = ac.createOscillator(),
    g = ac.createGain();
  o.type = "triangle";
  o.frequency.value = hz;
  o.frequency.exponentialRampToValueAtTime(hz * 0.32, t + 0.14);
  g.gain.value = 0.18;
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g).connect(ac.destination);
  o.start();
  o.stop(t + 0.23);
}
function notify(text) {
  clearTimeout(timeout);
  $("#notice").innerHTML = text;
  timeout = setTimeout(() => ($("#notice").textContent = ""), 2400);
}
const dialog = $("dialog");
function modal(title, body, actions = []) {
  dialog.innerHTML = "<small>Werkfeld</small><h2>" + title + "</h2>" + body;
  for (let [name, fn] of [...actions, ["Schließen", () => {}]]) {
    let b = document.createElement("button");
    b.innerHTML = name;
    b.onclick = () => {
      dialog.close();
      fn();
    };
    dialog.append(b);
  }
  dialog.showModal();
}
function choose() {
  modal(
    "Bauziel wählen",
    "<p>Der Plan empfiehlt Teile. Du kannst jedes Ziel auch anders lösen.</p>",
    goals.map((g, i) => [
      g.name + (state.won.includes(i) ? " ✓" : "") + " · " + g.hint,
      () => {
        state.goal = i;
        cancel();
      },
    ]),
  );
}
function help() {
  modal(
    "Deine erste Maschine",
    "<p><b>1 · Ziel wählen.</b> Tippe auf das Bauziel. Der Plan zeigt den Bedarf für einen möglichen Aufbau.</p><p><b>2 · Einsammeln.</b> Tippe auf eine Fundstelle auf der Insel. Jede Ladung ergibt automatisch drei Bausteine. Die Vorräte oben zeigen deine Bestände.</p><p><b>3 · Verbinden.</b> Wähle unten ein Modul, dann einen hellen Anschluss. Ziehen geht auch. Tippe auf ein montiertes Teil, um es zu drehen oder auszubauen.</p><p><b>4 · Ausprobieren.</b> Die Pfeile zeigen die Schubrichtung. Für den ersten Versuch setze je ein Rad außen links und rechts an den Träger. Ein Akku speist alle verbundenen Teile.</p><p><b>5 · In die Welt.</b> Baue einen Steuersitz und wähle „In die Welt“. Im Cockpit bestimmst du, welche Instrumente deine Module steuern. Alternativ steht ein Leihaufbau bereit.</p><p>Ansicht mit einem Finger drehen, mit zwei Fingern zoomen und verschieben. Am PC mit Maus, Rad und rechter Maustaste. 1–7 wählen, R drehen, Z zurück, C zentrieren, Leertaste testen.</p>",
  );
}
$("#help").onclick = help;
$("#audio").innerHTML = icon(Volume2);
$("#audio").onclick = () => {
  muted = !muted;
  $("#audio").innerHTML = icon(muted ? VolumeX : Volume2);
  sound();
};
$("#undo").innerHTML = icon(Undo2);
$("#undo").onclick = undo;
$("#home").innerHTML = icon(Scan);
$("#home").onclick = home;
$("#reset").innerHTML = icon(RotateCcw);
$("#reset").onclick = () =>
  modal(
    "Neu beginnen?",
    "<p>Der Aufbau und die Vorräte werden zurückgesetzt.</p>",
    [
      [
        "Neu beginnen",
        () => {
          remember();
          state = initial();
          cancel();
          home();
        },
      ],
    ],
  );
const badges = sites.map((v, i) => {
  let b = document.createElement("button");
  b.className = "site";
  b.innerHTML = sym(i) + raw[i] + "<b>+</b>";
  $("#labels").append(b);
  b.onclick = () => collect(i);
  return b;
});
function collect(i) {
  if (sim) return;
  remember();
  state.stock[i] += 3;
  sound(1020);
  badges[i].animate([{ scale: "1" }, { scale: "1.12" }, { scale: "1" }], 250);
  notify(raw[i] + " → +3 " + ["Platten", "Leitungen", "Dichtungen"][i]);
  update();
}
function shortage(id) {
  return parts[id].cost.map((n, i) => Math.max(0, n - state.stock[i]));
}
function focusPart() {
  if (innerWidth < 740 || innerHeight < 520) {
    if (!focusZoom) focusZoom = camera.zoom;
    camera.zoom = Math.max(
      camera.zoom,
      Math.min(
        2.45,
        (innerWidth < innerHeight ? innerWidth * 0.7 : innerHeight * 0.83) /
          ((camera.right - camera.left > 0
            ? innerWidth / (camera.right - camera.left)
            : 1) *
            5.5),
      ),
    );
    camera.updateProjectionMatrix();
    dirty = true;
  }
}
function select(id) {
  if (sim) return;
  if (id === 6 && seatOf(state.blocks))
    return notify("Ein Steuersitz ist bereits montiert.");
  moving = -1;
  selected = id;
  edit = -1;
  dir = id === 5 || id === 3 ? 4 : 0;
  if (!shortage(id).some(Boolean)) focusPart();
  sound();
  update();
}
function cancel() {
  if (focusZoom) {
    camera.zoom = focusZoom;
    camera.updateProjectionMatrix();
    focusZoom = 0;
  }
  moving = -1;
  selected = -1;
  edit = -1;
  update();
}
function moveBlock() {
  let next = state.blocks.filter((_, i) => i !== edit);
  if (!connected(next) || !next.some((b) => b.pos[1] === 0))
    return notify("Ein tragender Anschluss würde fehlen.");
  moving = edit;
  edit = -1;
  selected = state.blocks[moving].id;
  dir = state.blocks[moving].dir;
  focusPart();
  update();
}
function turn() {
  if (sim) return;
  let id = edit >= 0 ? state.blocks[edit].id : selected;
  if (id < 2) return;
  if (edit >= 0) {
    remember();
    let b = state.blocks[edit];
    b.dir = (b.dir + 1) % (id === 2 || id === 6 ? 4 : 6);
  } else dir = (dir + 1) % (id === 2 || id === 6 ? 4 : 6);
  sound();
  update();
}
function remove() {
  if (edit < 0) return;
  let next = state.blocks.filter((_, i) => i !== edit);
  if (!connected(next) || !next.some((b) => b.pos[1] === 0))
    return notify("Ein tragender Anschluss würde fehlen.");
  remember();
  state.stock = add(state.stock, parts[state.blocks[edit].id].cost);
  state.blocks = next;
  sound(240);
  cancel();
}
function place(pos) {
  if (
    selected < 0 ||
    !fits(
      state.blocks.filter((_, i) => i !== moving),
      pos,
    )
  )
    return notify("Kein freier Anschluss");
  if (moving < 0 && shortage(selected).some(Boolean))
    return notify("Sammle zuerst die markierten Rohstoffe.");
  remember();
  if (moving >= 0) state.blocks[moving] = { ...state.blocks[moving], pos, dir };
  else {
    state.stock = state.stock.map((n, i) => n - parts[selected].cost[i]);
    state.blocks.push({ pos, id: selected, dir });
  }
  sound(360);
  setTimeout(() => sound(780), 75);
  cancel();
  let obj = rig.children[state.blocks.findIndex((b) => same(pos, b.pos))],
    start = performance.now();
  function snap(t) {
    let p = Math.min(1, (t - start) / 210);
    obj.scale.setScalar(1 - 0.42 * Math.cos(p * 4.71) * (1 - p));
    dirty = true;
    if (p < 1) requestAnimationFrame(snap);
  }
  requestAnimationFrame(snap);
}
function chip(a) {
  return a
    .map((n, i) => (n ? '<span class="chip">' + sym(i) + n + "</span>" : ""))
    .join("");
}
function update() {
  save();
  dirty = true;
  const { goal, blocks, stock, won } = state,
    g = goals[goal],
    { missing, deficit } = shopping(g, blocks, stock),
    s = stats(blocks);
  let need =
    moving >= 0 ? [0, 0, 0] : selected < 0 ? deficit : shortage(selected);
  $("#labels").hidden = !!sim || (selected >= 0 && !need.some(Boolean));
  if (selected >= 0 && !need.some(Boolean)) focusPart();
  $("#resources").innerHTML = stock
    .map(
      (n, i) =>
        '<button class="resource" title="' +
        raw[i] +
        " → " +
        base[i] +
        '">' +
        sym(i) +
        "<span>" +
        base[i] +
        "</span><b>" +
        n +
        "</b></button>",
    )
    .join("");
  $("#resources")
    .querySelectorAll("button")
    .forEach(
      (b, i) =>
        (b.onclick = () => {
          if (!sim) {
            home();
            notify(raw[i] + " antippen → " + base[i]);
            badges[i].animate(
              [{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }],
              { duration: 500, iterations: 3 },
            );
          }
        }),
    );
  $("#plan").innerHTML =
    '<div class="row"><small>Bauziel ' +
    (won.includes(goal) ? "✓" : "") +
    "</small></div><button>" +
    g.name +
    icon(ChevronDown) +
    "</button><p>" +
    g.hint +
    '</p><div class="details">' +
    (missing.length
      ? "<hr><small>Vorschlag</small><p>" +
        [...new Set(missing)]
          .map(
            (id) =>
              missing.filter((x) => x === id).length + " × " + parts[id].name,
          )
          .join(" + ") +
        "</p>" +
        (deficit.some(Boolean)
          ? '<div class="row"><span class="muted">Fehlt</span>' +
            chip(deficit) +
            "</div>"
          : "<b>Alles vorhanden</b>")
      : '<hr><div class="row">' +
        icon(Zap) +
        " " +
        s.load +
        " / " +
        s.power +
        " kW · " +
        s.mass +
        " kg</div>") +
    "</div>";
  if (blocks.some((b) => blocked(blocks, b)))
    $("#plan").insertAdjacentHTML(
      "beforeend",
      '<p class="warn">Ausgang blockiert · Modul drehen</p>',
    );
  else if (s.load > s.power)
    $("#plan").insertAdjacentHTML(
      "beforeend",
      '<p class="warn">Strom reicht für ' + Math.round(s.rate * 100) + " %</p>",
    );
  $("#plan button").onclick = choose;
  badges.forEach((b, i) => b.classList.toggle("needed", need[i] > 0));
  document.querySelectorAll("nav button").forEach((b, i) => {
    b.className =
      (i === selected ? "active " : "") +
      (shortage(i).some(Boolean) ? "low" : "");
  });
  $("#undo").disabled = !history.length;
  let id = edit >= 0 ? blocks[edit].id : selected;
  $("#context").innerHTML =
    id < 0
      ? icon(Move3d) +
        (deficit.some(Boolean)
          ? "Rohstoffe auf der Insel antippen"
          : "Modul wählen und am Anschluss platzieren")
      : "<b>" +
        parts[id].name +
        "</b>" +
        (edit < 0
          ? need.some(Boolean)
            ? "Fehlt " + chip(need)
            : "Anschluss wählen"
          : "") +
        (id > 1
          ? '<button id="turn" title="Drehen">' +
            icon(RotateCcw) +
            " Drehen</button>"
          : "") +
        (edit >= 0
          ? '<button id="move" title="Versetzen">' +
            icon(Move3d) +
            '</button><button id="remove" title="Ausbauen">' +
            icon(Trash2) +
            "</button>"
          : "") +
        '<button id="cancel">' +
        icon(X) +
        "</button>";
  if ($("#turn")) {
    $("#turn").onclick = turn;
    let d = edit >= 0 ? blocks[edit].dir : dir;
    $("#turn").append(" " + ["+Z", "+X", "−Z", "−X", "↑", "↓"][d]);
  }
  if ($("#move")) $("#move").onclick = moveBlock;
  if ($("#remove")) $("#remove").onclick = remove;
  if ($("#cancel")) $("#cancel").onclick = cancel;
  $("#test").innerHTML = sim
    ? icon(Square) + " Stopp"
    : icon(Play) + " Schnelltest";
  $("#deploy").hidden = $("#cockpit").hidden = !!sim;
  if (edit >= 0 && id === 6) {
    let wiring = document.createElement("button");
    wiring.textContent = "Cockpit";
    wiring.onclick = () => configure(blocks, update);
    $("#context").prepend(wiring);
  }
  rebuild();
}
const templates = parts.map((p, i) => module3(i));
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
const translucent = new T.MeshStandardMaterial({
  color: 0x49ffda,
  transparent: true,
  opacity: 0.46,
  depthWrite: false,
});
let previewObj;
const flame = new T.Mesh(
  new T.ConeGeometry(0.26, 1.4, 10),
  new T.MeshBasicMaterial({ color: 0x55eeff, transparent: true, opacity: 0.8 }),
);
function rebuild() {
  renderer.shadowMap.needsUpdate = true;
  rig.clear();
  ghosts.clear();
  targets = [];
  hover = -1;
  previewObj = null;
  state.blocks.forEach(({ id, pos, dir }, i) => {
    let o = templates[id].clone();
    rig.add(o);
    o.position.set(...pos);
    o.position.y += 0.54;
    if (id > 1) {
      o.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dirs[dir]));
      if (dir === 2) o.rotation.set(0, Math.PI, 0);
    }
    if (edit === i) o.add(highlight);
    if (i === moving) {
      o.visible = false;
      return;
    }
    if (!sim && id >= 2) {
      let a = arrow.clone();
      a.position.set(0, 0.12, 0.17);
      if (blocked(state.blocks, state.blocks[i])) a.setColor(0xff352e);
      o.add(a);
    }
    if (sim && id === 3 && !blocked(state.blocks, state.blocks[i])) {
      let jet = flame.clone();
      jet.rotation.x = -Math.PI / 2;
      jet.position.z = -1.05;
      o.add(jet);
      o.userData.flame = jet;
    }
    if (sim && id === 4 && !blocked(state.blocks, state.blocks[i])) {
      let l = new T.PointLight(0xffdd85, 12 * stats(state.blocks).rate, 6);
      l.position.z = 0.8;
      o.add(l);
    }
    if (selected >= 0)
      for (let d of dirs) {
        let p = add(pos, d);
        if (
          !fits(
            state.blocks.filter((_, n) => n !== moving),
            p,
          ) ||
          targets.some((t) => same(t.p, p))
        )
          continue;
        let t = group(ghosts, ...p);
        t.position.y += 0.54;
        t.add(dot.clone(), border.clone());
        targets.push({ p, t });
      }
  });
  if (selected >= 0) {
    previewObj = templates[selected].clone();
    previewObj.traverse((m) => {
      if (m.isMesh) {
        m.material = translucent;
        m.castShadow = false;
      }
    });
    previewObj.visible = false;
    ghosts.add(previewObj);
    previewObj.quaternion.setFromUnitVectors(V(0, 0, 1), V(...dirs[dir]));
  }
}
function screen(v) {
  let p = v.clone().project(camera);
  return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2];
}
function nearest(e) {
  let best = Math.max(
      26,
      ((innerWidth * camera.zoom) / (camera.right - camera.left)) * 0.48,
    ),
    j = -1;
  targets.forEach(({ t }, i) => {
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
}
const ray = new T.Raycaster();
function tap(e) {
  if (field || sim) return;
  let j = nearest(e);
  if (j >= 0) return place(targets[j].p);
  ray.setFromCamera(
    {
      x: (e.clientX / innerWidth) * 2 - 1,
      y: 1 - (e.clientY / innerHeight) * 2,
    },
    camera,
  );
  let hit = ray.intersectObject(rig)[0]?.object;
  if (hit) {
    while (hit.parent !== rig) hit = hit.parent;
    moving = -1;
    edit = rig.children.indexOf(hit);
    selected = -1;
    notify(parts[state.blocks[edit].id].info);
    update();
    return;
  }
  let p = ray.ray.intersectPlane(new T.Plane(V(0, 1, 0), -0.4), V());
  let site = sites.findIndex(
    ([x, , z]) => p && Math.hypot(x - p.x, z - p.z) < 1.55,
  );
  if (site >= 0) collect(site);
  else cancel();
}
let down,
  dragging = false;
canvas.addEventListener("pointerdown", (e) => {
  if (e.isPrimary && e.button === 0) down = [e.clientX, e.clientY];
  else down = null;
});
canvas.addEventListener("pointerup", (e) => {
  if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 7) tap(e);
  down = null;
});
const floating = document.createElement("img");
floating.id = "floating";
floating.hidden = true;
document.body.append(floating);
onpointermove = (e) => {
  if (!sim && selected >= 0) {
    showTarget(nearest(e));
    floating.hidden = !dragging || hover >= 0;
    if (!floating.hidden) {
      floating.src = thumbs[selected];
      floating.style.left = e.clientX + "px";
      floating.style.top = e.clientY + "px";
    }
  }
};
onpointercancel = () => {
  down = null;
  dragging = false;
  floating.hidden = true;
};
parts.forEach((p, i) => {
  let b = document.createElement("button");
  b.innerHTML =
    "<span>" +
    (i + 1) +
    '</span><img draggable="false" src="' +
    thumbs[i] +
    '">' +
    p.name;
  b.title = p.info;
  b.onpointerdown = (e) => {
    if (e.button !== 0) return;
    b.setPointerCapture(e.pointerId);
    select(i);
    dragging = true;
    notify(
      p.info +
        " · " +
        p.cost
          .map((n, j) => (n ? n + " × " + base[j] : ""))
          .filter(Boolean)
          .join(", "),
    );
  };
  b.onpointerup = (e) => {
    if (dragging && hover >= 0) place(targets[hover].p);
    dragging = false;
    floating.hidden = true;
  };
  b.onclick = (e) => {
    if (e.detail === 0) select(i);
  };
  $("nav").append(b);
});
let last = 0;
function toggle() {
  if (sim) return finish();
  cancel();
  home();
  sim = {
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    angle: 0,
    t: 0,
    range: 0,
    height: 0,
    light: 0,
  };
  for (let el of [
    "#plan",
    "#labels",
    "#tools",
    "nav",
    "#context",
    "#resources",
  ])
    $(el).hidden = true;
  $("#notice").textContent = "";
  last = performance.now();
  sound(240);
  update();
}
function finish() {
  let s = sim,
    g = goals[state.goal],
    win = g.metric && s[g.metric] >= g.target,
    rate = stats(state.blocks).rate;
  if (win && !state.won.includes(state.goal)) state.won.push(state.goal);
  sim = null;
  rig.position.set(0, 0, 0);
  rig.rotation.y = 0;
  for (let el of [
    "#plan",
    "#labels",
    "#tools",
    "nav",
    "#context",
    "#resources",
  ])
    $(el).hidden = false;
  $("#readout").textContent = "";
  home();
  update();
  let tip = state.blocks.some((b) => blocked(state.blocks, b))
    ? "Ein anderes Modul verdeckt einen Ausgang. Drehe oder versetze das rot markierte Teil."
    : rate < 1
      ? "Die Verbraucher erhalten nur " +
        Math.round(rate * 100) +
        " % Leistung. Ein weiterer Akku hilft."
      : Math.abs(s.angle) > 0.75
        ? "Die Kraft greift seitlich an. Verteile den Schub gleichmäßig um den Schwerpunkt."
        : win
          ? "Probiere das nächste Ziel mit deinem bestehenden Aufbau."
          : "Prüfe die Pfeile, das Gewicht und den Bodenkontakt deiner Räder.";
  modal(
    win ? "Ziel erreicht!" : "Test beendet",
    "<p>" +
      s.range.toFixed(1) +
      " m Strecke · " +
      s.height.toFixed(1) +
      " m Höhe · " +
      s.light.toFixed(1) +
      " Lichtleistung</p><p>" +
      tip +
      "</p>",
    [["Bauziel wählen", choose]],
  );
}
let field = null;
const demo = loan();
try {
  const saved = JSON.parse(localStorage.loanBoard || "null");
  if (saved?.length === demo.length)
    demo.forEach((b, i) => Object.assign(b, saved[i]));
} catch {}
function saveDemo() {
  try {
    localStorage.loanBoard = JSON.stringify(demo);
  } catch {}
}
$("#cockpit").onclick = () => {
  const own = seatOf(state.blocks);
  const blocks = own ? state.blocks : demo;
  configure(
    blocks,
    () => {
      if (own) {
        if (!field) update();
      } else saveDemo();
    },
    {
      borrowed: !own,
      start: !own || !blocked(blocks, own) ? () => enter(blocks, !own) : null,
    },
  );
};

function enter(blocks, borrowed) {
  cancel();
  controls.enabled = false;
  last = performance.now();
  field = expedition({
    blocks,
    renderer,
    loan: borrowed,
    save: borrowed ? saveDemo : save,
    reward(i) {
      state.stock[i] += 6;
      save();
      sound(1100);
      notify("+6 × " + base[i] + " für die Werkbank");
    },
    exit() {
      field = null;
      controls.enabled = true;
      home();
      update();
    },
  });
}
function launch() {
  const b = state.blocks,
    seat = seatOf(b);
  const choices = [];
  let status;
  if (!seat) {
    status =
      "Dein Aufbau braucht einen Steuersitz. Setze ihn auf einen freien Anschluss, etwa auf den Akku. Lass darüber Platz.";
    choices.push(["Steuersitz wählen", () => select(6)]);
  } else if (blocked(b, seat)) {
    status = "Der Steuersitz ist verdeckt. Versetze das Modul direkt darüber.";
  } else {
    status = b.some(active)
      ? "Die Belegung folgt zunächst deiner Anordnung. Du kannst sie jederzeit im Cockpit ändern."
      : "Der Sitz ist bereit. Für Bewegung oder Licht fehlen noch aktive Module.";
    choices.push(
      ["Mit meinem Aufbau starten", () => enter(b, false)],
      [
        "Cockpit bauen",
        () =>
          configure(b, () => {
            update();
            launch();
          }),
      ],
    );
  }
  choices.push(["Leihaufbau ausprobieren", () => enter(demo, true)]);
  modal(
    "Küstenstraße",
    "<p>" +
      status +
      "</p><p><b>E</b> einsteigen und aussteigen · <b>C</b> Sicht wechseln · Blick durch Ziehen drehen. Auf dem Handy die eingeblendeten Tasten nutzen. Im Cockpit verbindest du Instrumente mit Modulen.</p><p>Folge dem Pfeil und sammle an den gelben Stationen zu Fuß Material. Der Leihaufbau lässt deinen Entwurf unverändert.</p>",
    choices,
  );
}
$("#deploy").onclick = launch;
$("#test").onclick = toggle;
onkeydown = (e) => {
  let k = e.key.toLowerCase();
  if (field || $("dialog[open]") || e.repeat) return;
  if (k === " ") {
    e.preventDefault();
    toggle();
    return;
  }
  if (sim) {
    if (k === "escape") finish();
    return;
  }
  if ("1234567".includes(k) && k.length === 1) select(+k - 1);
  if (k === "r") turn();
  if (k === "c") home();
  if (k === "escape") cancel();
  if (k === "delete") remove();
  if (k === "z") undo();
};
controls.addEventListener("change", () => (dirty = true));
function loop(t) {
  requestAnimationFrame(loop);
  if (field) {
    field.frame(Math.max(0, (t - last) / 1000));
    last = t;
    return;
  }
  if (sim) {
    let dt = Math.min(0.09, (t - last) / 1000);
    last = t;
    for (let i = 0; i < 4; i++) step(state.blocks, sim, dt / 4);
    renderer.shadowMap.needsUpdate = true;
    let power = stats(state.blocks).rate;
    state.blocks.forEach((b, i) => {
      let o = rig.children[i];
      if (b.id === 2 && b.pos[1] === 0 && sim.y <= 0.01) {
        rollWheel(
          o,
          sim.x - rig.position.x,
          sim.z - rig.position.z,
          rig.rotation.y,
          sim.angle,
        );
      }
      if (b.id === 5 && !blocked(state.blocks, b))
        o.children[0].rotation.y = sim.t * 20 * power;
      if (b.id === 3 && o.userData.flame)
        o.userData.flame.scale.y = power * (0.8 + 0.2 * Math.sin(t * 0.05));
    });
    rig.position.set(sim.x, sim.y, sim.z);
    rig.rotation.y = sim.angle;
    let target = V(sim.x, sim.y + 0.1, sim.z);
    camera.position.add(target.clone().sub(controls.target));
    controls.target.copy(target);
    $("#readout").textContent =
      sim.range.toFixed(1) +
      " m Strecke · " +
      sim.height.toFixed(1) +
      " m Höhe · " +
      Math.round(stats(state.blocks).rate * 100) +
      " % Strom";
    dirty = true;
    if (sim.t >= 5 || sim.range >= 13 || sim.height >= 9) finish();
  }
  controls.update();
  if (!dirty) return;
  dirty = false;
  camera.updateMatrixWorld();
  badges.forEach((b, i) => {
    let [x, y] = screen(V(sites[i][0], 1.6, sites[i][2]));
    let plan = $("#plan").getBoundingClientRect();
    if (
      x < plan.right + b.offsetWidth / 2 + 5 &&
      y < plan.bottom + b.offsetHeight + 6
    )
      y = plan.bottom + b.offsetHeight + 6;
    b.style.left =
      Math.max(
        b.offsetWidth / 2 + 6,
        Math.min(innerWidth - b.offsetWidth / 2 - 6, x),
      ) + "px";
    b.style.top =
      Math.max(
        innerHeight < 535 ? 55 : 95,
        Math.min(innerHeight - (innerHeight < 535 ? 100 : 168), y),
      ) + "px";
  });
  renderer.render(scene, camera);
}
window.addEventListener("resize", () => (dirty = true));
update();
requestAnimationFrame(loop);
