// Yaşayan dünya: parçacıklar, gagalama, tezgâhtan simit kapma, yerdeki yemler
import * as THREE from 'three';
import { clamp, rng, patch, U } from './util.js';
import { waveY } from './water.js';
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };

export function simitGeo() {
  const g = new THREE.TorusGeometry(.17, .052, 10, 28), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(y, x), tw = Math.sin(a * 9 + Math.atan2(z, Math.hypot(x, y) - .17) * 2) * .006; const k = 1 + tw / .17; p.setXYZ(i, x * k, y * k, z * (1 + tw * 6)); const s = Math.sin(i * 12.9) * .5 + .5; c.push(...(s > .72 ? [.86, .68, .42] : [.46 + s * .1, .20 + s * .06, .055])); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g;
}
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
    Object.assign(this, { scene, pl: player, life, audio, ui }); this.r = rng(Date.now() & 0xffff); this.parts = new Parts(scene); this.held = 0; this.now = 0; this.fcT = 0;
    const sm = this.sm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }), { key: 'simit', emissive: 'totalEmissiveRadiance+=diffuseColor.rgb*(uAmb*.25+uNight*.5);' }), sg = this.sg = simitGeo(); this.simHeld = new THREE.Mesh(sg, sm); this.simHeld.scale.setScalar(.33); this.simHeld.rotation.x = 1.2; this.simHeld.position.y = -.035;
    const fm = patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .3 }), { key: 'fish' }), fg = fishGeo(); this.food = []; const bg = new THREE.TorusGeometry(.055, .017, 8, 12, 1.5); { const p = bg.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const k = Math.sin(i * 12.9) * .5 + .5; c.push(...(k > .7 ? [.86, .68, .42] : [.50, .24, .07])); } bg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); bg.translate(-.03, -.03, 0); } this.fgeo = [bg, fg]; this.fmat = [sm, fm];
    const ev = player.ev; ev.splash = (x, z, k, big) => { if (k > .3 || this.now - (this.ls || 0) > .16) { this.ls = this.now; this.parts.splash(x, z, k * (big ? 1 : .3), this.now); if (big || k > .3) audio.splash(clamp(k, .1, 1)); else audio.play('yuz', .25, { t: .25, r: 1.3 }); } }; ev.land = () => { this.clearFood(); this.fcT = .5; audio.cloth(.3); audio.step(1); }; ev.launch = () => { audio.flap(1.4); audio.cloth(.25); this.clearFood(); }; ev.hop = () => audio.flap(); ev.step = h => audio.step(player.run > .5, U.uWet.value > .5);
  }
  hold(m, t) { this.pl.g.hold(m); this.held = t; }
  clearFood() { this.food.forEach(f => f.m.parent?.remove(f.m)); this.food = []; }
  scatter() { const pl = this.pl, P = pl.pos; if (pl.pin || pl.state !== 'perch') return; this.fc = P.clone(); for (let k = 0; k < 26 && this.food.length < 3; k++) { const a = this.r() * 6.28, d = 1.1 + this.r() * 2.7, x = P.x + Math.cos(a) * d, z = P.z + Math.sin(a) * d, h = pl.probe(x, z, P.y + .5, P.y - .5); if (!h || h.ny < .93) continue; const i = this.r() < .68 ? 0 : 1, m = new THREE.Mesh(this.fgeo[i], this.fmat[i]); m.castShadow = true; if (i) m.scale.setScalar(.75); const o = pl.perchO?.o; m.rotation.set(i ? 0 : -Math.PI / 2, i ? this.r() * 6.28 : 0, i ? 1.5 : this.r() * 6.28); if (o) { const q = o.m.position, c = Math.cos(o.yaw), s = Math.sin(o.yaw), dx = x - q.x, dz = z - q.z; m.position.set(dx * c - dz * s, h.y - q.y + .018, dx * s + dz * c); o.m.add(m); } else { m.position.set(x, h.y + .018, z); this.scene.add(m); } this.food.push({ m, i }); } }
  near() { const P = this.pl.pos, v = V3(); let b = null, bd = .8; for (const f of this.food) { const d = f.m.getWorldPosition(v).distanceTo(P); if (d < bd) { bd = d; b = f; } } return b; }
  // Yerdeki E: tezgâhtan kap ya da yem ye. Yapacak iş yoksa false
  snack() { const pl = this.pl, g = pl.g; if (g.act?.n === 'peck' || pl.hop) return true; const si = this.mey?.stealable(pl.pos) ?? -1; if (si >= 0) { this.mey.steal(si); g.play('peck', .5); this.hold(this.simHeld, 6); this.audio.shout(pl.pos); this.audio.ding(2); this.on.steal(); return true; } const f = this.near(); if (!f) return false; const v = f.m.getWorldPosition(V3()), dx = v.x - pl.pos.x, dz = v.z - pl.pos.z, d = Math.hypot(dx, dz); pl.yaw = Math.atan2(-dx, -dz); const k = Math.max(0, d - .36); pl.pos.x += dx / d * k; pl.pos.z += dz / d * k; if (pl.perchO) pl.toLocal(); pl.gs = 0; g.play('peck', .62); this.bite = { f, t: .30 }; return true; }
  eat(f) { this.food.splice(this.food.indexOf(f), 1); f.m.parent.remove(f.m); this.audio.play('ye', .5); this.audio.ding(0); this.on.eat(); }
  hint() { const pl = this.pl; return pl.state === 'perch' && !pl.pin && !pl.cover ? this.mey?.stealable(pl.pos) >= 0 ? 'steal' : this.near() ? 'peck' : null : null; }
  update(dt, t) {
    this.now = t; const P = this.pl.pos; if (this.held > 0 && (this.held -= dt) <= 0) this.pl.g.hold(null);
    if (this.pl.state === 'perch') { if (this.fcT > 0 && (this.fcT -= dt) <= 0) this.scatter(); else if (this.fc && this.fcT <= 0 && !this.pl.perchO && !this.pl.pin && Math.hypot(P.x - this.fc.x, P.z - this.fc.z) > 9) { this.clearFood(); this.scatter(); } } if (this.bite && (this.bite.t -= dt) <= 0) { const f = this.bite.f; this.bite = null; if (f && this.food.includes(f)) this.eat(f); }
    this.parts.update(dt); if (this.pl.flapA > .25 && this.pl.state !== 'perch') { const ph = Math.floor(this.pl.g.phase / 6.283); if (ph !== this.lp) { this.lp = ph; this.audio.flap(.55 + this.pl.flapA * .5); } }
  }
}
