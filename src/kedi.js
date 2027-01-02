// Kedi: tek parça gövde, iskelet, ayakları yere basan yürüyüş ve katman katman tüy
import * as THREE from 'three';
import { veri } from './yukle.js';
import { patch, clamp, damp, lerp, U } from './util.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), C = x => new THREE.Color(x), ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export async function kediYukle(id) {
  const b = await new Response(new Blob([await veri(id)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new DataView(b).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), out = { _: H._ };
  for (const k of ['y', 'd']) {
    const h = H[k], o = []; let p = 4 + n + h.o; for (const l of h.b) { o.push(p); p += l; } const q = new Uint16Array(b, o[0], h.v * 4), P = new Float32Array(h.v * 3); for (let i = 0; i < h.v; i++) for (let j = 0; j < 3; j++) P[i * 3 + j] = h.lo[j] + q[i * 4 + j] / 65535 * h.sc[j];
    const g = new THREE.BufferGeometry(), A = (ad, T, i, norm) => g.setAttribute(ad, new THREE.BufferAttribute(new T(b, o[i], h.v * 4), 4, norm)); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); const N = new Int8Array(b, o[2], h.v * 4), N3 = new Float32Array(h.v * 3); for (let i = 0; i < h.v; i++) for (let j = 0; j < 3; j++) N3[i * 3 + j] = N[i * 4 + j] / 127; g.setAttribute('normal', new THREE.BufferAttribute(N3, 3)); A('yon', Int8Array, 3, true); A('ozl', Uint8Array, 4, true); A('skinIndex', Uint8Array, 5, false); A('skinWeight', Uint8Array, 6, true); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b, o[1], h.i), 1)); out[k] = g;
  }
  return out;
}
// ---------- Tüy ----------
const GURULTU = `float kh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float kn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z);}
uniform vec3 uK0,uK1,uK2;uniform float uDes,uYog,uYara,uTon;varying vec3 vR,vN0;varying vec4 vO;varying float vH;
// tekir deseni: sırtta çizgi, yanlarda bantlar, alında M, kuyrukta halkalar
vec3 desen(vec3 p){float n=kn(p*70.),x=abs(p.x),bas=smoothstep(.145,.175,p.z)*smoothstep(.27,.30,p.y),kuy=1.-smoothstep(-.215,-.19,p.z),bac=(1.-smoothstep(.15,.185,p.y))*(1.-kuy);
float gov=(1.-bas)*(1.-kuy)*(1.-bac),s=0.;
s=max(s,gov*smoothstep(.12,.55,sin(p.z*96.-(p.y-.24)*26.+n*3.1+sin(p.y*40.)*.5)*.9+(kn(p*28.)-.5)*.8)*smoothstep(.185,.225,p.y));
s=max(s,(1.-bas)*(1.-smoothstep(.007,.017,x+n*.006))*smoothstep(.245,.27,p.y)*(1.-bac));
s=max(s,bac*smoothstep(.25,.6,sin(p.y*190.+n*2.4)+(kn(p*40.)-.5)*.6)*smoothstep(.03,.06,p.y)*.9);
s=max(s,kuy*max(smoothstep(.0,.45,sin(p.z*165.+n*1.2)),1.-smoothstep(-.445,-.425,p.z)));
float M=smoothstep(.3,.7,sin(x*390.+.5+n*1.1))*smoothstep(.337,.347,p.y)*(1.-smoothstep(.222,.232,p.z));
float yn=smoothstep(.55,.9,sin((p.y+p.z*.55)*300.+n*1.5))*smoothstep(.031,.038,x)*(1.-smoothstep(.325,.34,p.y));
s=max(s,bas*max(M,yn*.85));
vec3 c=mix(uK0,uK1,s*uDes);float ac=max((1.-smoothstep(.175,.20,p.y))*smoothstep(-.15,-.1,p.z)*(1.-bac)*(1.-smoothstep(.03,.05,x)),bas*(1.-smoothstep(.016,.027,length(p-vec3(0.,.299,.236)))));
ac=max(ac,bas*(1.-smoothstep(.277,.300,p.y))*.9);ac=max(ac,bas*(1.-smoothstep(.0,.006,abs(length(vec2((x-.0225)/1.25,p.y-.3245))-.0165)))*smoothstep(.2,.212,p.z)*.55);ac=max(ac,(1.-bas)*smoothstep(.095,.125,p.z)*(1.-smoothstep(.235,.28,p.y))*.55);ac=max(ac,(1.-smoothstep(.018,.034,p.y))*.5);
if(uDes<.5){float b=smoothstep(.42,.52,kn(p*13.+3.)+(.235-p.y)*2.2+bas*.12-kuy*.5);c=mix(uK0,uK2,max(b,ac));}else c=mix(c,uK2,ac);
return c;}`;
const KOLOR = `
{vec3 kp=vR;float px=length(fwidth(vR))*uYog*2.;vec3 kN=normalize(vN0);float H=vH,ton=1.;
if(H>0.){float ls=exp2(-max(0.,ceil(log2(px+1e-5))));vec3 q=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6)*vR*uYog*ls;q+=1.1*sin(q.yzx*.71+1.3)+.5*sin(q.zxy*1.93);vec3 id=floor(q);float hs=mix(.42,1.,kh(id+7.))*mix(.72,1.,kn(vR*240.));if(H>hs||vO.y<.03)discard;vec3 f=fract(q)-.5;f-=kN*dot(f,kN);if(length(f)>.70*(1.-.72*H/hs))discard;ton=1.+(kh(id+3.)-.5)*uTon;}
vec3 c=desen(kp);float x=abs(kp.x);c=mix(c*1.0,c*c*1.5+.02,.12);c*=ton*mix(.40,1.12,pow(H,.75));c=mix(c,c*vec3(1.10,1.02,.90),smoothstep(.5,1.,H));
if(vO.y<.012)c*=1.9;
float r2=vO.z*6.375;if(r2>1.5&&r2<2.5)c=mix(vec3(.42,.22,.18),c*1.6,.28);if(r2>2.5&&r2<3.5)c=vec3(.16,.025,.03);
float bz=smoothstep(.2,.21,kp.z);float nz=length((kp-vec3(0.,.3130,.2462))*vec3(1.,1.15,1.));if(bz>.5&&H<.01){c=mix(c,vec3(.33,.125,.105),1.-smoothstep(.0062,.0074,nz));c*=1.-.8*(1.-smoothstep(.0008,.0016,length(vec2(x-.0030,kp.y-.3118))))*step(nz,.009);c=mix(c,vec3(.03,.015,.015),(1.-smoothstep(.0006,.0014,x))*step(.298,kp.y)*step(kp.y,.3095)*step(.236,kp.z));}
float gq=length(vec2((x-.0225)/1.32,(kp.y-.3245)/1.0));c=mix(c,vec3(.022,.016,.014),bz*(1.-smoothstep(.0098,.0120,gq)));
if(uYara>0.){vec2 a=kp.xy-vec2(-.006,.3060);float sc=abs(a.x*.83-a.y*.56+.0012*sin(a.y*900.));c=mix(c,vec3(.34,.13,.11),bz*(1.-smoothstep(.0009,.0022,sc))*step(length(a),.021));}
diffuseColor.rgb=c*mix(.35,1.,vO.x);}`;
export const PALET = { tekir: [0x86725a, 0x1d1712, 0xc4b193, 1], sari: [0xb5713a, 0x74381a, 0xe6d2b4, 1], kara: [0x17161a, 0x0d0c10, 0xd9d4cb, 0], gri: [0x6c6f74, 0x24262b, 0xbfc0c0, 1], pasa: [0x7a5f42, 0x120d0a, 0xb59c78, 1] };
let GOZ, LID, BIY, DIS; const gozDoku = () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 6, 64, 64, 62); r.addColorStop(0, '#ffe27a'); r.addColorStop(.35, '#e8a91f'); r.addColorStop(.72, '#a8680e'); r.addColorStop(.86, '#3a2206'); r.addColorStop(1, '#0c0805'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); g.globalAlpha = .35; for (let i = 0; i < 90; i++) { const a = i / 90 * 6.283, q = 20 + (i * 7919 % 13); g.strokeStyle = i & 1 ? '#fff2a8' : '#5c3506'; g.beginPath(); g.moveTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); g.lineTo(64 + Math.cos(a) * 50, 64 + Math.sin(a) * 50); g.stroke(); } g.globalAlpha = 1; g.fillStyle = '#030202'; g.beginPath(); g.ellipse(64, 64, 8.5, 41, 0, 0, 7); g.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
// düzlemde iki kemikli bacak çözümü; açılar x ekseni etrafında, (y,z) düzleminde
const aci = (y, z) => Math.atan2(z, y), don = (p, a) => [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)], sar = a => Math.atan2(Math.sin(a), Math.cos(a));
const BAC = [['on', 'L', .25], ['on', 'R', .75], ['ar', 'L', 0], ['ar', 'R', .5]];
export class KediGovde {
  constructor(D, { palet = 'tekir', low = false, buyuk = false } = {}) {
    const p = PALET[palet], n = buyuk ? low ? 9 : 20 : low ? 4 : 10, g = D[buyuk && !low ? 'y' : 'd'], o = this.o = new THREE.Group(), B = this.B = {}, L = []; this.R = {}; this.ph = Math.random(); this.T = Math.random() * 9; this.bl = 2; this.kul = [0, 0]; this.k = {};
    D._.forEach(([ad, u, x, y, z]) => { const b = B[ad] = new THREE.Bone(); this.R[ad] = V3(x, y, z); b.position.set(x, y, z); if (u >= 0) { b.position.sub(this.R[D._[u][0]]); B[D._[u][0]].add(b); } else o.add(b); L.push(b); }); o.updateMatrixWorld(true); this.kok0 = B.kok.position.clone(); this.boy0 = B.boy.position.clone();
    const u = this.u = { uK0: { value: C(p[0]) }, uK1: { value: C(p[1]) }, uK2: { value: C(p[2]) }, uDes: { value: p[3] }, uYog: { value: buyuk ? low ? 760 : 900 : low ? 340 : 420 }, uYara: { value: buyuk ? 1 : 0 }, uTon: { value: low ? .24 : .44 }, uBoy: { value: 1 } };
    const m = patch(new THREE.MeshStandardMaterial({ roughness: .74 }), { key: 'kedi', uniforms: u, vPars: 'attribute vec4 yon,ozl;attribute float kat;uniform float uBoy;varying vec3 vR,vN0;varying vec4 vO;varying float vH;', vert: 'vR=position;vN0=normal;vO=ozl;vH=kat;{float ln=ozl.y*.016*uBoy;transformed+=normal*ln*kat*.72+yon.xyz*ln*kat*kat*.95;}', fPars: GURULTU, color: KOLOR });
    const sk = new THREE.Skeleton(L), kur = ge => { const q = new THREE.SkinnedMesh(ge, m); q.bind(sk, new THREE.Matrix4()); q.frustumCulled = false; q.receiveShadow = true; o.add(q); return q; }; this.g = kur(g); this.g.castShadow = true;
    const ig = new THREE.InstancedBufferGeometry(); for (const k in g.attributes) ig.setAttribute(k, g.attributes[k]); ig.setIndex(g.index); ig.instanceCount = n; ig.setAttribute('kat', new THREE.InstancedBufferAttribute(new Float32Array(n).map((_, i) => (i + 1) / n), 1)); this.ty = kur(ig);
    // göz, kapak, bıyık, diş
    GOZ ||= gozDoku(); this.gm = new THREE.MeshStandardMaterial({ map: GOZ, emissiveMap: GOZ, emissive: 0xffffff, emissiveIntensity: .12, roughness: .06 }); const sg = new THREE.SphereGeometry(.0112, 24, 18), ps = sg.attributes.position, uv = sg.attributes.uv; for (let i = 0; i < ps.count; i++) uv.setXY(i, .5 + ps.getX(i) / .0212, ps.getZ(i) > 0 ? .5 + ps.getY(i) / .0212 : .02);
    LID ||= new THREE.SphereGeometry(.0119, 20, 10, 0, 6.2832, 0, 1.45); const lm = new THREE.MeshStandardMaterial({ color: C(p[1]).lerp(C(p[0]), .25), roughness: .9 }), bas = (ad, x, y, z) => V3(x, y, z).sub(this.R[ad]); this.goz = []; this.kpk = [];
    for (const s of [1, -1]) { const e = new THREE.Mesh(sg, this.gm); e.position.copy(bas('bas', s * .0212, .3245, .2142)); e.rotation.set(-.06, s * .36, 0, 'YXZ'); B.bas.add(e); this.goz.push(e); const l = new THREE.Mesh(LID, lm); e.add(l); this.kpk.push(l); }
    if (!BIY) { const q = []; for (const s of [1, -1]) for (let i = 0; i < 7; i++) { const a = [s * .0165, .2995 + (i % 3) * .0032, .2345 - (i / 3 | 0) * .003], yy = (i - 3) * .0042 + .002, e = [s * (.062 + (i % 4) * .006), a[1] + yy, a[2] - .010 - (i % 3) * .008], m_ = [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2 + .005, (a[2] + e[2]) / 2 + .006]; for (const [P, Q, w] of [[a, m_, .00035], [m_, e, .00022]]) { const w2 = Q === e ? .00004 : .00022; q.push(P[0], P[1] - w, P[2], P[0], P[1] + w, P[2], Q[0], Q[1] + w2, Q[2], P[0], P[1] - w, P[2], Q[0], Q[1] + w2, Q[2], Q[0], Q[1] - w2, Q[2]); } } BIY = new THREE.BufferGeometry(); BIY.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); BIY.computeVertexNormals(); DIS = new THREE.ConeGeometry(.0014, .0078, 8).rotateX(Math.PI); }
    if (!low || buyuk) { const b = new THREE.Mesh(BIY, new THREE.MeshStandardMaterial({ color: 0xe9e4da, roughness: .5, side: THREE.DoubleSide, emissive: 0x2a2825 })); b.position.copy(this.R.bas).negate(); B.bas.add(b); const dm = new THREE.MeshStandardMaterial({ color: 0xe8dfc8, roughness: .3 }); for (const s of [1, -1]) { const d = new THREE.Mesh(DIS, dm); d.position.copy(bas('bas', s * .0072, .2945, .2335)); B.bas.add(d); const e = new THREE.Mesh(DIS, dm); e.scale.setScalar(.75); e.rotation.x = Math.PI; e.position.copy(bas('cene', s * .0058, .2945, .2345)); B.cene.add(e); } const dl = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8).scale(.0062, .0018, .0135), new THREE.MeshStandardMaterial({ color: 0xb04a4c, roughness: .35 })); dl.position.copy(bas('cene', 0, .2952, .220)); B.cene.add(dl); }
    this.poz(.016, {});
  }
  /* sp: hız (dünya), cr: sinme, hava: havada, u: sıçrama oranı, his: tıslama, bak/bakY: bakış, olu: yere serilme */
  poz(dt, { sp = 0, cr = 0, hava = 0, u = 0, his = 0, bak = 0, bakY = 0, olu = 0, kisik = 0 }) {
    const B = this.B, R = this.R, K = this.k, S = this.o.scale.x, v = sp / S, d = (k, x, h = 9) => K[k] = damp(K[k] ?? x, x, h, dt), run = d('run', ss(1.1, 2.1, v), 6), yur = d('yur', clamp(v / .18), 10), c = d('cr', cr), hv = d('hv', hava ? 1 : 0, 16), hs = d('his', his, 12), ol = d('olu', olu, 5); this.T += dt; const T = this.T, Lp = lerp(.36, .90, run), D = lerp(.62, .36, run); this.ph = (this.ph + v * dt / Lp) % 1; const ph = this.ph, w = ph * 6.2832;
    const gal = run * Math.sin(w + .6) * .30 * (1 - hv), ug = u < .55 ? ss(0, .3, u) : 1 - ss(.55, 1, u), ap = lerp(.02 * Math.sin(w * 2) * yur + gal - c * .05, lerp(.30, -.35, u) * .5, hv), ab = -gal * .9 + c * .06 + hs * .30 - hv * .12, ag = -gal * .9 + c * .10 - hs * .42 + hv * .05;
    const ky = -c * .092 + (1 - hv) * (run * Math.abs(Math.sin(w)) * .022 + yur * (1 - run) * Math.sin(w * 2) * .004) + Math.sin(T * 1.9) * .0012 - ol * .02 + hs * .012; B.kok.position.set(this.kok0.x + Math.sin(w) * .006 * yur * (1 - run), this.kok0.y + ky, this.kok0.z); B.pel.rotation.set(ap, Math.sin(w) * .05 * yur * (1 - run), Math.cos(w) * .04 * yur); B.bel.rotation.set(ab, -Math.sin(w) * .04 * yur * (1 - run), 0); B.gog.rotation.set(ag, -Math.sin(w) * .05 * yur * (1 - run), -Math.cos(w) * .05 * yur);
    // düzlemdeki eklem yerleri: bacak çözümü gövdenin eğiminden sonra yapılır
    const P = ad => [R[ad].y, R[ad].z], F = (a, b) => [a[0] - b[0], a[1] - b[1]], top = (a, b) => [a[0] + b[0], a[1] + b[1]], k0 = [B.kok.position.y, B.kok.position.z], bel = top(k0, don(F(P('bel'), P('pel')), ap)), gog = top(bel, don(F(P('gog'), P('bel')), ap + ab)), A3 = ap + ab + ag;
    for (const [ad, s, of] of BAC) {
      const on = ad === 'on', ofs = lerp(of, on ? (s === 'L' ? .50 : .62) : (s === 'L' ? 0 : .10), run), f = (ph + ofs) % 1, A = Lp * D * .5, st = f < D; let z = st ? lerp(A, -A, f / D) : lerp(-A, A, ss(0, 1, (f - D) / (1 - D))), y = st ? 0 : Math.sin((f - D) / (1 - D) * Math.PI) * lerp(.032, .075, run), kiv = st ? Math.max(0, f / D - .8) * 2.2 : Math.sin((f - D) / (1 - D) * Math.PI) * 1.15; z *= yur; y *= yur; kiv *= yur;
      z += c * (on ? .022 : .012); if (hs > .01 && on) z += hs * .012; const hz = on ? lerp(.135, .05, ss(.5, 1, u)) : lerp(-.17, .09, ss(.35, 1, u)), hy = (on ? lerp(.10, .015, ss(.55, 1, u)) : lerp(.02, .05, u)); z = lerp(z, hz, hv); y = lerp(y, hy, hv); kiv = lerp(kiv, on ? .3 : lerp(1.1, -.1, u), hv); if (ol > .01) { z = lerp(z, on ? .05 : -.05, ol); y = lerp(y, .03, ol); kiv = lerp(kiv, .9, ol); }
      const ust = on ? A3 : ap, k = on ? gog : k0, n0 = ad + '0' + s, n1 = ad + '1' + s, n2 = ad + '2' + s, n3 = ad + '3' + s, kl = top(k, don(F(P(n0), P(on ? 'gog' : 'pel')), ust)); let H; const mt = on ? 0 : c * .32 + kiv * .35 + run * .1;
      if (on) H = top(P(n2), [y, z]); else { const q = F(P(n3), P(n2)); H = F(top(P(n3), [y, z]), don(q, mt)); }
      const a = F(P(n1), P(n0)), b = F(P(n2), P(n1)), l1 = Math.hypot(...a), l2 = Math.hypot(...b), e = F(H, kl), uz = clamp(Math.hypot(...e), Math.abs(l1 - l2) + .004, (l1 + l2) * .998), fi = aci(...e), q1 = Math.acos(clamp((l1 * l1 + uz * uz - l2 * l2) / (2 * l1 * uz), -1, 1)) * (on ? 1 : -1), f1 = fi + q1, dz = [kl[0] + Math.cos(f1) * l1, kl[1] + Math.sin(f1) * l1], hd = [kl[0] + Math.cos(fi) * uz, kl[1] + Math.sin(fi) * uz], r1 = sar(f1 - aci(...a)), r2 = sar(aci(...F(hd, dz)) - aci(...b));
      B[n0].rotation.x = sar(r1 - ust); B[n1].rotation.x = sar(r2 - r1); if (on) B[n2].rotation.x = sar(kiv - r2); else { B[n2].rotation.x = sar(mt - r2); B[n3].rotation.x = sar(kiv * .5 - mt); }
    }
    const by = d('bak', clamp(bak, -1.1, 1.1), 8), bp = d('bp', clamp(bakY, -.9, .6), 8), kf = -(A3) * .9; B.boy.rotation.set(kf * .5 + c * .34 + bp * .45 + run * .25 + hs * .1, by * .45, 0); B.bas.rotation.set(kf * .5 - c * .30 + bp * .55 - run * .22 - hs * .05 + Math.sin(w * 2) * .02 * yur, by * .55, Math.sin(T * .7) * .03); B.cene.rotation.x = -.13 + hs * .72 + ol * .15;
    const kal = lerp(lerp(.16, -.10, c), .05, run) + hs * .30 + hv * .1; for (let i = 0; i < 6; i++) { const q = B['k' + i].rotation; q.x = (i < 2 ? kal * 1.5 : kal * (i > 3 ? 1.5 : .6)) + Math.sin(T * 1.3 - i * .6) * .05; q.y = Math.sin(T * (1.5 + hs * 5 + c * 2) - i * .75) * (.10 + i * .035) * (1 - run * .6) * (1 - ol); }
    this.u.uBoy.value = 1 + hs * .45; if ((this.kt = (this.kt || 0) - dt) < 0) { this.kt = .6 + Math.random() * 3; this.kul[Math.random() < .5 ? 0 : 1] = .5; } ['L', 'R'].forEach((n, i) => { const s = i ? -1 : 1, t = this.kul[i] = damp(this.kul[i], 0, 7, dt), r = B['ku' + n].rotation; r.set(-hs * .85 - c * .15, s * (t * .9 + hs * .7), -s * (hs * .55 + c * .12)); });
    this.bl -= dt; if (this.bl < -.16) this.bl = 1.5 + Math.random() * 4; const gk = ol > .5 ? 1 : Math.max(this.bl < 0 ? Math.sin(-this.bl / .16 * Math.PI) : 0, .20 + kisik * .18 + hs * .05); this.kpk.forEach((l, i) => l.rotation.set(lerp(-.75, 1.15, gk), 0, (i ? 1 : -1) * (.16 + kisik * .22 + hs * .2))); this.gm.emissiveIntensity = (.10 + (U.uNight?.value || 0) * .55) * (1 - ol);
  }
}
