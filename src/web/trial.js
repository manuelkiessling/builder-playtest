// Optional local study, isolated from normal builds. Observe the actual
// routing graph and delivered outputs rather than a prescribed click path.
export function trial(d, blocks, getBoard, stop) {
  const goal = blocks
    .map((b, i) => ({ b, i }))
    .filter(({ b }) => b.uid && b.pos[0] > 0);
  const desired = new Set(goal.map(({ b }) => b.uid));
  const panel = document.createElement("div");
  panel.className = "trial";
  const instruction =
    "Verbinde den Hubregler nur mit den acht linken Rotoren (vom Sitz aus). Bring alle acht im Live-Test auf mindestens 60 % Leistung.";
  panel.innerHTML =
    "<strong>Aufgabe</strong><span></span><button>Start</button>";
  panel.querySelector("span").textContent = instruction;
  d.querySelector(".cabHead").after(panel);
  const main = d.querySelector(".cabMain");
  const header = d.querySelectorAll(".cabHead button:not(#leave)");
  function lock(value) {
    main.inert = value;
    for (const button of header) button.inert = value;
  }
  lock(true);
  const events = new AbortController();
  const previous = new Set();
  const result = {
    version: 1,
    goal: "left-eight",
    actions: 0,
    wrong: 0,
    undo: 0,
  };
  let started,
    finished = false;
  function log(e) {
    if (!started || finished || !main.isConnected || panel.contains(e.target))
      return;
    if (
      e.type === "keydown" &&
      (e.repeat || ["Control", "Shift", "Alt", "Meta"].includes(e.key))
    )
      return;
    result.actions++;
    if (
      e.target.closest?.("#backBoard") ||
      ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === "z")
    )
      result.undo++;
  }
  for (const type of ["pointerdown", "keydown"])
    window.addEventListener(type, log, {
      signal: events.signal,
      capture: true,
    });
  d.addEventListener("close", () => events.abort(), { once: true });
  panel.querySelector("button").onclick = () => {
    lock(false);
    started = performance.now();
    const end = panel.querySelector("button");
    end.textContent = "Aufgabe abbrechen";
    end.onclick = () => finish(false);
  };
  function finish(success) {
    result.success = success;
    result.totalMs = Math.round(performance.now() - started);
    finished = true;
    events.abort();
    const form = document.createElement("dialog");
    form.className = "trialResult";
    form.innerHTML =
      '<h2>Alle acht laufen</h2><p></p><div></div><p>Die Angaben bleiben lokal. Du kannst sie als JSON speichern.</p><button id="exportTrial">Ergebnis herunterladen</button><button id="endTrial">Zurück zum Aufbau</button>';
    if (!success) form.querySelector("h2").textContent = "Aufgabe abgebrochen";
    stop();
    form.querySelector("p").textContent =
      (result.totalMs / 1000).toFixed(1) +
      " s · " +
      result.actions +
      " Eingaben · " +
      result.wrong +
      " Fehlverbindungen";
    for (const [key, label] of [
      ["fun", "Wie viel Spaß hat es gemacht?"],
      ["control", "Wie gut konntest du die Wirkung vorhersagen?"],
      ["effort", "Wie anstrengend war die Bedienung?"],
    ]) {
      const row = document.createElement("fieldset");
      row.innerHTML = "<legend>" + label + "</legend><span>Gar nicht</span>";
      for (let i = 1; i <= 5; i++) {
        const button = document.createElement("button");
        button.textContent = i;
        button.onclick = () => {
          result[key] = i;
          row
            .querySelectorAll("button")
            .forEach((el) =>
              el.setAttribute("aria-pressed", String(el === button)),
            );
        };
        row.append(button);
      }
      row.insertAdjacentText("beforeend", "Sehr");
      form.querySelector("div").append(row);
    }
    form.querySelector("#exportTrial").onclick = () => {
      const a = document.createElement("a");
      a.download = "werkfeld-spieltest.json";
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(result, null, 2)], {
          type: "application/json",
        }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    form.querySelector("#endTrial").onclick = () => form.close();
    form.onclose = () => {
      form.remove();
      panel.remove();
    };
    document.body.append(form);
    form.showModal();
  }
  return (frame, testing) => {
    if (!started || finished) return;
    const control = getBoard().find((c) => c.type === "dial");
    const ids = new Set(control?.outputs.map((o) => o.to));
    for (const id of ids)
      if (!desired.has(id) && !previous.has(id)) result.wrong++;
    previous.clear();
    for (const id of ids) previous.add(id);
    const elapsed = Math.round(performance.now() - started);
    if (ids.size !== desired.size || !goal.every(({ b }) => ids.has(b.uid)))
      return;
    if (result.wiredMs === undefined) {
      result.wiredMs = elapsed;
      result.wiringActions = result.actions;
    }
    if (
      !testing ||
      !goal.every(({ i }) => frame.supply.modules[i].output >= 0.6)
    )
      return;
    if (
      blocks.some(
        (b, i) => !desired.has(b.uid) && frame.supply.modules[i].output !== 0,
      )
    )
      return;
    finish(true);
  };
}
