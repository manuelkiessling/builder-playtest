import { commands } from "./commands.js";
import { press, detents } from "./pointer.js";

// Camera owns empty space, Alt+drag, pan and multi-touch. Claim a mouse
// press on a part before OrbitControls sees it. A click stays a click until
// the drag threshold is crossed. Touch has a tap-source/tap-target route.
export function workshopInput({
  canvas,
  display,
  hand,
  enabled,
  actions,
  paint,
}) {
  const keys = commands("workshop", { ...actions, palette: actions.hotkey });
  const wheel = detents();
  let gesture, point;
  const onStage = (e) =>
    document.elementFromPoint(e.clientX, e.clientY) === canvas;
  const pick = (e) => (e && onStage(e) ? display.pick(e) : {});
  function refresh() {
    if (enabled() !== "workshop") return;
    if (
      point &&
      !gesture &&
      document
        .elementFromPoint(point.clientX, point.clientY)
        ?.closest("#precision")
    ) {
      paint(null, {}, false);
      return;
    }
    const hit = pick(point);
    const placing = hand().selected >= 0;
    display.hover(!placing ? hit.index : undefined);
    display.showTarget(hit.position);
    const carrying = !!gesture?.carrying;
    canvas.style.cursor = placing
      ? hit.position
        ? "copy"
        : carrying
          ? "grabbing"
          : "crosshair"
      : hit.index !== undefined
        ? "grab"
        : hit.site >= 0
          ? "pointer"
          : "";
    paint(point, hit, carrying);
  }
  function abort() {
    const current = gesture;
    gesture = null;
    if (current && (current.carrying || current.tray !== undefined))
      actions.restore(current.before);
    refresh();
  }
  function release() {
    gesture = null;
    point = null;
    display.hover();
    display.showTarget();
    canvas.style.cursor = "";
    paint(null, {}, false);
  }
  function start(e, tray) {
    if (enabled() !== "workshop") return;
    if (!e.isPrimary) {
      abort();
      return;
    }
    if (gesture || (e.button !== 0 && e.button !== 2)) return;
    point = e;
    const hit = pick(e),
      before = hand(),
      isTray = tray !== undefined;
    const part =
      !isTray &&
      hit.index !== undefined &&
      !hit.position &&
      e.button === 0 &&
      !e.altKey &&
      e.pointerType !== "touch";
    if (part || isTray) {
      e.stopImmediatePropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    gesture = {
      ...press(e),
      before,
      hit,
      part,
      tray,
      secondary: e.button === 2,
      alt: e.altKey,
    };
    if (isTray) {
      actions.palette(tray);
      if (hand().selected !== tray) {
        gesture = null;
        return;
      }
    }
  }
  canvas.addEventListener("pointerdown", (e) => start(e), true);
  canvas.addEventListener("dblclick", (e) => {
    if (
      enabled() !== "workshop" ||
      hand().selected >= 0 ||
      e.altKey ||
      e.button !== 0
    )
      return;
    const index = pick(e).index;
    if (index != null) actions.focus(index);
  });
  canvas.addEventListener("pointerleave", () => {
    if (!gesture && enabled() === "workshop") {
      point = null;
      refresh();
    }
  });
  window.addEventListener("lostpointercapture", (e) => {
    if (gesture?.id === e.pointerId) abort();
  });

  function motion(e) {
    if (enabled() !== "workshop" || !e.isPrimary) return;
    point = e;
    if (gesture?.id === e.pointerId) {
      const g = gesture;
      if (!g.update(e)) return;
      if (!g.started) {
        g.started = true;
        if (g.part) {
          actions.move(g.hit.index);
          g.carrying = hand().moving === g.hit.index;
        } else if (g.tray !== undefined) g.carrying = true;
      }
    }
    refresh();
  }
  window.addEventListener("pointermove", motion);
  window.addEventListener(
    "pointerup",
    (e) => {
      if (gesture?.id !== e.pointerId) return;
      if (enabled() !== "workshop") {
        release();
        return;
      }
      motion(e);
      const g = gesture;
      gesture = null;
      if (!g) return;
      if (g.carrying) {
        const { position } = pick(e);
        if (!position || actions.place(position, e.shiftKey))
          actions.restore(g.before);
      } else if (!g.started && !g.alt && g.tray === undefined) {
        if (g.secondary) actions.cancel();
        else if (g.hit.position) actions.place(g.hit.position, e.shiftKey);
        else if (g.hit.index !== undefined) actions.inspect(g.hit.index);
        else if (g.hit.site >= 0) actions.collect(g.hit.site);
        else actions.cancel();
      }
      if (e.pointerType === "touch") point = null;
      refresh();
    },
    true,
  );
  window.addEventListener("pointercancel", (e) => {
    if (gesture?.id === e.pointerId) abort();
  });
  window.addEventListener("blur", () => {
    if (enabled() === "workshop") {
      abort();
      release();
    }
  });
  canvas.addEventListener(
    "wheel",
    (e) => {
      if (
        enabled() !== "workshop" ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        (!gesture?.carrying && !e.shiftKey)
      )
        return;
      point = e;
      const index = pick(e).index ?? hand().edit;
      if (hand().selected < 0 && index < 0) return;
      e.stopImmediatePropagation();
      e.preventDefault();
      const step = wheel(e);
      if (step) keys.run(step < 0 ? "reverse" : "rotate", index);
      refresh();
    },
    { capture: true, passive: false },
  );
  window.addEventListener("keydown", (e) => {
    const scope = enabled();
    if (
      !scope ||
      e.target.matches?.("input,textarea,select,[contenteditable=true]")
    )
      return;

    if (gesture && e.key === "Escape") {
      e.preventDefault();
      abort();
      return;
    }
    if (
      gesture &&
      !["r", "shift", "alt", "control", "meta"].includes(e.key.toLowerCase())
    ) {
      if (gesture.carrying && !e.metaKey && !e.ctrlKey) e.preventDefault();
      return;
    }
    const index = pick(point).index ?? hand().edit;
    if (keys.key(e, index)) refresh();
  });
  return {
    bind: keys.bind,
    refresh,
    release,
    tray(el, id) {
      el.addEventListener("pointerdown", (e) => {
        if (e.button === 0) start(e, id);
      });
      el.onclick = (e) => {
        if (!e.detail) actions.palette(id);
      };
    },
  };
}
