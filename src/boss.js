// Jonathan'a giden yoldaki bosslar: Karga Kraliçe, Tekir Paşa, Demir Kanat, Poyraz
import { demirAv } from './gorev.js';
import * as THREE from 'three';
import { Dusman, Patron, Karga, Dron, Kedi, Nesne } from './dusman.js';
import { V3, cast, see, covers } from './dunya.js';
import { surface, sdf } from './geo.js';
import { clamp, damp, lerp, wrapPi } from './util.js';
const rnd = (a, b) => a + Math.random() * (b - a);
let IS; const isik = () => { if (IS) return IS; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return IS = new THREE.CanvasTexture(c); };

// ---------- Karga Kraliçe: sürüsü kalkandır. Sürü dağılınca açık verir ----------
export class Kralice extends Patron {
  constructor(A, p, o) { super(A, p, { ...o, boss: 'kralice', air: 1 }); this.or = 13; this.cd = 3; this.dl = 0; this.acik = 0; this.weak = { gaga: 1.5, lazer: .8 }; this.r = .85; this.kn_ = A.low ? 8 : 11; }
  suru() { return this.A.en.filter(e => e.kr === this && e.alive); }
  cagir() { this.dl++; this.acik = 0; for (let i = 0; i < this.kn_; i++) { const a = i / this.kn_ * 6.283, e = this.A.spawn(['karga', { x: this.pos.x + Math.cos(a) * 12, z: this.pos.z + Math.sin(a) * 12, b: 0, h: 0, sea: 1 }]); e.pos.y = this.pos.y + rnd(2, 8); e.c.copy(e.pos); e.kr = this; e.ki = i; e.aware = 1; e.hp = e.max = 14; e.drop = .12; } this.A.audio.caw(this.pos, .6); this.A.audio.caw(null, .8); this.A.pl.shake = Math.max(this.A.pl.shake, .4); }
  get kalkan() { return this.acik <= 0 && this.n_ > 2; }
  zirh() { if (!this.kalkan) return 1; if (Math.random() < .5) this.A.fx.spark(this.c, 3, [.5, .5, 1.6]); this.A.once('kr', 9, () => this.A.ui.toast('krk')); return .1; }
  update(dt, t) { if (this.alive && this.aware) { if (!this.dl) this.cagir(); this.n_ = this.suru().length; } super.update(dt, t); }
  shot() { }
  special(dt, t) {
    const A = this.A; if (this.acik > 0) { this.acik -= dt; if (Math.random() < dt * 9) A.fx.feathers(this.c, 1, [.06, .06, .08]); if (this.acik <= 0) this.cagir(); return; }
    if (this.n_ <= 2) { this.acik = 9.5; this.cd = 2.6; this.stun = 1.6; this.g.play('call', 1); A.audio.caw(this.pos, .45); A.ui.toast('kra', '', 'big'); A.yavas(.35, .6); for (const e of this.suru()) e.kr = null; return; }
    if (this.dash) return super.special(dt, t); this.cd -= dt; if (this.cd > 0) return; const L = this.suru().filter(e => e.st === 0), d = this.dist(); if (d > 46) { this.cd = 1; return; }
    if (this.dl > 1 && Math.random() < .35) { this.dash = { w: 1.0, t: 2.5, to: V3() }; A.audio.caw(this.pos, .5); this.cd = 4; return; } // mızrak: birkaç karga birden dalar
    const n = Math.min(3 + this.dl, 5, L.length - 1); for (let i = 0; i < n; i++) { L[i].st = 1; L[i].tm = 2.2; } A.audio.caw(this.pos, .75); this.cd = rnd(3.2, 4.4) - Math.min(1, this.dl * .3);
  }
  fly(dt, t, d) { if (this.dash) return; const k = this.acik > 0; this.orbit(dt, this.A.pl.pos, k ? 8 : 14, k ? 2.2 : 5.5, k ? 7 : 11); }
}

// ---------- Tekir Paşa: tek gözlü dev kedi. Kurşun az işler, trafoya çekilince çarpılır ----------
export class Tekir extends Kedi {
  constructor(A, p, o) {
    super(A, { ...p, x: p.x, y: p.y, z: p.z, pasa: 1 }); Object.assign(this, { boss: 'tekir', name: o.name, alt: o.alt, hp: o.hp, max: o.hp, r: 1.3, sc: 4.2, drop: 0, kn: 0, st: 'pus', tm: 2.2, a: 0, god: 0, cr: 0, jy: 0 }); this.S = 5.6; this.o.scale.setScalar(this.S); this.weak = {};
    // göz bandı, tasma ve nişan: iskelete takılı
    const gv = this.gv, bas = gv.R.bas, boy = gv.R.boy, der = new THREE.MeshStandardMaterial({ color: 0x0b0a0b, roughness: .55 }), kr = new THREE.MeshStandardMaterial({ color: 0x5e1014, roughness: .5 }), al = new THREE.MeshStandardMaterial({ color: 0xc98f2c, metalness: .85, roughness: .28 }), ek = (k, g, m, x, y, z, R) => { const q = new THREE.Mesh(g, m); q.position.set(x - R.x, y - R.y, z - R.z); q.castShadow = true; k.add(q); return q; };
    const bn = ek(gv.B.bas, new THREE.SphereGeometry(.0175, 22, 14).scale(1.14, .92, .36), der, -.0236, .3250, .2262, bas); bn.rotation.set(-.12, -.42, .12, 'YXZ'); const ip = ek(gv.B.bas, new THREE.TorusGeometry(1, .030, 6, 48).scale(.0560, .0500, .05), der, 0, .3315, .1905, bas); ip.rotation.set(-1.02, .0, -.20); gv.goz[1].visible = false;
    const ts = ek(gv.B.boy, new THREE.TorusGeometry(1, .075, 8, 44).scale(.0605, .0585, .075), kr, 0, .2815, .1260, boy); ts.rotation.x = .72 + Math.PI / 2 - 1.57; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, s = new THREE.Mesh(new THREE.ConeGeometry(.055, .16, 8).rotateZ(-Math.PI / 2).translate(1.1, 0, 0), al); s.scale.set(.0605, .0585, .075); s.rotation.z = a; s.scale.set(.060, .060, .060); ts.add(s); }
    const ma = ek(gv.B.boy, new THREE.CylinderGeometry(.0125, .0125, .0028, 24).rotateX(Math.PI / 2), al, 0, .2320, .1700, boy); ma.rotation.x = .25; const ay = new THREE.Mesh(new THREE.TorusGeometry(.0062, .0013, 6, 18, 4.4).rotateZ(.95).translate(0, 0, .0018), kr); ma.add(ay);
    this.gz = new THREE.Object3D(); gv.goz[0].add(this.gz); this.gz.position.z = .012; const ho = new THREE.Sprite(new THREE.SpriteMaterial({ map: isik(), color: new THREE.Color(1.5, .75, .12), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 })); ho.scale.setScalar(.05); this.gz.add(ho); this.ho = ho;
  }
  zirh(w) { if (this.carp > 0) return 1.5; this.A.once('tk', 12, () => this.A.ui.toast('tek')); return w === 'gaga' ? .5 : .16; }
  update(dt, t) {
    if (this.gezi && this.alive) { this.t += dt; this.c.copy(this.pos).y += 1.6; this.gezi(dt, t); return; }
    this.t += dt; this.flash -= dt; if (this.god > 0) this.god -= dt; const A = this.A, P = A.pc, o = this.o; this.c.copy(this.pos).y += 1.6 + this.jy; if (!this.alive) { this.tm -= dt; this.cr = damp(this.cr, 1, 3, dt); this.yat = damp(this.yat || 0, 1.45, 4, dt); this.poz(dt, t); return; }
    const dx = P.x - this.pos.x, dz = P.z - this.pos.z, d = Math.hypot(dx, dz), Y = Math.atan2(dx, dz), don = k => { this.yaw += clamp(wrapPi(Y - this.yaw), -k * dt, k * dt); }; this.tm -= dt; let w = 0; if (A.dead) { this.st = 'pus'; this.tm = 2; }
    if (this.carp > 0) { this.carp -= dt; this.sp = 0; this.cr = damp(this.cr, 1, 8, dt); if (Math.random() < .4) A.fx.spark(this.c.clone().add(V3(rnd(-1, 1), rnd(-.6, .8), rnd(-1, 1))), 2, [.6, 2, 4.5]); if (this.carp <= 0) { this.st = 'pus'; this.tm = 2.4; A.audio.hiss(this.pos, 1.5); } this.poz(dt, t); return; }
    if (this.st === 'pus') { // çevrede sinsice dolanır
      this.aware = 1; this.a += dt * .55; const C = this.home, R = 9.5, gx = C.x + Math.cos(this.a) * R, gz = C.z + Math.sin(this.a) * R * .7; this.yaw += clamp(wrapPi(Math.atan2(gx - this.pos.x, gz - this.pos.z) - this.yaw), -4 * dt, 4 * dt); w = Math.min(5, Math.hypot(gx - this.pos.x, gz - this.pos.z) * 1.6); this.cr = damp(this.cr, .35, 5, dt); if (this.tm < 0) { this.st = 'nisan'; this.tm = this.hp < this.max * .45 ? .62 : .95; A.audio.hiss(this.pos, 1.3); } }
    else if (this.st === 'nisan') { don(7); this.cr = damp(this.cr, 1, 10, dt); if (this.tm > .25) this.hd = P.clone().addScaledVector(A.pl.vel, .35); if (this.hd) { A.fx.tracer(this.gz.getWorldPosition(V3()), this.hd, [3, 1.5, .2], .025, .03); } if (this.tm < 0) this.zipla(); }
    else if (this.st === 'atla') { this.jt += dt; const u = clamp(this.jt / this.jT), q = this.j0; this.pos.x = lerp(q.x, this.j1.x, u); this.pos.z = lerp(q.z, this.j1.z, u); const y = lerp(q.y, this.j1.y, u) + this.jh * 4 * u * (1 - u); this.jy = 0; this.pos.y = y; this.cr = damp(this.cr, 0, 12, dt); this.eg = lerp(-.7, .6, u); if (!this.vur && this.c.distanceTo(P) < 1.9 && !A.pl.dg) { this.vur = 1; A.hurt(21, this.pos, 1); A.fx.feathers(P, 14); A.audio.thud(1); } if (u >= 1) this.in(); }
    else if (this.st === 'din') { this.eg = damp(this.eg || 0, 0, 8, dt); don(3); this.cr = damp(this.cr, .3, 4, dt); if (d < 2.6 && P.y - this.pos.y < 2.4 && (this.pc_ = (this.pc_ || 0) - dt) < 0) { this.pc_ = 1; A.hurt(16, this.pos, 1); A.audio.hiss(this.pos); } if (this.tm < 0) { this.n = (this.n || 0) + 1; if (this.n % (this.hp < this.max * .45 ? 3 : 2)) { this.st = 'nisan'; this.tm = .7; } else { this.st = 'pus'; this.tm = rnd(1.4, 2.6); } } }
    if (this.st !== 'atla') { this.sp = damp(this.sp, w, 6, dt); const x = this.pos.x + Math.sin(this.yaw) * this.sp * dt, z = this.pos.z + Math.cos(this.yaw) * this.sp * dt, y = A.gy(x, z, this.pos.y + 1.4); if (y != null && Math.abs(y - this.pos.y) < 1.6 && sdf(x, z) > 0 && surface(x, z) < this.pos.y + 4) { this.pos.x = x; this.pos.z = z; this.gy = y; } else { this.yaw += dt * 3; this.a += dt * .6; } this.pos.y = damp(this.pos.y, this.gy, 9, dt); } this.poz(dt, t);
  }
  zipla() { const A = this.A, h = this.hd, C = this.home, dx = h.x - C.x, dz = h.z - C.z, l = Math.hypot(dx, dz), k = Math.min(1, 17 / (l || 1)); let x = C.x + dx * k, z = C.z + dz * k, y = A.gy(x, z, C.y + 2.5); if (y == null || y > C.y + 3 || surface(x, z) > C.y + 5) { for (let i = 1; i < 9; i++) { const q = i / 9, X = lerp(x, this.pos.x, q), Z = lerp(z, this.pos.z, q), g = A.gy(X, Z, C.y + 2.5); if (g != null && g < C.y + 3 && surface(X, Z) < C.y + 5) { x = X; z = Z; y = g; break; } } y ??= this.pos.y; } this.j0 = this.pos.clone(); this.j1 = V3(x, y, z); this.jh = clamp(h.y - y - .6, 1.6, 13); this.jT = .62 + this.jh * .028; this.jt = 0; this.vur = 0; this.st = 'atla'; this.yaw = Math.atan2(x - this.pos.x, z - this.pos.z); this.sp = 0; A.audio.whoosh(.8, .6); A.audio.play('kedi', .8, { d: this.pos, r: .62 }); }
  in() { const A = this.A; this.pos.copy(this.j1); this.gy = this.pos.y; this.st = 'din'; this.tm = rnd(.9, 1.4); A.fx.smoke(this.pos, 1.6); A.audio.thud(1); A.pl.shake = Math.max(A.pl.shake, clamp(1 - A.pc.distanceTo(this.pos) / 16)); if (A.pc.distanceTo(this.pos) < 2.7 && !this.vur) A.hurt(11, this.pos, 1); for (const e of A.en) if (e.k === 'trafo' && e.alive && e.pos.distanceTo(this.pos) < 3.7) { e.patla(); this.carpil(); break; } }
  carpil() { const A = this.A; this.carp = 5.2; this.st = 'din'; A.yavas(.3, .7); A.audio.zap(); A.audio.boom(.8, this.pos); A.audio.play('kedi', 1, { r: .8 }); A.fx.boom(this.c, 3); this.hp -= this.max * .06; A.ui.toast('tec', '', 'big'); if (this.hp <= 0) { this.hp = 1; } }
  poz(dt, t) {
    const o = this.o, at = this.st === 'atla' && this.alive, P = this.A.pc, cp = this.carp > 0, tt = cp ? Math.sin(t * 60) * .03 : 0, n = this.st === 'nisan', d = Math.hypot(P.x - this.pos.x, P.z - this.pos.z);
    this.gv.poz(dt, { sp: this.sp, cr: this.alive && !at ? clamp(this.cr) : 0, hava: at ? 1 : 0, u: at ? clamp(this.jt / this.jT) : 0, his: cp || at || this.st === 'din' && this.tm > .5 ? 1 : n ? .35 : 0, kisik: n ? 1 : .35, bak: this.alive && !cp ? wrapPi(Math.atan2(P.x - this.pos.x, P.z - this.pos.z) - this.yaw) : 0, bakY: this.alive && !cp ? -clamp(Math.atan2(P.y - this.pos.y - 1.6, d), -.3, .85) : 0, olu: this.alive ? 0 : 1 });
    o.position.set(this.pos.x, this.pos.y + (this.yat || 0) * .22, this.pos.z); o.rotation.set(at ? (this.eg || 0) * .8 : 0, this.yaw + tt, (this.yat || 0) + tt, 'YXZ'); const e = this.ew = damp(this.ew || 0, n ? 1 : this.alive ? .22 : 0, 9, dt); this.ho.material.opacity = e * .9; this.ho.scale.setScalar(.03 + e * .07); this.gv.gm.emissiveIntensity += e * 1.6;
  }
  die() { this.dt = this.t; this.tm = 0; const A = this.A; A.audio.play('kedi', 1, { r: .55, e: .5 }); this.pos.y = this.gy; }
}
export class Trafo extends Nesne {
  constructor(A, p) { super(A, p, 'trafo'); this.c.y = this.pos.y + .8; this.r = .75; this.pas = 1; }
  hit() { const T = this.A.en.find(e => e instanceof Tekir && e.alive); if (!T || this.kp > 0) return false; if (T.pos.distanceTo(this.pos) < 4.2 && T.st !== 'atla' && !(T.carp > 0)) { this.patla(); T.carpil(); return true; } return false; }
  patla() { this.kp = 11; this.A.fx.boom(this.c, 3.4); this.o.visible = true; }
  update(dt, t) { if (this.kp > 0) { this.kp -= dt; if (Math.random() < dt * 8) this.A.fx.b.add(this.c, V3(0, .9, 0), [.1, .1, .1], .7, .4, 1.4, 0, .6, .8); return; } if (Math.random() < dt * 5) this.A.fx.spark(this.pos.clone().add(V3(rnd(-.3, .3), 1.42, 0)), 2, [.6, 2.2, 4.6]); }
}

// ---------- Demir Kanat: önce dört pervane, sonra çekirdek ----------
class Pervane extends Dusman {
  hit(d, dir, w) { return this.D.av ? (this.A.once('dkv', 9, () => this.A.ui.toast('dkv')), false) : super.hit(d, dir, w); }
  constructor(A, D, x, z) { super(A, 0, 0, 0, 165, .95); this.D = D; this.l = V3(x, .09, z); this.obj = 1; this.prv = 1; this.drop = 0; this.k = 'pervane'; this.aware = 1; }
  update(dt) { this.flash -= dt; this.pos.copy(this.l).multiplyScalar(this.D.S).applyEuler(this.D.o.rotation).add(this.D.pos); this.c.copy(this.pos); }
  die() { this.gone = 1; const A = this.A; A.fx.boom(this.c, 3); A.audio.boom(.8, this.pos); A.yavas(.3, .45); this.D.kop(this); }
}
export class Demir extends Dron {
  buyukMu() { return 1; }
  constructor(A, p, o) { super(A, p); Object.assign(this, { boss: 'demir', name: o.name, alt: o.alt, hp: o.hp, max: o.hp, r: 1.5, sc: 4, S: 4.6, drop: 0, kn: 0, cd: 4, god: 0, weak: { lazer: 1.6, gaga: .6 } }); this.o.scale.setScalar(this.S); this.pv = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z], i) => { const e = new Pervane(A, this, x * .40, z * .40); e.i = i; A.en.push(e); return e; }); this.eg = V3(); }
  zirh() { if (this.av) return 0; const n = this.pv.filter(e => e.alive).length; if (!n) return 1; this.A.once('dk', 10, () => this.A.ui.toast('dmr')); return .06; }
  kop(e) { this.rt[e.i].visible = false; this.sars = 1.4; this.vel.y -= 5; const n = this.pv.filter(q => q.alive).length; this.A.ui.toast(n ? 'dmp' : 'dmc', n ? 4 - n + '/4' : '', n ? '' : 'big'); if (!n) { this.cd = 3; this.A.audio.sting(); } }
  update(dt, t) {
    this.t += dt; this.flash -= dt; if (this.god > 0) this.god -= dt; const A = this.A, P = A.pc, n = this.pv.filter(e => e.alive).length, d = this.pos.distanceTo(P); this.rt.forEach((r, i) => r.rotation.y = t * 40 * (i % 3 ? 1 : -1)); this.c.copy(this.pos);
    if (!this.alive) { this.vel.y -= 7 * dt; this.pos.addScaledVector(this.vel, dt); this.o.rotation.x += dt * 1.6; this.o.rotation.z += dt * 2.3; this.o.position.copy(this.pos); if (Math.random() < .7) A.fx.b.add(this.pos, V3(rnd(-1, 1), 1, rnd(-1, 1)), [.12, .12, .12], .8, 1.2, 1.6, 0, .6, 1.6); if (Math.random() < dt * 5) { A.fx.boom(this.pos.clone().add(V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1))), 3); A.audio.boom(.6, this.pos); } if (this.pos.y < surface(this.pos.x, this.pos.z) + .4) { A.fx.boom(this.pos, 8); A.audio.boom(1); A.game.parts.splash(this.pos.x, this.pos.z, 2.4, t); A.pl.shake = 1; this.gone = 1; } return; }
    this.aware = 1; this.sars = Math.max(0, (this.sars || 0) - dt); if (n < 4 && Math.random() < (5 - n) * dt * 5) A.fx.b.add(this.pos, V3(0, 1, 0), [.16, .16, .16], .7, .8, 1.4, 0, .6, 1.3); this.a += dt * (n ? .30 : .5); this.stun = 0; const av = this.av && demirAv(this, dt, t, P); if (!this.av) {
    const R = n ? 21 : 15, tg = P.clone().add(V3(Math.cos(this.a) * R, 6 + Math.sin(this.t * .6) * 2.5 - (n ? 0 : 2.5), Math.sin(this.a) * R)), f = Math.max(5, surface(tg.x, tg.z) + 4); tg.y = clamp(tg.y, f, 44); this.vel.lerp(tg.sub(this.pos).clampLength(0, n ? 13 : 17), 1 - Math.exp(-1.1 * dt)); this.pos.addScaledVector(this.vel, dt); if (this.pos.y < f - 1) this.pos.y = f - 1; } this.c.copy(this.pos);
    this.yaw += wrapPi(Math.atan2(P.x - this.pos.x, P.z - this.pos.z) - this.yaw) * Math.min(1, dt * 3); const sh = this.sars * Math.sin(t * 23) * .18; let ex = 0, ez = 0; for (const e of this.pv) if (!e.alive) { ex += e.l.z; ez -= e.l.x; } this.eg.x = damp(this.eg.x, ex * .5, 3, dt); this.eg.z = damp(this.eg.z, ez * .5, 3, dt); this.o.position.copy(this.pos); this.o.rotation.set(clamp(this.vel.length() * .015, 0, .2) + this.eg.x + sh, this.yaw, this.eg.z + sh, 'YXZ'); this.ey.scale.setScalar(this.tr > 0 || this.uy > 0 ? 1.8 + Math.sin(t * 40) * .5 : 1); if (A.dead || av) return;
    // tarama ışını: çizgi önce ince, sonra yakar
    const oz = this.pos.clone().add(V3(Math.sin(this.yaw) * 1.3, -.4, Math.cos(this.yaw) * 1.3)); if (this.tr > 0) { this.tr -= dt; const on = this.tr < 2.2; if (this.tr > 2.45) this.ta = P.clone(); else this.ta.lerp(P, 1 - Math.exp(-(n ? 1.15 : 1.6) * dt)); const v = this.ta.clone().sub(oz).normalize(), L = cast(oz, v, 80).k, e = oz.clone().addScaledVector(v, L); A.fx.tracer(oz, e, on ? [7, 1, .5] : [2, .15, .1], on ? .11 : .02, .035); if (on) { if (Math.random() < .5) A.fx.spark(e, 3, [5, 1, .4]); if (e.y < .4 && sdf(e.x, e.z) < 0 && Math.random() < .3) A.game.parts.splash(e.x, e.z, .3, t); const w = P.clone().sub(oz), k = w.dot(v); if (k > 0 && k < L + .5 && w.addScaledVector(v, -k).length() < .55 && !A.pl.dg && (this.ht = (this.ht || 0) - dt) < 0) { this.ht = .3; A.hurt(9, this.pos); } if ((this.ls_ = (this.ls_ || 0) - dt) < 0) { this.ls_ = .34; A.audio.laser(this.pos); } } if (this.tr <= 0) this.cd = rnd(1.6, 2.6); return; }
    if (this.rk > 0 && (this.rt_ -= dt) < 0) { this.rk--; this.rt_ = .42; A.rocketE(this.pos.clone().add(V3(rnd(-1, 1), -.6, rnd(-1, 1))), this); }
    if ((this.cd -= dt) > 0 || d > 60) return; this.sr = (this.sr || 0) + 1; if (this.sr % 2) { this.rk = n ? 2 : 3; this.rt_ = 0; this.cd = rnd(3.4, 4.6); A.audio.beep(d, .8); } else if (this.sees()) { this.tr = 3.1; this.ta = P.clone(); A.audio.beep(d, 1.5); } else this.cd = .6;
    if (!n && this.hp < this.max * .5 && !this.yd) { this.yd = 1; for (const s of [-1, 1]) A.spawn(['dron', { x: this.pos.x + s * 6, z: this.pos.z, b: 0, h: this.pos.y + 2, sea: 1 }]).aware = 1; }
  }
  die() { this.vel.y = 1; this.A.yavas(.25, 1.2); this.A.fx.boom(this.pos, 6); this.A.audio.boom(1); }
}

// ---------- Poyraz: aynı ustanın öteki çırağı. Senin hareketlerinle dövüşür ----------
export class Poyraz extends Patron {
  constructor(A, p, o) { super(A, p, { ...o, boss: 'poyraz', air: 1, w: 'kanat' }); this.or = 11; this.kc = 1; this.cd = 3; this.weak = { gaga: 1.3, lazer: .9, palamut: .7 }; this.r = .55; }
  zirh() { return this.tk > 0 ? 0 : 1; }
  update(dt, t) {
    const A = this.A; if (this.alive && this.aware) { this.kc -= dt; if (this.tk > 0) { this.tk -= dt; this.pos.addScaledVector(this.ty, 15 * dt); this.o_r = (1 - Math.max(0, this.tk) / .42) * 6.283 * this.ts; } else this.o_r = 0; if (this.kc <= 0 && !(this.stun > 0) && !this.dash && A.aimE === this && A.inp.fire) { this.kc = rnd(1.5, 2.6) * (this.hp < this.max * .5 ? .7 : 1); this.tk = .42; this.ts = Math.random() < .5 ? 1 : -1; const v = A.pc.clone().sub(this.pos).setY(0).normalize(); this.ty = V3(-v.z * this.ts, rnd(-.1, .35), v.x * this.ts); A.audio.whoosh(.5, 1.2); } }
    super.update(dt, t); if (this.alive && this.o_r) this.o.rotation.z += this.o_r; if (this.alive && this.ph === 0 && this.hp < this.max * .5) { this.ph = 1; this.god = 1.2; this.or = 9; this.burst = 8; A.audio.cry(.5, 3, 1.1, this.pos); A.fx.feathers(this.c, 16, [.8, .74, .64]); A.konus('py2'); }
  }
  special(dt, t) {
    const A = this.A, d = this.dist(); if (this.dash) return super.special(dt, t); this.cd -= dt; if (this.stun > 0 || this.cd > 0) return; this.nn = (this.nn || 0) + 1;
    if (this.nn % 3 === 0) { this.dash = { w: .8, t: 2.4, to: V3() }; } else if (this.nn % 3 === 1) { A.bumerangE(this.muzzle(), this); this.cd = rnd(2.2, 3.4); } else { A.sm.push({ p: this.pos.clone(), r: 3.2, t: 4.5 }); A.audio.play('sis', .5, { d: this.pos }); this.oa += Math.PI * rnd(.6, 1.1); this.tk = .42; this.ts = 1; this.ty = V3(0, .7, 0); this.cd = rnd(2.4, 3.4); }
  }
}

// ---------- Kurye: çantayı kapıp kaçar, zikzak uçar ----------
export class Kurye extends Patron {
  die(...q) { this.A.sonK = this.pos.clone(); this.canta.visible = false; super.die(...q); }
  constructor(A, p, o) { super(A, p, { ...o, air: 1, w: 'serce', hp: o.hp || 170, sc: 1.4 }); this.boss = 0; this.i = 0; this.weak = { gaga: 1.6 }; this.kn = 0; this.L = o.yol; this.drop = 0; const c = this.canta = new THREE.Mesh(A.canG, A.metal); c.scale.setScalar(.5); c.position.set(0, -.16, .03); this.g.body.add(c); this.aware = 1; }
  special() { } jolt(d, dir) { super.jolt(d, dir); this.stg = 0; }
  fly(dt, t, d) { const L = this.L, w = L[this.i % L.length]; const z = Math.sin(this.t * 2.6) * 3.2, a = this.yaw, tg = V3(w.x + Math.cos(a) * z, w.y + Math.sin(this.t * 1.7) * 1.4, w.z - Math.sin(a) * z); this.seek(tg, d > 34 ? 9.5 : d < 9 ? 20 : 16.5, dt, 2.6); if (Math.hypot(w.x - this.pos.x, w.z - this.pos.z) < 6) this.i++; this.tm -= dt; if (this.tm < 0 && d < 26) { this.tm = rnd(2.4, 3.6); if (this.sees()) { this.shot(d); setTimeout(() => this.alive && this.shot(d), 160); } } }
}
