import {dimensions,portNeighbor,specFor} from "./assembly.js";
import { parts, dirs, stats, blocked } from "./structure.js";

export const gravity = 9.81;

import { transmission } from "./transmission.js";
export function mechanisms(blocks) {
  const cells = new Map(blocks.map((b, i) => [b.pos.join(), i]));
  const nodes = blocks.map((b, i) => {
    const spec=specFor(b),
      dir = b.dir ?? 0,
      [x, , z] = dirs[dir];
    const at = (dx, dz) => b.m?portNeighbor(blocks,b,[dx,0,dz]):
      cells.get([b.pos[0] + dx, b.pos[1], b.pos[2] + dz].join());
    return {
      i,
      spec,size:dimensions(b),
      dir,
      x,
      z,
      blocked: blocked(blocks, b),
      sides: [at(z, -x), at(-z, x)],
      back: at(-x, -z),
      links: [],
      network: -1,
    };
  });
  const { shafts, segments } = transmission(nodes);
const metric=!!blocks[0]?.m;
 if(metric){
 for(const wheel of nodes.filter(n=>n.spec.ground)){
 let prev=wheel;
 const stack=[];
 for(let n=nodes[wheel.links[0]];n?.spec.axle==="through"&&!stack.includes(n);){
 stack.push(n);const next=nodes[n.links.find(i=>i!==prev.i)];prev=n;n=next;
 }
 // Only one hub can claim a given strut or knuckle.
 for (const n of stack) if(n.spec.spring||n.spec.steer){
 const slot=n.spec.spring?"strut":"knuckle";
 if(n.wheel!=null||wheel[slot]!=null&&wheel[slot]!==n.i){n.issue="ambiguous";continue;}
 wheel[slot]=n.i;n.wheel=wheel.i;
 }
 }
 }
 for (const a of nodes) {
    if (a.spec.spring&&metric){if(a.wheel==null)a.issue="noSpringWheel";}else if (a.spec.spring) {
      const [x, y, z] = blocks[a.i].pos;
      const wheel = nodes[cells.get([x, y - 1, z].join())];
      if (wheel?.spec.ground) {
        wheel.strut = a.i;
        a.wheel = wheel.i;
      } else a.issue = "noSpringWheel";
    }
    if (a.spec.area) {
      const flap = nodes[a.back];
      if (flap?.spec.flap && flap.dir === a.dir) {
        a.hinge = flap.i;
        flap.panel = a.i;
      }
    }
  }
  for (const node of nodes) {
    const { spec, network } = node,
      shaft = shafts[network];
    if (spec.torque && !shaft.hubs.length) node.issue = "noHub";
    if (spec.steer && node.wheel==null && !node.links.some((j) => nodes[j].knuckle === node.i))
      node.issue = "noWheel";
    if (spec.flap && node.panel === undefined) node.issue = "noPanel";
    if (spec.ground) {
      node.driven = !!shaft?.motors.length;
      if (!metric && blocks[node.i].pos[1] !== 0) node.issue = "airborne";
    }
  }
  const { center, mass } = stats(blocks);
  const inertia = [0, 0, 0];
  for (const n of nodes) {
    n.arm = blocks[n.i].pos.map((v, k) => v - center[k]);
    for (let k = 0; k < 3; k++)
      inertia[k] +=
        n.spec.mass *
        ((n.size[(k+1)%3]**2+n.size[(k+2)%3]**2)/12 + n.arm[(k + 1) % 3] ** 2 + n.arm[(k + 2) % 3] ** 2);
  }
const wheels=nodes.filter(n=>n.spec.ground);
 const drag=[0,0,0];
 if(metric){
 for(const n of nodes){
 const k=n.size;
 for(let i=0;i<3;i++)drag[i]+=k[(i+1)%3]*k[(i+2)%3]*n.spec.drag;
 if(n.spec.ground&&n.knuckle!=null){
 const axis=n.dir%2?0:2,side=2-axis;
 const fixed=wheels.filter(w=>w.knuckle==null&&w.dir%2===n.dir%2);
 const pivot=fixed.reduce((s,w)=>s+w.arm[axis],0)/fixed.length;
 const base=n.arm[axis]-pivot;
 if(Math.abs(base)>.1)n.ackermann=(n.arm[side]-fixed.reduce((s,w)=>s+w.arm[side],0)/fixed.length)/base*(axis===2?1:-1);
 }
 }
 }
 return {
 metric,drag,
    nodes,
    shafts,
    segments,
    mass,
    center,
    inertia,
    weight: mass * gravity,
    contacts: nodes.filter((n) => n.spec.ground && (metric||blocks[n.i].pos[1] === 0))
      .length,
  };
}
