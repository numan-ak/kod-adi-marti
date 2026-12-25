// Simge yapılar
import { sadele, hf } from './sade.js';
import { zemin } from './galata.js';
import * as THREE from 'three';
import { Builder } from './build.js';
import { ll, ground, solidRect, solidDome, slab, KIZ, sdf } from './geo.js';
import { keepouts } from './city.js';
import { rng, patch } from './util.js';

export const perches = []; // {id,x,y,z}
const LEAD = 0xe6e4de, GOLD = 0xd9a441;
const B = (x, z, rot, y) => { const b = new Builder(); b.at(x, y ?? ground(x, z), z, rot); b.O = [x, y ?? ground(x, z), z, rot]; return b; };
const wp = (b, x, z) => { const [ox, , oz, r] = b.O, c = Math.cos(r), s = Math.sin(r); return [ox + x * c + z * s, oz - x * s + z * c]; };
const sR = (b, x, z, w, d, top) => { const p = wp(b, x, z); solidRect(p[0], p[1], w, d, b.O[3], b.O[1] + top); };
const sD = (b, x, z, r, y, h = 0) => { const p = wp(b, x, z); solidDome(p[0], p[1], r, b.O[1] + y, h); };
const perch = (b, id, x, y, z) => { const p = wp(b, x, z); perches.push({ id, x: p[0], y: b.O[1] + y, z: p[1] }); };
const alem = (b, x, y, z, s = 1) => b.style('plain', GOLD, 4, 90, 0, 220).lathe(x, y, z, [[.12 * s, 0], [.32 * s, .35 * s], [.1 * s, .7 * s], [.22 * s, 1 * s], [.06 * s, 1.3 * s], [.05 * s, 2.3 * s], [0, 2.4 * s]], 6);
const leadDome = (b, x, y, z, r, h, seg = 16, g = 70) => { b.style('lead', LEAD, 4, g).dome(x, y, z, r, h, seg); alem(b, x, y + h - .1, z, Math.min(1.6, r * .16 + .2)); };

function minaret(b, x, z, h, bal, r = 1.7, y0 = 0, stone = 0xfff6e6) {
  const S = (c = stone, g = 150) => b.style('stone', c, 3.2, g); const bh = h * .16, body = h * .78;
  S().lathe(x, y0, z, [[r * 1.45, 0], [r * 1.45, bh], [r, bh + 3]], 8); S().lathe(x, y0 + bh + 3, z, [[r, 0], [r * .8, body - bh - 3]], 14);
  for (let i = 0; i < bal; i++) { const y = y0 + body - (bal - 1 - i) * h * .15 - 3.5; S(0xfffaf0, 230).lathe(x, y - 2.2, z, [[r * .85, 0], [r * 1.1, .7], [r * 1.35, 1.3], [r * 1.75, 2.1], [r * 1.75, 2.2]], 14); S(0xfffaf0, 230).lathe(x, y, z, [[r * 1.75, 0], [r * 1.75, 1.15], [r * 1.62, 1.15], [r * 1.62, 0], [r * .8, .02]], 14); }
  b.style('lead', 0xc4c4c0, 3, 90).lathe(x, y0 + body, z, [[r * .98, 0], [r * .92, .4], [.12, h - body - 1.5], [0, h - body - 1.4]], 14); alem(b, x, y0 + h - 1.8, z, 1.1);
  sD(b, x, z, r * 1.2, y0 + h * .97);
}

// Klasik Osmanlı camii: kubbe, yarım kubbeler, ağırlık kuleleri, revaklı avlu, minareler
function mosque(id, lon, lat, rot, o) {
  const [x, z] = ll(lon, lat), b = B(x, z, rot); const { R, H, W, court = 1, mins, wall = 0xf4ecdc, semis = 4, g = 105 } = o;
  const y0 = -3, h3 = H - R * .84, h2 = h3 * .80, h1 = h3 * .52; const st = (l, t = 5) => b.style(l, wall, t, g);
  st('stone', 4).box(0, y0 - 3, 0, W * 1.12, 6.6, W * 1.12);
  st('mosque', 6).box(0, .6, 0, W, h1, W, { uv: [Math.round(W / 9) / 2, Math.max(1, Math.round(h1 / 7)), Math.round(W / 9) / 2] }); st('stone', 4).box(0, h1 + .6, 0, W + .9, .8, W + .9);
  b.style('lead', LEAD, 5, 45).box(0, h1 + 1.2, 0, W - 1, .4, W - 1);
  const W2 = R * 2.5; st('mosque', 5).box(0, h1, 0, W2, h2 - h1 + 1, W2, { uv: [Math.round(W2 / 8) / 2, 1] }); b.style('lead', LEAD, 5, 45).box(0, h2 + 1, 0, W2 + .4, .4, W2 + .4);
  // kasnak ve ana kubbe
  st('mosque', 5).lathe(0, h2 + 1, 0, [[R * 1.05, 0], [R * 1.05, h3 - h2 - 1]], 32, { uScale: Math.round(R), vScale: 1 / (h3 - h2 - 1) }); st('stone', 3).lathe(0, h3, 0, [[R * 1.1, -.4], [R * 1.1, .3], [R, .35]], 32);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832; st('stone', 3).box(Math.sin(a) * R * 1.12, h2 + 1, Math.cos(a) * R * 1.12, .9, h3 - h2 - .6, .9); }
  leadDome(b, 0, h3 + .2, 0, R, H - h3, 36, 80);
  const ho = semis === 2 ? [[0, 1], [0, -1]] : semis === 0 ? [] : [[0, 1], [0, -1], [1, 0], [-1, 0]];
  for (const [dx, dz] of ho) { const c = W2 / 2, rs = R * .92; st('mosque', 5).lathe(dx * c, h1 + .6, dz * c, [[rs * 1.03, 0], [rs * 1.03, (h2 - h1) * .55]], 28, { uScale: Math.round(R * .8), vScale: 1 / ((h2 - h1) * .55) }); leadDome(b, dx * c, h1 + .6 + (h2 - h1) * .55, dz * c, rs, rs * .72, 28, 60); sD(b, dx * c, dz * c, rs, h1 + (h2 - h1) * .55, rs * .72); for (const s of [-1, 1]) { const px = dx * (c + rs * .72) + dz * s * rs * .72, pz = dz * (c + rs * .72) + dx * s * rs * .72; leadDome(b, px, h1 + 1.2, pz, rs * .42, rs * .36, 16, 50); } }
  for (const a of [-1, 1]) for (const c of [-1, 1]) {
    const q = W2 / 2 - .4; st('stone', 3).lathe(a * q, h1, c * q, [[R * .19, 0], [R * .19, h3 - h1 + .5]], 8); leadDome(b, a * q, h3 + .5, c * q, R * .2, R * .24, 10);
    const e = W / 2 - R * .4; st('mosque', 5).lathe(a * e, h1 + 1, c * e, [[R * .37, 0], [R * .37, 2]], 16, { uScale: 6, vScale: .5 }); leadDome(b, a * e, h1 + 3, c * e, R * .36, R * .3, 16);
  }
  sR(b, 0, 0, W, W, h1 + 1); sR(b, 0, 0, W2, W2, h2 + 1); sD(b, 0, 0, R, h3, H - h3);
  // yan galeriler
  for (const s of [-1, 1]) { b.style('arches', wall, 5, g).box(s * (W / 2 + 2), 0, 0, 4, h1 * .45, W * .8, { uv: [.5, 1, Math.round(W * .8 / 9) / 2] }); b.style('lead', LEAD, 5, 40).box(s * (W / 2 + 2), h1 * .45, 0, 4.6, .4, W * .82); }
  let zc = W / 2;
  if (court) { // avlu
    const D = W * .82, zc0 = W / 2 + D / 2; zc = W / 2 + D; const n = Math.max(4, Math.round(W / 6.5)), s = W / n;
    st('stone', 4).box(0, y0 - 3, zc0, W * 1.04, 6.3, D); b.style('pave', 0xf4ece0, 6, 40).box(0, .1, zc0, W, .3, D);
    for (const [px, pz, w, d] of [[0, zc - .5, W, 1], [-W / 2 + .5, zc0, 1, D], [W / 2 - .5, zc0, 1, D]]) st('mosque', 6).box(px, .3, pz, w, 7.5, d, { uv: [Math.max(.5, Math.round(w / 9) / 2), 1, Math.max(.5, Math.round(d / 9) / 2)] });
    for (let i = 0; i < n; i++) for (const pz of [zc - s / 2 - .4, W / 2 + s / 2]) { leadDome(b, -W / 2 + (i + .5) * s, 8.1, pz, s * .43, s * .34, 12, 45); }
    const m = Math.max(2, Math.round((D - 2 * s) / s)); for (let i = 0; i < m; i++) for (const a of [-1, 1]) leadDome(b, a * (W / 2 - s / 2), 8.1, W / 2 + s + (i + .5) * (D - 2 * s) / m, s * .43, s * .34, 12, 45);
    b.style('lead', LEAD, 5, 30).box(0, 7.8, zc - s / 2, W, .3, s).box(0, 7.8, W / 2 + s / 2, W, .3, s).box(-W / 2 + s / 2, 7.8, zc0, s, .3, D).box(W / 2 - s / 2, 7.8, zc0, s, .3, D);
    b.style('arches', wall, 5, 60).box(0, .3, zc - s, W - 2 * s, 7.5, .6, { uv: [Math.round(W / 9) / 2, 1] });
    st('stone').lathe(0, .3, zc0, [[2.6, 0], [2.6, 3.2]], 8); leadDome(b, 0, 3.6, zc0, 3, 2, 12);
    sR(b, 0, zc - s / 2, W, s, 9.5); sR(b, -W / 2 + s / 2, zc0, s, D, 9.5); sR(b, W / 2 - s / 2, zc0, s, D, 9.5); keepouts.push([...wp(b, 0, zc0), Math.max(W, D) * .72]);
  }
  for (const [mx, mz, h, bl] of mins) minaret(b, mx * (W / 2 + .5), mz === 1 ? W / 2 + 1 : mz === 2 ? zc : mz * W / 2, h, bl, h > 60 ? 2 : 1.6);
  keepouts.push([x, z, W * .8]); perch(b, id, 0, H + .9, 0);
  return b;
}

export function buildLandmarks(scene, mat, hi, lamps, dyn) {
  const add = (b, name) => { const m = b.mesh(mat); m.name = name || ''; scene.add(m); if (m.geometry.index.count > 3000) sadele(m, .12, hf.on ? .8 : .3, hf.on ? 260 : 700); return m; };
  // ---- Camiler ----
  add(mosque('yeni', 28.9716, 41.0166, 2.35, { R: 8.9, H: 36, W: 38, mins: [[-1, 1, 52, 3], [1, 1, 52, 3]] }));
  add(mosque('suleymaniye', 28.9640, 41.0160, 2.35, { R: 13.3, H: 53, W: 58, semis: 2, mins: [[-1, 1, 76, 3], [1, 1, 76, 3], [-1, 2, 56, 2], [1, 2, 56, 2]] }));
  add(mosque('sultanahmet', 28.9768, 41.0052, 2.5, { R: 11.8, H: 43, W: 54, mins: [[-1, 1, 64, 3], [1, 1, 64, 3], [-1, -1, 64, 3], [1, -1, 64, 3], [-1, 2, 55, 2], [1, 2, 55, 2]] }));
  add(mosque('rustem', 28.9686, 41.0171, 2.35, { R: 7.6, H: 24, W: 25, court: 0, semis: 4, mins: [[1, 1, 41, 1]] }));
  add(mosque('kilicali', 28.9812, 41.0258, 2.2, { R: 6.8, H: 25, W: 27, court: 0, semis: 2, mins: [[1, 1, 42, 1]] }));
  add(mosque('nusretiye', 28.9832, 41.0272, 2.2, { R: 6, H: 29, W: 17, court: 0, semis: 0, wall: 0xfbf7ee, mins: [[-1, 1, 48, 2], [1, 1, 48, 2]] }));
  add(mosque('mihrimah', 29.0163, 41.0265, 2.35, { R: 6, H: 26, W: 28, court: 0, semis: 4, mins: [[-1, 1, 44, 1], [1, 1, 44, 1]] }));
  { // Ayasofya: pembe sıva, iri payandalar
    const b = mosque('ayasofya', 28.9801, 41.0086, 2.2, { R: 15.6, H: 55, W: 70, court: 0, semis: 2, wall: 0xe2a68c, mins: [[-1.06, 1, 60, 1], [1.06, 1, 60, 1], [-1.06, -1, 60, 1], [1.06, -1, 60, 1]] });
    for (const a of [-1, 1]) for (const c of [-1, 1]) { b.style('plain', 0xdc9f86, 8, 110).box(a * 27, 0, c * 13, 15, 36, 7); b.style('lead', LEAD, 4, 40).hip(a * 27, 36, c * 13, 15, 7, 1.6, .3); sR(b, a * 27, c * 13, 15, 7, 37); }
    add(b);
  }
  { // ---- Galata Kulesi ----
    const [x, z] = ll(28.9741, 41.0256), b = B(x, z, 0), R = 8.2, st = (l = 'stone', c = 0xe9dcc2, g = 200) => b.style(l, c, 4, g);
    // gövde alttan aydınlatılır: ışık yukarı doğru azalır
    const isi = h => 34 + 215 * Math.exp(-Math.max(0, h) / 11), kat = (y0, y1, r0, r1, n, c = 0xd9c9a8) => { const P = []; for (let i = 0; i <= n; i++) P.push([r0 + (r1 - r0) * i / n, (y1 - y0) * i / n]); st('stone', c).lathe(0, y0, 0, P, 40, { isi }); };
    kat(-3, 3.2, R + .85, R + .85, 3, 0xb9ab90); st('stone', 0xe9dcc2, 210).lathe(0, 3.2, 0, [[R + .85, 0], [R + 1, .15], [R + 1, .4], [R + .1, .75]], 40); kat(3.9, 36.6, R + .1, R, 12);
    st('stone', 0xe9dcc2, 120).lathe(0, 14.6, 0, [[R + .07, 0], [R + .26, .12], [R + .26, .34], [R + .05, .46]], 40);
    const pen = (a, y, w, h, r, yan) => { const c = Math.cos(a), s = Math.sin(a), at = (t, q, k) => [s * k + c * t, y + q, c * k - s * t], kem = (t, H, k, col, g, ww) => { b.style('plain', col, 4, g, 0, ww); const N = 7, u = H - t; b.quad(at(-t, 0, k), at(t, 0, k), at(t, u, k), at(-t, u, k)); for (let i = 0; i < N; i++) { const p = Math.PI * i / N, q = Math.PI * (i + 1) / N; b.tri(at(0, u, k), at(Math.cos(p) * t, u + Math.sin(p) * t, k), at(Math.cos(q) * t, u + Math.sin(q) * t, k)); } };
      kem(w / 2 + .22, h + .24, r + .035, 0xcdbd9b, Math.max(20, isi(y) * .8), 0); if (yan) { kem(w / 2, h, r + .075, 0xffb35a, 0, 250); { const e = .035; b.style('plain', 0x2a2018, 4); b.quad(at(-e, 0, r + .10), at(e, 0, r + .10), at(e, h, r + .10), at(-e, h, r + .10)); b.quad(at(-w / 2, h * .5 - e, r + .10), at(w / 2, h * .5 - e, r + .10), at(w / 2, h * .5 + e, r + .10), at(-w / 2, h * .5 + e, r + .10)); } } else kem(w / 2, h, r + .075, 0x0e0c0b, 0, 0); b.style('stone', 0xe9dcc2, 3, isi(y) * .8); b.quad(at(-w / 2 - .3, -.22, r + .2), at(w / 2 + .3, -.22, r + .2), at(w / 2 + .3, 0, r + .2), at(-w / 2 - .3, 0, r + .2)); };
    [[7.4, 6, .7, 1.5], [12, 8, .8, 1.9], [17.6, 8, .8, 1.9], [23, 8, .95, 2.1], [28.6, 8, .95, 2.1]].forEach(([y, n, w, h], j) => { for (let i = 0; i < n; i++) pen(i / n * 6.2832 + j * .39, y, w, h, R + .08, (i * 5 + j * 3) % 7 < 3); });
    // kapı: basamaklar, kemer, iki fener; meydana bakar
    { const g = zemin(x, z + R) - ground(x, z); for (let i = 0; i < 3; i++) b.style('stone', 0xcfc6b4, 3, 120).box(0, g - .9 + i * .2, R + 1.75 - i * .42, 3.8 - i * .4, 1, 1.4); pen(0, g + .72, 1.7, 3.1, R + 1.02, 0); pen(0, g + .72, 1.35, 2.75, R + 1.06, 1); for (const s of [-1, 1]) { b.style('plain', 0x1d2326, 2).box(s * 1.45, g + 2.5, R + 1.1, .08, .08, .4); b.style('plain', 0xffc070, 1, 0, 0, 255).box(s * 1.45, g + 2.18, R + 1.28, .22, .32, .22); } }
    st().lathe(0, 36.6, 0, [[R, 0], [R + .7, .6], [R + .7, 1.1], [R, 1.3]], 40);
    // üst katlar: kemerli pencereler
    b.style('mosque', 0xefe2c8, 5, 230).lathe(0, 37.8, 0, [[R - .1, 0], [R - .1, 6]], 40, { uScale: 7, vScale: 1 / 6 });
    st().lathe(0, 43.8, 0, [[R - .1, 0], [R + 1.4, .8], [R + 1.5, 1.1], [R + 1.5, 1.3], [R - 1, 1.32]], 40);
    b.style('plain', 0x2b2b2a, 4, 60); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.2832; b.rod([Math.sin(a) * (R + 1.3), 45, Math.cos(a) * (R + 1.3)], [Math.sin(a) * (R + 1.3), 46.1, Math.cos(a) * (R + 1.3)], .04, 3); } b.lathe(0, 46.1, 0, [[R + 1.34, 0], [R + 1.34, .1], [R + 1.24, .1]], 40);
    b.style('mosque', 0xefe2c8, 5, 255).lathe(0, 45.1, 0, [[R - 1.1, 0], [R - 1.1, 5.2]], 40, { uScale: 7, vScale: 1 / 5.2 }); st().lathe(0, 50.3, 0, [[R - 1.1, 0], [R - .4, .5], [R - .4, .9]], 40);
    b.style('lead', 0xb4b6b4, 4, 110).lathe(0, 51, 0, [[R - .1, 0], [R - .9, .8], [1.1, 13.6], [.5, 14.6]], 32); b.lathe(0, 65.4, 0, [[.9, 0], [.9, 1.6], [.15, 3.2]], 10); alem(b, 0, 68.4, 0, 1.6);
    sD(b, 0, 0, R + 1.2, 45.4); sD(b, 0, 0, R - 1, 52, 12); sD(b, 0, 0, 1, 68.5); keepouts.push([x, z, 24]); perch(b, 'galata', 0, 72.12, 0); perch(b, 'galata', 0, 45.4, R + 1); add(b, 'galata');
  }
  { // ---- Kız Kulesi ----
    const [x, z] = KIZ, b = B(x, z, .5, 0), pl = (c = 0xf6f0e2, g = 190) => b.style('plain', c, 7, g);
    b.style('stone', 0xb9ae9a, 4, 40).lathe(0, -3, 0, [[24, 0], [21, 4.2], [20.5, 4.6]], 14); b.style('pave', 0xefe6d6, 6, 60).lathe(0, 1.6, 0, [[20.5, 0], [0, .02]], 14);
    for (let i = 0; i < 46; i++) { const a = i * .7, r = 22 + (i % 5) * .6; b.style('stone', 0x8a8780, 7).lathe(Math.sin(a) * r, -1, Math.cos(a) * r, [[1.9, 0], [1.6, .9 + (i % 3) * .4], [.8, 1.7 + (i % 3) * .3], [0, 1.95 + (i % 3) * .3]], 6); }
    b.style('shutter', 0xf6efdf, 11.2, 130).box(-4, 1.6, 0, 22.4, 6.2, 11.2, { uv: [2, .5, 1] }); b.style('tile', 0xffffff, 5, 30).hip(-4, 7.8, 0, 22.4, 11.2, 2.6);
    b.style('stone', 0xf1e7d2, 4, 170).box(8, 1.6, 0, 9, 14, 9); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) { b.box(8 + s * 4.2, 15.6, -4 + i * 2.6, .7, 1, 1.2).box(4 + i * 2.6, 15.6, s * 4.2, 1.2, 1, .7); }
    pl().lathe(8, 15.6, 0, [[3.5, 0], [3.4, 6]], 8); b.style('mosque', 0xfaf4e6, 5, 220).lathe(8, 17, 0, [[3.45, 0], [3.42, 4.4]], 8, { uScale: 4, vScale: 1 / 4.4 }); pl().lathe(8, 21.4, 0, [[3.4, 0], [4.4, .6], [4.4, 1], [2.6, 1.02]], 8);
    b.style('mosque', 0xfaf4e6, 5, 240).lathe(8, 22.4, 0, [[2.5, 0], [2.5, 3.2]], 8, { uScale: 4, vScale: 1 / 3.2 }); b.style('lead', 0xaeb0ae, 4, 110).lathe(8, 25.5, 0, [[3, 0], [2.7, .9], [1.7, 1.9], [.7, 3], [.3, 4.6], [.12, 6]], 12); b.style('plain', 0xd8d8d4, 4, 90).rod([8, 31, 0], [8, 39, 0], .07);
    b.style('plank', 0xb79c7c, 4).box(0, .9, 23, 5, .5, 9); lamps.push(...[[-12, 12], [10, 14], [-14, -11], [13, -12], [0, 24]].flatMap(([a, c]) => { const p = wp(b, a, c); b.style('plain', 0x24282c).rod([a, 1.6, c], [a, 5, c], .07); return [p[0], 5.2, p[1]]; }));
    solidDome(x, z, 21, 1.7, 0); sR(b, -4, 0, 22.4, 11.2, 9.6); sR(b, 8, 0, 9, 9, 16.4); sD(b, 8, 0, 3.6, 22); sD(b, 8, 0, 2, 30); perch(b, 'kizkulesi', 8, 31.4, 0); add(b, 'kizkulesi'); dyn.flags.push([wp(b, 8, 0)[0], 37.4, wp(b, 8, 0)[1], 2.6]);
  }
  { // ---- Topkapı Sarayı ----
    const [x, z] = ll(28.9838, 41.0118), b = B(x, z, .25), r = rng(4);
    for (const [a, c, w, d, h] of [[0, 0, 80, 14, 7], [-34, -34, 14, 66, 7], [34, -30, 14, 60, 7], [0, -66, 76, 14, 7], [-60, -20, 26, 44, 8], [62, -44, 28, 20, 8], [10, -96, 34, 16, 7], [-12, 52, 100, 5, 9]]) { b.style('arches', 0xf1e6d2, 6, 80).box(a, -4, c, w, h + 4, d, { uv: [Math.round(w / 8) / 2, 1, Math.max(.5, Math.round(d / 8) / 2)] }); if (d > 6) { b.style('lead', LEAD, 5, 30).hip(a, h, c, w, d, 2.4, 1); const n = Math.max(1, Math.round(Math.max(w, d) / 12)); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; if (w > d) leadDome(b, a + t * w, h + .6, c, 4, 3.4, 12, 40); else leadDome(b, a, h + .6, c + t * d, 4, 3.4, 12, 40); } } sR(b, a, c, w, d, h + 3); }
    for (let i = 0; i < 10; i++) { b.style('stone', 0xe8dcc6, 3, 50).lathe(-60 + (i % 2) * 9 - 4, 8, -40 + i * 4.4, [[1.8, 0], [1.2, 5], [1.3, 5.4]], 8); leadDome(b, -60 + (i % 2) * 9 - 4, 13.4, -40 + i * 4.4, 1.3, 1, 8); }
    b.style('stone', 0xf4ead8, 4, 160).box(-22, 0, -6, 8, 26, 8); b.style('mosque', 0xf8f1e2, 5, 220).box(-22, 26, -6, 7, 7, 7, { uv: [1, 1, 1] }); b.style('lead', 0xa3aeb6, 4, 80).lathe(-22, 33, -6, [[5, 0], [4.4, .6], [.3, 10]], 8); alem(b, -22, 42.6, -6, 1.2); // Adalet Kulesi
    for (const s of [-1, 1]) { b.style('stone', 0xe3d6bd, 4, 120).lathe(s * 6 - 12, -2, 52, [[3, 0], [3, 15]], 8); b.style('lead', LEAD, 4, 60).lathe(s * 6 - 12, 13, 52, [[3.6, 0], [.2, 9]], 8); }
    sR(b, -22, -6, 8, 8, 33); sD(b, -22, -6, 1, 43); keepouts.push([x, z - 20, 105, .5]); perch(b, 'topkapi', -22, 45.4, -6); add(b, 'topkapi');
  }
  { // ---- Dolmabahçe ----
    const [x, z] = ll(29.0000, 41.0392), b = B(x, z - 6, .52, 2), r = rng(8);
    for (const [a, w, h, d] of [[0, 44, 25, 40], [-58, 72, 15, 24], [58, 72, 15, 24], [-104, 26, 18, 30], [104, 26, 18, 30]]) { b.style('levant', 0xfffaf0, 11.2, 190).box(a, 0, 0, w, h, d, { uv: [Math.round(w / 5.6) / 2, Math.round(h / 6) / 2, Math.round(d / 5.6) / 2] }); b.style('stone', 0xfffaf0, 4, 120).box(a, h, 0, w + 1.6, 1.3, d + 1.6); b.style('lead', LEAD, 5, 30).hip(a, h + 1.2, 0, w - 3, d - 3, 2.4, 0); sR(b, a, 0, w, d, h + 2); }
    keepouts.push([...wp(b, 0, 0), 60], [...wp(b, 85, 0), 55], [...wp(b, -85, 0), 55]); perch(b, 'dolmabahce', 0, 28.8, 0);
    const cx = -140; b.style('levant', 0xfffaf0, 5.6, 200).box(cx, 0, 4, 8, 8, 8, { uv: [.5, .5, .5] }).box(cx, 8, 4, 6.4, 8, 6.4, { uv: [.5, .5, .5] }).box(cx, 16, 4, 5, 7, 5, { uv: [.5, .5, .5] }); b.style('lead', LEAD).lathe(cx, 23, 4, [[3, 0], [1.6, 2], [.2, 4]], 8); sR(b, cx, 4, 8, 8, 24); add(b, 'dolmabahce');
  }
  { // ---- Mısır Çarşısı ve Sirkeci Garı ----
    const [x, z] = ll(28.9704, 41.0160), b = B(x, z, 2.35); for (const [a, c, w, d] of [[0, 0, 88, 13], [38, 30, 13, 60]]) { b.style('mosque', 0xe9c9a4, 6, 60).box(a, -2, c, w, 10, d, { uv: [Math.round(w / 9) / 2, 1, Math.round(d / 9) / 2] }); const n = Math.round(Math.max(w, d) / 7); for (let i = 0; i < n; i++) { const t = (i + .5) / n - .5; leadDome(b, a + (w > d ? t * w : 0), 8, c + (w > d ? 0 : t * d), 3.3, 2.6, 12, 35); } b.style('lead', LEAD, 5).box(a, 8, c, w + 1, .3, d + 1); sR(b, a, c, w, d, 10); } keepouts.push([x, z, 34], [...wp(b, 38, 30), 34], [...wp(b, -36, 0), 14]); add(b);
    const [sx, sz] = ll(28.9772, 41.0152), s = B(sx, sz, 2.7); s.style('brick', 0xd99a80, 6, 80).box(0, -2, 0, 90, 10, 16); s.style('mosque', 0xf0cdb4, 6, 110).box(0, 1, 0, 90.3, 7, 16.3, { top: 0, uv: [5, 1, 1] }); s.style('mosque', 0xf0cdb4, 6, 140).box(0, 0, 0, 18, 15, 19, { uv: [1, 1, 1] }); leadDome(s, 0, 15, 0, 8.4, 5.5, 24); s.style('tile', 0xffffff, 5).hip(-27, 8, 0, 36, 16, 3).hip(27, 8, 0, 36, 16, 3); s.style('lead', 0xc4ccd2, 6).box(0, 8, -28, 80, .5, 34); for (let i = 0; i < 9; i++) s.style('plain', 0x4a5258).rod([-36 + i * 9, 0, -28], [-36 + i * 9, 8, -28], .2); sR(s, 0, 0, 90, 16, 11); sR(s, 0, 0, 18, 19, 20); sR(s, 0, -28, 80, 34, 8.6); keepouts.push([sx, sz, 40], [...wp(s, -30, -10), 28], [...wp(s, 30, -10), 28], [...wp(s, 0, -30), 40]); add(s);
  }
  // ---- Galata Köprüsü ----
  {
    const [ax, az] = ll(28.9726, 41.01755), [bx, bz] = ll(28.9747, 41.02275), len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, b = B(cx, cz, rot, 0), HW = 15, H = len / 2;
    b.style('asphalt', 0xd8d4cc, 9).quad([-HW, 9.6, H], [HW, 9.6, H], [HW, 9.6, -H], [-HW, 9.6, -H]); b.style('plain', 0xd4cfc4, 6, 40).box(0, 8.2, 0, 2 * HW, 1.38, len, { bot: 1, top: 0 });
    b.style('pave', 0xf0e8da, 6).box(-HW + 2.4, 9.55, 0, 4.4, .22, len).box(HW - 2.4, 9.55, 0, 4.4, .22, len); b.style('plain', 0x7a7a76, 5).box(-1.9, 9.6, 0, .12, .05, len).box(-.5, 9.6, 0, .12, .05, len).box(.5, 9.6, 0, .12, .05, len).box(1.9, 9.6, 0, .12, .05, len);
    b.style('plain', 0xf4f1e6, 5); for (let z = -H + 4; z < H; z += 9) b.box(-6, 9.605, z, .16, .02, 3.6).box(6, 9.605, z, .16, .02, 3.6);
    for (const s of [-1, 1]) { b.style('plain', 0x2f4c58, 4, 40).rod([s * (HW - .15), 10.9, -H], [s * (HW - .15), 10.9, H], .07).rod([s * (HW - .15), 10.3, -H], [s * (HW - .15), 10.3, H], .035); for (let z = -H; z < H; z += 2.2) b.rod([s * (HW - .15), 9.7, z], [s * (HW - .15), 10.9, z], .045, 3); }
    for (const e of [-1, 1]) { // alt kat restoranlar
      const c = e * (H / 2 + 11), L = H - 24; b.style('plank', 0xcdb79a, 5).box(0, 2.7, c, 2 * HW + 2, .5, L, { bot: 1 }); for (const s of [-1, 1]) { b.style('shopA', 0xffffff, 11.2, 0, 40 + s + e).box(s * (HW - 6.2), 3.2, c, 5.6, 4.2, L - 2, { top: 0, uv: [.5, 1, Math.round(L / 11)] }); for (let i = 0; i < L / 6; i++) { b.style('plain', [0xb8463a, 0xf0e4c8, 0x2d6a7a, 0xe0a63c][i * 7 % 4], 5, 60).box(s * (HW - 2.1), 6.3, c - L / 2 + 3 + i * 6, 3, .12, 4.6, { bot: 1 }); b.style('plain', 0xffc27a, 4, 0, 0, 255).box(s * (HW - 1.9), 5.9, c - L / 2 + 3 + i * 6, .3, .3, .3); b.style('plain', 0xf2eee4, 4).box(s * (HW - 1.8), 3.2, c - L / 2 + 2 + i * 6, 1, .75, 1).box(s * (HW - 1.8), 3.2, c - L / 2 + 4.4 + i * 6, 1, .75, 1); } b.style('plain', 0x2f4c58, 4).rod([s * (HW + .8), 4.2, c - L / 2], [s * (HW + .8), 4.2, c + L / 2], .05); }
      for (let z = c - L / 2 + 8; z < c + L / 2; z += 26) for (const s of [-1, 1]) { b.style('stone', 0xb7b0a3, 4).box(s * 9, -6, z, 3, 8.9, 5); } slabs2(cx, cz, rot, c, L / 2, HW + 1, 2.6, 9.7);
      for (const s of [-1, 1]) { b.style('stone', 0xc6bfb1, 4, 60).box(s * (HW - 2), -6, e * 21.5, 5, 16, 6); b.style('plain', 0xe9e3d4, 5, 130).box(s * (HW + .4), 9.6, e * 21.5, 4.6, 8.4, 5); b.style('mosque', 0xf4eee0, 5, 170).box(s * (HW + .4), 12, e * 21.5, 4.75, 4.6, 5.15, { top: 0, uv: [.5, 1, .5] }); b.style('lead', 0xa9b6bd, 4, 80).hip(s * (HW + .4), 18, e * 21.5, 4.6, 5, 2.6, .7); slabs2(cx, cz, rot, e * 21.5, 3, 2.6, -5, 20, s * (HW - .2)); }
    }
    slabs2(cx, cz, rot, 0, H, HW, 8.1, 9.7); add(b, 'kopru');
    dyn.bridge = { cx, cz, rot, len, HW, y: 9.8 }; for (let z = -H + 10; z < H; z += 20) for (const s of [-1, 1]) { const p = wp(b, s * (HW - .6), z); lamps.push(p[0], 16, p[1]); }
    const lb = B(cx, cz, rot, 0); for (let z = -H + 10; z < H; z += 20) for (const s of [-1, 1]) { lb.style('plain', 0x2a3338, 4).rod([s * (HW - .6), 9.6, z], [s * (HW - .6), 16, z], .1); lb.rod([s * (HW - .6), 15.8, z], [s * (HW - 2.4), 16.1, z], .06); lb.style('plain', 0xffd9a0, 4, 0, 0, 255).box(s * (HW - 2.2), 15.9, z, .9, .2, .4); } add(lb);
    perches.push({ id: 'kopru', x: wp(b, HW + .4, 21.5)[0], y: 20.8, z: wp(b, HW + .4, 21.5)[1] });
    keepouts.push([bx + Math.sin(rot) * 16, bz + Math.cos(rot) * 16, 22]);
    const rp = (x0, s) => { const e = B(x0[0], x0[1], rot, 0); e.style('stone', 0xc9c1b2, 4); for (let i = 0; i < 8; i++) { const y = 9.55 - i * .92, y2 = y - .92; e.style('asphalt', 0xd8d4cc, 9).quad(...(s > 0 ? [[-HW, y2, (i + 1) * 9], [HW, y2, (i + 1) * 9], [HW, y, i * 9], [-HW, y, i * 9]] : [[-HW, y, -i * 9], [HW, y, -i * 9], [HW, y2, -(i + 1) * 9], [-HW, y2, -(i + 1) * 9]])); e.style('stone', 0xc9c1b2, 4); for (const q of [-HW, HW]) e.quad([q, -1, s * i * 9], [q, -1, s * (i + 1) * 9], [q, y2, s * (i + 1) * 9], [q, y, s * i * 9]); const p = wp(e, 0, s * (i + .5) * 9); solidRect(p[0], p[1], 2 * HW, 9, rot, y - .4); keepouts.push([p[0], p[1], 13]); } e.style('stone', 0xb0a898, 4).quad([-HW, -2, 0], [HW, -2, 0], [HW, 9.5, 0], [-HW, 9.5, 0]); add(e); };
    rp([bx, bz], 1); // güney rampası Eminönü Meydanı modelinde
  }
  // ---- Haliç Metro Köprüsü ----
  {
    const [ax, az] = ll(28.9660, 41.0200), [bx, bz] = ll(28.9671, 41.0262), len = Math.hypot(bx - ax, bz - az), rot = Math.atan2(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, b = B(cx, cz, rot, 0), H = len / 2, w = (c = 0xf2f3f1, g = 120) => b.style('plain', c, 8, g);
    w().box(0, 13, 0, 11, 1.7, len, { bot: 1 }); b.style('office', 0xdfe6ea, 11.2, 0, 9).box(0, 14.7, 0, 9, 4.2, 70, { uv: [1, .25, 6] }); b.style('lead', 0xe8edf0, 5).box(0, 18.9, 0, 12, .5, 76);
    for (const e of [-1, 1]) { const z = e * 48; for (const s of [-1, 1]) w().rod([s * 5.6, -6, z], [s * 2.2, 50, z], 1.1, 8); w().rod([-3, 40, z], [3, 40, z], .7).rod([0, 48, z], [0, 57, z], .9, 8); slabs2(cx, cz, rot, z, 2, 3.5, -5, 52); for (let i = 1; i < 9; i++) for (const d of [-1, 1]) for (const s of [-1, 1]) w(0xffffff, 150).rod([s * 1.6, 49 - i * 1.6, z], [s * 5, 14.6, z + d * i * 8.5], .11, 4); }
    for (let z = -H + 14; z < H; z += 28) if (Math.abs(z) > 60) w(0xd9dad6).box(0, -6, z, 5, 19.2, 2.2);
    slabs2(cx, cz, rot, 0, H, 5.6, 12.9, 14.8); slabs2(cx, cz, rot, 0, 38, 6, 14.6, 19.5); add(b); for (let z = -H + 8; z < H; z += 22) { const p = wp(b, 5.6, z); lamps.push(p[0], 15, p[1]); } keepouts.push([ax, az, 14], [bx, bz, 14]);
  }
  // ---- Boğaziçi (15 Temmuz Şehitler) Köprüsü ----
  {
    const [ax, az] = ll(29.0300, 41.0480), [bx, bz] = ll(29.0386, 41.0432), rot = Math.atan2(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2, len = Math.hypot(bx - ax, bz - az), b = B(cx, cz, rot, 0), H = len / 2 - 10, m = (g = 90) => b.style('plain', 0xb9c1c6, 8, g), E = H + 230;
    m().box(0, 62, 0, 28, 2.6, 2 * E, { bot: 1 }); b.style('asphalt', 0xc8c5bd, 9).box(0, 64.6, 0, 26, .1, 2 * E);
    for (const e of [-1, 1]) { for (const s of [-1, 1]) m(170).box(s * 13, -4, e * H, 5, 158, 6); for (const y of [56, 104, 146]) m(170).box(0, y, e * H, 26, 6, 5, { bot: 1 }); slabs2(cx, cz, rot, e * H, 4, 17, 60, 154); for (const s of [-1, 1]) { const g = ground(...wp(b, s * 13, e * H)); slabs2(cx, cz, rot, e * H, 3, 2.6, -4, 62, s * 13); } }
    const yc = z => Math.abs(z) < H ? 70 + 83 * (z / H) ** 2 : 153 - (Math.abs(z) - H) * .39;
    for (const s of [-1, 1]) { let p = null; for (let z = -E; z <= E + 1; z += E / 34) { const q = [s * 13, Math.max(64, yc(z)), z]; if (p) m(110).rod(p, q, .5, 5); p = q; if (Math.abs(z) < H - 6) { m(60).rod(q, [s * 13, 64, z], .12, 3); b.style('plain', 0xff4a3a, 4, 0, 0, 255).box(q[0], q[1], q[2], 1.1, 1.1, 1.1); } } }
    slabs2(cx, cz, rot, 0, E, 14, 61.8, 64.8); perches.push({ id: 'bogaz', x: wp(b, 13, -H)[0], y: 154.2, z: wp(b, 13, -H)[1] }, { id: 'bogaz', x: wp(b, 13, H)[0], y: 154.2, z: wp(b, 13, H)[1] }); add(b, 'bogaz');
  }
  // ---- Vapur iskeleleri ----
  dyn.piers = [];
  for (const [lon, lat, rot, n] of [[28.9752, 41.01755, .1, 'EMİNÖNÜ'], [28.9778, 41.01715, .1, 'EMİNÖNÜ'], [28.9772, 41.0226, 3.0, 'KARAKÖY'], [29.0118, 41.0262, -2.2, 'ÜSKÜDAR'], [29.0060, 41.0407, 3.5, 'BEŞİKTAŞ']]) {
    let [x, z] = ll(lon, lat); const b = B(x, z, rot, 0); b.style('plank', 0xc9b497, 5).box(0, 1.6, -6, 34, .6, 16, { bot: 1 }); b.style('levant', 0xf5ecd8, 11.2, 110).box(0, 2.2, 2, 28, 6.2, 11, { uv: [2.5, .5, 1] }); b.style('tile', 0xffffff, 5.2).hip(0, 8.4, 2, 28, 11, 3, 1.4); b.style('levant', 0xf5ecd8, 11.2, 130).box(0, 8.4, 2, 6, 5, 6, { uv: [.5, .5, .5] }); b.style('lead', LEAD, 4).lathe(0, 13.4, 2, [[5, 0], [.2, 4]], 4); for (let i = -2; i < 3; i++) b.style('plank', 0x5b4632, 3).rod([i * 7, -4, -14], [i * 7, 3.4, -14], .35, 6);
    sR(b, 0, 2, 28, 11, 11); sR(b, 0, -6, 34, 16, 2.2); keepouts.push([x, z, 22]); add(b); dyn.piers.push({ x, z, rot, n });
  }
}
function slabs2(cx, cz, rot, off, hl, hw, y0, y1, ox = 0) { const s = Math.sin(rot), c = Math.cos(rot); slab(cx + ox * c + off * s, cz - ox * s + off * c, rot, hl, hw, y0, y1); }

export function buildFlags(scene, list) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#c8102e'; g.fillRect(0, 0, 192, 128); g.fillStyle = '#fff'; g.beginPath(); g.arc(68, 64, 32, 0, 7); g.fill(); g.fillStyle = '#c8102e'; g.beginPath(); g.arc(76, 64, 25.6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = Math.PI + i * Math.PI / 5, r = i % 2 ? 6.1 : 16; g.lineTo(112 + Math.cos(a) * r, 64 + Math.sin(a) * r); } g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const geo = new THREE.PlaneGeometry(1.5, 1, 12, 4); geo.translate(.75, 0, 0);
  const mat = patch(new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: .8 }), { key: 'flag', vert: 'transformed.z+=sin(position.x*5.-uTime*7.)*.13*position.x; transformed.y+=sin(position.x*3.-uTime*5.)*.05*position.x;' });
  return list.map(f => { const m = new THREE.Mesh(geo, mat); m.position.set(f[0], f[1], f[2]); m.scale.setScalar(f[3]); m.rotation.y = .7; (f[4] || scene).add(m); return m; });
}
