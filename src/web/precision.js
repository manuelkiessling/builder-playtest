import {
  mechanisms,
  restingLoads,
  parameters,
  specFor,
  dimensions,
  dirs,
  guidePoints,
  branchKeys,
  framePart,
  kitDraft,
  kits,
  railStops,
  indexedJoint,
} from "../core/index.js";
import { parts } from "./labels.js";
import { issues } from "./mechanics.js";
import "./precision.css";
const units = {
  grip: "",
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
  grip: "Tire grip · μ",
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
  home,
  back,
  assemble,
  showKit,
  hover,
}) {
  const el = document.createElement("section");
  el.id = "precision";
  document.body.append(el);
  let pair = true;
  function render(blocks, index, cutaway, hand, scope, state) {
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
    const level =
      scope.detail != null ? "Part" : scope.branch != null ? "Branch" : "Build";
    el.dataset.level = level;
    if (level === "Build") add("strong", "Assembly", top);
    else
      button(top, "← " + (level === "Part" ? "Branch" : "Build"), back).id =
        "levelBack";
    button(top, cutaway ? "X   Show panels" : "X   Cutaway", toggle).id =
      "cutaway";
    if (level !== "Build") {
      const path = add("div", "");
      path.className = "path";
      button(path, "Build", home);
      const root = blocks.find((p) => p.m.key === scope.branch);
      add(
        "span",
        " / " +
          parts[root.id].name +
          " #" +
          root.m.key +
          (level === "Part" ? " / Detail" : ""),
        path,
      );
    }
    function offerKits(i) {
      if (!framePart(blocks[i])) return;
      const labels = {
        steering: "Steering axle",
        drive: "Powered axle",
        surfaces: "Wing pair",
        station: "Pilot seat",
      };
      let list;
      for (const name of Object.keys(kits)) {
        const d = kitDraft(state, i, name);
        if (d.error && d.error !== "stock") continue;
        if (!list) {
          add(
            "small",
            "Fit to " + parts[blocks[i].id].name + " #" + blocks[i].m.key,
          );
          list = add("div", "");
          list.className = "kitList";
        }
        const btn = button(list, labels[name], () => assemble(i, name));
        btn.dataset.kit = name;
        btn.title = d.cost
          .map((c, k) => c + " " + ["plates", "wires", "seals"][k])
          .join(" · ");
        add("span", d.error ? "Low stock" : kits[name].length + " pc   +", btn);
        btn.onmouseenter = btn.onfocus = () => showKit(i, name);
        btn.onmouseleave = btn.onblur = () => showKit();
      }
    }
    function item(row, p, i, label) {
      const btn = button(row, label, () => select(i));
      btn.dataset.pick = p.m.key;
      btn.onmouseenter = () => hover(i);
      btn.onmouseleave = () => hover();
      return btn;
    }
    if (!b) {
      if (holding && hand.anchor >= 0) {
        const target = blocks[hand.anchor];
        add(
          "small",
          parts[hand.selected].name +
            "  →  " +
            parts[target.id].name +
            " #" +
            target.m.key,
        );
        const points = guidePoints(blocks, hand, hand.anchor);
        if (!points.length)
          add(
            "em",
            "No matching socket. Rotate with R or pick another support.",
          );
        const mounts = add("div", "");
        mounts.className = "neighbors";
        for (const p of points) {
          const face = ["Front", "Left", "Rear", "Right", "Top", "Bottom"][
            p.face
          ];
          const btn = button(
            mounts,
            face + (p.inserted ? " · Insert" : ""),
            () => place(p),
          );
          btn.dataset.face = p.face;
          btn.onmouseenter = () => hover(null, p);
          btn.onmouseleave = () => hover();
        }
        button(el, "Change support", () => select(-1)).id = "reanchor";
        return;
      }
      if (holding)
        add(
          "p",
          "Choose a support for " +
            parts[hand.selected].name.toLowerCase() +
            " or drag to a lit socket.",
        );
      else if (level === "Build")
        offerKits(blocks.findIndex((o) => o.m.parent == null));
      add(
        "small",
        holding
          ? "Matching supports"
          : level === "Build"
            ? "Structure · " +
              blocks.length +
              (blocks.length === 1 ? " part" : " parts")
            : "Mounted parts",
      );
      const list = add("div", "");
      list.className = "partList";
      function tree(parent, depth = 0) {
        blocks.forEach((p, i) => {
          if ((p.m.parent ?? null) !== parent) return;
          const shown =
            (!cutaway || !parts[p.id].shell) &&
            (!scope.keys || scope.keys.has(p.m.key)) &&
            (!holding || guidePoints(blocks, hand, i).length);
          if (!shown) {
            tree(p.m.key, depth);
            return;
          }
          const children = blocks.filter((o) => o.m.parent === p.m.key);
          const row = add("div", "", list);
          row.className = "mountRow";
          const group =
            level === "Build" &&
            parent != null &&
            children.length &&
            !cutaway &&
            !holding;
          const keys = group ? branchKeys(blocks, p.m.key) : null;
          const members = group ? blocks.filter((o) => keys.has(o.m.key)) : [];
          const wheels = members.filter((o) => parts[o.id].ground);
          const name =
            group && wheels.length >= 2
              ? members.some((o) => parts[o.id].steer)
                ? "Steering axle"
                : members.some((o) => parts[o.id].torque)
                  ? "Powered axle"
                  : "Wheel set"
              : group && parts[p.id].shell
                ? "Body panels"
                : parts[p.id].name;
          const btn = item(row, p, i, name);
          if (group) {
            btn.onclick = () => focus(i, "branch");
            btn.title = "Open " + name.toLowerCase();
          }
          btn.style.paddingLeft = 0.45 + Math.min(depth, 5) * 0.49 + "rem";
          add(
            "span",
            group
              ? members.length + " pc"
              : "#" +
                  p.m.key +
                  (Math.abs(p.pos[0]) < 0.005
                    ? ""
                    : p.pos[0] > 0
                      ? " L"
                      : " R"),
            btn,
          );
          if (
            !holding &&
            children.length &&
            parent != null &&
            level === "Build"
          ) {
            const drill = button(row, "›", () => focus(i, "branch"));
            drill.title = "Open branch";
            drill.dataset.branch = p.m.key;
          }
          if (holding || level !== "Build" || parent == null || cutaway)
            tree(p.m.key, depth + 1);
        });
      }
      tree(null);
      if (!list.children.length)
        add(
          "em",
          "No clear mounts. Rotate with R or press C to return to the whole build.",
        );
      else if (!holding)
        add("p", "Double-click or F to zoom in. Esc steps back.");
      return;
    }
    const spec = specFor(b),
      node = rig.nodes[index],
      dims = dimensions(b);
    const h = add("div", "");
    h.className = "precisionBar";
    add("b", parts[b.id].name + "  #" + b.m.key, h);
    button(
      h,
      level === "Part"
        ? "← Back"
        : level === "Branch"
          ? "F  Detail"
          : "F  Branch",
      level === "Part" ? back : () => focus(index),
    );
    const parent = blocks.find((p) => p.m.key === b.m.parent);
    if (level === "Build") offerKits(index);
    const links = add("div", "");
    links.className = "neighbors";
    if (parent)
      button(links, "↑ " + parts[parent.id].name, () =>
        select(blocks.indexOf(parent)),
      );
    blocks.forEach((p, i) => {
      if (p.m.parent === b.m.key)
        button(links, "↓ " + parts[p.id].name + " #" + p.m.key, () =>
          select(i),
        );
    });
    if (parent?.pos[0] === 0 && b.pos[0] !== 0)
      button(links, "Mirror branch", () => mirror(index));
    button(links, "All", () => select(-1));
    add(
      "p",
      dims.map((v) => +v.toFixed(3)).join(" × ") +
        " m   ·   " +
        +spec.mass.toFixed(1) +
        " kg",
    );
    if (node.issue || node.blocked)
      add("em", node.blocked ? "Clear this port" : issues[node.issue]);
    if (node.links.length && level === "Part")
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
    function control(
      k,
      label,
      range,
      value,
      send,
      unit = units[k] ?? "m",
      stops,
    ) {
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
        (out.textContent = stops
          ? +stops[+input.value].toFixed(4) + " m"
          : k === "finish"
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
    const entries = Object.entries(parameters(b));
    const primary = spec.area
      ? "incidence"
      : spec.shell
        ? "finish"
        : spec.power
          ? "power"
          : entries[0]?.[0];
    for (const [k, range] of entries) {
      if (level !== "Part" && k !== primary) continue;
      control(
        k,
        titles[k] ?? k[0].toUpperCase() + k.slice(1),
        range,
        spec.param[k],
        (v) => ({ [k]: v }),
      );
    }
    if (
      level !== "Part" &&
      (entries.length > 1 || (parent && !indexedJoint(parent, b)))
    ) {
      const more = button(el, "All adjustments   ›", () =>
        focus(index, "part"),
      );
      more.id = "adjust";
    } else if (parent && !indexedJoint(parent, b)) {
      add("small", "Mount rail");
      dirs[b.m.face].forEach((n, i) => {
        if (n) return;
        const stops = railStops(parent, b, i),
          value = stops.findIndex(
            (v) => Math.abs(v - (b.m.slide?.[i] ?? 0)) < 1e-5,
          );
        control(
          "offset" + i,
          ["Left", "Up", "Forward"][i],
          [0, stops.length - 1, 1],
          value,
          (v) => {
            const slide = [...(b.m.slide ?? [0, 0, 0])];
            slide[i] = stops[v];
            return { slide };
          },
          "m",
          stops,
        );
      });
      if (b.m.slide?.some(Boolean))
        button(el, "Center on mount", () =>
          tune(index, { slide: [0, 0, 0] }, pair),
        );
    } else if (parent)
      add("small", spec.flap ? "Hinge aligned" : "Axis aligned");
    el.scrollTop = prev === String(index) ? scroll : 0;
  }
  return render;
}
