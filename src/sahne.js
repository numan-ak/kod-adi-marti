// Ara sahneler: oyunun içinde, aynı şehirde geçen kısa filmler. Tek tuşla geçilir
import * as THREE from 'three';
import { Gull } from './gull.js';
import { gun, harness, shades, bowtie, fedora, patchEye, bandana } from './techizat.js';
import { Kedi, Dron } from './dusman.js';
import { SON_OKU } from './hikaye.js';
import { V3, P1, HOMES, ZONES } from './dunya.js';
import { surface } from './geo.js';
import { waveY } from './water.js';
import { clamp, lerp, damp, wrapPi } from './util.js';
import { BAK } from './insanlar.js';
const S = (w, tr, en) => [w, tr, en]; export const ez = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a.clone().lerp(b, k), up = (p, h) => p.clone().add(V3(0, h, 0)), yawTo = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));
export const GUN = { day: .728, rain: 0, wet: 0, fog: 1.5, cloud: .55 }, AKSAM = { day: .764, rain: 0, wet: 0, fog: 1.6, cloud: .6 }, FIRTINA = { day: .80, rain: 1, wet: 1, fog: 2.6, cloud: 1.3, storm: 1 }, SAFAK = { day: .272, rain: 0, wet: 0, fog: 1.4, cloud: .6 };
// Çatıdaki yuva: usta ile çırağın yeri. o: orta nokta, d: denize bakan yön, s: sağ
export const yuva = F => { const h = HOMES[0], d = V3(ZONES[0].c[0] - h.x, 0, ZONES[0].c[1] - h.z).normalize(), s = V3(-d.z, 0, d.x), g = a => { let b = null; for (let k = 4.5; k < 7.5; k += .06) { const x = h.x + d.x * k + s.x * a, z = h.z + d.z * k + s.z * a, y = F.A.gy(x, z, h.y + 2.2); if (y != null && y - h.y > .6 && y - h.y < 1.15) { (b ||= []).push([x, y, z]); } else if (b) break; } const p = b ? b[b.length >> 1] : [h.x + d.x * 5.6 + s.x * a, h.y + .85, h.z + d.z * 5.6 + s.z * a]; return V3(...p); }; return { d, s, y: yawTo(V3(), d), g, o: g(-1.75) }; };
export const meydan = (F, u, v) => { const p = P1(u, v), q = P1(u, v + 3), o = V3(p.x, 0, p.z); o.y = F.A.yer.y(p); const d = V3(q.x - p.x, 0, q.z - p.z).normalize(), s = V3(-d.z, 0, d.x); return { o, d, s, at: (a, b, h = 0) => { const x = o.x + s.x * a + d.x * b, z = o.z + s.z * a + d.z * b; return V3(x, (F.A.gy(x, z, o.y + .8) ?? o.y) + h, z); } }; };

// Kim konuşuyor: sıranın başındaki satır söze dönüşünce o kuşun gagası oynar. Hatırlayan iç ses gaga oynatmaz
const IC = new Set(['ders_3_1', 'ders_3_2', 'ders_4_1', 'simit_2_1', 'goz_1_1', 'goz_3_2']), CALM = matchMedia('(prefers-reduced-motion:reduce)').matches;
export const agiz = (A, K) => { const D = A.film.dil, L = A.line, q = A.q_[0]; if (L !== D.l) { D.l = L; D.w = L ? D.s : null; } D.s = q && !IC.has(q[3]) ? q[0] : null; const w = L && L.t > .55 ? D.w : null; for (const k in K) if (K[k]) K[k].konus = k === w ? 1 : 0; };

export const FILM = {
  // Son: ders devam ediyor
  son: { wx: SAFAK, ch: 0, mk(F) { const Y = this.Y = yuva(F); this.G = F.kus('marti0'); this.C = F.kus('genc'); this.C.root.scale.setScalar(.9); this.a = Y.g(-1.4); this.b = Y.g(-2.05); const h = this.h = F.koy(new THREE.Group()), t = { head: h }; fedora(t); h.scale.setScalar(1.9); h.position.copy(Y.g(-1.72)).y -= .058; h.rotation.y = Y.y; }, shots: [
    { d: 6, say: [S('nuri', 'Şapkasını denizden çıkardım. İstersen atarım.', 'I fished his hat out of the sea. I can throw it away.'), S('sen', 'Kalsın.', 'Leave it.'), S('nuri', 'Astarında bir mektup vardı. Okumadım.', 'There was a letter in the lining. I did not read it.')], oku: SON_OKU, a(M, F, u, s) { F.dur(M.G, M.a, M.Y.y + .1, { hy: -.9 + 1.5 * ez((s - 4) * .8), hp: -.35 }); M.C.root.visible = false; }, c: (M, u) => [up(M.h.position.clone().addScaledVector(M.Y.d, 1.35 - u * .25).addScaledVector(M.Y.s, -.55), .38), up(mix(M.h.position, M.a, .55), .24), 36] },
    { d: 6.4, on(M, F) { F.A.audio.flap(1); }, say: [S('genc', 'Bana da uçmayı öğretir misin?', 'Will you teach me how to fly?'), S('sen', 'Sürün nerede?', 'Where is your flock?'), S('genc', 'Kovdular.', 'They threw me out.')], a(M, F, u, s) { M.C.root.visible = true; const f = clamp(s / .9), p = mix(M.b.clone().addScaledVector(M.Y.d, -1.6).add(V3(0, .9, 0)), M.b, ez(f)); if (f < 1) F.ham(M.C, p, M.Y.y, -.4, 0, { flap: 1, brake: 1 }); else F.dur(M.C, M.b, M.Y.y, { hy: .8, hp: .35 }); F.dur(M.G, M.a, M.Y.y + .1, { hy: -.95 * ez((s - 1) * 1.6), hp: -.2 }); }, c: (M, u) => [up(M.Y.o.clone().addScaledVector(M.Y.d, 1.8).addScaledVector(M.Y.s, lerp(-.8, -.4, u)), .5), up(M.Y.o, .36), 38] },
    { d: 7, say: [S('sen', 'Aşağı bakma. Ufka bak.', 'Do not look down. Look at the horizon.')], a(M, F, u, s) { F.dur(M.G, M.a, M.Y.y + .12, { hy: -.5 * (1 - ez((s - 2.5) * .8)), hp: .05 }); F.dur(M.C, M.b, M.Y.y, { hp: -.6 + ez((s - 2.2) * 1.4) * .7, hy: 0 }); }, c: (M, u) => [up(M.Y.o.clone().addScaledVector(M.Y.d, -lerp(1.6, 2.6, u)).addScaledVector(M.Y.s, .5), lerp(.55, .85, u)), up(M.Y.o.clone().addScaledVector(M.Y.d, 5), lerp(-.3, 0, u)), 46, up(M.Y.o, .3)] },
    { d: 9.5, tk: 1, on(M, F) { M.C.root.visible = true; M.h.visible = false; if (!M.G.sapka) M.G.sapka = fedora(M.G); F.A.audio.flap(1.4); }, say: [S('sen', 'Uçmak kaçmak değilmiş usta. Şimdi anladım.', 'Flying was never running away, master. I understand now.')], a(M, F, u, s) { const p = (k, o) => M.b.clone().addScaledVector(M.Y.d, 6 + k * 70).addScaledVector(M.Y.s, o + Math.sin(k * 4) * 1.6).add(V3(0, 1.6 + k * 9, 0)); F.uc(M.G, p, u * .97 + .02, 1.5, { flap: (s % 3.4) > 1.9 ? .05 : .5 }); F.uc(M.C, p, u * .97, 0, { flap: .8, wob: .35 * (1 - u) }); }, c: (M, u) => { const b = M.b.clone().addScaledVector(M.Y.d, 1 + u * 58).add(V3(0, 2.2 + u * 6.5, 0)).addScaledVector(M.Y.s, .8); return [b, b.clone().addScaledVector(M.Y.d, 10).add(V3(0, .9, 0)), lerp(40, 50, u), M.C.root.position]; } }] }
};
export class Film {
  constructor(A) { this.A = A; this.k = {}; this.dil = {}; this.kd = 9; BAK.p = A.pl.pos; }
  kus(n) { // oyuncu kadrosu; bir kez kurulur
    let g = this.k[n]; if (!g) { g = this.k[n] = new Gull(1, Gull.mats(1, { jon0: [.50, .50, .53], genc: [.46, .40, .33], genc2: [.62, .53, .40], marti0: [.62, .64, .67] }[n])); harness(g); if (n === 'jon0') g.sapka = fedora(g); if (n === 'marti0') { shades(g); bowtie(g); } if (n === 'genc' || n === 'genc2') g.harness.visible = false; if (n === 'genc2') bandana(g, '#1f8f8a'); }
    g.root.visible = true; g.root.scale.setScalar({ jon0: 1.32, genc: 1.02, genc2: 1.0, marti0: 1.12 }[n]); g.slot.clear(); g.slot.rotation.set(0, 0, 0); g.act = null; g.fold = g.g = 1; g.idleT = 99; g.yt = -9; g.konus = g.hv_ = g.vo = 0; g.ry = null; this.A.scene.add(g.root); this.act.push(g.root); return g;
  }
  koy(o) { this.A.scene.add(o); this.act.push(o); return o; } ekle(e) { this.act.push(e.o); return e; }
  hava(w, ch) { this.A.weather(w); this.A.mey.hide(ch); }
  // pozlar: duran, uçan, asılı duran ve serbest dönüşlü kuş
  st(g, o) { g.idleT = 9; g.animate(this.dt, this.t, { mode: 'ground', flap: 0, dive: 0, roll: 0, pitch: 0, speed: 8, brake: 0, walk: 0, slope: null, open: 0, paddle: 0, fp: false, sahne: 1, ...o }); }
  // Duran kuş yeni yöne ışınlanmaz: küçük adımlarla döner. Baş, dönüş boyunca baktığı yerde kalır
  don(g, yaw) { const ok = this.t - g.yt < .2 && this.t >= g.yt; g.yt = this.t; if (!ok) { g.yw = yaw; return 0; } const w = clamp(wrapPi(yaw - g.yw) * (1 - Math.exp(-6.5 * this.dt)), -5 * this.dt, 5 * this.dt); g.yw += w; return this.dt > 0 ? Math.abs(w) / this.dt : 0; }
  dur(g, p, yaw, o = {}) { const w = o.walk ? 0 : clamp((this.don(g, yaw) - .35) * .3, 0, .6); if (o.walk) this.don(g, yaw); g.root.position.copy(p); g.root.rotation.set(0, g.yw + Math.PI, 0, 'YXZ'); this.st(g, w > 0 ? { ...o, walk: w } : o); }
  uc(g, path, k, off, o = {}) { const a = path(k, off), b = path(k + .012, off), d = b.clone().sub(a), dur = d.lengthSq() < 1e-4, yaw = dur ? g.yw || 0 : Math.atan2(-d.x, -d.z), c = path(k + .03, off).sub(b), y2 = c.lengthSq() < 1e-4 ? yaw : Math.atan2(-c.x, -c.z), pt = g.pt = dur ? damp(g.pt || 0, 0, 2, this.dt) : Math.atan2(d.y, Math.hypot(d.x, d.z)); /* yolun sonunda yön korunur */ g.ro = damp(g.ro || 0, clamp((((y2 - yaw + 9.425) % 6.283) - 3.1416) * 9, -.7, .7), 5, this.dt); const w = (o.wob || 0) * Math.sin(this.t * 9) * .5; g.root.position.copy(a); g.root.rotation.set(-pt, yaw + Math.PI, -g.ro + w, 'YXZ'); g.yw = yaw; g.yt = this.t; this.st(g, { mode: 'air', roll: -g.ro, ...o }); }
  asili(g, p, yaw, t, ph) { g.root.position.copy(p).y += Math.sin(t * 2.3 + ph * 7) * .05; g.yw = yaw; g.yt = this.t; g.root.rotation.set(-.12 + Math.sin(t * 1.9 + ph) * .035, yaw + Math.PI + Math.sin(t * .9 + ph * 3) * .05, Math.sin(t * 1.7 + ph) * .06, 'YXZ'); this.st(g, { mode: 'air', flap: .9, hov: 1, brake: .6 }); }
  ham(g, p, yaw, rx, rz, o) { g.yw = yaw; g.yt = this.t; g.root.position.copy(p); g.root.rotation.set(rx, yaw + Math.PI, rz, 'YXZ'); this.st(g, { mode: 'air', ...o }); }
  kedi(K, p, to, dt, sp, h) { K.o.position.copy(p).y += h; K.o.rotation.set(sp > 3 ? -.25 : 0, Math.atan2(to.x - p.x, to.z - p.z), 0, 'YXZ'); K.wp = (K.wp || 0) + sp * dt * 5; K.lg.forEach((l, i) => l.rotation.x = Math.sin(K.wp + [0, Math.PI, Math.PI, 0][i]) * (sp > 3 ? .9 : .3)); }
  play(id, cb) {
    const S = FILM[id], A = this.A; if (!S) { cb(); return; } this.cb = cb; this.end = 0;
    A.ui.fade(() => { A.clear(); A.st = null; A.ui.goal(A); (this.act || []).forEach(o => o.parent?.remove(o)); this.id = id; this.S = S; this.ok = 0; this.act = []; this.dt = .016; this.t = A.t; const M = this.M = Object.create(S), P = A.pl; this.hava(S.wx, S.ch); this.foc = V3(); A.cine = { film: 1, t: 0, e: { pos: this.foc } }; P.state = 'perch'; P.pin = true; P.perchO = P.cover = null; P.gs = 0; P.g.root.visible = false; A.nests.forEach((n, i) => n.visible = true); S.mk.call(M, this); this.i = -1; this.next(); A.ui.film(true, S.old); });
  }
  next() { const h = this.S.shots[++this.i]; if (!h) { this.i--; this.stop(); return; } this.h = h; this.s = 0; this.kd = 9; for (const k in this.k) this.k[k].yt = -9; h.on?.(this.M, this); this.A.q_.push(...(h.say || []).map((q, k) => [...q, `${this.id}_${this.i + 1}_${k + 1}`])); this.A.gap = .35; this.step(0); }
  step(dt) { const h = this.h; this.dt = dt; this.s += dt; h.a(this.M, this, clamp(this.s / h.d), this.s, dt, this.t); const u = clamp(this.s / h.d), c = h.c(this.M, h.tk ? u : ez(u)); this.cam = c; this.foc.copy(c[3] || c[1]); this.A.pl.pos.copy(c[1]); }
  update(dt, t) { this.t = t; const K = this.K_ ||= {}; K.jon = this.k.jon0; K.genc = this.k.genc; K.poy = this.k.genc2; K.sen = this.k.marti0; agiz(this.A, K); this.ilerle(dt); agiz(this.A, K); }
  ilerle(dt) { if (this.end) { this.step(dt * .4); return; } this.step(dt); const A = this.A; if (this.s >= this.h.d && !A.line && !A.q_.length) { if (this.h.oku && !this.ok) { this.ok = 1; A.oku(this.h.oku, () => { this.ok = 2; }); } else if (!this.h.oku || this.ok === 2) this.next(); } }
  // Kamera: yumuşak hareket, elde tutulmuş gibi belli belirsiz salınım; oyuncuyla arasına duvar girerse öne gelir
  camera(cam) {
    const A = this.A, [p, l, f, o] = this.cam, c = o || l, d = p.clone().sub(c), n = d.length(), G = A.pl.G; d.divideScalar(n || 1); let k = n; if (n > .5 && G) { G.gather(c.x, c.y, c.z); const h = G.ray(c, d, Math.min(n + .15, 4.4)); if (h) k = Math.max(.45, h.k - .15); } this.kd = this.kd === 9 ? k / n : damp(this.kd, k / n, k / n < this.kd ? 22 : 2.5, this.dt); if (this.kd < .999) p.copy(c).addScaledVector(d, n * this.kd);
    const q = A.gy(p.x, p.z, p.y + 1.5); if (q != null && p.y < q + .12) p.y = q + .12; cam.position.copy(p); cam.lookAt(l); if (!CALM) { const t = this.t; cam.rotateY((Math.sin(t * .83) + Math.sin(t * 1.71 + 1.3) * .5 + Math.sin(t * 3.1 + 4) * .16) * .0034); cam.rotateX((Math.sin(t * .97 + 2.1) + Math.sin(t * 2.03 + .4) * .45 + Math.sin(t * 3.7) * .14) * .0028); cam.rotateZ(Math.sin(t * .61 + .7) * .0026); } if (cam.fov !== f) { cam.fov = f; cam.updateProjectionMatrix(); }
  }
  stop() { if (this.end) return; this.end = 1; const A = this.A; A.q_ = []; A.line = null; A.audio.hush(); A.ui.say(null); A.ui.fade(() => { this.act.forEach(o => o.parent?.remove(o)); A.cine = null; A.dron = 0; A.pl.pin = false; A.pl.fov = 60; A.ui.film(false); this.cb(); }); }
}
