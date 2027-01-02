import * as T from "three";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import type { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { high } from "./realism";

// Screen-space contact shading, height fog and depth-reprojected camera motion.
export function lens(composer: EffectComposer, camera: T.PerspectiveCamera) {
  for (const target of [composer.renderTarget1, composer.renderTarget2]) {
    target.depthTexture = new T.DepthTexture(target.width, target.height);
  }
  const pass = new ShaderPass({
    uniforms: {
      tDiffuse: { value: null },
      depthTex: { value: null },
      invVP: { value: new T.Matrix4() },
      lastVP: { value: new T.Matrix4() },
      eye: { value: new T.Vector3() },
      tint: { value: new T.Color() },
      motion: { value: 0 },
      density: { value: 0 },
    },
    vertexShader: `varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 v;
      uniform sampler2D tDiffuse,depthTex;
      uniform mat4 invVP,lastVP;
      uniform vec3 eye,tint;
      uniform float motion,density;
      vec3 pointAt(vec2 uv){
        vec4 p=invVP*vec4(vec3(uv,texture2D(depthTex,uv).r)*2.-1.,1.);
        return p.xyz/p.w;
      }
      void main(){
        vec3 p=pointAt(v), ray=p-eye;
        float dist=length(ray);
        vec3 col=texture2D(tDiffuse,v).rgb;
        vec3 n=normalize(cross(dFdx(p),dFdy(p)));
        if(dist<85.){
          float occ=0.;
          vec2 pixel=1./vec2(textureSize(depthTex,0));
          for(int i=0;i<${high ? 8 : 4};i++){
            float a=float(i)*2.39996;
            vec3 delta=pointAt(v+pixel*vec2(cos(a),sin(a))*(3.+float(i))*clamp(10./dist,0.5,2.))-p;
            float d=max(length(delta),0.0001);
            occ+=max(dot(n,delta/d)-0.12,0.)*(1.-smoothstep(0.1,1.3,d));
          }
          vec4 old=lastVP*vec4(p,1.);
          vec2 velocity=clamp(v-(old.xy/max(old.w,0.01)*0.5+0.5),-0.017,0.017)*motion;
          if(length(velocity)>0.0004){
            for(int i=1;i<=4;i++) col+=texture2D(tDiffuse,v-velocity*float(i)*0.25).rgb;
            col*=0.2;
          }
          col*=1.-occ*${high ? "0.065" : "0.10"};
        }
        float lengthFog=min(dist,55.);
        float sum=0.;
        for(int i=0;i<${high ? 8 : 4};i++){
          vec3 q=eye+normalize(ray)*lengthFog*((float(i)+0.5)/${high ? "8." : "4."});
          sum+=exp(-max(q.y,0.)*0.32)*(0.8+0.2*sin(q.x*0.45+q.z*0.3));
        }
        col=mix(col,tint,1.-exp(-density*lengthFog*sum/${high ? "8." : "4."}));
        float l=dot(col,vec3(0.2126,0.7152,0.0722));
        col=mix(vec3(l),col,1.055)*mix(vec3(0.97,1.,1.035),vec3(1.05,1.01,0.96),smoothstep(0.1,0.85,l));
        gl_FragColor=vec4(max(col,vec3(0.)),1.);
      }`,
  });
  composer.addPass(pass);
  const vp = new T.Matrix4();
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let previous = "";
  return (scene: T.Scene, mode: string) => {
    const u = pass.uniforms;
    camera.updateMatrixWorld();
    u.depthTex.value = composer.readBuffer.depthTexture;
    u.eye.value.copy(camera.position);
    u.lastVP.value.copy(vp);
    vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    u.invVP.value.copy(vp).invert();
    u.motion.value = high && !reduced.matches && previous === mode ? 0.32 : 0;
    previous = mode;
    u.tint.value.copy(scene.fog?.color ?? new T.Color(0xffffff));
    u.density.value = mode === "combat" ? 0.005 : 0.003;
  };
}
