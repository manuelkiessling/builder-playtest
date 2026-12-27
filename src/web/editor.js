import {
  outputs,
  dirs,
  seatOf,
  active,
  instrument,
  controller,
  layout,
  propose,
} from "../core/index.js";
import { parts, types, keyboard, keyLabel, sources, names } from "./labels.js";
import { face, tile, paint, attach } from "./instruments.js";

function describe(b, i, seat) {
  const [x, y, z] = b.pos.map((v, i) => v - seat.pos[i]);
  const [fx, , fz] = dirs[seat.dir],
    left = x * fz - z * fx,
    front = x * fx + z * fz;
  return (
    parts[b.id].name +
    " " +
    (i + 1) +
    " · " +
    [
      left > 0 ? "links" : left < 0 ? "rechts" : "",
      front > 0 ? "vorn" : front < 0 ? "hinten" : "",
      y > 0 ? "oben" : y < 0 ? "unten" : "",
    ]
      .filter(Boolean)
      .join(" ")
  );
}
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
export function configure(blocks, done, { borrowed = false, start } = {}) {
  const seat = seatOf(blocks);
  let board = layout(blocks, names),
    chosen = board[0]?.slot ?? 0,
    ctrl,
    testing = false,
    move = false,
    previous = performance.now(),
    frame,
    undo = [];
  const modules = blocks.filter(active);
  const targets = modules.map((b) => [
    b.uid,
    describe(b, blocks.indexOf(b), seat),
  ]);
  const d = document.createElement("dialog");
  d.className = "builder";
  d.innerHTML =
    '<div class="cabHead"><div><small>' +
    (borrowed ? "Leihaufbau" : "Steuersitz") +
    ' / Werkfeld</small><h2>Cockpit bauen</h2></div><button id="leave">Abbrechen</button><button id="commitMap">Speichern</button></div><div class="cabMain"><div class="cabLeft"><div class="deck"><div class="deckTitle"><span>INSTRUMENTE</span><button id="runBoard">▶ Ausprobieren</button></div><div class="slots"></div><div id="tip"></div></div><div id="palette"><small>Instrument hinzufügen</small><div class="library"></div></div><div id="cabBar"><button id="backBoard">↶ Zurück</button><button id="recommend">Vorschlag laden</button></div></div><div class="inspector"></div></div>';
  const $ = (s) => d.querySelector(s);
  document.body.append(d);
  const rows = () =>
    Math.max(2, ...board.map((c) => 1 + Math.floor(c.slot / 4)));
  const current = () => board.find((c) => c.slot === chosen);
  function checkpoint() {
    undo.push(structuredClone(board));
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
  function render() {
    ctrl = controller(board, blocks);
    d.classList.toggle("testing", testing);
    $("#palette").hidden = $("#cabBar").hidden = testing;
    $("#backBoard").disabled = !undo.length;
    $("#runBoard").textContent = testing ? "■ Bearbeiten" : "▶ Ausprobieren";
    $("#tip").textContent = testing
      ? "Tasten drücken oder Instrumente bewegen · Esc zum Bearbeiten"
      : move
        ? "Zielplatz wählen. Belegte Plätze werden getauscht."
        : "Platz wählen oder Instrumente per Ziehen tauschen.";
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
      if (!testing) {
        el.classList.toggle("chosen", i === chosen);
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
          if (e.key === "Enter" || e.key === " ") {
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
              $("#tip").textContent =
                "Ziehe das neue Instrument auf einen freien Platz.";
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
  }
  function inspect() {
    let right = $(".inspector"),
      c = current();
    if (testing) {
      right.innerHTML =
        '<small>Live-Test · Ausgänge</small><h3>Modulleistung</h3><div id="watts"></div>' +
        modules
          .map(
            (b, i) =>
              '<div class="meter"><div>' +
              targets[i][1] +
              ' <b></b></div><div class="rail"><span></span></div></div>',
          )
          .join("") +
        "<p>Die Vorschau zeigt die Befehle nach Stromverteilung und Blockaden. Der Aufbau bleibt stehen.</p>";
      return;
    }
    if (!c) {
      right.innerHTML =
        "<small>Freier Platz " +
        (chosen + 1) +
        "</small><h3>Was möchtest du steuern?</h3><p>Wähle ein Instrument aus der Leiste. Verbinde dann seine Stellung mit einem oder mehreren Modulen.</p><p>Der Cockpitbau ist kostenlos.</p>";
      return;
    }
    let t = types[c.type];
    const modes =
      c.type === "stages"
        ? ""
        : c.type === "toggle"
          ? [
              ["stay", "Ein / Aus"],
              ["spring", "Nur beim Halten"],
            ]
          : [
              ["spring", "Beim Loslassen zurück"],
              ["stay", "Position halten"],
              ["step", "10 % pro Tastendruck"],
            ];
    right.innerHTML =
      '<div class="propHead"><small>' +
      t.label +
      " · Platz " +
      (chosen + 1) +
      '</small><button id="relocate">' +
      (move ? "Abbrechen" : "Verschieben") +
      '</button><button id="deleteControl" title="Entfernen">×</button></div><input id="titleInput" aria-label="Name" maxlength="18" placeholder="Name"><div class="sep"></div><small>01 · Eingaben</small><div class="binding">' +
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
        ? '<select id="response" aria-label="Verhalten">' +
          options(modes, c.mode) +
          "</select>"
        : "") +
      '<div class="sep"></div><small>02 · Ausgänge</small><div id="links"></div><button id="newLink">+ Modul verbinden</button><p class="note"></p>';
    $("#titleInput").value = c.name;
    $("#titleInput").onfocus = checkpoint;
    $("#titleInput").oninput = (e) => {
      c.name = e.target.value;
      $(".chosen .podName").textContent = c.name;
    };
    $("#titleInput").onchange = () => {
      c.name = c.name.trim() || t.label;
      $(".chosen .podName").textContent = c.name;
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
      capture.title = "Klicken und Taste drücken";
      el.before(capture);
      capture.onclick = (e) => {
        e.preventDefault();
        capture.focus();
        capture.textContent = "…";
        capture.classList.add("listen");
        $("#bindHelp").textContent =
          "Taste drücken · Entf löscht · Esc bricht ab";
      };
      capture.onblur = () => {
        capture.textContent = keyLabel(el.value) || "–";
        capture.classList.remove("listen");
        if ($("#bindHelp"))
          $("#bindHelp").textContent = "Taste anklicken und neu belegen.";
      };
      capture.onkeydown = (e) => {
        if (!capture.classList.contains("listen")) return;
        e.preventDefault();
        e.stopPropagation();
        const key = e.key.toLowerCase();
        if (key === "escape") return capture.blur();
        if (!keyboard.includes(key) && !["backspace", "delete"].includes(key)) {
          $("#bindHelp").textContent =
            "Wähle A–Z (außer C, E), 0–9, Pfeile oder Leertaste.";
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
      '<div id="bindHelp">Taste anklicken und neu belegen.</div>',
    );
    const shared = board.filter(
      (peer) =>
        peer !== c && c.keys.some((key) => key && peer.keys.includes(key)),
    );
    if (shared.length) {
      const note = document.createElement("p");
      note.className = "shared";
      note.textContent =
        "Gemeinsame Tasten mit " + shared.map((p) => p.name).join(", ");
      $(".binding").after(note);
    }
    if (modes)
      $("#response").onchange = (e) => {
        checkpoint();
        c.mode = e.target.value;
        render();
      };
    $("#newLink").disabled = !modules.length;
    $("#newLink").onclick = () => {
      checkpoint();
      const to = (
        modules.find((b) => !c.outputs.some((o) => o.to === b.uid)) ||
        modules[0]
      ).uid;
      c.outputs.push({ to, source: "axis", gain: 1 });
      inspect();
      $("#newLink").scrollIntoView({ block: "nearest" });
    };
    $(".note").textContent = !modules.length
      ? "Montiere zuerst ein aktives Modul an der Werkbank."
      : !c.outputs.length
        ? "Noch kein Modul verbunden."
        : "Die Beiträge aller Instrumente werden addiert. Ein negativer Wert kehrt die Wirkung um. Nur Räder laufen rückwärts.";
    c.outputs.forEach((o, i) => {
      let box = document.createElement("div");
      box.className = "route";
      box.innerHTML =
        '<div><select aria-label="Modul">' +
        options(targets, o.to) +
        '</select><button title="Verbindung löschen">×</button></div><div><select aria-label="Ausgang">' +
        options(Object.entries(sources(c.type)), o.source) +
        '</select><button title="Wirkung umkehren">±</button></div><div><input aria-label="Stärke" type="range" min="-100" max="100" step="5" value="' +
        Math.round(o.gain * 100) +
        '"><b></b></div>';
      const [target, source] = box.querySelectorAll("select");
      target.onchange = () => {
        checkpoint();
        o.to = target.value;
      };
      source.onchange = () => {
        checkpoint();
        o.source = source.value;
      };
      const [drop, invert] = box.querySelectorAll("button");
      drop.onclick = () => {
        checkpoint();
        c.outputs.splice(i, 1);
        inspect();
      };
      const slider = box.querySelector("input");
      const show = () =>
        (box.querySelector("b").textContent = Math.round(o.gain * 100) + " %");
      slider.onpointerdown = checkpoint;
      slider.oninput = () => {
        o.gain = slider.value / 100;
        show();
      };
      invert.onclick = () => {
        checkpoint();
        o.gain = -o.gain;
        slider.value = o.gain * 100;
        show();
      };
      show();
      $("#links").append(box);
    });
  }
  function loop(t) {
    if (testing) {
      const signals = ctrl.advance(Math.min(0.1, (t - previous) / 1000));
      const { rate, load, power, modules: status } = outputs(blocks, signals);
      $("#watts").textContent =
        load.toFixed(1) +
        " / " +
        power +
        " kW · " +
        Math.round(rate * 100) +
        " % Versorgung";
      for (const c of board)
        paint($('[data-slot="' + c.slot + '"]'), c, ctrl.input.value(c));
      d.querySelectorAll(".meter").forEach((el, i) => {
        const b = modules[i],
          { output: n, blocked } = status[blocks.indexOf(b)];
        el.querySelector("b").textContent = blocked
          ? "Blockiert"
          : Math.round(n * 100) + " %";
        const line = el.querySelector("span");
        line.style.width = (blocked ? 0 : Math.abs(n) * 50) + "%";
        line.style.left = 50 + Math.min(0, n * 50) + "%";
      });
    }
    previous = t;
    frame = requestAnimationFrame(loop);
  }
  $("#runBoard").onclick = () => {
    testing = !testing;
    move = false;
    render();
  };
  $("#recommend").onclick = () => {
    checkpoint();
    board = propose(blocks, names);
    chosen = 0;
    render();
  };
  $("#backBoard").onclick = () => {
    if (undo.length) {
      board = undo.pop();
      chosen = board[0]?.slot ?? 0;
      move = false;
      render();
    }
  };
  $("#leave").onclick = () => d.close();
  let committed = false;
  function commit() {
    seat.board = board;
    committed = true;
    d.close();
  }
  $("#commitMap").onclick = commit;
  if (start) {
    const b = document.createElement("button");
    b.textContent = "Speichern & fahren ↗";
    b.id = "launchBoard";
    b.onclick = () => {
      commit();
      start();
    };
    $("#cabBar").append(b);
  }
  const reset = () => ctrl.reset();
  d.onkeydown = (e) => {
    if (e.ctrlKey || e.metaKey) {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      }
      if (!testing && e.key === "z" && e.target.tagName !== "INPUT") {
        e.preventDefault();
        $("#backBoard").click();
      }
      return;
    }
    if (testing && e.key === "Escape") {
      e.preventDefault();
      $("#runBoard").click();
      return;
    }
    if (testing && keyboard.includes(e.key.toLowerCase())) {
      e.preventDefault();
      if (!e.repeat) ctrl.key(e.key.toLowerCase(), true);
    }
  };
  d.onkeyup = (e) => ctrl.key(e.key.toLowerCase(), false);
  d.onclose = () => {
    window.removeEventListener("blur", reset);
    cancelAnimationFrame(frame);
    d.remove();
    done(committed);
  };
  window.addEventListener("blur", reset);
  render();
  d.showModal();
  frame = requestAnimationFrame(loop);
}
