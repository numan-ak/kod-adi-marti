// Galata Meydanı: kulenin çevresinde halka halka döşenmiş ıslak taş, ışık dizileri, çay ocağı ve masalar
import * as THREE from 'three';
import { Builder } from './build.js';
import { ll, ground, hG, NX, X0, Z0, CELL } from './geo.js';
import { patch, rng, U } from './util.js';
import { covers } from './dunya.js';
import { buildGlows } from './city.js';
export const KULE = ll(28.9741, 41.0256), RM = 39;
// Arazi ağı 20 metrelik karelerden kurulu; taşlar onun da üstünde kalmalı
const ag = (x, z) => { const s = CELL * 2, fi = (x - X0) / s, fj = (z - Z0) / s, i = Math.floor(fi), j = Math.floor(fj), u = fi - i, v = fj - j, h = (a, b) => hG[(j + b) * 2 * NX + (i + a) * 2]; const a = h(0, 0), b = h(1, 0), c = h(0, 1), d = h(1, 1); return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v); };
export const zemin = (x, z) => Math.max(ground(x, z), ag(x, z)) + .07;
const LAMBA = [[14, 15], [-13, 13], [1, 25], [-22, 4], [23, 1], [9, -21]];
export function buildGalata(scene, mat, q) {
  const [cx, cz] = KULE, r = rng(1348), Y = (x, z) => zemin(cx + x, cz + z);
  { // zemin
    const seg = q.low ? 56 : 96, R = [8.6, 9.6, 11, 13, 15.5, 18, 21, 24, 27, 30, 33, 36, RM], p = [], n = [], ax = [], idx = []; for (const a of R) for (let i = 0; i <= seg; i++) { const t = i / seg * Math.PI * 2, x = Math.sin(t) * a, z = Math.cos(t) * a, e = .6, gx = (Y(x + e, z) - Y(x - e, z)) / (2 * e), gz = (Y(x, z + e) - Y(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); p.push(cx + x, Y(x, z) - (a === RM ? .3 : 0), cz + z); n.push(-gx / l, 1 / l, -gz / l); ax.push(0, 0, 0, 0); }
    for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('aux', new THREE.Uint8BufferAttribute(ax, 4)); g.setIndex(idx);
    const L = LAMBA.map(([x, z]) => new THREE.Vector4(cx + x, Y(x, z) + 4.3, cz + z, 1));
    const m = patch(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .8, metalness: 0 }), {
      key: 'gmey', uniforms: { uC: { value: new THREE.Vector2(cx, cz) }, uL: { value: L } },
      fPars: `uniform vec2 uC; uniform vec4 uL[${L.length}]; vec3 tN; float tE,tP,tF; float hh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+vec2(1.,1.)),f.x),f.y);}`,
      color: `{ vec2 p=vWP.xz-uC; float R=length(p),A=atan(p.y,p.x); vec2 er=p/R,et=vec2(-er.y,er.x);
        float bant=step(abs(mod(R,6.)-3.),.21), isin=step(abs(fract(A*2.5465)-.5)*R*.3927,.17)*step(11.5,R); float mer=max(bant,isin);
        float w=mix(.30,.42,mer),i=floor(R/w),fr=fract(R/w); float c=floor(6.2832*(i+.5)*w/mix(.34,.9,mer)); float u=A/6.28318*c+hh(vec2(i,3.))*7.; float j=floor(u),fu=fract(u); vec2 e=min(vec2(fr,fu),1.-vec2(fr,fu)); tF=1.-smoothstep(.25,.9,fwidth(R/w)); tE=min(e.x*w,e.y*mix(.34,.9,mer)); float der=smoothstep(.006,.034,tE);
        float k=hh(vec2(i,mod(j,c))); vec3 tas=mix(vec3(.115,.118,.125),vec3(.235,.225,.215),k); tas=mix(tas,vec3(.26,.20,.17),step(.93,k)); tas=mix(tas,vec3(.50,.475,.43)*(.8+.3*k),mer); tas*=.8+.4*ns(vWP.xz*7.);
        diffuseColor.rgb=mix(tas*.88,mix(vec3(.045,.042,.04),tas,der),tF); tP=smoothstep(.50,.66,ns(p*.22+4.)*.65+ns(p*.55)*.35)*uWet;
        vec2 kub=(vec2(fr,fu)-.5)*2.; tN=vec3(er.x*kub.x+et.x*kub.y,0.,er.y*kub.x+et.y*kub.y)*vec3(.20)*(1.-smoothstep(.4,1.,max(abs(kub.x),abs(kub.y)))*.2)*tF*(1.-tP*.93); diffuseColor.rgb*=1.-tP*.35; }`,
      rough: 'roughnessFactor=mix(.72,.10,tP);', normal: 'normal=normalize(normal+(viewMatrix*vec4(tN,0.)).xyz);',
      emissive: `if(uNight>.02){ vec3 N=normalize((vec4(normal,0.)*viewMatrix).xyz),Vv=normalize(vWP-uCam),Rr=reflect(Vv,N); vec3 s=vec3(0.); for(int i=0;i<${L.length};i++){ vec3 l=uL[i].xyz-vWP; float d2=dot(l,l); l/=sqrt(d2); float nl=max(dot(N,l),0.); vec3 h=l; h.y=mix(h.y,Rr.y,.55*uWet); h=normalize(h); float sp=pow(max(dot(Rr,h),0.),mix(26.,420.,tP)); s+=vec3(1.,.64,.32)*(diffuseColor.rgb*nl*3.6/(1.+d2*.045)+sp*uWet*mix(.16,2.2,tP)/(1.+d2*.004)); } totalEmissiveRadiance+=s*uNight; }`
    });
    const o = new THREE.Mesh(g, m); o.receiveShadow = true; o.name = 'galata zemin'; scene.add(o);
  }
  const b = new Builder(), at = (x, z, rot = 0) => b.at(cx + x, Y(x, z), cz + z, rot);
  // ışık dizileri: kuleden direklere, direkten direğe
  const amp = [], tel = [], dir = LAMBA.map(([x, z]) => [x * 1.22, z * 1.22]), ip = (a, c, sag) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(6, Math.round(l / 1.15)); let o = null; for (let i = 0; i <= n; i++) { const t = i / n, p = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; if (o) tel.push(...o, ...p); o = p; if (i && i < n) amp.push([p[0], p[1] - .13, p[2]]); } };
  const uc = dir.map(([x, z]) => [cx + x, Y(x, z) + 6.6, cz + z]); dir.forEach(([x, z], i) => { at(x, z); b.style('plain', 0x1d2326, 3).lathe(0, 0, 0, [[.16, 0], [.16, .25], [.07, .4], [.055, 6.7], [.09, 6.75], [0, 6.85]], 8); const l = Math.hypot(x, z); ip([cx + x / l * 8.5, Y(x / l * 8.5, z / l * 8.5) + 11.5, cz + z / l * 8.5], uc[i], 1.3); });
  [0, 2, 1, 3].reduce((a, c) => (ip(uc[a], uc[c], 1.1), c)); ip(uc[0], uc[4], 1.1);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tel, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x0b0e10 }))); const m = new THREE.InstancedMesh(new THREE.SphereGeometry(.075, 8, 6), patch(new THREE.MeshStandardMaterial({ color: 0xffe2b0, roughness: .4 }), { key: 'ampul', emissive: 'totalEmissiveRadiance+=vec3(2.3,1.05,.30)*uNight;' }), amp.length), M = new THREE.Matrix4(); amp.forEach((p, i) => m.setMatrixAt(i, M.makeTranslation(...p))); m.computeBoundingSphere(); scene.add(m); const w = buildGlows(scene, amp.flat(), 1.5); w.frustumCulled = true; w.geometry.computeBoundingSphere(); }
  // masalar ve tabureler; yağmurdan kapalı şemsiyeler
  const siper = (x, z, w, h, d, rot) => covers.push({ x: cx + x, y: Y(x, z) - .1, z: cz + z, w, h, d, rot, ch: 1 });
  for (const [gx, gz, n] of [[-20, 17, 4], [19, 19, 4], [-24, -5, 3]]) for (let i = 0; i < n; i++) { const x = gx + (i % 2) * 3.4 + r() * .6, z = gz + (i >> 1) * 3.3 + r() * .6, a = r() * 1.5; at(x, z, a).style('plank', 0x8a5a34, 1.2, 70).box(0, .70, 0, 1.0, .05, 1.0).style('plain', 0x20282c, 2).box(0, 0, 0, .09, .7, .09).box(0, 0, 0, .5, .04, .5); for (let k = 0; k < 4; k++) { const t = k * 1.5708; b.style('plank', 0xb3261e, 1, 80).box(Math.sin(t) * .86, .40, Math.cos(t) * .86, .34, .05, .34).style('plain', 0x20282c, 2).box(Math.sin(t) * .86, 0, Math.cos(t) * .86, .26, .40, .26); } if (i % 2 === 0) b.style('plain', 0xe9dcc2, 2, 60).lathe(0, .75, 0, [[.03, 0], [.03, .5], [.20, .62], [.13, 1.7], [.02, 1.95]], 8); b.style('plain', 0xffc477, 1, 0, 0, 255).box(.2, .75, .1, .07, .10, .07); siper(x, z, 1.1, .78, 1.1, a); }
  { // çay ocağı
    const x = 25, z = 10, a = -Math.PI / 2 - .35; at(x, z, a); b.style('plank', 0x5a3820, 1.4, 90).box(0, 0, 0, 3.6, 1.0, 1.9).box(0, 1, -.8, 3.6, 1.5, .3).box(-1.7, 1, 0, .2, 1.5, 1.9).box(1.7, 1, 0, .2, 1.5, 1.9); b.style('plain', 0xffb765, 1, 0, 0, 250).box(0, 1.05, -.62, 3.1, 1.3, .04); b.style('plain', 0xd9d4c8, 1, 0, 0, 220).lathe(-.7, 1, .1, [[.2, 0], [.22, .3], [.12, .42], [.1, .6], [0, .64]], 12).lathe(.1, 1, .1, [[.16, 0], [.17, .25], [.06, .4], [0, .42]], 12); for (let i = 0; i < 6; i++) b.style('plain', 0xa0321a, 1, 90).box(.7 + (i % 3) * .22, 1, .1 + (i / 3 | 0) * .24, .07, .11, .07); for (let i = 0; i < 9; i++) b.style('plain', i % 2 ? 0xf2e7cf : 0xb3261e, 2, 40).quad([-1.9 + i * .422, 2.35, 1.75], [-1.9 + (i + 1) * .422, 2.35, 1.75], [-1.9 + (i + 1) * .422, 2.75, -1.0], [-1.9 + i * .422, 2.75, -1.0]); siper(x, z, 3.6, 2.5, 1.9, a);
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#120807'; g.fillRect(0, 0, 512, 128); g.font = "900 92px 'Sofia Sans Extra Condensed Variable','Arial Narrow',sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff3a22'; g.shadowBlur = 26; g.fillStyle = '#ff6a4a'; g.fillText('ÇAY OCAĞI', 256, 70); g.shadowBlur = 0; g.fillStyle = '#ffe0d0'; g.lineWidth = 1; g.fillText('ÇAY OCAĞI', 256, 70); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Mesh(new THREE.PlaneGeometry(2.8, .7), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1.5, 1.5, 1.5) })); s.position.set(cx + x + Math.sin(a) * 1.2, Y(x, z) + 3.15, cz + z + Math.cos(a) * 1.2); s.rotation.y = a; scene.add(s);
  }
  const o = b.mesh(mat); o.name = 'galata esya'; scene.add(o);
}
