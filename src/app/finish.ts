import { accent, coverage } from "./vessel";
import * as T from "three";
import type { Design } from "./studio";
import { bodyHeight } from "./sculpt";

// Sample the clay in local coordinates so the pattern turns with the wheel
// and continues across the join between a mug and its handle.
const surface = new WeakMap<T.MeshStandardMaterial, T.Vector3>();
export function finish(material: T.MeshStandardMaterial, d: Design) {
  material.color.set(d.glaze);
  material.roughness = 0.83 - 0.0075 * d.Gloss;
  let settings = surface.get(material);
  if (!settings) {
    settings = new T.Vector3();
    surface.set(material, settings);
    const secondary = new T.Color();
    material.userData.secondary = secondary;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.secondaryGlaze = { value: secondary };
      shader.uniforms.finishSettings = { value: settings };
      shader.vertexShader =
        "varying vec3 clayPosition;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
      #include <begin_vertex>
      clayPosition=position;
    `,
        );
      shader.fragmentShader =
        "varying vec3 clayPosition;\nuniform vec3 finishSettings;uniform vec3 secondaryGlaze;\n" +
        shader.fragmentShader
          .replace(
            "#include <color_fragment>",
            `
      #include <color_fragment>
      float level=clayPosition.y/finishSettings.x;
      float pattern=finishSettings.y;
      float amount=finishSettings.z;
      if(pattern==1.0){
        vec3 cell=clayPosition*36.0;
        vec3 seed=fract(floor(cell)*vec3(.1031,.1030,.0973));
        seed+=dot(seed,seed.yzx+33.33);
        vec3 rnd=fract((seed.xxy+seed.yxx)*seed.zyx);
        float dist=length(fract(cell)-(.24+.52*rnd));
        float radius=.07+.17*rnd.y;
        float aa=min(.12,fwidth(dist)*.5);
        float fleck=1.-smoothstep(radius-aa,radius+aa+.001,dist);
        vec3 mineral=mix(vec3(.055,.022,.012),vec3(.84,.62,.36),step(.86,rnd.x));
        diffuseColor.rgb=mix(diffuseColor.rgb,mineral,fleck*.9);
      }else if(pattern==2.0){
        float edge=amount+(.02*sin(clayPosition.x*12.+clayPosition.z*8.)+.009*sin(clayPosition.z*26.))*smoothstep(0.,.05,min(amount,1.-amount));
 float dip=amount<=0.?0.:amount>=1.?1.:1.-smoothstep(edge-.006,edge+.006,level);
 diffuseColor.rgb=mix(diffuseColor.rgb,secondaryGlaze,dip);
 }else if(pattern==3.0){
 float edge=amount<=0.?0.:amount>=1.?1.:smoothstep(1.-amount-.004,1.-amount+.004,level);
 diffuseColor.rgb=mix(diffuseColor.rgb,secondaryGlaze,edge);
      }
    `,
          )
          .replace(
            "#include <opaque_fragment>",
            `
      // Soft window reflections on the glaze, broader and fainter on satin.
      vec3 reflected=reflect(-normalize(vViewPosition),normal);
      float gloss=1.-roughnessFactor;
      float blur=.055+.31*roughnessFactor;
      vec2 pane=(reflected.xy-vec2(-.76,-.08))/vec2(blur,.57);
      float windowLight=exp(-dot(pane,pane))*smoothstep(-.15,.3,reflected.z);
      outgoingLight+=vec3(1.,.94,.82)*windowLight*pow(gloss,3.)*.72;
      #include <opaque_fragment>
    `,
          );
    };
  }
  settings.set(bodyHeight(d), d.pattern ?? 0, coverage(d) / 100);
  material.userData.secondary.set(accent(d));
}
