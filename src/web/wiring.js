import { issues, telemetry } from "./mechanics.js";
import { press } from "./pointer.js";
import {
  active,
  specFor,
  connectTargets,
  relativeToSeat,
  seatOf,
} from "../core/index.js";
import { keyLabel, parts, sources } from "./labels.js";

const percent = (n) => Math.round(n * 100) + "%";
const radians = 180 / Math.PI;
const plural = {
  gearbox: "Gearboxes",
  brake: "Disc brakes",
  steering: "Steering hubs",
  motor: "Motors",
  flap: "Control surfaces",
  rudder: "Rudders",
  jet: "Thrusters",
  rotor: "Rotors",
  lamp: "Floodlights",
};
function socket(b, index, seat) {
  const { left, front, up: y } = relativeToSeat(b, seat);
  const label = parts[b.id].name + " " + index;
  const position = [
    front > 0 ? "front" : front < 0 ? "rear" : "",
    left > 0 ? "left" : left < 0 ? "right" : "center",
    y > 0 ? "above" : y < 0 ? "below" : "",
  ]
    .filter(Boolean)
    .join(" ");
  return { left, label, position };
}

export const panel = `
<div class="bench">
  <div class="scope">
    <strong id="bank">Test bench</strong><span id="watts"></span>
    <span id="motion"></span>
    <button id="multi" aria-pressed="false" title="Select multiple ports">Multi-select</button><button id="overhead" title="Look straight down">Top view</button>
    <button id="centre">Center</button>
    <button id="zero" hidden>↺ Reset controls</button>
  </div>
  <div class="stage">
    <div class="orbit"></div><svg class="loom"></svg>
    <div id="marquee" hidden></div>
    <div class="facing" title="Facing forward from the seat"><span>↑</span>Front</div>
    <div class="probe"></div>
    <button class="jack" title="Drag a cable from the selected control to a part"></button>
  </div>
  <div id="mechanics"></div>
  <div class="strip"><span id="guide"></span><span id="count"></span></div>
</div>`;

export function wiring(
  d,
  blocks,
  view,
  { getBoard, current, checkpoint, choose, onRouting, process },
) {
  const $ = (s) => d.querySelector(s),
    stage = $(".stage"),
    svg = $(".loom"),
    jack = $(".jack"),
    seat = seatOf(blocks);
  const measures = telemetry(blocks);
  const ports = [],
    groups = new Map();
  let selected = new Set(),
    control,
    hover,
    drag,
    frame,
    lastBench,
    testing = false,
    positions = [];
  for (const [i, b] of blocks.entries()) {
    if (!active(b)) continue;
    const kind = parts[b.id].kind;
    if (!groups.has(kind)) groups.set(kind, []);
    const group = groups.get(kind),
      el = document.createElement("button");
    const p = {
      i,
      b,
      id: b.uid,
      kind,
      el,
      ...socket(b, group.length + 1, seat),
    };
    ports.push(p);
    group.push(p);
    el.className = "port";
    el.dataset.uid = b.uid;
    el.setAttribute("aria-label", p.label + " · " + p.position);
    el.onpointerenter = () => focus(p);
    el.onpointerleave = () => focus(null);
    el.onfocus = () => focus(p);
    el.onblur = () => focus(null);
    el.onclick = (e) => pick(p, e);
    el.oncontextmenu = (e) => {
      e.preventDefault();
      select([p]);
      unlink();
    };
    stage.append(el);
  }
  const routeList = () =>
    control?.outputs.filter((o) => selected.has(o.to)) ?? [];
  const incoming = (p) =>
    getBoard().filter((c) => c.outputs.some((o) => o.to === p.id));
  const linked = (p) => control?.outputs.some((o) => o.to === p.id);
  const chosenPorts = () => ports.filter((p) => selected.has(p.id));
  const signed = (n) => (n > 0 ? "+" + percent(n) : percent(n));

  function focus(p) {
    hover = p;
    for (const c of getBoard()) {
      const tile = $('[data-slot="' + c.slot + '"]');
      tile?.classList.toggle(
        "traced",
        !!p && c.outputs.some((o) => o.to === p.id),
      );
    }
    status();
    drawCables();
  }
  function select(list) {
    selected = new Set(list.map((p) => p.id));
    inspect();
  }
  const multi = $("#multi");
  multi.onclick = () => {
    multi.setAttribute(
      "aria-pressed",
      String(multi.getAttribute("aria-pressed") !== "true"),
    );
    status();
  };
  function pick(p, e) {
    if (
      multi.getAttribute("aria-pressed") === "true" ||
      e.shiftKey ||
      e.ctrlKey ||
      e.metaKey
    ) {
      if (!selected.delete(p.id)) selected.add(p.id);
      return inspect();
    }
    if (!control) {
      const first = incoming(p)[0];
      if (first) choose(first.slot ?? first.id);
      else return;
    }
    selected = new Set([p.id]);
    if (!linked(p)) connect();
    else inspect();
  }
  function connect() {
    if (!control || !selected.size) return;
    const missing = chosenPorts().filter((p) => !linked(p));
    if (!missing.length) return;
    checkpoint();
    connectTargets(control, blocks, new Set(missing.map((p) => p.id)));
    inspect();
  }
  function invert(set = routeList()) {
    if (!set.length) return;
    checkpoint();
    set.forEach((o) => (o.gain = -o.gain));
    inspect();
  }
  function unlink() {
    if (!routeList().length) return;
    checkpoint();
    control.outputs = control.outputs.filter((o) => !selected.has(o.to));
    inspect();
  }
  function action(parent, label, fn, id) {
    const b = document.createElement("button");
    b.textContent = label;
    b.onclick = fn;
    if (id) b.id = id;
    parent.append(b);
    return b;
  }
  function inspect() {
    refresh();
    const box = $("#links");
    if (!box || !control) return;
    box.replaceChildren();
    const row = document.createElement("div");
    row.className = "groups";
    box.append(row);
    function group(label, list) {
      if (!list.length) return;
      const button = action(row, label + " · " + list.length, () =>
        select(list),
      );
      button.classList.toggle(
        "picked",
        list.length === selected.size && list.every((p) => selected.has(p.id)),
      );
    }
    for (const [kind, list] of groups)
      if (list.length > 1) group(plural[kind] ?? kind, list);
    if (ports.length > 2) {
      group(
        "Left",
        ports.filter((p) => p.left > 0),
      );
      group(
        "Right",
        ports.filter((p) => p.left < 0),
      );
      group(
        "Free",
        ports.filter((p) => !incoming(p).length),
      );
    }
    const list = chosenPorts(),
      routes = routeList();
    const description = document.createElement("p");
    description.className = "selection";
    description.textContent = !ports.length
      ? "Install a powered part in the workshop first."
      : !list.length
        ? "Click a part or Shift-drag to select a group."
        : list.length === 1
          ? list[0].label + " · " + list[0].position
          : list.length + " parts selected";
    if (list.length && list.every((p) => p.kind === list[0].kind)) {
      const spec = specFor(list[0].b);
      const unit = spec.ratios
        ? "Positions 0–3 select gears 1–4"
        : spec.brake
          ? spec.brake + " N·m max braking torque"
          : spec.torque
            ? "±" + spec.torque + " N·m at stall"
            : spec.steer
              ? "±" + spec.steer + "° steering angle"
              : spec.flap
                ? "±" + spec.flap + "° deflection"
                : spec.force
                  ? spec.force + " N thrust"
                  : "";
      if (
        list.some(
          (p) =>
            JSON.stringify(specFor(p.b).param) !== JSON.stringify(spec.param),
        )
      )
        description.textContent += " · Different part settings";
      else if (unit)
        description.textContent +=
          " · " + unit + (list.length > 1 ? " per part" : "");
    }
    box.append(description);
    if (!list.length && control.outputs.length)
      action(box, "Select all connected parts", () =>
        select(ports.filter(linked)),
      );
    const missing = list.filter((p) => !linked(p)).length;
    if (missing) action(box, "Connect " + missing, connect, "newLink");
    if (routes.length) {
      const individual = list.length === 1;
      const sets = individual ? routes.map((r) => [r]) : [routes];
      for (const set of sets) {
        const group = document.createElement("div");
        group.className = "route";
        const source = document.createElement("select");
        source.setAttribute("aria-label", "Output");
        if (set.some((r) => r.source !== set[0].source))
          source.add(new Option("Multiple signals", ""));
        for (const [value, name] of Object.entries(sources(control.type)))
          source.add(new Option(name, value));
        if (set.every((r) => r.source === set[0].source))
          source.value = set[0].source;
        source.onchange = () => {
          if (!source.value) return;
          checkpoint();
          set.forEach((o) => (o.source = source.value));
          inspect();
        };
        group.append(source);
        const line = document.createElement("div");
        const slider = document.createElement("input"),
          level = document.createElement("b");
        const polarity = set.map((o) =>
          o.gain < 0 || Object.is(o.gain, -0) ? -1 : 1,
        );
        const mixed = polarity.some((sign) => sign !== polarity[0]);
        const amount = (o) => (mixed ? Math.abs(o.gain) : o.gain);
        Object.assign(slider, {
          type: "range",
          min: mixed ? 0 : -100,
          max: 100,
          step: 5,
          value: Math.round(amount(set[0]) * 100),
        });
        slider.setAttribute("aria-label", "Gain");
        const show = () =>
          (level.textContent = set.every((o) => amount(o) === amount(set[0]))
            ? mixed
              ? "±" + percent(amount(set[0]))
              : signed(set[0].gain)
            : "Mixed");
        let pending = false;
        slider.oninput = () => {
          if (!pending) checkpoint();
          pending = true;
          set.forEach(
            (o, i) =>
              (o.gain = (slider.value / 100) * (mixed ? polarity[i] : 1)),
          );
          show();
          refresh();
        };
        slider.onchange = () => (pending = false);
        show();
        line.append(slider, level);
        group.append(line);
        if (mixed) {
          const note = document.createElement("span");
          note.textContent =
            "Adjust gain while keeping the direction of each signal";
          note.style.fontSize = "11px";
          group.append(note);
        }
        const actions = document.createElement("div");
        action(actions, "± Invert", () => invert(set)).title = "Invert signal";
        action(actions, "Disconnect", () => {
          checkpoint();
          control.outputs = control.outputs.filter((o) => !set.includes(o));
          inspect();
        }).className = "cut";
        group.append(actions);
        if (
          process &&
          control.type !== "output" &&
          set.every((o) => o.source === set[0].source)
        )
          action(group, "Process signal →", () => process(control, set));
        box.append(group);
      }
      if (individual) {
        const extra = Object.keys(sources(control.type)).find(
          (k) => !routes.some((o) => o.source === k),
        );
        if (extra)
          action(
            box,
            "+ Add signal",
            () => {
              checkpoint();
              connectTargets(control, blocks, selected, extra);
              inspect();
            },
            "extraSignal",
          );
      }
    }
    if (list.length === 1) {
      const others = incoming(list[0]).filter((c) => c !== control);
      if (others.length) {
        const row = document.createElement("div");
        row.className = "others";
        row.textContent = "Also connected to";
        for (const c of others)
          action(row, c.name, () => {
            choose(c.slot ?? c.id);
            select(list);
          });
        box.append(row);
      }
    }
  }
  function refresh() {
    onRouting?.();
    const wired = ports.filter(linked);
    $("#count").textContent =
      wired.length + " / " + ports.length + " connected";
    jack.hidden = !control;
    jack.textContent = control ? "◉  " + control.name : "";
    for (const p of ports) {
      p.el.classList.toggle("picked", selected.has(p.id));
      p.el.classList.toggle("linked", !!linked(p));
      p.el.classList.toggle("wired", incoming(p).length > 0);
    }
    drawCables();
    status();
  }
  function status() {
    const p = hover ?? (selected.size === 1 ? chosenPorts()[0] : null);
    const report = $(".probe"),
      guide = $("#guide");
    guide.textContent = testing
      ? "Force vectors on model · Esc to edit"
      : !control
        ? "Select a control"
        : drag?.cable
          ? "Release on a port"
          : "Click a part or drag a cable · Shift-drag to select · Drag to orbit · Scroll to zoom";
    if (
      !testing &&
      !drag &&
      control?.outputs.length &&
      control.keys?.some(Boolean)
    ) {
      guide.textContent =
        control.keys.filter(Boolean).map(keyLabel).join(" / ") +
        " to test · Shift-drag to select · Right-click to disconnect";
    }
    if (!testing && selected.size && routeList().length)
      guide.textContent =
        "＋ / − gain · Ctrl/⌘ + I invert · Del disconnect · Esc deselect";
    if (!testing && selected.size && chosenPorts().some((p) => !linked(p)))
      guide.textContent = "Enter to connect selection · Esc to deselect";
    if (matchMedia("(pointer:coarse)").matches)
      guide.textContent = testing
        ? "Move a control · Tap Edit to make changes"
        : multi.getAttribute("aria-pressed") === "true"
          ? "Select parts, then tap the port below to connect"
          : "Tap a part · Use Multi-select for groups";
    if (!frame) return;
    const { supply, motion, speed, turn } = frame;
    $("#mechanics").textContent = testing ? measures(motion) : "";
    const problems = ports.filter(
      (p) => supply.modules[p.i].blocked || supply.modules[p.i].issue,
    );
    $("#watts").textContent =
      supply.load.toFixed(1) +
      " / " +
      supply.power +
      " kW" +
      (supply.rate < 1 ? " · " + percent(supply.rate) + " power" : "");
    $("#watts").classList.toggle("limit", supply.rate < 1);
    $("#motion").textContent = testing
      ? (speed * 3.6).toFixed(1) +
        " km/h   ·   " +
        (turn > 0 ? "L " : turn < 0 ? "R " : "") +
        Math.abs(turn * radians).toFixed(0) +
        "°   ·   " +
        motion.y.toFixed(1) +
        " m"
      : problems.length
        ? problems.length + " to test"
        : "";
    let text = "";
    if (p) {
      const { inputs, output, reason } = lastBench.trace(p.i, frame);
      const signals = inputs.map(
        ({ control: c, value }) =>
          c.name + (testing ? " " + signed(value) : ""),
      );
      const details = {
        blocked: "Blocked",
        ...issues,
        reverse: "Reverse unavailable",
        cancelled: "Signals cancel out",
        clamped: "Signal clipped",
        power: "Insufficient power",
      };
      text = [
        p.label,
        p.position,
        signals.join(" · ") || "Free",
        details[reason],
        testing ? "→ " + signed(output) : "",
        testing && p.kind === "motor"
          ? Math.round(supply.modules[p.i].torque ?? 0) + " N·m"
          : "",
        testing && (parts[p.b.id].steer || parts[p.b.id].flap)
          ? Math.round(
              (supply.modules[p.i].angle ?? 0) *
                radians *
                (p.kind === "steering" ? -1 : 1),
            ) + "°"
          : "",
      ]
        .filter(Boolean)
        .join("   /   ");
    } else if (testing && supply.rate < 1)
      text = "Power demand exceeds supply · All outputs reduced";
    else if (testing && !getBoard().some((c) => c.outputs.length))
      text = "No connections · Connect a part first";
    else if (testing && motion.y > 0)
      text = "Altitude " + motion.y.toFixed(1) + " m";
    report.textContent = text;
  }
  function drawCables() {
    if (!frame || !positions.length) return;
    const startX = jack.offsetLeft,
      startY = jack.offsetTop;
    let paths = "";
    for (const p of ports) {
      if (!p.point) continue;
      const { x, y, anchor } = p.point;
      if (anchor.x !== x || anchor.y !== y)
        paths +=
          '<path d="M' +
          anchor.x +
          "," +
          anchor.y +
          " L" +
          x +
          "," +
          y +
          '" stroke="#bce3ed" stroke-dasharray="2 2"/>';
      const routes = control?.outputs.filter((o) => o.to === p.id) ?? [];
      const state = frame?.supply.modules[p.i];
      const flow = testing ? (state?.output ?? 0) : 0;
      const wire = routes.length > 0;
      const sign = routes.every((o) => o.gain < 0)
        ? "−"
        : routes.some((o) => o.gain < 0)
          ? "±"
          : "+";
      const label =
        state?.blocked || state?.issue
          ? "!"
          : testing
            ? state?.gear
              ? "G" + state.gear
              : Math.round(flow * 100) + "%"
            : wire
              ? sign
              : incoming(p).length
                ? "•"
                : "○";
      if (p.el.textContent !== label) p.el.textContent = label;
      p.el.classList.toggle("bad", !!(state?.blocked || state?.issue));
      p.el.classList.toggle("negative", wire && sign === "−");
      p.el.classList.toggle("powered", !!flow);
      if (wire) {
        const active =
          testing &&
          routes.some((o) => lastBench.contribution(control, o) !== 0);
        const hi = hover ? hover === p : !selected.size || selected.has(p.id);
        const path =
          "M" +
          startX +
          "," +
          startY +
          " C" +
          startX +
          "," +
          (startY - 65) +
          " " +
          x +
          "," +
          (y + 62) +
          " " +
          x +
          "," +
          y;
        paths +=
          '<path d="' +
          path +
          '" class="wire ' +
          (sign === "−" ? "reverse " : "") +
          (hi ? "" : "dim ") +
          (active ? "current" : "") +
          '" style="stroke-dashoffset:' +
          -45 * frame.motion.t +
          '"/>';
      }
    }
    if (testing) {
      for (const { x, y, dx, dy, stalled } of view.forces(frame)) {
        const color = stalled ? "#ff8b57" : "#f3ffb3";
        paths +=
          '<path class="vector" style="stroke:' +
          color +
          '" d="M' +
          x +
          "," +
          y +
          " l" +
          dx +
          "," +
          dy +
          '" marker-end="url(#forceHead)"/>';
      }
    }
    if (drag?.cable)
      paths +=
        '<path class="loose" d="M' +
        startX +
        "," +
        startY +
        " Q" +
        startX +
        "," +
        (startY - 84) +
        " " +
        drag.x +
        "," +
        drag.y +
        '"/>';
    svg.innerHTML =
      '<defs><marker id="forceHead" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path fill="#f3ffb3" d="M0 0L5 2.5L0 5Z"/></marker></defs>' +
      paths;
  }
  function point(e) {
    const b = stage.getBoundingClientRect();
    return { x: e.clientX - b.left, y: e.clientY - b.top };
  }
  function at(e) {
    const port = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest(".port");
    if (port) return ports.find((p) => p.el === port);
    const { x, y } = point(e);
    if (x < 0 || y < 0 || x > stage.clientWidth || y > stage.clientHeight)
      return;
    const hit = view.pick(x, y);
    return ports.find((p) => p.i === hit);
  }
  const marquee = $("#marquee");
  stage.addEventListener(
    "pointerdown",
    (e) => {
      if (!e.isPrimary) {
        cancelDrag();
        return;
      }
      if (e.button !== 0 || e.target.closest(".port") || e.altKey) return;
      const cable = e.target === jack;
      const box = !cable && e.shiftKey;
      if (cable || box) {
        e.stopPropagation();
        stage.setPointerCapture(e.pointerId);
      }
      const { x, y } = point(e);
      drag = { x, y, fromX: x, fromY: y, cable, box, ...press(e) };
    },
    true,
  );
  stage.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    drag.update(e);
    Object.assign(drag, point(e));
    if (drag.cable) focus(at(e));
    if (drag.box) {
      marquee.hidden = false;
      const { x, y, fromX: a, fromY: b } = drag;
      Object.assign(marquee.style, {
        left: Math.min(x, a) + "px",
        top: Math.min(y, b) + "px",
        width: Math.abs(x - a) + "px",
        height: Math.abs(y - b) + "px",
      });
    }
  };
  stage.onpointerup = (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    const moved = drag.update(e);
    const { fromX: a, fromY: b, box, cable } = drag,
      { x, y } = point(e);
    drag = null;
    marquee.hidden = true;
    if (cable && !moved) connect();
    else if (box)
      select(
        ports.filter(
          (p) =>
            p.point &&
            (x - p.point.x) * (a - p.point.x) <= 0 &&
            (y - p.point.y) * (b - p.point.y) <= 0,
        ),
      );
    else if (cable || !moved) {
      const p = at(e);
      if (p) pick(p, e);
      else if (!cable) select([]);
    }
    focus(null);
  };
  stage.onpointercancel = cancelDrag;
  function cancelDrag() {
    if (!drag) return;
    if (stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
    drag = null;
    marquee.hidden = true;
    focus(null);
  }

  return {
    sync(on, bench) {
      lastBench = bench;
      frame = null;
      hover = null;
      if (control !== current()) {
        selected.clear();
        control = current();
      }
      testing = on;
      $("#bank").textContent = on ? "● Live" : "Test bench";
      $("#zero").hidden = !on;
      inspect();
    },
    rename() {
      jack.textContent = "◉  " + control.name;
    },
    unlink,
    connect,
    invert,
    get pending() {
      return selected.size > 0 && chosenPorts().some((p) => !linked(p));
    },
    adjust(step) {
      const routes = routeList();
      if (!routes.length) return;
      const values = routes.map(
        ({ gain }) =>
          (Math.max(0, Math.min(100, Math.round(Math.abs(gain) * 100) + step)) /
            100) *
          (gain < 0 || Object.is(gain, -0) ? -1 : 1),
      );
      if (values.every((v, i) => v === routes[i].gain)) return;
      checkpoint();
      routes.forEach((o, i) => (o.gain = values[i]));
      inspect();
    },
    all() {
      select(ports);
    },
    cancel() {
      if (drag) {
        cancelDrag();
        return true;
      }
      if (selected.size || multi.getAttribute("aria-pressed") === "true") {
        multi.setAttribute("aria-pressed", "false");
        select([]);
        return true;
      }
      return false;
    },
    update(next, bench, dt) {
      const changed = frame !== next;
      frame = next;
      lastBench = bench;
      const layout = view.draw(frame, dt);
      if (layout) {
        $(".facing span").style.transform = "rotate(" + view.heading() + "rad)";
        positions = layout;
        arrange(layout, stage.clientWidth, stage.clientHeight, testing);
        ports.forEach((p, index) => {
          const pt = positions[index];
          p.point = pt;
          p.el.style.left = pt.x + "px";
          p.el.style.top = pt.y + "px";
        });
      }
      if (changed || layout) {
        drawCables();
        status();
      }
    },
  };
}

// Keep the socket close to its module. When several modules project to
// one point, use the nearest free space and draw a leader back to the part.
function arrange(points, width, height, live) {
  const w = live ? 50 : 35,
    h = live ? 29 : 35;
  const placed = [];
  for (const point of points) {
    const { x, y } = point;
    point.anchor = { x, y };
    if (x < 0 || x > width || y < 0 || y > height) continue;
    const clamp = (n, min, max) => Math.max(min, Math.min(n, max));
    const candidates = [
      { x: clamp(x, w / 2, width - w / 2), y: clamp(y, h / 2, height - h / 2) },
    ];
    let best,
      score = Infinity;
    for (let i = 0; i < candidates.length && i < 80; i++) {
      const a = candidates[i];
      const dist = (x - a.x) ** 2 + (y - a.y) ** 2;
      if (dist >= score) continue;
      const hit = placed.find(
        (b) => Math.abs(a.x - b.x) < w - 0.01 && Math.abs(a.y - b.y) < h - 0.01,
      );
      if (!hit) {
        best = a;
        score = dist;
        continue;
      }
      for (const next of [
        { x: hit.x - w, y: a.y },
        { x: hit.x + w, y: a.y },
        { x: a.x, y: hit.y - h },
        { x: a.x, y: hit.y + h },
      ]) {
        if (
          next.x < w / 2 ||
          next.x > width - w / 2 ||
          next.y < h / 2 ||
          next.y > height - h / 2
        )
          continue;
        if (!candidates.some((p) => p.x === next.x && p.y === next.y))
          candidates.push(next);
      }
    }
    Object.assign(point, best);
    placed.push(point);
  }
}
