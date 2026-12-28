import { instrument } from "./cockpit.js";

import { resolveMounts } from "./assembly.js";
function jig() {
  const blocks = [];
  function mount(id, parent, face, values = {}, slide = [0, 0, 0], dir = 0) {
    const key = blocks.length + 1;
    blocks.push({
      id,
      dir,
      pos: [0, -0.18, 0],
      m: { key, parent, face, slide, ...values },
    });
    return key;
  }
  function finish() {
    const error = resolveMounts(blocks);
    if (error) throw new Error(error);
    return blocks;
  }
  return { blocks, mount, finish };
}
export function precisionBlank() {
  const { mount, finish } = jig();
  mount(1);
  return finish();
}
export function roadLab() {
  const { mount, finish } = jig();
  const frame = mount(1),
    rear = mount(14, frame, 2),
    front = mount(0, frame, 0);
  const gears = mount(13, rear, 2, { finalDrive: 1.6 }, undefined, 3);
  mount(7, gears, 2, { torque: 500 }, undefined, 1);
  mount(6, frame, 4, {}, [0, 0, -0.05]);
  for (const face of [1, 3]) {
    for (const base of [front, rear]) {
      const shaft = mount(8, base, face, {
        width: base === front ? 0.16 : 0.26,
      });
      const spring = mount(15, shaft, face, {
        spring: base === rear ? 41000 : 30000,
        damping: base === rear ? 2000 : 1300,
        travel: 0.21,
      });
      const hub = base === front ? mount(9, spring, face) : spring;
      const brake = mount(16, hub, face, {
        brake: base === front ? 1300 : 920,
      });
      mount(2, brake, face, { radius: 0.34 });
    }
  }
  const sill = mount(
    17,
    frame,
    4,
    {
      width: 1.28,
      height: 0.53,
      depth: 4.34,
      rake: 0.035,
      inset: 0.25,
      slope: 0,
    },
    [0, 0, -0.05],
  );
  const deck = mount(17, sill, 4, {
    width: 1.82,
    height: 0.19,
    depth: 4.36,
    rake: 0.027,
    slope: 0.22,
  });
  mount(17, sill, 4, {
    width: 1.76,
    height: 0.51,
    depth: 1.58,
    inset: 0.51,
    rake: 0.02,
    slope: 0,
  });
  mount(17, sill, 5, {
    width: 1.78,
    height: 0.075,
    depth: 1.58,
    finish: 2,
    slope: 0,
  });
  const glass = mount(
    17,
    deck,
    4,
    { width: 1.58, height: 0.48, depth: 2.68, rake: 0.27, finish: 1, slope: 0 },
    [0, 0, -0.16],
  );
  mount(17, glass, 4, {
    width: 1.4,
    height: 0.06,
    depth: 1.32,
    rake: 0.08,
    slope: 0.1,
  });
  for (const end of [0, 2]) {
    const cap = mount(
      17,
      sill,
      end,
      {
        width: 1.74,
        height: 0.48,
        depth: 0.57,
        inset: 0.56,
        rake: 0.04,
        slope: 0,
      },
      [0, 0.01, 0],
      end,
    );
    mount(
      17,
      cap,
      end,
      {
        width: 1.12,
        height: 0.14,
        depth: 0.05,
        finish: 2,
        rake: 0.07,
        slope: 0,
      },
      [0, 0.06, 0],
      end,
    );
    mount(17, cap, 5, {
      width: 1.75,
      height: 0.08,
      depth: 0.56,
      finish: 2,
      slope: 0,
    });
  }
  for (const sign of [-1, 1]) {
    mount(4, deck, 0, {}, [sign * 0.58, -0.045, 0]);
    mount(4, deck, 2, {}, [sign * 0.58, -0.03, 0], 2);
  }
  return finish();
}
export function airLab() {
  return aircraft(false);
}
export function dartLab() {
  return aircraft(true);
}
function aircraft(compact) {
  const { blocks, mount, finish } = jig();
  const body = mount(1, null, 0, {
    width: 0.82,
    height: 0.52,
    depth: 4.4,
    power: compact ? 255 : 270,
  });
  blocks[0].pos[1] = 0.32;
  const boom = mount(0, body, 2, { width: 0.23, height: 0.21, depth: 1.75 });
  // Offset the pilot by 16 mm to balance the single-sided nose gear.
  mount(6, body, 4, {}, [0.016, 0, 0.65]);
  const fin = mount(12, boom, 4, {}, [0, 0, compact ? 0.12 : -0.2]);
  for (const face of [1, 3]) {
    const wing = mount(
      10,
      body,
      face,
      compact
        ? { span: 4.2, chord: 1.8, incidence: 11 }
        : { span: 6.25, chord: 1.85, incidence: 9 },
      [0, 0.12, compact ? -0.5 : -0.19],
    );
    mount(11, wing, 2, { span: compact ? 4.1 : 6, flap: compact ? 12 : 19 });
    const tail = mount(
      10,
      boom,
      face,
      { span: 1.5, chord: 0.7, incidence: 1.5 },
      [0, 0, compact ? -0.18 : -0.38],
    );
    mount(11, tail, 2, { span: 1.48, flap: compact ? 22 : 20 });
    if (!compact) mount(3, body, face, { force: 2600 }, [0, 0.08, -1.95]);
    const leg = mount(0, body, 5, { width: 0.16, height: 0.31, depth: 0.19 }, [
      (face === 1 ? 1 : -1) * 0.34,
      0,
      compact ? -1.05 : -0.72,
    ]);
    const shaft = mount(8, leg, face, { width: 0.44 }, [0, -0.15, 0]);
    const brake = mount(16, shaft, face, { brake: 550 });
    mount(2, brake, face, { radius: 0.25, width: 0.135 });
  }
  if (compact) mount(3, boom, 2, { force: 4400 }, [0, 0.06, 0]);
  const leg = mount(
    0,
    body,
    5,
    { width: 0.14, height: 0.31, depth: 0.15 },
    [-0.225, 0, 1.58],
  );
  const hub = mount(9, leg, 1, { steer: 15 }, [0, -0.15, 0]);
  mount(2, hub, 1, { radius: 0.25, width: 0.11 });
  const skin = mount(17, body, 4, {
    width: compact ? 0.9 : 1.04,
    height: compact ? 0.73 : 0.91,
    depth: 5.96,
    inset: compact ? 0.6 : 0.69,
    rake: 0.085,
    slope: compact ? 0.63 : 0.18,
  });
  mount(
    17,
    skin,
    4,
    {
      width: 0.89,
      height: compact ? 0.46 : 0.65,
      depth: compact ? 1.84 : 2.63,
      rake: 0.3,
      finish: 1,
      slope: 0,
    },
    [0, 0, 0.55],
  );
  mount(17, boom, 4, {
    width: 0.4,
    height: 0.46,
    depth: 2.39,
    inset: 0.3,
    rake: 0.18,
    slope: 0.28,
  });
  mount(18, fin, 2, { flap: compact ? 16 : 40 });
  return finish();
}

// Five spars, two batteries and an array of individually addressable rotors.
export function rotorLab() {
  const { blocks, mount, finish } = jig();
  const beam = { width: 2.1, height: 0.14, depth: 2.1 };
  const root = mount(1, null, 0, { ...beam, power: 350 });
  const rows = new Map([[0, root]]);
  for (const side of [-1, 1]) {
    const face = side < 0 ? 2 : 0;
    const row = mount(0, root, face, beam);
    rows.set(side, row);
    rows.set(2 * side, mount(0, row, face, beam));
  }
  function fan(parent, x, z) {
    mount(5, parent, 4, {}, undefined, 4);
    blocks.at(-1).uid = "hub-" + x + "-" + z;
  }
  for (const [z, row] of rows) {
    if (z === 2) fan(row, 0, z);
    for (const side of [-1, 1]) {
      let parent = row;
      for (let i = 1; i <= 2; i++) {
        const battery = !z && side === 1 && i === 1;
        parent = mount(battery ? 1 : 0, parent, side > 0 ? 1 : 3, {
          ...beam,
          depth: 0.16,
          ...(battery ? { power: 300 } : {}),
        });
        if (z) fan(parent, side * i, z);
      }
    }
  }
  const lift = instrument("dial", 0);
  lift.name = "Lift";
  mount(6, root, 4);
  blocks.at(-1).board = [lift];
  return finish();
}

// Two independent transverse outputs with separate differentials, short
// wheelbase, high sidewalls and an open cab.
export function trailLab() {
  const { blocks, mount, finish } = jig();
  const frame = mount(1, null, 0, { depth: 1.74, width: 0.58, power: 170 });
  blocks[0].pos[1] = -0.06;
  for (const end of [0, 2]) {
    const front = end === 0;
    const diff = mount(14, frame, end, {}, undefined, front ? 2 : 0);
    const box = mount(
      13,
      diff,
      end,
      { finalDrive: 4.2 },
      undefined,
      front ? 1 : 3,
    );
    mount(7, box, end, { torque: 250 }, undefined, 1);
    for (const side of [1, 3]) {
      const shaft = mount(8, diff, side, { width: front ? 0.31 : 0.41 });
      const strut = mount(15, shaft, side, {
        spring: 29000,
        damping: 1600,
        travel: 0.32,
      });
      const hub = front ? mount(9, strut, side, { steer: 39 }) : strut;
      const brake = mount(16, hub, side, { brake: 1700 });
      mount(2, brake, side, { radius: 0.46, width: 0.27 });
    }
  }
  mount(6, frame, 4, {}, [0, 0, -0.1]);
  const tub = mount(17, frame, 4, {
    width: 1.24,
    height: 0.56,
    depth: 3.54,
    inset: 0.33,
    rake: 0.04,
  });
  mount(
    17,
    tub,
    4,
    { width: 1.3, height: 0.35, depth: 1.24, rake: 0.16, slope: 0.6 },
    [0, 0, 1.08],
  );
  for (const end of [0, 2]) {
    const bar = mount(
      17,
      tub,
      end,
      { width: 1.46, depth: 0.16, height: 0.17, finish: 2 },
      [0, -0.11, 0],
      end,
    );
    for (const x of [-0.46, 0.46]) mount(4, bar, end, {}, [x, 0.06, 0], end);
  }
  for (const x of [-0.55, 0.55])
    mount(17, tub, 4, { width: 0.09, height: 0.87, depth: 0.15, finish: 2 }, [
      x,
      0,
      -0.53,
    ]);
  mount(
    17,
    tub,
    4,
    { width: 1.16, height: 0.49, depth: 0.13, rake: 0.12, finish: 1 },
    [0, 0, 0.35],
  );
  mount(
    17,
    tub,
    4,
    { width: 1.24, height: 0.37, depth: 1, rake: 0.06, finish: 2 },
    [0, 0, -1.19],
  );
  return finish();
}
