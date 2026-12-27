import { workshopInput } from "./workshopInput.js";
import { construction } from "./construction.js";
import { shortcut } from "./commands.js";
import "./input.css";
import "./mechanics.css";
import { labs, issues, describe } from "./mechanics.js";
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
  Redo2,
  Copy,
  Focus,
  RotateCw,
  Repeat2,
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
const query = new URL(location.href).searchParams;
const labId = query.get("labor");
const example = Object.hasOwn(labs, labId) ? labs[labId] : null;
const template = example
  ? { goal: 3, stock: [40, 40, 40], won: [], blocks: example.build() }
  : undefined;
const saveKey = example ? "technik-1-" + labId : "werkfeld2";
const shop = createWorkshop(load(saveKey) ?? template);
let page = example ? 1 : 0;
function labLinks() {
  return (
    '<div class="labs">' +
    [["", "Eigener Bau"], ...Object.entries(labs).map(([k, v]) => [k, v.label])]
      .map(([key, title]) => {
        const url = new URL(location.href);
        url.searchParams.delete("studie");
        if (key) url.searchParams.set("labor", key);
        else url.searchParams.delete("labor");
        return (
          "<a " +
          ((example ? labId : "") === key ? 'aria-current="page" ' : "") +
          'href="' +
          (url.search || "?") +
          '">' +
          title +
          "</a>"
        );
      })
      .join("") +
    "</div>"
  );
}
const build = construction(shop);
let state = shop.snapshot(),
  sim = null,
  ac,
  muted = false,
  timeout;
function save() {
  state = shop.snapshot();
  persist(saveKey, state);
}
function saveBoard(blocks) {
  shop.saveCockpit(blocks);
  save();
}
function historyStep(action) {
  if (sim || !shop[action]()) return;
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
canvas.tabIndex = -1;
dialog.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !e.defaultPrevented) {
    e.preventDefault();
    dialog.close();
    canvas.focus({ preventScroll: true });
  }
});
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
const key = (id) => "<kbd>" + shortcut("workshop", id) + "</kbd>";
function help() {
  const rows = [
    ["T", "Basis und Technik wechseln"],
    ["1 – 7", "Modul aufnehmen"],
    ["Ziehen", "Teil versetzen · Loslassen baut ein"],
    ["R / ⇧ R", "Am Zeiger drehen / zurückdrehen"],
    ["Mausrad", "Beim Ziehen drehen · sonst zoomen"],
    ["⇧ + Mausrad", "In der Vorschau oder am Zeiger drehen"],
    ["G / Q", "Versetzen / gleiches Modul aufnehmen"],
    ["⇧ + Klick", "Weiteres Exemplar bauen"],
    ["⇧ + P", "Serie ein- oder ausschalten"],
    ["Entf", "Ausbauen und Kosten zurückerhalten"],
    ["Esc / Rechtsklick", "Abbrechen"],
    ["Strg oder ⌘ + Z", "Rückgängig · mit ⇧ wiederholen"],
    ["Alt + Ziehen", "Kamera auch über Bauteilen drehen"],
    ["Mittlere / rechte Taste", "Ansicht verschieben"],
    ["F / C", "Teil fokussieren / Ansicht zurücksetzen"],
    ["B / Leertaste", "Bauziel / Schnelltest"],
    ["Tab / Enter", "Cockpit / in die Welt"],
  ];
  modal(
    "Bedienung",
    '<p>Für die erste Fahrt Schrott, Kupfererz und Kautschuk sammeln. An jedes Ende ein Rad setzen, auf den Akku einen Sitz. Pfeile zeigen die Richtung.</p><p><b>Technik</b> · Motor, Wellen und Räder nebeneinander mit parallelen Pfeilen einbauen. Lenkmodule direkt neben die Räder setzen. Für Auftrieb Düsen und Tragflächen nach vorn richten, die Klappen hinten an die Flächen stecken. Ein Klick zeigt gekoppelte Teile. Antrieb und Flug sind getrennt gespeicherte Bauplätze.</p><div class="keyList">' +
      rows
        .map(
          ([keys, label]) =>
            "<kbd>" + keys + "</kbd><span>" + label + "</span>",
        )
        .join("") +
      "</div><p>Beim Bauen zählt zuerst das Teil in der Hand, dann das unter der Maus, sonst die Auswahl. Ein Teil lässt sich auch anklicken und über die Werkzeugleiste bearbeiten.</p><p><b>Touch</b> · Teil antippen, „Versetzen“ wählen und Anschluss antippen. Ein Finger dreht die Ansicht. Zwei Finger verschieben und zoomen.</p><p><b>Cockpit</b> · Umschalt und Ziehen markiert. Enter verbindet. Mit + und − die Stärke ändern. Strg/⌘ + I kehrt die Wirkung um. F2 benennt um. Belegte Taste drücken zum Testen, Esc zurück, Strg/⌘ + S speichert.</p>",
  );
}
$("#audio").innerHTML = icon(Volume2);
$("#audio").onclick = () => {
  muted = !muted;
  $("#audio").innerHTML = icon(muted ? VolumeX : Volume2);
  sound();
};
$("#undo").innerHTML = icon(Undo2);
$("#redo").innerHTML = icon(Redo2);
$("#home").innerHTML = icon(Scan);

$("#reset").innerHTML = icon(RotateCcw);
$("#reset").onclick = () =>
  modal(
    "Neu beginnen?",
    "<p>Der Aufbau und die Vorräte werden zurückgesetzt.</p>",
    [
      [
        "Neu beginnen",
        () => {
          shop.reset(template);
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
const problems = {
  support: "Dieses Teil hält den Aufbau zusammen.",
  seat: "Ein Steuersitz ist bereits montiert.",
  stock: "Sammle zuerst die markierten Rohstoffe.",
  socket: "Kein freier Anschluss.",
};
function change(issue, tone = 560) {
  if (issue) {
    notify(problems[issue] ?? problems.socket);
    return issue;
  }
  sound(tone);
  update();
}
function select(id) {
  if (!sim) return change(build.take(id));
}
function cancel() {
  display.restoreZoom();
  build.idle();
  update();
}
function place(pos, repeat = false) {
  const issue = build.drop(pos, repeat);
  if (issue) return change(issue);
  if (build.hand.selected < 0) display.restoreZoom();
  change(null, 360);
  setTimeout(() => sound(780), 75);
  display.snap(state.blocks.findIndex((b) => same(pos, b.pos)));
}
function chip(a) {
  return a
    .map((n, i) => (n ? '<span class="chip">' + sym(i) + n + "</span>" : ""))
    .join("");
}
function update() {
  save();
  const { selected, moving, edit, dir, repeat } = build.hand;

  const { goal, blocks, stock, won } = state,
    g = goals[goal],
    { missing, deficit } = shopping(g, blocks, stock),
    s = stats(blocks);
  let need =
    moving >= 0 ? [0, 0, 0] : selected < 0 ? deficit : shortage(selected);
  $("#labels").hidden = !!sim || (selected >= 0 && !need.some(Boolean));
  if (selected >= 0 && !need.some(Boolean)) focusPart();
  else display.restoreZoom();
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
            notify(raw[i] + " sammeln → " + base[i]);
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
    (example && goal === 3
      ? example.label +
        " · Tab zum Testen" +
        (seatOf(blocks)?.board ? "" : " · " + example.hint)
      : g.hint) +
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
        Number(s.mass.toFixed(2)) +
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
  $("#plan").insertAdjacentHTML(
    "beforeend",
    '<div class="diagnostics">' + describe(blocks) + "</div>" + labLinks(),
  );
  input.bind($("#plan button"), "goal");
  badges.forEach((b, i) => b.classList.toggle("needed", need[i] > 0));
  $("#shelf").innerHTML =
    "<span>T</span>" + icon(Layers) + (page ? "Basis" : "Technik");
  document.querySelectorAll("nav [data-part]").forEach((b, i) => {
    b.hidden = Math.floor(i / 7) !== page;
    b.className =
      (i === selected ? "active " : "") +
      (shortage(i).some(Boolean) ? "low" : "");
  });
  $("#undo").disabled = !shop.canUndo;
  $("#redo").disabled = !shop.canRedo;
  const id = edit >= 0 ? blocks[edit].id : selected;
  const context = $("#context");
  const direction = edit >= 0 ? blocks[edit].dir : dir;
  const hint =
    id < 0
      ? deficit.some(Boolean)
        ? "Rohstoffe sammeln"
        : "Modul wählen"
      : edit >= 0
        ? "Ziehen zum Versetzen"
        : moving >= 0
          ? "Neuen Anschluss wählen"
          : "Anschluss wählen";
  context.innerHTML =
    id < 0
      ? icon(Move3d) +
        hint +
        '<span class="desktopHints"><kbd>1–7</kbd> Bauen · Teil ziehen · ' +
        key("help") +
        " Hilfe</span>"
      : "<b>" +
        parts[id].name +
        "</b>" +
        (edit < 0 && need.some(Boolean)
          ? "Fehlt " + chip(need)
          : '<span class="contextTip">' + hint + "</span>");
  function tool(id, cmd, symbol, label = "", arg) {
    const button = document.createElement("button");
    button.id = id;
    button.innerHTML =
      icon(symbol) +
      (label ? "<span>" + label + "</span>" : "") +
      (shortcut("workshop", cmd) ? key(cmd) : "");
    input.bind(button, cmd, arg);
    button.setAttribute("aria-label", button.title || label);
    context.append(button);
    return button;
  }
  if (id >= 0) {
    if (parts[id].directions > 1) {
      tool("reverse", "reverse", RotateCcw, "", edit);
      tool(
        "turn",
        "rotate",
        RotateCw,
        ["+Z", "+X", "−Z", "−X", "↑", "↓"][direction],
        edit,
      );
    }
    if (edit >= 0) {
      tool("move", "move", Move3d, "Versetzen", edit);
      if (!parts[id].seat) tool("copy", "copy", Copy, "", edit);
      tool("focusPart", "focus", Focus, "", edit);
      tool("remove", "remove", Trash2, "", edit);
    } else if (moving < 0 && !parts[id].seat) {
      const again = tool("repeat", "repeat", Repeat2, "Serie");
      again.setAttribute("aria-pressed", String(repeat));
      again.title = "Mehrfach platzieren · alternativ Umschalt halten";
    }
    tool("cancel", "cancel", X);
  }
  $("#test").innerHTML = sim
    ? icon(Square) + " Stopp"
    : icon(Play) + " Schnelltest";
  $("#deploy").hidden = $("#cockpit").hidden = !!sim;
  if (edit >= 0 && parts[id].seat) {
    let wiring = document.createElement("button");
    wiring.textContent = "Cockpit";
    input.bind(wiring, "cockpit");
    $("#context").prepend(wiring);
  }
  rebuild();
  input.refresh();
}

function rebuild() {
  const { edit, selected, moving, dir } = build.hand;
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
const floating = document.createElement("img");
floating.id = "floating";
floating.hidden = true;
const cue = document.createElement("div");
cue.id = "partCue";
cue.hidden = true;
document.body.append(floating, cue);
function paint(point, hit, carrying) {
  const { selected } = build.hand;
  const result = build.preview(state, hit.position);
  floating.hidden = !point || !carrying || !!hit.position || selected < 0;
  if (!floating.hidden) {
    if (floating.src !== thumbs[selected]) floating.src = thumbs[selected];
    floating.style.left = point.clientX + "px";
    floating.style.top = point.clientY + "px";
  }
  const name =
    hit.index === undefined ? "" : parts[state.blocks[hit.index].id].name;
  const text = result
    ? {
        ready: carrying ? "Loslassen zum Einbauen" : "Klick zum Einbauen",
        stock: "Material fehlt",
        blocked: "Ausgang blockiert",
        ...issues,
      }[result]
    : carrying
      ? "Zum Anschluss ziehen"
      : selected < 0
        ? name
        : "";
  if (result) display.previewStatus(result);
  cue.hidden = !point || !text || point.pointerType === "touch";
  if (!cue.hidden) {
    cue.dataset.status = result ?? "";
    if (cue.textContent !== text) cue.textContent = text;
    cue.style.left =
      Math.max(
        8,
        Math.min(innerWidth - cue.offsetWidth - 8, point.clientX + 19),
      ) + "px";
    cue.style.top = Math.max(8, point.clientY - 39) + "px";
  }
}
const input = workshopInput({
  canvas,
  display,
  hand: () => build.hand,
  paint,
  enabled: () =>
    field || $("dialog[open]") ? null : sim ? "test" : "workshop",
  actions: {
    palette: select,
    hotkey(i) {
      const id = page * 7 + i;
      if (parts[id]) select(id);
    },
    shelf() {
      page = 1 - page;
      update();
    },
    collect,
    place,
    cancel,
    inspect(i) {
      display.restoreZoom();
      build.inspect(i);
      notify(parts[state.blocks[i].id].info);
      update();
    },
    move(i) {
      if (i >= 0) change(build.move(i));
    },
    copy(i) {
      if (build.hand.selected >= 0) return cancel();
      if (i >= 0) change(build.copy(i));
    },
    repeat() {
      build.repeat();
      update();
    },
    rotate: (i) => rotate(i, 1),
    reverse: (i) => rotate(i, -1),
    remove(i) {
      if (build.hand.selected >= 0) return cancel();
      if (i >= 0) change(build.remove(i), 240);
    },
    focus(i) {
      if (i >= 0) display.framePart(i);
    },
    restore(before) {
      display.restoreZoom();
      build.restore(before);
      update();
    },
    undo: () => historyStep("undo"),
    redo: () => historyStep("redo"),
    home,
    test: toggle,
    help,
    goal: choose,
    launch,
    cockpit: openCockpit,
  },
});
function rotate(i, delta) {
  const { selected } = build.hand;
  const id = selected >= 0 ? selected : state.blocks[i]?.id;
  if (!parts[id] || parts[id].directions === 1) return;
  build.turn(i, delta);
  change(null);
}
for (const id of ["undo", "redo", "home", "help", "test", "cockpit"])
  input.bind($("#" + id), id);
input.bind($("#deploy"), "launch");
parts.forEach((p, i) => {
  const b = document.createElement("button");
  b.innerHTML =
    "<span>" +
    ((i % 7) + 1) +
    '</span><img draggable="false" src="' +
    thumbs[i] +
    '">' +
    p.name;
  b.title =
    p.info +
    " · " +
    p.cost
      .map((n, j) => (n ? n + " × " + base[j] : ""))
      .filter(Boolean)
      .join(", ");
  b.dataset.part = i;
  input.tray(b, i);
  $("nav").append(b);
});
const shelf = document.createElement("button");
shelf.id = "shelf";
input.bind(shelf, "shelf");
$("nav").append(shelf);
let last = 0;
function toggle() {
  input.release();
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
  const fault = s.modules.find((m) => m.issue);
  let tip = state.blocks.some((b) => blocked(state.blocks, b))
    ? "Ein anderes Modul verdeckt einen Ausgang. Drehe oder versetze das rot markierte Teil."
    : fault
      ? issues[fault.issue]
      : rate < 1
        ? "Die Verbraucher erhalten nur " +
          Math.round(rate * 100) +
          " % Leistung. Ein weiterer Akku hilft."
        : s.offCenter
          ? "Die Kraft greift seitlich an. Verteile den Schub gleichmäßig um den Schwerpunkt."
          : win
            ? "Probiere das nächste Ziel mit deinem bestehenden Aufbau."
            : seatOf(state.blocks)
              ? "Teste die Steuerung mit Tab im Cockpit. Im Schnelltest stehen Lenkung und Klappen auf neutral."
              : "Prüfe die Pfeile, das Gewicht und den Bodenkontakt.";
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
    [
      ...(seatOf(state.blocks) ? [["Im Cockpit testen", openCockpit]] : []),
      ["Bauziel wählen", choose],
    ],
  );
}
let field = null;
const savedDemo = load("loanBoard");
const lab = load("rotorLab") ?? rotorLab();
const demo = savedDemo?.length === loan().length ? savedDemo : loan();
function saveDemo() {
  persist("loanBoard", demo);
}
function openCockpit() {
  input.release();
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
}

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
  input.release();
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
  input.release();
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
  if (!sim) input.refresh();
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
