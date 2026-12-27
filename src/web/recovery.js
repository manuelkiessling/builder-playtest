// Mobile browsers can kill a WebGL process without firing an exception.
// Keep a short-lived startup marker in this tab only, never in the save.
const marker = "werkfeld.startingYard";
export function interruptedStart() {
  try {
    const time = Number(sessionStorage.getItem(marker));
    return time > 0 && Date.now() - time >= 0 && Date.now() - time < 120000;
  } catch {
    return false;
  }
}
export function beginStart() {
  try {
    sessionStorage.setItem(marker, String(Date.now()));
  } catch {}
}
export function clearStart() {
  try {
    sessionStorage.removeItem(marker);
  } catch {}
}

export function offerRecovery() {
  if (document.querySelector("#recovery")) return;
  const cover = document.getElementById("loading");
  if (cover) cover.textContent = "Graphics interrupted";
  const link = document.createElement("a");
  const target = new URL(location.href);
  target.searchParams.set("retry", "270");
  target.searchParams.set("skin", "yard");
  link.id = "recovery";
  link.href = target.href;
  link.textContent =
    "Graphics interrupted · Restart Shipyard at 270p with low-resolution textures";
  document.body.append(link);
}
export function watchContext(canvas) {
  let timer;
  canvas.addEventListener("webglcontextlost", () => {
    clearTimeout(timer);
    timer = setTimeout(offerRecovery, 3500);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    clearTimeout(timer);
    document.querySelector("#recovery")?.remove();
  });
}
