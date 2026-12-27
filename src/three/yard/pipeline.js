import { lensPass } from "./lens.js";
import { reflect } from "./pavement.js";
import { atmosphere } from "./atmosphere.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { SMAAPass } from "three/addons/postprocessing/SMAAPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { N8AOPass } from "n8ao";

// Each renderer needs just one set of buffers per projection type. A field
// camera can change on each visit; no controllers or game snapshots live here.
const pipelines = new WeakMap();
const size = new T.Vector2();
function pipeline(renderer, scene, camera) {
  const composer = new EffectComposer(renderer);
  const ao = new N8AOPass(scene, camera, 1, 1);
  ao.setQualityMode("High");
  Object.assign(ao.configuration, {
    gammaCorrection: false,
    aoRadius: 0.47,
    distanceFalloff: 1,
    intensity: 2.9,
  });
  composer.addPass(ao);
  composer.addPass(atmosphere(ao));
  const lens = lensPass(ao);
  composer.addPass(lens);
  composer.addPass(
    new UnrealBloomPass(new T.Vector2(32, 32), 0.165, 0.58, 1.2),
  );
  // Gentle split toning and lens falloff in linear scene space. The web UI
  // stays outside this pass. Keep the centre neutral for material comparison.
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: `varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D tDiffuse;
 varying vec2 vUv;
 void main(){
 vec3 rgb=texture2D(tDiffuse,vUv).rgb;
 float luma=dot(rgb,vec3(.2126,.7152,.0722));
 rgb*=mix(vec3(.85,.96,1.035),vec3(1.04,.98,.89),smoothstep(.018,.39,luma));
 rgb=mix(vec3(luma),rgb,.91);rgb=.18*pow(max(rgb/.18,vec3(0.)),vec3(1.09));
 float d=distance(vUv,vec2(.5));
 rgb*=1.-.33*smoothstep(.22,.74,d);
 gl_FragColor=vec4(max(vec3(0.),rgb),1.);
 }`,
  });
  composer.addPass(grade);
  composer.addPass(new SMAAPass());
  composer.addPass(new OutputPass());
  let width = 0,
    height = 0;
  composer.setPixelRatio(1);
  return (scene, camera) => {
    renderer.getDrawingBufferSize(size);
    if (width !== size.x || height !== size.y) {
      width = size.x;
      height = size.y;
      composer.setSize(width, height);
    }
    ao.scene = scene;
    ao.camera = camera;
    lens.configure(camera, width, height);
    ao.configuration.aoRadius = camera.isOrthographicCamera ? 0.68 : 0.39;
    const filter = renderer.shadowMap.type;
    renderer.shadowMap.type = T.PCFShadowMap;
    try {
      reflect(renderer, scene, camera, width, height);
      composer.render();
    } finally {
      renderer.shadowMap.type = filter;
    }
  };
}
export function render(renderer, scene, camera) {
  if (!renderer.extensions.has("EXT_color_buffer_float"))
    return renderer.render(scene, camera);
  if (!pipelines.has(renderer)) pipelines.set(renderer, {});
  const key = camera.isOrthographicCamera ? "ortho" : "perspective";
  const cache = pipelines.get(renderer);
  cache[key] ??= pipeline(renderer, scene, camera);
  cache[key](scene, camera);
}
