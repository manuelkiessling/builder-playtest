import * as T from "three";
import { group, box, tube } from "./art.js";

const standard = {
  paint: 0xff722c,
  metal: 0xaac6cd,
  gray: 0x304450,
  ink: 0x13232b,
};
const rim = new T.TorusGeometry(0.056, 0.008, 8, 28);
const rubber = new T.MeshStandardMaterial({ color: standard.ink });
const plate = new T.PlaneGeometry(0.176, 0.038);

export function disposeHardware(parent) {
  for (const m of parent.children) {
    const tag = m.getObjectByName("tag");
    tag.material.map.dispose();
    tag.material.dispose();
  }
  parent.clear();
}
function nameplate(mount, c, keyLabel) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext("2d");
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const tag = new T.Mesh(plate, new T.MeshBasicMaterial({ map }));
  tag.name = "tag";
  tag.rotation.y = Math.PI;
  tag.position.set(0, -0.091, -0.019);
  mount.add(tag);
  let previous;
  return (v) => {
    const value =
      c.type === "stages"
        ? Math.round(3 * v.y)
        : c.type === "toggle"
          ? v.y
            ? "EIN"
            : "AUS"
          : (c.type === "stick" ? Math.round(v.x * 100) + " / " : "") +
            Math.round(v.y * 100) +
            "%";
    if (previous === value) return;
    previous = value;
    ctx.fillStyle = "#0a1c24";
    ctx.fillRect(0, 0, 512, 112);
    ctx.fillStyle = "#f7f6ec";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText(c.name, 18, 47, 476);
    ctx.fillStyle = "#ffc776";
    ctx.font = "bold 42px sans-serif";
    ctx.fillText(c.keys.filter(Boolean).map(keyLabel).join(" "), 18, 99, 235);
    ctx.fillStyle = "#64ffda";
    ctx.textAlign = "right";
    ctx.fillText(String(value), 494, 99, 236);
    ctx.textAlign = "left";
    map.needsUpdate = true;
  };
}
export function hardware(
  parent,
  board,
  ctrl,
  keyLabel,
  { paint, metal, gray, ink } = standard,
) {
  disposeHardware(parent);
  const widgets = board.map((c) => {
    const mount = group(parent, (1.5 - (c.slot % 4)) * 0.196, 0.545, 0.67);
    mount.rotation.x = 0.55;
    box(mount, ink, 0, -0.025, 0.01, 0.198, 0.238, 0.03, 0.008);
    box(mount, gray, 0, -0.014, 0, 0.191, 0.207, 0.028, 0.009);
    box(mount, ink, 0, -0.145, 0.05, 0.058, 0.17, 0.04);
    for (let x of [-0.082, 0.082])
      tube(mount, metal, x, 0.074, -0.015, 0.005, 0.006, 0.005, 6).rotation.x =
        Math.PI / 2;
    const name = nameplate(mount, c, keyLabel);
    const head = group(mount, 0, 0, -0.022);
    switch (c.type) {
      case "wheel": {
        head.add(new T.Mesh(rim, rubber));
        for (let i = 0; i < 3; i++) {
          const spoke = group(head);
          spoke.rotation.z = i * 2.094;
          box(spoke, i === 0 ? paint : metal, 0, 0.03, 0, 0.013, 0.055, 0.009);
        }
        tube(head, gray, 0, 0, -0.006, 0.019, 0.018).rotation.x = Math.PI / 2;
        break;
      }
      case "stick":
        tube(head, metal, 0, 0, -0.035, 0.007, 0.084).rotation.x = Math.PI / 2;
        box(head, paint, 0, 0, -0.082, 0.04, 0.04, 0.038, 0.012);
        break;
      case "dial":
        tube(head, ink, 0, 0, -0.014, 0.051, 0.035).rotation.x = Math.PI / 2;
        box(head, paint, 0, 0.025, -0.033, 0.013, 0.035, 0.005);
        for (let i = -6; i <= 6; i++) {
          const tick = group(mount);
          tick.rotation.z = i * 0.35;
          box(tick, metal, 0, 0.062, -0.017, 0.003, 0.011, 0.003);
        }
        break;
      case "toggle":
        box(head, paint, 0, 0, -0.008, 0.05, 0.077, 0.034, 0.007);
        box(head, metal, 0, 0.021, -0.026, 0.03, 0.008, 0.004);
        break;
      default:
        box(mount, ink, 0, 0, -0.018, 0.034, 0.135, 0.009);
        for (let i = -3; i <= 3; i++)
          box(
            mount,
            metal,
            0.056,
            i * 0.018,
            -0.017,
            i % 3 ? 0.012 : 0.02,
            0.003,
            0.004,
          );
        box(head, paint, 0, 0, -0.022, 0.076, 0.026, 0.046, 0.006);
    }
    return { c, head, mount, name };
  });
  return (row) => {
    for (const { c, head, mount, name } of widgets) {
      mount.visible = Math.floor(c.slot / 4) === row;
      if (!mount.visible) continue;
      const v = ctrl.value(c);
      const { x, y } = v;
      name(v);
      if (c.type === "wheel") head.rotation.z = y * 1.95;
      if (c.type === "dial") head.rotation.z = y * 4.2 - 2.1;
      if (c.type === "lever") head.position.y = y * 0.053;
      if (c.type === "stages") head.position.y = y * 0.105 - 0.052;
      if (c.type === "toggle") head.rotation.x = y ? 0.42 : -0.42;
      if (c.type === "stick") {
        head.rotation.x = y * 0.6;
        head.rotation.y = x * 0.6;
      }
    }
  };
}
