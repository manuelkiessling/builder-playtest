import { clamp, keyLabel, types } from "./cockpit.js";

let seq = 0;
export function face(type) {
  const id = "met" + ++seq;
  const metal = "url(#" + id + ")";
  const ticks = Array.from(
    { length: 25 },
    (_, i) =>
      '<path transform="rotate(' +
      (i * 10 - 120) +
      ' 50 50)" d="M50 4v' +
      (i % 3 ? 4 : 8) +
      '" stroke="' +
      (i > 20 ? "#ff8148" : "#a2b9bc") +
      '" stroke-width="2"/>',
  ).join("");
  const rail =
    '<rect x="36" y="6" width="28" height="88" rx="8" fill="#09161d" stroke="#617480"/><rect x="46" y="10" width="8" height="80" rx="4" fill="#02090e"/>';
  const grip =
    '<g class="hand"><rect x="25" y="41" width="50" height="21" rx="6" fill="#08141e"/><rect x="25" y="39" width="50" height="20" rx="6" fill="#ff7236"/><path d="M32 43h36" stroke="#ffc28e" stroke-width="3"/><path d="M33 53h34" stroke="#ab431b" stroke-width="3"/></g>';
  const face = {
    lever:
      rail +
      Array.from(
        { length: 11 },
        (_, i) =>
          '<path d="M' +
          (i % 5 ? 21 : 15) +
          " " +
          (10 + i * 8) +
          'H31" stroke="#9fb4be" stroke-width="2"/>',
      ).join("") +
      '<path d="M77 12h10M82 7v10M77 88h10" stroke="white" stroke-width="3"/>' +
      grip,
    stages:
      rail +
      [0, 1, 2, 3]
        .map(
          (i) =>
            '<text x="12" y="' +
            (94 - i * 26) +
            '" fill="white" font-size="14">' +
            i +
            '</text><circle cx="84" cy="' +
            (89 - i * 26) +
            '" r="4" fill="#779199"/>',
        )
        .join("") +
      grip,
    wheel:
      '<g class="hand"><circle cx="50" cy="51" r="40" fill="#0c1a21" stroke="#071015" stroke-width="10"/><path d="M46 86L40 61L11 46V37L50 43L89 37V46L60 61L54 86Z" fill="' +
      metal +
      '"/><circle cx="50" cy="50" r="40" fill="none" stroke="#516475" stroke-width="10"/><circle cx="50" cy="51" r="40" fill="none" stroke="#273845" stroke-width="7"/><path d="M50 4v14" stroke="#ff7535" stroke-width="7"/><circle cx="50" cy="50" r="15" stroke="#0a1823" stroke-width="3" fill="' +
      metal +
      '"/><circle cx="50" cy="50" r="9" fill="#ff7638"/></g>',
    dial:
      ticks +
      '<circle cx="50" cy="50" r="35" fill="' +
      metal +
      '"/><circle cx="50" cy="50" r="29" fill="#253945"/><g class="hand"><rect x="46" y="16" width="8" height="29" rx="4" fill="#ff7638"/></g>',
    toggle:
      '<rect x="25" y="6" rx="9" width="50" height="88" fill="#081318" stroke="#526778" stroke-width="2"/><rect x="42" y="12" width="16" height="5" rx="2" fill="currentColor"/><circle cx="50" cy="50" r="15" fill="' +
      metal +
      '"/><g class="hand"><path d="M50 50V25" stroke="#adbfca" stroke-width="11"/><circle cx="50" cy="28" r="13" fill="#ff692e" stroke="#0c1b22" stroke-width="2"/><path d="M43 23Q50 17 56 23" stroke="#ffbc85" fill="none" stroke-width="3"/></g>',
    stick:
      '<circle cx="50" cy="50" r="44" fill="#0a171e" stroke="#526878" stroke-width="2"/><path d="M50 6V94M6 50H94" stroke="#4a6672" stroke-width="2"/><circle cx="50" cy="50" r="30" fill="none" stroke="#49606d" stroke-dasharray="3 5"/><g class="hand"><circle cx="50" cy="50" r="17" fill="' +
      metal +
      '"/><circle cx="50" cy="50" r="13" fill="#ff7533"/><circle cx="50" cy="50" r="8" fill="#b74d24"/></g>',
  };
  return (
    '<svg viewBox="0 0 100 100" class="instrument"><defs><linearGradient id="' +
    id +
    '" x2=".35" y2="1"><stop stop-color="#f8ffff"/><stop offset=".45" stop-color="#92a5b0"/><stop offset="1" stop-color="#485561"/></linearGradient></defs>' +
    face[type] +
    "</svg>"
  );
}

export function paint(el, c, v) {
  const { x, y } = v;
  const on = Math.abs(y) + Math.abs(x) > 0.001;
  const hand = el.querySelector(".hand");
  hand.setAttribute(
    "transform",
    c.type === "stick"
      ? "translate(" + x * 28 + " " + -y * 28 + ")"
      : c.type === "stages"
        ? "translate(0 " + (39 - y * 78) + ")"
        : c.type === "lever"
          ? "translate(0 " + -y * 38 + ")"
          : "rotate(" +
            (c.type === "toggle"
              ? 180 - 180 * y
              : c.type === "dial"
                ? 240 * y - 120
                : 110 * y) +
            " 50 50)",
  );
  el.classList.toggle("on", on);
  el.querySelector("output").textContent =
    c.type === "toggle"
      ? on
        ? "EIN"
        : "AUS"
      : c.type === "stages"
        ? Math.round(y * 3)
        : (c.type === "stick" ? Math.round(x * 100) + " / " : "") +
          Math.round(y * 100) +
          " %";
}
export function tile(c) {
  const el = document.createElement("div");
  el.className = "pod";
  el.innerHTML =
    '<div class="podName"></div>' +
    face(c.type) +
    '<output></output><div class="cap"></div>';
  el.querySelector(".podName").textContent = c.name;
  el.querySelector(".cap").textContent =
    c.keys.filter(Boolean).map(keyLabel).join(" · ") || "Touch";
  el.title = c.name + " · " + types[c.type].label;
  paint(el, c, { x: 0, y: 0 });
  return el;
}
export function writeValue(c, v, x, y) {
  x = clamp(x);
  y = clamp(y);
  if (c.type === "lever") v.y = clamp(y * 1.25);
  if (c.type === "stick") {
    v.y = clamp(y * 1.65);
    v.x = clamp(x * 1.65);
  }
  if (c.type === "wheel") v.y = x;
  if (c.type === "dial")
    v.y = clamp(((Math.atan2(x, y) * 180) / Math.PI + 120) / 240, 0, 1);
  if (c.type === "stages")
    v.y = Math.round(clamp((y * 1.25 + 1) / 2, 0, 1) * 3) / 3;
}
export function attach(el, c, v) {
  let pointer;
  function write(e) {
    const r = el.querySelector("svg").getBoundingClientRect();
    const size = Math.min(r.height, r.width);
    writeValue(
      c,
      v,
      (2 * (e.clientX - r.left - r.width / 2)) / size,
      (-2 * (e.clientY - r.top - r.height / 2)) / size,
    );
  }
  el.onpointerdown = (e) => {
    if (pointer !== undefined || e.button !== 0) return;
    e.preventDefault();
    pointer = e.pointerId;
    el.setPointerCapture(pointer);
    v.grip = true;
    if (c.type === "toggle") v.y = c.mode === "stay" ? 1 - v.y : 1;
    else write(e);
  };
  el.onpointermove = (e) => {
    if (pointer === e.pointerId) write(e);
  };
  el.onpointercancel =
    el.onlostpointercapture =
    el.onpointerup =
      (e) => {
        if (pointer !== e.pointerId) return;
        v.grip = false;
        pointer = undefined;
        if (c.type === "toggle" && c.mode === "spring") v.y = 0;
      };
}
export function mountPanel(parent, board, ctrl, row) {
  parent.replaceChildren();
  const nodes = board.map((c) => {
    let el = tile(c);
    el.style.gridArea =
      1 + Math.floor(c.slot / 4) - row + " / " + (1 + (c.slot % 4));
    attach(el, c, ctrl.values.get(c));
    parent.append(el);
    return [el, c];
  });
  return () => {
    for (let [el, c] of nodes) paint(el, c, ctrl.values.get(c));
  };
}
