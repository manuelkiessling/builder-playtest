import { branchRoot, scopeKeys } from "../core/index.js";
// Stable keys survive insertions, reparenting and undo. Camera interpolation
// belongs to the view. This stack describes only what is editable.
export function focusStack() {
  let branch = null,
    detail = null;
  const clear = () => {
    branch = null;
    detail = null;
  };
  const back = () => {
    if (detail != null) detail = null;
    else clear();
  };
  function read(blocks) {
    if (!blocks.some((p) => p.m.key === branch)) clear();
    const keys = scopeKeys(blocks, branch);
    if (!keys?.has(detail)) detail = null;
    return { branch, detail, keys: scopeKeys(blocks, branch, detail) };
  }
  return {
    read,
    clear,
    back,
    open(blocks, i, level) {
      const b = blocks[i];
      if (!b) return;
      const key = branchRoot(blocks, i);
      if (
        level === "part" ||
        (!level && branch != null && scopeKeys(blocks, branch).has(b.m.key))
      ) {
        if (branch == null || !scopeKeys(blocks, branch).has(b.m.key))
          branch = key;
        detail = b.m.key;
      } else {
        branch = key;
        detail = null;
      }
    },
  };
}
