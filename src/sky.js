// Gökyüzü, güneş, gün döngüsü
import * as THREE from 'three';
import { U, SKY_GLSL, tileNoise, lerp, smooth, clamp } from './util.js';
const C = (r, g, b) => [r, g, b];
// Güneş yüksekliğine göre renk anahtarları
const K = [
  { e: -.30, zen: C(.006, .011, .032), hor: C(.022, .034, .070), glow: C(0, 0, 0), sun: C(.20, .27, .42), amb: C(.10, .13, .22) },
  { e: -.12, zen: C(.022, .042, .13), hor: C(.13, .12, .20), glow: C(.55, .20, .12), sun: C(.12, .14, .2), amb: C(.20, .22, .34) },
  { e: -.02, zen: C(.07, .13, .33), hor: C(.42, .28, .28), glow: C(1.3, .50, .18), sun: C(.9, .30, .10), amb: C(.42, .38, .48) },
  { e: .07, zen: C(.12, .23, .50), hor: C(.64, .45, .34), glow: C(1.35, .62, .22), sun: C(3.6, 1.75, .72), amb: C(.62, .56, .60) },
  { e: .24, zen: C(.12, .29, .66), hor: C(.62, .63, .64), glow: C(.85, .58, .32), sun: C(4.2, 3.0, 1.95), amb: C(.8, .85, .95) },
  { e: .6, zen: C(.06, .21, .60), hor: C(.42, .58, .76), glow: C(.4, .36, .28), sun: C(5.6, 5.0, 4.2), amb: C(.9, 1, 1.15) }
];
export class Sky {
  constructor(scene, q) {
    const n = tileNoise(256, 4, 3, 6), d = new Uint8Array(256 * 256 * 4); for (let i = 0; i < 65536; i++) { d[i * 4] = n[i] * 255; d[i * 4 + 1] = n[(i * 7 + 9001) & 65535] * 255; d[i * 4 + 3] = 255; }
    const t = new THREE.DataTexture(d, 256, 256); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; this.noise = t;
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, depthTest: true, uniforms: { ...U, uN: { value: t }, uCloud: { value: .5 }, uEnv: { value: 0 } },
      vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
      fragmentShader: `varying vec3 vD; uniform sampler2D uN; uniform float uCloud,uEnv; ${SKY_GLSL}
        float cl(vec2 p){ vec2 w=vec2(uTime*.0011,-uTime*.0007); float a=texture2D(uN,p*.11+w).r*.62+texture2D(uN,p*.37+w*1.9).r*.26+texture2D(uN,p*1.3+w*2.5).r*.12; return smoothstep(.60-uCloud*.18,.80-uCloud*.1,a); }
        float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
        void main(){ vec3 d=normalize(vD); vec3 c=skyBase(d);
          float s=dot(d,uSun);
          if(d.y>.0){
            // yıldızlar ve ay
            vec3 sd=d*190.; vec3 sc=floor(sd); float st=hs(sc); if(st>.9965){ float b=smoothstep(.5,.0,length(fract(sd)-.5)); c+=b*(1.-smoothstep(.85,1.1,uCloud))*uNight*uNight*(.25+.75*fract(st*991.))*vec3(.85,.92,1.1)*smoothstep(.02,.25,d.y); }
            vec3 md=normalize(vec3(-uSun.x*.9+.15,max(.42,-uSun.y),-uSun.z+.35)); float mm=dot(d,md); c+=uNight*(smoothstep(.99965,.99975,mm)*vec3(1.5,1.45,1.3)*(.75+.25*texture2D(uN,d.xz*9.).r)+pow(max(mm,0.),350.)*vec3(.10,.12,.17));
            // bulutlar
            vec2 p=d.xz/(d.y+.09)*1.3; float k=cl(p); if(k>.001){ vec2 ld=normalize(uSun.xz+1e-4)*.16; float k2=cl(p+ld),k3=cl(p+ld*2.4); float sh=exp(-(k2*1.1+k3*.9));
              vec3 lit=uSunCol*.16*(sh+.12)+uGlow*.25*pow(max(s,0.),3.)*sh; vec3 cc=mix(uHor,uZen,.35)*.75+lit+uHor*.18; c=mix(c,cc,k*.86*smoothstep(.01,.16,d.y)); }
          }
          float disc=smoothstep(.99945,.99972,s); c+=disc*uSunCol*(uEnv>.5?0.:9.)*smoothstep(-.03,.01,d.y);
          if(uEnv>.5&&d.y<0.) c=mix(uHor*.45,vec3(.10,.10,.10)*(uHor+uZen+.02),smoothstep(0.,-.25,d.y));
          if(uEnv>.5) c=mix(vec3(dot(c,vec3(.25,.5,.25))),c,.62)*vec3(1.05,1.,.95);
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(100, 32, 24), this.mat); this.dome.frustumCulled = false; this.dome.renderOrder = 100; scene.add(this.dome);
    this.envScene = new THREE.Scene(); this.envMat = this.mat.clone(); Object.assign(this.envMat.uniforms, U); this.envMat.uniforms.uEnv = { value: 1 }; this.envMat.uniforms.uN = { value: t }; this.envMat.uniforms.uCloud = this.mat.uniforms.uCloud;
    this.envScene.add(new THREE.Mesh(new THREE.SphereGeometry(100, 24, 16), this.envMat));
    this.light = new THREE.DirectionalLight(0xffffff, 1); this.light.castShadow = q.shadow > 0; const sh = this.light.shadow; sh.mapSize.setScalar(q.shadow || 256); const R = this.R = q.shadowR; Object.assign(sh.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: 900 }); sh.bias = -.0004; sh.normalBias = .45;
    if (q.low) scene.add(this.hemi = new THREE.HemisphereLight(0xffffff, 0x888888, 1)); scene.add(this.light, this.light.target); this.scene = scene; this.t = .70; this.envT = -9; this.q = q;
  }
  // t: 0..1 gün; 0.25 doğuş, 0.5 öğle, 0.75 batış
  set(t) {
    this.t = t = ((t % 1) + 1) % 1; const a = (t - .25) * Math.PI * 2, e = Math.sin(a) * .82;
    const az = -Math.cos(a); // doğu +x, batı -x
    const s = this.sunDir = new THREE.Vector3(-az * Math.sqrt(1 - e * e), e, .55 * Math.max(.15, Math.sin(a) + .3)); s.y = e; s.normalize();
    U.uSun.value.copy(s);
    let i = 0; while (i < K.length - 2 && e > K[i + 1].e) i++; const A = K[i], B = K[i + 1], f = clamp((e - A.e) / (B.e - A.e)); const m = k => [0, 1, 2].map(j => lerp(A[k][j], B[k][j], f));
    U.uZen.value.setRGB(...m('zen')); U.uHor.value.setRGB(...m('hor')); U.uGlow.value.setRGB(...m('glow')); const sc = m('sun'); U.uSunCol.value.setRGB(...sc); U.uAmb.value.setRGB(...m('amb'));
    const n = 1 - smooth(-.14, .06, e); U.uNight.value = n; const h = t * 24; U.uLit.value = n * (h > 1 && h < 5 ? .35 : 1); this.e = e; this.night = n;
    const L = this.light, moon = e < -.07; this.dir = moon ? new THREE.Vector3(-s.x * .7 + .15, .75, -s.z + .35).normalize() : s.clone().setY(Math.max(s.y, .045)).normalize();
    const mx = Math.max(...sc, .001); L.color.setRGB(sc[0] / mx, sc[1] / mx, sc[2] / mx); L.intensity = mx * (moon ? 1 : smooth(-.07, .03, e));
  }
  zoom(R) { R = Math.round(R); if (R === this.R || !this.q.shadow) return; this.R = R; const c = this.light.shadow.camera; c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); const tx = R * 2 / this.q.shadow; this.light.shadow.normalBias = Math.min(.45, tx * 1.9); this.light.shadow.bias = -.00012 - tx * .0010; }
  follow(p) { // gölge haritası oyuncuyu izler, titremesin diye ızgaraya oturur
    const L = this.light, st = this.R * 2 / (this.q.shadow || 512) * 4; const x = Math.round(p.x / st) * st, z = Math.round(p.z / st) * st;
    L.target.position.set(x, 0, z); L.position.copy(this.dir).multiplyScalar(450).add(L.target.position); L.target.updateMatrixWorld(); L.updateMatrixWorld();
  }
  env(renderer, now, force) {
    if (this.hemi) { const h = this.hemi, z = U.uZen.value, o = U.uHor.value, k = Math.PI * (.95 - .2 * clamp(this.e * 1.6)) * lerp(1, this.gk || 1, this.night), g = (c, a, b) => { const l = c.r * .25 + c.g * .5 + c.b * .25; c.setRGB(lerp(l, c.r, .62) * 1.05 * a, lerp(l, c.g, .62) * a, lerp(l, c.b, .62) * .95 * a); }; h.intensity = 1; h.color.copy(z).lerp(o, .55); g(h.color, k); h.groundColor.copy(z).add(o).multiplyScalar(.16).lerp(o, .12); g(h.groundColor, k); return; }
    if (!force && now - this.envT < this.q.envEvery) return; this.envT = now;
    this.pm ||= new THREE.PMREMGenerator(renderer); const tm = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
    const rt = this.pm.fromScene(this.envScene, 0, 1, 200, { size: 64 }); renderer.toneMapping = tm; this.scene.environment = rt.texture; this.scene.environmentIntensity = (.95 - .2 * clamp(this.e * 1.6)) * lerp(1, this.gk || 1, this.night); this.rt?.dispose(); this.rt = rt;
  }
}
