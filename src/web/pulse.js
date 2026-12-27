import { pulse } from "../core/index.js";
import { keyLabel } from "./labels.js";

export function pulsePanel(blocks, getBoard) {
  const results = new Map();
  return (host, control) => {
    const keys = control.keys.filter(Boolean);
    if (!keys.length) return;
    const box = document.createElement("section");
    box.className = "pulseBox";
    box.innerHTML =
      '<small>03 · Vergleich aus dem Stand</small><p>Taste für 1 s simulieren. Stärke ändern und denselben Test wiederholen.</p><div class="pulses"></div><div class="result" aria-live="polite"></div>';
    const result = box.querySelector(".result");
    for (const key of keys) {
      const button = document.createElement("button");
      button.textContent = "1 s · " + keyLabel(key);
      button.dataset.pulse = key;
      button.onclick = () => {
        const frame = pulse(blocks, getBoard(), [key]);
        const angle = Math.round((frame.turn * 180) / Math.PI);
        const summary = [
          (frame.speed * 3.6).toFixed(1) + " km/h",
          (angle < 0 ? "R " : angle > 0 ? "L " : "") + Math.abs(angle) + "°",
          frame.motion.y.toFixed(1) + " m",
        ].join("  ·  ");
        const previous = results.get(key);
        results.set(key, summary);
        result.replaceChildren();
        for (const [text, values] of [
          ["Jetzt", summary],
          ["Zuvor", previous],
        ]) {
          if (!values) continue;
          const row = document.createElement("div");
          row.textContent = keyLabel(key) + " · " + text + "   " + values;
          result.append(row);
        }
        result.scrollIntoView({ block: "nearest" });
      };
      box.querySelector(".pulses").append(button);
    }
    host.append(box);
  };
}
