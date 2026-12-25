// İnsanlar: ekran kartında iskelet animasyonu. Her kişi modeli için kemik matrisleri dokuya yazılır.
import * as THREE from 'three';
import { U, clamp, damp, wrapPi } from './util.js';
const NB = 21, BOY = 3, BAS = 4; // boyun ve baş kemiği
export const BAK = { p: null }; // insanların göz ucuyla izlediği martının yeri
const q2m = (q, o) => { const x = q[o] / 32767, y = q[o + 1] / 32767, z = q[o + 2] / 32767, w = q[o + 3] / 32767; return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; };
const mv = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
// Pozları kişinin kendi kemik boylarına uygular, ayağı yere bastırır
export function bones(H) {
  const s = atob(H.q), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); const Q = new Int16Array(b.buffer), F = Q.length / 4 / NB, K = H.J.length, D = new Float32Array(64 * 4 * F * K), stride = [], hip = [];
  for (let k = 0; k < K; k++) {
    const J = H.J[k]; let str = 0, pl = null; for (let f = 0; f < F; f++) {
      const M = [], P = []; for (let i = 0; i < NB; i++) { M[i] = q2m(Q, (f * NB + i) * 4); const p = H.par[i]; if (p < 0) P[i] = [0, 0, 0]; else { const a = mv(M[p], J[i][0] - J[p][0], J[i][1] - J[p][1], J[i][2] - J[p][2]); P[i] = [P[p][0] + a[0], P[p][1] + a[1], P[p][2] + a[2]]; } }
      const sole = [[15, -.055], [19, .055], [18, -.055], [20, .055]].map(([i, dz]) => { const a = mv(M[i], 0, -J[i][1], dz); return [P[i][1] + a[1], P[i][2] + a[2], i]; }), lo = sole.reduce((a, c) => c[0] < a[0] ? c : a); if (f < H.clip.walk[1]) { if (pl !== null) { const same = sole.find((_, i) => i === pl.i); str += Math.max(0, pl.z - same[1]); } pl = { i: sole.indexOf(lo), z: lo[1] }; } if (f === H.clip.sit[0]) hip[k] = -lo[0];
      for (let i = 0; i < NB; i++) { const a = mv(M[i], ...J[i]), m = M[i], o = ((k * F + f) * 64 + i * 3) * 4; D.set([m[0], m[1], m[2], P[i][0] - a[0], m[3], m[4], m[5], P[i][1] - a[1] - lo[0], m[6], m[7], m[8], P[i][2] - a[2]], o); } D.set([J[BAS][1], J[BAS][2], .5 * (J[0][1] + J[1][1]), 0], ((k * F + f) * 64 + 63) * 4); // son sütun: baş ekleminin ve belin yeri
    } stride[k] = str * 1.02;
  }
  const t = new THREE.DataTexture(D, 64, F * K, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return { tex: t, F, clip: H.clip, stride, hip };
}
// iA.x: kare ve küsuratında baş dönüşü. iA.y: ikinci kare ve küsuratında ağırlık aktarma. iA.z: tam kısmı baş eğimi (32 düz), küsuratı iki karenin karışımı
export const SKIN_PARS = `attribute vec4 si,sw,iA; uniform highp sampler2D uBone; mat4 bnM(float i,float f){ ivec2 c=ivec2(int(i+.5)*3,int(f+.5)); vec4 a=texelFetch(uBone,c,0),b=texelFetch(uBone,c+ivec2(1,0),0),d=texelFetch(uBone,c+ivec2(2,0),0); return mat4(a.x,b.x,d.x,0.,a.y,b.y,d.y,0.,a.z,b.z,d.z,0.,a.w,b.w,d.w,1.); } mat4 skM(float f){ mat4 m=bnM(si.x,f)*sw.x; if(sw.y>.004) m+=bnM(si.y,f)*sw.y; if(sw.z>.004) m+=bnM(si.z,f)*sw.z; if(sw.w>.004) m+=bnM(si.w,f)*sw.w; return m; }
mat4 pose(){ float e=fract(iA.z),q=(iA.x-floor(iA.x+.5))*2.4,s=(iA.y-floor(iA.y+.5))*.1,n=(floor(iA.z)-32.)*.0125; mat4 m=skM(iA.x); if(e>.01) m=m*(1.-e)+skM(iA.y)*e; if(abs(q)+abs(n)+abs(s)>.002){ vec4 c=texelFetch(uBone,ivec2(63,int(iA.x+.5)),0); float w=dot(sw,vec4(lessThan(abs(si-4.),vec4(.5)))+.45*vec4(lessThan(abs(si-3.),vec4(.5)))); if(w>.01){ float a=q*w,b=n*w,ca=cos(a),sa=sin(a),cb=cos(b),sb=sin(b); mat3 r=mat3(ca,0.,-sa,0.,1.,0.,sa,0.,ca)*mat3(1.,0.,0.,0.,cb,sb,0.,-sb,cb); vec3 p=vec3(0.,c.x,c.y); m=m*mat4(vec4(r[0],0.),vec4(r[1],0.),vec4(r[2],0.),vec4(p-r*p,1.)); } float h=clamp(position.y/c.z,0.,1.); m[3].x+=s*h*h*(3.-2.*h)*(1.-.45*clamp((position.y-c.z)/.6,0.,1.)); } return m; }`;
export function depthMat(tex) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.uniforms.uBone = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=(pose()*vec4(transformed,1.)).xyz;'); }; m.customProgramCacheKey = () => 'insanD'; return m; }
// Kişinin durumuna göre hareket seç, yumuşak geçişle kareleri hesapla. Yakındakilerde kare arası da doldurulur
const SURE = { idle: 5.5, sit: 6.5, photo: 4, phone: 5, work: 2.6, fish: 7 }, OUT = [0, 0, 0], yur = c => c === 'walk' || c === 'chase', kare = (f, B, c, p, ek) => { const [o, n] = B.clip[c], i = p * n | 0; return f.k * B.F + o + (i + ek) % n; };
export function anim(f, B, dt, want, dist) {
  if (f.ca === undefined) { f.ca = f.cb = want; f.bl = 0; f.fa = f.fb = Math.random(); f.hz = .82 + Math.random() * .36; f.by = f.bp = f.ty = f.tp = f.ag = f.agH = 0; f.bt = Math.random() * 3; f.at_ = Math.random() * 4; }
  // yeni hâl: geçişin ortasında geri dönülürse karışım tersine döner, üçüncü bir hâl gelirse geçişin bitmesini bekler
  if (want !== f.ca) { if (want === f.cb && f.bl > 0) { const a = f.fa; f.cb = f.ca; f.ca = want; f.fa = f.fb; f.fb = a; f.bl = 1 - f.bl; } else if (f.bl < .06) { f.cb = f.ca; f.fb = f.fa; f.ca = want; f.bl = 1; if (!yur(want) || !yur(f.cb)) { const n = B.clip[want][1]; f.fa = (Math.random() * n | 0) / n + 1e-4; } } }
  const yu = yur(f.ca), ad = dist / (B.stride[f.k] * f.sc); f.fa = (f.fa + (yu ? ad : f.bl > 0 ? 0 : dt * f.hz / SURE[f.ca])) % 1; f.fb = (f.fb + (yur(f.cb) ? ad : dt * f.hz / SURE[f.cb])) % 1; f.bl = Math.max(0, f.bl - dt * (yu ? 3.6 : 2.7));
  const c = U.uCam.value, cx = f.x - c.x, cz = f.zz - c.z, yk = cx * cx + cz * cz < 900; let q = 0, n = 0, s = 0;
  if (yk) { // yakındaki kişi martıyı fark eder, bakar, sonra işine döner; ayaktaysa ağırlığını bacaktan bacağa geçirir
    const P = BAK.p || c, dx = P.x - f.x, dz = P.z - f.zz, d2 = dx * dx + dz * dz; if ((f.bt -= dt) < 0) { f.bk_ = !f.bk_; f.bt = f.bk_ ? 1.4 + Math.random() * 3 : 1.2 + Math.random() * 4.5; } let ty = 0, tp = 0; if (f.bk_ && d2 < 64 && f.ca !== 'photo' && f.ca !== 'chase') { const a = wrapPi(Math.atan2(dx, dz) - f.wy); if (Math.abs(a) < 2) { ty = clamp(a * .8, -1, 1); tp = clamp(Math.atan2((f.yy || 0) + (f.sit ? 1.15 : 1.6) * f.sc - P.y, Math.sqrt(d2)) * .75, -.36, .38); } }
    f.ty = damp(f.ty, ty, 7, dt); f.tp = damp(f.tp, tp, 7, dt); f.by = damp(f.by, f.ty, 9, dt); f.bp = damp(f.bp, f.tp, 9, dt); q = clamp(f.by / 2.4, -.45, .45); n = f.bp / .0125;
    if ((f.at_ -= dt) < 0) { f.at_ = 2.5 + Math.random() * 5; f.agH = (Math.random() < .5 ? -1 : 1) * (.15 + Math.random() * .29); } f.ag = damp(f.ag, f.ca === 'idle' || f.ca === 'phone' || f.ca === 'photo' || f.ca === 'fish' ? f.agH : 0, 1.8, dt); s = f.ag;
  }
  const e = f.bl > 0 ? f.bl * f.bl * (3 - 2 * f.bl) : yk ? f.fa * B.clip[f.ca][1] % 1 : 0; OUT[0] = kare(f, B, f.ca, f.fa, 0) + q; OUT[1] = (f.bl > 0 ? kare(f, B, f.cb, f.fb, 0) : kare(f, B, f.ca, f.fa, 1)) + s; OUT[2] = Math.floor(32 + clamp(n, -31, 31)) + Math.min(.998, e); return OUT;
}
