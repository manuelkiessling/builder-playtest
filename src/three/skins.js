import { setup, landscape, module3 } from "./art.js";
import { coast, character } from "./coast.js";
import { hardware } from "./hardware.js";
import * as yard from "./yard/index.js";

const bay = { setup, landscape, module3, coast, character, hardware };
export const skins = { bay, yard };
