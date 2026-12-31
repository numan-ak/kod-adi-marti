// Deniz: Gerstner dalgaları, düzlemsel yansıma, kıyı köpüğü, dümen suyu
import * as THREE from 'three';
import { U, SKY_GLSL, rng, clamp } from './util.js';
import { sdfG, NX, NZ, X0, Z0, CELL } from './geo.js';
const WAVES = [[.86, .5, 23, .13], [.98, -.17, 14, .085], [.5, .86, 8.5, .05], [.73, -.68, 5.3, .03]]; // yön, boy, genlik
export function waveY(x, z, t) { let y = 0; for (const [a, b, l, A] of WAVES) { const k = 6.2832 / l; y += A * Math.sin(k * (a * x + b * z) - Math.sqrt(9.8 * k) * t); } return y * U.uDal.value; }
function normalTex(n) {
  const r = rng(5), h = new Float32Array(n * n), T = 6.2832 / n, w = [];
  for (let i = 0; i < 70; i++) { const m = 2 + r() * r() * 26, a = r() * 6.283 * .5 - .8 + (r() < .25 ? 3.14 : 0); const kx = Math.round(Math.cos(a) * m), ky = Math.round(Math.sin(a) * m); if (kx || ky) w.push([kx, ky, r() * 6.283, 1 / Math.pow(Math.hypot(kx, ky), 1.25)]); }
  for (const [kx, ky, p, A] of w) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] += A * Math.sin((kx * x + ky * y) * T + p);
  const d = new Uint8Array(n * n * 4), s = n / 256 * 2.6;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = y * n + x, dx = h[y * n + (x + 1) % n] - h[y * n + (x + n - 1) % n], dy = h[((y + 1) % n) * n + x] - h[((y + n - 1) % n) * n + x]; d[i * 4] = clamp(127.5 - dx * s * 127, 0, 255); d[i * 4 + 1] = clamp(127.5 - dy * s * 127, 0, 255); d[i * 4 + 2] = clamp(127 + h[i] * 38, 0, 255); d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export class Water {
  constructor(scene, q, noise) {
    this.q = q; const sd = new Uint8Array(NX * NZ * 4); for (let i = 0; i < NX * NZ; i++) { sd[i * 4] = clamp(128 + sdfG[i] * 1.6, 0, 255); sd[i * 4 + 3] = 255; }
    const st = new THREE.DataTexture(sd, NX, NZ); st.magFilter = st.minFilter = THREE.LinearFilter; st.needsUpdate = true;
    this.rt = q.mirror ? new THREE.WebGLRenderTarget(16, 16, { type: THREE.HalfFloatType, samples: 0 }) : null;
    // Kameraya yakın sık, uzakta seyrek halka ağı
    const rings = q.low ? 60 : 110, seg = q.low ? 90 : 160, pos = [0, 0, 0], idx = [];
    for (let i = 1; i <= rings; i++) { const r = 1.2 * i + Math.pow(i / rings, 7) * 14000 + Math.pow(i / rings, 3) * 260; for (let j = 0; j < seg; j++) { const a = j / seg * 6.28319; pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); } }
    for (let j = 0; j < seg; j++) idx.push(0, 1 + (j + 1) % seg, 1 + j);
    for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) { const a = 1 + i * seg + j, b = 1 + i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    this.wakes = Array.from({ length: 6 }, () => new THREE.Vector4(1e6, 0, 0, 0)); this.wakeL = new Array(6).fill(0);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { ...U, uNm: { value: normalTex(q.low ? 256 : 512) }, uN: { value: noise }, uSd: { value: st }, uR: { value: this.rt?.texture || null }, uRM: { value: new THREE.Matrix4() }, uShadowDim: { value: 1 } },
      defines: q.mirror ? { MIRROR: 1 } : {},
      vertexShader: `uniform float uTime,uDal; uniform vec3 uCam; varying vec3 vWP; varying float vH;
 ${'#ifdef MIRROR\nuniform mat4 uRM; varying vec4 vR;\n#endif'}
        void main(){ vec3 p=(modelMatrix*vec4(position,1.)).xyz; float d=length(p.xz-uCam.xz); float f=smoothstep(170.,20.,d); float y=0.; vec2 o=vec2(0.);
        ${WAVES.map(([a, b, l, A]) => { const k = 6.2832 / l; return `{ float ph=${k.toFixed(5)}*dot(vec2(${a.toFixed(3)},${b.toFixed(3)}),p.xz)-${Math.sqrt(9.8 * k).toFixed(4)}*uTime; y+=${A.toFixed(3)}*sin(ph); o+=vec2(${a.toFixed(3)},${b.toFixed(3)})*${(A * .8).toFixed(3)}*cos(ph);}`; }).join('\n')}
        y*=uDal; o*=uDal; vH=y*f; p.y+=y*f; p.xz+=o*f; vWP=p;
        #ifdef MIRROR
        vR=uRM*vec4(p.x,0.,p.z,1.);
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec3 vWP; varying float vH; uniform sampler2D uNm,uN,uSd; ${SKY_GLSL}
        #ifdef MIRROR
        uniform sampler2D uR; varying vec4 vR;
        #endif
        void main(){ vec2 w=vWP.xz; vec3 v=uCam-vWP; float D=length(v); v/=D; float t=uTime;
          float far=smoothstep(60.,1400.,D);
          vec3 a=texture2D(uNm,w*.034+vec2(-.011,.007)*t).xyz, b=texture2D(uNm,w.yx*.0091+vec2(.004,-.0036)*t).xyz, c=texture2D(uNm,w*.117+vec2(.021,-.034)*t).xyz, e=texture2D(uNm,w*.0021+vec2(-.0011,.0007)*t).xyz;
          float gust=texture2D(uN,w*.0011+vec2(-.0014,.0008)*t).r; gust=smoothstep(.32,.68,gust);
          vec2 n=(a.xy-.5)*.62+(b.yx-.5)*.52+(c.xy-.5)*.42*exp(-D*.012)+(e.xy-.5)*.4*far; n*=mix(.5,1.05,gust)*mix(1.,.62,far);
          vec3 N=normalize(vec3(n.x,1.,n.y));
          float nv=max(dot(N,v),0.03); float F=.02+.98*pow(1.-nv,5.); F=mix(F,min(F,.62),far*.8+.1);
          vec3 r=reflect(-v,N); r.y=abs(r.y)+.02; vec3 refl=skyBase(normalize(r));
          #ifdef MIRROR
          vec2 ru=vR.xy/vR.w; vec2 off=n*vec2(.11,.28)*clamp(90./D+.10,.0,1.); vec3 m=texture2D(uR,clamp(ru+vec2(off.x,-abs(off.y)*.8+.0),.002,.998)).rgb; refl=mix(refl,m,.92);
          #endif
          vec2 su=(w-vec2(${X0.toFixed(1)},${Z0.toFixed(1)}))/${CELL.toFixed(1)}; su=(su+.5)/vec2(${NX}.,${NZ}.); float sd=(texture2D(uSd,su).r*255.-128.)/1.6;
          float sh=smoothstep(-55.,0.,sd);
          float day=dot(uAmb,vec3(.33));
          vec3 deep=mix(vec3(.0055,.026,.038),vec3(.016,.060,.062),sh)*uAmb*1.05; 
          float sss=pow(max(dot(-v,uSun)*.5+.5,0.),3.)*max(vH+.12,0.); deep+=vec3(.022,.095,.085)*sss*uSunCol*.17;
          deep+=vec3(.006,.017,.018)*uSunCol*max(uSun.y,0.)*(.5+gust*.4);
          vec3 col=mix(deep,refl,F);
          // güneş pırıltısı
          vec3 hv=normalize(uSun+v); float nh=max(dot(N,hv),0.); float sp=mix(420.,90.,far); float spec=pow(nh,sp)*(sp+8.)*.028; col+=uSunCol*min(spec,mix(3.2,9.,far))*.5*smoothstep(-.05,.02,uSun.y);
          vec3 md=normalize(vec3(-uSun.x*.9+.15,max(.42,-uSun.y),-uSun.z+.35)); col+=vec3(.5,.58,.75)*uNight*min(pow(max(dot(N,normalize(md+v)),0.),220.)*1.1,1.2)*uNight;
          // köpük
          float fn=texture2D(uN,w*.055+n*.12+t*.004).r*.6+texture2D(uN,w*.21-t*.006).r*.4;
          float edge=smoothstep(-4.2-2.2*sin(t*.7+w.x*.05+w.y*.04),-.3,sd); float foam=edge*smoothstep(.50,.70,fn+edge*.07)*.62;
          foam+=smoothstep(.17,.27,vH)*smoothstep(.55,.72,fn)*.55+smoothstep(.74,.86,gust*.5+c.z*.6)*smoothstep(.6,.72,fn)*.35*exp(-D*.004);
          col=mix(col,(uAmb*.62+uSunCol*.2*max(uSun.y+.12,0.)),clamp(foam,0.,.85));
          gl_FragColor=vec4(applyFog(col,vWP),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; scene.add(this.mesh); this.scene = scene;
    this.vc = new THREE.PerspectiveCamera(); this.clip = new THREE.Vector4(); this.pl = new THREE.Plane();
  }
  resize(w, h) { const s = this.q.mirror; if (this.rt) this.rt.setSize(Math.max(64, w * s | 0), Math.max(64, h * s | 0)); }
  update(cam) { const s = 1.2; this.mesh.position.set(Math.round(cam.position.x / s) * s, 0, Math.round(cam.position.z / s) * s); }
  // Aynalanmış kamerayla yansıma geçişi
  mirror(renderer, cam, hide) {
    if (!this.rt || cam.position.y < .05) return; const v = this.vc;
    v.copy(cam, false); v.projectionMatrix.copy(cam.projectionMatrix);
    const e = cam.matrixWorld.elements, p = new THREE.Vector3(e[12], -e[13], e[14]), f = new THREE.Vector3(-e[8], e[9], -e[10]), u = new THREE.Vector3(e[4], -e[5], e[6]);
    v.position.copy(p); v.up.copy(u).negate(); v.lookAt(p.clone().add(f)); v.updateMatrixWorld(); v.matrixWorldInverse.copy(v.matrixWorld).invert();
    this.mat.uniforms.uRM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // su düzleminin altını kes (eğik yakın düzlem)
    this.pl.set(new THREE.Vector3(0, 1, 0), .15).applyMatrix4(v.matrixWorldInverse); const c = this.clip.set(this.pl.normal.x, this.pl.normal.y, this.pl.normal.z, this.pl.constant), P = v.projectionMatrix.elements;
    const q = new THREE.Vector4((Math.sign(c.x) + P[8]) / P[0], (Math.sign(c.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); c.multiplyScalar(2 / c.dot(q)); P[2] = c.x; P[6] = c.y; P[10] = c.z + 1; P[14] = c.w;
    const was = [this.mesh, ...hide].map(o => { const w = o.visible; o.visible = false; return [o, w]; }), sa = renderer.shadowMap.autoUpdate, tm = renderer.toneMapping; renderer.shadowMap.autoUpdate = false; renderer.toneMapping = THREE.NoToneMapping;
    const camU = U.uCam.value.y; renderer.setRenderTarget(this.rt); renderer.clear(); renderer.render(this.scene, v); renderer.setRenderTarget(null); U.uCam.value.y = camU;
    renderer.shadowMap.autoUpdate = sa; renderer.toneMapping = tm; was.forEach(([o, w]) => o.visible = w);
  }
}
