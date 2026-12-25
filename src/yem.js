// Yiyecek: tezgâhtan kapma, gagada taşıma, yerde parça parça koparma ve yutma
import * as THREE from 'three';
import { clamp } from './util.js';
import { toW } from './meydanyer.js';
import { waveY } from './water.js';
import props from './props.json';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, ez = k => { k = clamp(k); return k * k * (3 - 2 * k); };
const h1 = i => { const s = Math.sin(i * 127.1) * 43758.5453; return s - Math.floor(s); };

// Simit: iki burgulu halka, üstünde tek tek susam taneleri. arc < 2π ise koparılmış yay, uçlarında açık renk içi görünür; yayın ortası hep yukarı bakar
export function simitGeo(arc = TAU) {
  const tam = arc > TAU - .01, n = Math.max(10, Math.round(arc / TAU * 72)), m = 12, P = [], C = [], I = [], don = Math.PI / 2 - arc / 2;
  // yüzey noktası: halka açısı a, kesit açısı b; e uçta incelme
  const nok = (a, b, e = 1) => { const f = b - a * 5, l = Math.abs(Math.cos(f)), r = .052 * (.80 + .24 * l) * e * (1 + .04 * Math.sin(a * 3 + 1)), q = .17 + Math.cos(b) * r, A = a + don; return [Math.cos(A) * q, Math.sin(A) * q, Math.sin(b) * r * .92, l]; };
  for (let i = 0; i <= n; i++) { const a = i / n * arc, uc = tam ? 9 : Math.min(i, n - i); for (let j = 0; j <= m; j++) { const b = j / m * TAU, e = uc === 0 ? .72 + h1(i * 31 + j % m) * .3 : 1, [x, y, z, l] = nok(a + (uc === 0 ? (h1(j % m + i) - .5) * .06 : 0), b, e), s = h1(i * 17 + j % m), k = .62 + .38 * l; P.push(x, y, z); uc === 0 ? C.push(.92, .80, .56) : C.push((.31 + s * .06) * k, (.112 + s * .028) * k, (.024 + s * .008) * k); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  if (!tam) for (const e of [0, n]) { const k = P.length / 3, a = e / n * arc + don, d = e ? -.010 : .010; P.push(Math.cos(a + d / .17) * .17, Math.sin(a + d / .17) * .17, 0); C.push(.95, .86, .64); for (let j = 0; j < m; j++) { const u = P.length / 3; for (const v of [e * (m + 1) + j, e * (m + 1) + j + 1]) { P.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); const s = h1(v); C.push(.93 - s * .06, .82 - s * .08, .58 - s * .10); } e ? I.push(k, u, u + 1) : I.push(k, u + 1, u); } }
  const T = Math.round(arc / TAU * 230); for (let i = 0; i < T; i++) { const a = arc * (.02 + .96 * h1(i * 3.1)), b = h1(i * 7.7 + 2) * TAU, [x, y, z] = nok(a, b, 1.03), A = a + don, N = [Math.cos(A) * Math.cos(b), Math.sin(A) * Math.cos(b), Math.sin(b)], w = h1(i * 5.3) * TAU, t1 = [-Math.sin(A), Math.cos(A), 0], t2 = [N[1] * t1[2] - N[2] * t1[1], N[2] * t1[0] - N[0] * t1[2], N[0] * t1[1] - N[1] * t1[0]], U = t1.map((v, q) => v * Math.cos(w) + t2[q] * Math.sin(w)), V = t1.map((v, q) => -v * Math.sin(w) + t2[q] * Math.cos(w)), k = P.length / 3, s = .8 + h1(i) * .5, c = h1(i * 11); for (const [p, q, r] of [[.0062, 0, 0], [0, .0034, 0], [-.0050, 0, 0], [0, -.0034, 0], [0, 0, .0026]]) { P.push(x + (U[0] * p + V[0] * q + N[0] * r) * s, y + (U[1] * p + V[1] * q + N[1] * r) * s, z + (U[2] * p + V[2] * q + N[2] * r) * s); C.push(.80 + c * .12, .58 + c * .14, .28 + c * .14); } I.push(k, k + 1, k + 4, k + 1, k + 2, k + 4, k + 2, k + 3, k + 4, k + 3, k, k + 4); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const N = g.attributes.normal; for (let i = 0; tam && i <= m; i++) N.setXYZ(n * (m + 1) + i, N.getX(i), N.getY(i), N.getZ(i)); return g;
}
// Haşlanmış mısır, boyu x ekseninde. e: yenmiş pay, orada soluk koçan kalır
export function misirGeo(e = 0) {
  const n = 40, m = 28, L = .165, P = [], C = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n, x = (u - .5) * L, pr = Math.pow(Math.sin(Math.min(1, u * 1.25 + .16) * Math.PI / 2), .6) * Math.pow(Math.min(1, (1 - u) * 5 + .35), .5), y_ = u < e; for (let j = 0; j <= m; j++) { const a = j / m * TAU, k = Math.abs(Math.sin(j / m * Math.PI * 14)) * Math.abs(Math.sin(u * Math.PI * 20 + (Math.floor(j / 2) % 2) * .5)), s = h1(i * 3 + j % m), r = pr * (y_ ? .0135 + .0012 * k : .0195 + .0030 * k); P.push(x, Math.cos(a) * r, Math.sin(a) * r); y_ ? C.push(.80 - k * .1, .66 - k * .12, .40 - k * .12) : C.push((.92 - s * .10) * (.55 + .45 * k), (.50 - s * .09) * (.45 + .55 * k), .022 + k * .02); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; I.push(a, a + 1, b, b, a + 1, b + 1); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// Kestane: koyu kabuk, kebap için çizilmiş yarıktan içi görünür; yari: ısırılmış
export function kestaneGeo(yari) {
  const g = new THREE.SphereGeometry(.020, 18, 14), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const b = Math.max(0, y / .02), yk = Math.abs(x) < .0035 && y > .004 || Math.abs(z) < .003 && y > .008, ic = yari && x > .002; y = y * .78 + b * b * .003; if (ic) x = .002 + (x - .002) * .15 + (h1(i) - .5) * .003; p.setXYZ(i, x * 1.08, y, z); c.push(...(ic || yk ? [.80, .60, .28] : y < -.009 ? [.33, .21, .11] : [.115 + h1(i) * .03, .040, .016])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
const PARCA = () => { const g = new THREE.IcosahedronGeometry(.015, 1), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = .7 + h1(Math.round(p.getX(i) * 4e3) + 7 * Math.round(p.getY(i) * 4e3)) * .6; p.setXYZ(i, p.getX(i) * k * 1.3, p.getY(i) * k * .8, p.getZ(i) * k); c.push(...(p.getY(i) > .002 ? [.52, .25, .07] : [.92, .80, .56])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; };
const S = .42, R = .17 * S; // gerçek boy: 14 cm

export class Yem {
  constructor(G, mat) {
    this.G = G; this.mat = mat; this.st = null; this.w = 0; this.wv = 0; this.pv = V3(); const M = g => { const m = new THREE.Mesh(g, mat); m.castShadow = true; return m; };
    this.kat = [[TAU, 4.7, 3.2, 1.7].map(a => simitGeo(a)), [0, .3, .58, .86].map(misirGeo), [kestaneGeo(), kestaneGeo(1)]]; this.kocan = misirGeo(1); this.m = M(this.kat[0][0]); this.lok = [M(PARCA()), M(misirTane()), M(PARCA())]; this.lok[1].scale.setScalar(1); this.sal = new THREE.Group(); this.sal.add(this.m);
    this.kr = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(.0045), new THREE.MeshStandardMaterial({ roughness: .8 }), 36); this.kr.frustumCulled = false; this.kr.count = 0; this.kr.visible = false; this.at_ = []; this.ku = []; this.o3 = new THREE.Object3D(); G.scene.add(this.kr); this.art = [];
  }
  get pl() { return this.G.pl; }
  boy() { const m = this.m; m.geometry = this.kat[this.tur][Math.min(this.n, this.kat[this.tur].length - 1)]; m.scale.setScalar(this.tur ? 1 : S); }
  // Kırıntı ya da susam: küçük, zıplayan taneler
  kirinti(p, n, tur = this.tur) { const C = [[.86, .64, .34], [.95, .70, .12], [.86, .70, .42]][tur], c = new THREE.Color(); for (let i = 0; i < n; i++) { if (this.ku.length > 35) this.ku.shift(); this.ku.push({ p: p.clone().add(V3((Math.random() - .5) * .04, 0, (Math.random() - .5) * .04)), v: V3((Math.random() - .5) * .9, .3 + Math.random() * .7, (Math.random() - .5) * .9), y: p.y0 ?? p.y - .05, t: 0, s: .6 + Math.random() * .9 }); this.kr.setColorAt(this.ku.length - 1, c.setRGB(...C)); } if (this.kr.instanceColor) this.kr.instanceColor.needsUpdate = true; }
  // ---- Kapma: tezgâha sıçra, gagayla çek, dönüp kaç ----
  kap(si) {
    const G = this.G, P = this.pl, s = props.stalls[si], [cx, cz] = toW(s[0], s[1]), p0 = P.pos.clone(), d = V3(cx - p0.x, 0, cz - p0.z), l = d.length() || 1; d.divideScalar(l); this.birak(); this.st = 'kap'; this.tur = s[3]; this.n = 0; this.boy(); G.clearFood();
    const p1 = V3(cx, p0.y + 1.0, cz).addScaledVector(d, -Math.min(l, .74)), p2 = p0.clone().addScaledVector(d, -.55), h = P.probe(p2.x, p2.z, p0.y + .6, p0.y - .8); h ? p2.y = h.y : p2.copy(p0); const y0 = P.yaw, y1 = Math.atan2(-d.x, -d.z), T1 = .46, T2 = T1 + .46, T3 = T2 + .52, yon = Math.random() < .5 ? 1 : -1; let t = 0, al = 0, gag = 0; P.gs = 0; G.audio.flap(1.2); const dn = a => Math.atan2(Math.sin(a), Math.cos(a));
    P.oto = dt => {
      t += dt; P.hop = { v: 0 }; if (t < T1) { const u = t / T1; P.pos.lerpVectors(p0, p1, ez(u)); P.pos.y = p0.y + (p1.y - p0.y) * Math.sin(u * Math.PI / 2) + Math.sin(u * Math.PI) * .12; P.yaw = y0 + dn(y1 - y0) * ez(u * 1.4); P.flapA = 1; }
      else if (t < T2) { if (!gag) { gag = 1; P.g.play('peck', .44); G.audio.step(1); } P.hop = null; P.pos.copy(p1); P.flapA *= .8; if (!al && t > T1 + .24) { al = 1; this.tak(); G.mey.steal(si); G.audio.play('kumas', .5, { r: 1.5 }); G.audio.shout(P.pos); this.kirinti(P.g.item.getWorldPosition(V3()), 6); } }
      else { const u = (t - T2) / (T3 - T2); if (al < 2) { al = 2; G.audio.flap(1.3); } P.pos.lerpVectors(p1, p2, ez(Math.min(1, u))); P.pos.y = p1.y + (p2.y - p1.y) * u * u + Math.sin(Math.min(1, u) * Math.PI) * .16; P.yaw = y1 + yon * 2.7 * ez(u); P.flapA = 1; if (u >= 1) { P.pos.copy(p2); P.hop = null; P.oto = null; P.cd = .3; P.sq = .5; G.audio.step(1); this.st = 'tut'; this.bek = 0; G.on.steal(this.tur); } }
    }; this.alindi = () => al;
  }
  // ---- Vapur: yolcular uçan martıya simit atar, havada kapılır ----
  vapur(dt, t) {
    const G = this.G, P = this.pl, L = G.life?.ferries; if (!L) return; const uygun = P.state === 'fly' && !this.st && G.on.serbest?.();
    if (uygun && (this.vt = (this.vt ?? 1) - dt) < 0) { this.vt = .3; let f = null, bd = 30; for (const q of L) { const m = q.m.position, d = Math.hypot(P.pos.x - m.x, (P.pos.y - m.y - 10) * 1.4, P.pos.z - m.z); if (d < bd) { bd = d; f = q; } }
      if (f && this.at_.length < 2) { const m = f.m.position, a = f.yaw ?? f.m.rotation.y, c = Math.cos(a), s = Math.sin(a), T = 1.25, h = P.pos.clone().addScaledVector(P.vel, T * .7), dx = h.x - m.x, dz = h.z - m.z, lx = dx * c - dz * s, lz = clamp(dx * s + dz * c, -15, 15), k = Math.sign(lx) * 4.3, p = V3(m.x + k * c + lz * s, m.y + 10.35, m.z - k * s + lz * c); const o = h.sub(p), l = Math.hypot(o.x, o.z); if (l > 15) o.multiplyScalar(15 / l); o.y = clamp(o.y, -6, 6);
        const e = new THREE.Mesh(this.kat[0][2], this.mat); e.castShadow = true; e.scale.setScalar(S * 1.15); e.position.copy(p); G.scene.add(e); const v = o.divideScalar(T); v.y += .5 * 7.5 * T; this.at_.push({ m: e, v, t: 0 }); this.vt = 1.5 + Math.random() * 1.6; G.on.atildi(); G.audio.play('vuv', .25, { d: p, r: 1.5 }); } }
    if (!this.at_.length) return; const b = P.g.item.getWorldPosition(V3()); this.at_ = this.at_.filter(q => { q.t += dt; const p = q.m.position; q.v.y -= 7.5 * dt; const d = b.clone().sub(p), l = d.length(); if (uygun && l < 3.2 && q.t > .35) { q.v.lerp(d.multiplyScalar(9 / l).add(P.vel), 1 - Math.exp(-7 * dt)); } p.addScaledVector(q.v, dt); q.m.rotation.x += dt * 7; q.m.rotation.z += dt * 4;
      if (uygun && !this.st && q.t > .3 && l < .75) { G.scene.remove(q.m); this.havada(b); return false; } if (p.y < waveY(p.x, p.z, t) || q.t > 6) { if (q.t < 6) G.parts.splash(p.x, p.z, .15, t); G.scene.remove(q.m); if (this.seri) { this.seri = 0; } return false; } return true; });
  }
  havada(b) { const P = this.pl, G = this.G; this.birak(); this.tur = 0; this.n = 2; this.st = 'hava'; this.ht = 0; this.boy(); this.tak(); P.g.play('peck', .22); this.seri = (this.seri || 0) + 1; b.y0 = b.y - 40; this.kirinti(b, 8, 0); G.audio.play('tik', .5, { r: .75 }); G.audio.ding(Math.min(3, this.seri)); G.on.havada(this.seri); }
  // Gagaya al: simit kenarından asılır, sallanır
  tak() { const m = this.m; m.parent?.remove(m); this.sal.add(m); this.boy(); m.position.set(0, this.tur === 0 ? -R * .92 : -.012, 0); m.rotation.set(0, this.tur === 0 ? .5 : 0, 0); this.pl.g.hold(this.sal); this.tt = 0; }
  birak() { this.pl.g.hold(null); this.m.parent?.remove(this.m); this.st = null; this.pl.oto = null; this.yp = null; }
  // Yere koy: yiyeceğin yakın kenarı gaganın altına gelir
  yere(m, o) { const P = this.pl, f = V3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw)), p = P.pos.clone().addScaledVector(f, o), h = P.probe(p.x, p.z, P.pos.y + .3, P.pos.y - .3); p.y = (h ? h.y : P.pos.y) + (this.tur === 0 ? .052 * S : this.tur === 1 ? .018 : .013); m.parent?.remove(m); const vp = P.perchO?.o; if (vp) { vp.m.updateMatrixWorld(); vp.m.add(m); m.position.copy(vp.m.worldToLocal(p.clone())); this.yk = P.yaw - (vp.yaw ?? vp.m.rotation.y); } else { this.G.scene.add(m); m.position.copy(p); this.yk = P.yaw; } this.yp = m.position.clone(); this.cev(); }
  // Her lokmada kopan uç gaganın önüne gelir
  cev() { const m = this.m, a = [TAU, 4.7, 3.2, 1.7][this.n] ?? 1.7; if (this.tur === 0) m.rotation.set(-Math.PI / 2, 0, this.yk + (this.n ? a / 2 + Math.PI + .15 : 0)); else m.rotation.set(0, this.yk + (this.tur === 1 ? .25 : 0), 0); }
  ye() { const P = this.pl; if (this.st !== 'tut' || P.state !== 'perch' || P.hop || P.oto) return false; this.st = 'ye'; this.ev = 'koy'; P.gs = 0; P.g.play('peck', .5); this.G.scene; return true; }
  // Yemeyi bölen bir şey olursa kalanı gagasına alıp gider
  topla() { this.lok[this.tur].parent?.remove(this.lok[this.tur]); this.st = 'tut'; this.bek = -.6; this.tak(); }
  bitti() { this.pl.g.hold(null); this.m.parent?.remove(this.m); this.st = null; if (this.tur === 1) { const k = new THREE.Mesh(this.kocan, this.mat), a = this.yp; k.castShadow = true; if (a && !this.pl.perchO) { k.position.copy(a); k.rotation.set(.4, this.yk + .6, 0); this.G.scene.add(k); this.art.push(k); if (this.art.length > 3) this.G.scene.remove(this.art.shift()); } } }
  update(dt, t) {
    const P = this.pl, g = P.g, G = this.G; this.vapur(dt, t); if (this.st) {
      // havada: kısa bir an sallanır, baş geriye atılır, yutulur
      if (this.st === 'hava') { this.ht += dt; if (this.ht < .75) this.salla(dt); else { if (!this.hy) { this.hy = 1; g.play('yut', .8); } const e = ez((this.ht - 1.0) / .3); this.m.position.z = -.12 * e; this.m.scale.setScalar(S * (1 - .5 * e)); if (this.ht > 1.32) { this.hy = 0; this.birak(); G.on.eat(12, 0); G.audio.play('ye', .4); return; } } }
      if (P.state === 'dead' || P.state === 'swim') this.birak(); else if (this.st === 'kap' && P.state !== 'perch') { P.oto = null; if (this.alindi()) { this.st = 'tut'; this.bek = 0; G.on.steal(this.tur); } else this.birak(); }
      if (this.st === 'tut' || this.st === 'kap') this.salla(dt);
      if (this.st === 'tut') { this.tt += dt; const sakin = P.state === 'perch' && !P.pin && !P.cover && !P.hop && P.gs < .08 && P.shootT <= 0 && !G.on.kavga?.(); this.bek = sakin ? this.bek + dt : Math.min(this.bek, 0); if (this.bek > .75) this.ye(); if (this.tt > 60) this.birak(); }
      else if (this.st === 'ye') {
        const a = g.act; if (P.state !== 'perch' || P.gs > .2 || P.hop || P.cover) { this.topla(); } else if (this.ev === 'koy') { if (a?.n === 'peck' && a.t < a.d * .5) this.salla(dt); else if (!this.kd) { this.kd = 1; g.hold(null); this.yere(this.m, this.tur === 0 ? .36 + R : .37); G.audio.play('tik', .25, { r: .7 }); } if (!a) { this.kd = 0; this.ev = 'kopar'; g.play('kopar', this.tur === 2 ? .95 : 1.25); this.kp = 0; } }
        else if (a?.n === 'kopar') { const u = a.t / a.d, m = this.m, lk = this.lok[this.tur];
          if (!this.kp && u > .2) { const s = Math.sin(u * 40), k = clamp((u - .2) / .06) * .010; m.position.set(this.yp.x + Math.sin(this.yk) * k * (1 + s), this.yp.y + k * .5 * Math.abs(s), this.yp.z + Math.cos(this.yk) * k * (1 + s)); if (this.tur === 0) m.rotation.x = -Math.PI / 2 + k * 9 * Math.abs(s); }
          if (!this.kp && u > .5) { this.kp = 1; this.n++; lk.position.set(0, .004, 0); g.hold(lk); const w = m.getWorldPosition(V3()); w.y0 = w.y - .01; if (this.n < this.kat[this.tur].length) { this.boy(); m.position.copy(this.yp); this.cev(); } else m.parent?.remove(m); this.kirinti(w.addScaledVector(V3(Math.sin(P.yaw), 0, Math.cos(P.yaw)), .05), this.tur === 1 ? 5 : 9); G.audio.play('ye', .5, { r: .9 + Math.random() * .2 }); }
          if (this.kp === 1 && u > .72) lk.position.z = -.05 * ez((u - .72) / .16); if (this.kp === 1 && u > .9) { this.kp = 2; g.hold(null); G.on.eat(38 / this.kat[this.tur].length, this.n === this.kat[this.tur].length); } }
        else { if (this.kp === 1) g.hold(null); this.kp = 0; if (this.n >= this.kat[this.tur].length) this.bitti(); else g.play('kopar', this.tur === 2 ? .95 : 1.25); }
      }
    }
    if (this.ku.length) { const O = this.o3; this.kr.visible = true; this.ku = this.ku.filter(k => (k.t += dt) < 5); this.ku.forEach((k, i) => { if (k.p.y > k.y || k.v.y > 0) { k.v.y -= 9.8 * dt; k.p.addScaledVector(k.v, dt); if (k.p.y <= k.y) { k.p.y = k.y; k.v.set(k.v.x * .4, k.v.y < -.5 ? -k.v.y * .3 : 0, k.v.z * .4); } } O.position.copy(k.p); O.rotation.set(k.s * 9, k.s * 5, 0); O.scale.setScalar(k.s * clamp((5 - k.t) * 2)); O.updateMatrix(); this.kr.setMatrixAt(i, O.matrix); }); this.kr.count = this.ku.length; this.kr.instanceMatrix.needsUpdate = true; } else this.kr.visible = false;
  }
  // Gagada asılı duran şey yer çekimine göre sarkar, harekete göre savrulur
  salla(dt) { const g = this.pl.g, q = (this.q ||= new THREE.Quaternion()), v = this.pl.vel, a = clamp((v.length() - (this.vl || 0)) / Math.max(dt, .001) * .02, -1, 1); this.vl = v.length(); const hv = this.pl.state === 'perch' ? this.pl.gs * .10 : clamp(v.length() * .045, 0, 1.0); this.d2 = Math.min(dt, .034); this.wv += ((hv - this.w) * 70 - this.wv * 4.5 + a * 12) * this.d2; this.w += this.wv * this.d2; g.item.getWorldQuaternion(q).invert(); if (this.tur === 0) this.sal.quaternion.copy(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(this.w, g.root.rotation.y, Math.sin((this.tt || 0) * 7) * .05, 'YXZ'))); else this.sal.quaternion.identity(); }
}
function misirTane() { const g = new THREE.SphereGeometry(.009, 10, 8), c = []; for (let i = 0; i < g.attributes.position.count; i++) c.push(.95, .68, .10); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.scale(1, .8, 1.2); return g; }
