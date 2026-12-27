import { load, persist } from "./storage.js";
export function resolutionControl(retry, resize, settings) {
  const mobile = mobileDisplay(navigator, screen);
  const resolution = document.createElement("select");
  resolution.id = "resolution";
  resolution.title = "Render resolution · shorter side";
  resolution.setAttribute("aria-label", "Render resolution");
  const levels = [270, 360, 480, 720, 960, 1080];
  const setting = mobile ? "werkfeld.resolution.mobile" : "werkfeld.resolution";
  const saved = load(setting);
  let target = retry
    ? 270
    : levels.includes(saved)
      ? saved
      : mobile
        ? 480
        : 960;
  for (const value of levels)
    resolution.add(new Option(value + "p", value, false, value === target));
  resolution.add(new Option("Textures …", "textures"));
  resolution.onkeydown = (e) => e.stopPropagation();
  resolution.onchange = () => {
    if (resolution.value === "textures") {
      resolution.value = String(target);
      resolution.blur();
      settings();
      return;
    }
    const value = Number(resolution.value);
    target = value;
    resize(value);
    persist(setting, value);
    resolution.blur();
  };
  return resolution;
}

export function mobileDisplay({ userAgent, maxTouchPoints }, screen) {
  return (
    /iPhone|iPad|iPod|Android/i.test(userAgent) ||
    (maxTouchPoints > 1 &&
      (/Macintosh/i.test(userAgent) ||
        Math.min(screen.width, screen.height) <= 820))
  );
}
