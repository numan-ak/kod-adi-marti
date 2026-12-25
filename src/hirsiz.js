// Simit hırsızları: ağzında yiyecek gören martılar peşine takılır, çevresine konup sokulur, boş anında kapıp kaçar. Kaçan kovalanıp yiyecek geri alınabilir
import * as THREE from 'three';
import { clamp, damp, wrapPi } from './util.js';
import { Gull } from './gull.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a, b) => a + Math.random() * (b - a);
export class Hirsiz {
  constructor(G) { this.G = G; this.k = []; this.on = 0; this.bek = 0; this.n = 0; }
  kur() { for (const c of [[.86, .86, .88], [.66, .58, .47]]) { const g = new Gull(1, Gull.mats(1, c)); g.root.scale.setScalar(rnd(.98, 1.08)); g.root.visible = false; this.G.scene.add(g.root); this.k.push({ g, i: this.k.length, st: null, pos: V3(), vel: V3(), yaw: 0, bk: 0, w: 0 }); } }
  basla() {
    if (!this.k.length) this.kur(); this.on = 1; this.n++; const P = this.G.pl.pos, a0 = Math.random() * 6.28; for (const b of this.k) { const a = a0 + b.i * 1.9; b.pos.set(P.x + Math.cos(a) * 24, P.y + rnd(9, 14), P.z + Math.sin(a) * 24); b.vel.set(-Math.cos(a) * 9, -1, -Math.sin(a) * 9); b.yaw = Math.atan2(b.vel.x, b.vel.z); b.st = 'gel'; b.a = Math.random() * 6.28; b.t = -b.i * 1.1; b.kv = 0; b.hav = 0; b.cry = 0; b.g.hold(null); b.g.g = b.g.fold = 0; b.g.root.visible = true; }
    this.G.audio.play('marti', .6, { d: this.k[0].pos, n: 1, e: .4 }); this.G.on.hirsiz?.();
  }
  // Kovala: d kadar yakındakiler sıçrar. İkinci kez kovulan gider
  kov(d = 1.7, sert = 1) { let n = 0; const p = this.G.pl.pos; for (const b of this.k) { if (!b.st || b.st === 'git') continue; const l = b.pos.distanceTo(p); if (l > d) continue; n = 1; if (b.st === 'tasi') { this.geri(b); continue; } b.kv += sert; b.v0 = b.pos.clone().sub(p).setY(0).normalize(); if (b.kv >= 2) this.gitsin(b); else { b.st = 'kac'; b.t = 0; b.yv = 3.2; } this.G.on.tuy?.(b.pos, sert > 1 ? 7 : 2); this.G.audio.play('marti', .4, { d: b.pos, n: 4 + (Math.random() * 2 | 0), t: .35, r: 1.15 }); } return n; }
  gitsin(b) { b.st = 'git'; b.t = 0; b.v0 = (b.v0 || V3(1, 0, 0)).clone(); }
  yemYeri() { return this.G.yem.m.getWorldPosition(V3()); }
  // Kapış: yiyecek hırsızın gagasına geçer
  kap(b) {
    const G = this.G, Y = G.yem, tur = Y.tur, n = Y.n; G.pl.g.act = null; Y.kirinti(this.yemYeri(), 8); Y.birak(); Y.kd = Y.kp = 0; const m = new THREE.Mesh(Y.kat[tur][Math.min(n, Y.kat[tur].length - 1)], Y.mat); m.castShadow = true; m.scale.copy(Y.m.scale); m.position.set(0, tur ? -.012 : -.066, 0); m.rotation.y = .5; b.g.hold(m); b.yem = [tur, n]; b.st = 'tasi'; b.t = 0; b.v0 = b.pos.clone().sub(G.pl.pos).setY(0).normalize(); b.v0.applyAxisAngle(V3(0, 1, 0), rnd(-.7, .7));
    G.audio.play('kumas', .5, { r: 1.5 }); G.audio.play('marti', .7, { d: b.pos, n: 1, e: .4, r: 1.08 }); G.on.kapti?.(); for (const o of this.k) if (o !== b && o.st && o.st !== 'git') { o.st = 'pes'; o.t = 0; o.pe = b; }
  }
  geri(b) { const Y = this.G.yem; if (Y.st) return; b.g.hold(null); [Y.tur, Y.n] = b.yem; Y.st = 'tut'; Y.bek = 0; Y.tak(); Y.kirinti(this.yemYeri(), 6); this.G.pl.g.play('peck', .25); this.gitsin(b); this.bek = 40; this.G.on.geri?.(); }
  // Zemin yoklaması pahalı: her kuş için saniyede sekiz kez yapılır, arada son sonuç kullanılır
  zem(b, x, z, a, c) { if (b.zt == null || b.zt <= 0 || b.zs !== b.st) { b.zt = .125; b.zs = b.st; b.zh = this.G.pl.probe(x, z, a, c); } return b.zh; }
  // mode: havada kanatla, yerde yürüyerek
  ucur(b, dt, tg, hiz, k = 2.6) { const q = tg.clone().sub(b.pos), l = q.length(); q.setLength(Math.min(hiz, l * 3 + .6)); b.vel.lerp(q, 1 - Math.exp(-k * dt)); b.pos.addScaledVector(b.vel, dt); const h = b.st === 'gel' && this.G.pl.state === 'perch' ? null : this.zem(b, b.pos.x, b.pos.z, b.pos.y + 1.2, b.pos.y - 1.5); if (h && b.pos.y < h.y + .12) { b.pos.y = h.y + .12; b.vel.y = Math.max(b.vel.y, 1); } if (b.vel.x ** 2 + b.vel.z ** 2 > .6) { const e = wrapPi(Math.atan2(b.vel.x, b.vel.z) - b.yaw); b.yaw += clamp(e, -5 * dt, 5 * dt); b.bk = damp(b.bk, clamp(e, -.7, .7), 5, dt); } b.hv = 1; }
  update(dt, t) {
    const G = this.G, P = G.pl, Y = G.yem, ok = !!G.on.serbest?.(); this.bek -= dt;
    if (!this.on) { if (ok && Y.st === 'tut' && Y.tt > 1.2 && this.bek < 0 && P.state !== 'dead' && P.pos.y < 40) { this.bek = 30; if (!this.n || Math.random() < .6) this.basla(); } return; }
    const var_ = Y.st === 'tut' || Y.st === 'ye'; if (G.on.ates?.() && this.k.some(b => b.st && b.st !== 'git' && b.pos.distanceTo(P.pos) < 1.6)) G.on.gaga?.();
    let canli = 0; for (const b of this.k) {
      if (!b.st) continue; canli = 1; b.t += dt; b.zt -= dt; b.hv = 0; b.cry -= dt; const p = P.pos, dx = p.x - b.pos.x, dz = p.z - b.pos.z, d = Math.hypot(dx, dz, p.y - b.pos.y), yerde = P.state === 'perch'; let walk = 0;
      if (!ok && b.st !== 'git') { if (b.st === 'tasi') b.g.hold(null); this.gitsin(b); }
      if (!var_ && b.st !== 'git' && b.st !== 'tasi' && b.st !== 'pes') { b.v0 = V3(-dx, 0, -dz).normalize(); this.gitsin(b); }
      if (b.cry < 0 && b.st !== 'git') { b.cry = rnd(2.2, 4.5); G.audio.play('marti', .34, { d: b.pos, r: rnd(1, 1.16), e: .3 }); if (b.st === 'yer') b.g.play('call', 1.2); }
      if (b.st === 'gel') {
        if (yerde) { const a = b.a, r = 1.75, tg = V3(p.x + Math.cos(a) * r, 0, p.z + Math.sin(a) * r), h = this.zem(b, tg.x, tg.z, p.y + .7, p.y - .9), l = Math.hypot(tg.x - b.pos.x, tg.z - b.pos.z); if (!h) { b.a += dt * 2.5; tg.y = p.y + 2.6; this.ucur(b, dt, tg, 11); } else { tg.y = h.y + Math.min(3, l * .35); this.ucur(b, dt, tg, clamp(l * 1.7, 2.2, 15), 3.4); if (l < .3 && b.pos.y - h.y < .5) { b.st = 'yer'; b.t = 0; b.bekl = rnd(1.3, 2.8) + b.i * .9; b.pos.y = h.y; b.vel.set(0, 0, 0); G.audio.step(1); } } }
        else { const f = Y.m.getWorldPosition(V3()), l = f.distanceTo(b.pos); this.ucur(b, dt, f.addScaledVector(P.vel, .12).add(V3(Math.sin(t * 2 + b.i * 3) * .35, .1, Math.cos(t * 2 + b.i * 3) * .35)), Math.max(17, 0), 3); b.hav = l < 1.1 ? b.hav + dt : Math.max(0, b.hav - dt * .5); if (b.hav > .9) this.kap(b); else if (l > 90) this.gitsin(b); }
      } else if (b.st === 'yer') {
        if (!yerde) { b.st = 'gel'; b.t = 0; b.vel.set(0, 3, 0); continue; }
        const w = Math.atan2(dx, dz); b.yaw += clamp(wrapPi(w - b.yaw), -6 * dt, 6 * dt); const hd = b.t < b.bekl ? 1.45 + Math.sin(t * .9 + b.i * 2) * .25 : 1.05; let v = clamp((Math.hypot(dx, dz) - hd) * 2, -.7, 1.1); if (Math.abs(v) < .12) v = 0; // yaklaşır, geri çekilir, yan yan dolanır
        const yan = Math.sin(t * .7 + b.i * 2.4) > .2 ? .42 : 0, s = b.i ? 1 : -1, l = Math.hypot(dx, dz) || 1, nx = b.pos.x + (dx * v + dz * yan * s) / l * dt, nz = b.pos.z + (dz * v - dx * yan * s) / l * dt, h = this.zem(b, nx, nz, b.pos.y + .35, b.pos.y - .5); if (h) { b.pos.set(nx, damp(b.pos.y, h.y, 14, dt), nz); walk = Math.min(1, Math.hypot(v, yan) * .9); }
        if (P.gs > 2 && d < 1.05) this.kov(1.1, 1); else if (d > 5) { b.st = 'gel'; b.t = 0; b.vel.set(0, 2.5, 0); } else if (b.t > b.bekl && b.st === 'yer') { b.st = 'hamle'; b.t = 0; b.p0 = b.pos.clone(); b.kp = 0; G.audio.flap(.8); }
      } else if (b.st === 'hamle') { // sıçrayıp gagayı yiyeceğe uzatır
        if (!var_) { b.st = 'yer'; b.t = 0; b.bekl = 2; continue; } const f = this.yemYeri(), u = clamp(b.t / .42), q = V3(f.x - b.p0.x, 0, f.z - b.p0.z), l = q.length(); q.setLength(Math.max(0, l - .32)); if (u < 1) { b.pos.set(b.p0.x + q.x * u, b.p0.y + (Math.max(0, f.y - b.p0.y - .2) * u) + Math.sin(u * Math.PI) * .16, b.p0.z + q.z * u); b.yaw += wrapPi(Math.atan2(f.x - b.pos.x, f.z - b.pos.z) - b.yaw) * Math.min(1, dt * 14); b.flp = 1; if (!b.kp && u > .5) { b.kp = 1; b.g.play('peck', .3); } }
        else { const m = Math.hypot(b.pos.x - f.x, b.pos.z - f.z); if (m < .6 && Math.abs(b.pos.y - f.y) < .7 && P.g.act?.n !== 'vur') this.kap(b); else { b.st = 'yer'; b.t = 0; b.bekl = rnd(1, 2); } }
      } else if (b.st === 'kac') { // kovulunca kanat çırpıp geri sıçrar
        b.pos.addScaledVector(b.v0, dt * 3.4); b.yv -= 9.8 * dt; b.pos.y += b.yv * dt; b.flp = 1; const h = this.zem(b, b.pos.x, b.pos.z, b.pos.y + .6, b.pos.y - .8); if (b.yv < 0 && h && b.pos.y <= h.y + .02) { b.pos.y = h.y; b.st = 'yer'; b.t = 0; b.bekl = rnd(2, 3.4); } else if (b.t > 1.6) this.gitsin(b);
      } else if (b.st === 'tasi') { // kapan kaçar; üstüne yetişirsen bırakır
        const a = b.t * .28, v = b.v0.clone().applyAxisAngle(V3(0, 1, 0), a), tg = b.pos.clone().addScaledVector(v, 12); tg.y = Math.max(p.y, 2) + 3.5 + Math.min(6, b.t * .7) + Math.sin(b.t * 1.7) * 1.2; this.ucur(b, dt, tg, 10.5, 2.2); if (b.t > .9 && d < 1.35 && !Y.st) this.geri(b); else if (b.t > 17 || d > 120) { b.g.hold(null); this.gitsin(b); }
      } else if (b.st === 'pes') { const o = b.pe; if (!o || o.st !== 'tasi') { b.v0 = V3(-dx, 0, -dz).normalize(); this.gitsin(b); } else this.ucur(b, dt, o.pos.clone().addScaledVector(o.vel, -.12).add(V3(0, .4, 0)), 12.5, 2.6); }
      else if (b.st === 'git') { const tg = b.pos.clone().addScaledVector(b.v0, 14); tg.y = b.pos.y + 6; this.ucur(b, dt, tg, 13, 2); if (b.t > 7) { b.st = null; b.g.root.visible = false; b.g.hold(null); continue; } }
      const r = b.g.root, yr = b.st === 'yer', hop = b.st === 'hamle' || b.st === 'kac', sp = b.vel.length(); if (!b.hv) b.bk = damp(b.bk, 0, 6, dt); r.position.copy(b.pos); r.rotation.set(b.hv ? -Math.atan2(b.vel.y, 8) * .6 : 0, b.yaw + Math.PI, -b.bk, 'YXZ'); const fr = b.hv && sp < 6 && b.st === 'gel' ? 1 : 0;
      if (r.position.distanceToSquared(G.cam ? G.cam.position : p) < 6400) b.g.animate(dt, t, { mode: yr || hop ? 'ground' : 'air', flap: hop ? 1 : b.hv ? clamp(.42 + b.vel.y * .14 + (sp < 9 ? .4 : 0)) : 0, open: hop ? 1 : 0, flop: 0, dive: 0, hov: 0, alert: yr ? .8 : 0, cry: b.cry > 2 && b.t < 1, roll: 0, pitch: 0, speed: sp, brake: fr * .8, walk, slope: null, paddle: 0, fp: false });
    }
    if (!canli) { this.on = 0; this.bek = Math.max(this.bek, 22); }
  }
  temizle() { for (const b of this.k) { b.st = null; b.g.hold(null); b.g.root.visible = false; } this.on = 0; this.bek = 12; }
}
