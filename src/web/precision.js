import {
  mechanisms,
  restingLoads,
  parameters,
  specFor,
  dimensions,
  dirs,
  sockets,
  mountDraft,
} from "../core/index.js";
import { parts } from "./labels.js";
import { issues } from "./mechanics.js";
import "./precision.css";
const units = {
  torque: "N·m",
  brake: "N·m",
  spring: "N/m",
  damping: "N·s/m",
  power: "kW",
  force: "N",
  incidence: "°",
  steer: "°",
  flap: "°",
  finalDrive: "×",
  rake: "",
  slope: "",
  finish: "",
};
const titles = {
  finish: "Finish",
  width: "Width",
  height: "Height",
  depth: "Length",
  steer: "Steering lock",
  flap: "Deflection",
  spring: "Spring rate",
  finalDrive: "Final drive",
  rake: "Taper",
  inset: "Recess",
  slope: "Nose drop",
  force: "Thrust",
};
export function precisionPanel({
  select,
  tune,
  preview,
  place,
  mirror,
  focus,
  toggle,
}) {
  const el = document.createElement("section");
  el.id = "precision";
  document.body.append(el);
  let pair = true;
  function render(blocks, index, cutaway, hand) {
    const holding = hand.selected >= 0;
    const b = blocks[index],
      rig = mechanisms(blocks);
    const prev = el.dataset.key;
    el.dataset.key = index;
    const scroll = el.scrollTop;
    el.replaceChildren();
    function add(tag, content, parent = el) {
      const node = document.createElement(tag);
      node.textContent = content;
      parent.append(node);
      return node;
    }
    function button(parent, title, fn) {
      const btn = add("button", title, parent);
      btn.onclick = fn;
      return btn;
    }
    const top = add("div", "");
    top.className = "precisionBar";
    add("strong", "Precision", top);
    button(top, cutaway ? "X   Show panels" : "X   Cutaway", toggle).id =
      "cutaway";
    if (!b) {
      add(
        "p",
        holding
          ? "Choose a mounting point. Rotate with R."
          : "Pick a part or follow the mounts below. F zooms in. C fits the build.",
      );
      if (holding && hand.anchor >= 0) {
        const target = blocks[hand.anchor];
        add("b", parts[target.id].name + " #" + target.m.key);
        add("p", "Attach " + parts[hand.selected].name + " on a face");
        const faces = ["Forward", "Left", "Rear", "Right", "Top", "Bottom"];
        const mounts = add("div", "");
        mounts.className = "neighbors";
        for (const p of sockets(blocks, hand.moving, hand)) {
          const { error, inserted } = mountDraft(
            blocks,
            hand.selected,
            hand.dir,
            p,
            hand.moving,
            hand.params,
          );
          const btn = button(
            mounts,
            faces[p.face] + (inserted ? " · Insert" : ""),
            () => place(p),
          );
          btn.disabled = !!error;
          btn.dataset.face = p.face;
        }
        return;
      }
      const list = add("div", "");
      list.className = "partList";
      function tree(parent, depth = 0) {
        blocks.forEach((p, i) => {
          if ((p.m.parent ?? null) !== parent) return;
          if (cutaway && parts[p.id].shell) {
            tree(p.m.key, depth);
            return;
          }
          const btn = button(list, parts[p.id].name, () => select(i));
          btn.dataset.pick = p.m.key;
          btn.style.paddingLeft = 0.45 + Math.min(depth, 6) * 0.54 + "rem";
          btn.title = depth ? "Attached to #" + p.m.parent : "Root mount";
          add(
            "small",
            "#" +
              p.m.key +
              "   " +
              (p.pos[0] > 0.005 ? "L" : p.pos[0] < -0.005 ? "R" : "·"),
            btn,
          );
          tree(p.m.key, depth + 1);
        });
      }
      tree(null);
      return;
    }
    const spec = specFor(b),
      node = rig.nodes[index],
      dims = dimensions(b);
    const h = add("div", "");
    h.className = "precisionBar";
    add("b", parts[b.id].name + "  #" + b.m.key, h);
    button(h, "F  Focus", () => focus(index));
    add(
      "p",
      dims.map((v) => +v.toFixed(3)).join(" × ") +
        " m   ·   " +
        +spec.mass.toFixed(1) +
        " kg",
    );
    if (node.issue || node.blocked)
      add("em", node.blocked ? "Clear this port" : issues[node.issue]);
    if (node.links.length)
      add(
        "p",
        "Shaft  ↔  " +
          node.links
            .map((j) => parts[blocks[j].id].name + " #" + blocks[j].m.key)
            .join("  ·  "),
      );
    if (spec.ground || node.wheel != null) {
      const wheel = spec.ground ? node : rig.nodes[node.wheel],
        load = restingLoads(blocks, rig)[wheel.i],
        spring = rig.nodes[wheel.strut]?.spec;
      add(
        "p",
        "At rest · " +
          Math.round(load.normal) +
          " N" +
          (spring
            ? " · " +
              Math.round((100 * load.compression) / spring.travel) +
              "% travel"
            : ""),
      );
      if (load.normal < 1) add("em", "Wheel clear of ground");
      else if (spring && load.compression >= spring.travel)
        add("em", "Spring bottomed out");
    }
    if (spec.shell)
      add("p", "Total drag area · " + rig.drag[2].toFixed(2) + " m² forward");
    if (spec.area)
      add(
        "p",
        spec.area.toFixed(2) +
          " m²   ·   " +
          (node.hinge == null ? "Fixed surface" : "Hinged surface"),
      );
    if (spec.ratios) add("p", spec.ratios.map((n) => n.toFixed(2)).join(" / "));
    const parent = blocks.find((p) => p.m.key === b.m.parent);
    if (
      blocks.some(
        (p) =>
          p !== b &&
          p.id === b.id &&
          Math.abs(p.pos[0] + b.pos[0]) < 1e-5 &&
          p.pos[1] === b.pos[1] &&
          p.pos[2] === b.pos[2],
      )
    ) {
      const label = add("label", "Tune opposite side");
      const check = add("input", "", label);
      check.type = "checkbox";
      check.checked = pair;
      check.onchange = () => (pair = check.checked);
    }
    function control(k, label, range, value, send, unit = units[k] ?? "m") {
      const row = add("div", "");
      row.className = "param";
      const caption = add("label", label, row);
      const input = add("input", "", row),
        out = add("output", "", caption);
      const [min, max, step] = range;
      Object.assign(input, {
        type: "range",
        id: "tune-" + k,
        min,
        max,
        step,
        value,
      });
      caption.htmlFor = input.id;
      const feedback = add("em", "", row);
      const show = () =>
        (out.textContent =
          k === "finish"
            ? ["Paint", "Glass", "Trim"][+input.value]
            : input.value + " " + unit);
      show();
      input.oninput = () => {
        show();
        feedback.textContent = preview(index, send(+input.value), pair) ?? "";
      };
      input.onchange = () => {
        if (tune(index, send(+input.value), pair)) {
          input.value = value;
          show();
          feedback.textContent = "";
        }
      };
      input.onpointercancel = () => {
        input.value = value;
        input.oninput();
      };
    }
    for (const [k, range] of Object.entries(parameters(b)))
      control(
        k,
        titles[k] ?? k[0].toUpperCase() + k.slice(1),
        range,
        spec.param[k],
        (v) => ({ [k]: v }),
      );
    if (parent) {
      add("small", "Mount offset");
      dirs[b.m.face].forEach((n, i) => {
        if (n) return;
        const span =
          (Math.ceil((dims[i] + dimensions(parent)[i]) * 50 - 1e-6) - 1) / 100;
        control(
          "offset" + i,
          ["Left", "Up", "Forward"][i],
          [-span, span, 0.01],
          b.m.slide?.[i] ?? 0,
          (v) => {
            const slide = [...b.m.slide];
            slide[i] = v;
            return { slide };
          },
        );
      });
      if (parent.pos[0] === 0 && b.pos[0] !== 0)
        button(el, "Mirror branch", () => mirror(index));
    }
    add("small", "Mounts");
    const row = add("div", "");
    row.className = "neighbors";
    button(row, "All", () => select(-1));
    blocks.forEach((p, i) => {
      if (p === parent || p.m.parent === b.m.key)
        button(
          row,
          (p === parent ? "↑ " : "↓ ") + parts[p.id].name + " #" + p.m.key,
          () => select(i),
        );
    });
    el.scrollTop = prev === String(index) ? scroll : 0;
  }
  return render;
}
