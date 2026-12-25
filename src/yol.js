// Bölüm geçişleri: perde inmez, semtten semte sen uçarsın. Köprüde sürü birer birer eksilir, Boğaz'da Çağrı seni de ister
import * as THREE from 'three';
import { V3, HOMES, ZONES } from './dunya.js';
import { CH } from './hikaye.js';
import { Kargalar } from './dusman.js';
import { clamp, lerp } from './util.js';
const S = (w, tr, en, id) => [w, tr, en, id];
const N = 40;
const REP = {
  1: [[.03, S('sen', 'Bu köprüyü eskiden kırk kuş geçerdik.', 'Forty of us used to cross this bridge.', 'ek_39')], [.22, S('sen', 'Kimse giderken veda etmedi.', 'Nobody ever said goodbye.', 'ek_40')], [.36, S('sen', 'Sabah uyanırdık, bir yer daha boş.', 'We would wake up and one more place was empty.', 'ek_41')], [.56, S('sen', 'Ben hiç saymadım.', 'I never counted.', 'ek_42')], [.68, S('sen', 'Meğer biri her gece sayıyormuş.', 'It turns out someone did, every night.', 'ek_43')]],
  2: [[.03, S('sen', 'Şehrin bütün martıları aynı yöne uçuyor.', 'Every gull in the city is flying the same way.', 'ek_44')], [.14, S('sen', 'Kimse kavga etmiyor. Martılar böyle uçmaz.', 'Nobody is squabbling. Gulls do not fly like this.', 'ek_45')], [.25, S('nuri', "Çağrı'yı deniyorlar. Şafakta bütün şehir duyacak. Beni dinle, onu değil.", 'They are testing the Call. At dawn the whole city will hear it. Listen to me, not to that.', 'ek_46')]]
};
export class Yol {
  constructor(A, n) {
    const P = A.pl, h = HOMES[n]; this.A = A; this.n = n; this.a = CH[A.ch]; this.b = CH[n]; this.H = V3(h.x, h.b === 4 ? 4.6 : h.b + 1, h.z); this.D = Math.max(60, this.H.distanceTo(P.pos)); this.p = 0; this.i = 0; this.wt = 0; this.t = 0; this.bag = 0; this.cg = 3; this.sr = N; if (n === 1) { A.st.sy = N; A.ui.goal(A); } else delete A.st.sy;
    A.s.m = Math.max(A.s.m, A.mi + 1); A.save(); P.zone = null; if (P.state === 'perch') P.launch(); A.audio.bolum(['yol' + n, 'k' + (n + 1), 'c' + (n + 1)]); document.body.classList.add('yolda'); A.ui.gec();
    this.K = new Kargalar(A.scene, A.life.fm, 1, N); this.L = Array.from({ length: N }, (_, i) => ({ s: i & 1 ? 1 : -1, r: 1 + (i >> 1), p: null, a: i * 2.4, git: 0 }));
  }
  hedef() { return { p: this.H, d: this.H.distanceTo(this.A.pl.pos) }; }
  // Kendi sesinle bağır: Çağrı geriler, düzen bozulur, birkaç kuş kendine gelir
  bagir() {
    if (this.st_ !== 1) return; const A = this.A; this.bag++; A.audio.cry(.5, 1 + this.bag, 1.05); A.pl.cryT = .5; A.sok = 0; this.ck = Math.max(0, this.ck - .36); let k = 0; for (const q of this.L) if (!q.git && k < 9 + this.bag * 3) { q.git = .01 + k * .12; q.oz = 1; k++; } setTimeout(() => A.on && A.audio.play('marti', .5, { n: 2 + this.bag, d: A.pl.pos.clone().add(V3(6, 5, -6)), e: .5 }), 520);
    if (this.bag >= 3) { this.st_ = 2; delete A.st.bas; A.ui.goal(A); this.de(S('sen', 'Sesim hâlâ benim.', 'My voice is still mine.', 'ek_48'), S('sen', 'Onlarınki de geri gelecek usta.', 'Theirs will come back too, master.', 'ek_49')); A.audio.ding(4); }
  }
  de(...L) { this.A.q_.push(...L); }
  update(dt, t) {
    const A = this.A, P = A.pl; if (this.son) return; this.t += dt; const to = this.H.clone().sub(P.pos).setY(0), l = to.length(); this.p = Math.max(this.p, clamp(1 - (l - 14) / (this.D - 14))); const p = this.p, f = P.fwd().setY(0).normalize(); A.inv = 9; P.wet = 0;
    if (P.state === 'swim') { P.launch(); P.sv.y = 6; } if (P.pos.y < 5 && l > 50) P.sv.y += 14 * dt;
    // rüzgâr arkadan: hedefe dönükken yol kısalır
    to.normalize(); const on = Math.max(0, f.dot(to)); if (P.state === 'fly' && l > 40 && P.sv.length() > 7) P.pos.addScaledVector(to, on * (this.n === 2 ? 13 : 0) * clamp((l - 40) / 60) * dt);
    if ((this.wt -= dt) < 0) { this.wt = .5; const a = this.a, b = this.b, k = clamp((p - .12) / .7), q = {}; for (const m of ['day', 'fog', 'cloud']) q[m] = lerp(a[m], b[m], k); q.rain = lerp(a.rain, b.rain, clamp((p - .3) / .5)); if (q.rain < .04) q.rain = 0; q.wet = q.rain; q.storm = b.storm && p > .55 ? 1 : 0; A.weather(q, 0, 1); }
    if (p > .5 && !this.m1) { this.m1 = 1; A.mey.hide(this.n); }
    const R = REP[this.n]; if (this.i < R.length && p >= R[this.i][0] && !A.q_.length && !A.line) this.de(R[this.i++][1]);
    this.n === 1 ? this.eksil(dt, p) : this.cagri(dt, t, p); this.ciz(dt, t, f);
    if (l < 18) this.bitir();
  }
  // Köprü: kırk kuşla çıkarsın, karşıya tek başına varırsın
  eksil(dt, p) { const k = N - Math.floor(clamp((p - .10) / .74) * N); if (k < this.sr) { this.sr = k; for (let i = k; i < N; i++) if (!this.L[i].git) { this.L[i].git = .01; if (i % 5 === 0) this.A.audio.play('kanat', .16, { r: .8, e: .5 }); } this.A.st.sy = k || ''; this.A.ui.goal(this.A); } if (!k && !this.tek) { this.tek = 1; this.de(S('sen', 'Kanat sesimden başka ses yok.', 'No sound but my own wings.', 'ek_50')); } }
  cagri(dt, t, p) {
    const A = this.A, P = A.pl; if ((this.cg -= dt) < 0) { this.cg = this.st_ === 1 ? 5.2 : 9; A.audio.play('cagri', this.st_ === 1 ? .8 : this.st_ === 2 ? .16 : .2 + p * .5, { j: 0 }); }
    if (!this.st_ && p > .40 && !A.q_.length && !A.line) { this.st_ = 1; this.ck = 0; this.s1 = 0; A.st.bas = 'bagir'; A.ui.tip('aBagir'); this.cg = 0; this.de(S('jon', 'Gel evlat. Burada kimse gitmiyor.', 'Come, kid. Nobody leaves here.', 'ek_47')); }
    if (this.st_ === 1) { this.s1 += dt; this.ck = Math.min(1, this.ck + dt * .22); A.sok = this.ck > .5 ? .1 : 0; P.shake = Math.max(P.shake, this.ck * .16); P.aim.y += Math.sin(t * 1.3) * this.ck * .10 * dt; if (this.s1 > 26) { this.bag = 2; this.bagir(); } }
  }
  ciz(dt, t, f) {
    const P = this.A.pl, O = this.K.O, s = V3(-f.z, 0, f.x), h = this.H.clone().sub(P.pos).setY(0).normalize(), hs = V3(-h.z, 0, h.x); let n = 0;
    for (let i = 0; i < N; i++) {
      const k = this.L[i]; let sc = 1.05; const o = k.p?.clone(); if (k.git) { k.git += dt; if (k.git > 7) continue; sc *= clamp((7 - k.git) / 2.5); }
      if (this.n === 1) { // hatıradaki sürü: çevrende, sıcak ve dağınık
        if (!k.git) { const g = P.pos.clone().addScaledVector(f, 13 - k.r * .62).addScaledVector(s, k.s * (k.r * .95 + 1.9)).add(V3(0, 1 + Math.sin(t * .8 + k.a) * .6 + (k.r % 4) * .5, 0)); if (!k.p) k.p = g; else { k.p.addScaledVector(P.vel, dt).lerp(g, 1 - Math.exp(-1.3 * dt)); } k.v = P.vel.clone(); }
        else { k.v.lerp(s.clone().multiplyScalar(k.s * 11).addScaledVector(f, 5).setY(2.2), 1 - Math.exp(-.9 * dt)); k.p.addScaledVector(k.v, dt); }
      } else if (!k.git) { // Çağrı'nın sürüsü: cetvelle çizilmiş gibi, bakmaz, bağırmaz
        const g = P.pos.clone().addScaledVector(h, 16 + (i / 5 | 0) * 2.6 + Math.max(0, this.p - .72) * 160).addScaledVector(hs, (i % 5 - 2) * 2.3).setY(Math.max(P.pos.y, 10) + 3.2); if (!k.p) k.p = g; else k.p.lerp(g, 1 - Math.exp(-2.2 * dt)); k.v = h.clone().multiplyScalar(14);
      } else { k.v.lerp(V3(Math.cos(k.a + k.git * 1.7) * 9, 3.4, Math.sin(k.a + k.git * 1.7) * 9).add(P.vel), 1 - Math.exp(-2.4 * dt)); k.p.addScaledVector(k.v, dt); }
      const v = k.git || !o ? k.v : k.p.clone().sub(o).divideScalar(Math.max(dt, .001)).lerp(k.v, .7); O.position.copy(k.p); O.rotation.set(-Math.atan2(v.y, Math.hypot(v.x, v.z) + .01) * .6, Math.atan2(v.x, v.z), 0, 'YXZ'); O.scale.setScalar(Math.max(.001, sc)); O.updateMatrix(); this.K.m.setMatrixAt(n++, O.matrix);
    } this.K.m.count = n; this.K.m.visible = n > 0; this.K.m.instanceMatrix.needsUpdate = true;
  }
  bitir() { if (this.son) return; this.son = 1; const A = this.A, n = this.n; A.ch = n; A.pl.zone = ZONES[n]; A.weather(n); A.mey.hide(n); A.mektup(n); this.sil(); if (A.st) { delete A.st.sy; delete A.st.bas; A.ui.goal(A); } A.inv = 3; A.ui.zaman([CH[n].n[0] + ', ' + CH[n].s[0].toLocaleLowerCase('tr'), CH[n].n[1] + ', ' + CH[n].s[1].toLowerCase()]); this.bitti = 1; }
  atla() { if (this.son || this.gc) return; this.gc = 1; const A = this.A; A.ui.fade(() => { if (this.son) return; A.q_ = []; A.line = null; A.ui.say(null); A.audio.hush(); this.bitir(); A.goHome(); }); }
  sil() { this.son = 1; this.A.scene.remove(this.K.m); this.K.m.dispose(); document.body.classList.remove('yolda'); this.A.sok = 0; this.A.yol_ = null; }
}
