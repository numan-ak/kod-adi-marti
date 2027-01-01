// Arazi, rıhtım, binalar, ağaçlar, sokak lambaları
import * as THREE from 'three';
import { Builder, L } from './build.js';
import { rng, clamp, lerp, patch, U } from './util.js';
import { sadele, sadeLod, sadeAyna, hf } from './sade.js';
import { Ground } from './ground.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { inPlaza } from './meydanyer.js';
import { HOMES } from './dunya.js';
import { ll, sdf, ground, coasts, NX, NZ, X0, Z0, CELL, hG, sdfG, solidRect, KIZ } from './geo.js';

import { leafTexture, leafyTree } from './agac.js';
// Ayrıntılı mahalle, oyuncu yaklaşınca üretilir: komutlar kaydedilir, köşeler sonra hesaplanır
class Kayit { constructor() { this.L = []; this.v = 0; } kur(mat) { const b = new Builder(); for (const [k, a] of this.L) b[k](...a); this.L = null; return b.mesh(mat); } }
for (const k of ['at', 'style', 'box', 'quad', 'lathe', 'hip']) Kayit.prototype[k] = function (...a) { this.L.push([k, a]); this.v = 1; return this; };
// Zemin algısı, sonradan üretilen binaları da tanısın
export function yakinKur(x, z, R) { for (const l of lods) if (l.kur && Math.hypot(l.x - x, l.z - z) < R + 235) { l.m = l.kur(); l.kur = null; } }
let kurS = 0;
// Oyunda gidilecek üç bölgenin çevresi menü ve sahne aralarında kurulur; kalan var mı söyler
export function onKur(B, R) { for (const [x, z] of B) for (const l of lods) if (l.kur && Math.hypot(l.x - x, l.z - z) < R) { l.m = l.kur(); l.kur = null; l.m.visible = false; return true; } return false; }
export const lods = [], groves = [], UZ2 = 620 ** 2;
// Uzak mahalleler sade modele geçer
export function updateLod(p, near) { nearTrees(p); sadeLod(p); let kr_ = null, kd_ = near * near * 1.7; for (const l of lods) { const d = (l.x - p.x) ** 2 + (l.z - p.z) ** 2 + p.y * p.y, n0 = d < near * near, u = l.uz && d > UZ2; if (l.kur && d < kd_) { kd_ = d; kr_ = l; } const n = n0 && !l.kur; l.m.visible = n; l.f.visible = !n && !u; if (l.uz) l.uz.visible = !n && u; } if (kr_ && (--kurS < 0 || kd_ < 14400)) { kurS = 14; kr_.m = kr_.kur(); kr_.kur = null; kr_.m.visible = false; } for (const s of supers) { const a = s.m.visible = s.L.every(l => l.uz.visible); if (a) for (const l of s.L) l.uz.visible = false; } for (const g of groves) { const d = Math.max(0, g.c.distanceTo(p) - g.r); g.m.geometry = d < (hf.on ? 40 : near * .16) ? g.hi : d < near * 1.5 ? g.lo : g.uz; g.m.castShadow = d < 150; g.u = d >= near * 1.5; g.m.visible = true; } for (const s of superG) if (s.m.visible = s.L.every(g => g.u)) for (const g of s.L) g.m.visible = false; }
// Birleşik uzak parçalar: dokuz mahalle tek çizim
const supers = [], superG = [];
// Yansımada hep sade model kullanılır
export function mirrorLod(on) { sadeAyna(on); if (on) { for (const s of supers) { s.v = s.m.visible; } for (const s of superG) { s.v = s.m.visible; if (hf.on) s.m.visible = false; } } for (const l of lods) { if (on) { l.w = l.m.visible; l.v = l.f.visible; l.m.visible = false; if (l.uz) { l.t = l.uz.visible; l.f.visible = false; l.uz.visible = true; } else l.f.visible = true; } else { l.m.visible = l.w; l.f.visible = l.v; if (l.uz) l.uz.visible = l.t; } } for (const g of groves) { if (on) { g.g = g.m.geometry; g.m.geometry = g.uz; if (hf.on) { g.v = g.m.visible; g.m.visible = false; } } else { g.m.geometry = g.g; if (hf.on) g.m.visible = g.v; } } if (on) for (const s of supers) { s.m.visible = true; for (const l of s.L) l.uz.visible = false; } else { for (const s of supers) s.m.visible = s.v; for (const s of superG) s.m.visible = s.v; } }
export const keepouts = []; // [x,z,r] simge yapıların çevresi
export const parks = [[...ll(28.9815, 41.0135), 130], [...ll(28.9840, 41.0115), 125], [...ll(28.9855, 41.0145), 95], [...ll(28.9775, 41.0070), 45], [...ll(28.9895, 41.0385), 140], [...ll(29.0150, 41.0470), 190], [...ll(29.045, 41.030), 220], [...ll(28.9645, 41.0178), 40], [...ll(29.0205, 41.0165), 90], [...ll(29.034, 41.036), 150], [...ll(29.002, 41.0425), 90]];
const inPark = (x, z) => parks.some(p => (x - p[0]) ** 2 + (z - p[1]) ** 2 < p[2] ** 2);
const nearKeep = (x, z, m) => keepouts.some(k => (x - k[0]) ** 2 + (z - k[1]) ** 2 < (k[2] * (m < 3 ? k[3] || 1 : 1) + m) ** 2);
const core = [[0, 0, 1000], [...ll(29.013, 41.024), 520], [...ll(28.966, 41.014), 500], [...ll(28.998, 41.038), 350]];
const coreness = (x, z) => Math.min(...core.map(c => Math.hypot(x - c[0], z - c[1]) / c[2]));

export function buildTerrain(scene, mat) {
  const B = 48, st = 2;
  for (let bj = 0; bj < NZ - 1; bj += B) for (let bi = 0; bi < NX - 1; bi += B) {
    const pos = [], nor = [], uv = [], col = [], aux = [], idx = [], mp = new Map(); let land = false;
    const vert = (i, j) => {
      i = Math.min(i, NX - 1); j = Math.min(j, NZ - 1); const k = j * NX + i; if (mp.has(k)) return mp.get(k);
      const x = X0 + i * CELL, z = Z0 + j * CELL, h = hG[k], d = sdfG[k]; if (d > -12) land = true;
      const hx = hG[Math.min(k + 1, NX * NZ - 1)] - hG[Math.max(0, k - 1)], hz = hG[Math.min(k + NX, NX * NZ - 1)] - hG[Math.max(0, k - NX)], l = Math.hypot(hx, 2 * CELL, hz);
      const id = pos.length / 3; pos.push(x, h - .05, z); nor.push(-hx / l, 2 * CELL / l, -hz / l); uv.push(x / 9, z / 9);
      const pk = inPark(x, z), far = coreness(x, z) > 1.7; const f = .85 + .3 * Math.sin(x * .013) * Math.cos(z * .017);
      if (pk || (far && Math.sin(x * .006 + z * .004) + Math.sin(z * .011) > .5)) { col.push(.38 * f, .50 * f, .26 * f); aux.push(L.earth, 0, 0, 0); } else { col.push(.86 * f, .83 * f, .78 * f); aux.push(L.asphalt, 0, 0, 0); }
      mp.set(k, id); return id;
    };
    for (let j = bj; j < Math.min(bj + B, NZ - 1); j += st) for (let i = bi; i < Math.min(bi + B, NX - 1); i += st) {
      if (Math.max(sdfG[j * NX + i], sdfG[Math.min(j + st, NZ - 1) * NX + i], sdfG[j * NX + Math.min(i + st, NX - 1)], sdfG[Math.min(j + st, NZ - 1) * NX + Math.min(i + st, NX - 1)]) < -25) continue;
      const a = vert(i, j), b = vert(i + st, j), c = vert(i, j + st), d = vert(i + st, j + st); idx.push(a, c, b, b, c, d);
    }
    if (!land || !idx.length) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('tuv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aux', new THREE.Float32BufferAttribute(aux, 4)); g.setIndex(idx);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); if (hf.on) sadele(m, .06, .5, 260);
  }
}

// Rıhtım duvarı, sahil yolu ve lambalar
export function buildQuays(scene, mat, lamps) {
  for (const k in coasts) {
    const p = coasts[k], b = new Builder(), pts = [];
    p.forEach((a, i) => { const c = p[(i + 1) % p.length], l = Math.hypot(c[0] - a[0], c[1] - a[1]), n = Math.max(1, Math.round(l / 14)); for (let j = 0; j < n; j++) pts.push([lerp(a[0], c[0], j / n), lerp(a[1], c[1], j / n)]); });
    const n = pts.length, inn = pts.map((a, i) => { const u = pts[(i + n - 1) % n], v = pts[(i + 1) % n]; let nx = -(v[1] - u[1]), nz = v[0] - u[0]; const l = Math.hypot(nx, nz) || 1; nx /= l; nz /= l; if (sdf(a[0] + nx * 8, a[1] + nz * 8) < sdf(a[0] - nx * 8, a[1] - nz * 8)) { nx = -nx; nz = -nz; } return [nx, nz]; });
    let acc = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i], c = pts[(i + 1) % n], na = inn[i], nc = inn[(i + 1) % n]; if (Math.abs(a[0]) > 5000 || a[1] < Z0 - 50 || a[1] > 2400 || a[0] < X0 - 50) continue;
      const l = Math.hypot(c[0] - a[0], c[1] - a[1]), flip = (c[0] - a[0]) * na[1] - (c[1] - a[1]) * na[0] < 0; // normaller yukarı baksın
      const o = (q, m, d, y) => [q[0] + m[0] * d, y, q[1] + m[1] * d], S = () => flip ? [c, nc, a, na] : [a, na, c, nc], [A, nA, C, nC] = S();
      b.style('stone', 0xb9b2a4, 4); b.quad(o(C, nC, 0, -2), o(A, nA, 0, -2), o(A, nA, 0, 2.15), o(C, nC, 0, 2.15), acc / 4, 0, (acc + l) / 4, 1);
      b.style('stone', 0xe4ddd0, 4); b.quad(o(C, nC, 0, 2.15), o(A, nA, 0, 2.15), o(A, nA, 1, 2.15), o(C, nC, 1, 2.15), acc / 4, 0, (acc + l) / 4, .3);
      b.style('pave', 0xe2dcd0, 6); b.quad(o(C, nC, 1, 2.12), o(A, nA, 1, 2.12), o(A, nA, 15, 2.08), o(C, nC, 15, 2.08), acc / 6, 0, (acc + l) / 6, 2.3);
      acc += l;
      if (i % 2 === 0 && coreness(a[0], a[1]) < 1.9 && !inPlaza(a[0], a[1], 0)) { const x = a[0] + na[0] * 3, z = a[1] + na[1] * 3; b.style('plain', 0x23282c, 4).rod([x, 2, z], [x, 7.4, z], .09); b.style('plain', 0xffd9a0, 4, 0, 0, 255).box(x, 7.4, z, .5, .5, .5); lamps.push(x, 7.6, z); }
    }
    const m = b.mesh(mat); scene.add(m);
  }
}

const TINT = [0xf2ead8, 0xe8d3ae, 0xe6b98c, 0xd98f73, 0xc9cfc6, 0xf4f1ea, 0xd8c3a8, 0xb9c6cf, 0xe9d9c4, 0xcf9f86, 0xefe0b9, 0xc4b6a6, 0xf0e6dc, 0xdcb7a4];
export const green = [];
// Düz çatıların eşyası: martı en çok buralara konar, çatı boş durmasın. Kendi rastgele dizisini kullanır, şehrin planını değiştirmez
const merdiven = (b, x, y, z) => { b.style('plain', 0x8f8a82, 8).box(x, y + 2.3, z, 2.9, .12, 3.3, { bot: 1 }); b.style('plain', 0x4b4038, 8).box(x, y, z + 1.52, .92, 1.95, .07); b.style('plain', 0xd8d2c6, 8).box(x + .33, y + .95, z + 1.57, .05, .12, .04); b.style('plain', 0xffc98a, 8, 0, 0, 255).box(x, y + 2.06, z + 1.56, .16, .12, .12); };
const catiSusu = (b, r, w, dd, y, es, low) => {
  const S = b.sus, yer = (hw, hd, kenar) => { for (let i = 0; i < 9; i++) { let x = (r() * 2 - 1) * (w / 2 - .5 - hw), z = (r() * 2 - 1) * (dd / 2 - .5 - hd); if (kenar) { if (r() < w / (w + dd)) z = (r() < .5 ? -1 : 1) * (dd / 2 - .45 - hd); else x = (r() < .5 ? -1 : 1) * (w / 2 - .45 - hw); } if (es.every(e => Math.abs(x - e[0]) > e[2] + hw + .35 || Math.abs(z - e[1]) > e[3] + hd + .35)) { es.push([x, z, hw, hd]); return [x, z]; } } return null; };
  // güneş enerjisi: eğik panel ve üstünde yatay depo
  if (r() < .62) { const p = yer(.95, .95); if (p) { const [x, z] = p; b.style('plain', 0x1d2c44, 8, 0, 0, 220).quad([x - .9, y + .22, z + .8], [x + .9, y + .22, z + .8], [x + .9, y + 1.25, z - .45], [x - .9, y + 1.25, z - .45]); b.style('plain', 0xe4e6e6, 8, 0, 0, 220).box(x, y + 1.22, z - .62, 1.9, .46, .46, { bot: 1 }); S.style('plain', 0x9aa0a4, 8, 0, 0, 220); for (const k of low ? [-.85, .85] : [-.85, 0, .85]) { if (!low) S.box(x + k, y + .2, z + .81, .05, .06, .05); S.box(x + k, y, z - .6, .05, 1.24, .05); S.box(x + k, y, z + .78, .05, .24, .05); } for (const k of [-.3, .3]) S.quad([x + k - .02, y + .24, z + .82], [x + k + .02, y + .24, z + .82], [x + k + .02, y + 1.27, z - .43], [x + k - .02, y + 1.27, z - .43]); } }
  // klima dış üniteleri
  for (let i = 0, n = r() * (low ? 2 : 3) | 0; i < n; i++) { const p = yer(.45, .2); if (!p) break; const [x, z] = p; b.style('plain', 0xdcdedb, 8).box(x, y + .12, z, .86, .64, .34, { bot: 1 }); S.style('plain', 0x2b2f31, 8).box(x - .12, y + .2, z + .175, .46, .46, .02); if (!low) S.style('plain', 0x70757a, 8).box(x - .12, y + .41, z + .19, .44, .03, .01).box(x - .12, y + .21, z + .19, .03, .44, .01); }
  // tuğla bacalar ve künkleri
  for (let i = 0, n = 1 + (r() * 2 | 0); i < n; i++) { const p = yer(.5, .32, 1); if (!p) break; const [x, z] = p, h = 1 + r() * .7; b.style('plain', 0xa2604a, 3).box(x, y, z, .92, h, .56); b.style('plain', 0x9c958a, 8).box(x, y + h, z, 1.04, .09, .68, { bot: 1 }); for (const k of [-.24, .24]) { S.style('plain', 0xa9583c, 8); if (low) S.box(x + k, y + h + .09, z, .18, .34, .18); else S.lathe(x + k, y + h + .09, z, [[.11, 0], [.09, .34], [.12, .38], [.07, .38]], 9); } }
  // çatı anteni
  if (r() < .6) { const p = yer(.1, .1, 1); if (p) { const [x, z] = p, h = 2 + r(); S.style('plain', 0x7c8286, 8, 0, 0, 220).box(x, y, z, .035, h, .035).box(x, y + h - .12, z, .025, .025, 1.1); for (let i = 0; i < 6; i += low ? 2 : 1) S.box(x, y + h - .12, z - .5 + i * .2, .75 - i * .08, .015, .015); } }
  // çamaşır ipi
  if (r() < .5 && w > 7) { const p = yer(1.9, .25); if (p) { const [x, z] = p, K = [0xe8e4da, 0xb23a3a, 0x3f6d8e, 0xd9b04a, 0xf3f1ea, 0x58755a, 0xcf8f9c, 0x2f3b57]; S.style('plain', 0x6f6a62, 8); for (const k of [-1.8, 1.8]) S.box(x + k, y, z, .06, 1.75, .06).box(x + k, y + 1.66, z, .05, .05, .5); S.style('plain', 0xd8d4ca, 8).box(x, y + 1.69, z + .2, 3.6, .012, .012).box(x, y + 1.69, z - .2, 3.6, .012, .012); for (const s of low ? [.2] : [-.2, .2]) for (let u = -1.6 + r() * .3; u < 1.4; ) { const g = .28 + r() * .5, h = .4 + r() * .6, e = (r() - .5) * .22; S.style('plain', K[r() * K.length | 0], 3).quad([x + u, y + 1.69 - h, z + s + e], [x + u + g, y + 1.69 - h, z + s + e * .6], [x + u + g, y + 1.7, z + s], [x + u, y + 1.7, z + s]); u += g + .06 + r() * .25; } } }
  // boru, saksı, tahta palet
  if (r() < .7) { const a = (r() - .5) * w * .6; S.style('plain', 0xa7aaa8, 8).box(a, y + .05, 0, .07, .07, dd - .8); } for (let i = 0, n = low ? 0 : r() * 4 | 0; i < n; i++) { const p = yer(.2, .2, 1); if (!p) break; S.style('plain', 0xa65a3e, 8).lathe(p[0], y, p[1], [[.13, 0], [.18, .26], [.2, .28]], low ? 6 : 9); S.style('plain', 0x3f6b35, 8).lathe(p[0], y + .24, p[1], [[.1, 0], [.24, .16], [.17, .36], [0, .46]], 6); }
};
export function buildBuildings(scene, mat, q, spots) {
  const r = rng(42), CH = 330, chunks = new Map(), ev = HOMES[1], evA = [ev.x, ev.z]; let count = 0, evS = -1e9;
  const chunk = (x, z) => { const k = Math.floor(x / CH) + ',' + Math.floor(z / CH); let c = chunks.get(k); if (!c) { chunks.set(k, c = new Kayit()); c.sus = new Kayit(); c.far = new Builder(); c.uz = new Builder(); c.cx = (Math.floor(x / CH) + .5) * CH; c.cz = (Math.floor(z / CH) + .5) * CH; } return c; };
  // Mahalleler: her birinin sokak yönü farklı
  const seeds = []; for (let i = 0; i < 90; i++) seeds.push([lerp(X0, 4300, r()), lerp(Z0, 2300, r()), (r() - .5) * 1.5]);
  const near = (x, z) => { let b = 1e18, k = 0; seeds.forEach((s, i) => { const d = (x - s[0]) ** 2 + (z - s[1]) ** 2; if (d < b) { b = d; k = i; } }); return k; };
  seeds.forEach((s, si) => {
    const c = Math.cos(s[2]), sn = Math.sin(s[2]), R = 620;
    const cn = coreness(s[0], s[1]);
    const far = cn > 1.45, depth = far ? 19 : 12, street = far ? 13 : cn < 1.2 ? 6 : 8;
    let row = 0;
    for (let v = -R; v < R; v += depth * 2 + street + 1, row++) for (const side of [0, 1]) {
      let u = -R + r() * 20, run = 0, gr = null; const dok = () => { // zayıf cihaz: çok uzakta yan yana üç bina tek kutu olur
        if (!gr) return; const g = gr; gr = null; const lm = (g.a + g.b) / 2, w = g.b - g.a, x = s[0] + lm * c + g.lv * sn, z = s[1] - lm * sn + g.lv * c, h = g.t / g.n, f = chunk(g.x, g.z).uz; f.at(x, g.y, z, s[2]).style(g.lay, g.tint, 11.2, 0, g.sd).box(0, 0, 0, w, h, g.d, { top: 0, uv: [g.bay / 4, Math.round(h / 3.1) / 4, 1], ao: .75 }); if (g.fl > g.n / 2) f.style('plain', 0x958c81, 9).quad([-w / 2, h, g.d / 2], [w / 2, h, g.d / 2], [w / 2, h, -g.d / 2], [-w / 2, h, -g.d / 2]); else f.style('tile', 0xf6e0d2, 5.2).hip(0, h, 0, w, g.d, 2.5, .5); };
      while (u < R) {
        const bays = (far ? 6 : 3) + (r() * 3 | 0), w = bays * 2.8; const lu = u + w / 2, lv = v + side * (depth + .6); u += w + .02; run += w;
        const kir = run > 62 + r() * 30; if (kir) { u += street; run = 0; }
        const x = s[0] + lu * c + lv * sn, z = s[1] - lu * sn + lv * c;
        const d = sdf(x, z); if (d < 24 || near(x, z) !== si) continue;
        const co = coreness(x, z); if (co > 1 && r() < clamp((co - 1) * (q.low ? .8 : .42), 0, q.low ? .86 : .8)) continue; if (q.low && r() < .12) continue;
        if (r() < .05) { if (r() < .8 && !nearKeep(x, z, 4) && !inPlaza(x, z, 3)) green.push([x, z], [x + 4 * r() - 2, z + 5 * r()]); continue; } if (inPark(x, z) || nearKeep(x, z, 9) || inPlaza(x, z, 7)) continue;
        if (x < X0 + 30 || x > 4270 || z < Z0 + 30 || z > 2270) continue;
        const hs = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => ground(x + (a * w * c + b * depth * sn) / 2, z + (-a * w * sn + b * depth * c) / 2)), y0 = Math.min(...hs) - .6, y1 = (hs[0] + hs[1] + hs[2] + hs[3]) / 4;
        const galata = z < 0 && x < 1300, fl = clamp(Math.round((galata ? 4.6 : 3.4) + (r() - .5) * 3.4 + (co > 1.4 ? 1 : 0)), 2, 8), H = fl * 3.1, dd = depth - r() * 1.2;
        let st = r(), lay = galata ? (st < .3 ? 1 : st < .45 ? 2 : st < .62 ? 3 : st < .8 ? 6 : st < .9 ? 7 : 0) : (st < .22 ? 0 : st < .34 ? 1 : st < .44 ? 2 : st < .66 ? 3 : st < .76 ? 4 : st < .86 ? 6 : 7); if (r() < .03) lay = 5;
        const b = chunk(x, z), tint = TINT[r() * TINT.length | 0], sd = r() * 255, g0 = 3.9 + (y1 - y0); b.at(x, y0, z, s[2]);
        const shop = co < 1.3 && r() < .75; b.style(shop ? (r() < .5 ? 8 : 9) : 13, shop ? 0xffffff : tint, 11.2, 0, sd);
        b.box(0, 0, 0, w, g0, dd, { top: 0, uv: [bays / 4, 1, 1], ao: .6 });
        b.style(lay, lay === 2 ? 0xc07a5c : lay === 5 ? 0xffffff : tint, 11.2, 0, sd); const bd = Math.max(3, Math.round(dd / 2.8)) / 4;
        const over = lay === 4 || (!galata && r() < .25) ? .7 : 0; b.box(0, g0, 0, w, H, dd + over * 2, { top: 0, uv: [bays / 4, fl / 4, bd], ao: .88, bot: over > 0 });
        const top = g0 + H, flat = r() < (galata ? .3 : .22);
        if (flat) { b.style('plain', 0xb5aea4, 8).box(0, top, 0, w, .9, dd + over * 2); b.style('plain', 0x9d9488, 9).quad([-w / 2 + .3, top + .92, dd / 2 - .3], [w / 2 - .3, top + .92, dd / 2 - .3], [w / 2 - .3, top + .92, -dd / 2 + .3], [-w / 2 + .3, top + .92, -dd / 2 + .3]); const es = []; if (r() < .6) { const bx = (r() - .5) * w * .5, bz = (r() - .5) * dd * .4; es.push([bx, bz, 1.3, 1.5]); b.style('plain', 0xcfc8bc, 8).box(bx, top + .9, bz, 2.6, 2.3, 3); merdiven(b, bx, top + .9, bz); } if (r() < .4) { const bx = (r() - .5) * w * .5; es.push([bx, 2, .6, .6]); b.style('plain', 0xd9dcdd, 8, 0, 0, 220).lathe(bx, top + .9, 2, q.low ? [[.6, 0], [.6, 1.45], [0, 1.7]] : [[.6, 0], [.6, .42], [.64, .46], [.6, .5], [.6, .95], [.64, .99], [.6, 1.03], [.6, 1.42], [.5, 1.56], [.14, 1.62], [.14, 1.7], [0, 1.7]], q.low ? 7 : 12); }
          b.sus.at(x, y0, z, s[2]); catiSusu(b, rng(count * 131 + 7), w, dd, top + .9, es, q.low);
          // Galata yuvası: şehir her cihazda başka kurulur, yuva en uygun düz çatının boş yerine oturur
          if (Math.hypot(x - evA[0], z - evA[1]) < 48) for (let px = -w / 2 + 1; px < w / 2; px += .4) for (let pz = -dd / 2 + 1; pz < dd / 2; pz += .4) { let k = Math.min(w / 2 - .5 - Math.abs(px), dd / 2 - .5 - Math.abs(pz)); for (const e of es) k = Math.min(k, Math.hypot(Math.max(0, Math.abs(px - e[0]) - e[2]), Math.max(0, Math.abs(pz - e[1]) - e[3]))); const wx = x + px * Math.cos(s[2]) + pz * Math.sin(s[2]), wz = z - px * Math.sin(s[2]) + pz * Math.cos(s[2]), sk = Math.min(k, 3.1) * 14 - Math.hypot(wx - evA[0], wz - evA[1]) + Math.min(0, y0 + top - 52) * .8; if (sk > evS) { evS = sk; ev.x = wx; ev.z = wz; ev.b = y0 + top + .9; ev.k = k; } } }
        else { b.style('tile', [0xffffff, 0xf0dcd0, 0xe2c6b6, 0xfff0e4][r() * 4 | 0], 5.2).hip(0, top, 0, w, dd + over * 2, 2.1 + r() * 1.1, .55); if (r() < .7) { const cx = (r() - .5) * w * .5, cz = (r() - .5) * dd * .5; b.style('plain', 0xa2604a, 3).box(cx, top + 1, cz, .8, 2.6, .8); if (!q.low) b.style('plain', 0x9c958a, 8).box(cx, top + 3.6, cz, .94, .1, .94, { bot: 1 }); if (!q.low) b.sus.at(x, y0, z, s[2]).style('plain', 0xa9583c, 8).lathe(cx - .18, top + 3.7, cz, [[.11, 0], [.09, .34], [.12, .38], [.07, .38]], 6).lathe(cx + .18, top + 3.7, cz, [[.11, 0], [.09, .26], [.12, .3], [.07, .3]], 6); if (!q.low && count % 3 === 0) { const ax = -cx * .8; b.sus.style('plain', 0x7c8286, 8, 0, 0, 220).box(ax, top + 1.4, -cz * .6, .035, 2.6, .035).box(ax, top + 3.9, -cz * .6, .025, .025, 1).box(ax, top + 3.9, -cz * .6 - .4, .6, .015, .015).box(ax, top + 3.9, -cz * .6, .5, .015, .015).box(ax, top + 3.9, -cz * .6 + .4, .4, .015, .015); } } }
        const lf = b.far; lf.at(x, y0, z, s[2]).style(lay, lay === 2 ? 0xc07a5c : lay === 5 ? 0xffffff : tint, 11.2, 0, sd).box(0, 0, 0, w, top, dd + over, { top: 0, uv: [bays / 4, (fl + 1) / 4, bd], ao: .75 }); if (flat) lf.style('plain', 0x958c81, 9).quad([-w / 2, top + .04, dd / 2], [w / 2, top + .04, dd / 2], [w / 2, top + .04, -dd / 2], [-w / 2, top + .04, -dd / 2]); else lf.style('tile', 0xf6e0d2, 5.2).hip(0, top, 0, w, dd + over * 2, 2.5, .5);
        if (q.low) { const y2 = y0 + top; if (gr && (gr.n > 2 || Math.abs(lu - w / 2 - gr.b) > 18 || Math.abs(y0 - gr.y) > 3.5)) dok(); if (!gr) gr = { a: lu - w / 2, b: 0, lv, x, z, y: y0, t: 0, n: 0, lay, tint: lay === 2 ? 0xc07a5c : lay === 5 ? 0xffffff : tint, sd, d: dd, bay: 0, fl: 0 }; gr.b = lu + w / 2; gr.y = Math.min(gr.y, y0); gr.t += y2 - gr.y; gr.n++; gr.bay += bays; gr.fl += flat; }
        solidRect(x, z, w, dd, s[2], y0 + top + (flat ? 1 : 2.2)); count++;
        if (spots && co < .9 && flat && r() < .3) spots.push([x, y0 + top + 1, z]);
      }
      dok();
    }
  });
  let tris = 0;
  for (const b of chunks.values()) if (b.v) { const m = { visible: false }, f = b.far.mesh(mat, false, false); scene.add(f); f.visible = false; f.userData.far = 1; let uz = null; if (b.uz.v) { uz = b.uz.mesh(mat, false, false); uz.visible = false; scene.add(uz); } lods.push({ m, f, uz, x: b.cx, z: b.cz, kur: () => { const o = b.kur(mat); scene.add(o); Ground.ekle(o); if (b.sus.v) { const s = b.sus.kur(mat); s.castShadow = q.shadow > 1024; o.add(s); } return o; } }); }
  const T = new Map(); for (const l of lods) if (l.uz) { const k = Math.floor(l.x / 1320) + ',' + Math.floor(l.z / 1320); (T.get(k) || T.set(k, []).get(k)).push(l); }
  for (const L of T.values()) if (L.length > 1) { const g = mergeGeometries(L.map(l => l.uz.geometry)); if (!g) continue; g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.visible = false; scene.add(m); supers.push({ m, L }); }
  return { count };
}

// Ağaçlar
function treeGeo(kind, lo, uz) {
  const r = rng(kind + 3), pos = [], nor = [], col = [], blob = (cx, cy, cz, sx, sy, sz, dt) => { if (lo) { if (dt < 2) return; dt = uz ? 0 : 1; sx *= 1.18; sz *= 1.18; } const g = new THREE.IcosahedronGeometry(1, dt), p = g.attributes.position; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const n = 1 + .24 * Math.sin(x * 7 + cx * 9) * Math.sin(y * 6 + cy) * Math.sin(z * 7 + cz * 5) + .1 * Math.sin(x * 15 + y * 13 + z * 11); pos.push(cx + x * n * sx, cy + y * n * sy, cz + z * n * sz); const l = Math.hypot(x / sx, y / sy, z / sz); nor.push(x / sx / l, y / sy / l * .8 + .2, z / sz / l); const s = (.5 + .5 * clamp((cy + y * sy) / 8) * (.8 + .4 * n * .5)) * (lo ? 1.6 : 1); col.push(s, s, s); } };
  const trunk = (h, w) => { const g = new THREE.CylinderGeometry(w * .6, w, h, 5, 1, true).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i) + h / 2, p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(.55, .38, .3); } };
  if (kind === 0) { trunk(3.6, .3); blob(0, 5.8, 0, 2.6, 2.3, 2.6, 2); for (let i = 0; i < 5; i++) { const a = i * 1.26 + r(); blob(Math.cos(a) * 1.8, 4.8 + r() * 2.4, Math.sin(a) * 1.8, 1.7, 1.4, 1.7, 1); } }
  if (kind === 1) { trunk(1.5, .25); blob(0, 6.5, 0, 1.05, 5.9, 1.05, 2); }
  if (kind === 2) { trunk(7, .32); blob(0, 8, 0, 3.4, 1.3, 3.4, 2); blob(1.4, 7.3, .8, 2, .9, 2, 1); blob(-1.6, 8.6, -.5, 1.9, .9, 1.9, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2).map((_, i) => i % 2 ? .25 : .75), 2)); return g;
}
export function buildTrees(scene, q) {
  const r = rng(77), cells = new Map(), tex = leafTexture(q.low ? 2 : 6), mat = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, map: tex, alphaTest: .36, side: THREE.DoubleSide }), {
    key: 'tree', vPars: 'varying float vL;', vert: `{ vec3 ip=vec3(instanceMatrix[3][0],0.,instanceMatrix[3][2]); float h=max(0.,position.y-2.); vL=step(uv.x,.5)+step(.5,uv.y)*step(.5,uv.x)+step(abs(uv.x-.75)+abs(uv.y-.25),.0001)*.8; vec3 w=vec3(sin(uTime*1.1+ip.x*.3+position.y*.4),0.,cos(uTime*.9+ip.z*.3)); transformed+=w*h*.007+vL*.018*vec3(sin(uTime*4.1+position.x*5.+position.y*3.),sin(uTime*3.3+position.z*6.),cos(uTime*3.7+position.y*5.)); }`,
    fPars: 'varying float vL;', normal: 'normal=normalize(vNormal);', ao: 'reflectedLight.directSpecular*=.12; reflectedLight.indirectSpecular*=.25;',
    emissive: '{ vec3 V=normalize(vWP-uCam); float bk=pow(max(dot(V,uSun),0.),3.); totalEmissiveRadiance+=diffuseColor.rgb*uSunCol*max(uSun.y+.08,0.)*vL*vec3(1.15,1.,.45)*(.04+.42*bk); totalEmissiveRadiance+=diffuseColor.rgb*uNight*vec3(1.,.66,.34)*.55*smoothstep(10.,3.5,vWP.y); }'
  });
  const add = (x, z, k, s = 1) => { const y = ground(x, z); if (sdf(x, z) < 5 || nearKeep(x, z, 2)) return; const hc = 420, key = Math.floor(x / hc) + ',' + Math.floor(z / hc) + ',' + k; (cells.get(key) || cells.set(key, []).get(key)).push([x, y - .2, z, s * (.75 + r() * .6), k]); if (coreness(x, z) < 1.5) solidRect(x, z, 2.5, 2.5, 0, y + (k === 1 ? 10 : 7) * s * .9); };
  for (const p of parks) { const n = p[2] * p[2] * (q.low ? .004 : .0105); for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * p[2]; add(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, r() < .62 ? 0 : r() < .5 ? 1 : 2, 1.1); } }
  for (let i = 0; i < (q.low ? 900 : 3600); i++) { const x = lerp(X0, 4300, r()), z = lerp(Z0, 2300, r()); if (sdf(x, z) > 16 && !inPlaza(x, z, 2)) add(x, z, r() < .8 ? 0 : 1, .8); }
  green.forEach((p, i) => { if (!q.low || i < 9 || i % 3 === 0) add(p[0], p[1], i < 9 || r() < .85 ? 0 : 1, .85 + r() * .35); });
  for (const k in coasts) coasts[k].forEach(p => { if (r() < .8) { const x = p[0] + (r() - .5) * 60, z = p[1] + (r() - .5) * 60; if (!inPlaza(x, z, 2)) add(x, z, 0, .75); } });
  const geos = [0, 1, 2].map(k => leafyTree(k, 1)), low = [0, 1, 2].map(k => treeGeo(k, 1)), uz = [0, 1, 2].map(k => treeGeo(k, 1, 1)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); let n = 0;
  for (const a of cells.values()) {
    const m = new THREE.InstancedMesh(geos[a[0][4]], mat, a.length); a.forEach((t, i) => { M.compose(new THREE.Vector3(t[0], t[1], t[2]), Q.setFromAxisAngle(Y, r() * 6.28), new THREE.Vector3(t[3], t[3] * (.9 + r() * .25), t[3])); m.setMatrixAt(i, M); const g = r(); c.setRGB(...(t[4] === 1 ? [.045 + g * .02, .085 + g * .03, .042] : t[4] === 2 ? [.06 + g * .03, .11 + g * .03, .042] : [.078 + g * .035, .108 + g * .028, .050 + g * .015])); m.setColorAt(i, c); trees.push({ m, i, M: M.clone(), c: c.clone(), x: t[0], y: t[1] + 4, z: t[2], k: t[4], s: t[3] }); });
    m.castShadow = true; m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); n += a.length; const k = a[0][4]; groves.push({ m, hi: geos[k], lo: low[k], uz: uz[k], k, c: m.boundingSphere.center, r: m.boundingSphere.radius });
  }
  if (q.low) { const T = new Map(); for (const g of groves) { const k = g.k + ',' + Math.floor(g.c.x / 1700) + ',' + Math.floor(g.c.z / 1700); (T.get(k) || T.set(k, []).get(k)).push(g); } const C = new THREE.Color(); for (const L of T.values()) if (L.length > 1) { const m = new THREE.InstancedMesh(L[0].uz, mat, L.reduce((a, g) => a + g.m.count, 0)); let i = 0; for (const g of L) for (let j = 0; j < g.m.count; j++) { g.m.getMatrixAt(j, M); m.setMatrixAt(i, M); g.m.getColorAt(j, C); m.setColorAt(i++, C); } m.computeBoundingSphere(); m.visible = false; scene.add(m); superG.push({ m, L }); } }
  const cap = q.low ? 8 : 26; full.R = q.low ? 32 : 62; full.m = [0, 1, 2].map(k => { const m = new THREE.InstancedMesh(leafyTree(k, 0), mat, cap); m.setColorAt(0, c); m.count = 0; m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); return m; }); full.cap = cap;
  return n;
}
// Yakındaki ağaçları tam dallı olanla değiştir
const trees = [], full = { on: new Set(), t: 0, p: new THREE.Vector3(1e9, 0, 0) }, ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
export function nearTrees(p) {
  if (!full.m || full.p.distanceToSquared(p) < 9) return; full.p.copy(p); const R2 = full.R ** 2, a = trees.filter(t => (t.d = (t.x - p.x) ** 2 + (t.y - p.y) ** 2 + (t.z - p.z) ** 2) < R2).sort((x, y) => x.d - y.d).slice(0, full.cap), S = new Set(a);
  for (const t of full.on) if (!S.has(t)) { t.m.setMatrixAt(t.i, t.M); t.m.instanceMatrix.needsUpdate = true; } for (const t of a) if (!full.on.has(t)) { t.m.setMatrixAt(t.i, ZERO); t.m.instanceMatrix.needsUpdate = true; } full.on = S;
  full.m.forEach((m, k) => { let n = 0; for (const t of a) if (t.k === k) { m.setMatrixAt(n, t.M); m.setColorAt(n++, t.c); } m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
}

// Gece ışık noktaları (lamba haleleri)
export function buildGlows(scene, list, size = 5) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uS: { value: size } },
    vertexShader: 'uniform float uS,uNight; uniform vec3 uCam; varying float vF; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; float d=length(p.xyz); gl_PointSize=clamp(uS*420./d,2.,64.)*step(.02,uNight); vF=uNight*exp(-d*.00045); }',
    fragmentShader: 'varying float vF; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*7.)*.8+exp(-d*d*60.)*2.; gl_FragColor=vec4(vec3(1.,.63,.28)*a*vF*smoothstep(1.,.7,d),1.);\n#include <colorspace_fragment>\n}' });
  const p = new THREE.Points(g, m); p.frustumCulled = false; scene.add(p); return p;
}
