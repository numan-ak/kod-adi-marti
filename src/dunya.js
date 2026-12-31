// Çatışma dünyası: mermi ışınları, siper kutuları, bölüm alanları
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Builder } from './build.js';
import { surface, slabs, sdf } from './geo.js';
import { toW } from './meydanyer.js';
import { rng, clamp } from './util.js';
import props from './props.json';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const covers = []; // {x,y,z,w,h,d,rot,ch}

// Kutu ile ışın kesişimi (döndürülmüş kutu)
function boxHit(b, o, d, len) {
  const c = Math.cos(b.rot), s = Math.sin(b.rot), ox = o.x - b.x, oz = o.z - b.z, px = ox * c - oz * s, pz = ox * s + oz * c, py = o.y - b.y, dx = d.x * c - d.z * s, dz = d.x * s + d.z * c, dy = d.y; let a = 0, e = len, ax = -1;
  for (const [p, q, lo, hi, i] of [[px, dx, -b.w / 2, b.w / 2, 0], [py, dy, 0, b.h, 1], [pz, dz, -b.d / 2, b.d / 2, 2]]) { if (Math.abs(q) < 1e-8) { if (p < lo || p > hi) return null; continue; } let t0 = (lo - p) / q, t1 = (hi - p) / q; if (t0 > t1) [t0, t1] = [t1, t0]; if (t0 > a) { a = t0; ax = i; } if (t1 < e) e = t1; if (a > e) return null; }
  return ax < 0 ? null : a;
}
// Işın dünyada nereye çarpar: uzaklık ya da len
export function cast(o, d, len, G) {
  let best = len, box = null; for (const b of covers) { if (Math.abs(b.x - o.x) > len + 2 || Math.abs(b.z - o.z) > len + 2) continue; const k = boxHit(b, o, d, best); if (k != null && k < best) { best = k; box = b; } }
  const st = .6; let free = false; for (let k = 0; k < best; k += st) { const x = o.x + d.x * k, y = o.y + d.y * k, z = o.z + d.z * k, h = surface(x, z); if (y > h - .05) free = true; else if (free) { best = k; box = null; break; }
    if (y < -.1 && sdf(x, z) < 0) { best = k; box = null; break; } for (const s of slabs) { if (y > s.y1 || y < s.y0) continue; const ax = x - s.x, az = z - s.z; if (ax * ax + az * az > (s.hl + s.hw) ** 2) continue; const c = Math.cos(s.rot), n = Math.sin(s.rot); if (Math.abs(ax * c - az * n) < s.hw && Math.abs(ax * n + az * c) < s.hl) { best = Math.min(best, k); box = null; break; } } }
  if (G) { const l = Math.min(best, 4), h = G.ray(o, d, l); if (h && h.k < best) { best = h.k; box = null; } }
  return { k: best, box, hit: best < len };
}
export const see = (a, b) => { const d = b.clone().sub(a), l = d.length(); if (l < .3) return true; d.divideScalar(l); return cast(a, d, l - .25).k >= l - .3; };

// ---------- Siper malzemesi ----------
function kinds() {
  const mk = f => { const b = new Builder(); f(b); return b.geometry(); }, K = {};
  K.sandik = { w: 1.15, h: .74, d: .85, g: mk(b => { b.style('plank', 0xb08a5a, 1.1).box(0, 0, 0, 1.09, .72, .79); b.style('plank', 0x7d5b36, 1.4); for (const x of [-.53, .53]) b.box(x, 0, 0, .09, .74, .85); for (const z of [-.4, .4]) b.box(0, .64, z, 1.15, .10, .05).box(0, 0, z, 1.15, .10, .05); }) };
  K.yigin = { w: 1.5, h: 1.18, d: 1.0, g: mk(b => { b.style('plank', 0x9c7748, 1.1).box(-.2, 0, 0, 1.1, .62, 1.0); b.style('plank', 0xb8935f, 1.2).box(.48, 0, .05, .54, .62, .84).box(.05, .62, -.03, .98, .56, .82); b.style('plank', 0x6b4c2c, 1.4).box(-.2, .26, .5, 1.12, .09, .03).box(.05, .86, .39, 1.0, .08, .03); }) };
  K.beton = { w: 2.1, h: .82, d: .56, g: mk(b => { b.style('stone', 0xc9c6bd, 2.4).box(0, 0, 0, 2.1, .24, .56).box(0, .24, 0, 2.1, .58, .30); b.style('plain', 0xb3261e, 2); for (let i = -2; i < 3; i++) b.box(i * .42, .5, 0, .2, .16, .306); }) };
  K.varil = { w: .72, h: .92, d: .72, r: 1, g: mk(b => { b.style('plain', 0x1f6f78, 2).lathe(0, 0, 0, [[.33, 0], [.35, .03], [.34, .28], [.36, .30], [.34, .32], [.34, .58], [.36, .60], [.34, .62], [.35, .89], [.33, .92], [0, .905]], 18); }) };
  K.kasa = { w: 1.0, h: .66, d: .7, g: mk(b => { for (let i = 0; i < 3; i++) { b.style('plain', [0x2a6f97, 0xc25a2a, 0xe6dfcf][i], 2).box(0, i * .22, 0, 1.0, .19, .7); b.style('plain', 0x23292c, 2).box(0, i * .22 + .19, 0, .9, .03, .6); } }) };
  return K;
}
// Bölüm alanları: merkez, yarıçap, güvenli ev
export const ZONES = [
  { c: toW(24, 22), r: 118, top: 95 }, { c: [24, -362], r: 92, top: 150 }, { c: [1650, -66], r: 175, top: 110 }
];
export const P1 = (u, v, h = 0) => { const [x, z] = toW(u, v); return { x, z, b: 2.2, h }; }, P2 = (x, z, h = 0) => ({ x: 21 + x, z: -363 + z * .66, b: 37, h, gal: 1 }), P3 = (x, z, h = 0) => ({ x: 1583 + x, z: -68 + z, b: 2.4, h });
export const HOMES = [{ ...P1(40, 69), b: 24, roof: 1 }, { x: 40, z: -327, b: 56, roof: 1 }, { x: 1788.6, z: -56.6, b: 4 }];

// Parçalanan sandık: köşeleri yerin altına çekilir, çarpışma da onunla gider. onar() hepsini geri getirir
const kirik = [];
export function kirilir(b) { const i = covers.indexOf(b); if (i < 0 || !b.mesh) return false; covers.splice(i, 1); const p = b.mesh.geometry.attributes.position, a = b.v0 * 3; b.sak = p.array.slice(a, a + b.vn * 3); for (let k = 0; k < b.vn; k++) p.setXYZ(b.v0 + k, b.x, b.y - 40, b.z); p.needsUpdate = true; kirik.push(b); return true; }
export function onar() { for (const b of kirik) { const p = b.mesh.geometry.attributes.position; p.array.set(b.sak, b.v0 * 3); p.needsUpdate = true; b.sak = null; b.hs = 0; covers.push(b); } kirik.length = 0; }
export class Yer { // zemin yüksekliği ölçümü ve siperlerin kurulması
  constructor(G) { this.G = G; }
  y(p) { const { G } = this; const tops = p.gal ? [surface(p.x, p.z) + 1.5, 42] : p.roof ? [p.b + 12] : [p.b + 1.6, p.b + 5]; for (const t of tops) { G.c = null; G.gather(p.x, t - 3, p.z, undefined, 2.2, 14); const h = G.down(p.x, p.z, t, t - 16); if (h) { G.c = null; return h.y; } } G.c = null; return Math.max(p.b, surface(p.x, p.z)); }
  build(scene, mat) {
    const K = kinds(), names = Object.keys(K), r = rng(404), L = [[], [], []]; const near = (a, x, z, R) => a.some(q => Math.hypot(q[0] - x, q[1] - z) < R);
    const busy = [...props.seats.map(s => [...toW(s[0], s[1]), 1.9]), ...props.stalls.map(s => [...toW(s[0], s[1]), 3]), ...props.trees.map(t => [...toW(t[0], t[1]), 2.8]), ...props.lamps.map(l => [...toW(l[0], l[2]), 1.4])];
    const put = (ch, p, k, rot) => { const q = K[k], y = this.y(p), g = q.g.clone(); g.applyMatrix4(new THREE.Matrix4().makeRotationY(rot).setPosition(p.x, y - .02, p.z)); L[ch].push(g); covers.push({ x: p.x, y: y - .1, z: p.z, w: q.w, h: q.h + .1, d: q.d, rot, ch, k, i: L[ch].length - 1, vn: g.attributes.position.count, ev: ev_ }); }; let ev_ = 0;
    // Eminönü: meydana serpilmiş sandık ve bariyerler
    for (let i = 0, n = 0; i < 900 && n < 30; i++) { const u = -48 + r() * 150, v = 9 + r() * 20, [x, z] = toW(u, v); if (busy.some(b => Math.hypot(b[0] - x, b[1] - z) < b[2]) || near(covers.map(c => [c.x, c.z]), x, z, 4.6)) continue; { const q = r() * 3.14; if (Math.hypot(u - 100, v - 20) > 4.6) put(0, P1(u, v), names[n % 5], q); } n++; }
    // Galata: kulenin eteğinde halka düzeninde
    for (let i = 0; i < 20; i++) { const a = i * 2.4, R = 5 + Math.sqrt(i / 20) * 16.5, x = 1 + Math.cos(a) * R, z = 6 + Math.sin(a) * R * .8; if (Math.hypot(x, z * .66 + 15.5) < 12 || z > 20) continue; put(1, P2(x, z), names[(i * 2 + 1) % 5], a * 1.7); }
    // Kız Kulesi: ada çevresinde
    for (let i = 0; i < 15; i++) { const a = i / 15 * 6.283 + .2, R = 17.2 + (i % 3 - 1) * 1.5; put(2, P3(Math.cos(a) * R, Math.sin(a) * R), names[i % 5], a); }
    ev_ = 1; this.nest(HOMES[0], put, 0); this.nest(HOMES[1], put, 1); this.nest(HOMES[2], put, 2);
    L.forEach((a, ch) => { const m = new THREE.Mesh(mergeGeometries(a), mat); const of = []; let n = 0; for (const g of a) { of.push(n); n += g.attributes.position.count; } for (const c of covers) if (c.ch === ch) { c.mesh = m; c.v0 = of[c.i]; } m.castShadow = m.receiveShadow = true; scene.add(m); });
    this.G = new this.G.constructor(scene, this.G.fer || []); return this.G;
  }
  // Güvenli ev: yuva, anten, mühimmat sandığı
  nest(h, put, ch) { h.y = this.y(h); put(ch, { ...h, x: h.x + 1.8, z: h.z + .8 }, 'sandik', .3); put(ch, { ...h, x: h.x - 1.7, z: h.z + 1.2 }, 'kasa', -.4); }
}
// Yuva, anten ve bayrak: çarpışmasız süs
export function nestMesh(mat) {
  const b = new Builder(), r = rng(8); b.style('plank', 0x8a6a44, .6); for (let i = 0; i < 90; i++) { const a = r() * 6.28, R = .62 + r() * .22, y = .03 + r() * .20, q = a + 1.2 + r() * .7; b.rod([Math.cos(a) * R, y, Math.sin(a) * R], [Math.cos(q) * R, y + (r() - .4) * .10, Math.sin(q) * R], .012 + r() * .008, 4); }
  b.style('plain', 0xe9dcc0, 2).lathe(0, .02, 0, [[.62, .05], [.3, .02], [0, .015]], 14); b.style('plain', 0x7f8a90, 2).rod([-1.0, 0, -.9], [-1.0, 2.7, -.9], .022, 6); for (let i = 0; i < 5; i++) b.rod([-1.42 + i * .05, 1.7 + i * .2, -.9], [-.58 - i * .05, 1.7 + i * .2, -.9], .010, 4);
  b.style('plain', 0xb3261e, 1).box(-.72, 2.36, -.9, .5, .3, .015); return b.mesh(mat);
}
