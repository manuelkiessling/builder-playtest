import "./cockpit.css";
import { offerRecovery } from "./recovery.js";
import {
  skin,
  interrupted,
  retry,
  graphics,
  measureGraphics,
} from "./theme.js";
import "./style.css";
import "./skins.css";

// Allow an asset-heavy skin to finish loading before creating its first scene.
async function start() {
  if (interrupted && !retry) {
    offerRecovery();
    return;
  }
  measureGraphics();
  if (skin.prepare) {
    const status = document.createElement("div");
    status.id = "loading";
    status.textContent = "Loading materials …";
    document.body.append(status);
    await skin.prepare(
      (p) => (status.textContent = "Shipyard · " + Math.floor(100 * p) + " %"),
      graphics.textures,
    );
    status.remove();
  }
  await import("./main.js");
}
start().catch((error) => {
  if (skin.prepare) offerRecovery();
  throw error;
});
