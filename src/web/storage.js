// One namespace for the current format. Change it when the schema or templates change.
export const buildKey = (slot) => "werkfeld.build.2." + slot;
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
