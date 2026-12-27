import { commands } from "./commands.js";
import { trial } from "./trial.js";
import { pulsePanel } from "./pulse.js";
import { skin, framePresented } from "./theme.js";
import { panel, wiring } from "./wiring.js";
import "./wiring.css";
import {
  seatOf,
  instrument,
  testBench,
  layout,
  propose,
} from "../core/index.js";
import { types, keyboard, keyLabel, names } from "./labels.js";
import { face, tile, paint, attach } from "./instruments.js";

const options = (items, selected) =>
  items
    .map(
      ([v, t]) =>
        '<option value="' +
        v +
        '" ' +
        (v === selected ? "selected" : "") +
        ">" +
        t +
        "</option>",
    )
    .join("");
export function configure(
  blocks,
  done,
  {
    borrowed = false,
    onMotion,
    start,
    preview,
    lab = false,
    study = false,
  } = {},
) {
  const seat = seatOf(blocks);
  let board = layout(blocks, names),
    chosen = board[0]?.slot ?? 0,
    ctrl,
    testing = false,
    move = false,
    previous = performance.now(),
    frame,
    undo = [],
    redo = [],
    snapshot,
    view,
    patch;
  const d = document.createElement("dialog");
  d.className = "builder";
  d.innerHTML = `
  <div class="cabHead"><div><small>${lab ? "Rotor lab" : borrowed ? "Loaner" : "Pilot seat"} / Werkfeld</small><h2>Edit cockpit</h2></div>
  <button id="backBoard" title="Undo · Ctrl Z">↶ Undo</button><button id="redoBoard" title="Redo · Ctrl Shift Z">↷</button>
  <button id="runBoard"></button>
  <button id="leave">Cancel</button><button id="commitMap">Save</button></div>
  <div class="cabMain"><div class="cabLeft">${panel}
  <div class="bottomRack"><div class="deck"><div class="deckTitle"><span>CONTROLS</span><span id="tip"></span></div><div class="slots"></div></div>
  <div id="palette"><small>Add a control</small><div class="library"></div>
  <div id="cabBar"><button id="recommend">Load suggested controls</button></div></div></div></div>
  <div class="inspector"></div></div>`;
  const $ = (s) => d.querySelector(s);
  document.body.append(d);
  const rows = () =>
    Math.max(2, ...board.map((c) => 1 + Math.floor(c.slot / 4)));
  const current = () => board.find((c) => c.slot === chosen);
  function checkpoint() {
    undo.push({ board: structuredClone(board), chosen });
    redo = [];
    $("#redoBoard").disabled = true;
    if (undo.length > 40) undo.shift();
    $("#backBoard").disabled = false;
  }
  function swap(to, from = chosen) {
    checkpoint();
    const before = board.find((c) => c.slot === from),
      other = board.find((c) => c.slot === to);
    if (other) other.slot = from;
    if (before) before.slot = to;
    chosen = to;
    move = false;
    render();
  }
  function add(type) {
    const slot = current()
      ? Array.from({ length: rows() * 4 + 1 }, (_, i) => i).find(
          (i) => !board.some((c) => c.slot === i),
        )
      : chosen;
    checkpoint();
    const c = instrument(type, slot);
    c.name = types[type].label;
    board.push(c);
    chosen = slot;
    move = false;
    render();
  }
  for (let [type, meta] of Object.entries(types)) {
    const button = document.createElement("button");
    button.dataset.type = type;
    button.innerHTML = face(type) + meta.label;
    button.onclick = () => add(type);
    button.draggable = true;
    button.ondragstart = (e) =>
      e.dataTransfer.setData("application/x-instrument", type);
    $(".library").append(button);
  }
  const observe = study
    ? trial(
        d,
        blocks,
        () => board,
        () => {
          testing = false;
          render();
        },
      )
    : null;
  const comparison = pulsePanel(blocks, () => board);
  function render() {
    ctrl = testBench(blocks, board);
    snapshot = ctrl.snapshot();
    if (!view) {
      view = preview($(".stage"), $(".orbit"), skin, blocks, snapshot);
      if (lab) view.reset(true);
      patch = wiring(d, blocks, view, {
        getBoard: () => board,
        onRouting: observe,
        current,
        checkpoint,
        choose(slot) {
          chosen = slot;
          render();
        },
      });
    }
    $("#redoBoard").disabled = !redo.length;
    d.classList.toggle("testing", testing);

    $("#backBoard").disabled = !undo.length;
    $("#runBoard").textContent = testing ? "■ Edit" : "▶ Test";
    $("#tip").textContent = testing
      ? matchMedia("(pointer:coarse)").matches
        ? "Use controls"
        : "Keyboard or mouse · Esc to edit"
      : move
        ? "Choose a slot. Occupied slots will swap."
        : matchMedia("(pointer:coarse)").matches
          ? "Tap a slot"
          : "Drag to swap slots";
    const slots = $(".slots");
    slots.replaceChildren();
    const n = rows() * 4 + (board.length === rows() * 4 && !testing ? 4 : 0);
    for (let i = 0; i < n; i++) {
      let c = board.find((c) => c.slot === i);
      let el = c ? tile(c) : document.createElement("div");
      if (!c) {
        el.className = "blank";
        el.innerHTML = testing ? "" : "+";
      }
      el.dataset.slot = i;
      el.classList.toggle("chosen", i === chosen);
      if (!testing) {
        el.setAttribute("role", "button");
        el.tabIndex = 0;
        el.onclick = () => {
          if (move) swap(i);
          else {
            chosen = i;
            render();
          }
        };
        el.onkeydown = (e) => {
          if (
            e.key === "Enter" &&
            !patch.pending &&
            !e.shiftKey &&
            !e.ctrlKey &&
            !e.metaKey
          ) {
            e.preventDefault();
            el.click();
          }
        };
        el.draggable = !!c;
        el.ondragstart = (e) => e.dataTransfer.setData("text/plain", String(i));
        el.ondragover = (e) => {
          e.preventDefault();
          el.classList.add("over");
        };
        el.ondragleave = () => el.classList.remove("over");
        el.ondrop = (e) => {
          e.preventDefault();
          el.classList.remove("over");
          const type = e.dataTransfer.getData("application/x-instrument");
          if (Object.hasOwn(types, type)) {
            if (!c) {
              chosen = i;
              add(type);
            } else
              $("#tip").textContent = "Drag the new control to an empty slot.";
            return;
          }
          const raw = e.dataTransfer.getData("text/plain");
          const index = Number(raw);
          if (raw && board.some((v) => v.slot === index)) swap(i, index);
        };
      } else if (c) attach(el, c, ctrl.input);
      slots.append(el);
    }
    inspect();
    patch.sync(testing, ctrl);
    patch.update(snapshot, ctrl, 0);
  }
  function inspect() {
    let right = $(".inspector"),
      c = current();
    if (!c) {
      right.innerHTML =
        "<small>Empty slot " +
        (chosen + 1) +
        "</small><h3>What do you want to control?</h3><p>Choose a control below the panel. Connect its output to one or more parts.</p><p>Controls cost no materials.</p>";
      return;
    }
    let t = types[c.type];
    const modes =
      c.type === "stages"
        ? ""
        : c.type === "toggle"
          ? [
              ["stay", "Toggle on/off"],
              ["spring", "While held"],
            ]
          : [
              ["spring", "Spring return"],
              ["stay", "Hold position"],
              ["step", "10% per keypress"],
            ];
    right.innerHTML =
      '<div class="propHead"><small>' +
      t.label +
      " · Slot " +
      (chosen + 1) +
      '</small><button id="relocate">' +
      (move ? "Cancel" : "Move") +
      '</button><button id="deleteControl" title="Remove">×</button></div><input id="titleInput" aria-label="Name" maxlength="18" placeholder="Name"><div class="sep"></div><small>01 · Inputs</small><div class="binding">' +
      t.axis
        .map(
          (a, i) =>
            "<label>" +
            a +
            '<select data-keyindex="' +
            i +
            '">' +
            options(
              [["", "–"], ...keyboard.map((k) => [k, keyLabel(k)])],
              c.keys[i],
            ) +
            "</select></label>",
        )
        .join("") +
      "</div>" +
      (modes
        ? '<select id="response" aria-label="Response">' +
          options(modes, c.mode) +
          "</select>"
        : "") +
      '<div class="sep"></div><small>02 · Wiring</small><div id="links"></div>';
    comparison(right, c);
    $("#titleInput").value = c.name;
    let edited = false;
    $("#titleInput").oninput = (e) => {
      if (!edited) checkpoint();
      edited = true;
      c.name = e.target.value;
      $('[data-slot="' + chosen + '"] .podName').textContent = c.name;
      patch.rename();
    };
    $("#titleInput").onchange = () => {
      edited = false;
      c.name = c.name.trim() || t.label;
      $('[data-slot="' + chosen + '"] .podName').textContent = c.name;
      patch.rename();
    };
    $("#relocate").onclick = () => {
      move = !move;
      render();
    };
    $("#deleteControl").onclick = () => {
      checkpoint();
      board = board.filter((b) => b !== c);
      move = false;
      render();
    };
    right.querySelectorAll("[data-keyindex]").forEach((el, i) => {
      const capture = document.createElement("button");
      capture.className = "capture";
      capture.type = "button";
      capture.textContent = keyLabel(el.value) || "–";
      capture.title = "Click and press a key";
      el.before(capture);
      capture.onclick = (e) => {
        e.preventDefault();
        capture.focus();
        capture.textContent = "…";
        capture.classList.add("listen");
        $("#bindHelp").textContent =
          "Press a key · Del to clear · Esc to cancel";
      };
      capture.onblur = () => {
        capture.textContent = keyLabel(el.value) || "–";
        capture.classList.remove("listen");
        if ($("#bindHelp"))
          $("#bindHelp").textContent = "Click a key to rebind it.";
      };
      capture.onkeydown = (e) => {
        if (!capture.classList.contains("listen")) return;
        e.preventDefault();
        e.stopPropagation();
        const key = e.key.toLowerCase();
        if (key === "escape") return capture.blur();
        if (!keyboard.includes(key) && !["backspace", "delete"].includes(key)) {
          $("#bindHelp").textContent =
            "Use A–Z (except C and E), 0–9, arrow keys or Space.";
          return;
        }
        el.value = keyboard.includes(key) ? key : "";
        el.onchange();
      };
      el.onchange = () => {
        checkpoint();
        if (el.value) c.keys = c.keys.map((k) => (k === el.value ? "" : k));
        c.keys[i] = el.value;
        render();
      };
    });
    $(".binding").insertAdjacentHTML(
      "afterend",
      '<div id="bindHelp">Click a key to rebind it.</div>',
    );
    const shared = board.filter(
      (peer) =>
        peer !== c && c.keys.some((key) => key && peer.keys.includes(key)),
    );
    if (shared.length) {
      const note = document.createElement("p");
      note.className = "shared";
      note.textContent =
        "Shared keys with " + shared.map((p) => p.name).join(", ");
      $(".binding").after(note);
    }
    if (modes)
      $("#response").onchange = (e) => {
        checkpoint();
        c.mode = e.target.value;
        render();
      };
  }
  function loop(t) {
    const dt = Math.max(0, Math.min(0.09, (t - previous) / 1000));
    if (testing) {
      snapshot = ctrl.advance(dt);
      onMotion?.(snapshot.motion);
      for (const c of board)
        paint($('[data-slot="' + c.slot + '"]'), c, ctrl.input.value(c));
    }
    patch.update(snapshot, ctrl, dt);
    framePresented();
    observe?.(snapshot, testing);
    previous = t;
    frame = requestAnimationFrame(loop);
  }
  function run() {
    testing = !testing;
    move = false;
    render();
  }
  $("#recommend").onclick = () => {
    checkpoint();
    board = propose(blocks, names);
    chosen = 0;
    render();
  };
  function restore(from, to) {
    if (!from.length) return;
    to.push({ board: structuredClone(board), chosen });
    ({ board, chosen } = from.pop());
    testing = move = false;
    render();
  }
  let committed = false;
  function commit() {
    seat.board = board;
    committed = true;
    d.close();
  }
  const shortcuts = commands("cockpit", {
    undo: () => restore(undo, redo),
    redo: () => restore(redo, undo),
    save: () => {
      if (!study) commit();
    },
    zero: () => {
      if (testing) snapshot = ctrl.reset();
    },
    run,
    rename: () => $("#titleInput")?.select(),
    stronger: () => patch.adjust(5),
    weaker: () => patch.adjust(-5),
    remove: () => patch.unlink(),
    connect: () => patch.connect(),
    all: () => patch.all(),
    invert: () => patch.invert(),
    top: () => view.reset(true),
    centre: () => view.reset(),
    cancel() {
      if (testing) return run();
      if (move) {
        move = false;
        render();
        return;
      }
      if (!patch.cancel()) d.close();
    },
  });
  for (const [id, action] of Object.entries({
    backBoard: "undo",
    redoBoard: "redo",
    commitMap: "save",
    zero: "zero",
    runBoard: "run",
    centre: "centre",
    overhead: "top",
  })) {
    shortcuts.bind($("#" + id), action);
  }
  $("#leave").onclick = () => d.close();
  if (study) {
    $("#commitMap").remove();
    $("#leave").textContent = "Close";
  }
  if (start) {
    const b = document.createElement("button");
    b.textContent = "Save & launch ↗";
    b.id = "launchBoard";
    b.onclick = () => {
      commit();
      start();
    };
    $(".cabHead").append(b);
  }
  const reset = () => {
    snapshot = ctrl.reset();
  };
  function keyDown(e) {
    if (
      !d.open ||
      !d.matches(":modal") ||
      document.querySelector(".trialResult[open]") ||
      $(".cabMain").inert
    )
      return;
    if (e.defaultPrevented || e.isComposing) return;
    if (
      e.target.matches(
        'input:not([type="range"]),textarea,[contenteditable=true]',
      )
    ) {
      if (e.key === "Escape" || e.key === "Enter") {
        e.preventDefault();
        e.target.blur();
      }
      return;
    }
    if (
      e.target.matches("select,input") &&
      (e.key.startsWith("Arrow") || e.key === " ")
    )
      return;
    if (
      e.key === "Enter" &&
      !e.shiftKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !patch.pending &&
      e.target.matches("button:focus-visible,select")
    )
      return;
    if (shortcuts.key(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (
      !testing &&
      !e.repeat &&
      keyboard.includes(k) &&
      board.some((c) => c.keys.includes(k))
    ) {
      if (!current()?.keys.includes(k))
        chosen = board.find((c) => c.keys.includes(k)).slot;
      testing = true;
      move = false;
      render();
    }
    if (testing && keyboard.includes(k)) {
      e.preventDefault();
      if (!e.repeat) ctrl.input.key(e.key.toLowerCase(), true);
    }
  }
  const keyUp = (e) => ctrl.input.key(e.key.toLowerCase(), false);
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  d.onclose = () => {
    window.removeEventListener("keydown", keyDown);
    window.removeEventListener("keyup", keyUp);
    view.dispose();
    window.removeEventListener("blur", reset);
    cancelAnimationFrame(frame);
    d.remove();
    done(committed);
  };
  window.addEventListener("blur", reset);
  d.showModal();
  render();
  frame = requestAnimationFrame(loop);
}
