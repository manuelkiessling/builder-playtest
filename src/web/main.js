import { focusStack } from "./scope.js";
import { precisionPanel } from "./precision.js";
import { workshopInput } from "./workshopInput.js";
import { construction } from "./construction.js";
import { shortcut } from "./commands.js";
import "./input.css";
import "./mechanics.css";
import { labs, issues, describe, workspaceId } from "./mechanics.js";
import { textureSettings } from "./graphics.js";
import { resolutionControl } from "./resolution.js";
import { configure } from "./editor.js";
import { expedition } from "./expedition.js";
import {
  harvest,
  salvage,
  seatOf,
  initialBuild,
  roadLab,
  rotorLab,
  active,
  createWorkshop,
  outputs,
  same,
  shopping,
  stats,
  blocked,
  shortage as missingFor,
  guidePoints,
  kitDraft,
  launchIssue,
} from "../core/index.js";
import { raw, base, parts, goals } from "./labels.js";
import { workshopView } from "../three/index.js";
import { buildKey, buildSlot, load, persist } from "./storage.js";
import { watchContext } from "./recovery.js";
import { skin, bindSwitch, graphics, retry, framePresented } from "./theme.js";
import {
  Undo2,
  Redo2,
  Copy,
  Focus,
  RotateCw,
  Repeat2,
  Scan,
  RotateCcw,
  FileClock,
  Volume2,
  VolumeX,
  ChevronDown,
  Layers,
  Orbit,
  CircleDot,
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
const { canvas, renderer } = display;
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
const labId = workspaceId(query.get("labor")),
  example = labs[labId];
const template = initialBuild(example.build());
const slot = buildSlot(buildKey(labId, example.revision), template);
const shop = createWorkshop(slot.initial);
const scope = focusStack();
let cutaway = false;
function home() {
  scope.clear();
  build.idle();
  update();
  display.home();
}
function inspect(i) {
  if (build.hand.selected >= 0) {
    build.anchor(i);
    update();
    return;
  }
  if (
    i >= 0 &&
    scope.read(state.blocks).keys &&
    !scope.read(state.blocks).keys.has(state.blocks[i].m.key)
  )
    return zoom(i, "branch");
  build.inspect(i);
  update();
}
function zoom(i, level) {
  if (i < 0 || !state.blocks[i] || build.hand.selected >= 0) return;
  scope.open(state.blocks, i, level);
  build.inspect(i);
  update();
  display.frameScope(scope.read(state.blocks));
}
function back() {
  scope.back();
  build.idle();
  update();
  display.frameScope(scope.read(state.blocks));
}
function assemble(i, name) {
  const error = shop.assemble(i, name);
  if (error) return change(error);
  scope.clear();
  build.idle();
  change(null, 680);
  display.frameScope(scope.read(state.blocks));
}
function showKit(i, name) {
  if (!name) return display.kitPreview();
  const d = kitDraft(state, i, name);
  if (!d.error) display.kitPreview(d.blocks.slice(d.start));
}
function toggle() {
  cutaway = !cutaway;
  if (cutaway && parts[state.blocks[build.hand.edit]?.id]?.shell) {
    scope.clear();
    build.idle();
    display.home();
  }
  update();
}
const panel = precisionPanel({
  assemble,
  showKit,
  home,
  back,
  hover: (i, p) => {
    display.hover(i ?? undefined);
    display.showTarget(p);
  },
  toggle,
  place,
  preview: (i, patch, pair) => {
    const draft = shop.tune(i, patch, pair, true);
    rebuild(Array.isArray(draft) ? draft : state.blocks);
    return Array.isArray(draft) ? null : problems[draft];
  },
  focus: zoom,
  select: inspect,
  tune: (i, p, pair) => change(shop.tune(i, p, pair)),
  mirror: (i) => change(shop.mirror(i)),
});
const trays = [
  { name: "Basics", ids: [0, 1, 2, 3, 4, 5, 6] },
  { name: "Engineering", ids: [7, 8, 9, 10, 11, 12, 18] },
  { name: "Chassis", ids: [13, 14, 15, 16, 17] },
];
let page = example.page ?? 0;
function labLinks() {
  return (
    '<div class="labs">' +
    Object.entries(labs)
      .map(([k, v]) => [k, v.label])
      .map(([key, title]) => {
        const url = new URL(location.href);
        url.searchParams.delete("studie");
        url.searchParams.delete("stand");
        url.searchParams.set("labor", key);
        return (
          "<a " +
          (labId === key ? 'aria-current="page" ' : "") +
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
  ac,
  muted = false,
  timeout;
function save() {
  state = shop.snapshot();
  slot.save(state);
}
function saveBoard(blocks) {
  shop.saveCockpit(blocks);
  save();
}
function historyStep(action) {
  if (!shop[action]()) return;
  scope.clear();
  build.idle();
  update();
  display.frameScope(scope.read(state.blocks));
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
  for (let [name, fn] of [...actions, ["Close", () => {}]]) {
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
    "Choose a goal",
    "<p>The parts list is a suggestion. You can reach each goal in your own way.</p>",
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
    ["X", "Cutaway · hide or restore fairings"],
    ["T", "Cycle through parts trays"],
    ["1 – 7", "Pick up a part"],
    ["Drag", "Move a part · Release to attach"],
    ["R / ⇧ R", "Rotate under the pointer / reverse"],
    ["Scroll", "Rotate while dragging · Zoom otherwise"],
    ["⇧ + Scroll", "Rotate the preview or hovered part"],
    ["G / Q", "Move / pick matching part"],
    ["⇧ + Click", "Place another copy"],
    ["⇧ + P", "Toggle repeat placement"],
    ["Del", "Remove and refund materials"],
    ["Esc / Right-click", "Cancel"],
    ["Ctrl or ⌘ + Z", "Undo · Add ⇧ to redo"],
    ["Alt + Drag", "Orbit even over parts"],
    ["Middle / right mouse button", "Pan view"],
    ["F / C", "Focus part / Reset view"],
    ["B", "Choose a goal"],
    ["Tab / Enter", "Cockpit / enter world"],
  ];
  modal(
    "Controls",
    '<p><b>Build</b> · Hover a kit to preview it, then click to fit its parts. Select a beam or battery to build on it. T changes trays.</p><p><b>Explore</b> · Double-click a part or press F to work on its branch. F again opens the part. Esc steps back, C fits the whole build. X hides the panels.</p><p><b>Fit</b> · Pick a part from the tray, select its support, then click a lit socket. Inline parts can be inserted along a shaft. Connections snap to their axes. Use the mount rail for structural adjustments.</p><div class="keyList">' +
      rows
        .map(
          ([keys, label]) =>
            "<kbd>" + keys + "</kbd><span>" + label + "</span>",
        )
        .join("") +
      "</div><p>Commands act on the part in your hand, then the part under the pointer, then the selection. Click a part for more tools.</p><p><b>Touch</b> · Tap a part, choose Move and tap an attachment point. Drag to orbit. Use two fingers to pan and pinch to zoom.</p><p><b>Cockpit</b> · Shift-drag to select. Enter connects the selection. Use + or − to adjust gain, Ctrl/⌘ + I to invert and F2 to rename. Press a bound key to test, Esc to return and Ctrl/⌘ + S to save.</p>",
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
const hasBlueprint = labId !== "blank";
function resetBuild(next) {
  input.release();
  shop.reset(next);
  cutaway = false;
  home();
}
function blueprints() {
  const current = shop.snapshot();
  const sameBuild = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const official = sameBuild(current, template);
  const previous = slot.previous;
  function restore(next, message) {
    if (!slot.replace(current, next)) {
      modal(
        "Couldn’t save a backup",
        "<p>Your build is unchanged. Check that this site can store data in your browser and that there’s enough space.</p>",
      );
      return;
    }
    resetBuild(next);
    notify(message);
  }
  const actions = [];
  if (!official)
    actions.push([
      "Restore official blueprint",
      () =>
        restore(template, "Official " + example.label + " blueprint restored"),
    ]);
  if (
    previous &&
    !sameBuild(previous, current) &&
    !sameBuild(previous, template)
  )
    actions.push([
      "Restore previous version",
      () => restore(previous, "Previous version restored"),
    ]);
  modal(
    example.label + " · Official blueprint",
    (official
      ? "<p>You’re using the official blueprint.</p>"
      : "<p>Restore the original parts, tuning and cockpit for this build. This also resets its supplies and goals.</p>") +
      (actions.length
        ? "<p>Your current version will be saved in this browser" +
          (previous ? " in place of the previous backup" : "") +
          ". You can switch back here even after a reload.</p>"
        : ""),
    actions,
  );
}
if (hasBlueprint) {
  $("#reset").title = "Official blueprint";
  $("#reset").onclick = blueprints;
} else {
  $("#reset").onclick = () =>
    modal("Start over?", "<p>This resets your build and supplies.</p>", [
      ["Start over", () => resetBuild(template)],
    ]);
}
const badges = raw.map((v, i) => {
  let b = document.createElement("button");
  b.className = "site";
  b.innerHTML = sym(i) + raw[i] + "<b>+</b>";
  $("#labels").append(b);
  b.onclick = () => collect(i);
  return b;
});
function collect(i) {
  shop.collect(i);
  sound(1020);
  badges[i].animate([{ scale: "1" }, { scale: "1.12" }, { scale: "1" }], 250);
  notify(raw[i] + " → +" + harvest + " " + ["Plates", "Wires", "Seals"][i]);
  update();
}
function shortage(id) {
  return missingFor(state.stock, id);
}
const problems = {
  interface:
    "These ports do not match. Rotate the part or choose a different support.",
  collision: "Parts overlap. Move the mount or change the dimensions.",
  overhang: "The mounting faces no longer overlap.",
  invalid: "Outside the adjustment range.",
  center: "Select a branch attached to the centre line.",
  support: "Removing this part would split the build.",
  seat: "A pilot seat is already installed.",
  stock: "Collect the highlighted resources first.",
  socket: "No free attachment point.",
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
  return change(build.take(id));
}
function cancel() {
  if (build.hand.selected < 0 && scope.read(state.blocks).branch != null)
    return back();
  if (build.hand.selected >= 0 && build.hand.anchor >= 0) {
    const a = build.hand.anchor;
    build.inspect(a);
    update();
    return;
  }
  build.idle();
  update();
}
function place(pos, repeat = false) {
  const issue = build.drop(pos, repeat);
  if (issue) return change(issue);

  const fresh = shop.snapshot().blocks;
  const next = fresh[build.hand.edit];
  if (next && scope.read(fresh).branch != null)
    scope.open(fresh, build.hand.edit, "part");
  change(null, 360);
  if (next && scope.read(fresh).branch != null)
    display.frameScope(scope.read(fresh));
  setTimeout(() => sound(780), 75);
  const snapped = state.blocks.findIndex((b) => same(pos, b.pos));
  if (snapped >= 0) display.snap(snapped);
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
  $("#labels").hidden = !need.some(Boolean);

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
          home();
          $("#labels").hidden = false;
          notify("Collect " + raw[i] + " → " + base[i]);
          badges[i].animate(
            [{ opacity: 1 }, { opacity: 0.2 }, { opacity: 1 }],
            { duration: 500, iterations: 3 },
          );
        }),
    );
  $("#plan").innerHTML =
    '<div class="row"><small>Goal ' +
    (won.includes(goal) ? "✓" : "") +
    "</small>" +
    (hasBlueprint
      ? '<button id="blueprint">' +
        icon(FileClock) +
        "Official blueprint</button>"
      : "") +
    '</div><button id="chooseGoal">' +
    g.name +
    icon(ChevronDown) +
    "</button><p>" +
    (goal === 3
      ? example.label +
        (seatOf(blocks) ? " · Tab to test" : "") +
        (seatOf(blocks)?.board ? "" : " · " + example.hint)
      : g.hint +
        (g.metric && !won.includes(goal)
          ? seatOf(blocks)
            ? " Test with Tab or enter the world."
            : " Add a pilot seat to test your build."
          : "")) +
    '</p><div class="details">' +
    (missing.length
      ? "<hr><small>Suggested parts</small><p>" +
        [...new Set(missing)]
          .map(
            (id) =>
              missing.filter((x) => x === id).length + " × " + parts[id].name,
          )
          .join(" + ") +
        "</p>" +
        (deficit.some(Boolean)
          ? '<div class="row"><span class="muted">Missing</span>' +
            chip(deficit) +
            "</div>"
          : "<b>All parts ready</b>")
      : '<hr><div class="row">' +
        icon(Zap) +
        " " +
        +s.load.toFixed(2) +
        " / " +
        s.power +
        " kW · " +
        Number(s.mass.toFixed(2)) +
        " kg</div>") +
    "</div>";
  if (blocks.some((b) => blocked(blocks, b)))
    $("#plan").insertAdjacentHTML(
      "beforeend",
      '<p class="warn">Blocked · Rotate the part</p>',
    );
  else if (s.load > s.power)
    $("#plan").insertAdjacentHTML(
      "beforeend",
      '<p class="warn">Available power ' + Math.round(s.rate * 100) + "%</p>",
    );
  $("#plan").insertAdjacentHTML(
    "beforeend",
    '<div class="diagnostics">' + describe(blocks) + "</div>" + labLinks(),
  );
  input.bind($("#chooseGoal"), "goal");
  if (hasBlueprint) $("#blueprint").onclick = blueprints;

  badges.forEach((b, i) => b.classList.toggle("needed", need[i] > 0));
  $("#shelf").innerHTML =
    "<span>T</span>" + icon(Layers) + trays[(page + 1) % trays.length].name;
  document.querySelectorAll("nav [data-part]").forEach((b, i) => {
    b.hidden = !trays[page].ids.includes(i);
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
        ? "Collect resources"
        : "Choose a part"
      : edit >= 0
        ? "Drag to move"
        : moving >= 0
          ? "Choose a new attachment point"
          : "Choose an attachment point";
  context.innerHTML =
    id < 0
      ? icon(Move3d) +
        hint +
        '<span class="desktopHints"><kbd>1–' +
        trays[page].ids.length +
        "</kbd> Build · Drag to move · " +
        key("help") +
        " Help</span>"
      : "<b>" +
        parts[id].name +
        "</b>" +
        (edit < 0 && need.some(Boolean)
          ? "Missing " + chip(need)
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
      tool("move", "move", Move3d, "Move", edit);
      if (!parts[id].seat) tool("copy", "copy", Copy, "", edit);
      tool("focusPart", "focus", Focus, "", edit);
      tool("remove", "remove", Trash2, "", edit);
    } else if (moving < 0 && !parts[id].seat) {
      const again = tool("repeat", "repeat", Repeat2, "Repeat");
      again.setAttribute("aria-pressed", String(repeat));
      again.title = "Repeat placement or hold Shift";
    }
    tool("cancel", "cancel", X);
  }
  if (edit >= 0 && parts[id].seat) {
    let wiring = document.createElement("button");
    wiring.textContent = "Cockpit";
    input.bind(wiring, "cockpit");
    $("#context").prepend(wiring);
  }
  panel(blocks, edit, cutaway, build.hand, scope.read(blocks), state);
  rebuild();
  input.refresh();
}

function rebuild(blocks = state.blocks) {
  const { edit, selected, moving, dir } = build.hand;
  const view = scope.read(blocks),
    hand = build.hand;
  const positions =
    selected < 0
      ? []
      : blocks.flatMap((p, i) =>
          (hand.anchor >= 0 && hand.anchor !== i) ||
          (view.keys && !view.keys.has(p.m.key)) ||
          (cutaway && parts[p.id].shell)
            ? []
            : guidePoints(blocks, hand, i),
        );
  display.rebuild({
    blocks,
    supply: outputs(blocks),
    edit,
    moving,
    selected,
    dir,
    positions,
    scope: view,
    anchor: hand.anchor,
    cutaway,
    params: build.hand.params,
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
        insert: "Insert here · move attached parts",
        ready: carrying ? "Release to attach" : "Click to attach",
        stock: "Missing materials",
        blocked: "Blocked",
        ...issues,
        ...problems,
      }[result]
    : carrying
      ? "Drag to an attachment point"
      : selected < 0
        ? name
        : name
          ? "Mount on " + name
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
  enabled: () => (field || $("dialog[open]") ? null : "workshop"),
  actions: {
    palette: select,
    cutaway: toggle,
    hotkey(i) {
      if (i >= trays[page].ids.length) return;
      const id = trays[page].ids[i];
      if (parts[id]) select(id);
    },
    shelf() {
      page = (page + 1) % trays.length;
      update();
    },
    collect,
    place,
    cancel,
    inspect,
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
    focus: zoom,
    restore(before) {
      build.restore(before);
      update();
    },
    undo: () => historyStep("undo"),
    redo: () => historyStep("redo"),
    home,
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
  change(build.turn(i, delta));
}
for (const id of ["undo", "redo", "home", "help", "cockpit"])
  input.bind($("#" + id), id);
input.bind($("#deploy"), "launch");
parts.forEach((p, i) => {
  const b = document.createElement("button");
  b.innerHTML =
    "<span>" +
    (trays.find((t) => t.ids.includes(i)).ids.indexOf(i) + 1) +
    '</span><img draggable="false" src="' +
    thumbs[i] +
    '">' +
    p.name;
  b.title =
    p.name +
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
function checkGoal(motion) {
  if (!shop.checkGoal(motion)) return;
  save();
  sound(880);
  const badge = document.createElement("div");
  badge.className = "goalReached";
  badge.setAttribute("role", "status");
  badge.textContent = "Goal reached · " + goals[state.goal].name;
  ($("dialog.builder[open]") ?? document.body).append(badge);
  setTimeout(() => badge.remove(), 3200);
}
let field = null;
const lab = load(buildKey("rotors")) ?? rotorLab();
const demo = load(buildKey("loan")) ?? roadLab();
function saveDemo() {
  persist(buildKey("loan"), demo);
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
      onMotion: own ? checkGoal : undefined,
      borrowed: !own,
      start: !launchIssue(blocks) ? () => enter(blocks, !own) : null,
    },
  );
}

function openLab(study = false) {
  configure(
    study ? rotorLab() : lab,
    (committed) => {
      if (!study && committed) persist(buildKey("rotors"), lab);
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
  scope.clear();
  build.idle();
  update();
  input.release();
  display.enable(false);
  last = performance.now();
  field = expedition({
    blocks,
    renderer,
    preview: display.preview,
    resolution,
    loan: borrowed,
    onMotion: borrowed ? undefined : checkGoal,
    save:
      blocks === lab
        ? () => persist(buildKey("rotors"), lab)
        : borrowed
          ? saveDemo
          : () => saveBoard(blocks),
    reward(i) {
      shop.reward(i);
      save();
      sound(1100);
      notify("+" + salvage + " × " + base[i] + " for the workshop");
    },
    exit() {
      resolution.lastElementChild.hidden = false;
      $(".buttons").prepend(resolution);
      field = null;
      display.enable(true);
      if (display.skin !== skin) reskin();
      home();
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
      "Add a pilot seat to an open attachment point, such as the top of the battery. Leave space above it.";
    choices.push(["Select pilot seat", () => select(6)]);
  } else if (issue === "noHeadroom") {
    status = "The pilot seat is blocked. Move the part directly above it.";
  } else {
    status = b.some(active)
      ? "The initial controls follow your layout. Change them in the cockpit editor."
      : "The seat is ready. Add powered parts for motion or lighting.";
    choices.push(
      ["Use my build", () => enter(b, false)],
      [
        "Edit cockpit",
        () =>
          configure(
            b,
            () => {
              saveBoard(b);
              update();
              launch();
            },
            { preview: display.preview, onMotion: checkGoal },
          ),
      ],
    );
  }
  choices.push(
    ["Try a loaner", () => enter(demo, true)],
    ["Rotor lab · 17 rotors", openLab],
  );
  modal(
    "Coastal test grounds",
    "<p>" +
      status +
      "</p><p><b>E</b> get in or out · <b>C</b> change view · Drag to look around. On touchscreens, use the on-screen controls. Connect controls to parts in the cockpit editor.</p><p>Press Shift + M for the map. North Field has a second runway 1.2 km straight ahead. Hold Shift for half travel on a spring-loaded joystick. Turn right for the circuit or left for the skid pad and suspension lane. Follow the arrow to collect supplies on foot at yellow markers. Using a loaner keeps your build intact.</p>",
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
  const positions = display.draw();
  if (!positions) return;
  input.refresh();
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
if (retry) notify("Shipyard restarted at 270p after an interrupted launch.");
requestAnimationFrame(loop);

if (new URL(location.href).searchParams.get("labor") === "rotoren")
  openLab(new URL(location.href).searchParams.get("studie") === "1");
