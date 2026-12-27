import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {dirs} from './model.js'
export const V=(...a)=>new T.Vector3(...a)
const mats={},geos={}
export const group=(parent,x=0,y=0,z=0)=>{let g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function mesh(g,geo,c,x,y,z){
 let m=new T.Mesh(geo,mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.78,flatShading:true}))
 m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;g.add(m);return m
}
export function box(g,c,x,y,z,w,h,d,r=0){
 let k=[w,h,d,r];return mesh(g,geos[k]??=(r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d)),c,x,y,z)
}
function tube(g,c,x,y,z,r,h,top=r,N=16){
 let k=['c',r,h,top,N];return mesh(g,geos[k]??=new T.CylinderGeometry(top,r,h,N),c,x,y,z)
}
const ink=0x203142,metal=0x607586,pale=0xfff8de,orange=0xff6821,mint=0x41ffe1,black=0x142331
export function module3(id){
 let g=new T.Group()
 if(id<2){
 box(g,ink,0,0,0,.96,.96,.96,.09)
 for(let i=0;i<6;i++){
 let f=group(g);f.quaternion.setFromUnitVectors(V(0,0,1),V(...dirs[i]))
 box(f,id?orange:pale,0,0,.438,.85,.85,.12,.05)
 box(f,ink,0,0,.508,.56,.52,.03,.035)
 if(id){for(let j=-1;j<2;j++)box(f,mint,j*.132,0,.53,.085,.23,.03)}
 else {tube(f,metal,0,0,.537,.21,.045,.21,8).rotation.x=1.57;tube(f,ink,0,0,.562,.132,.02,.132,8).rotation.x=1.57}
 for(let k of [-1,1])for(let l of [-1,1])box(f,metal,k*.32,l*.32,.506,.053,.053,.02)
 }}
 if(id===2){
 let wheel=group(g);wheel.rotation.z=Math.PI/2
 tube(wheel,black,0,0,0,.47,.59,.47,28)
 for(let i=0;i<22;i++){let a=i*Math.PI/11;box(wheel,ink,.467*Math.sin(a),0,.467*Math.cos(a),.106,.62,.066,.015).rotation.y=a}
 for(let i of [-1,1]){tube(wheel,metal,0,i*.32,0,.33,.06);tube(wheel,orange,0,i*.37,0,.26,.055,.26,8);tube(wheel,ink,0,i*.41,0,.13,.06,.13,6)}
 }
 if(id===3||id===4){
 let f=group(g);f.rotation.x=id===3?-1.57:1.57
 box(f,ink,0,-.25,0,.8,.41,.8,.09)
 tube(f,id===4?0xffbe28:pale,0,.01,0,.34,.45,.46)
 tube(f,ink,0,.29,0,.475,.22);tube(f,id===4?0xfff69d:0x36c8ff,0,.41,0,.37,.036)
 if(id===3)tube(f,black,0,.44,0,.26,.05)
 }
 if(id===5){
 let f=group(g);f.rotation.x=1.57
 tube(f,ink,0,-.15,0,.28,.58);tube(f,orange,0,.05,0,.32,.17)
 for(let a=0;a<3;a++){let b=group(f);b.rotation.y=a*2.094;box(b,pale,.28,.25,0,.45,.08,.15,.035).rotation.x=.32}
 tube(f,metal,0,.22,0,.14,.22,.11)
 }
 return g
}
export function setup(scene){
 scene.add(new T.HemisphereLight(0xfffaff,0xacc4d9,1.88))
 let sun=new T.DirectionalLight(0xffefd2,2.38);sun.position.set(-7,16,6);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:1,far:48});sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.018;sun.shadow.bias=-.0002;scene.add(sun)
}
function batch(g){
 let bins=new Map();g.updateMatrixWorld()
 g.traverse(o=>{if(o.isMesh){let a=bins.get(o.material)||[];a.push((o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(o.matrixWorld));bins.set(o.material,a)}})
 g.clear()
 for(let [m,a] of bins){let b=new T.Mesh(mergeGeometries(a),m);b.castShadow=b.receiveShadow=true;g.add(b);a.forEach(k=>k.dispose())}
}
export const sites=[[-6,0,3.8],[.4,0,-7.2],[6.3,0,.5]]
export function landscape(scene){
 let seed=547,R=()=>((seed=seed*16807%2147483647)/2147483647)
 let g=group(scene)
 scene.background=new T.Color(0x74c9d3);scene.fog=new T.FogExp2(0x9fe0ea,.008)
 box(g,0x40b8c5,0,-1.62,0,180,.2,180)
 for(let i=0;i<800;i++)box(g,R()<.5?0x83dfdb:0x49c7ce,(R()-.5)*68,-1.505,(R()-.5)*68,.25+R()*1.6,.01,.04+R()*.09)
 for(let x=-11;x<=11;x++)for(let z=-11;z<=11;z++){
 let r=Math.hypot(x,z)+R()*.93
 if(r>10.9)continue
 let y=r<9?-.22:-.38-R()*.5
 box(g,0x716757,x,y-1.08,z,1.02,2,1.02)
 box(g,r>9.45?0xeac88c:[0x91bd65,0x96c569,0x9dc66b,0x94c267][Math.floor(R()*4)],x,y-.08,z,1.005,.22,1.005)
 if(r<5||sites.some(([a,,b])=>Math.hypot(a-x,b-z)<1.9))continue
 if(r<9.5&&R()<.28&&(z+x*.58<2||Math.abs(x)>7)){
 let h=1.3+R()*2.2;tube(g,0x755338,x,y+h*.19,z,.13,h*.47,.11,7)
 for(let i=0;i<3;i++)tube(g,[0x196357,0x248261,0x3e9b60][i],x,y+h*(.48+i*.19),z,h*(.28-i*.048),h*.52,0,7)
 }else if(R()<.26){
 let d=.18+R()*.52;mesh(g,new T.DodecahedronGeometry(d),R()<.5?0x849292:0xb8b8a2,x,y,z).rotation.x=R()*3
 }else if(r<9.4)for(let k=0;k<4;k++)box(g,k===3&&R()<.35?0xffd24b:0x629f52,x+R()*.45,y+.085,z+R()*.42,.071,.12+R()*.23,.065).rotation.z=R()-.5
 }
 for(let i=0;i<50;i++){
 let a=R()*6.28,d=11.6+R()*3,h=.3+R()*.78
 mesh(g,new T.DodecahedronGeometry(h),0x6a8583,Math.cos(a)*d,-1.6,Math.sin(a)*d)
 }
 box(g,ink,0,-.19,0,8.35,.32,8.35,.06)
 for(let x=-3;x<=3;x++)for(let z=-3;z<=3;z++){
 box(g,(x+z)%2?0x87969a:0x8c9da1,x,-.07,z,.986,.14,.986,.018)
 for(let i of [-1,1])box(g,metal,x+i*.4,.003,z+.4,.04,.008,.04)
 }
 for(let i=0;i<4;i++){
 let f=group(g);f.rotation.y=i*1.57
 box(f,metal,0,-.065,3.78,7.63,.13,.53)
 box(f,pale,0,.008,3.54,6.85,.012,.05)
 for(let j of [-1,1]){
 box(f,ink,j*2.86,.013,3.83,1.32,.02,.31)
 for(let k=0;k<5;k++)box(f,0xffbd33,j*2.86+k*.25-.5,.028,3.83,.135,.012,.3).rotation.y=.38}
 box(f,0xffa428,3.81,.045,3.81,.58,.23,.58,.045)
 box(f,ink,3.81,.18,3.81,.33,.07,.33)
 box(f,mint,3.81,.22,3.81,.23,.03,.23)
 }
 sites.forEach(([x,y,z],i)=>{
 let f=group(g,x,-.13,z)
 box(f,0xb3986d,0,-.05,0,2.9,.13,2.55,.05)
 if(!i){for(let k=0;k<7;k++){
 let b=group(f,R()-.5,k*.15,R()-.5);b.rotation.y=R()*2
 for(let h of [-1,1])box(b,k%2?0x8c4f38:metal,0,.1+h*.065,0,1.96,.055,.38)
 box(b,ink,0,.1,0,1.96,.12,.08)
 }}
 if(i===1)for(let k=0;k<16;k++){
 let r=.3+R()*.55;mesh(f,new T.DodecahedronGeometry(r),[0xab5233,0xff8837,0x8c4b35,0xdb7137][k%4],(R()-.5)*1.8,R()*.7,(R()-.5)*1.3).rotation.z=R()*4}
 if(i===2)for(let k=0;k<3;k++)for(let j=0;j<=k;j++){
 let t=group(f,(k-1)*.84,j*.35+.2,k%2-.5)
 tube(t,black,0,0,0,.48,.34);tube(t,metal,0,.18,0,.28,.02);tube(t,ink,0,.2,0,.21,.02)
 for(let a=0;a<16;a++)box(t,ink,.47*Math.sin(a*.393),0,.47*Math.cos(a*.393),.15,.32,.08).rotation.y=a*.393}
 })
 batch(g)
}
