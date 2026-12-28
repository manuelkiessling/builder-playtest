// Each workspace reads only the current revision of its template.
export const buildKey = (slot, revision = 2) =>
  "werkfeld.build." + revision + "." + slot;
export function load(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? undefined;
  } catch {
    return undefined;
  }
}
export function persist(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

// Keep the recovery copy outside the workshop's undo stack. A single
// storage write replaces both versions or neither, even at the quota limit.
export function buildSlot(key, template) {
  const { previous: backup, ...initial } = load(key) ?? template;
  let previous = backup;
  return {
    initial,
    get previous() {
      return previous;
    },
    save(state) {
      return persist(key, { ...state, previous });
    },
    replace(current, next) {
      if (!persist(key, { ...next, previous: current })) return false;
      previous = current;
      return true;
    },
  };
}
