import * as T from "three";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";

// Reuse the beauty depth and directional shadow atlas. Integrate the lit
// fraction of the view ray inside a thin layer of ground haze, in metres.
// No screen-space light centre, so shafts can also come from outside the view.
export function atmosphere(ao) {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: null },
      sunDepth: { value: null },
      inverseProjection: { value: new T.Matrix4() },
      world: { value: new T.Matrix4() },
      lightSpace: { value: new T.Matrix4() },
      sun: { value: new T.Vector3() },
      orthographic: { value: false },
      density: { value: 0.01 },
    },
    vertexShader: `varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 #include <packing>
 varying vec2 vUv;
 uniform sampler2D tDiffuse,tDepth,sunDepth;
 uniform mat4 inverseProjection,world,lightSpace;
 uniform vec3 sun;
 uniform bool orthographic;
 uniform float density;
 float noise(vec2 p){return fract(52.982*.9999*fract(dot(p,vec2(.06711056,.00583715))));}
 float sunlight(vec3 p){
   if(any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return .64;
   return step(p.z-.0004,unpackRGBAToDepth(texture2D(sunDepth,p.xy)));
 }
 void main(){
   vec3 color=texture2D(tDiffuse,vUv).rgb;
   float z=texture2D(tDepth,vUv).x;
   vec4 view=inverseProjection*vec4(vec3(vUv,z)*2.-1.,1.);
   vec3 local=view.xyz/view.w;
   vec3 eye=(world*vec4(orthographic?vec3(local.xy,0.):vec3(0.),1.)).xyz;
   vec3 ray=(world*vec4(local,1.)).xyz-eye;
   float distanceToSurface=length(ray);
   vec3 dir=ray/distanceToSurface;
   float mu=clamp(dot(dir,sun),0.,1.);
   float len=min(distanceToSurface,50.);
   vec3 begin=(lightSpace*vec4(eye,1.)).xyz;
   vec3 span=(lightSpace*vec4(dir*len,0.)).xyz;
   float scatter=0.,fog=0.;
   float jitter=noise(gl_FragCoord.xy);
   for(int i=0;i<20;i++){
     float u=(float(i)+jitter)*.05;
     float height=eye.y+u*dir.y*len;
     float mass=exp(-max(0.,height)*.34);
     scatter+=sunlight(begin+u*span)*mass;
     fog+=mass;
   }
   float depth=len*density*.05*smoothstep(0.,13.,len);
   float lit=depth*scatter;
   float phase=.48+1.85*pow(mu,7.)+6.*pow(mu,65.);
   vec3 air=vec3(.17,.225,.31)*fog*depth+vec3(1.,.61,.305)*lit*phase;
   color=color*exp(-depth*fog)+air;
   gl_FragColor=vec4(min(color,vec3(16.)),1.);
 }`,
  });
  // The shadow map is allocated by Three during the preceding beauty pass.
  const render = pass.render.bind(pass);
  pass.render = (...args) => {
    const { camera, scene } = ao;
    const light = scene.getObjectByName("late-sun");
    const u = pass.uniforms;
    u.tDepth.value = ao.beautyRenderTarget.depthTexture;
    u.sunDepth.value = light.shadow.map?.texture ?? null;
    u.lightSpace.value.copy(light.shadow.matrix);
    u.inverseProjection.value.copy(camera.projectionMatrixInverse);
    u.world.value.copy(camera.matrixWorld);
    u.sun.value.subVectors(light.position, light.target.position).normalize();
    u.orthographic.value = !!camera.isOrthographicCamera;
    u.density.value = scene.fog?.isFogExp2 ? 0.0044 : 0.006;
    render(...args);
  };
  return pass;
}
