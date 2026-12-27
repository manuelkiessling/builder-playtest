// Device-independent actions. Bindings are scoped so editor shortcuts cannot
// intercept the player's own keys in a running cockpit.
const common = {
  undo: ["Rückgängig", "mod+z"],
  redo: ["Wiederholen", "mod+shift+z", "mod+y"],
  cancel: ["Abbrechen", "escape"],
  remove: ["Entfernen", "delete", "backspace"],
};
const bindings = {
  workshop: {
    shelf: ["Modulgruppe wechseln", "t"],
    repeat: ["Serie", "shift+p"],
    ...common,
    undo: [...common.undo, "z"],
    rotate: ["Drehen", "r"],
    reverse: ["Zurückdrehen", "shift+r"],
    move: ["Versetzen", "g"],
    copy: ["Gleiches Teil aufnehmen", "q", "shift+d"],
    focus: ["Teil fokussieren", "f"],
    home: ["Ansicht zurücksetzen", "c", "home"],
    test: ["Schnelltest", "space"],
    cockpit: ["Cockpit", "tab"],
    launch: ["In die Welt", "enter"],
    goal: ["Bauziel", "b"],
    help: ["Bedienung", "?", "f1"],
  },
  test: { test: ["Stopp", "space", "escape"] },
  cockpit: {
    ...common,
    save: ["Speichern", "mod+enter", "mod+s"],
    connect: ["Auswahl verbinden", "enter"],
    rename: ["Umbenennen", "f2"],
    stronger: ["Stärker", "+", "="],
    weaker: ["Schwächer", "-"],
    all: ["Alle markieren", "mod+a"],
    invert: ["Wirkung umkehren", "mod+i"],
    zero: ["Nullstellen", "home"],
    top: ["Draufsicht", "end"],
    centre: ["Zentrieren", "c"],
    run: ["Live-Test", "shift+enter"],
  },
  field: {
    cockpit: ["Cockpit", "tab"],
    interact: ["Interagieren", "e"],
    view: ["Sicht", "c"],
    page: ["Nächstes Pult", "pagedown"],
    recover: ["Zurücksetzen", "home"],
    leave: ["Werkbank", "escape"],
  },
};
const keyNames = {
  mod: "Strg/⌘",
  shift: "⇧",
  delete: "Entf",
  backspace: "⌫",
  escape: "Esc",
  home: "Pos1",
  end: "Ende",
  space: "Leertaste",
  enter: "Enter",
  tab: "Tab",
  pagedown: "Bild ↓",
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
