import { routesFor, pulse, stoppingTest, parts } from "../core/index.js";
import { keyLabel } from "./labels.js";

export function pulsePanel(blocks, getBoard, getNodes) {
  const results = new Map();
  return (host, control) => {
    const keys = control.keys.filter(Boolean);
    if (!keys.length) return;
    const box = document.createElement("section");
    box.className = "pulseBox";
    box.innerHTML =
      '<small>03 · Test from rest</small><p>Simulate a keypress for 1 s. Adjust gain and repeat to compare.</p><div class="pulses"></div><div class="result" aria-live="polite"></div>';
    const result = box.querySelector(".result");
    const actuators = new Set(
      blocks
        .filter((b) => parts[b.id].torque || parts[b.id].force)
        .map((b) => b.uid),
    );
    const throttle = getBoard().find(
      (c) =>
        c.type === "lever" &&
        routesFor(c, getNodes()).some((o) => actuators.has(o.to)),
    )?.keys[0];
    const flight = blocks.some((b) => parts[b.id].area);
    const takeoff = flight && control.type === "stick";
    const seconds =
      throttle &&
      ["wheel", "stick"].includes(control.type) &&
      !keys.includes(throttle)
        ? takeoff
          ? 24
          : flight
            ? 6
            : 0.75
        : 0;
    if (seconds) {
      box.querySelector("small").textContent = "03 · Test in motion";
      box.querySelector("p").textContent = takeoff
        ? "Apply thrust for up to 24 s. Test for 1 s after lift-off."
        : seconds +
          " s on " +
          keyLabel(throttle) +
          " to accelerate, then steer for 1 s with the throttle held.";
    }
    const target = (cap) =>
      blocks.findIndex(
        (b) =>
          parts[b.id][cap] &&
          routesFor(control, getNodes()).some((o) => o.to === b.uid),
      );
    const wired = (cap) => target(cap) >= 0;
    const braking = throttle && wired("brake") && !keys.includes(throttle);
    if (braking) {
      box.querySelector("small").textContent = "03 · Stopping distance";
      box.querySelector("p").textContent =
        "Accelerate with " +
        keyLabel(throttle) +
        " for 3 s, release, then brake for up to 6 s.";
    }
    for (const key of keys) {
      const button = document.createElement("button");
      button.textContent =
        (braking
          ? "Brake · "
          : seconds
            ? keyLabel(throttle) + " + "
            : "1 s · ") + keyLabel(key);
      button.dataset.pulse = key;
      button.onclick = () => {
        let summary;
        if (braking) {
          const test = stoppingTest(
            blocks,
            getBoard(),
            throttle,
            key,
            getNodes(),
          );
          summary =
            test.entry <= 0.1
              ? "No initial speed"
              : (test.entry * 3.6).toFixed(1) +
                " km/h · " +
                (test.stopped
                  ? "Stopped in " + test.distance.toFixed(2) + " m"
                  : "Still rolling after 6 s");
        } else {
          const frame = pulse(blocks, getBoard(), [key], {
            preload: seconds ? [throttle] : [],
            seconds,
            takeoff,
            nodes: getNodes(),
          });
          const angle = Math.round((frame.turn * 180) / Math.PI);
          const deflection = (cap, name, sign) => {
            const m = frame.supply.modules[target(cap)];
            return m
              ? [
                  name +
                    " " +
                    Math.round((sign * m.angle * 180) / Math.PI) +
                    "°",
                ]
              : [];
          };
          summary = [
            ...(takeoff && seconds && !Number.isFinite(frame.airborneAt)
              ? ["No lift-off"]
              : []),
            ...(wired("ratios")
              ? ["Gear " + frame.motion.parts.find((m) => m.gear)?.gear]
              : []),
            (frame.speed * 3.6).toFixed(1) + " km/h",
            (angle < 0 ? "R " : angle > 0 ? "L " : "") + Math.abs(angle) + "°",
            ...deflection("steer", "Steering", -1),
            ...deflection("vertical", "Rudder", 1),
            frame.motion.y.toFixed(1) + " m",
            ...(flight
              ? [
                  "Pitch " +
                    Math.round((frame.motion.pitch * 180) / Math.PI) +
                    "°",
                  "Roll " +
                    Math.round((frame.motion.roll * 180) / Math.PI) +
                    "°",
                ]
              : []),
          ].join("  ·  ");
        }
        const previous = results.get(key);
        results.set(key, summary);
        result.replaceChildren();
        for (const [text, values] of [
          ["Now", summary],
          ["Previous", previous],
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
