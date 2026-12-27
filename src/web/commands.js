// Device-independent actions. Bindings are scoped so editor shortcuts cannot
// intercept the player's own keys in a running cockpit.
const common = {
  undo: ["Undo", "mod+z"],
  redo: ["Redo", "mod+shift+z", "mod+y"],
  cancel: ["Cancel", "escape"],
  remove: ["Remove", "delete", "backspace"],
};
const bindings = {
  workshop: {
    cutaway: ["Toggle fairings", "x"],
    shelf: ["Switch parts tray", "t"],
    repeat: ["Repeat", "shift+p"],
    ...common,
    undo: [...common.undo, "z"],
    rotate: ["Rotate", "r"],
    reverse: ["Rotate back", "shift+r"],
    move: ["Move", "g"],
    copy: ["Pick matching part", "q", "shift+d"],
    focus: ["Focus part", "f"],
    home: ["Reset view", "c", "home"],
    cockpit: ["Cockpit", "tab"],
    launch: ["Enter world", "enter"],
    goal: ["Goal", "b"],
    help: ["Controls", "?", "f1"],
  },
  cockpit: {
    ...common,
    save: ["Save", "mod+enter", "mod+s"],
    connect: ["Connect selection", "enter"],
    rename: ["Rename", "f2"],
    stronger: ["Increase gain", "+", "="],
    weaker: ["Decrease gain", "-"],
    all: ["Select all", "mod+a"],
    invert: ["Invert signal", "mod+i"],
    zero: ["Reset controls", "home"],
    top: ["Top view", "end"],
    centre: ["Center", "c"],
    run: ["Live test", "shift+enter"],
  },
  field: {
    cockpit: ["Cockpit", "tab"],
    interact: ["Interact", "e"],
    view: ["View", "c"],
    chart: ["Test grounds map", "shift+m"],
    page: ["Next panel", "pagedown"],
    recover: ["Reset", "home"],
    leave: ["Workshop", "escape"],
  },
};
const keyNames = {
  mod: "Ctrl/⌘",
  shift: "⇧",
  delete: "Del",
  backspace: "⌫",
  escape: "Esc",
  home: "Home",
  end: "End",
  space: "Space",
  enter: "Enter",
  tab: "Tab",
  pagedown: "Page Down",
};
export function shortcut(scope, id) {
  return (
    bindings[scope][id]?.[1]
      .split("+")
      .map((k) => keyNames[k] ?? k.toUpperCase())
      .join("+") ?? ""
  );
}
export const commandTitle = (scope, id) =>
  bindings[scope][id][0] + " · " + shortcut(scope, id);
export function keyCommand(scope, e) {
  if (e.isComposing || e.defaultPrevented || e.altKey || !e.key) return;
  const key = e.key === " " ? "space" : e.key.toLowerCase(),
    mod = e.ctrlKey || e.metaKey;
  const chord =
    (mod ? "mod+" : "") +
    (e.shiftKey && !["?", "+"].includes(key) ? "shift+" : "") +
    key;
  if (scope === "workshop" && /^[1-7]$/.test(chord))
    return ["palette", Number(key) - 1];
  for (const [id, [, ...keys]] of Object.entries(bindings[scope]))
    if (keys.includes(chord)) return [id];
}
export function commands(scope, actions) {
  function run(id, ...args) {
    return actions[id](...args);
  }
  return {
    run,
    bind(el, id, ...args) {
      el.onclick = () => run(id, ...args);
      if (bindings[scope][id]) el.title = commandTitle(scope, id);
    },
    key(e, ...args) {
      const hit = keyCommand(scope, e);
      if (!hit || !actions[hit[0]]) return false;
      e.preventDefault();
      if (!e.repeat) run(...hit, ...args);
      return true;
    },
  };
}
