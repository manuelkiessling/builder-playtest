// Match only the old automatic labels, once per saved build.
const legacy = {
  lever: { Fahrt: "Throttle", Regler: "Lever" },
  wheel: { Lenkung: "Steering", Lenkrad: "Steering wheel" },
  dial: { Hub: "Lift", Drehregler: "Dial" },
  stick: { Flugsteuerung: "Flight controls", Steuerknüppel: "Joystick" },
  toggle: {
    Schalter: "Switch",
    Strahler: "Floodlight",
    Schubdüse: "Thruster",
    "E-Motor": "Motor",
  },
  stages: { Stufenschalter: "Selector" },
};
export function load(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key)) ?? undefined;
    if (value && !localStorage.getItem(key + ".en")) {
      const blocks = value.blocks ?? value;
      if (Array.isArray(blocks))
        for (const b of blocks)
          for (const c of b.board ?? []) {
            const labels = legacy[c.type];
            if (labels && Object.hasOwn(labels, c.name))
              c.name = labels[c.name];
          }
    }
    return value;
  } catch {
    return undefined;
  }
}
export function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    if (value?.blocks || Array.isArray(value))
      localStorage.setItem(key + ".en", "1");
  } catch {}
}
