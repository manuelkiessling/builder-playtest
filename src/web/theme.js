import { graphicsProfile } from "./graphics.js";
import { interruptedStart, beginStart, clearStart } from "./recovery.js";
import { skins } from "../three/index.js";
import { load, persist } from "./storage.js";
const labels = { bay: "Bay", yard: "Shipyard" };
const query = new URL(location.href);
export const retry = query.searchParams.get("retry") === "270";
if (retry) {
  query.searchParams.delete("retry");
  history.replaceState(null, "", query);
}
const available = Object.keys(skins);
let key =
  [query.searchParams.get("skin"), load("werkfeld.skin")].find((k) =>
    available.includes(k),
  ) ?? "bay";
export const interrupted = key === "yard" && interruptedStart();
window.addEventListener("pagehide", clearStart);
export let graphics;
export function measureGraphics() {
  graphics = graphicsProfile(retry);
}
let starting = false,
  revealing = false;
function markStart(name) {
  if (name !== "yard") return;
  beginStart();
  starting = true;
}
document.documentElement.dataset.skin = key;
markStart(key);
export function framePresented() {
  const root = document.documentElement;
  if (!starting && !root.hasAttribute("data-starting")) return;
  if (revealing) return;
  revealing = true;
  // Wait for the first rendered frame to reach the compositor before
  // removing the cover. The asset download completing isn't sufficient.
  requestAnimationFrame(() => {
    root.removeAttribute("data-starting");
    document.getElementById("loading")?.remove();
    if (starting) clearStart();
    starting = false;
    revealing = false;
  });
}
export let skin = skins[key];
const next = () => available[(available.indexOf(key) + 1) % available.length];
function refresh() {
  document.documentElement.dataset.skin = key;
  document.title = "Werkfeld · " + labels[key];
  document.querySelectorAll(".skin").forEach((button) => {
    const name = labels[next()];
    button.title = "Switch skin · " + name;
    button.setAttribute("aria-label", button.title);
    button.innerHTML =
      (key === "bay"
        ? '<svg viewBox="0 0 24 24"><path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10Z"/></svg>'
        : '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><path d="M12 1v3m0 16v3M1 12h3m16 0h3M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2"/></svg>') +
      "<span>" +
      name +
      "</span>";
  });
}
export function bindSwitch(button, redraw) {
  refresh();
  button.onclick = async () => {
    const target = next();
    if (skins[target].prepare) {
      button.disabled = true;
      button.textContent = "…";
      await skins[target].prepare(
        (p) => (button.textContent = Math.floor(100 * p) + " %"),
        graphics.textures,
      );
      button.disabled = false;
      if (!button.isConnected || !button.getClientRects().length) {
        refresh();
        return;
      }
    }
    markStart(target);
    key = target;
    skin = skins[key];
    persist("werkfeld.skin", key);
    if (query.searchParams.has("skin")) {
      query.searchParams.set("skin", key);
      history.replaceState(null, "", query);
    }
    refresh();
    redraw();
    button.blur();
  };
}
