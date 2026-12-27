import { instrument } from "./cockpit.js";

// A connected stress case for selecting individual, mirrored and grouped
// actuators. Uses the ordinary part catalogue and unmodified supply limits.
export function rotorLab() {
  const blocks = [];
  const lift = instrument("dial", 0);
  lift.name = "Lift";
  for (let z = -2; z <= 2; z++)
    for (let x = -2; x <= 2; x++) {
      if ((x && z) || (!x && z === 2))
        blocks.push({
          id: 5,
          dir: 4,
          pos: [x, 0, z],
          uid: "hub-" + x + "-" + z,
        });
      else blocks.push({ id: 1, dir: 0, pos: [x, 0, z] });
    }
  blocks.push({ id: 6, dir: 0, pos: [0, 1, 0], board: [lift] });
  return blocks;
}

// An editable set of ordinary blocks. All behaviour comes from the same
// mechanical ports and aerodynamic surfaces used by custom builds.
export function wingLab() {
  const blocks = [];
  const put = (id, x, z, y = 0) => blocks.push({ id, pos: [x, y, z], dir: 0 });
  put(1, 0, 0);
  put(6, 0, 0, 1);
  put(1, 0, -1);
  put(0, 0, -2);
  put(0, 0, -3);
  put(12, 0, -3, 1);
  put(0, 0, 1);
  put(0, 0, 2);
  for (const side of [-1, 1]) {
    for (let i = 1; i <= 4; i++) put(10, i * side, 0);
    put(11, 3 * side, -1);
    put(3, side, -1);
    put(10, side, -3);
    put(11, side, -4);
  }
  put(2, -2, 1);
  put(2, 2, 1);
  put(2, 0, -4);
  return blocks;
}

export function chassisLab() {
  const blocks = [];
  const put = (id, x, z, dir = 0, y = 0) =>
    blocks.push({ id, pos: [x, y, z], dir });
  put(1, 0, 0);
  put(6, 0, 0, 0, 1);
  put(7, 0, -3, 1);
  put(13, 0, -2, 3);
  put(14, 0, -1);
  put(0, 0, 1);
  for (const side of [-1, 1]) {
    put(16, side, -1);
    put(9, side, 1);
    for (const z of [-1, 1]) {
      put(2, side * 2, z);
      put(15, side * 2, z, 0, 1);
    }
  }
  return blocks;
}

import { resolveMounts } from "./assembly.js";
function jig(){
 const blocks=[];
 function mount(id,parent,face,values={},slide=[0,0,0],dir=0){
 const key=blocks.length+1;
 blocks.push({id,dir,pos:[0,-.18,0],m:{key,parent,face,slide,...values}});
 return key;
 }
 function finish(){
 const error=resolveMounts(blocks);
 if(error)throw new Error(error);
 return blocks;
 }
 return {blocks,mount,finish};
}
export function precisionBlank(){
 const {mount,finish}=jig();
 mount(1);return finish();
}
export function roadLab(){
 const {mount,finish}=jig();
 const frame=mount(1),rear=mount(14,frame,2),front=mount(0,frame,0);
 const gears=mount(13,rear,2,{},undefined,3);
 mount(7,gears,2,{},undefined,1);
 mount(6,frame,4,{},[0,0,-.05]);
 for(const face of [1,3]){
 for(const base of [front,rear]){
 const shaft=mount(8,base,face,{width:base===front?.16:.26});
 const spring=mount(15,shaft,face,{spring:base===rear?39000:29000});
 const hub=base===front?mount(9,spring,face):spring;
 const brake=mount(16,hub,face,{brake:base===front?1300:920});
 mount(2,brake,face);
 }
 }
 const sill=mount(17,frame,4,{width:1.28,height:.53,depth:4.34,rake:.035,inset:.25,slope:0},[0,0,-.05]);
 const deck=mount(17,sill,4,{width:1.82,height:.19,depth:4.36,rake:.027,slope:.22});
 mount(17,sill,4,{width:1.76,height:.51,depth:1.58,inset:.51,rake:.02,slope:0});
 mount(17,sill,5,{width:1.78,height:.075,depth:1.58,finish:2,slope:0});
 const glass=mount(17,deck,4,{width:1.58,height:.48,depth:2.68,rake:.27,finish:1,slope:0},[0,0,-.16]);
 mount(17,glass,4,{width:1.4,height:.06,depth:1.32,rake:.08,slope:.1});
 for(const end of [0,2]){
 const cap=mount(17,sill,end,{width:1.74,height:.48,depth:.57,inset:.56,rake:.04,slope:0},[0,.01,0],end);
 mount(17,cap,end,{width:1.12,height:.14,depth:.05,finish:2,rake:.07,slope:0},[0,.06,0],end);
 mount(17,cap,5,{width:1.75,height:.08,depth:.56,finish:2,slope:0});
 }
 for(const sign of [-1,1]){
 mount(4,deck,0,{},[sign*.58,-.045,0]);
 mount(4,deck,2,{},[sign*.58,-.03,0],2);
 }
 return finish();
}
export function airLab(){
 const {blocks,mount,finish}=jig();
 const body=mount(1,null,0,{width:.82,height:.52,depth:4.4});
 blocks[0].pos[1]=.32;
 const boom=mount(0,body,2,{width:.23,height:.21,depth:1.75});
 mount(6,body,4,{},[0,0,.65]);
 mount(12,boom,4,{},[0,0,-.2]);
 for(const face of [1,3]){
 const wing=mount(10,body,face,{},[0,.12,-.19]);
 mount(11,wing,2,{span:4.8,flap:12});
 const tail=mount(10,boom,face,{span:1.5,chord:.7,incidence:1.5},[0,0,-.38]);
 mount(11,tail,2,{span:1.48});
 mount(3,body,face,{force:1650},[0,-.05,-1.78]);
 const leg=mount(0,body,5,{width:.16,height:.31,depth:.19},[(face===1?1:-1)*.34,0,-.63]);
 const shaft=mount(8,leg,face,{width:.44},[0,-.15,0]);
 const brake=mount(16,shaft,face,{brake:550});
 mount(2,brake,face,{radius:.25,width:.135});
 }
 const leg=mount(0,body,5,{width:.14,height:.31,depth:.15},[-.225,0,1.58]);
 const hub=mount(9,leg,1,{steer:15},[0,-.15,0]);
 mount(2,hub,1,{radius:.25,width:.11});
 const skin=mount(17,body,4,{width:1.04,height:.91,depth:5.96,inset:.69,rake:.085,slope:.18});
 mount(17,skin,4,{width:.89,height:.65,depth:2.63,rake:.3,finish:1,slope:0},[0,0,.55]);
 mount(17,boom,4,{width:.4,height:.46,depth:2.39,inset:.3,rake:.18,slope:.28});
 return finish();
}
