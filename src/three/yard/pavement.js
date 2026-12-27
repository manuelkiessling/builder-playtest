import * as T from "three";

// Patches of standing water on sealed concrete and damp grooves in the
// asphalt. Noise lives in world space and is independent of the tiled maps.
const surfaceNoise = `
varying vec3 yardPoint;
float grit(vec2 p){
 vec3 h=fract(p.xyx*vec3(.1031,.1030,.0973));
 h+=dot(h,h.yzx+33.33);
 return fract((h.x+h.y)*h.z);
}
float patchNoise(vec2 p){
 vec2 a=floor(p),b=fract(p);
 b=b*b*(3.-2.*b);
 return mix(mix(grit(a),grit(a+vec2(1,0)),b.x),mix(grit(a+vec2(0,1)),grit(a+vec2(1)),b.x),b.y);
}
float film(vec2 p){
 mat2 turn=mat2(.8,.6,-.6,.8);
 return .57*patchNoise(p)+.25*patchNoise(turn*p*3.1)
     +.13*patchNoise(p*10.4)+.05*patchNoise(turn*p*34.);
}`;
const materials = new WeakMap();
export function wetSurface(material, scene) {
  const polished = !!scene;
  const mirror = { value: null },
    project = { value: new T.Matrix4() },
    available = { value: 0 };
  if (polished) materials.set(scene, { material, mirror, project, available });
  material.customProgramCacheKey = () => (polished ? "pool" : "road");
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 yardPoint;\n" +
      shader.vertexShader.replace(
        "#include <worldpos_vertex>",
        `#include <worldpos_vertex>
 yardPoint=(modelMatrix*vec4(transformed,1.)).xyz;`,
      );
    Object.assign(shader.uniforms, { mirror, project, available });
    shader.fragmentShader =
      surfaceNoise +
      `
 uniform sampler2D mirror;
 uniform mat4 project;
 uniform float available;
 ` +
      shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <roughnessmap_fragment>",
      `#include <roughnessmap_fragment>
 vec2 pos=yardPoint.xz;
 float water=film(pos*vec2(.61,.78)+vec2(5.,39.));
 float damp=smoothstep(.35,.68,water);
 float pool=smoothstep(.60,.655,water);
 diffuseColor.rgb*=mix(1.0,.38,damp);
 roughnessFactor=mix(roughnessFactor, .31,damp*.76);
 ${
   polished
     ? "roughnessFactor=mix(roughnessFactor,.115,pool);"
     : `
 float tram=exp(-pow(abs(abs(pos.x)-1.96)*1.95,2.));
 diffuseColor.rgb*=1.-.235*tram;
 roughnessFactor*=1.-.24*tram;
 `
 }`,
    );
    if (polished) {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <normal_fragment_maps>",
          `#include <normal_fragment_maps>
 normal=normalize(mix(normal,nonPerturbedNormal,.88*pool));`,
        )
        .replace(
          "#include <opaque_fragment>",
          `
 vec4 ref=project*vec4(yardPoint,1.);
 vec2 coords=ref.xy/ref.w*.5+.5;
 float edge=clamp(min(min(coords.x,1.-coords.x),min(coords.y,1.-coords.y))*20.,0.,1.);
 vec3 n=inverseTransformDirection(normal,viewMatrix);
 vec3 image=texture2D(mirror,coords+n.xz*.08,1.3).rgb;
 float fresnel=.06+.76*pow(1.-clamp(dot(n,normalize(cameraPosition-yardPoint)),0.,1.),4.);
 outgoingLight=mix(outgoingLight,min(image,vec3(6.)),available*edge*fresnel*pool);
 #include <opaque_fragment>`,
        );
    }
  };
}
// A mirrored camera sees the actual modules, including animated parts. The
// thin floor stays hidden during this render to avoid read/write feedback.
const reflections = new WeakMap();
export function reflect(renderer, scene, camera, width, height) {
  const state = materials.get(scene);
  if (!state) return;
  state.available.value = 0;
  if (!camera.isPerspectiveCamera || camera.position.y <= 0.1) return;
  if (!reflections.has(renderer)) {
    const buffer = new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    });
    reflections.set(renderer, { buffer, eye: new T.PerspectiveCamera() });
  }
  const { buffer, eye } = reflections.get(renderer);
  buffer.setSize(Math.ceil(width * 0.5), Math.ceil(height * 0.5));
  const reflect = new T.Vector3(1, -1, 1);
  eye.position.copy(camera.position).multiply(reflect);
  eye.up.set(0, 1, 0).applyQuaternion(camera.quaternion).multiply(reflect);
  eye.lookAt(
    camera
      .getWorldDirection(new T.Vector3())
      .multiply(reflect)
      .add(eye.position),
  );
  eye.projectionMatrix.copy(camera.projectionMatrix);
  eye.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  eye.updateMatrixWorld();
  state.project.value.multiplyMatrices(
    eye.projectionMatrix,
    eye.matrixWorldInverse,
  );
  const previous = renderer.getRenderTarget();
  state.material.visible = false;
  try {
    renderer.setRenderTarget(buffer);
    renderer.render(scene, eye);
    state.mirror.value = buffer.texture;
    state.available.value = 1;
  } finally {
    state.material.visible = true;
    renderer.setRenderTarget(previous);
  }
}
