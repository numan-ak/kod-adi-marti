// Coğrafya: kıyı çizgileri gerçek koordinatlardan, yatay mesafeler 0.62 ile sıkıştırılmış
import { clamp, smooth, lerp } from './util.js';
import { toL } from './meydanyer.js';
export const S = .62, LON = 28.9737, LAT = 41.0201;
export const ll = (lon, lat) => [(lon - LON) * 83985 * S, -(lat - LAT) * 111000 * S];

const P = a => a.map(p => ll(p[0], p[1]));
export const coasts = {
  yarimada: P([[28.900, 41.055], [28.938, 41.040], [28.9497, 41.0310], [28.9560, 41.0268], [28.9610, 41.0238], [28.9665, 41.0203], [28.9700, 41.0184], [28.9727, 41.0177], [28.9760, 41.0171], [28.9800, 41.0168], [28.9835, 41.0173], [28.9858, 41.0166], [28.9873, 41.0145], [28.9880, 41.0110], [28.9858, 41.0060], [28.9800, 41.0025], [28.9700, 41.0012], [28.9600, 41.0030], [28.945, 41.0020], [28.900, 40.995]]),
  galata: P([[28.900, 41.090], [28.900, 41.062], [28.940, 41.0450], [28.9500, 41.0350], [28.9560, 41.0312], [28.9615, 41.0285], [28.9655, 41.0272], [28.9690, 41.0248], [28.9718, 41.0231], [28.9746, 41.0225], [28.9780, 41.0231], [28.9815, 41.0250], [28.9850, 41.0275], [28.9900, 41.0312], [28.9940, 41.0345], [29.0000, 41.0386], [29.0080, 41.0418], [29.0200, 41.0452], [29.0265, 41.0474], [29.0340, 41.0520], [29.050, 41.066], [29.055, 41.090]]),
  asya: P([[29.120, 40.975], [29.030, 40.985], [29.0170, 40.9950], [29.0130, 41.0010], [29.0100, 41.0050], [29.0095, 41.0110], [29.0072, 41.0160], [29.0074, 41.0205], [29.0105, 41.0250], [29.0150, 41.0275], [29.0200, 41.0312], [29.0300, 41.0390], [29.0400, 41.0428], [29.0480, 41.0500], [29.066, 41.066], [29.070, 41.090], [29.120, 41.090]])
};
// Köşeleri yumuşat (Chaikin)
for (const k in coasts) {
  let p = coasts[k];
  for (let i = 0; i < 2; i++) { const q = []; p.forEach((a, j) => { const b = p[(j + 1) % p.length]; q.push([a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]); }); p = q; }
  coasts[k] = p;
}
export const KIZ = ll(29.0041, 41.0211);

const segs = Object.values(coasts).map(p => p.map((a, i) => [a[0], a[1], p[(i + 1) % p.length][0], p[(i + 1) % p.length][1]]));
export function sdfExact(x, z) {
  let best = 1e18, inside = false;
  for (const poly of segs) {
    let c = false;
    for (const s of poly) {
      const ax = s[0], az = s[1], bx = s[2], bz = s[3];
      if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
      const ex = bx - ax, ez = bz - az, t = clamp(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez));
      const dx = x - ax - ex * t, dz = z - az - ez * t, d = dx * dx + dz * dz; if (d < best) best = d;
    }
    if (c) inside = true;
  }
  return inside ? Math.sqrt(best) : -Math.sqrt(best);
}

const hills = [[28.9741, 41.0262, 34, 190], [28.984, 41.036, 66, 420], [28.984, 41.0312, 40, 170], [28.964, 41.0155, 48, 230], [28.965, 41.0110, 50, 300], [28.978, 41.0078, 34, 300], [28.9835, 41.0122, 36, 160], [28.950, 41.018, 56, 350], [29.022, 41.020, 55, 350], [29.0125, 41.018, 28, 150], [29.034, 41.024, 100, 450], [29.043, 41.034, 95, 350], [29.012, 41.050, 85, 400], [29.030, 41.055, 85, 300], [29.022, 41.004, 25, 250], [28.960, 41.040, 70, 450], [29.055, 41.020, 170, 600], [28.93, 41.055, 70, 500]]
  .map(h => [...ll(h[0], h[1]), h[2], 1 / (2 * h[3] * h[3])]);

// Dünya ızgarası
export const X0 = -1900, X1 = 4300, Z0 = -2700, Z1 = 2300, CELL = 10;
export const NX = Math.floor((X1 - X0) / CELL) + 1, NZ = Math.floor((Z1 - Z0) / CELL) + 1;
export const sdfG = new Float32Array(NX * NZ), hG = new Float32Array(NX * NZ);
function hillH(x, z) { let s = 0; for (const h of hills) { const dx = x - h[0], dz = z - h[1], e = h[2] * Math.exp(-(dx * dx + dz * dz) * h[3]); s += e * e; } return Math.sqrt(s); }
// Kıyıdan uzakta uzaklık yumuşak değişir: orada dört köşeden ara değer yeter, kıyıya yakın her hücre tam hesaplanır
const KS = 4, kn = Math.ceil(NX / KS) + 1, kaba = new Float32Array(kn * (Math.ceil(NZ / KS) + 1)); for (let j = 0; j * KS < NZ + KS; j++) for (let i = 0; i < kn; i++) kaba[j * kn + i] = sdfExact(X0 + i * KS * CELL, Z0 + j * KS * CELL);
const uzKiyi = (i, j) => { const a = i / KS | 0, b = j / KS | 0, k = b * kn + a, p = kaba[k], q = kaba[k + 1], r = kaba[k + kn], s = kaba[k + kn + 1]; if (Math.min(Math.abs(p), Math.abs(q), Math.abs(r), Math.abs(s)) < 260) return null; const u = i / KS - a, v = j / KS - b; return (p * (1 - u) + q * u) * (1 - v) + (r * (1 - u) + s * u) * v; };
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + i * CELL, z = Z0 + j * CELL; let d = uzKiyi(i, j) ?? sdfExact(x, z);
  sdfG[j * NX + i] = d;
  hG[j * NX + i] = d > 0 ? 1.9 + (hillH(x, z) + 3) * smooth(18, 190, d) : Math.max(-14, d * .5 - 1.2);
}
// Eminönü Meydanı düz bir zemine oturur
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; if (sdfG[k] <= 0) continue; const [u, v] = toL(X0 + i * CELL, Z0 + j * CELL), dx = Math.max(-100 - u, 0, u - 168), dz = Math.max(-4 - v, 0, v - 98), d = Math.hypot(dx, dz); if (d > 34) continue; const c = (u + 99.1) * .834 + (v - 70.6) * .551; if (u < -60 && c < 3) continue; const w = smooth(34, 0, d); hG[k] = lerp(hG[k], 1.75, w); }
function bil(g, x, z) {
  const fx = clamp((x - X0) / CELL, 0, NX - 1.001), fz = clamp((z - Z0) / CELL, 0, NZ - 1.001), i = fx | 0, j = fz | 0, tx = fx - i, tz = fz - j, k = j * NX + i;
  return lerp(lerp(g[k], g[k + 1], tx), lerp(g[k + NX], g[k + NX + 1], tx), tz);
}
export const sdf = (x, z) => bil(sdfG, x, z);
export const ground = (x, z) => { const d = sdf(x, z); return d < 0 ? Math.min(-1, bil(hG, x, z)) : Math.max(1.75, bil(hG, x, z)); };

// Katı cisim yükseklik ızgarası (desimetre)
const SC = 2.5, SX = Math.ceil((X1 - X0) / SC), SZ = Math.ceil((Z1 - Z0) / SC), solid = new Int16Array(SX * SZ);
export function solidRect(x, z, w, d, rot, top) {
  const c = Math.cos(rot), s = Math.sin(rot), R = Math.hypot(w, d) / 2 + SC, t = top * 10 | 0;
  for (let j = Math.floor((z - R - Z0) / SC); j <= (z + R - Z0) / SC; j++) for (let i = Math.floor((x - R - X0) / SC); i <= (x + R - X0) / SC; i++) {
    if (i < 0 || j < 0 || i >= SX || j >= SZ) continue;
    const px = X0 + (i + .5) * SC - x, pz = Z0 + (j + .5) * SC - z, u = px * c - pz * s, v = px * s + pz * c;
    if (Math.abs(u) <= w / 2 + .6 && Math.abs(v) <= d / 2 + .6) { const k = j * SX + i; if (solid[k] < t) solid[k] = t; }
  }
}
export function solidDome(x, z, r, y0, h) { // h=0: silindir
  const R = r + SC;
  for (let j = Math.floor((z - R - Z0) / SC); j <= (z + R - Z0) / SC; j++) for (let i = Math.floor((x - R - X0) / SC); i <= (x + R - X0) / SC; i++) {
    if (i < 0 || j < 0 || i >= SX || j >= SZ) continue;
    const q = Math.hypot(X0 + (i + .5) * SC - x, Z0 + (j + .5) * SC - z);
    if (q <= Math.max(r, SC * .72)) { const t = (y0 + h * Math.sqrt(Math.max(0, 1 - (q / r) ** 2))) * 10 | 0, k = j * SX + i; if (solid[k] < t) solid[k] = t; }
  }
}
export function solidTop(x, z) {
  const i = Math.floor((x - X0) / SC), j = Math.floor((z - Z0) / SC);
  return i < 0 || j < 0 || i >= SX || j >= SZ ? 0 : solid[j * SX + i] / 10;
}
// Zemin, su ya da bina üstü; su için 0
export const surface = (x, z) => Math.max(0, ground(x, z), solidTop(x, z));

// Altından geçilebilen kutular (köprüler) ve hareketliler (vapurlar)
export const slabs = [];
export function slab(x, z, rot, hl, hw, y0, y1, extra) { const s = { x, z, rot, hl, hw, y0, y1, ...extra }; slabs.push(s); return s; }
