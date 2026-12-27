import * as T from "three";
import {RoundedBoxGeometry} from "three/addons/geometries/RoundedBoxGeometry.js";
import {specFor} from "../core/index.js";
import {group,box,tube} from "./shapes.js";
const finishes=new Map();
function material(color,metalness=.25,roughness=.38,opacity=1){
 const key=[color,metalness,roughness,opacity].join();
 if(!finishes.has(key))finishes.set(key,new T.MeshStandardMaterial({color,roughness,metalness,opacity,transparent:opacity<1,depthWrite:opacity===1,side:opacity<1?T.DoubleSide:T.FrontSide}));
 return finishes.get(key);
}
function fit(mesh,finish){mesh.material=finish;return mesh;}
function bar(g,mat,x,y,z,w,h,d,r=0){return fit(box(g,0,x,y,z,w,h,d,r),mat);}
function disc(g,mat,x,r,w){
 const m=fit(tube(g,0,x,0,0,r,w,r,48),mat);m.rotation.z=Math.PI/2;return m;
}
function loft(root,s,paint,trim,glass,owned){
 const [w,h,d]=s.size;
 const geo=new RoundedBoxGeometry(w,h,d,3,Math.min(w,h,d,.52)*.19);
 owned.push(geo);
 const p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
 const x=p.getX(i)/w,y=p.getY(i)/h,z=p.getZ(i)/d,t=y+.5,u=z+.5;
 p.setXYZ(i,x*(1-.12*t-.19*Math.pow(2*z,6)),t*(1-s.slope*u*u)-.5,z*(1-2*s.rake*t));
 }
 geo.computeVertexNormals();
 const shell=new T.Mesh(geo,s.finish===1?glass:s.finish===2?trim:paint);
 shell.castShadow=s.finish!==1;shell.receiveShadow=true;root.add(shell);
 if(s.finish===1){
 // Pillars and belt rail follow the tapered section, in local space.
 for(const side of [-1,1]){
 bar(root,trim,side*.479,-.467,0,.03,.066,.87);
 for(const z of [-.47,-.07,.47]){
 const end=new T.Vector3(side*(.447-.085*Math.pow(z*2,6)),.48-s.slope*(z+.5)**2,z*(1-2*s.rake)),
 start=new T.Vector3(side*(.506-.085*Math.pow(z*2,6)),-.48,z),mid=start.clone().lerp(end,.5),axis=end.sub(start);
 const beam=bar(root,trim,...mid.toArray(),.04,axis.length,.029);
 beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
 }
 }
 bar(root,paint,0,.49,0,.82,.055,1-2*s.rake);
 }
}
export function precisionMesh(b,skin,owned){
 const s=specFor(b),root=new T.Group(),yard=!!skin.lens;
 const paint=material(yard?0xac391b:0xf95422,yard?.52:.18,.29);
 const trim=material(0x1b2530,.55),rim=material(yard?0xb9b7ac:0xe2edff,.74,.27),rubber=material(0x11151b,0,.87);
 const glass=material(yard?0x162632:0x358fa6,.26,.13,.71);
 switch(s.kind){
 case "fairing":loft(root,s,paint,trim,glass,owned);break;
 case "lamp":
 bar(root,trim,0,0,0,1,1,1,.12);
 bar(root,material(b.dir===2?0xce1610:0xfff0cc,.05),0,0,.46,.91,.54,.11);
 break;
 case "wheel":{
 const axle=group(root);axle.name="axle";
 disc(axle,rubber,0,.49,.92);
 for(const side of [-1,1]){
 disc(axle,rubber,side*.46,.46,.075);
 disc(axle,rim,side*.49,.322,.032);
 disc(axle,trim,side*.51,.291,.016);
 disc(axle,rim,side*.528,.083,.045);
 for(let i=0;i<5;i++){
 const g=group(axle,side*.522);g.rotation.x=i*Math.PI*.4;
 bar(g,rim,0,.176,0,.038,.24,.046).rotation.x=.12;
 }
 }
 for(const x of [-.33,0,.33])disc(axle,rubber,x,.5,.29);
 break;
 }
 case "wing":case "flap":case "fin":{
 const g=group(root);const [w,h,d]=s.size;
 // Undo non-uniform scaling before rotating the physical hinge.
 g.scale.set(1/w,1/h,1/d);
 const pivot=group(g,0,0,s.flap?d/2:0);
 if(s.flap)pivot.name="hinge";else pivot.rotation.x=-(s.incidence||0);
 const body=group(pivot,0,0,s.flap?-d/2:0);
 bar(body,s.flap?trim:rim,0,0,0,w,h,d,Math.min(h,w)*.45);
 for(const k of [-1,1])bar(body,paint,k*w*.464,0,0,w*.044,h*1.013,d*1.002);
 break;
 }
 case "battery":
 bar(root,trim,0,0,0,1,1,1,.05);
 for(let k=-2;k<=2;k++)bar(root,rim,0,.49,k*.17,.83,.04,.05);
 break;
 case "suspension":root.add(skin.module3(b.id));disc(root,trim,0,.088,1);break;
 case "beam":bar(root,trim,0,0,0,1,1,1,.07);break;
 default:root.add(skin.module3(b.id));
 }
 root.scale.set(...s.size);return root;
}