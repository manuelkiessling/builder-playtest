import { interruptedStart, beginStart, clearStart } from "./recovery.js";
import { compactDisplay } from "./quality.js";
import { skinsFor } from "../three/index.js";
import { load, persist } from "./storage.js";
const labels = { bay: "Bucht", yard: "Werft" };
const query = new URL(location.href);
export const compact = compactDisplay(
  navigator,
  screen,
  query.searchParams.get("quality"),
);
const skins = skinsFor(compact);
document.documentElement.dataset.quality = compact ? "lite" : "full";
const available = Object.keys(skins);
let key =
  [query.searchParams.get("skin"), load("werkfeld.skin")].find((k) =>
    available.includes(k),
  ) ?? "bay";
export const recovered = compact && key === "yard" && interruptedStart();
if (compact) {
  clearStart();
  window.addEventListener("pagehide", clearStart);
  if (recovered) {
    key = "bay";
    query.searchParams.set("skin", "bay");
    history.replaceState(null, "", query);
  }
}
let starting = false;
function markStart(name) {
  if (!compact || name !== "yard") return;
  beginStart();
  starting = true;
}
markStart(key);
export function framePresented() {
  if (!starting) return;
  starting = false;
  requestAnimationFrame(clearStart);
}
export let skin = skins[key];
const next = () => available[(available.indexOf(key) + 1) % available.length];
function refresh() {
  document.documentElement.dataset.skin = key;
  document.title = "Werkfeld · " + labels[key];
  document.querySelectorAll(".skin").forEach((button) => {
    const name = labels[next()];
    button.title = "Skin wechseln · " + name;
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
