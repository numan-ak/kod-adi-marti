// Hareket eden her şey: vapurlar, tekneler, tramvay, arabalar, insanlar, martı sürüleri
import * as THREE from 'three';
import { Builder, L } from './build.js';
import { ll, slab, ground, sdf, surface } from './geo.js';
import { rng, U, patch, lerp } from './util.js';
import { waveY } from './water.js';

function hull(b, len, w, h, prof, col, y0 = -1.4) { // gövde enine kesitleri
  const n = 18, st = i => { const t = i / n * 2 - 1, k = prof(t); return { z: t * len / 2, w: w / 2 * k, y: h + Math.max(0, Math.abs(t) - .55) ** 2 * 5.5 * (t > 0 ? 1.25 : .5) }; };
  for (let i = 0; i < n; i++) { const a = st(i), c = st(i + 1); for (const s of [-1, 1]) for (const [y0a, y1a, f0, f1, cl] of [[y0, .15, .72, .93, 0x7c2a22], [.15, 1, .93, 1, col]]) {
    const A = [s * a.w * f0, y0a, a.z], C = [s * c.w * f0, y0a, c.z], T = [s * c.w * f1, y1a === 1 ? c.y : y1a, c.z], D = [s * a.w * f1, y1a === 1 ? a.y : y1a, a.z]; b.style('plain', cl, 9, y1a === 1 ? 40 : 0, 0, 0); s < 0 ? b.quad(A, C, T, D) : b.quad(C, A, D, T); }
    b.style('plank', 0xd8c4a4, 4); b.quad([-c.w, c.y - .7, c.z], [c.w, c.y - .7, c.z], [a.w, a.y - .7, a.z], [-a.w, a.y - .7, a.z]); }
}
// Klasik şehir hatları tipi vapur (boy 62 m)
function ferryGeo() {
  const b = new Builder(), W = 0xfaf7ee; hull(b, 62, 12.4, 3.4, t => Math.pow(1 - Math.pow(Math.abs(t), t > 0 ? 2.6 : 3.4), .62) * .98 + .02, 0x1d2226);
  b.style('plain', 0xe9b23a, 6).box(6.12, 2.62, 0, .12, .22, 34).box(-6.12, 2.62, 0, .12, .22, 34);
  const deck = (y, w, l, z, h, gl) => { b.style('ferry', W, 9, gl, 11 + y).box(0, y, z, w, h, l, { top: 0, uv: [w / 9, 1, Math.round(l / 9)] }); b.style('plain', 0xf6f2e6, 8, 30).box(0, y + h, z, w + 1.3, .22, l + 2.4, { bot: 1 }); };
  deck(2.7, 10.4, 45, -1, 2.9, 40); deck(5.8, 9.2, 36, 0, 2.7, 40);
  b.style('ferry', W, 9, 60, 77).box(0, 8.75, 11, 6.6, 2.7, 5.4, { top: 0, uv: [1, 1, 1] }); b.style('plain', 0xf6f2e6, 8, 30).box(0, 11.45, 11, 7.8, .2, 6.6, { bot: 1 });
  b.style('plain', 0xe7a92e, 6, 130).lathe(0, 8.7, -2, [[1.75, 0], [1.6, 4.7]], 18); b.style('plain', 0x17191b, 6).lathe(0, 13.4, -2, [[1.68, 0], [1.66, 1.5], [1.3, 1.5], [1.2, .6]], 18); b.style('plain', 0xf4f0e6, 6, 90).lathe(0, 11.2, -2, [[1.72, 0], [1.7, .5]], 18);
  b.style('plank', 0xb58b57, 4).rod([0, 8.8, 16.6], [0, 19, 15.6], .13).rod([0, 8.8, -14], [0, 17, -14.6], .13).rod([0, 2.7, -30], [0, 9.9, -30.6], .05).rod([-2.6, 16.4, 15.8], [2.6, 16.4, 15.8], .06); b.style('plain', 0x333333).rod([0, 18.6, 15.6], [0, 16.6, -14.6], .025, 3);
  for (const s of [-1, 1]) { for (const z of [-9, -4]) { b.style('plain', 0xf8f5ec, 5, 40).lathe(s * 3.9, 9.35, z, [[0, 0], [.9, .5], [1, .95]], 10); b.style('plain', 0xe7772e, 4).box(s * 3.9, 10.3, z, 1.6, .12, 3.4); } for (const [y, w, z0, z1] of [[2.7, 5.55, 22, 27], [2.7, 5.4, -28, -24], [8.7, 4.9, -18.5, 18.5]]) { b.style('plain', 0xf6f3ea, 4, 20).rod([s * w, y + 1.15, z0], [s * w, y + 1.15, z1], .045).rod([s * w, y + .65, z0], [s * w, y + .65, z1], .03); for (let z = z0; z <= z1; z += 1.6) b.rod([s * w, y, z], [s * w, y + 1.15, z], .03, 3); } }
  for (let z = -16; z < 5; z += 2) { if (Math.abs(z + 2) < 3) continue; for (const s of [-1, 1]) b.style('plank', 0x9b6b3d, 3).box(s * 1.7, 9.2, z, 2.3, .1, .6).box(s * 1.7, 9.3, z - .3, 2.3, .55, .08); }
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) b.style('plain', 0xffc987, 4, 0, 0, 255).box(s * 5.3, 5.42, -20 + i * 3.6, .28, .12, .28).box(s * 4.7, 8.35, -16 + i * 3, .28, .12, .28);
  for (const s of [-1, 1]) for (const z of [-12, 0, 12]) b.style('plain', 0xe05a2c, 4, 0, 0, 0).lathe(s * 5.24, 3.7, z, [[.2, 0], [.36, .06], [.2, .12]], 10);
  return b.geometry();
}
function boatGeo(kind) {
  const b = new Builder();
  if (kind === 0) { hull(b, 8.4, 2.6, 1, t => Math.pow(1 - Math.pow(Math.abs(t), t > 0 ? 1.9 : 5), .7), 0xf2f0e6, -.4); b.style('plain', 0x2c6f8f, 4).box(0, 1, -1, 1.5, 1.3, 2.2); b.style('plain', 0xf5f1e4, 4).box(0, 2.3, -1, 1.9, .12, 2.7, { bot: 1 }); b.style('plank', 0x9b7a4d).rod([0, 1, 1.5], [0, 4, 1.4], .05); b.style('plain', 0xffe2b0, 4, 0, 0, 255).box(0, 4, 1.4, .18, .18, .18); }
  if (kind === 1) { // gezi teknesi
    hull(b, 26, 6.6, 2.1, t => Math.pow(1 - Math.pow(Math.abs(t), t > 0 ? 2 : 4), .65), 0xf7f5ee, -.8); b.style('ferry', 0xffffff, 6, 30, 5).box(0, 1.5, -1.5, 5.2, 2.4, 16, { top: 0, uv: [.6, 1, 2] }); b.style('plain', 0xf6f3ea, 5, 20).box(0, 3.9, -1.5, 5.9, .18, 17.6, { bot: 1 }).box(0, 6.4, -2, 5.4, .14, 12, { bot: 1 }); for (const s of [-1, 1]) for (const z of [-7.5, -2, 3.6]) b.rod([s * 2.5, 4, z], [s * 2.5, 6.4, z], .05); for (let i = 0; i < 8; i++) for (const s of [-1, 1]) b.style('plain', i % 2 ? 0xff9f6a : 0xffd79a, 4, 0, 0, 255).box(s * 2.7, 6.3, -7.6 + i * 1.6, .16, .16, .16);
  }
  if (kind === 2) { // yük gemisi
    hull(b, 128, 19, 7.5, t => Math.pow(1 - Math.pow(Math.abs(t), t > 0 ? 4 : 8), .55), 0x7a2f2a, -3); b.style('plain', 0xf1eee6, 9, 40).box(0, 7, -50, 15, 13, 11); b.style('office', 0xffffff, 11.2, 0, 3).box(0, 11, -44.4, 14, 8, .4, { uv: [1, .5] }); b.style('plain', 0xf1eee6, 9).box(0, 20, -50, 19, 2.6, 7); b.style('plain', 0x2f5c8a, 6).box(0, 20, -55, 4, 7, 4); const r = rng(3); for (let i = 0; i < 6; i++) for (let j = -2; j < 3; j++) for (let k = 0; k < 1 + r() * 3; k++) b.style('lead', [0x2f6f8f, 0xb8562e, 0x8d9499, 0x3f7a56, 0xc9a23c, 0x8a3a3a][r() * 6 | 0], 2.4).box(j * 3, 7 + k * 2.6, -34 + i * 14.4, 2.7, 2.55, 12.6); b.style('plain', 0xe9e5da).rod([0, 7, 56], [0, 19, 56], .3);
  }
  return b.geometry();
}
function manGeo(rod) {
  const b = new Builder(); b.style('plain', 0x353a44, 3).lathe(-.1, 0, 0, [[.085, 0], [.1, .85]], 6).lathe(.1, 0, 0, [[.085, 0], [.1, .85]], 6); b.style('plain', 0xffffff, 3).lathe(0, .8, 0, [[.19, 0], [.17, .25], [.235, .58], [.09, .72], [.06, .74]], 8); b.rod([-.24, 1.36, 0], [-.27, .95, .2], .055).rod([.24, 1.36, 0], [.27, .95, .2], .055); b.style('plain', 0xd9a37f, 3).lathe(0, 1.5, 0, [[.05, 0], [.1, .08], [.105, .17], [.06, .26], [0, .27]], 8); b.style('plain', 0x2a211b, 3).lathe(0, 1.62, -.015, [[.115, 0], [.1, .11], [0, .17]], 8);
  if (rod) b.style('plain', 0x2b2b2b, 3).rod([.25, .95, .2], [.3, 3.5, 3.6], .018, 3); return b.geometry();
}

export class Life {
  constructor(scene, mat, q, dyn, water) {
    this.scene = scene; this.q = q; this.water = water; this.dyn = dyn; const r = rng(12); this.r = r;
    const curve = a => { const c = new THREE.CatmullRomCurve3(a.map(p => { const [x, z] = ll(p[0], p[1]); return new THREE.Vector3(x, 0, z); }), true, 'catmullrom', .5); c.arcLengthDivisions = 400; c.L = c.getLength(); return c; };
    const routes = [
      [[28.9790, 41.0184], [28.985, 41.0190], [28.995, 41.0228], [29.006, 41.0272], [29.0095, 41.0282], [29.004, 41.0296], [28.992, 41.0250], [28.983, 41.0212]],
      [[28.9795, 41.0212], [28.987, 41.0200], [28.996, 41.0150], [29.0020, 41.0070], [29.0000, 41.0040], [28.992, 41.0125], [28.9875, 41.0180]],
      [[28.982, 41.0198], [28.9895, 41.0250], [28.998, 41.0325], [29.0055, 41.0385], [29.0090, 41.0380], [29.004, 41.0312], [28.995, 41.0230], [28.986, 41.0195]],
      [[28.996, 41.0280], [29.006, 41.0340], [29.018, 41.0400], [29.029, 41.0440], [29.031, 41.0420], [29.020, 41.0355], [29.008, 41.0300], [28.999, 41.0250]]
    ].map(curve);
    const fg = ferryGeo(); this.ferries = [];
    [[0, 0], [0, .5], [1, .1], [1, .6], [2, .3], [2, .8], [3, .2]].slice(0, q.low ? 5 : 7).forEach(([k, u], i) => { const m = new THREE.Mesh(fg, mat); m.castShadow = m.receiveShadow = true; scene.add(m); this.ferries.push({ m, c: routes[k], u, sp: 6.2 + i * .2, dir: 1, kind: 'ferry', len: 62, half: 31, w: 6.2, deck: slab(0, 0, 0, 23, 5, -2, 8.85, { ferry: 1 }), hull: slab(0, 0, 0, 30, 5.6, -2, 3.2, { ferry: 1 }), fun: slab(0, 0, 0, 1.6, 1.6, 8, 15, { ferry: 1, oz: -2 }), v: new THREE.Vector3(), throwT: 2 + i }); dyn.flags.push([0, 9.1, -30.6, 1.5, m]); });
    const bg = [0, 1, 2].map(boatGeo); this.boats = [];
    const small = [[[28.9665, 41.0216], [28.969, 41.0210], [28.9702, 41.0214], [28.9685, 41.0224]], [[28.9790, 41.0195], [28.982, 41.0183], [28.985, 41.0185], [28.982, 41.0208]], [[28.996, 41.0190], [29.001, 41.0195], [29.0015, 41.0235], [28.996, 41.0235]], [[28.953, 41.0320], [28.960, 41.0262], [28.9640, 41.0232], [28.9630, 41.0252], [28.957, 41.0300]], [[28.989, 41.0290], [28.993, 41.0318], [28.998, 41.0350], [28.997, 41.0300]]].map(curve);
    const boat = (k, c, u, sp, len) => { const m = new THREE.Mesh(bg[k], mat); m.userData.move = 1; m.castShadow = m.receiveShadow = true; scene.add(m); this.boats.push({ m, c, u, sp, len, half: len / 2, dir: 1, kind: 'boat', k }); };
    small.forEach((c, i) => { boat(1, c, .1 + i * .13, 4 + i * .3, 26); boat(0, c, .5, 2.2, 8.4); boat(0, c, .78, 1.6, 8.4); });
    const ship = curve([[29.0305, 41.0448], [29.019, 41.0385], [29.007, 41.0310], [29.0000, 41.0225], [28.9985, 41.0120], [28.9950, 40.9990], [28.9900, 40.9960], [28.9920, 41.0100], [28.9945, 41.0215], [29.002, 41.0305], [29.014, 41.0378], [29.027, 41.0445]]); boat(2, ship, .02, 5, 128); boat(2, ship, .52, 5, 128);
    // demirli balıkçı tekneleri
    this.moored = []; for (let i = 0; i < 26; i++) { const x = lerp(-420, 1300, r()), z = lerp(-500, 330, r()), d = sdf(x, z); if (d > -7 || d < -40) { if (this.tries = (this.tries || 0) + 1, this.tries < 900) i--; continue; } const m = new THREE.Mesh(bg[0], mat); m.userData.move = 1; m.position.set(x, 0, z); m.rotation.y = r() * 6.28; scene.add(m); this.moored.push({ m, y: m.rotation.y, p: r() * 9 }); }
    this.wakeSetup(); this.people(scene, mat, r); this.flocks(scene, r);
    this.tmp = new THREE.Vector3(); this.tmp2 = new THREE.Vector3();
  }
  wakeSetup() { // dümen suyu şeritleri
    this.all = [...this.ferries, ...this.boats]; const N = 40; this.wakeN = N;
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: { ...U, uN: this.water.mat.uniforms.uN }, vertexShader: 'attribute vec3 wk; varying vec3 vK; varying vec3 vWP; uniform vec3 uCam; void main(){ vK=wk; vWP=position; float d=length(position.xz-uCam.xz); vWP.y=mix(.22+d*.0012,position.y+.06,smoothstep(170.,20.,d)); gl_Position=projectionMatrix*viewMatrix*vec4(vWP,1.); }',
      fragmentShader: `varying vec3 vK,vWP; uniform sampler2D uN; uniform vec3 uAmb,uSunCol,uSun; uniform float uTime; void main(){ float s=abs(vK.x),a=vK.y; float n=texture2D(uN,vWP.xz*.09+uTime*.003).r*.6+texture2D(uN,vWP.xz*.31).r*.4; float e=smoothstep(.55,.92,s)*smoothstep(1.,.93,s); float c=smoothstep(.55,.0,s)*exp(-a*3.2); float n2=texture2D(uN,vWP.xz*.8-uTime*.01).r; float f=(e*.75*exp(-a*2.6)+c*1.)*smoothstep(.44,.66,n*.6+n2*.4+.13*exp(-a*5.))*smoothstep(1.,.75,a)*smoothstep(.0,.1,a); gl_FragColor=vec4(uAmb*.66+uSunCol*.2*max(uSun.y+.12,0.),clamp(f*vK.z,0.,.72));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    for (const o of this.all) { const g = new THREE.BufferGeometry(), idx = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 5 * 3), 3).setUsage(THREE.DynamicDrawUsage)); const w = []; for (let i = 0; i < N; i++) for (let j = 0; j < 5; j++) w.push(j / 2 - 1, i / (N - 1), o.kind === 'ferry' ? 1 : o.k === 0 ? .55 : .85); for (let i = 0; i < N - 1; i++) for (let j = 0; j < 4; j++) { const a = i * 5 + j; idx.push(a, a + 5, a + 1, a + 1, a + 5, a + 6); } g.setAttribute('wk', new THREE.Float32BufferAttribute(w, 3)); g.setIndex(idx); o.wake = new THREE.Mesh(g, mat); o.wake.frustumCulled = false; o.wake.renderOrder = 2; this.scene.add(o.wake); }
  }
  people(scene, mat, r) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), One = new THREE.Vector3(1, 1, 1), col = new THREE.Color(), pal = [0xc94f3d, 0x3d6a8f, 0xe9e2d0, 0x4a4f55, 0xd9a441, 0x5d7f5a, 0x8d5a6f, 0x2b3a52, 0xb9b2a6];
    const mk = (geo, list) => { const m = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((p, i) => { M.compose(P.set(p[0], p[1], p[2]), Q.setFromAxisAngle(Y, p[3]), One); m.setMatrixAt(i, M); m.setColorAt(i, col.set(pal[r() * pal.length | 0])); }); m.castShadow = true; m.computeBoundingSphere(); return m; };
    const { cx, cz, rot, len, HW, y } = this.dyn.bridge, s = Math.sin(rot), c = Math.cos(rot), fish = [], walk = [], bridge = [];
    for (let z = -len / 2 + 6; z < len / 2 - 6; z += this.q.low ? 4 : 2.1) for (const sd of [-1, 1]) { if (Math.abs(Math.abs(z) - 21.5) < 4 || r() < .25) continue; const lx = sd * (HW - .7), o = z + r(); fish.push([cx + lx * c + o * s, y, cz - lx * s + o * c, rot + sd * Math.PI / 2 + (r() - .5) * .3]); if (r() < .7) { const l2 = sd * (HW - 1.8 - r() * 2.2), o2 = z + r() * 2; bridge.push({ l: l2, z: o2, d: r() < .5 ? 1 : -1 }); } }
    const sq = [[...ll(28.9765, 41.0234), 30, 45], [...ll(29.0130, 41.0257), 34, 50], [...ll(28.9741, 41.0251), 14, 26]]; for (const [x, z, R, n] of sq) for (let i = 0; i < n * (this.q.low ? .5 : 1); i++) { const a = r() * 6.28, d = Math.sqrt(r()) * R, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (sdf(X, Z) > 1.5) walk.push([X, Math.max(ground(X, Z), 2.12), Z, r() * 6.28]); }
    this.crowd = { fish, walk, bridge, b: { cx, cz, s, c, rot, y, H: len / 2 - 6 } }; const rod = new Builder(); rod.style('plain', 0x2b2b2b, 3).rod([.10, .92, .30], [.16, 1.6, 1.15], .016, 5).rod([.16, 1.6, 1.15], [.22, 3.4, 3.7], .009, 4); scene.add(mk(rod.geometry(), fish));
    for (const f of this.ferries) { const list = []; for (let i = 0; i < 34; i++) { const k = r(); if (k < .6) list.push([(r() < .5 ? -1 : 1) * (4.2 + r() * .4), 8.92, -16 + r() * 32, (r() < .5 ? 1 : -1) * 1.57]); else if (k < .8) list.push([(r() - .5) * 7, 2.75, -28 + r() * 3.5, Math.PI + (r() - .5)]); else list.push([(r() - .5) * 6, 8.92, -17 + r() * 4, Math.PI + (r() - .5)]); } const m = mk(manGeo(0), list); m.castShadow = false; f.m.add(m); }
  }
  flocks(scene, r) { // örneklenmiş hafif martılar; kanat çırpma gölgelendiricide
    const pos = [], col = [], w = [], T = (a, b, c, k, ...f) => { [a, b, c].forEach((p, i) => { pos.push(...p); col.push(...k); w.push(f[i] || 0); }); }; const W = [.93, .93, .92], G = [.50, .54, .58], K = [.05, .05, .06];
    const ring = [[-.34, .015], [-.22, .06], [0, .095], [.16, .08], [.24, .055], [.30, .055], [.36, .02], [.42, .006]]; for (let i = 0; i < ring.length - 1; i++) for (let j = 0; j < 6; j++) { const p = (q, k) => { const a = k / 6 * 6.283; return [Math.cos(a) * ring[q][1], Math.sin(a) * ring[q][1] * .9 + (q > 3 ? .03 : 0), ring[q][0]]; }; const k = i === 6 ? [.9, .62, .1] : W; T(p(i, j), p(i, j + 1), p(i + 1, j), k); T(p(i + 1, j), p(i, j + 1), p(i + 1, j + 1), k); }
    T([-.09, .01, -.5], [.09, .01, -.5], [0, .03, -.24], W);
    for (const s of [-1, 1]) { const A = [s * .06, .05, .12], B = [s * .06, .05, -.12], C = [s * .32, .05, .17], D = [s * .32, .05, -.08], E = [s * .60, .05, .04], F = [s * .55, .05, -.08], H = [s * .74, .05, -.12]; T(A, B, C, G, 0, 0, .43); T(C, B, D, G, .43, 0, .43); T(C, D, E, G, .43, .43, .8); T(E, D, F, G, .8, .43, .74); T(E, F, H, K, .8, .74, 1); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('wg', new THREE.Float32BufferAttribute(w, 1)); g.computeVertexNormals();
    this.flk = []; const push = (n, o) => { for (let i = 0; i < n; i++) this.flk.push({ ...o, a: r() * 6.28, rad: (o.R || 20) * (.4 + r() * .8), h: (o.H || 20) * (.5 + r()), sp: .22 + r() * .25, ph: r() * 9, dir: r() < .5 ? 1 : -1 }); }; const lo = this.q.low ? .5 : 1;
    this.ferries.forEach((f, i) => push(12 * lo | 0, { f, R: 15, H: 8 })); for (const [lo2, la, R, H, n] of [[28.9738, 41.0190, 60, 26, 16], [28.9741, 41.0256, 40, 80, 12], [28.9760, 41.0168, 55, 30, 14], [29.0041, 41.0211, 45, 30, 12], [28.9640, 41.0160, 60, 80, 10], [28.9860, 41.0170, 80, 40, 10], [29.012, 41.027, 60, 35, 10]]) { const [x, z] = ll(lo2, la); push(n * lo | 0, { x, z, R, H }); }
    const n = this.flk.length, ph = new Float32Array(n * 2); this.flk.forEach((b, i) => { ph[i * 2] = b.ph; ph[i * 2 + 1] = .6 + this.r() * .5; }); g.setAttribute('ph', new THREE.InstancedBufferAttribute(ph, 2));
    const mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8 }), { key: 'flock', vPars: 'attribute float wg; attribute vec2 ph;', vert: 'float gl=smoothstep(-.1,.5,sin(uTime*.45*ph.y+ph.x*3.)); float fl=sin(uTime*(9.+ph.y*3.)+ph.x*5.-wg*.9)*gl; transformed.y+=wg*wg*(.30*fl)+wg*(.18*fl+.07)-wg*wg*.08;' });
    this.fm = new THREE.InstancedMesh(g, mat, n); this.fm.frustumCulled = false; this.fm.castShadow = false; scene.add(this.fm); this.obj = new THREE.Object3D();
  }
  update(dt, t, cam) {
    const T = this.tmp, D = this.tmp2;
    for (const o of this.all) {
      o.u = (o.u + o.sp * dt / o.c.L) % 1; o.c.getPointAt(o.u, T); o.c.getTangentAt(o.u, D); const yaw = Math.atan2(D.x, D.z); const big = o.kind === 'ferry' || o.k === 2; const amp = big ? .35 : 1;
      const y = waveY(T.x, T.z, t) * amp, f = waveY(T.x + D.x * o.half * .6, T.z + D.z * o.half * .6, t) * amp, s = waveY(T.x + D.z * 4, T.z - D.x * 4, t) * amp;
      o.m.position.set(T.x, y, T.z); o.m.rotation.set(-(f - y) / (o.half * .6) * .7, yaw, (s - y) / 5 * (big ? .5 : .8), 'YXZ'); o.yaw = yaw;
      if (o.v) o.v.set(D.x * o.sp, 0, D.z * o.sp);
      if (o.deck) for (const sl of [o.deck, o.hull, o.fun]) { sl.x = T.x + (sl.oz || 0) * D.x; sl.z = T.z + (sl.oz || 0) * D.z; sl.rot = yaw; sl.vx = D.x * o.sp; sl.vz = D.z * o.sp; sl.o = o; }
      const near = T.distanceToSquared(cam) < (this.q.low ? 2.5e5 : 1.4e6); o.wake.visible = near; if (!near || this.q.low && (this.wf = (this.wf || 0) + 1) % 3) continue;
      const p = o.wake.geometry.attributes.position, N = this.wakeN, wl = o.len * (o.kind === 'ferry' ? 3.4 : 3); for (let i = 0; i < N; i++) { const k = i / (N - 1), back = k * wl; let u = o.u + (o.half * .8 - back) / o.c.L; u = (u % 1 + 1) % 1; o.c.getPoint(o.c.getUtoTmapping(u), T); o.c.getTangent(o.c.getUtoTmapping(u), D); const hw = (o.w || o.len * .13) * .8 + back * .13; for (let j = 0; j < 5; j++) { const e = (j / 2 - 1) * hw, X = T.x + D.z * e, Z = T.z - D.x * e; p.setXYZ(i * 5 + j, X, waveY(X, Z, t) * .9 + .1, Z); } } p.needsUpdate = true;
    }
    for (const b of this.moored) { b.m.position.y = waveY(b.m.position.x, b.m.position.z, t); b.m.rotation.set(Math.sin(t * .9 + b.p) * .05, b.y + Math.sin(t * .1 + b.p) * .2, Math.sin(t * 1.2 + b.p) * .09); }
    const O = this.obj; this.fk = (this.fk || 0) + 1;
    this.flk.forEach((b, i) => {
      b.a += b.sp * dt * b.dir * (b.f ? .55 : 1); let x, yy, z, yaw, bank;
      if (b.f) { const f = b.f, ox = Math.sin(b.a * 1.3 + b.ph) * b.rad * .9 + Math.sign(Math.sin(b.ph)) * 3, oz = -26 + Math.cos(b.a) * b.rad * .9; x = f.m.position.x + Math.cos(f.yaw) * ox + Math.sin(f.yaw) * oz; z = f.m.position.z - Math.sin(f.yaw) * ox + Math.cos(f.yaw) * oz; yy = 8 + b.h + Math.sin(t * .7 + b.ph) * 2; yaw = f.yaw + Math.cos(b.a * 1.3 + b.ph) * .5 * b.dir; bank = -Math.sin(b.a * 1.3) * .3; }
      else { x = b.x + Math.cos(b.a) * b.rad; z = b.z + Math.sin(b.a) * b.rad; yy = 12 + b.h + Math.sin(t * .4 + b.ph) * 4; if (b.ct == null || (i + this.fk) % 12 === 0) { let m = 0; for (let k = -1; k < 5; k++) { const q = b.a + b.dir * k * 2.6 / b.rad; m = Math.max(m, surface(b.x + Math.cos(q) * b.rad, b.z + Math.sin(q) * b.rad)); } b.ct = m + 5; b.cy ??= Math.max(yy, b.ct); } /* çatıların içinden değil üstünden geçer */ b.cy += (Math.max(yy, b.ct) - b.cy) * (1 - Math.exp(-2.4 * dt)); yy = Math.max(b.cy, b.ct - 2); yaw = -b.a + (b.dir > 0 ? 0 : Math.PI); bank = .35 * b.dir; }
      O.position.set(x, yy, z); O.rotation.set(0, yaw, bank, 'YXZ'); O.scale.setScalar(1.05); O.updateMatrix(); this.fm.setMatrixAt(i, O.matrix);
    }); this.fm.instanceMatrix.needsUpdate = true;
  }
}
