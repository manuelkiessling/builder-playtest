import { textureSettings } from "./graphics.js";
import { resolutionControl } from "./resolution.js";
import { configure } from "./editor.js";
import { expedition } from "./expedition.js";
import {
  harvest,
  salvage,
  seatOf,
  loan,
  rotorLab,
  active,
  createWorkshop,
  quickTest,
  outputs,
  same,
  shopping,
  stats,
  blocked,
  shortage as missingFor,
  detachable,
  nextDirection,
  sockets,
  launchIssue,
} from "../core/index.js";
import { raw, base, parts, goals } from "./labels.js";
import { workshopView } from "../three/index.js";
import { load, persist } from "./storage.js";
import { watchContext } from "./recovery.js";
import { skin, bindSwitch, graphics, retry, framePresented } from "./theme.js";
import {
  Play,
  Undo2,
  Scan,
  RotateCcw,
  Volume2,
  VolumeX,
  ChevronDown,
  Layers,
  Orbit,
  CircleDot,
  Square,
  Move3d,
  Trash2,
  X,
  Zap,
} from "lucide";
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
const resolution = resolutionControl(
  retry,
  (value) => display.setResolution(value),
  () => textureSettings(modal, graphics),
);
$(".buttons").prepend(resolution);
const display = workshopView($("#world"), skin, {
  resolution: Number(resolution.value),
  canvas: graphics.canvas,
});
const { canvas, home, focusPart, renderer } = display;
watchContext(canvas);
let thumbs = display.reskin(skin);
function reskin() {
  thumbs = display.reskin(skin);
  document
    .querySelectorAll("nav img")
    .forEach((img, i) => (img.src = thumbs[i]));
  rebuild();
}
bindSwitch($("#skin"), reskin);
const shop = createWorkshop(load("werkfeld2"));
let moving = -1,
  state = shop.snapshot(),
  selected = -1,
  dir = 0,
  edit = -1,
  sim = null,
  ac,
  muted = false,
  timeout;
function save() {
  state = shop.snapshot();
  persist("werkfeld2", state);
}
function saveBoard(blocks) {
  shop.saveCockpit(blocks);
  save();
}
function undo() {
  if (sim || !shop.undo()) return;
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
        shop.choose(i);
        cancel();
      },
    ]),
  );
}
function help() {
  modal(
    "Deine erste Maschine",
    "<p><b>1 · Ziel wählen.</b> Tippe auf das Bauziel. Der Plan zeigt den Bedarf für einen möglichen Aufbau.</p><p><b>2 · Einsammeln.</b> Tippe auf eine Fundstelle am Bauplatz. Jede Ladung ergibt automatisch drei Bausteine. Die Vorräte oben zeigen deine Bestände.</p><p><b>3 · Verbinden.</b> Wähle unten ein Modul, dann einen hellen Anschluss. Ziehen geht auch. Tippe auf ein montiertes Teil, um es zu drehen oder auszubauen.</p><p><b>4 · Ausprobieren.</b> Die Pfeile zeigen die Schubrichtung. Für den ersten Versuch setze je ein Rad außen links und rechts an den Träger. Ein Akku speist alle verbundenen Teile.</p><p><b>5 · In die Welt.</b> Baue einen Steuersitz und wähle „In die Welt“. Im Cockpit bestimmst du, welche Instrumente deine Module steuern. Alternativ steht ein Leihaufbau bereit.</p><p>Ansicht mit einem Finger drehen, mit zwei Fingern zoomen und verschieben. Am PC mit Maus, Rad und rechter Maustaste. 1–7 wählen, R drehen, Z zurück, C zentrieren, Leertaste testen.</p>",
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
          shop.reset();
          cancel();
          home();
        },
      ],
    ],
  );
const badges = raw.map((v, i) => {
  let b = document.createElement("button");
  b.className = "site";
  b.innerHTML = sym(i) + raw[i] + "<b>+</b>";
  $("#labels").append(b);
  b.onclick = () => collect(i);
  return b;
});
function collect(i) {
  if (sim) return;
  shop.collect(i);
  sound(1020);
  badges[i].animate([{ scale: "1" }, { scale: "1.12" }, { scale: "1" }], 250);
  notify(
    raw[i] + " → +" + harvest + " " + ["Platten", "Leitungen", "Dichtungen"][i],
  );
  update();
}
function shortage(id) {
  return missingFor(state.stock, id);
}
function select(id) {
  if (sim) return;
  if (parts[id].seat && seatOf(state.blocks))
    return notify("Ein Steuersitz ist bereits montiert.");
  moving = -1;
  selected = id;
  edit = -1;
  dir = parts[id].defaultDir;
  if (!shortage(id).some(Boolean)) focusPart();
  sound();
  update();
}
function cancel() {
  display.restoreZoom();
  moving = -1;
  selected = -1;
  edit = -1;
  update();
}
function moveBlock() {
  if (!detachable(state.blocks, edit))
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
  if (id < 0 || parts[id].directions === 1) return;
  if (edit >= 0) shop.rotate(edit);
  else dir = nextDirection(id, dir);
  sound();
  update();
}
function remove() {
  if (edit < 0) return;
  if (!shop.remove(edit))
    return notify("Ein tragender Anschluss würde fehlen.");
  sound(240);
  cancel();
}
function place(pos) {
  const issue = shop.place({ id: selected, pos, dir, moving });
  if (issue)
    return notify(
      issue === "stock"
        ? "Sammle zuerst die markierten Rohstoffe."
        : "Kein freier Anschluss",
    );
  sound(360);
  setTimeout(() => sound(780), 75);
  cancel();
  display.snap(state.blocks.findIndex((b) => same(pos, b.pos)));
}
function chip(a) {
  return a
    .map((n, i) => (n ? '<span class="chip">' + sym(i) + n + "</span>" : ""))
    .join("");
}
function update() {
  save();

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
  $("#undo").disabled = !shop.canUndo;
  let id = edit >= 0 ? blocks[edit].id : selected;
  $("#context").innerHTML =
    id < 0
      ? icon(Move3d) +
        (deficit.some(Boolean)
          ? "Rohstoffe am Bauplatz antippen"
          : "Modul wählen und am Anschluss platzieren")
      : "<b>" +
        parts[id].name +
        "</b>" +
        (edit < 0
          ? need.some(Boolean)
            ? "Fehlt " + chip(need)
            : "Anschluss wählen"
          : "") +
        (parts[id].directions > 1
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
  if (edit >= 0 && parts[id].seat) {
    let wiring = document.createElement("button");
    wiring.textContent = "Cockpit";
    wiring.onclick = () =>
      configure(
        blocks,
        () => {
          saveBoard(blocks);
          update();
        },
        { preview: display.preview },
      );
    $("#context").prepend(wiring);
  }
  rebuild();
}

function rebuild() {
  const { blocks } = state;
  display.rebuild({
    blocks,
    test: !!sim,
    supply: sim?.snapshot() ?? outputs(blocks),
    edit,
    moving,
    selected,
    dir,
    positions: selected >= 0 ? sockets(blocks, moving) : [],
  });
}
function tap(e) {
  if (field || sim) return;
  const { position, index, site } = display.pick(e);
  if (position) return place(position);
  if (index !== undefined) {
    moving = -1;
    edit = index;
    selected = -1;
    notify(parts[state.blocks[edit].id].info);
    update();
  } else if (site >= 0) collect(site);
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
  if (!sim && selected >= 0 && !document.querySelector(".builder[open]")) {
    display.showTarget(e);
    floating.hidden = !dragging || !!display.target;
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
    if (dragging && display.target) place(display.target);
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
  sim = quickTest(state.blocks, state.goal);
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
  const s = sim.snapshot(),
    { win, rate } = s;
  if (win) shop.recordWin(state.goal);
  sim = null;
  display.resetRig();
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
      : s.offCenter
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
const savedDemo = load("loanBoard");
const lab = load("rotorLab") ?? rotorLab();
const demo = savedDemo?.length === loan().length ? savedDemo : loan();
function saveDemo() {
  persist("loanBoard", demo);
}
$("#cockpit").onclick = () => {
  const own = seatOf(state.blocks);
  const blocks = own ? state.blocks : demo;
  configure(
    blocks,
    () => {
      if (own) {
        saveBoard(blocks);
        if (!field) update();
      } else saveDemo();
    },
    {
      preview: display.preview,
      borrowed: !own,
      start: !launchIssue(blocks) ? () => enter(blocks, !own) : null,
    },
  );
};

function openLab(study = false) {
  configure(
    study ? rotorLab() : lab,
    (committed) => {
      if (!study && committed) persist("rotorLab", lab);
    },
    {
      borrowed: true,
      lab: true,
      study,
      preview: display.preview,
      start: study ? null : () => enter(lab, true),
    },
  );
}
function enter(blocks, borrowed) {
  if (!borrowed) saveBoard(blocks);
  cancel();
  display.enable(false);
  last = performance.now();
  field = expedition({
    blocks,
    renderer,
    preview: display.preview,
    resolution,
    loan: borrowed,
    save:
      blocks === lab
        ? () => persist("rotorLab", lab)
        : borrowed
          ? saveDemo
          : () => saveBoard(blocks),
    reward(i) {
      shop.reward(i);
      save();
      sound(1100);
      notify("+" + salvage + " × " + base[i] + " für die Werkbank");
    },
    exit() {
      resolution.lastElementChild.hidden = false;
      $(".buttons").prepend(resolution);
      field = null;
      display.enable(true);
      if (display.skin !== skin) reskin();
      home();
      update();
    },
  });
}
function launch() {
  const b = state.blocks,
    issue = launchIssue(b);
  const choices = [];
  let status;
  if (issue === "noSeat") {
    status =
      "Dein Aufbau braucht einen Steuersitz. Setze ihn auf einen freien Anschluss, etwa auf den Akku. Lass darüber Platz.";
    choices.push(["Steuersitz wählen", () => select(6)]);
  } else if (issue === "noHeadroom") {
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
          configure(
            b,
            () => {
              saveBoard(b);
              update();
              launch();
            },
            { preview: display.preview },
          ),
      ],
    );
  }
  choices.push(
    ["Leihaufbau ausprobieren", () => enter(demo, true)],
    ["Rotorlabor · 17 Rotoren", openLab],
  );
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
function loop(t) {
  requestAnimationFrame(loop);
  if (field) {
    field.frame(Math.max(0, (t - last) / 1000));
    framePresented();
    last = t;
    return;
  }
  if (sim) {
    const dt = Math.max(0, (t - last) / 1000);
    last = t;
    const s = sim.advance(dt);
    display.present(s, dt);
    $("#readout").textContent =
      s.range.toFixed(1) +
      " m Strecke · " +
      s.height.toFixed(1) +
      " m Höhe · " +
      Math.round(s.rate * 100) +
      " % Strom";

    if (s.done) finish();
  }
  const positions = display.draw();
  if (!positions) return;
  framePresented();
  badges.forEach((b, i) => {
    let [x, y] = positions[i];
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
}
update();
if (retry) notify("Werft nach Startabbruch mit 270p geladen.");
requestAnimationFrame(loop);

if (new URL(location.href).searchParams.get("labor") === "rotoren")
  openLab(new URL(location.href).searchParams.get("studie") === "1");
