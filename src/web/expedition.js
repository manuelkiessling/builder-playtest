import { rangeChart } from "./chart.js";
import { telemetry } from "./mechanics.js";
import { commands } from "./commands.js";
import { createField, salvage, clamp, frameTime } from "../core/index.js";
import { coastMap } from "../world/coast.js";
import { fieldView } from "../three/index.js";
import { keys, keyName, keyLabel, keyboard, names } from "./labels.js";
import { configure } from "./editor.js";
import { mountPanel } from "./instruments.js";
import { writeValue } from "./analog.js";
import { skin, bindSwitch } from "./theme.js";
const $ = (s) => document.querySelector(s);
export function expedition({
  blocks,
  renderer,
  resolution,
  preview,
  exit,
  reward,
  save,
  loan,
  onMotion,
}) {
  const measures = telemetry(blocks);
  const game = createField(blocks, coastMap, names);
  const physicalPanel = matchMedia("(pointer:fine) and (min-width: 860px)");
  let board = game.board,
    ctrl = game.controls,
    draw,
    pressed = {},
    touch = {},
    seated = false,
    first = false,
    azimuth = 0,
    pitch = 0.29,
    drag,
    paused = false,
    page = 0,
    display;
  function reskin() {
    display?.dispose();
    display = fieldView(
      renderer,
      skin,
      coastMap,
      blocks,
      game.snapshot(),
      keyLabel,
    );
    display.panel(board, ctrl);
  }
  reskin();
  const panel = $("#field");
  document.body.classList.add("out");
  panel.innerHTML =
    '<div class="fieldTop"><button id="return">← Workshop</button><div id="mission"></div><button id="fieldSkin" class="skin"></button><button id="wire">Cockpit</button><button id="view">View</button></div><div id="marker"></div><div id="telemetry"></div><div id="driveKeys"></div><div class="rideDeck"></div><button id="page" hidden></button><button id="interact"></button><button id="recover">Reset</button>';
  const chart = rangeChart(panel, coastMap);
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
  resolution.lastElementChild.hidden = true;
  $("#fieldSkin").before(resolution);
  bindSwitch($("#fieldSkin"), reskin);
  function refreshSeat() {
    const a = game.snapshot().actor;
    seated = a.seated;
    azimuth = seated ? 0 : a.yaw;
    first = seated && physicalPanel.matches;
    if (seated) pitch = first ? 0.17 : 0.25;
    keysDown();
    controls();
  }
  function recover() {
    game.recover();
    refreshSeat();
  }
  function interact() {
    if (paused) return;
    const event = game.interact();
    if (!event) return;
    if (event.type === "collect") reward(event.resource);
    else refreshSeat();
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
      "Panel " + (pages.indexOf(page) + 1) + " / " + pages.length + " ›";
    $("#page").onclick = () => {
      for (const c of board) ctrl.release(c);
      grips.clear();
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
        game.configure();
        board = game.board;
        ctrl = game.controls;
        display.panel(board, ctrl);
        save();
        controls();
        paused = false;
      },
      { borrowed: loan, preview },
    );
  }
  function look() {
    if (grips.size) return;
    first = !first;
    pitch = first ? 0.17 : 0.29;
    if (seated) azimuth = 0;
  }
  const shortcuts = commands("field", {
    cockpit: wire,
    interact,
    view: look,
    recover,
    leave: () => (chart.expanded ? chart.toggle() : leave()),
    chart: chart.toggle,
    page() {
      if (!$("#page").hidden) $("#page").click();
    },
  });
  for (const [id, action] of Object.entries({
    wire: "cockpit",
    interact: "interact",
    view: "view",
    recover: "recover",
    rangeChart: "chart",
  }))
    shortcuts.bind($("#" + id), action);
  $("#return").onclick = leave;
  const canvas = renderer.domElement;
  const listeners = new AbortController();
  function listen(el, name, fn) {
    el.addEventListener(name, fn, { signal: listeners.signal });
  }
  listen(window, "blur", keysDown);
  listen(window, "keydown", (e) => {
    if (
      paused ||
      e.repeat ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.target.matches("select,input,textarea")
    )
      return;
    if (shortcuts.key(e)) return;
    let k = e.key.toLowerCase();
    if (seated && (k === "shift" || keyboard.includes(k)))
      ctrl.key("shift", e.shiftKey);
    if (seated && keyboard.includes(k)) {
      ctrl.key(k, true);
      e.preventDefault();
    } else if (!seated && keys.includes(k)) {
      pressed[k] = 1;

      e.preventDefault();
    }
  });
  listen(window, "keyup", (e) => {
    ctrl.key(e.key.toLowerCase(), false);
    delete pressed[e.key.toLowerCase()];
  });
  const grips = new Map();
  function pickInstrument(e, start) {
    if (!first || !seated) return false;
    const point = display.pick(e, grips.get(e.pointerId));
    if (!point) return false;
    const c = board[point.index];
    if (start) {
      if (!ctrl.grab(c)) return false;
      grips.set(e.pointerId, point.index);
    }
    writeValue(c, ctrl, point.x, point.y);
    return true;
  }
  listen(canvas, "pointerdown", (e) => {
    if (paused) return;
    canvas.setPointerCapture(e.pointerId);
    if (!pickInstrument(e, true)) drag = e;
  });
  listen(canvas, "pointermove", (e) => {
    if (paused) return;
    if (grips.has(e.pointerId)) {
      pickInstrument(e, false);
      return;
    }
    if (drag?.pointerId !== e.pointerId) {
      canvas.style.cursor = first && seated && display.pick(e) ? "pointer" : "";
      return;
    }
    azimuth -= (e.clientX - drag.clientX) * 0.006;
    pitch = clamp(pitch + (e.clientY - drag.clientY) * 0.005, -0.32, 1.12);
    drag = e;
  });
  listen(canvas, "lostpointercapture", (e) => {
    const g = grips.get(e.pointerId);
    if (g !== undefined) {
      ctrl.release(board[g]);
      grips.delete(e.pointerId);
    }
    if (e.pointerId === drag?.pointerId) drag = null;
  });
  function leave() {
    listeners.abort();
    display.dispose();
    canvas.style.cursor = "";
    document.body.classList.remove("out");
    panel.innerHTML = "";
    exit();
  }
  refreshSeat();
  function frame(dt) {
    if (paused) return;
    dt = frameTime(dt);
    const input = inputs();
    for (let b of panel.querySelectorAll("[data-key]"))
      b.classList.toggle("held", !!input[b.dataset.key]);
    const view = game.advance(dt, {
      forward: (input.w || 0) - (input.s || 0),
      left: (input.a || 0) - (input.d || 0),
      yaw: azimuth,
    });
    const {
      motion: s,
      station: t,
      speed,
      supply: { load, power },
      visited,
      collision,
    } = view;
    chart.draw(view, azimuth);
    if (seated) onMotion?.(s);
    const name = t && ["Sawmill", "Radio tower", "Harbor"][t.resource];

    const physical = first && seated && physicalPanel.matches;
    $(".rideDeck").hidden = physical;
    if (!physical) draw?.();
    const { bearing, seatDistance, stationDistance, mark, visible, x, y } =
      display.present(view, dt, { first, physical, page, azimuth, pitch });
    if (t) {
      const mission = $("#mission");
      if (!mission.firstElementChild)
        mission.innerHTML = "<b>↑</b><span></span>";
      mission.firstElementChild.style.transform = "rotate(" + -bearing + "rad)";
      mission.lastElementChild.textContent =
        name + " · " + Math.round(stationDistance) + " m";
    } else {
      $("#mission").textContent = "All supplies collected";
    }
    const actions = {
      enter: "Get in",
      exit: "Get out",
      collect: "Collect +" + salvage,
      land: "Land first",
      stop: "Stop first",
      approach: "Seat · " + Math.round(seatDistance) + " m",
    };
    const sign = $("#marker");
    sign.textContent = visible
      ? mark
        ? "Pilot seat"
        : view.action === "collect"
          ? "Collect supplies"
          : name + " · collect on foot"
      : "";
    if (visible) {
      sign.style.left = x * 100 + "%";
      sign.style.top = y * 100 + "%";
    }
    $("#interact").textContent = "E · " + actions[view.action];
    $("#interact").disabled = !["enter", "exit", "collect"].includes(
      view.action,
    );
    const attitude = seated ? measures(s, true) : "";
    $("#telemetry").textContent =
      (loan ? "Loaner · " : "") +
      (seated
        ? Math.round(speed * 3.6) +
          " km/h · " +
          Math.round(s.y) +
          " m · " +
          Number(load.toFixed(1)) +
          " / " +
          power +
          " kW" +
          (attitude ? " · " + attitude : "")
        : "On foot · Drag to look around") +
      " · " +
      visited +
      "/" +
      coastMap.stations.length +
      (collision ? " · Obstacle" : "");
  }
  return { frame };
}
