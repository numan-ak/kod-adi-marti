// Kardeşler: Çağrı'nın uyuttuğu eski sürü. Vurulmaz; yanına inilir, adı söylenir. Uyanan, sonraki dövüşte yanında uçar
import * as THREE from 'three';
import { V3, P1 } from './dunya.js';
import { clamp, damp, wrapPi } from './util.js';
const S = (w, tr, en, id) => [w, tr, en, id];
const SOZ = [
  [S('sen', 'Köpük!', 'Foam!', 'ek_60'), S('k0', 'Martı? Sen ölmüştün.', 'Gull? You were dead.', 'ek_61')],
  [S('sen', 'Karayel! Benim!', 'Karayel! It is me!', 'ek_62'), S('k1', 'Neredeyim? Kendi sesimi duyamıyordum.', 'Where am I? I could not hear my own voice.', 'ek_63')],
  [S('sen', 'Tayfa, uyan!', 'Deckhand, wake up!', 'ek_64'), S('k2', 'Beni ortada yatırmayın yine. Üşüyorum.', 'Do not leave me in the middle again. I am cold.', 'ek_65')],
  [S('sen', 'İmbat!', 'Imbat!', 'ek_66'), S('k3', 'Usta iyi mi? Bizi saydı mı bu gece?', 'Is the master all right? Did he count us tonight?', 'ek_67')]
];
export const yakinKardes = A => { let b = null, bd = 3.4; const p = A.pl.pos; for (const e of A.en) if (e.kd != null && e.alive && !e.gl) { const d = e.c.distanceTo(p); if (d < bd) { bd = d; b = e; } } return b; };
export function uyandir(A) {
  const e = yakinKardes(A); if (!e) return; e.alive = false; A.en = A.en.filter(q => q !== e); A.audio.cry(.4, 1, 1.05); A.pl.cryT = .4; A.audio.ding(2 + A.kard.length); A.yavas(.35, .5); A.fx.feathers(e.c, 16, [.9, .88, .82]); A.eb = A.eb.filter(b => b.by !== e); if (A.line && A.q_.length < 3) A.line.t = Math.min(A.line.t, .1); A.q_.push(...SOZ[e.kd]);
  if (e.bnd) { const p = e.bnd.getWorldPosition(V3()), s = e.bnd.getWorldScale(V3()); e.bnd.removeFromParent(); e.bnd.scale.copy(s); A.debris(e.bnd, p, V3(0, 2.4, 0), 6, 1); }
  setTimeout(() => A.on && A.audio.play('marti', .5, { d: e.pos, n: 1 + e.kd % 4, e: .5 }), 700); A.kard.push(new Kard(A, e)); A.ui.goal(A);
}
class Kard {
  constructor(A, e) { Object.assign(this, { A, g: e.g, o: e.o, pos: e.pos.clone(), vel: V3(0, 5, 0), yaw: e.yaw, i: e.kd, t: 0, tm: 2 + e.kd * .7, hd: null, git: 0 }); }
  update(dt, t) {
    this.t += dt; const A = this.A, P = A.pl, g = this.g; g.fold = g.g = damp(g.fold || 0, 0, 6, dt); let tg, sp = 13;
    if (this.git) { this.git += dt; tg = this.pos.clone().add(V3(Math.sin(this.i * 1.7) * 20, 9, Math.cos(this.i * 1.7) * 20)); if (this.git > 7) { this.son = 1; this.o.removeFromParent(); return; } }
    else {
      if (this.hd && (!this.hd.alive || this.t > this.ht)) { this.hd = null; this.tm = 1.6 + Math.random() * 1.6; }
      if (!this.hd && (this.tm -= dt) < 0) { let bd = 34; for (const e of A.en) if (e.alive && !e.obj && !e.boss && e.kd == null && !e.gl && !e.tutuk) { const d = e.c.distanceTo(P.pos) + (A.kard.some(k => k !== this && k.hd === e) ? 12 : 0); if (d < bd) { bd = d; this.hd = e; } } this.ht = this.t + 4; if (!this.hd) this.tm = .6; }
      if (this.hd) { const e = this.hd; tg = e.c; sp = 17; if (this.pos.distanceTo(e.c) < 1.1) { const d = e.c.clone().sub(this.pos).normalize(); e.hit(24, d, 'gaga'); if (e.alive) e.stun = Math.max(e.stun || 0, .7); A.audio.thud(.5); A.fx.feathers(e.c, 6, [.8, .8, .78]); this.hd = null; this.tm = 1.8 + Math.random() * 1.5; this.vel.multiplyScalar(-.3).add(V3(0, 7, 0)); } }
      else { const a = t * .7 + this.i * 1.57; tg = P.pos.clone().add(V3(Math.cos(a) * 5.5, 2.6 + Math.sin(t + this.i) * .7, Math.sin(a) * 5.5)); sp = clamp(tg.distanceTo(this.pos) * 2.2, 5, 22); }
    }
    const q = tg.clone().sub(this.pos); q.setLength(Math.min(sp, q.length() * 4 + 1)); this.vel.lerp(q, 1 - Math.exp(-2.8 * dt)); this.pos.addScaledVector(this.vel, dt); const y = A.gy(this.pos.x, this.pos.z, this.pos.y + .5); if (y != null && this.pos.y < y + .6) { this.pos.y = y + .6; this.vel.y = Math.max(this.vel.y, 2); }
    const w = Math.atan2(this.vel.x, this.vel.z), dy = wrapPi(w - this.yaw); this.yaw += clamp(dy, -5 * dt, 5 * dt); this.bk = damp(this.bk || 0, clamp(dy, -.7, .7), 5, dt); const r = this.o; r.position.copy(this.pos); r.rotation.set(-Math.atan2(this.vel.y, 9) * .6, this.yaw + Math.PI, -this.bk, 'YXZ');
    g.animate(dt, t, { mode: 'air', flap: clamp(.45 + this.vel.y * .2 + (this.vel.length() < 9 ? .4 : 0)), flop: 0, dive: this.hd ? .4 : 0, hov: 0, alert: 0, cry: this.t < 1.6, roll: 0, pitch: 0, speed: 12, brake: 0, walk: 0, slope: null, open: 0, paddle: 0, fp: false });
  }
}
// Kargayı izle: vurma, ürkütme. Yolun sonunda kraliçe var
export function takip(A, st) {
  const c = new THREE.CatmullRomCurve3(st.yol.map(([u, v, y]) => { const p = P1(u, v); return V3(p.x, y, p.z); }), false, 'centripetal'), n = c.getLength(), e = A.spawn(['karga', P1(st.yol[0][0], st.yol[0][1], st.yol[0][2])]); let k = 0, kork = 0, sp = 9, w = 0, ta = 0;
  e.key = 1; e.tutuk = 1; e.kc = 1; const urk = () => { if (kork > 0) return; kork = 2.6; A.audio.caw(e.pos, 1.2); A.ui.toast('urk'); };
  e.hit = () => { urk(); return false; };
  e.update = dt => { e.t += dt; const d = e.pos.distanceTo(A.pl.pos); kork -= dt; if (d < 6.5) urk(); w = damp(w, kork <= 0 && d > 40 ? 1 : 0, 1.6, dt); sp = damp(sp, kork > 0 ? 21 : d > 32 ? 7 : 11.5, 2.5, dt); k = Math.min(n, k + sp * dt * Math.max(0, 1 - w * 1.06)); const u = k / n, p = c.getPointAt(u), v = c.getTangentAt(u); p.y += Math.sin(e.t * 2.3) * .4; if (w > .02) { ta += dt * 1.7; const s = v.clone().cross(V3(0, 1, 0)).normalize(); p.addScaledVector(s, (1 - Math.cos(ta)) * 3.4 * w).addScaledVector(v, Math.sin(ta) * 3.4 * w); v.multiplyScalar(1 - w).addScaledVector(s, Math.sin(ta) * w).addScaledVector(c.getTangentAt(u), Math.cos(ta) * w).normalize(); } else ta = 0; e.pos.copy(p); e.c.copy(p); e.vel.copy(v).multiplyScalar(sp); if (Math.random() < dt * .22) A.audio.caw(e.pos, .95); if (k >= n) { e.alive = false; e.gone = 1; } };
  return e;
}
