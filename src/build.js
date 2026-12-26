// Geometri kurucu ve doku atlası: şehrin tamamı tek malzemeyle çizilir
import * as THREE from 'three';
import { rng, patch, tileNoise, U } from './util.js';

export const L = { plaster: 0, levant: 1, brick: 2, modern: 3, wood: 4, office: 5, shutter: 6, worn: 7, shopA: 8, shopB: 9, tile: 10, stone: 11, lead: 12, plain: 13, pave: 14, mosque: 15, ferry: 16, earth: 17, asphalt: 18, plank: 19, arches: 20 };
const N = 21;

// ---------- Atlas ----------
export function makeAtlas(T) {
  const data = new Uint8Array(T * T * 4 * N), c = document.createElement('canvas'), m = document.createElement('canvas');
  c.width = c.height = m.width = m.height = T;
  const g = c.getContext('2d', { willReadFrequently: true }), k = m.getContext('2d', { willReadFrequently: true });
  const noise = tileNoise(256, 4, 7, 6), fine = tileNoise(256, 32, 9, 3), q = T / 512;
  let r;
  const R = (x, y, w, h, col, mask) => { g.fillStyle = col; g.fillRect(x * q, y * q, w * q, h * q); if (mask != null) { k.fillStyle = `rgb(${mask},0,0)`; k.fillRect(x * q, y * q, w * q, h * q); } };
  const arch = (x, y, w, h, col, mask, point) => { // kemerli açıklık
    for (const [X, s, f] of [[g, 1, col], [k, 1, `rgb(${mask},0,0)`]]) { if (mask == null && X === k) continue; X.fillStyle = f; X.beginPath(); X.moveTo(x * q, (y + h) * q); X.lineTo(x * q, (y + w / 2) * q); if (point) { X.quadraticCurveTo(x * q, (y + w * .1) * q, (x + w / 2) * q, y * q); X.quadraticCurveTo((x + w) * q, (y + w * .1) * q, (x + w) * q, (y + w / 2) * q); } else X.arc((x + w / 2) * q, (y + w / 2) * q, w / 2 * q, Math.PI, 0); X.lineTo((x + w) * q, (y + h) * q); X.fill(); }
  };
  const shade = (x, y, w, h, a) => { g.fillStyle = `rgba(20,16,12,${a})`; g.fillRect(x * q, y * q, w * q, h * q); };
  const glass = (x, y, w, h, bars = 1, fr = '#e9e6de') => {
    R(x - 5, y - 5, w + 10, h + 10, fr, 90); R(x, y, w, h, '#1d2a33', 255);
    const gr = g.createLinearGradient(0, y * q, 0, (y + h) * q); gr.addColorStop(0, 'rgba(150,175,190,.5)'); gr.addColorStop(.5, 'rgba(50,65,75,.15)'); gr.addColorStop(1, 'rgba(10,14,18,.4)'); g.fillStyle = gr; g.fillRect(x * q, y * q, w * q, h * q);
    if (r() < .6) { g.fillStyle = `rgba(230,222,205,${.2 + r() * .45})`; const cw = w * (.15 + r() * .25); g.fillRect(x * q, y * q, cw * q, h * q); g.fillRect((x + w - cw) * q, y * q, cw * q, h * q); }
    for (let i = 1; i <= bars; i++) R(x + w * i / (bars + 1) - 2, y, 4, h, fr, 90);
    R(x, y + h * .3, w, 3, fr, 90); shade(x, y, w, 7, .45);
  };
  const base = { 0: '#dcd8d0', 1: '#d9d2c4', 2: '#c9b8aa', 3: '#d8d8d4', 4: '#cfc6b8', 5: '#c8cacb', 6: '#dedad2', 7: '#c9c4ba', 8: '#8d877d', 9: '#96897a', 10: '#a8573a', 11: '#c9bda6', 12: '#9b9d9c', 13: '#d8d4cc', 14: '#a9a49b', 15: '#cbc3b2', 16: '#efece2', 17: '#97946f', 18: '#8b8780', 19: '#bfa67f', 20: '#cbbfa8' };
  for (let l = 0; l < N; l++) {
    r = rng(100 + l); k.fillStyle = '#000'; k.fillRect(0, 0, T, T); R(0, 0, 512, 512, base[l]);
    const cells = fn => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) fn(i * 128, j * 128, i, j); };
    if (l === 0) cells((x, y) => { glass(x + 38, y + 30, 52, 70); R(x + 30, y + 104, 68, 7, '#c4bfb5'); shade(x + 30, y + 111, 68, 5, .3); });
    if (l === 1) { cells((x, y, i) => { arch(x + 27, y + 10, 74, 98, '#e8e1d2', 60); arch(x + 34, y + 18, 60, 88, '#1c272e', 255); R(x + 62, y + 18, 4, 88, '#efe9da', 90); R(x + 34, y + 56, 60, 4, '#efe9da', 90); shade(x + 34, y + 44, 60, 6, .35); R(x, y, 13, 128, '#e6dfcf'); shade(x + 13, y, 5, 128, .28); if (i & 1) { for (let b = 0; b < 12; b++) R(x + 24 + b * 7, y + 84, 2.5, 26, '#23231f', 60); R(x + 20, y + 82, 88, 4, '#23231f', 60); R(x + 18, y + 110, 92, 8, '#d3cbba'); } }); for (let j = 0; j < 4; j++) { R(0, j * 128 + 118, 512, 8, '#ebe5d6'); shade(0, j * 128 + 126, 512, 5, .35); } }
    if (l === 2) { for (let y = 0; y < 512; y += 8) { shade(0, y, 512, 1.6, .22); for (let x = (y / 8 & 1) * 11; x < 512; x += 22) { shade(x, y, 1.6, 8, .2); if (r() < .3) shade(x, y, 22, 8, r() * .16); } } cells((x, y) => { arch(x + 32, y + 16, 64, 92, '#dccfbd', 60); arch(x + 40, y + 24, 48, 80, '#1b252c', 255); R(x + 62, y + 24, 4, 80, '#dfd8c8', 90); R(x + 40, y + 58, 48, 4, '#dfd8c8', 90); R(x + 30, y + 106, 68, 7, '#d3c8b6'); }); }
    if (l === 3) cells((x, y, i) => { if (i & 1) { glass(x + 10, y + 16, 108, 84, 2, '#d5d6d6'); R(x - 6, y + 74, 140, 34, '#c6c4be'); shade(x - 6, y + 108, 140, 10, .5); R(x - 6, y + 70, 140, 4, '#77777a', 60); } else glass(x + 30, y + 30, 68, 62, 1, '#d5d6d6'); });
    if (l === 4) { for (let y = 0; y < 512; y += 9) { shade(0, y, 512, 2, .3); g.fillStyle = `rgba(255,250,235,${r() * .1})`; g.fillRect(0, y * q, T, 6 * q); } cells((x, y) => { glass(x + 14, y + 24, 40, 80, 0, '#f2eee3'); glass(x + 74, y + 24, 40, 80, 0, '#f2eee3'); R(x, y + 116, 128, 7, '#efe9db'); shade(x, y + 123, 128, 4, .35); }); }
    if (l === 5) cells((x, y) => { glass(x + 9, y + 22, 110, 80, 2, '#8b8f92'); shade(x, y + 112, 128, 6, .2); });
    if (l === 6) cells((x, y, i, j) => { glass(x + 42, y + 26, 44, 78); const c2 = ['#4f6156', '#5b4a3c', '#51606e'][(i + j) % 3]; for (const s of [x + 20, x + 90]) { R(s, y + 22, 18, 86, c2, 60); for (let t = 0; t < 10; t++) shade(s + 2, y + 27 + t * 8, 14, 2, .3); } if (r() < .35) { R(x + 48, y + 106, 34, 18, '#d9d9d6', 60); shade(x + 52, y + 110, 18, 11, .45); } });
    if (l === 7) { for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${r() < .5 ? '70,60,48' : '215,205,188'},${.06 + r() * .12})`; g.beginPath(); g.ellipse(r() * T, r() * T, (20 + r() * 60) * q, (15 + r() * 70) * q, 0, 0, 7); g.fill(); } cells((x, y) => { glass(x + 40, y + 32, 48, 68, 1, '#b9b2a4'); for (let i = 0; i < 3; i++) shade(x + 40 + r() * 46, y + 104, 3, 14 + r() * 12, .16); R(x + 34, y + 102, 60, 5, '#aaa397'); if (r() < .3) { const cs = ['#d8d4cc', '#93a4b0', '#b5776a', '#dccb9b']; for (let i = 0; i < 6; i++) R(x + 24 + i * 14, y + 110, 11, 15, cs[r() * 4 | 0], 60); } }); }
    if (l === 8 || l === 9) for (let i = 0; i < 4; i++) { const x = i * 128, aw = ['#8c2f27', '#24506b', '#2f5d45', '#c79a3c', '#6b2f3c', '#d8d2c2'][r() * 6 | 0]; R(x + 8, 150, 112, 340, '#171c1f', 255); for (let b = 0; b < 3; b++) R(x + 8 + b * 54, 150, 4, 340, '#cfc8ba', 90); R(x + 8, 430, 112, 60, '#4b453d', 60); for (let s = 0; s < 14; s++) R(x + 14 + r() * 92, 300 + r() * 110, 8 + r() * 10, 10 + r() * 22, `hsl(${r() * 60},${30 + r() * 40}%,${35 + r() * 35}%)`, 200); R(x + 2, 70, 124, 62, aw, 70); g.fillStyle = 'rgba(250,244,228,.9)'; let w = 14; while (w < 104) { const e = 6 + r() * 12; g.fillRect((x + w) * q, 92 * q, e * q, 18 * q); w += e + 4; } if (l === 9 || i & 1) for (let s = 0; s < 8; s++) R(x + s * 16, 132, 16, 46, s & 1 ? aw : '#e9e2d2', 70); shade(x, 178, 128, 22, .5); R(x - 4, 60, 8, 452, '#a59d8f'); }
    if (l === 10) for (let x = 0; x < 512; x += 32) for (let y = 0; y < 512; y += 42) { const t = r(); g.fillStyle = `rgb(${172 + t * 46},${102 + t * 36},${74 + t * 30})`; g.fillRect(x * q, y * q, 32 * q, 42 * q); if (r() < .08) shade(x, y, 32, 42, .25); const gr = g.createLinearGradient(x * q, 0, (x + 32) * q, 0); gr.addColorStop(0, 'rgba(25,10,5,.6)'); gr.addColorStop(.3, 'rgba(255,190,150,.22)'); gr.addColorStop(.65, 'rgba(60,20,10,.1)'); gr.addColorStop(1, 'rgba(25,10,5,.55)'); g.fillStyle = gr; g.fillRect(x * q, y * q, 32 * q, 42 * q); shade(x, y + 36, 32, 6, .4); }
    if (l === 11 || l === 15 || l === 20) { for (let y = 0, j = 0; y < 512; y += 42.67, j++) for (let x = (j & 1) * -40; x < 512; x += 80) { const t = r(); g.fillStyle = `rgba(${t < .5 ? '90,76,54' : '250,240,218'},${r() * .2})`; g.fillRect(x * q, y * q, 78 * q, 40 * q); shade(x, y + 40, 80, 2.5, .3); shade(x + 77, y, 2.5, 42, .25); } }
    if (l === 15) for (let i = 0; i < 2; i++) { const x = i * 256; arch(x + 62, 40, 132, 230, '#ddd5c4', 60, 1); arch(x + 78, 58, 100, 208, '#28323a', 235, 1); for (let a = 0; a < 6; a++) for (let b = 0; b < 11; b++) { g.fillStyle = '#b9b1a0'; g.beginPath(); g.arc((x + 86 + a * 17) * q, (84 + b * 17) * q, 4 * q, 0, 7); g.fill(); } R(x + 74, 330, 108, 140, '#ddd5c4', 60); R(x + 88, 344, 80, 122, '#1f282e', 235); for (let b = 0; b < 5; b++) R(x + 98 + b * 15, 344, 3, 122, '#3b3b36', 60); R(x + 88, 400, 80, 4, '#3b3b36', 60); R(0, 300, 512, 9, '#e0d9c9'); shade(0, 309, 512, 5, .3); }
    if (l === 20) for (let i = 0; i < 2; i++) { const x = i * 256; arch(x + 30, 90, 196, 422, '#ddd3bf', 40, 1); arch(x + 46, 112, 164, 400, '#2b2622', 40, 1); }
    if (l === 12) { for (let x = 0; x < 512; x += 64) { const t = r() * .12; g.fillStyle = `rgba(30,38,46,${t})`; g.fillRect(x * q, 0, 64 * q, T); R(x, 0, 6, 512, '#a9b2b9'); shade(x + 6, 0, 5, 512, .3); for (let y = r() * 200; y < 512; y += 170) shade(x, y, 64, 3, .22); } }
    if (l === 14) for (let y = 0, j = 0; y < 512; y += 32, j++) for (let x = (j & 1) * -32; x < 512; x += 64) { g.fillStyle = `rgba(${r() < .5 ? '60,55,48' : '235,228,215'},${r() * .22})`; g.fillRect(x * q, y * q, 62 * q, 30 * q); shade(x, y + 30, 64, 2, .3); shade(x + 62, y, 2, 32, .3); }
    if (l === 16) { R(0, 0, 512, 60, '#f3f0e8'); for (let i = 0; i < 4; i++) { glass(i * 128 + 14, 120, 100, 170, 0, '#6a4a2c'); } R(0, 330, 512, 10, '#6a4a2c', 60); shade(0, 500, 512, 12, .25); shade(0, 0, 512, 14, .3); }
    if (l === 17) for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${40 + r() * 90},${60 + r() * 70},${25 + r() * 35},.25)`; g.beginPath(); g.arc(r() * T, r() * T, (3 + r() * 12) * q, 0, 7); g.fill(); }
    if (l === 19) for (let x = 0; x < 512; x += 42.7) { shade(x, 0, 4, 512, .55); g.fillStyle = `rgba(30,20,10,${r() * .3})`; g.fillRect(x * q, 0, 42 * q, T); }
    const a = g.getImageData(0, 0, T, T).data, b = k.getImageData(0, 0, T, T).data, o0 = l * T * T * 4, dirt = l === 10 ? .3 : [11, 12, 15, 20].includes(l) ? .12 : .2;
    for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) {
      const i = (y * T + x) * 4, o = o0 + ((T - 1 - y) * T + x) * 4, ni = ((y * 256 / T | 0) & 255) * 256 + ((x * 256 / T | 0) & 255);
      const f = 1 + (noise[ni] - .5) * dirt * 2 + (fine[ni] - .5) * .16;
      data[o] = Math.min(255, a[i] * f); data[o + 1] = Math.min(255, a[i + 1] * f); data[o + 2] = Math.min(255, a[i + 2] * f); data[o + 3] = b[i];
    }
  }
  const t = new THREE.DataArrayTexture(data, T, T, N);
  t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return t;
}

export function makeCityMaterial(atlas, hi) {
  return patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, side: THREE.DoubleSide }), {
    key: 'city' + hi, uniforms: { uAtlas: { value: atlas }, uTimeF: U.uTime },
    vPars: 'attribute vec4 aux; attribute vec2 tuv; varying vec2 vT; varying vec4 vA;',
    vert: 'vT=tuv; vA=aux;',
    fPars: `uniform float uTimeF; uniform mediump sampler2DArray uAtlas; varying vec2 vT; varying vec4 vA; float gGlass,gLay; vec3 gAlb;
      float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);} float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);} float gMic=0.;
      float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}`,
    color: `gLay=floor(vA.x+.5); vec4 tx=texture(uAtlas,vec3(vT,gLay));
      gGlass=smoothstep(.55,.9,tx.a);
      diffuseColor.rgb=tx.rgb*mix(vColor.rgb,vec3(1.),smoothstep(.05,.35,tx.a)); { float dc=length(vWP-uCam); if(dc<16.&&gGlass<.5){ float k=smoothstep(16.,3.,dc); vec3 q=mod(vWP,vec3(512.)); ${hi ? 'float a=vn(q*9.),b=vn(q*37.),c=vn(q*120.)*smoothstep(7.,1.5,dc);' : 'float a=.5,b=vn(q*31.),c=.35;'} gMic=(a*.35+b*.4+c*.5)*k; diffuseColor.rgb*=1.+k*((a-.5)*.22+(b-.5)*.26+(c-.35)*.30); } } gAlb=diffuseColor.rgb;`,
    rough: `roughnessFactor=mix(roughnessFactor,.12,gGlass); if(gLay==12.) roughnessFactor=.68; if(vA.w>200.&&vA.w<240.) roughnessFactor=.3;`,
    normal: hi ? `{ float ds=length(vViewPosition); if(ds<140.){ float hh=dot(tx.rgb,vec3(.33))-gGlass*.3+gMic*.10; vec2 dh=vec2(dFdx(hh),dFdy(hh))*.055*(1.-ds/140.)*(gLay==16.?.3:1.);
      vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition); vec3 r1=cross(sy,normal),r2=cross(normal,sx); float det=dot(sx,r1); vec3 gr=sign(det)*(dh.x*r1+dh.y*r2); normal=normalize(max(abs(det),1e-9)*normal-gr);} }` : '',
    emissive: `if(uNight>0.){ float px=max(fwidth(vT.x),fwidth(vT.y))*4.; vec2 cell=floor(vT*4.); if(gLay==8.||gLay==9.) cell=vec2(floor(vT.x*4.),0.);
      float s=h2(cell+floor(vA.y+.5)*vec2(3.7,1.3)); float fr=(gLay==8.||gLay==9.)?.75:(gLay==16.?1.:(gLay==15.?.9:uLit*.5)); float on=step(s,fr)*uNight;
      vec3 wc=mix(vec3(1.,.56,.22),vec3(1.,.82,.6),fract(s*17.)); if(fract(s*41.)<.06) wc=vec3(.45,.65,1.);
      float g=mix(gGlass*on,uNight*fr*.2*step(.004,tx.a+.0),smoothstep(.35,1.2,px)*step(gLay,9.));
      if(gLay<10.||gLay==15.||gLay==16.) { vec2 q=fract(vT*4.); float pd=fract(s*23.7),kn=abs(q.x-.5); float ic=mix(.55,1.25,smoothstep(.95,.35,q.y))*(1.-.45*smoothstep(.10,.34,kn)*step(pd,.55)); if(pd>.86&&gLay<8.){ vec2 b=vec2(q.x-.5+.10*sin(uTimeF*.11+s*40.),q.y-.30); ic*=1.-.80*max(smoothstep(.062,.045,length(b*vec2(1.,.85)-vec2(0.,.17))),smoothstep(.115,.095,abs(b.x))*step(b.y,.09)); } if(fract(s*41.)<.06) ic*=.65+.35*sin(uTimeF*3.1+s*50.)*sin(uTimeF*7.7); totalEmissiveRadiance+=wc*vec3(1.,.90,.74)*g*ic*(.34+.55*fract(s*7.)); }
      totalEmissiveRadiance+=gAlb*vec3(1.,.66,.36)*(vA.z/255.)*uNight*1.15;
      } if(vA.w>240.) totalEmissiveRadiance+=vColor.rgb*(.04+uNight*2.2);`
  });
}

// ---------- Kurucu ----------
const V = new THREE.Vector3(), W = new THREE.Vector3();
export class Builder {
  constructor() { this.p = []; this.n = []; this.t = []; this.c = []; this.a = []; this.i = []; this.v = 0; this.at(0, 0, 0, 0); this.style('plain'); }
  at(x, y, z, rot = 0, s = 1) { this.tx = x; this.ty = y; this.tz = z; this.cs = Math.cos(rot); this.sn = Math.sin(rot); this.sc = s; return this; }
  // w: 255 = ışıklı, 220 = parlak metal
  style(layer, col = 0xffffff, tile = 8, glow = 0, seed = 0, w = 0) { this.lay = typeof layer === 'number' ? layer : L[layer]; const k = new THREE.Color(col); this.col = [k.r, k.g, k.b]; this.tile = tile; this.glow = glow; this.seed = seed & 255; this.w = w; return this; }
  vert(x, y, z, nx, ny, nz, u, v, sh = 1) {
    const { cs, sn, sc } = this;
    this.p.push(this.tx + (x * cs + z * sn) * sc, this.ty + y * sc, this.tz + (-x * sn + z * cs) * sc);
    this.n.push(nx * cs + nz * sn, ny, -nx * sn + nz * cs); this.t.push(u, v); this.c.push(this.col[0] * sh, this.col[1] * sh, this.col[2] * sh); this.a.push(this.lay, this.seed, this.glow, this.w);
    return this.v++;
  }
  quad(a, b, c, d, u0 = 0, v0 = 0, u1, v1, s0 = 1, s1 = 1) { // a,b alt; c,d üst (saat yönü tersine)
    V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); W.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]);
    if (u1 == null) { u1 = u0 + V.length() / this.tile; v1 = v0 + W.length() / this.tile; }
    V.cross(W).normalize(); const { x, y, z } = V, i = this.v;
    this.vert(...a, x, y, z, u0, v0, s0); this.vert(...b, x, y, z, u1, v0, s0); this.vert(...c, x, y, z, u1, v1, s1); this.vert(...d, x, y, z, u0, v1, s1);
    this.i.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  tri(a, b, c, ua, ub, uc) {
    V.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); W.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); const w = V.length() / this.tile, h = W.length() / this.tile; V.cross(W).normalize(); const { x, y, z } = V, i = this.v;
    this.vert(...a, x, y, z, ...(ua || [0, 0])); this.vert(...b, x, y, z, ...(ub || [w, 0])); this.vert(...c, x, y, z, ...(uc || [w / 2, h])); this.i.push(i, i + 1, i + 2); return this;
  }
  // Kutu: x,z merkez, y taban
  box(x, y, z, w, h, d, { top = 1, bot = 0, uv, ao = 1 } = {}) {
    const a = x - w / 2, b = x + w / 2, c = z - d / 2, e = z + d / 2, t = y + h;
    const uw = uv ? [0, 0, uv[0], uv[1]] : [], ud = uv ? [0, 0, uv[2] ?? uv[0], uv[1]] : [];
    const s = n => n.length ? [...n, ao, 1] : [0, 0, null, null, ao, 1];
    this.quad([a, y, e], [b, y, e], [b, t, e], [a, t, e], ...s(uw)).quad([b, y, c], [a, y, c], [a, t, c], [b, t, c], ...s(uw))
      .quad([b, y, e], [b, y, c], [b, t, c], [b, t, e], ...s(ud)).quad([a, y, c], [a, y, e], [a, t, e], [a, t, c], ...s(ud));
    if (top) this.quad([a, t, e], [b, t, e], [b, t, c], [a, t, c]); if (bot) this.quad([a, y, c], [b, y, c], [b, y, e], [a, y, e]);
    return this;
  }
  // Döner yüzey; prof: [r,y] listesi. arc: [başlangıç, süre]
  lathe(x, y, z, prof, seg = 16, { uScale, vScale, flat = 0, isi, arc = [0, Math.PI * 2] } = {}) {
    const rmax = Math.max(...prof.map(p => p[0])), us = uScale ?? Math.max(1, Math.round(2 * Math.PI * rmax / this.tile)); let acc = 0;
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], dr = r1 - r0, dy = y1 - y0, len = Math.hypot(dr, dy) || 1e-6;
      // Yumuşak eğriler için komşu normallerin ortalaması
      const nn = i => { const s = (m) => { if (m < 0 || m >= prof.length - 1) return null; const a = prof[m], b = prof[m + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }; const me = s(j), ot = s(i === 0 ? j - 1 : j + 1); if (!ot || me[0] * ot[0] + me[1] * ot[1] < .8) return me; const a = me[0] + ot[0], b = me[1] + ot[1], l = Math.hypot(a, b); return [a / l, b / l]; };
      const n0 = nn(0), n1 = nn(1), v0 = acc, v1 = acc + (vScale ? vScale * Math.abs(dy || dr) : len / this.tile); acc = v1; const b0 = this.v;
      for (let i = 0; i <= seg; i++) {
        const a = arc[0] + arc[1] * i / seg, s = Math.sin(a), c = Math.cos(a);
        if (isi) this.glow = isi(y + y0); this.vert(x + s * r0, y + y0, z + c * r0, s * n0[0], n0[1], c * n0[0], us * i / seg, v0); if (isi) this.glow = isi(y + y1); this.vert(x + s * r1, y + y1, z + c * r1, s * n1[0], n1[1], c * n1[0], us * i / seg, v1);
        if (i < seg) { const k = b0 + i * 2; if (r0 > 1e-4) this.i.push(k, k + 2, k + 1); if (r1 > 1e-4) this.i.push(k + 1, k + 2, k + 3); }
      }
    }
    return this;
  }
  dome(x, y, z, r, h = r, seg = 20, arc) { const p = []; const n = Math.max(4, seg / 3 | 0); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([r * Math.cos(a), h * Math.sin(a)]); } p[n][0] = 0; return this.lathe(x, y, z, p, seg, { arc, uScale: Math.max(2, Math.round(2 * Math.PI * r / 4)) }); }
  // Kırma çatı
  hip(x, y, z, w, d, h, o = .5) {
    const a = x - w / 2 - o, b = x + w / 2 + o, c = z - d / 2 - o, e = z + d / 2 + o, t = y + h, W2 = w + 2 * o, D2 = d + 2 * o;
    const T = this.tile, f = (p) => p / T, sl = Math.hypot(Math.min(W2, D2) / 2, h);
    if (W2 >= D2) { const k = D2 / 2; this.quad([a, y, e], [b, y, e], [b - k, t, z], [a + k, t, z], 0, 0, f(W2), f(sl)).quad([b, y, c], [a, y, c], [a + k, t, z], [b - k, t, z], 0, 0, f(W2), f(sl)).tri([b, y, e], [b, y, c], [b - k, t, z], [0, 0], [f(D2), 0], [f(D2 / 2), f(sl)]).tri([a, y, c], [a, y, e], [a + k, t, z], [0, 0], [f(D2), 0], [f(D2 / 2), f(sl)]); }
    else { const k = W2 / 2; this.quad([b, y, e], [b, y, c], [x, t, c + k], [x, t, e - k], 0, 0, f(D2), f(sl)).quad([a, y, c], [a, y, e], [x, t, e - k], [x, t, c + k], 0, 0, f(D2), f(sl)).tri([a, y, e], [b, y, e], [x, t, e - k], [0, 0], [f(W2), 0], [f(W2 / 2), f(sl)]).tri([b, y, c], [a, y, c], [x, t, c + k], [0, 0], [f(W2), 0], [f(W2 / 2), f(sl)]); }
    return this;
  }
  // İki nokta arası çubuk
  rod(p, q, r, seg = 5) {
    const d = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), l = d.length(); d.normalize();
    const u = new THREE.Vector3(Math.abs(d.y) > .9 ? 1 : 0, Math.abs(d.y) > .9 ? 0 : 1, 0).cross(d).normalize(), w = d.clone().cross(u), b = this.v;
    for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nx = u.x * c + w.x * s, ny = u.y * c + w.y * s, nz = u.z * c + w.z * s; this.vert(p[0] + nx * r, p[1] + ny * r, p[2] + nz * r, nx, ny, nz, i / seg, 0); this.vert(q[0] + nx * r, q[1] + ny * r, q[2] + nz * r, nx, ny, nz, i / seg, l / this.tile); if (i < seg) { const k = b + i * 2; this.i.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Int8BufferAttribute(this.n.map(v => v * 127), 3, true));
    g.setAttribute('tuv', new THREE.Float32BufferAttribute(this.t, 2)); g.setAttribute('color', new THREE.Uint8BufferAttribute(this.c.map(v => Math.min(255, v * 255)), 3, true)); g.setAttribute('aux', new THREE.Uint8BufferAttribute(this.a, 4));
    g.setIndex(this.v > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
    this.p = this.n = this.t = this.c = this.a = this.i = null; return g;
  }
  mesh(mat, cast = true, rec = true) { const m = new THREE.Mesh(this.geometry(), mat); m.castShadow = cast; m.receiveShadow = rec; return m; }
}
