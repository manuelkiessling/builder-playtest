import {
  parts,
  seatOf,
  detachable,
  nextDirection,
  shortage,
  blocked,
  mechanisms,
} from "../core/index.js";

// The hand owns only the provisional operation. A drop is one domain command,
// including any number of turns while holding the part. No temporary removal.
const empty = () => ({
  edit: -1,
  moving: -1,
  selected: -1,
  dir: 0,
  repeat: false,
});
export function construction(shop) {
  let hand = empty();
  const idle = () => {
    hand = empty();
  };
  const inspect = (index) => {
    hand = { ...empty(), edit: index };
  };
  function take(id, dir = parts[id].defaultDir) {
    if (parts[id].seat && seatOf(shop.snapshot().blocks)) return "seat";
    hand = { ...empty(), selected: id, dir };
  }
  function move(index) {
    const { blocks } = shop.snapshot();
    if (!detachable(blocks, index)) return "support";
    hand = {
      ...empty(),
      moving: index,
      selected: blocks[index].id,
      dir: blocks[index].dir,
    };
  }
  function copy(index) {
    const b = shop.snapshot().blocks[index];
    if (b) return take(b.id, b.dir);
  }
  function turn(index, delta = 1) {
    if (hand.selected >= 0) {
      hand.dir = nextDirection(hand.selected, hand.dir, delta);
    } else if (index >= 0) {
      inspect(index);
      shop.rotate(index, delta);
    }
  }
  function remove(index) {
    if (index < 0) return;
    if (!shop.remove(index)) return "support";
    idle();
  }
  function drop(pos, repeat = false) {
    const { selected: id, moving, dir } = hand;
    const issue = shop.place({ id, moving, pos, dir });
    if (issue) return issue;
    if (moving >= 0 || parts[id].seat || !(repeat || hand.repeat)) idle();
  }
  function preview(state, pos) {
    const { selected: id, moving, dir } = hand;
    if (!pos || id < 0) return;
    if (moving < 0 && shortage(state.stock, id).some(Boolean)) return "stock";
    const blocks = state.blocks.filter((_, i) => i !== moving);
    const part = { id, pos, dir },
      next = [...blocks, part];
    if (
      blocked(next, part) ||
      blocks.some((b) => !blocked(blocks, b) && blocked(next, b))
    )
      return "blocked";
    if (parts[id].ground && pos[1] > 0) return "airborne";
    if (parts[id].axle || parts[id].flap)
      return mechanisms(next).nodes.at(-1).issue ?? "ready";
    return "ready";
  }
  return {
    get hand() {
      return { ...hand };
    },
    idle,
    inspect,
    take,
    move,
    copy,
    turn,
    remove,
    drop,
    preview,
    repeat() {
      if (hand.moving < 0 && hand.selected >= 0 && !parts[hand.selected].seat)
        hand.repeat = !hand.repeat;
    },
    restore(saved) {
      hand = { ...saved };
    },
  };
}
