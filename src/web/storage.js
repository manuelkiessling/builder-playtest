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
  } catch {}
}
