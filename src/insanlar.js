// İnsanlar: ekran kartında iskelet animasyonu. Her kişi modeli için kemik matrisleri dokuya yazılır.
import * as THREE from 'three';
const NB = 21;
const q2m = (q, o) => { const x = q[o] / 32767, y = q[o + 1] / 32767, z = q[o + 2] / 32767, w = q[o + 3] / 32767; return [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]; };
const mv = (m, x, y, z) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
// Pozları kişinin kendi kemik boylarına uygular, ayağı yere bastırır
export function bones(H) {
  const s = atob(H.q), b = new Uint8Array(s.length); for (let i = 0; i < b.length; i++) b[i] = s.charCodeAt(i); const Q = new Int16Array(b.buffer), F = Q.length / 4 / NB, K = H.J.length, D = new Float32Array(64 * 4 * F * K), stride = [], hip = [];
  for (let k = 0; k < K; k++) {
    const J = H.J[k]; let str = 0, pl = null; for (let f = 0; f < F; f++) {
      const M = [], P = []; for (let i = 0; i < NB; i++) { M[i] = q2m(Q, (f * NB + i) * 4); const p = H.par[i]; if (p < 0) P[i] = [0, 0, 0]; else { const a = mv(M[p], J[i][0] - J[p][0], J[i][1] - J[p][1], J[i][2] - J[p][2]); P[i] = [P[p][0] + a[0], P[p][1] + a[1], P[p][2] + a[2]]; } }
      const sole = [[15, -.055], [19, .055], [18, -.055], [20, .055]].map(([i, dz]) => { const a = mv(M[i], 0, -J[i][1], dz); return [P[i][1] + a[1], P[i][2] + a[2], i]; }), lo = sole.reduce((a, c) => c[0] < a[0] ? c : a); if (f < H.clip.walk[1]) { if (pl !== null) { const same = sole.find((_, i) => i === pl.i); str += Math.max(0, pl.z - same[1]); } pl = { i: sole.indexOf(lo), z: lo[1] }; } if (f === H.clip.sit[0]) hip[k] = -lo[0];
      for (let i = 0; i < NB; i++) { const a = mv(M[i], ...J[i]), m = M[i], o = ((k * F + f) * 64 + i * 3) * 4; D.set([m[0], m[1], m[2], P[i][0] - a[0], m[3], m[4], m[5], P[i][1] - a[1] - lo[0], m[6], m[7], m[8], P[i][2] - a[2]], o); }
    } stride[k] = str * 1.02;
  }
  const t = new THREE.DataTexture(D, 64, F * K, THREE.RGBAFormat, THREE.FloatType); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return { tex: t, F, clip: H.clip, stride, hip };
}
export const SKIN_PARS = `attribute vec4 si,sw,iA; uniform highp sampler2D uBone; mat4 bnM(float i,float f){ ivec2 c=ivec2(int(i+.5)*3,int(f+.5)); vec4 a=texelFetch(uBone,c,0),b=texelFetch(uBone,c+ivec2(1,0),0),d=texelFetch(uBone,c+ivec2(2,0),0); return mat4(a.x,b.x,d.x,0.,a.y,b.y,d.y,0.,a.z,b.z,d.z,0.,a.w,b.w,d.w,1.); } mat4 skM(float f){ mat4 m=bnM(si.x,f)*sw.x; if(sw.y>.004) m+=bnM(si.y,f)*sw.y; if(sw.z>.004) m+=bnM(si.z,f)*sw.z; if(sw.w>.004) m+=bnM(si.w,f)*sw.w; return m; } mat4 pose(){ mat4 m=skM(iA.x); if(iA.z>.01) m=m*(1.-iA.z)+skM(iA.y)*iA.z; return m; }`;
export function depthMat(tex) { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = s => { s.uniforms.uBone = { value: tex }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SKIN_PARS).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed=(pose()*vec4(transformed,1.)).xyz;'); }; m.customProgramCacheKey = () => 'insanD'; return m; }
// Kişinin durumuna göre hareket seç, yumuşak geçişle kareleri hesapla
export function anim(f, B, dt, want, dist) {
  if (f.ca === undefined) { f.ca = f.cb = want; f.bl = 0; f.fa = f.fb = Math.random(); } if (want !== f.ca) { f.cb = f.ca; f.fb = f.fa; f.ca = want; f.bl = 1; if (!(want === 'walk' || want === 'chase') || !(f.cb === 'walk' || f.cb === 'chase')) f.fa = Math.random(); }
  const step = c => c === 'walk' || c === 'chase' ? dist / (B.stride[f.k] * f.sc) : dt / ({ idle: 5.5, sit: 6.5, photo: 4, phone: 5, work: 2.6, fish: 7 })[c]; f.fa = (f.fa + step(f.ca)) % 1; f.fb = (f.fb + step(f.cb)) % 1; f.bl = Math.max(0, f.bl - dt * 3.2);
  const row = (c, p) => { const [o, n] = B.clip[c]; return f.k * B.F + o + Math.min(n - 1, p * n | 0); }; const e = f.bl * f.bl * (3 - 2 * f.bl); return [row(f.ca, f.fa), row(f.cb, f.fb), e];
}
