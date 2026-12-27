import { pulse, parts } from "../core/index.js";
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
    const actuators = new Set(
      blocks
        .filter((b) => parts[b.id].torque || parts[b.id].force)
        .map((b) => b.uid),
    );
    const throttle = getBoard().find(
      (c) => c.type === "lever" && c.outputs.some((o) => actuators.has(o.to)),
    )?.keys[0];
    const flight = blocks.some((b) => parts[b.id].area);
    const seconds =
      throttle &&
      ["wheel", "stick"].includes(control.type) &&
      !keys.includes(throttle)
        ? flight
          ? 6
          : 2
        : 0;
    if (seconds) {
      box.querySelector("small").textContent = "03 · Vergleich in Bewegung";
      box.querySelector("p").textContent =
        seconds +
        " s mit " +
        keyLabel(throttle) +
        " beschleunigen, dann 1 s gleichzeitig steuern.";
    }
    for (const key of keys) {
      const button = document.createElement("button");
      button.textContent =
        (seconds ? keyLabel(throttle) + " + " : "1 s · ") + keyLabel(key);
      button.dataset.pulse = key;
      button.onclick = () => {
        const frame = pulse(blocks, getBoard(), [key], {
          preload: seconds ? [throttle] : [],
          seconds,
        });
        const angle = Math.round((frame.turn * 180) / Math.PI);
        const summary = [
          (frame.speed * 3.6).toFixed(1) + " km/h",
          (angle < 0 ? "R " : angle > 0 ? "L " : "") + Math.abs(angle) + "°",
          frame.motion.y.toFixed(1) + " m",
          ...(flight
            ? [
                "Nick " +
                  Math.round((frame.motion.pitch * 180) / Math.PI) +
                  "°",
                "Roll " + Math.round((frame.motion.roll * 180) / Math.PI) + "°",
              ]
            : []),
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
