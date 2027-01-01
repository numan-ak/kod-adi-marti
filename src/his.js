// Dövüş hissi: seri, karşılama, kapıp fırlatma, mermi izi, parçalanan sandıklar, boss yaraları, Nuri'nin tezgâhı
import * as THREE from 'three';
import { V3, covers, kirilir, onar, see } from './dunya.js';
import { Marti, Patron, Dron } from './dusman.js';
import { atki } from './techizat.js';
import { surface, sdf } from './geo.js';
import { clamp, damp } from './util.js';
const rnd = (a, b) => a + Math.random() * (b - a), coarse = matchMedia('(pointer:coarse)').matches;
// Nuri'nin tezgâhı: fiyatlar kademe kademe
export const DUK = { can: [40, 80, 130], tuy: [35, 70, 110], gaga: [50, 100, 160], kemer: [40, 80, 130], dua: [90] };
export const ATKI = [['kirmizi', '#b3261e'], ['turkuaz', '#1f8f8a'], ['hardal', '#d99a2e'], ['mor', '#6a4a9c'], ['altin', '#e9b949']], ATKI_F = 30, ALTIN = 24;
export const ZOR = [{ d: .55, h: .8, p: .26, y: 1, yt: 1, c: 1, m: 1.7 }, { d: 1, h: 1, p: .19, y: .28, yt: .55, c: .55, m: 1 }, { d: 1.3, h: 1.15, p: .14, y: 0, yt: .28, c: .25, m: .85 }];
const KUTU = { sandik: 110, yigin: 190, kasa: 85, varil: 55 };
export const vib = p => { if (coarse) try { navigator.vibrate?.(p); } catch { } };

export class His {
  constructor(A, SIL) {
    this.A = A; this.S = SIL; this.n = 0; this.t = 0; this.en = 0; this.par = 0; this.parc = 0; this.tas = null; this.cz = []; this.taban = { serce: SIL.serce.mag, kanat: SIL.kanat.mag, km: SIL.kanat.max, kg: SIL.kanat.get }; A.s.yk = { can: 0, tuy: 0, gaga: 0, kemer: 0, dua: 0, atkilar: [], atki: '', ...(A.s.yk || {}) };
    // mermi izleri
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 2, 32, 32, 30); g.addColorStop(0, 'rgba(8,7,6,1)'); g.addColorStop(.28, 'rgba(20,17,14,.92)'); g.addColorStop(.42, 'rgba(120,110,98,.55)'); g.addColorStop(1, 'rgba(120,110,98,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(16,14,12,.6)'; x.lineWidth = 1.6; for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3; x.beginPath(); x.moveTo(32 + Math.cos(a) * 9, 32 + Math.sin(a) * 9); x.lineTo(32 + Math.cos(a + .2) * (18 + i % 3 * 4), 32 + Math.sin(a + .2) * (18 + i % 3 * 4)); x.stroke(); }
    const N = this.dn = A.low ? 40 : 90; this.dm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), N); this.dm.frustumCulled = false; this.dm.renderOrder = 2; this.di = 0; const Z = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < N; i++) this.dm.setMatrixAt(i, Z); A.scene.add(this.dm);
    this.pg = [new THREE.BoxGeometry(.42, .04, .11), new THREE.BoxGeometry(.24, .05, .09), new THREE.BoxGeometry(.13, .10, .08)]; this.pm = [0x9c7748, 0x7d5b36, 0xb8935f].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .85 })); this.uygula();
  }
  // Uzaklık: menzil içinde tam, dışına çıktıkça azalan, iki katında sıfırlanan etki
  etki(w, l) { const m = this.S[w]?.men * this.z.m; return m ? clamp(1 - (l - m) / m) : 1; }
  get z() { return ZOR[this.A.ui.o.zor ?? 1]; }
  // ---------- Tezgâh ----------
  uygula() { const A = this.A, y = A.s.yk, S = this.S, k = 1 + .25 * y.kemer; A.mx = 100 + 15 * y.can; S.serce.mag = Math.round(this.taban.serce * k); S.kanat.mag = Math.round(this.taban.kanat * k); S.kanat.max = Math.round(this.taban.km * k); S.kanat.get = Math.round(this.taban.kg * k); A.pl.dgK = .85 - .13 * y.tuy; if (this.at) { this.at.removeFromParent(); this.at = null; } const c = ATKI.find(q => q[0] === y.atki); if (c) { const g = A.pl.g.head ? A.pl.g : null; if (g) this.at = atki(g, c[1]); } }
  fiyat(k) { return DUK[k][this.A.s.yk[k]] ?? null; }
  al(k) { const A = this.A, y = A.s.yk; if (k.startsWith('a:')) { const n = k.slice(2); if (y.atkilar.includes(n)) y.atki = y.atki === n ? '' : n; else { if (n === 'altin') { if (A.simit < ALTIN) return 0; } else { if (A.s.jet < ATKI_F) return 0; A.s.jet -= ATKI_F; } y.atkilar.push(n); y.atki = n; } } else { const f = this.fiyat(k); if (f == null || A.s.jet < f) return 0; A.s.jet -= f; y[k]++; } this.uygula(); if (k === 'can') A.hp = Math.min(A.mx, A.hp + 15); A.save(); A.ui.jet(A); A.ui.hp(A); A.audio.play('jeton', .6); A.audio.play('fis', .4, { r: 1.2 }); return 1; }
  alinir() { return Object.keys(DUK).some(k => { const f = this.fiyat(k); return f != null && f <= this.A.s.jet; }); }
  guc(w) { return (1 + .06 * Math.min(this.n, 8)) * (w === 'bomba' ? 1 : 1 + .10 * this.A.s.yk.gaga); }
  // ---------- Seri ----------
  ekle(k = 1) { this.n += k; this.t = 5; this.en = Math.max(this.en, this.n); this.A.ui.seri(this.n); if (this.n % 3 === 0) { this.A.s.jet++; this.A.ui.jet(this.A); } if (this.n > 1) this.A.audio.play('fis', .22, { r: Math.min(2, .9 + this.n * .09), j: 0 }); }
  // ---------- Vuruşun karşılığı ----------
  vurdu(e, d, dir, w, kf, oldu) {
    const A = this.A; if (e.obj) { if (oldu && e.k !== 'teneke') this.ekle(); return; } if (oldu) { this.ekle(kf ? 2 : 1); vib(e.boss ? [40, 40, 90] : 18); if (!e.boss) { A.don = w === 'gaga' || kf ? .075 : .05; A.pl.fk = kf ? 3.2 : 2; } if (dir) A.fx.savrul(e.c, dir, kf ? 16 : 10, e.g ? undefined : [.06, .06, .08]); if (kf) A.ui.toast('kafa'); return; } if (kf) { vib(8); A.don = .03; }
    if (e.boss) { this.yara(e); return; } if (!(e instanceof Marti) || e instanceof Patron || e.uc_ || e.tutuk) return;
    if (w === 'lazer') { e.stg = Math.max(e.stg || 0, .22); e.titre = .22; if (Math.random() < .5) A.fx.spark(e.c, 3, [.6, 2.4, 4.4]); }
    else if (w === 'palamut' || w === 'midye' || w === 'bomba') { if (dir) { e.kalkanAt?.(); e.savur(dir, w === 'palamut' ? 10 : 6.5); } }
    else if (w === 'simit') e.stg = Math.max(e.stg || 0, .5);
    else if (e.air && e.hp < e.max * .5 && Math.random() < (kf ? .6 : .28)) { e.savur(dir || V3(), 2, 1); A.fx.feathers(e.c, 16, [.8, .8, .78]); A.ui.toast('knt'); }
  }
  // Bosslar yaralandıkça görünüşleri değişir
  yara(e) { const k = e.hp / e.max, s = k < .34 ? 2 : k < .67 ? 1 : 0; if (s <= (e.yr || 0)) return; e.yr = s; const A = this.A, col = e.boss === 'kralice' ? [.06, .06, .08] : [.8, .78, .74]; if (e.boss !== 'demir' && e.boss !== 'tekir') A.fx.feathers(e.c, 26, col); else A.fx.boom(e.c, 2.4); A.yavas(.35, .3); vib(30); A.audio.pain(e.pos); const m = s === 2 || e.boss === 'kanca' ? e.g?.duser : null; if (m) { const p = m.getWorldPosition(V3()), sc = m.getWorldScale(V3()); m.removeFromParent(); m.scale.copy(sc); A.debris(m, p, V3(rnd(-2, 2), 4.5, rnd(-2, 2)), 14, 1); e.g.duser = null; } }
  yaraUp(dt) { for (const e of this.A.en) { if (!e.alive || !e.yr) continue; const A = this.A, u = e.c.clone().add(V3(rnd(-.3, .3), rnd(-.1, .3), rnd(-.3, .3)).multiplyScalar(e.r * 1.4)); if (e.boss === 'demir') { if (Math.random() < e.yr * dt * 9) A.fx.a.add(u, V3(rnd(-1, 1), 1.4, rnd(-1, 1)), [5, 1.8, .4], .9, .28, .4, 0, 1, .6); } else if (e.boss === 'tekir') { if (Math.random() < e.yr * dt * 6) A.fx.b.add(u, V3(0, .8, 0), [.12, .11, .10], .5, .35, 1.2, 0, .6, .7); } else if (Math.random() < e.yr * dt * 2.4) A.fx.feathers(u, 1, e.boss === 'kralice' ? [.06, .06, .08] : [.82, .8, .76]); } }
  // ---------- Mermi izi ve sandıklar ----------
  iz(p, d, box, s = .13) {
    let n; if (box) { const c = Math.cos(box.rot), q = Math.sin(box.rot), ox = p.x - box.x, oz = p.z - box.z, lx = ox * c - oz * q, lz = ox * q + oz * c, ax = Math.abs(lx) - box.w / 2, az = Math.abs(lz) - box.d / 2, ay = p.y - box.y - box.h; if (ay > Math.max(ax, az)) n = V3(0, 1, 0); else if (ax > az) n = V3(Math.sign(lx) * c, 0, -Math.sign(lx) * q); else n = V3(Math.sign(lz) * q, 0, Math.sign(lz) * c); }
    else { const h = surface(p.x, p.z); if (Math.abs(p.y - h) < .3) n = V3(0, 1, 0); else { const e = .7, gx = surface(p.x - e, p.z) - surface(p.x + e, p.z), gz = surface(p.x, p.z - e) - surface(p.x, p.z + e); n = Math.hypot(gx, gz) > .5 ? V3(gx, 0, gz).normalize() : d.clone().negate(); } }
    const M = new THREE.Matrix4(), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(V3(0, 0, 1), Math.random() * 6.28)); M.compose(p.clone().addScaledVector(n, .02), q, V3(s, s, s).multiplyScalar(rnd(.8, 1.25))); this.dm.setMatrixAt(this.di = (this.di + 1) % this.dn, M); this.dm.instanceMatrix.needsUpdate = true;
  }
  kutuVur(b, d) { const P = this.A.pl; if (P.cover?.b === b) { P.egil = 1; P.shake = Math.max(P.shake, .18); P.g.lt = 0; } const m = KUTU[b.k]; if (!m || b.ev || !b.mesh) return; b.hs = (b.hs || 0) + d; if (b.hs >= m) this.kutuKir(b); }
  kutuKir(b) {
    const A = this.A, p = V3(b.x, b.y + b.h * .5, b.z); if (!kirilir(b)) return; A.G2.c = null; A.pl.G.c = null; if (A.pl.cover?.b === b) { A.pl.cover = null; A.pl.ev.cover?.(0); } for (const e of A.en) if (e.cv === b) e.cv = null; this.kr = 1;
    if (b.k === 'varil') { A.fx.boom(p, 3.6); A.audio.boom(.8, p); A.blast(p, 4, 90, 'varil', 'bomba'); return; } const n = A.low ? 6 : 12; for (let i = 0; i < n; i++) A.debris(new THREE.Mesh(this.pg[i % 3], this.pm[i % 3]), p.clone().add(V3(rnd(-.4, .4), rnd(-.3, .3), rnd(-.4, .4))), V3(rnd(-3.4, 3.4), rnd(2, 5), rnd(-3.4, 3.4)), rnd(4, 8), i % 5 === 0 ? 1 : 0); for (let i = 0; i < 16; i++) A.fx.b.add(p.clone().add(V3(rnd(-.4, .4), rnd(-.3, .3), rnd(-.4, .4))), V3(rnd(-1.4, 1.4), rnd(.2, 1.1), rnd(-1.4, 1.4)), [.42, .33, .24], .32, .22, .9, 0, 1.2, 1.4); A.audio.play('tok', .8, { d: p, r: .7 }); A.audio.play('teneke', .4, { d: p, r: .6 });
  }
  patlat(p, r, d) { for (const b of [...covers]) { const l = Math.hypot(b.x - p.x, b.y + .4 - p.y, b.z - p.z); if (l < r) this.kutuVur(b, d * (1.3 - l / r)); } }
  yenile() { if (this.kr) { onar(); this.kr = 0; this.A.G2.c = null; this.A.pl.G.c = null; } this.birak(); this.n = 0; this.A.ui.seri(0); this.can2 = this.A.s.yk.dua; for (const b of covers) b.hs = 0; }
  // ---------- Kapıp fırlatma ----------
  aday() { const A = this.A, P = A.pl; if (this.tas || P.state !== 'fly') return null; let b = null, bd = 2.6; for (const e of A.en) { if (!(e instanceof Marti) || e instanceof Patron || !e.alive || e.tutuk || e.kd != null) continue; if (!(e.stun > 0 || e.stg > 0 || e.uc_ || !e.aware || e.hp < e.max * .5)) continue; const d = e.c.distanceTo(P.pos); if (d < bd) { bd = d; b = e; } } return b; }
  kap() { const e = this.aday(), A = this.A; if (!e) return; this.kpO = 9; this.tas = e; this.tt = 0; e.tutuk = 1; e.air = false; e.uc_ = null; e.vp = null; e.aware = 1; e.kalkanAt?.(); A.audio.play('kumas', .8, { r: .8 }); A.audio.pain(e.pos); A.fx.feathers(e.c, 10, [.8, .8, .78]); A.pl.shake = Math.max(A.pl.shake, .35); vib(25); A.pl.yuk = .5; if (A.pl.pos.y < e.pos.y + 2) A.pl.sv.y = Math.max(A.pl.sv.y, 6); }
  firlat() { const e = this.tas, A = this.A, P = A.pl; if (!e) return; this.tas = null; P.yuk = 0; A.held = 1; A.cool = Math.max(A.cool, .35); e.tutuk = 0; const v = P.aimDir().multiplyScalar(23).addScaledVector(P.vel, .45); e.pos.copy(P.pos).addScaledVector(P.aimDir(), .6).y -= .3; e.savur(V3(), 0, 1); e.vel.copy(v); e.vel.y += 1.5; e.uc_.at = 1; e.uc_.h = e.pos.y; P.sv.addScaledVector(P.aimDir(), -3); P.g.play?.('call', .3); A.audio.whoosh(.8, .8); vib(20); }
  birak() { const e = this.tas; this.tas = null; if (e) { this.A.pl.yuk = 0; e.tutuk = 0; if (e.alive) e.savur?.(V3(), 0, 1); } }
  tasUp(dt) { const e = this.tas, A = this.A, P = A.pl; if (!e) return; this.tt += dt; if (!e.alive || A.dead || P.state !== 'fly' && P.state !== 'approach') { this.birak(); return; } if (this.tt > 8) { this.birak(); A.ui.toast('kur'); return; } const w = Math.sin(this.tt * 21) * .05; e.pos.set(P.pos.x + w, P.pos.y - .52, P.pos.z).addScaledVector(P.fwd(), -.08); e.c.copy(e.pos); e.yaw = P.yaw + .5; e.vel.copy(P.vel); if (Math.random() < dt * 3) A.fx.feathers(e.c, 1, [.8, .8, .78]); }
  // ---------- Karşılama: mermi gelirken kanat aç ----------
  karsi(o, p) { const A = this.A; A.fx.a.add(p, V3(), [3.2, 2.3, 1], .7, .34, .15, 0, 0, 1.6); A.fx.spark(p, 10, [5, 3.4, 1.2]); A.audio.play('cinla', .9, { r: 1.45, e: .4 }); A.audio.play('can', .3, { r: 2 }); A.yavas(.2, .22); vib([12, 20, 12]); this.ekle(); this.par = Math.max(this.par, .10); A.once('krs', 6, () => A.ui.toast('krs')); if (o) { const d = o.c.clone().sub(p).normalize(); A.fx.tracer(p, o.c, [6, 4, 1.4], .04, .14); A.give(o, 46, d, 'karsi'); } }
  parUp(dt) { const A = this.A, I = A.inp; this.par -= dt; this.parc -= dt; if (I.flap && !this.fo && this.parc <= 0 && !A.dead) { this.par = this.z.p + .025 * A.s.yk.tuy; this.parc = .42; } this.fo = I.flap; if (this.par > 0) for (const q of A.pr) if ((q.k === 'bum' && !q.ht || q.home || q.en) && q.p.distanceTo(A.pc) < 1.7) { if (q.k === 'bum') { q.done = 1; A.scene.remove(q.m); this.karsi(q.by, q.p); } else { this.karsi(null, q.p); q.en = 0; q.home = 0; q.me = 1; q.g = 0; q.tg = q.by || null; q.v.copy(q.by ? q.by.c.clone().sub(q.p) : A.pl.aimDir()).setLength(26); q.t = 0; q.k = q.k === 'midye' ? 'midye' : 'palamut'; } } }
  atUp(dt) { const q = this.at?.uc; if (!q) return; const P = this.A.pl, v = P.vel.length(); this.aw = (this.aw || 0) + dt * (4 + v * .8); q.forEach((m, i) => { const p = m.geometry.attributes.position, b = m.baz; for (let k = 0; k < p.count; k++) { const s = b[k * 3 + 2]; p.setX(k, b[k * 3] + Math.sin(this.aw - s * -26 + i * 1.4) * -s * .16 + i * s * -.22 - s * .1); p.setY(k, b[k * 3 + 1] + Math.sin(this.aw * 1.3 - s * -22 + i * 2) * -s * .20 + (P.state === 'fly' ? .028 - s * .30 : s * .30)); } p.needsUpdate = true; m.geometry.computeVertexNormals(); }); }
  // ---------- Vurulma ----------
  yaralan(d, from) { vib(d > 14 ? [30, 25, 45] : 16); if (d > 14) this.A.sok = .38; if (d > 3) { const A = this.A, a = from ? Math.atan2(-(from.x - A.pc.x), -(from.z - A.pc.z)) - A.pl.aim.y : 0; for (let i = 0; i < (d > 14 ? 3 : 1); i++) this.cz.push({ a: -a + rnd(-.5, .5), r: rnd(.24, .46), l: rnd(.10, .15) + Math.min(d, 20) * .003, t: .55, b: rnd(-.5, .5) }); if (this.cz.length > 9) this.cz.splice(0, this.cz.length - 9); } if (this.tas && d > 12) this.birak(); }
  update(dt) {
    const A = this.A, P = A.pl; if (this.n) { this.t -= dt * (P.state === 'perch' ? 2 : 1); if (this.t <= 0) { this.n = 0; A.ui.seri(0); } } this.cz = this.cz.filter(q => (q.t -= dt) > 0); A.sok = Math.max(0, (A.sok || 0) - dt); this.yaraUp(dt); this.tasUp(dt); this.atUp(dt); const k = P.yara = A.dead ? 0 : clamp((A.mx * .34 - A.hp) / (A.mx * .34)); if (k > 0 && P.state === 'fly' && Math.random() < dt * (1 + k * 3)) A.fx.feathers(P.pos, 1);
    if (this.tas && A.inp.fire && !this.ff) this.firlat(); this.ff = A.inp.fire;
  }
}
