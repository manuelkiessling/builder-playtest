import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { Vector2 } from "three";

// Thin-lens blur in the construction view. Focus follows the orbit target.
// Reject foreground taps to keep the silhouette sharp against the background.
export function lensPass(ao) {
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      tDepth: { value: null },
      pixel: { value: new Vector2() },
      focus: { value: 1 },
      range: { value: new Vector2() },
      scale: { value: 1 },
    },
    vertexShader: `varying vec2 vUv;
 void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
 uniform sampler2D tDiffuse,tDepth;
 uniform vec2 pixel,range;
 uniform float focus,scale;
 varying vec2 vUv;
 float depth(vec2 uv){
 float z=texture2D(tDepth,uv).r;
 return range.x*range.y/(range.y-z*(range.y-range.x));
 }
 void main(){
 float center=depth(vUv);
 float coc=(center-focus)/max(.1,center)*scale;
 float radius=min(max(coc,-coc*.24),5.5);
 vec3 c=texture2D(tDiffuse,vUv).rgb;
 float weights=1.;
 if(radius>.34){
 vec2 v=vec2(1.,0.);
 for(int i=0;i<16;i++){
   vec2 xy=vUv+v*pixel*radius*sqrt((float(i)+.5)/16.);
   float w=smoothstep(.72,.91,depth(xy)/center);
   c+=texture2D(tDiffuse,xy).rgb*w;
   weights+=w;
   v=mat2(-.73737,.67549,-.67549,-.73737)*v;
 }
 }
 gl_FragColor=vec4(c/weights,1.);
 }`,
  });
  pass.configure = (camera, width, height) => {
    pass.enabled = !!camera.userData.focusDistance;
    if (!pass.enabled) return;
    const u = pass.uniforms;
    u.tDepth.value = ao.beautyRenderTarget.depthTexture;
    u.pixel.value.set(1 / width, 1 / height);
    u.range.value.set(camera.near, camera.far);
    u.focus.value = camera.userData.focusDistance;
    u.scale.value = Math.min(6, (height * 0.034) / u.focus.value);
  };
  return pass;
}
