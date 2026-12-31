// Ortak yardımcılar: rastgelelik, gürültü, paylaşılan uniformlar, malzeme yaması
import * as THREE from 'three';
import { hf } from './sade.js';

export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const wrapPi = a => Math.atan2(Math.sin(a), Math.cos(a));

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// Döşenebilir değer gürültüsü (0..1)
export function tileNoise(size, cells, seed, oct = 5) {
  const out = new Float32Array(size * size); let amp = 1, sum = 0;
  for (let o = 0; o < oct; o++) {
    const n = cells << o, r = rng(seed + o * 97), g = new Float32Array(n * n).map(() => r());
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const fx = x / size * n, fy = y / size * n, ix = fx | 0, iy = fy | 0;
      let tx = fx - ix, ty = fy - iy; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
      const jx = (ix + 1) % n, jy = (iy + 1) % n;
      out[y * size + x] += amp * lerp(lerp(g[iy * n + ix], g[iy * n + jx], tx), lerp(g[jy * n + ix], g[jy * n + jx], tx), ty);
    }
    sum += amp; amp *= .5;
  }
  for (let i = 0; i < out.length; i++) out[i] /= sum;
  return out;
}

// Bütün malzemelerin paylaştığı uniformlar
export const U = {
  uTime: { value: 0 }, uNight: { value: 0 }, uLit: { value: 0 },
  uSun: { value: new THREE.Vector3(0, 1, 0) }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() },
  uGlow: { value: new THREE.Color() }, uFogD: { value: .00032 }, uWet: { value: 0 }, uCam: { value: new THREE.Vector3() },
  uSunCol: { value: new THREE.Color() }, uAmb: { value: new THREE.Color() }, uDal: { value: 1 }
};

export const SKY_GLSL = /* glsl */`
uniform vec3 uSun,uZen,uHor,uGlow,uCam,uSunCol,uAmb; uniform float uTime,uNight,uLit,uFogD,uWet;
vec3 skyBase(vec3 d){
  float h=max(d.y,0.), s=max(dot(d,uSun),0.);
  vec3 c=mix(uHor,uZen,1.-exp(-h*4.2));
  float az=max(dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5)),0.);
  c+=uGlow*(pow(az,4.)*.27*exp(-h*5.5)+pow(s,12.)*.20+pow(s,90.)*.38);
  return c;
}
vec3 applyFog(vec3 col,vec3 wp){
  vec3 v=wp-uCam; float L=length(v); v/=max(L,.001);
  float hf=exp(-max(min(wp.y,uCam.y),0.)*.0045);
  float f=1.-exp(-pow(L*uFogD*(.55+.45*hf),1.35));
  return mix(col,skyBase(normalize(vec3(v.x,max(v.y,.015),v.z))),clamp(f,0.,1.));
}`;

// Hafif modda cam, ıslak taş ve metal için gökyüzünden ucuz yansıma
const HF_YANSI = `\nif(roughnessFactor<.5){ vec3 hv=normalize(vWP-uCam),hn=normalize(normal*mat3(viewMatrix)); float hg=1.-roughnessFactor*2.; vec3 hr=reflect(hv,hn); hr.y=abs(hr.y)+.02; reflectedLight.indirectSpecular+=skyBase(normalize(hr))*mix(vec3(.05+.95*pow(1.-saturate(dot(-hv,hn)),5.)),diffuseColor.rgb*.7,metalnessFactor)*hg; }`;
// Standart malzemeye yönlü sis ve isteğe bağlı ek kod enjekte eder
export function patch(mat, o = {}) {
  mat.fog = false;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.uniforms || {});
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP;uniform float uTime;\n${o.vPars || ''}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${o.vert || ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 wq=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wq=instanceMatrix*wq;
        #endif
        vWP=(modelMatrix*wq).xyz; }`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vWP;\n${SKY_GLSL}\n${o.fPars || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${o.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${o.rough || ''}\nif(uWet>0.){
#ifdef FLAT_SHADED
vec3 nw=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
#else
vec3 nw=normalize(vNormal);
#endif
float up=max(0.,dot(nw,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))); float pd=sin(vWP.x*.61+sin(vWP.z*.37)*1.7)*sin(vWP.z*.53+sin(vWP.x*.29)*1.9); float wt=uWet*smoothstep(.75,.97,up); roughnessFactor=mix(roughnessFactor,mix(roughnessFactor*.45,.05,smoothstep(.0,.55,pd)),wt); diffuseColor.rgb*=1.-uWet*(.18+.30*smoothstep(.75,.97,up)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${o.normal || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${o.emissive || ''}`)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>\n${o.ao || ''}${hf.on ? HF_YANSI : ''}`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\ngl_FragColor.rgb=applyFog(gl_FragColor.rgb,vWP);`);
  };
  mat.customProgramCacheKey = () => o.key || 'base';
  return mat;
}
