// Yaşayan dünya: parçacıklar, gagalama, tezgâhtan simit kapma, yerdeki yemler
import * as THREE from 'three';
import { clamp, rng, patch, U } from './util.js';
import { waveY } from './water.js';
import { Hirsiz } from './hirsiz.js'; import { Yem, simitGeo } from './yem.js'; export { simitGeo };
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };

export function fishGeo() { const g = new THREE.SphereGeometry(1, 12, 8).toNonIndexed(), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const w = z < -.55 ? .35 + (-.55 - z) * 1.6 : 1; p.setXYZ(i, x * .028 * (z < -.55 ? .4 : 1), y * .055 * w, z * .17); c.push(...(y > .25 ? [.12, .22, .32] : [.72, .78, .82])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }

class Parts { // su ve toz parçacıkları
  constructor(scene, n = 700) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.a = new Float32Array(n * 2); const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('al', new THREE.BufferAttribute(this.a, 2)); this.p.fill(-99);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: 'attribute vec2 al; varying float vA; void main(){ vA=al.x; vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_PointSize=clamp(al.y*700./-p.z,1.,90.); }', fragmentShader: 'varying float vA; uniform vec3 uAmb,uSunCol; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(uAmb*.75+uSunCol*.14,smoothstep(1.,.1,d)*vA);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    this.o = new THREE.Points(g, m); this.o.frustumCulled = false; scene.add(this.o);
  }
  add(x, y, z, vx, vy, vz, life, s) { const i = this.i = (this.i + 1) % this.n; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.a.set([life, s], i * 2); }
  splash(x, z, k, t) { const y = waveY(x, z, t), n = 14 + k * 60 | 0; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.random(), s = (.6 + r * 2.4) * (.5 + k); this.add(x + Math.cos(a) * .15, y + .05, z + Math.sin(a) * .15, Math.cos(a) * s * .8, (1.5 + Math.random() * 5) * (.4 + k * .8), Math.sin(a) * s * .8, .8 + Math.random() * .3, .03 + Math.random() * .09 * (1 + k)); } }
  update(dt) { const { p, v, a, n } = this; for (let i = 0; i < n; i++) { if (a[i * 2] <= 0) continue; a[i * 2] -= dt * .95; v[i * 3 + 1] -= 9.8 * dt; for (let k = 0; k < 3; k++) p[i * 3 + k] += v[i * 3 + k] * dt; a[i * 2 + 1] += dt * .06; if (p[i * 3 + 1] < -.2 || a[i * 2] <= 0) { a[i * 2] = 0; p[i * 3 + 1] = -99; } } this.g.attributes.position.needsUpdate = this.g.attributes.al.needsUpdate = true; }
}

export class Game {
  constructor(scene, player, life, audio, ui) {
    Object.assign(this, { scene, pl: player, life, audio, ui }); this.r = rng(Date.now() & 0xffff); this.parts = new Parts(scene); this.now = 0; this.fcT = 0;
    const sm = this.sm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), { key: 'simit', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(uAmb*.25+uNight*.5);' }), sg = this.sg = simitGeo(); this.yem = new Yem(this, sm); this.hirsiz = new Hirsiz(this);
    const fm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .3 }), { key: 'fish' }), fg = fishGeo(); this.food = []; const bg = new THREE.TorusGeometry(.055, .017, 8, 12, 1.5); { const p = bg.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = Math.sin(i * 12.9) * .5 + .5; c.push(...(k > .7 ? [.86, .68, .42] : [.50, .24, .07])); } bg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); bg.translate(-.03, -.03, 0); } this.fgeo = [bg, fg]; this.fmat = [sm, fm];
    const ev = player.ev; ev.splash = (x, z, k, big) => { if (k > .3 || this.now - (this.ls || 0) > .16) { this.ls = this.now; this.parts.splash(x, z, k * (big ? 1 : .3), this.now); if (big || k > .3) audio.splash(clamp(k, .1, 1)); else audio.play('yuz', .25, { t: .25, r: 1.3 }); } }; ev.land = () => { this.clearFood(); this.fcT = .5; audio.cloth(.3); audio.step(1); }; ev.launch = () => { audio.flap(1.4); audio.cloth(.25); this.clearFood(); }; ev.hop = () => audio.flap(); ev.step = h => audio.step(player.run > .5, U.uWet.value > .5);
  }
  clearFood() { this.food.forEach(f => f.m.parent?.remove(f.m)); this.food = []; }
  scatter() { const pl = this.pl, P = pl.pos; if (this.yem.st || pl.pin || pl.state !== 'perch') return; this.fc = P.clone(); for (let k = 0; k < 26 && this.food.length < 3; k++) { const a = this.r() * 6.28, d = 1.1 + this.r() * 2.7, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, h = pl.probe(x, z, P.y + .5, P.y - .5); if (!h || h.ny < .93) continue; const i = this.r() < .68 ? 0 : 1, m = new THREE.Mesh(this.fgeo[i], this.fmat[i]); m.castShadow = true; if (i) m.scale.setScalar(.75); const o = pl.perchO?.o; m.rotation.set(i ? 0 : -Math.PI / 2, i ? this.r() * 6.28 : 0, i ? 1.5 : this.r() * 6.28); if (o) { const q = o.m.position, c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = x - q.x, dz = z - q.z; m.position.set(dx * c - dz * s, h.y - q.y + .018, dx * s + dz * c); o.m.add(m); } else { m.position.set(x, h.y + .018, z); this.scene.add(m); } this.food.push({ m, i }); } }
  near() { const P = this.pl.pos, v = V3(); let b = null, bd = .8; for (const f of this.food) { const d = f.m.getWorldPosition(v).distanceTo(P); if (d < bd) { bd = d; b = f; } } return b; }
  // Yerdeki E: tezgâhtan kap, elindekini ye ya da yerdeki yemi yut. Yapacak iş yoksa false
  snack() { const pl = this.pl, g = pl.g; if (g.act?.n === 'peck' || g.act?.n === 'kopar' || pl.hop || pl.oto) return true; if (this.yem.st) return this.yem.ye(); const si = this.mey?.stealable(pl.pos) ?? -1; if (si >= 0) { this.yem.kap(si); return true; } const f = this.near(); if (!f) return false; const v = f.m.getWorldPosition(V3()), dx = v.x - pl.pos.x, dz = v.z - pl.pos.z, d = Math.hypot(dx, dz) || 1; pl.yaw = Math.atan2(-dx, -dz); const k = d - .36; pl.pos.x += dx / d * k; pl.pos.z += dz / d * k; if (pl.perchO) pl.toLocal(); pl.gs = 0; g.play('kopar', 1.05); g.act.yut = 1; this.bite = { f, a: g.act, k: 0 }; return true; }
  // Lokma: gagaya alınır, baş geriye atılır, yutulur
  lokma() { const b = this.bite, g = this.pl.g, f = b.f, u = b.a.t / b.a.d; if (g.act !== b.a && u < .85) { this.bite = null; if (b.k) g.hold(null); return; } if (!b.k && u > .26) { b.k = 1; if (!this.food.includes(f)) { this.bite = null; return; } this.food.splice(this.food.indexOf(f), 1); const m = f.m; m.parent.remove(m); m.position.set(0, 0, f.i ? .02 : .01); m.rotation.set(0, f.i ? Math.PI / 2 : .4, 0); g.hold(m); this.audio.play('tik', .2, { r: .8 }); } if (b.k === 1 && u > .62) { const e = clamp((u - .62) / .25); if (f.i) f.m.rotation.y = Math.PI / 2 * (1 - Math.min(1, e * 2.2)); f.m.position.z = .02 - .15 * e * e; } if (u > .87) { g.hold(null); this.bite = null; this.audio.play('ye', .4); this.on.eat(16, 1); } }
  hint() { const pl = this.pl; if (pl.state !== 'perch' || pl.pin || pl.cover || pl.oto) return null; if (this.yem.st) return this.yem.st === 'tut' && !this.on.kavga?.() ? 'peck' : null; const s = this.mey?.stealable(pl.pos) ?? -1; return s >= 0 ? ['steal', 'steal1', 'steal2'][this.mey.tur(s)] : this.near() ? 'peck' : null; }
  // Sudan çıkan martı silkelenir, damlalar saçılır
  silkin(dt) {
    const pl = this.pl, g = pl.g, a = g.act; if (g.isl < .6 || U.uWet.value > .3) { this.sk = 0; if (!(a?.n === 'shake' && this.dm > 0)) return; } if (pl.state !== 'perch' || pl.pin) { this.sk = 0; return; }
    if (a?.n === 'shake') { if (!this.dm) { this.dm = 1; this.audio.play('kumas', .5, { r: 1.7 }); } const p = pl.pos, k = Math.sin(a.t / a.d * Math.PI); for (let i = 0; i < 3; i++) if (Math.random() < k) { const w = Math.random() * 6.28, s = 1.2 + Math.random() * 1.8; this.parts.add(p.x + Math.cos(w) * .12, p.y + .2 + Math.random() * .16, p.z + Math.sin(w) * .12, Math.cos(w) * s, .8 + Math.random() * 1.8, Math.sin(w) * s, .55, .012 + Math.random() * .016); } g.isl = Math.max(.3, g.isl - dt * .5); if (a.t > a.d - .06) this.dm = 0; }
    else if (!a && pl.gs < .1 && !pl.cover && !this.on.kavga?.() && (this.sk = (this.sk || 0) + dt) > .45) { this.sk = 0; g.play('shake', 1.15); }
  }
  update(dt, t) {
    this.now = t; const P = this.pl.pos; this.yem.update(dt, t); this.hirsiz.update(dt, t); this.silkin(dt);
    if (this.pl.state === 'perch') { if (this.fcT > 0 && (this.fcT -= dt) <= 0) this.scatter(); else if (this.fc && this.fcT <= 0 && !this.bite && !this.pl.perchO && !this.pl.pin && Math.hypot(P.x - this.fc.x, P.z - this.fc.z) > 9) { this.clearFood(); this.scatter(); } } if (this.bite) this.lokma();
    this.parts.update(dt); if (this.pl.flapA > .25 && this.pl.state !== 'perch') { const ph = Math.floor(this.pl.g.phase / 6.283); if (ph !== this.lp) { this.lp = ph; this.audio.flap(.55 + this.pl.flapA * .5); } }
  }
}
