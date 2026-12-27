import { textureProbe } from "../three/index.js";
import { mobileDisplay } from "./resolution.js";
import { load, persist } from "./storage.js";

const key = "werkfeld.textures";
const labels = {
  auto: "Automatisch",
  full: "Hoch",
  compact: "Speichersparend",
};
export function chooseTextures({
  mode,
  ram,
  mobile,
  maxSize,
  uploadMs,
  retry,
}) {
  if (retry || maxSize < 2048) return "compact";
  if (mode === "full" || mode === "compact") return mode;
  // deviceMemory is rounded, capped system RAM. WebKit usually omits it.
  if ((ram > 0 && ram <= 4) || (!ram && mobile)) return "compact";
  if (uploadMs === null || uploadMs > 25 || maxSize <= 4096) return "compact";
  return "full";
}
export function graphicsProfile(retry) {
  const canvas = document.createElement("canvas");
  const probe = textureProbe(canvas);
  const saved = load(key);
  const mode = Object.hasOwn(labels, saved) ? saved : "auto";
  const ram = navigator.deviceMemory;
  const textures = chooseTextures({
    mode,
    ram,
    mobile: mobileDisplay(navigator, screen),
    retry,
    ...probe,
  });
  document.documentElement.dataset.textures = textures;
  return { canvas, mode, textures, ram, ...probe };
}

export function textureSettings(modal, profile) {
  const { ram, uploadMs, maxSize, textures, mode } = profile;
  const memory = ram ? ram + " GB gemeldet" : "keine RAM-Angabe";
  const speed =
    uploadMs === null
      ? "nicht messbar"
      : uploadMs.toLocaleString("de-DE", { maximumFractionDigits: 1 }) + " ms";
  modal(
    "Texturen der Werft",
    `<p>Aktiv · <b>${labels[textures]}</b></p>
    <p>${memory} · WebGL bis ${maxSize} px<br>Texturtest mit 1 MiB · ${speed}</p>
    <p>Die Auswahl lädt die Werkbank neu. Dein Bauplan bleibt erhalten. Modelle, Licht und Effekte bleiben gleich.</p>`,
    Object.entries(labels).map(([id, label]) => [
      label + (mode === id ? " ✓" : ""),
      () => {
        persist(key, id);
        location.reload();
      },
    ]),
  );
}
