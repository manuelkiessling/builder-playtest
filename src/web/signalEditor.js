import {
  connect,
  operations,
  sensors,
  logicNode,
  insertPath,
  removeNode,
  restoreDirect,
} from "../core/index.js";
import { parts, sources, keyLabel } from "./labels.js";
import { tile, paint, attach } from "./instruments.js";
import {
  el,
  button,
  title,
  subtitle,
  names,
  tips,
  errors,
  measurements,
  choice,
  numeric,
  partPicker,
  num,
  path,
  chart,
} from "./signalParts.js";
import "./signalEditor.css";

const categories = {
  Input: ["control", "sensor", "constant"],
  Math: [
    "gain",
    "curve",
    "add",
    "subtract",
    "multiply",
    "divide",
    "abs",
    "min",
    "max",
    "clamp",
  ],
  Logic: ["threshold", "select", "smooth", "integrate", "rate"],
};
const family = (n) =>
  n.type === "output"
    ? "Output"
    : Object.keys(categories).find((k) => categories[k].includes(n.type));
const width = 172;
const height = (n) => 86 + Math.max(1, n.inputs.length) * 25;
const pin = (n, i) => [n.x + (i == null ? width : 0), n.y + 77 + 25 * (i ?? 0)];
const cable = ([x, y], [a, b]) => {
  const dx = Math.max(32, Math.abs(a - x) * 0.46);
  return (
    "M" +
    x +
    "," +
    y +
    " C" +
    (x + dx) +
    "," +
    y +
    " " +
    (a - dx) +
    "," +
    b +
    " " +
    a +
    "," +
    b
  );
};
export function signalEditor(
  dialog,
  blocks,
  { nodes, board, checkpoint, refresh, wire, reset },
) {
  const host = el(dialog, "section", "sg");
  host.hidden = true;
  host.innerHTML = `
 <div class="sgWorkspace">
   <div class="sgBar"><div class="sgTools"></div><div class="sgZoom"></div></div>
   <div class="sgView"><div class="sgPlane"><svg class="sgCables"></svg></div>
    <div class="sgStart"></div><div class="sgMenu" hidden></div></div>
   <div class="sgControls"></div>
   <div class="sgStatus"><span></span><b></b></div>
 </div>
 <div class="sgDetail"></div>`;
  const $ = (s) => host.querySelector(s),
    viewport = $(".sgView"),
    plane = $(".sgPlane"),
    svg = $(".sgCables"),
    start = $(".sgStart"),
    menu = $(".sgMenu"),
    detail = $(".sgDetail"),
    status = $(".sgStatus span");
  let selected,
    bench,
    testing = false,
    zoom = 1,
    dx = 0,
    dy = 0,
    autoFit = true,
    gesture,
    pending,
    items = new Map(),
    edges = [],
    trace,
    monitor = [];
  const find = (id) => nodes().find((n) => n.id === id);
  const selectedNode = () => find(selected);
  const hint = () =>
    pending
      ? "Select an input · Esc to cancel"
      : testing
        ? "Live · Adjust values while testing · Esc to edit"
        : "Drag a cable or tap two ports · Drag background to pan · Scroll to zoom";
  function say(text = "") {
    status.textContent = text || hint();
    status.classList.toggle("sgAlert", !!text);
  }
  function transform() {
    plane.style.transform =
      "translate(" + dx + "px," + dy + "px) scale(" + zoom + ")";
    viewport.style.backgroundPosition = dx + "px " + dy + "px";
    viewport.style.backgroundSize = 24 * zoom + "px " + 24 * zoom + "px";
    $(".sgScale").textContent = Math.round(zoom * 100) + "%";
  }
  function fit() {
    autoFit = true;
    const list = nodes();
    if (!list.length) {
      zoom = 1;
      dx = dy = 0;
      transform();
      return;
    }
    const x = Math.min(...list.map((n) => n.x)),
      y = Math.min(...list.map((n) => n.y));
    const w = Math.max(...list.map((n) => n.x + width)) - x,
      h = Math.max(...list.map((n) => n.y + height(n))) - y;
    const W = viewport.clientWidth,
      H = viewport.clientHeight;
    zoom = Math.max(0.24, Math.min(1.25, (W - 76) / w, (H - 92) / h));
    dx = (W - w * zoom) / 2 - x * zoom;
    dy = (H - h * zoom) / 2 - y * zoom;
    transform();
  }
  const observer = new ResizeObserver(() => {
    if (!host.hidden && autoFit) fit();
  });
  observer.observe(viewport);
  function scale(
    f,
    x = viewport.clientWidth / 2,
    y = viewport.clientHeight / 2,
  ) {
    autoFit = false;
    const next = Math.max(0.24, Math.min(2, zoom * f));
    dx = x - ((x - dx) * next) / zoom;
    dy = y - ((y - dy) * next) / zoom;
    zoom = next;
    transform();
  }
  viewport.onwheel = (e) => {
    if (menu.contains(e.target)) return;
    e.preventDefault();
    const r = viewport.getBoundingClientRect();
    scale(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  };
  // Group blocks by dependency depth. Keep the saved vertical order
  // within each column, including on disconnected branches.
  function arrange() {
    const columns = [],
      depths = new Map();
    function depth(n) {
      if (depths.has(n)) return depths.get(n);
      depths.set(n, 0);
      const level = Math.max(
        0,
        ...n.inputs
          .map(find)
          .filter(Boolean)
          .map((src) => 1 + depth(src)),
      );
      depths.set(n, level);
      return level;
    }
    for (const n of nodes()) (columns[depth(n)] ??= []).push(n);
    columns.forEach((column, k) => {
      let y = 0;
      for (const n of column.sort((a, b) => a.y - b.y)) {
        n.x = k * 232;
        // Keep single-input nodes on the same row as their source.
        // This leaves a clear lane for cables spanning several columns.
        const first = n.inputs.map(find).find(Boolean);
        n.y = Math.max(y, first?.y ?? 0);
        y = n.y + height(n) + 55;
      }
    });
    autoFit = true;
  }
  const tidy = button($(".sgZoom"), "Arrange", () => {
    checkpoint();
    arrange();
    refresh();
  });
  button($(".sgZoom"), "−", () => scale(0.8));
  button($(".sgZoom"), "100%", fit, "sgScale").title = "Fit all";
  button($(".sgZoom"), "+", () => scale(1.25));
  button($(".sgZoom"), "Fit", fit);
  const identity = (obj) => (obj.uid ??= crypto.randomUUID());
  function add(type, config = {}) {
    if (testing) return;
    checkpoint();
    const nextTo = find(pending);
    let x = nextTo
      ? nextTo.x + 230
      : (viewport.clientWidth / 2 - dx) / zoom - width / 2;
    let y = nextTo ? nextTo.y : (viewport.clientHeight / 2 - dy) / zoom - 65;
    while (
      nodes().some(
        (n) =>
          Math.abs(x - n.x) < width + 24 &&
          y < n.y + height(n) + 18 &&
          y > n.y - 160,
      )
    )
      y += 180;
    if (type === "control") config.control = identity(config.control);
    if (type === "sensor" && sensors[config.sensor].cap) {
      const targets = blocks.filter(
        (b) => parts[b.id][sensors[config.sensor].cap],
      );
      if (targets.length === 1) config.part = identity(targets[0]);
    }
    if (type === "output")
      config.name =
        "Output " + (nodes().filter((n) => n.type === "output").length + 1);
    const node = logicNode(type, x, y, config);
    nodes().push(node);
    if (nextTo && node.inputs.length) connect(nodes(), nextTo.id, node.id, 0);
    selected = node.id;
    autoFit = true;
    refresh();
  }
  function openMenu(category) {
    const same = !menu.hidden && menu.dataset.category === category;
    menu.hidden = same;
    menu.dataset.category = category;
    if (same) return;
    menu.replaceChildren();
    const group = (name) => el(menu, "small", "", name);
    function entry(type, label, config, extra = "") {
      const b = button(menu, label, () => add(type, config));
      b.dataset.add = type;
      if (extra) el(b, "span", "", extra);
      return b;
    }
    if (category === "Control") {
      group("From the cockpit");
      if (!board().length)
        el(menu, "p", "", "Add a control in 3D wiring first.");
      for (const c of board())
        entry(
          "control",
          c.name,
          { control: c },
          c.keys.map(keyLabel).join(" "),
        );
      entry("constant", "Constant");
    } else if (category === "Sensor") {
      for (const local of [false, true]) {
        group(local ? "On a part" : "Machine");
        for (const [id, s] of Object.entries(sensors))
          if (!!s.cap === local) {
            const b = entry("sensor", measurements[id], { sensor: id }, s.unit);
            b.dataset.sensor = id;
            b.disabled = local && !blocks.some((b) => parts[b.id][s.cap]);
          }
      }
    } else {
      group(category === "Logic" ? "Conditions & time" : "Signal processing");
      for (const type of categories[category])
        entry(type, names[type]).title = tips[type];
    }
  }
  for (const cat of ["Control", "Sensor", "Math", "Logic"])
    button($(".sgTools"), "+ " + cat, () => openMenu(cat)).dataset.menu = cat;
  button($(".sgTools"), "+ Output", () => add("output")).dataset.add = "output";
  function preset(mode) {
    const steer = mode === "speed";
    const relevant = (o) => {
      const b = blocks.find((b) => b.uid === o.to);
      if (!b) return false;
      const p = parts[b.id];
      if (mode === "hold") return p.torque && o.source === "axis";
      return steer
        ? p.steer && o.source === "axis"
        : p.flap && !p.vertical && o.source === "side";
    };
    const c = board().find(
      (c) =>
        (mode !== "hold" || c.type === "lever") && c.outputs.some(relevant),
    );
    if (!c) return;
    return () => {
      checkpoint();
      const bus = insertPath(
        nodes(),
        c,
        c.outputs.filter(relevant),
        steer
          ? "Steering hubs"
          : mode === "hold"
            ? "Motor command"
            : "Ailerons",
        mode,
      );
      selected =
        mode === "hold"
          ? nodes().find((n) => n.id === bus.origin).id
          : nodes().find((n) => n.id === bus.inputs[0]).inputs[1];
      autoFit = true;
      refresh();
    };
  }
  function starters(parent) {
    const speed = preset("speed"),
      hold = preset("hold"),
      roll = preset("damping");
    if (speed)
      button(parent, "Speed steering", speed, "sgPrimary").dataset.preset =
        "speed";
    if (hold)
      button(parent, "Speed hold", hold, "sgPrimary").dataset.preset = "hold";
    if (roll)
      button(parent, "Roll damping", roll, "sgPrimary").dataset.preset =
        "damping";
  }
  function splice(n, index) {
    menu.hidden = false;
    menu.dataset.category = "splice";
    menu.replaceChildren();
    for (const category of ["Math", "Logic"]) {
      el(menu, "small", "", "Insert · " + category);
      for (const type of categories[category]) {
        const item = button(menu, names[type], () => {
          const source = find(n.inputs[index]);
          if (!source) return;
          checkpoint();
          const middle = logicNode(type, (source.x + n.x) / 2, source.y);
          nodes().push(middle);
          connect(nodes(), source.id, middle.id, 0);
          connect(nodes(), middle.id, n.id, index);
          selected = middle.id;
          arrange();
          refresh();
        });
        item.dataset.insert = type;
        item.title = tips[type];
      }
    }
  }
  function drawStart() {
    start.replaceChildren();
    start.hidden = !!nodes().length || testing;
    if (start.hidden) return;
    el(start, "small", "", "SIGNAL WORKSPACE");
    el(start, "h2", "", "Build a control loop");
    el(
      start,
      "p",
      "",
      "Read a sensor, combine it with a control and wire the result to parts in 3D.",
    );
    const row = el(start, "div");
    starters(row);
    button(row, "Choose a sensor", () => openMenu("Sensor"));
    if (row.children.length > 1)
      el(
        start,
        "p",
        "sgHint",
        "The example reroutes existing wires. Every block is editable. Undo restores the direct wiring.",
      );
  }
  function locate() {
    for (const [n, card] of items)
      card.style.transform = "translate(" + n.x + "px," + n.y + "px)";
    for (const edge of edges)
      edge.path.setAttribute("d", cable(pin(edge.from), pin(edge.to, edge.i)));
  }
  function marker(n, card, i) {
    const b = button(
      card,
      "",
      () => {},
      "sgPin " + (i == null ? "send" : "receive"),
    );
    b.dataset.pin = i == null ? "out" : i;
    b.setAttribute(
      "aria-label",
      title(n, board()) +
        " · " +
        (i == null ? "Output" : operations[n.type].inputs[i]),
    );
    b.style.top = 77 + (i ?? 0) * 25 + "px";
    b.disabled = testing;
    b.onclick = (e) => {
      if (e.detail === 0) tapPin(n, i);
    };
    b.oncontextmenu = (e) => {
      e.preventDefault();
      if (!testing && i != null) disconnect(n, i);
    };
    if (i != null) {
      b.classList.toggle("sgWired", !!n.inputs[i]);
      const name = el(
        card,
        "span",
        "sgPortLabel",
        operations[n.type].inputs[i],
      );
      name.style.top = 77 + i * 25 + "px";
    }
  }
  function paintNodes() {
    items = new Map();
    edges = [];
    plane.replaceChildren(svg);
    svg.replaceChildren();
    for (const n of nodes()) {
      const card = el(plane, "div", "sgNode");
      items.set(n, card);
      card.dataset.id = n.id;
      card.dataset.kind = n.type;
      card.dataset.family = family(n);
      card.style.height = height(n) + "px";
      el(card, "small", "", family(n) === "Input" ? names[n.type] : family(n));
      el(card, "strong", "", title(n, board()));
      el(card, "span", "sgSub", subtitle(n, board(), blocks));
      el(card, "output", "", "—");
      if (n.type !== "output") marker(n, card, null);
      n.inputs.forEach((id, i) => {
        marker(n, card, i);
        const from = find(id);
        if (!from) return;
        const line = document.createElementNS(svg.namespaceURI, "path");
        svg.append(line);
        edges.push({ from, to: n, i, path: line });
      });
    }
    locate();
    highlight();
  }
  function highlight() {
    for (const [n, card] of items) {
      card.classList.toggle("sgSelected", n.id === selected);
      card.classList.toggle("sgSending", n.id === pending);
    }
    for (const edge of edges)
      edge.path.classList.toggle(
        "sgFocus",
        edge.from.id === selected || edge.to.id === selected,
      );
  }
  function choose(id) {
    selected = id;
    highlight();
    inspect();
    if (!testing) update(bench.snapshot(), 0);
  }
  function disconnect(n, i) {
    if (!n.inputs[i]) return;
    checkpoint();
    n.inputs[i] = null;
    selected = n.id;
    refresh();
  }
  function tapPin(n, i) {
    if (i == null) {
      pending = pending === n.id ? null : n.id;
      choose(n.id);
      say();
      return;
    }
    if (!pending) {
      if (n.inputs[i]) disconnect(n, i);
      else say("Start at a port on the right of a block.");
      return;
    }
    if (n.inputs[i] === pending) {
      pending = null;
      highlight();
      say();
      return;
    }
    const copy = { ...n, inputs: [...n.inputs] };
    if (
      !connect(
        nodes().map((item) => (item === n ? copy : item)),
        pending,
        n.id,
        i,
      )
    ) {
      say("Circular path blocked. Use a sensor to close the loop.");
      return;
    }
    checkpoint();
    n.inputs = copy.inputs;
    selected = n.id;
    refresh();
  }
  function hit(target) {
    const n = find(target?.closest(".sgNode")?.dataset.id),
      p = target?.closest(".sgPin");
    return {
      n,
      p,
      i: p?.dataset.pin === "out" ? null : Number(p?.dataset.pin),
    };
  }
  function local(e) {
    const rect = viewport.getBoundingClientRect();
    return [
      (e.clientX - rect.left - dx) / zoom,
      (e.clientY - rect.top - dy) / zoom,
    ];
  }
  viewport.onpointerdown = (e) => {
    if (
      menu.contains(e.target) ||
      start.contains(e.target) ||
      e.button !== 0 ||
      gesture
    )
      return;
    menu.hidden = true;
    const { n, p, i } = hit(e.target);
    if (p && testing) return;
    viewport.setPointerCapture(e.pointerId);
    gesture = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      n,
      p,
      i,
      ox: n?.x ?? dx,
      oy: n?.y ?? dy,
    };
  };
  viewport.onpointermove = (e) => {
    const g = gesture;
    if (!g || e.pointerId !== g.id) return;
    const x = e.clientX - g.x,
      y = e.clientY - g.y;
    if (!g.moved && Math.hypot(x, y) < 4) return;
    if (!g.moved) {
      g.moved = true;
      if (g.p) {
        g.path = document.createElementNS(svg.namespaceURI, "path");
        svg.append(g.path);
        g.path.classList.add("sgDrag");
      } else if (g.n && !testing) checkpoint();
    }
    if (g.path) {
      const point = pin(g.n, g.i);
      g.path.setAttribute(
        "d",
        g.i == null ? cable(point, local(e)) : cable(local(e), point),
      );
    } else if (!g.n) {
      autoFit = false;
      dx = g.ox + x;
      dy = g.oy + y;
      transform();
    } else if (!testing) {
      autoFit = false;
      g.n.x = Math.round((g.ox + x / zoom) / 8) * 8;
      g.n.y = Math.round((g.oy + y / zoom) / 8) * 8;
      locate();
    }
  };
  viewport.onpointerup = (e) => {
    const g = gesture;
    if (!g || e.pointerId !== g.id) return;
    gesture = null;
    g.path?.remove();
    if (g.p && g.moved) {
      const { n, p, i } = hit(document.elementFromPoint(e.clientX, e.clientY));
      if (!p || (g.i == null) === (i == null)) {
        say("Connect an output on the right to an input on the left.");
        return;
      }
      pending = g.i == null ? g.n.id : n.id;
      tapPin(g.i == null ? n : g.n, g.i == null ? i : g.i);
    } else if (g.p) tapPin(g.n, g.i);
    else if (!g.moved) {
      pending = null;
      choose(g.n?.id);
      say();
    }
  };
  viewport.onlostpointercapture = () => {
    gesture?.path?.remove();
    gesture = null;
  };
  function remove() {
    if (testing || !find(selected)) return;
    checkpoint();
    removeNode(nodes(), selected);
    selected = null;
    refresh();
  }
  function inspect() {
    detail.replaceChildren();
    monitor = [];
    trace = null;
    const n = selectedNode();
    if (!n) {
      el(detail, "small", "", "Signal flow");
      el(detail, "h3", "", "From input to output");
      el(
        detail,
        "p",
        "",
        "Start with a control, a sensor or a constant. Connect the right port to a left port. Branch an output as often as you like.",
      );
      el(
        detail,
        "p",
        "",
        "Select a block to see its settings and live history. Click a connected input to unplug it.",
      );
      el(
        detail,
        "p",
        "",
        "Use Process signal on existing 3D connections to insert a circuit. A new output adds to direct wires.",
      );
      if (!testing && nodes().length) starters(detail);
      return;
    }
    const head = el(detail, "div", "sgHead");
    el(head, "small", "", names[n.type]);
    if (!testing) button(head, "Remove", remove, "sgDelete");
    el(detail, "h3", "", title(n, board()));
    const scope = el(detail, "div", "sgScope");
    scope.innerHTML =
      '<div><small>Signal</small><output>—</output></div><svg viewBox="0 0 260 58"><path class="sgLine"/></svg>';
    el(detail, "div", "sgError");
    if (n.type === "curve") {
      const source = find(n.inputs[0]);
      const unit = source?.type === "sensor" ? sensors[source.sensor].unit : "";
      el(
        detail,
        "p",
        "sgAxes",
        "X · " +
          (source ? title(source, board()) : "Input") +
          (unit ? " (" + unit + ")" : "") +
          "    /    Y · Output",
      );
    }
    function changed() {
      if (testing) {
        paintNodes();
        inspect();
      } else refresh();
    }
    function assign(key, value) {
      checkpoint();
      n[key] = value;
      changed();
    }
    if (n.type === "control") {
      const c = board().find((c) => c.uid === n.control);
      if (!testing) {
        choice(
          detail,
          "Control",
          board().map((c) => [String(c.slot), c.name + " · " + (c.slot + 1)]),
          c ? String(c.slot) : "",
          (v) => {
            checkpoint();
            n.control = identity(board().find((c) => c.slot === +v));
            n.source = "axis";
            changed();
          },
        );
        if (c)
          choice(
            detail,
            "Axis",
            Object.entries(sources(c.type)),
            n.source,
            (v) => assign("source", v),
          );
      }
    } else if (n.type === "sensor" && !testing) {
      choice(detail, "Measure", Object.entries(measurements), n.sensor, (v) => {
        checkpoint();
        n.sensor = v;
        delete n.part;
        changed();
      });
      partPicker(detail, blocks, n, (b) => {
        checkpoint();
        n.part = identity(b);
        changed();
      });
    } else if (n.type === "output") {
      const label = el(detail, "label", "sgLabel", "Name"),
        input = el(label, "input");
      input.value = n.name;
      input.maxLength = 24;
      input.onchange = () => assign("name", input.value.trim() || "Output");
      button(detail, "Wire parts in 3D →", () => wire(n.id), "sgPrimary").id =
        "wireSignal";
      el(
        detail,
        "p",
        "",
        n.outputs.length
          ? n.outputs
              .map((o) => {
                const b = blocks.find((b) => b.uid === o.to);
                return parts[b.id].name + " #" + b.m.key + " × " + num(o.gain);
              })
              .join(" · ")
          : "No parts connected yet.",
      );
      if (!testing && find(n.origin))
        button(detail, "Restore direct wiring", () => {
          checkpoint();
          if (restoreDirect(nodes(), board(), n)) {
            selected = null;
            refresh();
          } else say("Original control missing");
        });
    } else if (n.type === "curve") {
      trace = chart(detail, n, checkpoint, changed);
    } else {
      for (const [key, value] of Object.entries(operations[n.type].defaults))
        if (typeof value === "number") {
          numeric(
            detail,
            {
              bias: "Offset",
              seconds: "Time (s)",
              low: "Off at",
              high: "On at",
            }[key] ?? key[0].toUpperCase() + key.slice(1),
            n[key],
            (v) => assign(key, v),
          );
        }
    }
    if (n.inputs.length) {
      const rows = el(detail, "div", "sgInputs");
      n.inputs.forEach((id, i) => {
        const row = el(rows, "div"),
          source = find(id);
        el(row, "b", "", operations[n.type].inputs[i]);
        const link = button(row, source ? title(source, board()) : "Open", () =>
          choose(id),
        );
        link.disabled = !source;
        el(row, "output", "", "—");
        if (source && !testing) {
          button(row, "+", () => splice(n, i), "sgInsert").title =
            "Insert block";
          button(row, "×", () => disconnect(n, i)).title = "Unplug";
        }
      });
    }
    el(detail, "p", "", tips[n.type]);
  }
  function sync(on, live, ctrl) {
    host.hidden = !on;
    bench = ctrl;
    testing = live;
    pending = null;
    menu.hidden = true;
    if (!on) return;
    tidy.hidden = live || !nodes().length;
    $(".sgTools").hidden = live;
    $(".sgControls").replaceChildren();
    if (live) {
      button($(".sgControls"), "↺ Reset", reset);
      for (const c of board()) {
        const item = tile(c);
        attach(item, c, ctrl.input);
        $(".sgControls").append(item);
      }
    } else {
      // Evaluate combinational paths at rest without advancing the simulation.
      ctrl.logic.advance(ctrl.snapshot().motion, 0);
    }
    if (!selectedNode())
      selected = nodes().find((n) => n.type === "curve")?.id ?? nodes()[0]?.id;
    drawStart();
    paintNodes();
    inspect();
    say();
    if (autoFit) fit();
    update(ctrl.snapshot(), 0);
  }
  function update(frame, dt) {
    if (!testing && dt > 0) return;
    const { values, errors: problems } = bench.logic;
    const reading = (n) =>
      problems.has(n.id)
        ? "—"
        : num(values.get(n.id)) +
          (n.type === "sensor" ? " " + sensors[n.sensor].unit : "");
    for (const [n, card] of items) {
      const output = card.querySelector("output");
      const text = reading(n);
      if (output.textContent !== text) output.textContent = text;
      card.classList.toggle("sgBad", problems.has(n.id));
    }
    for (const edge of edges) {
      const v = values.get(edge.from.id);
      edge.path.classList.toggle("sgHot", testing && Math.abs(v) > 0.0001);
      edge.path.classList.toggle("sgNegative", v < 0);
    }
    const state = frame.motion;
    $(".sgStatus b").textContent = testing
      ? (frame.speed * 3.6).toFixed(1) +
        " km/h · " +
        state.y.toFixed(1) +
        " m · " +
        ((state.roll * 180) / Math.PI).toFixed(1) +
        "° roll"
      : problems.size
        ? problems.size + " incomplete"
        : nodes().length + " blocks";
    if (testing)
      board().forEach((c, i) =>
        paint($(".sgControls").children[i + 1], c, bench.input.value(c)),
      );
    const n = selectedNode();
    if (!n) return;
    const v = values.get(n.id);
    $(".sgScope output").textContent = reading(n);
    $(".sgError").textContent = problems.has(n.id)
      ? errors[problems.get(n.id)] + " · Path muted"
      : "";
    detail.querySelectorAll(".sgInputs output").forEach((out, i) => {
      const src = find(n.inputs[i]);
      out.textContent = src ? reading(src) : "—";
    });
    if (trace && Number.isFinite(v) && !problems.has(n.id))
      trace(values.get(n.inputs[0]), v);
    if (!testing || !dt || !Number.isFinite(v)) return;
    if (monitor.length && state.t <= monitor.at(-1)[0]) monitor = [];
    monitor.push([state.t, v]);
    while (monitor[0][0] < state.t - 5) monitor.shift();
    const extent = Math.max(1, ...monitor.map((p) => Math.abs(p[1])));
    $(".sgScope path").setAttribute(
      "d",
      path(
        monitor.map(([t, y]) => [
          260 + (t - state.t) * 52,
          29 - (26 * y) / extent,
        ]),
      ),
    );
  }
  return {
    sync,
    update,
    remove,
    dispose: () => observer.disconnect(),
    select(id, fit = false) {
      selected = id;
      if (fit) autoFit = true;
    },
    cancel() {
      if (!menu.hidden) {
        menu.hidden = true;
        return true;
      }
      if (pending) {
        pending = null;
        highlight();
        say();
        return true;
      }
      return false;
    },
    key(e) {
      if (e.key.toLowerCase() === "c" && !e.ctrlKey && !e.metaKey) {
        fit();
        e.preventDefault();
        return true;
      }
      return false;
    },
  };
}
