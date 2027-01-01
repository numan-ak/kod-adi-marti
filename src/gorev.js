// Yeni görev türleri: rota (kovalanırken kaç), simsek (paratonere çek), tasi (yük taşı), koru (tezgâhı koru) ve görev açılış çekimleri
import * as THREE from 'three';
import { V3, P1, P2, P3 } from './dunya.js';
import { perches } from './landmarks.js';
import { Karga, Marti } from './dusman.js';
import { surface, sdf } from './geo.js';
import { toL } from './meydanyer.js';
import { clamp, damp, lerp, U } from './util.js';
const rnd = (a, b) => a + Math.random() * (b - a), yatay = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const sutun = (A, p, r) => { A.beam.position.copy(p); A.beam.scale.set(r, 1, r); A.beam.visible = true; };

// Demir Kanat peşinde: noktaları sırayla geç. Suya yakın uçarsan nişan alamaz
class Rota { // fırtına da boş durmaz: önüne yıldırım düşer, düz uçan yer
  constructor(A, st) { this.A = A; this.L = st.yol.map(([x, z, y]) => V3(x, y, z)); this.i = 0; this.e = A.bossE; this.e.av = 1; this.goster(); }
  goster() { const p = this.L[this.i]; if (p) sutun(this.A, V3(p.x, Math.max(0, surface(p.x, p.z)), p.z), 2.4); this.sy = this.i + '/' + this.L.length; this.A.ui.goal(this.A); }
  up(dt) { const A = this.A, p = this.L[this.i], P = A.pl.pos; if (!p) return; if (!A.dead && yatay(P, p) < 9 && Math.abs(P.y - p.y) < 14) { this.i++; A.audio.ding(this.i % 3); A.fx.a.add(P, V3(0, 1, 0), [2.4, 1.5, .6], .8, .3, .4); if (this.i >= this.L.length) { this.bitti = 1; this.e.av = 0; A.heal(40); } this.goster(); }
    if (!A.dead && (this.y = (this.y ?? 5) - dt) < 0) { this.y = rnd(2.6, 3.8); const v = A.pl.vel, x = P.x + v.x * 1.1 + rnd(-2.6, 2.6), z = P.z + v.z * 1.1 + rnd(-2.6, 2.6); A.yl.push({ p: V3(x, Math.max(0, surface(x, z)), z), t: 1.15 }); } }
  hedef() { return this.L[this.i] || this.A.pl.pos; }
  sil() { this.A.beam.visible = false; if (this.e) this.e.av = 0; }
}

// Kulenin paratoneri: Demir Kanat dalarken oradan geçerse yıldırımı çeker
class Simsek {
  constructor(A, st) { this.A = A; this.n = 0; this.N = st.n; const q = perches.find(p => p.id === 'kizkulesi'); this.p = V3(q.x, q.y + 6, q.z); this.e = A.bossE; Object.assign(this.e, { av: 2, dk: 2.5, dl: 0, simsek: this }); A.ui.boss(this.e); this.sy = '0/' + this.N; }
  yakin(p, r) { return p.distanceTo(this.p) < r; }
  carp() { const A = this.A, e = this.e; this.n++; this.sy = this.n + '/' + this.N; let q = this.p.clone().add(V3(0, 60, 0)); for (const [a, b, n, w] of [[q, this.p, 7, .24], [this.p, e.pos, 4, .2]]) { let o = a; for (let i = 1; i <= n; i++) { const m = a.clone().lerp(b, i / n); if (i < n) m.add(V3(rnd(-1.7, 1.7), 0, rnd(-1.7, 1.7))); A.fx.tracer(o, m, [7, 8, 12], w, .26); o = m; } } A.lgF = .32; A.audio.thunder(1); A.audio.boom(.7, e.pos); A.fx.boom(e.pos, 4); A.fx.spark(e.pos, 24, [3, 4, 7]); A.pl.shake = Math.max(A.pl.shake, .8); A.yavas(.25, .6); e.sars = 2; e.flash = .3; e.hp -= e.max * .1; e.vel.multiplyScalar(.1).setY(-7); e.dl = 0; e.dk = 3.6; A.ui.toast('sim', this.sy, 'big'); if (this.n >= this.N) this.bitti = 1; A.ui.goal(A); }
  up(dt, t) { const A = this.A; sutun(A, V3(this.p.x, this.p.y - 5, this.p.z), .7); if (Math.random() < dt * 26) A.fx.a.add(this.p.clone().add(V3(rnd(-.4, .4), rnd(-1.5, .6), rnd(-.4, .4))), V3(rnd(-2, 2), rnd(0, 3), rnd(-2, 2)), [1.2, 1.9, 5], .9, .06, .25); if (Math.random() < dt * 5) { const o = this.p.clone().add(V3(0, rnd(-4, 0), 0)); A.fx.tracer(o, o.clone().add(V3(rnd(-1.5, 1.5), rnd(-1, 1.6), rnd(-1.5, 1.5))), [1.6, 2.6, 6], .03, .08); } }
  hedef() { return this.p; }
  sil() { this.A.beam.visible = false; if (this.e) { this.e.av = 0; this.e.simsek = null; } }
}

const canta = A => { const m = new THREE.Mesh(A.canG, A.metal); m.castShadow = true; m.scale.setScalar(.8); A.scene.add(m); return m; };
// Çanta ağır: koşturamazsın. Çok vurulursan düşer
class Tasi {
  constructor(A, st) { this.A = A; this.st = st; this.g = A.at(st.p); this.m = canta(A); const q = A.sonK || A.at(P1(58, 22, 9)); this.p = q.clone(); this.v = V3(0, 1, 0); this.tut = 0; this.hs = 0; this.kr = 0; if (st.tram) { const M = A.mey, o = {}; let b = 1e9, bs = M.L / 2; for (let s = 45; s < M.L - 45; s += 4) { M.at(s, o); const d = Math.hypot(o.x - this.p.x, o.z - this.p.z); if (d < b) { b = d; bs = s; } } const T = this.T = M.tr[0]; T.s = bs - 9 * T.d; T.w = 0; T.cv = 7; T.done = 0; this.T0 = this.p.clone(); this.tk = 0; if (this.p.y < 6) this.p.y = this.T0.y = 6; A.audio.bell(.35); } }
  dam() { const T = this.T, q = this.A.mey.at(T.s, this.o_ ||= {}), k = 1.83 * T.d; return V3(q.x - q.tz * k, q.y + 3.5, q.z + q.tx * k); }
  tram(dt, t) { // çanta tramvayın damına düşer; hat bitene kadar orada kalır
    const A = this.A, T = this.T; if (!T.p) return; if (T.s < 26 || T.s > A.mey.L - 26) { this.T = null; this.v.set(0, 1, 0); return; } const h = this.dam(); if (this.tk < 1) { this.tk = Math.min(1, this.tk + dt / 1.5); const u = this.tk; this.p.copy(this.T0).lerp(h, u * u * (3 - 2 * u)).y += Math.sin(u * Math.PI) * 3.2; this.m.rotation.x += dt * 6; if (u >= 1) { A.audio.play('tok', 1, { d: h }); A.audio.bell(.4); A.yavas(.35, .6); A.ui.toast('tram', '', 'big'); A.fx.spark(h, 12); } } else { this.p.copy(h); this.m.rotation.set(0, Math.atan2(this.A.mey.at(T.s, this.o_ ||= {}).tx, this.o_.tz), Math.sin(t * 9) * .04); if (Math.random() < dt * 5) A.fx.spark(h.clone().add(V3(0, 1.5, 0)), 4, [2.5, 3.5, 6]); }
    this.m.position.copy(this.p);
  }
  yer() { return Math.max(0, surface(this.p.x, this.p.z)) + .04; }
  dusur() { const P = this.A.pl; this.tut = 0; P.yuk = 0; this.p.copy(P.pos).y -= .25; this.v.copy(P.vel).multiplyScalar(.4); this.hs = 0; this.A.audio.play('kumas', .7, { r: .7 }); if (!this.A.dead) this.A.ui.toast('cdus', '', 'red'); }
  up(dt, t) {
    const A = this.A, P = A.pl, m = this.m; if (this.bitti) return;
    if (this.tut) { if (A.dead) { this.dusur(); return; } P.yuk = 1; const c = Math.sin(t * 5) * .10; m.position.copy(P.pos).add(V3(-Math.sin(P.yaw) * .02, -.44, -Math.cos(P.yaw) * .02)); if (P.state === 'perch') m.position.y += .46; m.rotation.set(c - P.vel.length() * .012, P.yaw, c * .6, 'YXZ'); if (this.can !== undefined && A.hp < this.can) { this.hs += this.can - A.hp; if (this.hs > 42) { this.can = A.hp; this.dusur(); return; } } this.can = A.hp; sutun(A, this.g, 2); if (yatay(P.pos, this.g) < this.st.r && P.pos.y < this.g.y + 5) { this.bitti = 1; P.yuk = 0; A.audio.cloth(.7); } }
    else { const f = this.yer(); if (this.T) this.tram(dt, t); else if (this.p.y > f) { this.v.y -= 11 * dt; this.p.addScaledVector(this.v, dt); if (this.p.y <= f) { this.p.y = f; A.audio.play('tok', .7, { d: this.p }); if (sdf(this.p.x, this.p.z) < 0) A.game.parts.splash(this.p.x, this.p.z, .5, t); this.v.set(0, 0, 0); } m.rotation.x += dt * 5; } else { this.p.y = f; m.rotation.set(0, m.rotation.y + dt, 0); } m.position.copy(this.p); sutun(A, this.T ? this.p : V3(this.p.x, this.yer(), this.p.z), .8);
      if (!A.dead && !(this.T && this.tk < 1) && P.pos.distanceTo(this.p) < (this.T ? 2.4 : 1.9)) { this.T = null; this.tut = 1; this.can = A.hp; this.hs = 0; A.audio.ding(1); A.audio.cloth(.7); if (!this.kr) { this.kr = 1; for (const [k, dx, h, o] of [['karga', 16, 8], ['karga', 19, 9], ['karga', -17, 10], ['karga', -14, 8], ['marti', 20, 9, { air: 1 }], ['marti', -22, 10, { air: 1 }]]) { const e = A.spawn([k, { x: P.pos.x + dx, z: P.pos.z + rnd(-9, 9), b: 0, h: P.pos.y + h, sea: 1 }, o]); e.aware = 1; A.inis(e); } A.audio.caw(P.pos, 1.1); } A.ui.tip('tTas'); } }
  }
  hedef() { return this.tut ? this.g : this.p; }
  sil() { this.A.pl.yuk = 0; this.A.scene.remove(this.m); this.A.beam.visible = false; }
}

// Nuri kilidi açarken çantayı kargalardan koru
class Koru {
  constructor(A, st) { this.A = A; this.T = st.t; this.k = 0; this.gt = 0; this.w = 0; this.L = st.dalga; this.p = A.at(st.p); this.m = canta(A); this.m.position.copy(this.p); this.c = this.p.clone(); this.don = 0; this.sy = '0%'; A.scene.add(this.m); { const f = this.nu = A.mey.ven[0], k = V3(); if (f) { this.n0 = [f.u, f.w, f.yaw]; const [u, w] = toL(this.p.x, this.p.z), l = Math.hypot(f.u - u, f.w - w) || 1; this.nk = [u + (f.u - u) / l * .85, w + (f.w - w) / l * .85, Math.atan2(u - f.u, w - f.w)]; this.nt = 0; } } }
  hirsiz() { const A = this.A, a = rnd(0, 6.28), e = A.spawn(['karga', { x: this.p.x + Math.cos(a) * 26, z: this.p.z + Math.sin(a) * 26, b: 0, h: this.p.y + 11, sea: 1 }]), S = this; e.hp = e.max = 24; e.aware = 1; let tut = 0; const eski = e.update.bind(e), ol = e.die.bind(e); A.audio.caw(e.pos, 1.1);
    e.die = d => { if (S.al === e) S.birak(); ol(d); };
    e.update = (dt, t) => { if (!e.alive || e.stun > 0 || S.bitti) { if (S.al === e) S.birak(); eski(dt, t); return; } e.t += dt; e.flash -= dt; const bos = !S.al && !(S.don > 0); let tg, sp; if (S.al === e) { tut += dt; tg = S.p.clone().add(V3(Math.cos(a) * 70, 16, Math.sin(a) * 70)); sp = 5.6; if (e.pos.distanceTo(S.p) > 34) { S.birak(); S.k = Math.max(0, S.k - .2); A.ui.toast('ccal', '', 'red'); e.gone = 1; e.alive = false; return; } } else if (bos) { tg = S.c.clone().add(V3(0, .35, 0)); sp = 11; if (e.pos.distanceTo(tg) < .9) { S.al = e; A.audio.caw(e.pos, 1.3); A.audio.cloth(.6); A.once('ckap', 5, () => A.ui.toast('ckap', '', 'red')); } } else { tg = S.p.clone().add(V3(Math.cos(e.t * .9 + a) * 10, 6, Math.sin(e.t * .9 + a) * 10)); sp = 9; } e.vel.lerp(tg.sub(e.pos).setLength(sp), 1 - Math.exp(-2.6 * dt)); e.pos.addScaledVector(e.vel, dt); e.pos.y = Math.max(e.pos.y, surface(e.pos.x, e.pos.z) + .3); e.c.copy(e.pos); }; }
  birak() { this.al = null; this.don = 1; this.d0 = this.c.clone(); this.A.audio.cloth(.5); }
  up(dt) {
    const A = this.A; if (this.bitti) return; this.nt = Math.min(1, this.nt + dt / 1.4); this.nuri(this.nt * this.nt * (3 - 2 * this.nt)); if (!A.dead) this.gt += dt; while (this.w < this.L.length && this.gt > this.L[this.w][0]) { const [, k, p, o] = this.L[this.w++]; if (k === 'hirsiz') this.hirsiz(); else { const e = A.spawn([k, p, o]); e.aware = 1; A.inis(e); } } if (this.w >= this.L.length && this.gt > (this.ek ??= this.gt + 6)) { this.ek = this.gt + 6; if (A.en.filter(e => e.alive && !e.obj).length < 5) this.hirsiz(); }
    if (this.al) { this.c.copy(this.al.pos).y -= .42; this.m.rotation.z = Math.sin(A.t * 9) * .2; } else if (this.don > 0) { this.don -= dt * 1.5; const u = 1 - clamp(this.don); this.c.copy(this.d0).lerp(this.p, u).y += Math.sin(u * Math.PI) * 1.6; } else { this.c.copy(this.p); this.m.rotation.set(0, 0, 0); if (!A.dead) this.k += dt / this.T; if ((this.tk = (this.tk || 0) - dt) < 0) { this.tk = .55; A.audio.play('tik', .35, { d: this.p }); } }
    this.m.position.copy(this.c); sutun(A, this.al ? this.c : this.p, .9); const y = Math.min(100, this.k * 100 | 0) + '%'; if (y !== this.sy) { this.sy = y; A.ui.goal(A); } if (this.k >= 1) { this.bitti = 1; for (const e of A.en) if (e.alive && !e.obj && !e.boss) { if (e instanceof Karga) { e.home.copy(this.p).add(V3(90, 40, 0)); e.gone = 1; } else if (e instanceof Marti) e.hp = Math.min(e.hp, e.max * .3); } }
  }
  // Nuri çantanın başına çömelir gibi yanaşır, iş bitince tezgâhına döner
  nuri(k) { const f = this.nu; if (!f) return; f.u = lerp(this.n0[0], this.nk[0], k); f.w = lerp(this.n0[1], this.nk[1], k); f.yaw = k > 0 ? this.nk[2] : this.n0[2]; f.y = undefined; }
  hedef() { return this.al ? this.al.c : this.p; }
  sil() { this.nuri(0); this.A.scene.remove(this.m); this.A.beam.visible = false; }
}
// Kule radarı döner: ışın geçerken vapur seninle kule arasında olmalı
export const RZ = V3(.74, 0, -.67);
class Siper {
  constructor(A, st) { this.A = A; this.N = st.n; this.n = 0; this.a = 0; A.vapur(1); A.vap.sp = 8.5; const q = perches.find(p => p.id === 'kizkulesi'); this.k = V3(q.x, q.y + 1, q.z); this.sg = 0; this.w = 1.18; this.sy = '0/' + this.N; const P = A.pl.pos; this.a = Math.atan2(P.x - q.x, P.z - q.z) + .9; this.h = V3(); }
  yer() { const f = this.A.vap, m = f.m.position, c = Math.cos(f.yaw), s = Math.sin(f.yaw), P = this.A.pl.pos, dx = P.x - m.x, dz = P.z - m.z, y = (m.x - this.k.x) * c - (m.z - this.k.z) * s; if (!this.sg || Math.abs(y) > 7) this.sg = Math.sign(y) || 1; const lx = dx * c - dz * s, lz = dx * s + dz * c, z = clamp(lz, -13, 13); this.h.set(m.x + this.sg * 10.5 * c + z * s, 4.2, m.z - this.sg * 10.5 * s + z * c); return this.ic = lx * this.sg > 4.5 && lx * this.sg < 20 && Math.abs(lz) < 28 && P.y < 10; }
  up(dt, t) {
    const A = this.A, P = A.pl.pos, ic = this.yer(); sutun(A, V3(this.h.x, 0, this.h.z), 1.5); A.beam.visible = !ic && yatay(P, this.h) > 9; const o = this.a; this.a += this.w * dt; const p = Math.atan2(P.x - this.k.x, P.z - this.k.z), fark = a => Math.atan2(Math.sin(a - p), Math.cos(a - p)), d = V3(Math.sin(this.a), -.13, Math.cos(this.a)), u = this.k.clone().addScaledVector(d, 190); A.fx.tracer(this.k, u, ic ? [.55, .10, .06] : [1.5, .16, .10], .55, .03); A.fx.tracer(this.k, u, [3, .5, .3], .07, .03);
    if (A.dead) return; if (fark(o) < 0 && fark(o) > -1 && fark(this.a) >= 0) { if (ic) { this.n++; A.audio.ding(this.n % 3); A.ui.toast('gorm', this.sy = this.n + '/' + this.N); if (this.n >= this.N) this.bitti = 1; A.ui.goal(A); } else { A.ui.toast('gord', '', 'red'); A.audio.beep(4, 1.5); A.audio.beep(4, 1.2); for (const s of [-1, 1]) if (A.en.filter(e => e.alive && !e.obj).length < 4) { const e = A.spawn(['dron', { x: P.x + s * 14, z: P.z + 12, b: 0, h: P.y + 9, sea: 1 }]); e.aware = 1; A.inis(e); } } }
  }
  hedef() { return this.h; }
  sil() { this.A.beam.visible = false; if (this.A.vap) this.A.vap.sp = 4.2; }
}
// Lodos: hamleler önce sesiyle ve su izleriyle haber verir, sonra savurur. Kıyıda dalga adayı süpürür
export function lodosUp(A, dt, t) {
  const st = A.st, L = A.lod ||= { n: 3, f: 0, d: 6, s: null }, P = A.pl; if (st?.k === 'yok' && A.ch === 2) { const k = A.left() / 3, q = perches.find(p => p.id === 'kizkulesi'), o = V3(q.x, q.y + 1, q.z); L.ra = (L.ra || 0) + dt * (.5 + .7 * k); const u = o.clone().addScaledVector(V3(Math.sin(L.ra), -.13, Math.cos(L.ra)), 190), f = k * (.8 + .2 * Math.sin(t * 31)); A.fx.tracer(o, u, [1.2 * f, .13 * f, .08 * f], .5, .03); } /* batan her şamandırada ışın zayıflar */ if (!st || !['siper', 'yok', 'oldur'].includes(st.k) || A.dead) { L.f = 0; return; }
  if ((L.n -= dt) < 1.1 && !L.h) { L.h = 1; A.audio.whoosh(.8, .45); }
  if (L.h) { const g = L.n < 0 ? 1 : .35, C = P.pos; for (let i = 0; i < 2; i++) if (Math.random() < g) { const o = C.clone().add(V3(rnd(-13, 13), rnd(-3, 4), rnd(-13, 13))).addScaledVector(RZ, -6); if (o.y > .2) A.fx.tracer(o, o.clone().addScaledVector(RZ, rnd(2, 6)), [.34, .38, .44], .018, .09); } }
  if (L.n < 0) { const k = A.yg?.ic ? .35 : 1; if (P.state === 'fly') (P.push ||= V3()).lerp(V3().copy(RZ).multiplyScalar(12 * k), 1 - Math.exp(-7 * dt)); for (const e of A.en) if (e.alive && !e.obj && !e.boss && !e.gl && (e.air || !(e instanceof Marti)) && !e.vp) e.pos.addScaledVector(RZ, 3 * dt); if (!L.v) { L.v = 1; A.audio.whoosh(1, .32); P.shake = Math.max(P.shake, .25); } if (L.n < -1.3) Object.assign(L, { n: rnd(4, 6), h: 0, v: 0 }); }
  if (!st.dalga) return; const M = P3(0, 0);
  if (L.s == null) { if ((L.d -= dt) < 1.6 && !L.u) { L.u = 1; A.audio.play('sis', .7, { r: 1.2 }); A.ui.toast('dalg', '', 'red'); } if (L.d < 0) { L.s = -36; L.u = 0; L.z = new Set(); A.audio.play('deniz', 1, { r: .8 }); } return; }
  const o = L.s; L.s += 15 * dt; const yan = V3(-RZ.z, 0, RZ.x), on = p => (p.x - M.x) * RZ.x + (p.z - M.z) * RZ.z, h = 3.4 * clamp((34 - Math.abs(L.s)) / 10); for (let i = 0; i < (A.low ? 10 : 26); i++) { const q = V3(M.x, 0, M.z).addScaledVector(RZ, L.s + rnd(-1.6, .6)).addScaledVector(yan, rnd(-27, 27)), y = Math.max(0, surface(q.x, q.z)); if (y > 5) continue; q.y = y + rnd(0, h); A.fx.b.add(q, V3(RZ.x * 9, rnd(1, 4.5), RZ.z * 9), [.70, .73, .70], .8, rnd(.45, 1.1), .8, 7, .4, 1.7); }
  const vur = p => on(p) > o - .5 && on(p) <= L.s + .8; if (!L.z.has(P) && vur(P.pos) && P.pos.y < Math.max(0, surface(P.pos.x, P.pos.z)) + 2.2) { L.z.add(P); if (!P.cover) { A.hurt(16, P.pos.clone().addScaledVector(RZ, -2)); if (P.state === 'perch') P.launch(); P.push = V3().copy(RZ).multiplyScalar(13); P.g.isl = 1; A.audio.play('sicrat', .9, {}); } }
  for (const e of A.en) if (e.alive && !e.obj && !e.air && !e.gl && !L.z.has(e) && vur(e.pos)) { L.z.add(e); e.hit(Math.min(38, e.hp * .4), RZ, 'dalga'); if (e.alive) e.stun = Math.max(e.stun || 0, 1.7); A.fx.feathers(e.c, 4, [.8, .8, .78]); }
  if (L.s > 36) { L.s = null; L.d = 7.5; }
}

// Karga güneş gözlüğünü kapar: meydanda kovala, düşürürsen havada tut
class Kap {
  constructor(A, st) { const P = A.pl; this.A = A; this.m = A.gozl.clone(); A.scene.add(this.m); this.m.visible = false; this.L = st.yol.map(([u, v, y]) => { const p = P1(u, v); return V3(p.x, y, p.z); }); this.i = 0; this.v = V3(); this.s = 0;
    const b = P.fwd().multiplyScalar(-16), e = this.e = A.spawn(['karga', { x: P.pos.x + b.x, z: P.pos.z + b.z, b: 0, h: P.pos.y + 9, sea: 1 }]), S = this; e.hp = e.max = 170; e.aware = 1; e.key = 1; e.t = 0; this.tt = 0; A.audio.caw(e.pos, 1.3);
    const eski = e.update.bind(e), ol = e.die.bind(e); e.die = d => { S.dus(); ol(d); };
    e.update = (dt, t) => { if (!e.alive) { eski(dt, t); return; } e.t += dt; e.flash -= dt; const Q = A.pl.pos, d = e.pos.distanceTo(Q); let tg, sp; if (!S.s) { tg = Q.clone().add(V3(0, .45, 0)); sp = 15 + A.pl.vel.length(); if (d < 1 || e.t > 4) S.kap(); } else { let w = S.L[S.i % S.L.length]; if (Math.hypot(w.x - e.pos.x, w.z - e.pos.z) < 5) w = S.L[++S.i % S.L.length]; const z = Math.sin(e.t * 2.8) * 2.6; tg = V3(w.x + Math.cos(e.t * 2.1) * z, w.y + Math.sin(e.t * 1.9) * 1.3, w.z + z); S.tt += dt; sp = e.stun > 0 ? 5 : d > 32 ? 8 : d < 8 ? 17.5 : 15; if (S.tt > 26) sp *= .72; e.stun -= dt; } e.vel.lerp(tg.sub(e.pos).setLength(sp), 1 - Math.exp(-(S.s ? 2.6 : 9) * dt)); e.pos.addScaledVector(e.vel, dt); e.pos.y = Math.max(e.pos.y, surface(e.pos.x, e.pos.z) + .5); e.c.copy(e.pos); if (S.s === 1 && S.tt > 1.2 && d < 1.25) { A.give(e, 999, A.pl.fwd(), 'gaga'); A.audio.thud(.6); } };
  }
  kap() { const A = this.A; this.s = 1; A.st.o = A.st.o2 || A.st.o; A.ui.goal(A); A.gozl.visible = false; this.m.visible = true; A.yavas(.25, .7); A.audio.play('kumas', .9, { r: 1.3 }); A.audio.caw(this.e.pos, 1.5); A.audio.pain(); A.fx.feathers(A.pc, 7); A.pl.shake = .4; A.ui.toast('gzl', '', 'red'); for (const [x, y, z] of [[9, 7, 4], [-8, 8, 6], [5, 9, -9]]) { const k = A.spawn(['karga', { x: this.e.pos.x + x, z: this.e.pos.z + z, b: 0, h: this.e.pos.y + y, sea: 1 }]); k.aware = 1; } }
  dus() { if (this.s > 1) return; this.s = 2; this.p = this.e.pos.clone(); this.v.copy(this.e.vel).multiplyScalar(.35).setY(5.5); this.A.gozl.visible = false; this.m.visible = true; this.A.yavas(.35, .8); }
  up(dt) {
    const A = this.A, m = this.m, P = A.pl.pos; if (this.bitti || !this.s) return; if (this.s === 1) { m.position.copy(this.e.pos).addScaledVector(this.e.vel, .012).y -= .10; m.rotation.set(Math.sin(A.t * 11) * .3, Math.atan2(this.e.vel.x, this.e.vel.z), Math.sin(A.t * 8) * .5); m.scale.setScalar(2.8); return; }
    const f = Math.max(0, surface(this.p.x, this.p.z)) + .08; if (this.p.y > f) { this.v.y -= 7.5 * dt; this.p.addScaledVector(this.v, dt); m.rotation.x += dt * 7; m.rotation.z += dt * 4; if (this.p.y <= f) { this.p.y = f; this.yer = 1; A.audio.play('tik', .7, { d: this.p }); } } m.position.copy(this.p); if (Math.random() < dt * 12) A.fx.a.add(this.p, V3(rnd(-.4, .4), .6, rnd(-.4, .4)), [2.2, 1.9, 1.1], .8, .05, .6); sutun(A, V3(this.p.x, f, this.p.z), .6);
    if (!A.dead && P.distanceTo(this.p) < 2) { this.bitti = 1; A.gozl.visible = true; m.visible = false; A.audio.ding(3); if (this.yer) A.ui.toast('gzla'); else { A.yavas(.3, .5); A.s.jet += 10; A.ui.toast('gzlh', '+10', 'big'); } }
  }
  hedef() { return this.s > 1 ? this.p : this.e.c; }
  sil() { for (const e of this.A.en) if (e !== this.e && e.alive && e instanceof Karga) this.A.kacir(e); this.A.gozl.visible = true; this.A.scene.remove(this.m); this.A.beam.visible = false; }
}
// Elektrikler gider: bütün meydan kararır, düşman yalnız şimşek çakınca seçilir, arada kızıl gözleri parlar
class Karanlik {
  constructor(A, st) { this.A = A; this.kor = 1; this.k = 1; this.L = st.dalga; this.w = 0; this.gt = 0; this.n = 0; this.N = st.dalga.length; this.E = []; this.n0 = U.uNight.value; this.l0 = U.uLit.value; this.gk0 = A.sky.gk || 1; this.env0 = A.scene.environmentIntensity; this.isik = []; A.scene.traverse(o => { if (o.isPointLight && o !== A.nl) this.isik.push([o, o.intensity]); }); this.amp = A.lamps.map(l => l.g.children.find(o => o.material?.type === 'MeshBasicMaterial')).filter(Boolean); this.sy = '0/' + this.N; this.sm = 1.1; A.audio.zap(); A.audio.boom(.8); A.pl.shake = .5; A.yavas(.35, .6); A.audio.sus = 1; setTimeout(() => { if (A.yg === this) A.audio.sus = 0; }, 2600); }
  guc(k, f) { const A = this.A; U.uNight.value = this.n0 * k; U.uLit.value = this.l0 * k; for (const [o, v] of this.isik) o.intensity = v * k; for (const b of this.amp) b.visible = k > .2; const g = lerp(.66, 1, k) + f * 14; A.sky.gk = this.gk0 * g; A.scene.environmentIntensity = this.env0 * g; }
  up(dt) {
    const A = this.A; this.gt += dt; this.k = this.don ? Math.min(1, this.don += dt * .42) : damp(this.k, 0, 7, dt); let k = this.k; if (this.don && k < .85) k *= Math.sin(this.gt * 47) * Math.sin(this.gt * 13) > -.15 ? 1 : .15; if ((this.sm -= dt) < 0 && !this.don) { this.sm = rnd(1.5, 2.7); this.cf = .5; A.lgF = .32; A.audio.thunder(rnd(.7, 1)); } this.cf = Math.max(0, (this.cf || 0) - dt); this.gor = this.cf > .05; const f = this.cf > 0 ? this.cf * 2 * (Math.sin(this.gt * 60) > -.4 ? 1 : .3) : 0; this.guc(k, f);
    while (this.w < this.N && this.gt > this.L[this.w][0] && this.E.filter(e => e.alive).length < 2) { const [, t, p, o] = this.L[this.w++], e = A.spawn([t, p, o]); e.aware = 1; e.kz = 1; this.E.push(e); A.audio.play('marti', .5, { d: e.pos, e: .8, r: .8 }); }
    for (const e of this.E) if (e.alive && !this.don && Math.sin(this.gt * 1.7 + e.pos.x) > -.55) { const y = e.pos.y + (e.air ? .06 : .36) * (e.sc || 1), a = e.yaw || 0; for (const s of [-1, 1]) A.fx.a.add(V3(e.pos.x + Math.sin(a) * .22 + Math.cos(a) * .035 * s, y, e.pos.z + Math.cos(a) * .22 - Math.sin(a) * .035 * s), V3(), [7, .5, .2], .9, .028, .04); }
    const n = this.E.filter(e => !e.alive).length; if (n !== this.n) { this.n = n; this.sy = n + '/' + this.N; A.ui.goal(A); } if (n >= this.N && !this.don) { this.don = .02; A.audio.zap(); A.ui.toast('isik', '', 'big'); } if (this.don >= 1) this.bitti = 1;
  }
  hedef() { const L = this.E.filter(e => e.alive); return this.gor && L.length ? L[0].c : null; }
  sil() { this.guc(1, 0); this.A.sky.gk = this.gk0; this.A.scene.environmentIntensity = this.env0; this.A.audio.sus = 0; }
}

// Dev tekir burnunun dibinden geçer: kıpırdarsan duyar
class Kipir {
  constructor(A, st) { this.A = A; this.e = A.bossE; this.ev = this.e.home.clone(); A.eb = []; for (const e of A.en) if (e !== this.e && !e.obj && !e.boss) A.kacir(e); const s = this.s = A.pl.pos.clone(), c = this.ev.clone().sub(s).setY(0).normalize(), T = [[17, 8], [8, 4.4], [1.6, 3.1], [-7, 4.6], [-10, 12]], ac = p => { const y = A.gy(p.x, p.z, s.y + 2.5); return y != null && surface(p.x, p.z) < y + 1.2; }; // yol binalardan geçmez: oyuncunun çevresinde açık olan yönü arar
    let en = -1; for (let i = 0; i < 24 && en < 9; i++) for (const m of [1, -1]) { const a = (i & 1 ? -1 : 1) * Math.ceil(i / 2) * .27, C = c.clone().applyAxisAngle(V3(0, 1, 0), a), t = V3(-C.z, 0, C.x), L = T.map(([u, v]) => s.clone().addScaledVector(t, u * m).addScaledVector(C, v)); let n = 0; L.forEach((p, k) => { if (ac(p)) n++; if (k && ac(p.clone().lerp(L[k - 1], .5))) n++; }); if (n > en) { en = n; this.L = L; } if (n === 9) break; }
    if (en < 9) { const L = this.L; while (L.length > 2 && !ac(L.at(-1))) L.pop(); } this.ses = 0; this.ar = 0; this.bas(); this.e.gezi = (dt, t) => this.yuru(dt, t); this.sy = ''; this.kl = 0; }
  bas() { const e = this.e, p = this.L[0], y = this.A.gy(p.x, p.z, this.s.y + 2.5) ?? this.s.y; this.i = 1; this.d = 0; e.pos.set(p.x, y, p.z); e.gy = y; e.sp = 0; e.st = 'pus'; e.aware = 0; e.yaw = Math.atan2(this.L[1].x - p.x, this.L[1].z - p.z); }
  yuru(dt, t) {
    const e = this.e, A = this.A, P = A.pl.pos; e.aware = 0; if (this.d > 0) { this.d -= dt; e.sp = damp(e.sp, 0, 5, dt); const a = Math.atan2(P.x - e.pos.x, P.z - e.pos.z); e.yaw += Math.atan2(Math.sin(a - e.yaw), Math.cos(a - e.yaw)) * Math.min(1, dt * 2.4); e.cr = damp(e.cr, .95, 3, dt); if (Math.random() < dt * 9) A.fx.b.add(e.pos.clone().add(V3(Math.sin(e.yaw) * 1.75, 1.15, Math.cos(e.yaw) * 1.75)), V3(Math.sin(e.yaw) * .8, .1, Math.cos(e.yaw) * .8), [.5, .55, .6], .16, .05, .9, -.1, 1, .35); }
    else { const w = this.L[this.i]; if (w) { const dx = w.x - e.pos.x, dz = w.z - e.pos.z, l = Math.hypot(dx, dz), a = Math.atan2(dx, dz); e.yaw += clamp(Math.atan2(Math.sin(a - e.yaw), Math.cos(a - e.yaw)), -2.2 * dt, 2.2 * dt); e.sp = damp(e.sp, 2.5, 3, dt); e.cr = damp(e.cr, .45, 3, dt); if (l < .9) { this.i++; if (this.i === 3) { this.d = 3.4; A.audio.hiss(e.pos, .5); } } } else this.bitti = 1; }
    e.pos.x += Math.sin(e.yaw) * e.sp * dt; e.pos.z += Math.cos(e.yaw) * e.sp * dt; const y = A.gy(e.pos.x, e.pos.z, e.pos.y + 1.6); if (y != null) e.gy = y; e.pos.y = damp(e.pos.y, e.gy, 9, dt); e.poz(dt, t); if (e.sp > .5 && (this.ad = (this.ad || 0) - dt * e.sp) < 0) { this.ad = 1.5; const v = clamp(1 - e.pos.distanceTo(P) / 18); A.audio.thud(v * .35); A.pl.shake = Math.max(A.pl.shake, v * .22); }
  }
  up(dt) {
    const A = this.A, P = A.pl, d = this.e.pos.distanceTo(P.pos), yk = clamp(1.25 - d / 16); if (this.bitti || A.dead) return; let s = -.30; if (P.state !== 'perch') s = 1.5; else if (P.gs > .22) s = .55 + P.gs * .7; if (P.shootT > 0) s = 3; this.ses = clamp(this.ses + s * (s > 0 ? yk : 1) * dt); if ((this.kl -= dt) < 0 && yk > .1) { this.kl = lerp(1.05, .5, clamp(yk)); A.audio.play('kalp', .25 + yk * .5, { j: 0 }); }
    const y = this.ses < .12 ? '' : '%' + (this.ses * 100 | 0); if (y !== this.sy) { this.sy = y; A.ui.goal(A); } if (this.ses >= 1) { this.ses = 0; this.ar++; A.ui.toast('duydu', '', 'red'); A.audio.hiss(this.e.pos, 1.5); A.audio.play('kedi', 1, { r: .6 }); A.hurt(20, this.e.pos, 1); A.fx.feathers(A.pc, 14); if (this.ar > 1) this.bitti = 1; else this.bas(); }
  }
  hedef() { return null; }
  sil() { const e = this.e; if (e) { if (surface(e.pos.x, e.pos.z) > e.pos.y + 1.2) { e.pos.copy(e.home); e.gy = e.home.y; } e.gezi = null; e.aware = 1; e.st = 'pus'; e.tm = 2.2; } }
}
export const TUR = { rota: Rota, simsek: Simsek, tasi: Tasi, koru: Koru, siper: Siper, kap: Kap, karanlik: Karanlik, kipir: Kipir };

// Demir Kanat'ın takip ve dalış uçuşu
export function demirAv(e, dt, t, P) {
  const A = e.A, d = e.pos.distanceTo(P); let tg, hiz, iv = 1.6;
  if (e.av === 1) { const v = A.pl.vel, k = Math.max(6, v.length()), al = P.y < 4.5 && sdf(P.x, P.z) < 0; tg = P.clone().addScaledVector(v, -15 / k).add(V3(0, 6, 0)); hiz = d > 40 ? 34 : d > 22 ? 24 : 15; if (al) { if ((e.sr || 0) & 1) e.sr++; if (e.tr > 0) e.tr = Math.min(e.tr, .25); A.once('algz', 14, () => A.ui.toast('alcak')); } }
  else { const S = e.simsek, B = S?.p || P; if (e.dl > 0) { e.dl -= dt; tg = e.dh.clone(); hiz = 33; iv = 4.5; if (S && e.pos.distanceTo(B) < 9.5) { S.carp(); return true; } if (d < 2.6 && !A.pl.dg && !(e.vr > A.t)) { e.vr = A.t + 1.2; A.hurt(24, e.pos, 1); } if (e.pos.distanceTo(e.dh) < 3.5) e.dl = 0; if (e.dl <= 0) e.dk = 2.6; }
    else { e.a += dt * .45; tg = P.clone().add(V3(Math.cos(e.a) * 24, 5, Math.sin(e.a) * 24)); hiz = 17; if (!A.dead && (e.dk -= dt) < 0 && d < 40) { if (!e.uy) { e.uy = 1.15; A.audio.beep(d, 1.6); A.audio.beep(d, 1.2); } }
      if (e.uy > 0) { e.uy -= dt; hiz = 2; A.fx.tracer(e.pos, P, [3, .3, .15], .05, .035); if (e.uy <= 0) { e.uy = 0; const y = P.clone().sub(e.pos).normalize(); e.dh = P.clone().addScaledVector(y, 13); e.dh.y = Math.max(e.dh.y, 3); e.dl = 1.7; A.audio.whoosh(1, .5); } } } }
  const f = Math.max(3, surface(tg.x, tg.z) * (e.dl > 0 ? 0 : 1) + 3); tg.y = clamp(tg.y, f, 60); e.vel.lerp(tg.sub(e.pos).clampLength(0, hiz), 1 - Math.exp(-iv * dt)); e.pos.addScaledVector(e.vel, dt); e.pos.y = Math.max(e.pos.y, 2.5); return e.av === 2;
}

// Görev açılışı: kısa, geçilebilen kamera yolu. c: kamera noktaları, b: bakış noktaları
const n = (f, a, b, y) => { const q = f(a, b); return V3(q.x, y, q.z); };
const AC = {
  m2: { c: [n(P1, 26, 33, 21), n(P1, 4, 27, 16)], b: [n(P1, 12, 20, 13), n(P1, -6, 6, 13)] },
  m3: { c: [n(P1, -34, 40, 30), n(P1, -20, 52, 27.5)], b: [n(P1, -9.5, 69, 24), n(P1, -9.5, 69, 24)] },
  m4: { c: [n(P1, 6, 18, 7), n(P1, -6, 19.5, 4)], b: [n(P1, -16, 20, 3), n(P1, -15, 21.5, 2.6)] },
  m5: { c: [n(P2, 22, 34, 78), n(P2, 14, 26, 49)], b: [n(P2, -4, 2, 62), n(P2, 0, 4, 38)] },
  n6: { c: [n(P2, 13, 17, 40.5), n(P2, 6, 12, 39.2)], b: [n(P2, -14, 2, 41), n(P2, -14, 10, 39)] },
  m6: { c: [n(P2, -30, 60, 74), n(P2, -10, 44, 66)], b: [n(P2, 10, -10, 50), n(P2, 19, 40, 57)] },
  m7: { c: [V3(1752, 5, -104), V3(1738, 3.4, -84)], b: [V3(1650, 12, -66), V3(1600, 14, -66)] },
  m8: { c: [n(P3, 46, 30, 7), n(P3, 36, 13, 17)], b: [n(P3, 4, 0, 14), n(P3, 6, 0, 28)] }
};
export const AC_SURE = 3.6;
export function acilis(A) { const q = AC[A.M.v]; if (!q || A.L_yaris) return false; A.cine = { t: 0, d: AC_SURE, ac: q }; A.kalk(q.c[0]); return true; }
export function acKamera(c, cam) { const u = clamp(c.t / c.d), k = u * u * (3 - 2 * u), a = c.ac; cam.position.lerpVectors(a.c[0], a.c[1], k); const b = a.b[0].clone().lerp(a.b[1], k); cam.up.set(0, 1, 0); cam.lookAt(b); const f = lerp(46, 40, k); if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); } }
