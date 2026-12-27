// Axis-independent drag threshold in CSS pixels. Use the same threshold for
// tap vs camera motion, picking an existing part and dragging from the tray.
export function press(e) {
  const { clientX: x, clientY: y, pointerId: id } = e;
  const limit = e.pointerType === "touch" ? 10 : 5;
  let moved = false;
  return {
    id,
    update(p) {
      if (
        p.pointerId === id &&
        Math.hypot(p.clientX - x, p.clientY - y) >= limit
      )
        moved = true;
      return moved;
    },
  };
}

// Convert smooth trackpad motion and wheel notches into discrete directions.
export function detents() {
  let sum = 0,
    last = -Infinity;
  return (e) => {
    const delta =
      (e.deltaY || e.deltaX) *
      (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 100 : 1);
    if (e.timeStamp - last > 180 || sum * delta < 0) sum = 0;
    last = e.timeStamp;
    sum += delta;
    if (Math.abs(sum) < 48) return 0;
    sum = 0;
    return Math.sign(delta);
  };
}
