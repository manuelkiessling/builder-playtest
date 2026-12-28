import { parts, sources, keyLabel } from "./labels.js";
import { operations, sensors, relativeToSeat, seatOf } from "../core/index.js";

export const names = {
  control: "Control",
  sensor: "Sensor",
  constant: "Constant",
  output: "Output",
  gain: "Gain & offset",
  curve: "Curve",
  add: "Add",
  subtract: "Subtract",
  multiply: "Multiply",
  divide: "Divide",
  min: "Minimum",
  max: "Maximum",
  abs: "Absolute",
  clamp: "Limit",
  select: "Switch",
  threshold: "Threshold",
  smooth: "Smooth",
  integrate: "Integral",
  rate: "Rate of change",
};
export const measurements = {
  speed: "Ground speed",
  forward: "Forward speed",
  altitude: "Height above ground",
  climb: "Vertical speed",
  pitch: "Pitch",
  roll: "Roll",
  pitchRate: "Pitch rate",
  rollRate: "Roll rate",
  yawRate: "Yaw rate",
  acceleration: "Forward acceleration",
  lateral: "Lateral acceleration",
  lift: "Lift",
  rpm: "Motor speed",
  wheel: "Wheel speed",
  load: "Wheel load",
  contact: "Ground contact",
  travel: "Compression",
  angle: "Steering angle",
  gear: "Gear",
  demand: "Drive signal",
};
export const tips = {
  control:
    "Read a cockpit control before any processing. The main and side axes range from −1 to +1.",
  sensor:
    "Measurements come from the last physics step. Right turns, right bank and nose up are positive.",
  constant: "Set a fixed value, for example a target height or a gain.",
  output:
    "This value feeds all connected parts through their individual gains. The sum of all signals is limited at each part.",
  curve:
    "Drag the points or edit their values. X must increase. Between points the output follows a straight line. Outside the range it holds the nearest endpoint.",
  gain: "Multiply the input by the gain, then add the offset. Use a negative gain to reverse the signal.",
  threshold:
    "Turns on at the high value and off at the low value. The gap prevents rapid switching.",
  smooth:
    "Dampen sudden changes. After one time constant, the output has moved 63% toward the new input.",
  integrate:
    "Accumulate input over time, in seconds. Set limits to prevent runaway. Reset clears the stored value.",
  rate: "Change in the input per second. Use Smooth first for noisy measurements.",
  select: "Pass On if Gate is at least 0.5. Otherwise pass Off.",
  subtract:
    "A − B. Connect a target to A and a sensor to B to get the control error.",
  divide: "A ÷ B. Division by zero mutes the path.",
  multiply: "A × B. Use one signal to scale another.",
  clamp: "Keep the input between the lower and upper limits.",
  min: "Pass the smaller value.",
  max: "Pass the larger value.",
  abs: "Remove the sign.",
  add: "A + B. Combine two signals before the final gain.",
};
export const errors = {
  cycle: "Feedback loop",
  upstream: "Check upstream",
  part: "Choose a part",
  control: "Choose a control",
  invalid: "Invalid calculation",
  open: "Missing input",
};
export const num = (v) => (Number.isFinite(v) ? String(+v.toFixed(3)) : "—");
export function el(parent, tag, cls = "", text) {
  const item = document.createElement(tag);
  item.className = cls;
  if (text != null) item.textContent = text;
  parent.append(item);
  return item;
}
export function button(parent, title, fn, cls = "") {
  const b = el(parent, "button", cls, title);
  b.type = "button";
  b.onclick = fn;
  return b;
}
export function title(n, board) {
  if (n.type === "control")
    return board.find((c) => c.uid === n.control)?.name || "Control";
  if (n.type === "sensor") return measurements[n.sensor];
  return n.name || names[n.type];
}
export function subtitle(n, board, blocks) {
  if (n.type === "control") {
    const c = board.find((c) => c.uid === n.control);
    return c
      ? [
          sources(c.type)[n.source],
          c.keys.filter(Boolean).map(keyLabel).join(" "),
        ].join(" · ")
      : "Choose input";
  }
  if (n.type === "sensor") {
    const b = n.part && blocks.find((b) => b.uid === n.part);
    return b
      ? parts[b.id].name + " #" + b.m.key
      : sensors[n.sensor].cap
        ? "Choose part"
        : "Machine";
  }
  if (n.type === "output")
    return n.outputs.length + " part" + (n.outputs.length === 1 ? "" : "s");
  if (n.type === "curve") return n.points.length + " points";
  if (n.type === "constant") return num(n.value);
  if (n.type === "gain") return "× " + num(n.gain) + " + " + num(n.bias);
  return operations[n.type].inputs.join(" · ");
}
export function choice(host, text, options, value, change) {
  const row = el(host, "label", "sgLabel", text),
    select = el(row, "select");
  if (!options.some(([k]) => k === value))
    select.add(new Option("Choose…", ""));
  for (const [k, v] of options) select.add(new Option(v, k));
  select.value = value ?? "";
  select.onchange = () => {
    if (select.value) change(select.value);
  };
  return select;
}
export function numeric(host, label, value, change) {
  const row = el(host, "label", "sgLabel", label),
    input = el(row, "input");
  input.type = "number";
  input.step = "any";
  input.value = value;
  input.onchange = () => {
    if (!Number.isFinite(input.valueAsNumber)) {
      input.value = value;
      return;
    }
    change(input.valueAsNumber);
  };
  return input;
}
// Use seat-relative positions rather than a numbered parts dropdown.
export function partPicker(host, blocks, n, choose) {
  const cap = sensors[n.sensor].cap;
  if (!cap) return;
  const seat = seatOf(blocks);
  const set = blocks
    .filter((b) => parts[b.id][cap])
    .map((b) => ({ b, ...relativeToSeat(b, seat) }));
  if (!set.length) {
    el(host, "p", "sgError", "No compatible part fitted.");
    return;
  }
  el(host, "small", "", "Part location · Front ↑");
  const map = el(host, "div", "sgMap");
  const extent = (key) => Math.max(0.1, ...set.map((p) => Math.abs(p[key])));
  const w = extent("left"),
    h = extent("front");
  const used = [];
  for (const p of set) {
    let x = Math.round(50 - (38 * p.left) / w),
      y = Math.round(50 - (37 * p.front) / h);
    const cx = x,
      cy = y;
    for (
      let i = 1;
      i < 200 &&
      used.some(([a, b]) => Math.abs(a - x) < 14 && Math.abs(b - y) < 17);
      i++
    ) {
      x = 9 + ((cx + 17 * i) % 82);
      y = 10 + ((cy + 19 * Math.floor(i / 5)) % 80);
    }
    used.push([x, y]);
    const b = button(map, "#" + p.b.m.key, () => choose(p.b));
    b.title = parts[p.b.id].name + " #" + p.b.m.key;
    b.style.left = x + "%";
    b.style.top = y + "%";
    b.classList.toggle("isPicked", !!n.part && n.part === p.b.uid);
  }
}

export function path(points) {
  return points.map(([x, y], i) => (i ? "L" : "M") + x + "," + y).join(" ");
}
export function chart(host, n, checkpoint, changed) {
  const box = el(host, "div", "sgCurve");
  box.innerHTML =
    '<svg viewBox="0 0 260 128"><path class="sgGrid" d="M12 12H248M12 64H248M12 116H248M12 12V116M130 12V116M248 12V116"/><path class="sgLine"/><g></g><circle class="sgDot" r="4" cx="-20"/></svg>';
  const svg = box.firstChild,
    pts = n.points;
  const x0 = pts[0][0],
    dx = pts.at(-1)[0] - x0 || 1;
  const y0 = Math.min(0, ...pts.map((p) => p[1])),
    dy = Math.max(1, ...pts.map((p) => p[1])) - y0;
  const xy = ([x, y]) => [
    12 + (236 * (x - x0)) / dx,
    116 - (104 * (y - y0)) / dy,
  ];
  const rows = el(host, "div", "sgRows");
  function draw() {
    svg.querySelector(".sgLine").setAttribute("d", path(pts.map(xy)));
    svg.querySelector("g").innerHTML = pts
      .map((p, i) => {
        const [x, y] = xy(p);
        return (
          '<circle data-index="' + i + '" r="6" cx="' + x + '" cy="' + y + '"/>'
        );
      })
      .join("");
  }
  draw();
  let grip;
  svg.onpointerdown = (e) => {
    if (!e.target.hasAttribute("data-index")) return;
    grip = { i: +e.target.dataset.index };
    svg.setPointerCapture(e.pointerId);
  };
  svg.onpointermove = (e) => {
    if (!grip) return;
    if (!grip.saved) {
      checkpoint();
      grip.saved = true;
    }
    const { i } = grip,
      p = pts[i],
      rect = svg.getBoundingClientRect();
    const x =
      x0 + (dx * (((e.clientX - rect.left) * 260) / rect.width - 12)) / 236;
    const y =
      y0 + (dy * (116 - ((e.clientY - rect.top) * 128) / rect.height)) / 104;
    if (i > 0 && i < pts.length - 1)
      p[0] = Math.max(
        pts[i - 1][0] + 0.001,
        Math.min(pts[i + 1][0] - 0.001, +x.toFixed(3)),
      );
    p[1] = +Math.max(y0, Math.min(y0 + dy, y)).toFixed(3);
    rows.children[i]
      .querySelectorAll("input")
      .forEach((el, k) => (el.value = p[k]));
    draw();
  };
  svg.onlostpointercapture = () => {
    const saved = grip?.saved;
    grip = null;
    if (saved) changed();
  };
  pts.forEach((p, i) => {
    const row = el(rows, "div");
    for (const k of [0, 1]) {
      const input = numeric(row, k ? "Y" : "X", p[k], (v) => {
        if (
          !k &&
          ((i && v <= pts[i - 1][0]) ||
            (i + 1 < pts.length && v >= pts[i + 1][0]))
        ) {
          input.value = p[k];
          return;
        }
        checkpoint();
        p[k] = v;
        changed();
      });
      input.setAttribute("aria-label", (k ? "Y" : "X") + " " + (i + 1));
    }
    button(row, "×", () => {
      checkpoint();
      pts.splice(i, 1);
      changed();
    }).disabled = pts.length <= 2;
  });
  button(host, "+ Add point", () => {
    checkpoint();
    const [x, y] = pts.at(-1);
    pts.push([x + dx / (pts.length - 1), y]);
    changed();
  });
  return (x, y) => {
    const [cx, cy] = xy([Math.min(x0 + dx, Math.max(x0, x)), y]);
    const dot = svg.querySelector(".sgDot");
    dot.setAttribute("cx", cx);
    dot.setAttribute("cy", cy);
  };
}
