// Uçuş fiziği, çarpışma, konma, kamera, girdiler
import * as THREE from 'three';
import { clamp, lerp, damp, smooth, wrapPi } from './util.js';
import { surface, ground, solidTop, slabs, sdf, ll } from './geo.js';
import { waveY } from './water.js';
import { E, px } from './ekran.js';
import { perches } from './landmarks.js';
const CALM = matchMedia('(prefers-reduced-motion:reduce)').matches, G = 9.81, V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const thermals = [[...ll(28.9738, 41.0165), 55, 3.4], [...ll(28.9741, 41.0258), 60, 4], [...ll(28.964, 41.0155), 75, 4], [...ll(28.979, 41.007), 80, 3.6], [...ll(29.015, 41.025), 80, 3.6], [...ll(28.984, 41.012), 70, 3.4]];

export class Input {
  constructor(el) {
    this.el = el; this.k = {}; this.x = this.y = 0; this.flap = this.dive = this.fire = this.zoom = false; this.joy = null; this.bak = new Map(); this.bz = 9; this.btn = {}; this.on = {}; this.touch = matchMedia('(pointer:coarse)').matches; this.enabled = false; this.invert = false; this.sens = 1; this.mx = this.my = 0; this.cx = this.cy = 0; this.locked = false;
    const code = e => { const c = e.code; if (this.enabled && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(c)) e.preventDefault(); return c; };
    addEventListener('keydown', e => { if (e.target.closest?.('input,select')) return; const c = code(e); if (!e.repeat) this.press(c); this.k[c] = 1; }); addEventListener('keyup', e => { this.k[e.code] = 0; }); addEventListener('blur', () => { this.k = {}; this.mf = false; this.btn = {}; this.bosalt(); });
    document.addEventListener('pointerlockchange', () => { const l = document.pointerLockElement === el; if (this.locked && !l && this.enabled) this.on.unlock?.(); this.locked = l; if (l) { this.lk = 1; this.cur = 0; } }); document.addEventListener('pointerlockerror', () => { if (!this.lk) this.nolock = 1; });
    addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !this.enabled) return; this.pad = 0; if (this.locked) { this.mx += clamp(e.movementX, -160, 160); this.my += clamp(e.movementY, -160, 160); } else { this.cx = e.clientX / E.W * 2 - 1; this.cy = e.clientY / E.H * 2 - 1; this.cur = 1; } }); document.addEventListener('pointerleave', () => { this.cx = this.cy = 0; });
    el.addEventListener('pointerdown', e => { if (!this.enabled) return; if (e.pointerType === 'mouse') { if (!this.locked) this.lock(); if (e.button === 0) this.mf = true; if (e.button === 2) this.mz = true; if (e.button === 1) { e.preventDefault(); this.press('KeyF'); } return; } el.setPointerCapture?.(e.pointerId); const q = px(e); if (q.x > E.W * .45) this.bak.set(e.pointerId, q); else { this.joy = { id: e.pointerId, ...q, dx: 0, dy: 0 }; this.on.joy?.(this.joy); } });
    addEventListener('pointerup', e => { if (e.pointerType === 'mouse') { if (e.button === 0) this.mf = false; if (e.button === 2) this.mz = false; } }); el.addEventListener('wheel', e => { if (!this.enabled) return; e.preventDefault(); const n = performance.now(); if (n - (this.wt || 0) > 130) { this.wt = n; this.on.wheel?.(Math.sign(e.deltaY)); } }, { passive: false });
    el.addEventListener('pointermove', e => { const j = this.joy; if (j && j.id === e.pointerId) { const q = px(e); let a = (q.x - j.x) / 58, b = (q.y - j.y) / 58; const l = Math.hypot(a, b); if (l > 1) { j.x += a * (1 - 1 / l) * 58; j.y += b * (1 - 1 / l) * 58; a /= l; b /= l; } j.dx = a; j.dy = b; this.on.joy?.(j); } this.drag(e); }); const up = e => { if (this.joy?.id === e.pointerId) { this.joy = null; this.on.joy?.(null); } this.bak.delete(e.pointerId); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); for (const n of ['touchend', 'touchcancel']) document.addEventListener(n, e => { if (!e.touches.length) this.bosalt(); }, { passive: true }); el.addEventListener('contextmenu', e => e.preventDefault());
  }
  // Sağ taraftaki her parmak bakışı çevirir; ateşe basılı tutmak öbür parmağı öldürmez
  drag(e) { const o = this.bak.get(e.pointerId); if (!o) return; const q = px(e), a = q.x - o.x, b = q.y - o.y; if (Math.abs(a) + Math.abs(b) > .5) this.bz = 0; this.mx += a * 2.6; this.my += b * 2.3; o.x = q.x; o.y = q.y; }
  // Ekranda parmak kalmadıysa hiçbir şey basılı kalamaz
  bosalt() { if (this.joy) { this.joy = null; this.on.joy?.(null); } this.bak.clear(); if (this.touch) { this.btn = {}; this.on.bos?.(); } }
  lock() { if (this.nolock || this.touch) return; try { const p = this.el.requestPointerLock?.(); p?.then?.(() => { this.lk = 1; }, () => { if (!this.lk) this.nolock = 1; }); } catch { this.nolock = 1; } }
  unlock() { if (this.locked) { const e = this.enabled; this.enabled = false; document.exitPointerLock?.(); this.locked = false; this.enabled = e; } }
  press(c) { this.on.key?.(c); }
  read() {
    const k = this.k; let x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0), y = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0), fl = k.Space, dv = k.ShiftLeft || k.ShiftRight, fr = this.mf || k.Enter || this.btn.fire, zm = this.mz;
    if (this.joy) { const { dx, dy } = this.joy, l = Math.hypot(dx, dy); if (l > .08) { const k = Math.pow(Math.min(1, (l - .08) / .84), 1.25) / l; x += dx * k; y -= dy * k; } }
    let gp = null; if (!this.noPad) try { gp = navigator.getGamepads?.()[0]; } catch { this.noPad = 1; } // iframe izni yoksa oyun kolu kapanır
    if (gp?.connected) { if (gp.axes.some(a => Math.abs(a) > .3) || gp.buttons.some(b => b.pressed)) this.pad = 1; const d = v => Math.abs(v) < .14 ? 0 : v, b = i => gp.buttons[i]?.pressed; x += d(gp.axes[0]); y -= d(gp.axes[1]); this.mx += d(gp.axes[2] || 0) * 17; this.my += d(gp.axes[3] || 0) * 13; fl ||= b(0); dv ||= b(4); fr ||= b(7); zm ||= b(6); [[2, 'KeyE'], [3, 'Wheel'], [5, 'Wheel'], [1, 'KeyF'], [9, 'Escape'], [8, 'KeyR']].forEach(([i, c]) => { const p = b(i); if (p && !(this.gb ||= {})[i]) c === 'Wheel' ? this.on.wheel?.(1) : this.press(c); (this.gb ||= {})[i] = p; }); }
    this.x = clamp(x, -1, 1); this.y = clamp(y, -1, 1); this.flap = !!(fl || this.btn.flap); this.dive = !!(dv || this.btn.dive); this.fire = !!fr; this.zoom = !!zm;
  }
}

const _g = V3();
export class Player {
  constructor(gull) {
    this.g = gull; this.pos = V3(...[ll(28.9800, 41.0202)].flatMap(p => [p[0], 26, p[1]])); this.yaw = 0; this.pitch = 0; this.roll = 0; this.v = 15; this.state = 'fly'; this.vel = V3(); this.flapA = 0; this.diveA = 0; this.brake = 0; this.cd = 0; this.air = 0; this.fp = false; this.wind = V3(); this.ev = {}; this.camP = V3(); this.camQ = new THREE.Quaternion(); this.look = V3(); this.shake = 0; this.fov = 62; this.airT = 0; this.maxH = 0; this.stand = 0; this.camY = 0; this.gs = 0; this.full = .6; this.slope = [0, 0]; this.aim = { y: 0, p: 0 }; this.crouch = 0; this.peek = 0; this.cover = null; this.wet = 0; this.sinkT = 0; this.shootT = 0; this.sv = V3(); this.fl = 0; this.flv = [0, 0]; this.sq = 0; this.gl = 0;
  }
  aimDir(o = V3()) { const { y, p } = this.aim; return o.set(-Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)); }
  // Fare, imleç, parmak ya da oyun kolu ile bakış yönü
  steer(dt, inp) {
    const A = this.aim, T = this.asT, soft = inp.touch || inp.pad, yk_ = T ? (soft ? smooth(.20, .06, T.a) : T.a < .07 ? 1 : 0) : 0, s = .0021 * inp.sens * (inp.zoom ? .6 : 1) * (1 - .42 * yk_), v = inp.invert ? -1 : 1, moved = Math.abs(inp.mx) + Math.abs(inp.my); A.y -= inp.mx * s; A.p -= inp.my * s * v; inp.mx = inp.my = 0; const fly = this.state === 'fly';
    if (!inp.locked && !inp.touch && inp.cur) { const d = q => { const m = Math.max(0, Math.abs(q) - .22) / .78; return Math.sign(q) * m * m; }; A.y -= d(inp.cx) * 3.4 * dt; A.p = clamp(A.p - d(inp.cy) * v * 2.2 * dt, -1.2, 1.1); }
    if (T) { const K = this.asK ?? 1, cone = (soft ? (inp.fire ? .55 : .15) : inp.fire ? .13 : 0) * K, r = (soft ? (inp.fire ? 9 : 1.4) : 2.6) * K; if (T.a < cone) { const k = (1 - Math.exp(-r * dt)) * (soft ? smooth(cone, cone * .55, T.a) * clamp(1 - moved * (.016 / Math.max(dt, .004)) / 26) : 1 - .5 * T.a / cone); A.y += wrapPi(T.y - A.y) * k; A.p += (T.p - A.p) * k; } }
    if (inp.touch) { inp.bz += dt; this.tekP = damp(this.tekP || 0, inp.bz > .35 && !(T && inp.fire) ? 1 : 0, 5, dt); const a = Math.max(0, Math.abs(inp.x) - .18) / .82; A.y -= Math.sign(inp.x) * a * this.tekP * (fly ? 1.3 : 1) * dt; } // tek başparmakla da oynanır: çubuk yavaşça döndürür
    A.y = wrapPi(A.y); A.p = clamp(A.p, fly ? -1.3 : -1.1, fly ? 1.15 : 1.0);
  }
  fwd(o = V3()) { return o.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  // Üzerinde durulabilecek yüzey; [y, taban nesnesi]
  floor(x, z, y) {
    let h = surface(x, z), o = null; for (const s of slabs) { const dx = x - s.x, dz = z - s.z; if (dx * dx + dz * dz > (s.hl + s.hw) ** 2) continue; const c = Math.cos(s.rot), n = Math.sin(s.rot), lx = dx * c - dz * n, lz = dx * n + dz * c; if (Math.abs(lx) < s.hw && Math.abs(lz) < s.hl && s.y1 > h && y > s.y1 - 1.6) { h = s.y1; o = s; } } return [h, o];
  }
  land(y, s, perch) {
    this.state = 'perch'; this.v = 0; this.perchO = s?.o ? s : null; this.pin = !!perch; this.pitch = 0; this.roll = 0; this.hop = null; this.gs = 0; this.camY = this.yaw; this.G && (this.G.c = null); this.sq = clamp(.35 - this.vel.y * .12, .3, 1); this.sv.set(0, 0, 0);
    if (!this.pin && this.G) { const h = this.probe(this.pos.x, this.pos.z, y + 1.6, y - 3.5); if (h) y = h.y; this.pos.y = Math.max(y, Math.min(this.pos.y, y + 2.5)); this.stl = 1; } else this.pos.y = y;
    if (this.perchO) this.toLocal(); this.ev.land?.(perch);
  }
  // Vapur üstündeyken konum vapurun yerel uzayında tutulur
  toLocal() { const s = this.perchO, m = s.o.m.position, dx = this.pos.x - m.x, dz = this.pos.z - m.z, c = Math.cos(s.rot), n = Math.sin(s.rot); this.loc = [dx * c - dz * n, this.pos.y - m.y, dx * n + dz * c, wrapPi(this.yaw - s.rot)]; }
  fromLocal() { const s = this.perchO, m = s.o.m.position, [lx, ly, lz, a] = this.loc, c = Math.cos(s.rot), n = Math.sin(s.rot); this.pos.set(m.x + lx * c + lz * n, m.y + ly, m.z - lx * n + lz * c); this.yaw = s.rot + a; this.vel.set(s.vx, 0, s.vz); }
  probe(x, z, top, min) { // verilen dünya noktasındaki yüzey (vapurda yerel)
    const o = this.perchO?.o; if (o) { const m = o.m.position, dx = x - m.x, dz = z - m.z, r = this.perchO.rot, c = Math.cos(r), n = Math.sin(r), lx = dx * c - dz * n, lz = dx * n + dz * c; this.G.gather(lx, top - m.y - 1, lz, o.m); const h = this.G.down(lx, lz, top - m.y, min - m.y); return h && { y: h.y + m.y, nx: h.nx * c + h.nz * n, ny: h.ny, nz: -h.nx * n + h.nz * c }; }
    this.G.gather(x, top - 1, z); return this.G.down(x, z, top, min);
  }
  wall(x, y, z, dx, dz, len) { const o = this.perchO?.o; if (!o) return this.G.ray({ x, y, z }, { x: dx, y: 0, z: dz }, len); const m = o.m.position, r = this.perchO.rot, c = Math.cos(r), n = Math.sin(r), px = x - m.x, pz = z - m.z, h = this.G.ray({ x: px * c - pz * n, y: y - m.y, z: px * n + pz * c }, { x: dx * c - dz * n, y: 0, z: dx * n + dz * c }, len); return h && { k: h.k, nx: h.nx * c + h.nz * n, nz: -h.nx * n + h.nz * c }; }
  // ---- Yerde yürüme ----
  walk(dt, t, inp) {
    const P = this.pos, g = this.g; if (this.oto) { this.oto(dt, t); this.camY = this.aim.y; this.slope = [0, 0]; this.pose(dt, t); return; } if (this.perchO) this.fromLocal(); this.camY = this.aim.y; const ix = inp.x, iy = inp.y, mag = Math.min(1, Math.hypot(ix, iy)), busy = g.act?.n === 'peck'; this.run = damp(this.run || 0, inp.dive && mag > .1 ? 1 : 0, 6, dt);
    if (this.coverMove(dt, t, inp, mag)) return; const cy = this.camY; let want = 0; if (mag > .12 && !busy) { const dx = Math.cos(cy) * ix - Math.sin(cy) * iy, dz = -Math.sin(cy) * ix - Math.cos(cy) * iy, h = Math.atan2(-dx, -dz), e = wrapPi(h - this.yaw); if (this.shootT <= 0) this.yaw += clamp(e, -11 * dt, 11 * dt); want = mag * lerp(2.5, 5.2, this.run) * (Math.abs(e) > 1.3 && this.shootT <= 0 ? .25 : 1); if (this.shootT > 0) this.mv = h; if (this.pin) { this.launch(); return; } }
    this.gs = damp(this.gs, want, want > this.gs ? 7 : 11, dt); if (this.hop && !this.hop.air) this.gs = Math.max(this.gs, want); if (this.shootT > 0) this.yaw += clamp(wrapPi(this.aim.y - this.yaw), -14 * dt, 14 * dt); else this.mv = null;
    if (inp.flap && this.cd < 0) { if (this.nofly) { if (!this.hop) { this.hop = { v: 2.4 }; this.cd = .5; this.ev.hop?.(); } } else { this.launch(); return; } }
    const my = this.shootT > 0 && this.mv != null ? this.mv : this.yaw, fx = -Math.sin(my), fz = -Math.cos(my); let nx = P.x + fx * this.gs * dt, nz = P.z + fz * this.gs * dt;
    if (!this.pin && this.G) {
      this.probe(P.x, P.z, P.y + .3, P.y - 2); if (this.gs > .02) for (const h of [.10, .30]) { const w = this.wall(P.x, P.y + h, P.z, fx, fz, .24 + this.gs * dt); if (w) { let a = w.nx, b = w.nz; const l = Math.hypot(a, b) || 1; a /= l; b /= l; const d = fx * a + fz * b, q = this.gs * dt; nx = P.x + (fx - a * d) * q; nz = P.z + (fz - b * d) * q; if (this.wall(P.x, P.y + h, P.z, Math.sign(nx - P.x) * Math.abs(fx - a * d), Math.sign(nz - P.z) * Math.abs(fz - b * d), .2)) { nx = P.x; nz = P.z; } if (Math.abs(d) > .8) this.gs *= .5; break; } }
      const gr = this.probe(nx, nz, P.y + (this.hop ? .12 : .26), P.y - 3); const wet = !this.perchO && (!gr || gr.y < .1) && sdf(nx, nz) < 0;
      if (this.hop) { this.hop.v -= 7.5 * dt; P.x = nx; P.z = nz; P.y += this.hop.v * dt; this.flapA = damp(this.flapA, .75, 14, dt); if (this.hop.v < 0 && gr && P.y <= gr.y + .01) { P.y = gr.y; this.hop = null; this.ev.step?.(1); } else if (this.hop.v < -4.6) { this.perchO = null; this.launch(true); return; } }
      else if (this.stl && gr && P.y - gr.y > .02) { P.y = Math.max(gr.y, P.y - 3 * dt); this.brake = P.y - gr.y > .12 ? 1 : 0; this.gs = 0; if (P.y <= gr.y + .02) this.stl = 0; }
      else if (!gr || P.y - gr.y > 1.1 || wet) { if (this.gs > .1) { P.x = nx; P.z = nz; this.launch(true); return; } this.gs = 0; }
      else { P.x = nx; P.z = nz; P.y = P.y - gr.y > .3 ? Math.max(gr.y, P.y - 3.2 * dt) : damp(P.y, gr.y, 20, dt); this.slope[0] = damp(this.slope[0], -gr.nx / gr.ny, 8, dt); this.slope[1] = damp(this.slope[1], -gr.nz / gr.ny, 8, dt); this.brake = P.y - gr.y > .25 ? 1 : 0; }
    } else this.slope = [0, 0];
    if (!this.hop) this.flapA = damp(this.flapA, this.brake ? .7 : 0, 9, dt); this.stepA = (this.stepA || 0) + this.gs * dt; if (this.stepA > lerp(.16, .3, this.run)) { this.stepA = 0; this.ev.step?.(0); } if (this.perchO) this.toLocal(); this.vel.set(fx * this.gs, 0, fz * this.gs); this.pose(dt, t);
  }
  // ---- Siper: kutunun yüzüne yapış, ateş ederken başını uzat ----
  takeCover(b) { const c = Math.cos(b.rot), s = Math.sin(b.rot), dx = this.pos.x - b.x, dz = this.pos.z - b.z, lx = dx * c - dz * s, lz = dx * s + dz * c, ex = Math.abs(lx) - b.w / 2, ez = Math.abs(lz) - b.d / 2; this.cover = { b, ax: ex > ez ? 0 : 1, sg: Math.sign(ex > ez ? lx : lz) || 1, k: ex > ez ? lz : lx }; this.hop = null; this.gs = 0; this.ev.cover?.(1); }
  coverMove(dt, t, inp, mag) {
    const C = this.cover; if (!C) { this.crouch = damp(this.crouch, 0, 9, dt); this.peek = damp(this.peek, 0, 9, dt); return false; } const b = C.b, c = Math.cos(b.rot), s = Math.sin(b.rot), n = C.ax ? [s * C.sg, c * C.sg] : [c * C.sg, -s * C.sg], u = C.ax ? [c, -s] : [s, c], cy = this.aim.y, dx = Math.cos(cy) * inp.x - Math.sin(cy) * inp.y, dz = -Math.sin(cy) * inp.x - Math.cos(cy) * inp.y, out = dx * n[0] + dz * n[1], al = dx * u[0] + dz * u[1];
    if (mag > .3 && out > .72 || inp.flap) { this.cover = null; this.ev.cover?.(0); if (inp.flap) this.launch(); return !!inp.flap; } const L = (C.ax ? b.w : b.d) / 2 - .08, sp = mag > .12 ? al * 1.5 : 0; C.k = clamp(C.k + sp * dt, -L, L); const off = (C.ax ? b.d : b.w) / 2 + .27, x = b.x + n[0] * off + u[0] * C.k, z = b.z + n[1] * off + u[1] * C.k; this.pos.x = damp(this.pos.x, x, 14, dt); this.pos.z = damp(this.pos.z, z, 14, dt);
    const pk = this.shootT > 0 || inp.zoom ? 1 : 0; this.peek = damp(this.peek, pk, 13, dt); this.crouch = damp(this.crouch, 1 - pk, 12, dt); this.pos.y = b.y + .1 + this.peek * Math.max(0, b.h - .42); this.gs = Math.abs(sp); this.flapA = damp(this.flapA, this.peek > .1 ? .85 : 0, 12, dt); const face = pk ? this.aim.y : Math.abs(sp) > .1 ? Math.atan2(-u[0] * Math.sign(sp), -u[1] * Math.sign(sp)) : Math.atan2(n[0], n[1]) + .75; this.yaw += clamp(wrapPi(face - this.yaw), -12 * dt, 12 * dt); this.slope = [0, 0]; this.vel.set(u[0] * sp, 0, u[1] * sp); this.pose(dt, t); return true;
  }
  // Verilen noktaya yumuşak iniş
  approach(g) { this.goal = g; const d = Math.hypot(g.x - this.pos.x, g.y - this.pos.y, g.z - this.pos.z); this.state = 'approach'; this.apT = 0; this.ap0 = this.pos.clone(); this.apV = this.vel.clone().clampLength(0, 12); this.apD = clamp(d / 12, .45, 2.4); this.push = null; return true; }
  tryPerch(cast, gy) { // E: bakılan yüzeye, yakındaki zirveye ya da alttaki zemine kon
    const P = this.pos, dir = this.aimDir(); let b = null, bd = 30; for (const p of perches) { const v = V3(p.x, p.y, p.z).sub(P), d = v.length(); if (d < bd && (d < 7 || v.dot(dir) / d > .86)) { bd = d; b = p; } } if (b) return this.approach(b);
    const ferry = d => { const x = P.x + dir.x * d, z = P.z + dir.z * d, [h, s] = this.floor(x, z, P.y); if (!s?.o || P.y - h > 16) return null; const c = Math.cos(s.rot), n = Math.sin(s.rot), dx = x - s.x, dz = z - s.z; return { x, y: h, z, s, l: [dx * c - dz * n, dx * n + dz * c] }; }; for (let d = 0; d < 20; d += 2) { const g = ferry(d); if (g) return this.approach(g); }
    const at = (x, z, top) => { if (sdf(x, z) < 0 && solidTop(x, z) < .5) return null; const y = gy(x, z, top) ?? null; return y != null && P.y - y < 60 ? { x, y, z } : null; };
    if (dir.y < .25) { const c = cast(P, dir, 42); if (c.hit) for (const b of [.25, .8, 1.6, 3]) { const k = Math.max(0, c.k - b), y = P.y + dir.y * k, g = at(P.x + dir.x * k, P.z + dir.z * k, y + .9); if (g && Math.abs(g.y - y) < 6) return this.approach(g); } }
    for (const d of [5, 2.5, 0, 9]) { const x = P.x + dir.x * d, z = P.z + dir.z * d, h = surface(x, z), g = h < P.y + .5 ? at(x, z, Math.min(P.y, h + 2.5)) || at(x, z, h + .6) : null; if (g && g.y < P.y + .5) return this.approach(g); } return false;
  }
  launch(soft) { if (this.nofly) return; this.state = 'fly'; this.pitch = soft ? -.05 : .3; { const d = soft ? .16 : .3; this.pos.y += d; this.gy_ = (this.gy_ || 0) + d; } this.cd = soft ? .35 : .55; this.boost = soft ? .1 : 1; const a = this.aim.y; this.sv.set(-Math.sin(a) * (soft ? this.gs : 3), soft ? .5 : 5.2, -Math.cos(a) * (soft ? this.gs : 3)); this.v = this.sv.length(); this.stand = 0; this.cover = null; this.crouch = this.peek = 0; if (this.pin) this.aim.p = -.05; this.pin = false; this.perchO = null; this.hop = null; this.flapA = 1; this.g.act = null; this.ev.launch?.(); }
  canLand(inp) { return !inp.flap && !inp.dive && this.cd < 0 && (this.vel.y < -1.3 || this.v < 3 && inp.y <= 0 && this.vel.y < .3); }
  update(dt, t, inp) {
    const P = this.pos; this.cd -= dt; const ix = inp.x, iy = inp.y;
    if (this.state === 'perch') { this.stand = 1; this.diveA = 0; this.roll = damp(this.roll, 0, 8, dt); this.pitch = damp(this.pitch, 0, 8, dt); this.brake = 0; this.walk(dt, t, inp); return; }
    if (this.state === 'dead') { this.vel.y -= 11 * dt; P.addScaledVector(this.vel, dt); const w = sdf(P.x, P.z) < 0 && solidTop(P.x, P.z) < .5, f = w ? -1.4 : surface(P.x, P.z) + .1; if (w && P.y < .1 && !this.dsp) { this.dsp = 1; this.ev.splash?.(P.x, P.z, .8, true); this.vel.multiplyScalar(.15); } if (P.y < f) { P.y = f; this.vel.set(0, 0, 0); } this.spin = (this.spin || 0) + dt * (P.y > f + .05 ? 6 : 0); this.g.root.position.copy(P); this.g.root.rotation.set(this.spin, this.yaw + Math.PI, 2.6, 'YXZ'); this.g.animate(dt, t, { mode: 'air', flap: 0, dive: .4, roll: 0, pitch: 0, speed: 5, brake: 0, walk: 0, slope: null, open: 0, paddle: 0, fp: false }); return; }
    if (this.state === 'swim') { // tüyler su çeker: oyalanırsan batarsın
      this.wet += dt; const mag = Math.hypot(inp.x, inp.y), k = clamp((this.wet - 3.2) / 5); this.gs = damp(this.gs, mag > .15 ? 1.2 * (1 - k * .6) : 0, 2.5, dt); if (mag > .15) { const cy = this.aim.y, h = Math.atan2(-(Math.cos(cy) * inp.x - Math.sin(cy) * inp.y), -(-Math.sin(cy) * inp.x - Math.cos(cy) * inp.y)); this.yaw += clamp(wrapPi(h - this.yaw), -2.8 * dt, 2.8 * dt); } const nx = P.x - Math.sin(this.yaw) * this.gs * dt + this.wind.x * .03 * dt, nz = P.z - Math.cos(this.yaw) * this.gs * dt + this.wind.z * .03 * dt; if (sdf(nx, nz) < -.6) { P.x = nx; P.z = nz; }
      this.depth = damp(this.depth || 0, k * .75 + (this.under || 0), 3, dt); this.under = Math.max(0, (this.under || 0) - dt * .9); P.y = waveY(P.x, P.z, t) - .02 - this.depth; this.roll = damp(this.roll, Math.sin(t * 5) * k * .35, 6, dt); this.pitch = damp(this.pitch, 0, 6, dt); this.stand = 1; this.flapA = damp(this.flapA, k > .3 ? .7 : 0, 5, dt); this.diveA = 0; this.brake = 0; if (this.depth > .3) this.ev.drown?.(dt); this.lift = inp.flap ? (this.lift || 0) + dt : 0; if (this.lift > .18 + k * .75) { this.lift = 0; this.ev.splash?.(P.x, P.z, .4, true); P.y = waveY(P.x, P.z, t) + .1; this.depth = this.under = 0; this.launch(); this.wet = Math.max(0, this.wet - 1); } this.pose(dt, t); return;
    }
    if (this.state === 'approach') { // yumuşak konma eğrisi
      const g = this.goal; if (g.s && g.l) { const c = Math.cos(g.s.rot), n = Math.sin(g.s.rot); g.x = g.s.x + g.l[0] * c + g.l[1] * n; g.z = g.s.z - g.l[0] * n + g.l[1] * c; }
      this.apT += dt / this.apD; const u = clamp(this.apT), q = V3(g.x, g.y, g.z), h = 1 - u, D = this.apD; const a = this.ap0, p1 = a.clone().addScaledVector(this.apV, D / 3), p2 = q.clone().add(V3(0, 1.6, 0)); const n = V3().addScaledVector(a, h * h * h).addScaledVector(p1, 3 * h * h * u).addScaledVector(p2, 3 * h * u * u).addScaledVector(q, u * u * u);
      const d = n.clone().sub(P); if (d.x * d.x + d.z * d.z > 1e-5) this.yaw += wrapPi(Math.atan2(-d.x, -d.z) - this.yaw) * Math.min(1, dt * 6); this.vel.copy(d).divideScalar(Math.max(dt, .001)); P.copy(n); this.pitch = damp(this.pitch, .35 * u, 5, dt); this.roll = damp(this.roll, 0, 5, dt); this.brake = damp(this.brake, u > .25 ? 1 : .3, 6, dt); this.flapA = damp(this.flapA, u > .5 ? .8 : .2, 6, dt); this.diveA = damp(this.diveA, 0, 6, dt); this.stand = 0; this.v = 10;
      if (u >= 1) { this.brake = 0; this.cd = .5; this.land(g.y, g.s, g.id); } this.pose(dt, t); return;
    }
    // ---- Uçuş: baktığın yere gidersin, tuşu bırakınca süzülüp havada asılı kalırsın ----
    this.stand = 0; this.airT += dt; this.wet = Math.max(0, this.wet - dt * .6); this.boost = Math.max(0, (this.boost || 0) - dt * 1.9); this.dazed = Math.max(0, (this.dazed || 0) - dt); const A = this.aim, ok = this.dazed <= 0, S = this.sv, gun = this.shootT > 0;
    this.tapla(dt, inp, t, ok); const yk = this.yuk || 0, spr = inp.dive && ok && !yk, ax = ok ? inp.x : 0, fw = spr ? 1 : ok ? inp.y : 0, sn = Math.sin(A.p), sp = fw > 0 ? spr ? 25 + Math.max(0, -sn) * 15 - Math.max(0, sn) * 4 : 13.5 - yk * 1.5 : 6.5, cp = Math.cos(A.p), sy = Math.sin(A.p) * smooth(.05, .26, Math.abs(A.p)), W = V3(-Math.sin(A.y) * cp * fw * sp + Math.cos(A.y) * ax * 8.5, sy * fw * sp, -Math.cos(A.y) * cp * fw * sp - Math.sin(A.y) * ax * 8.5);
    if (this.yara) { W.y += Math.sin(t * 5.3) * 1.5 * this.yara; W.x += Math.cos(A.y) * Math.sin(t * 3.7) * 1.7 * this.yara; W.z -= Math.sin(A.y) * Math.sin(t * 3.7) * 1.7 * this.yara; } if (inp.flap && ok) W.y = Math.max(W.y, 0) + 8; W.y += this.boost * 6 + (fw === 0 && !inp.flap ? Math.sin(t * 2.1) * .22 : 0) - (ok ? 0 : 5); W.y -= yk * .55; if (this.ruz) { W.x += this.wind.x * this.ruz; W.z += this.wind.z * this.ruz; } const go = W.lengthSq() > S.lengthSq(), v0 = S.length(), vT = W.length();
    // Yön ve hız ayrı: dönüşte savrulma, dalışta hız kazanma, düzleşince o hızla süzülme
    if (fw > 0 && v0 > 7 && vT > 4 && S.dot(W) > -.2 * v0 * vT) { const d = S.clone().divideScalar(v0), w = W.clone().divideScalar(vT), kt = 1 - Math.exp(-(6.4 - Math.min(3.2, v0 * .09)) * dt); d.lerp(w, kt).normalize(); let v = v0 - d.y * (spr ? 7 : 4) * dt; v += (vT - v) * (1 - Math.exp(-(vT > v ? spr ? 2.1 : 2.8 : spr || v < vT + 1 ? 1.2 : .5) * dt)); S.copy(d.multiplyScalar(Math.min(v, 41))); }
    else { const k = 1 - Math.exp(-(go ? 3.4 : fw === 0 && !ax ? v0 > 16 ? 1.5 : 2.3 : 3) * dt); S.x += (W.x - S.x) * k; S.z += (W.z - S.z) * k; S.y += (W.y - S.y) * (1 - Math.exp(-4.4 * dt)); }
    this.v = S.length(); const hs = Math.hypot(S.x, S.z), e = wrapPi(A.y - (fw > 0 && !gun ? ax * .45 : 0) - this.yaw); this.yaw = wrapPi(this.yaw + (ok ? e : 0) * (1 - Math.exp(-(gun ? 16 : 7.5) * dt)));
    this.roll = damp(this.roll, ok ? clamp(e * 1.5 - ax * (fw > 0 ? .62 : .34), -1.15, 1.15) * smooth(1, 8, this.v + Math.abs(ax) * 4) : Math.sin(t * 17) * .8, 6.5, dt); const hv = this.hv = damp(this.hv ?? 0, smooth(8, 2.5, hs) * (inp.flap ? .5 : 1), 5, dt), pT = ok ? lerp(Math.asin(clamp(S.y / Math.max(this.v, 5), -1, 1)) * .95, gun ? A.p * .55 + .06 : .20, hv) : -.5; this.pitch = damp(this.pitch, pT, 7, dt);
    this.diveA = damp(this.diveA, spr && S.y < -4 ? clamp(-S.y / 14) : 0, 6, dt); // kanat: hızlanırken ve asılıyken çırpar, düz uçuşta çırpış ve süzülüş sırayla gelir
    if ((this.gl -= dt) < 0) { this.gln = !this.gln; this.gl = this.gln ? 1.3 + Math.random() * 1.5 : 1.5 + Math.random() * 1.2; } const dv = W.length() - this.v; this.flapA = damp(this.flapA, this.diveA > .3 ? 0 : Math.max(hv * .88, inp.flap ? 1 : 0, spr ? .85 : 0, this.boost, clamp(dv * .16), clamp(S.y * .16), this.gln && S.y > -2 ? 0 : S.y < -3 ? 0 : .42), 5, dt); this.vel.copy(S); if (P.y > 330) this.vel.y -= (P.y - 330) * .12;
    this.brake = damp(this.brake, Math.max(hv * .62, fw < 0 ? .5 : 0, !go && this.v > 9 && !spr ? .35 : 0), 5, dt);
    const ox = P.x, oz = P.z, oy = P.y; if (this.push) { this.vel.add(this.push); this.push.multiplyScalar(Math.exp(-4 * dt)); if (this.push.lengthSq() < .05) this.push = null; }
    // gerçek üçgenlere karşı çarpışma: direk, tabela, tente, duvar
    let blocked = 0; const L = this.vel.length(); if (this.G && L > .5 && !(this.esc > 0) && !this.saydam) { const d = V3().copy(this.vel).divideScalar(L); this.G.gather(P.x, P.y, P.z); for (const oy_ of [.05, -.12]) { const h = this.G.ray({ x: P.x, y: P.y + oy_, z: P.z }, d, L * dt + .34); if (h) { let n = V3(h.nx, h.ny, h.nz); if (n.dot(d) > 0) n.negate(); if (n.y > .62) { if (this.canLand(inp)) { P.addScaledVector(d, Math.max(0, h.k - .1)); this.cd = .5; this.perchO = null; this.land(P.y - .1, null); return; } P.y += .02; this.vel.y = Math.max(0, this.vel.y); this.pitch = Math.max(this.pitch, .12); if (S.y < 0) S.y *= .2; if (inp.dive && this.vel.length() > 20 && n.dot(d) < -.55) { this.crash(n, L * -d.dot(n)); blocked = 1; } } else { this.crash(n, L * -d.dot(n)); blocked = 1; } break; } } }
    if (!blocked) P.addScaledVector(this.vel, dt); if (!this.saydam) this.collide(ox, oy, oz, t, inp);
    // dar köşeye sıkışınca yukarı sıyrıl
    if (this.esc > 0) { this.esc -= dt; P.set(ox, oy + 4 * dt, oz); S.set(0, 2, 0); } else if (this.saydam) this.stk = 0; else if ((this.stk = (this.stk || 0) + dt) > .45) { const o = this.stP ||= P.clone(), q = W.length(); if (q > 3 && o.distanceTo(P) < Math.min(q, 6) * .1) this.esc = .4; o.copy(P); this.stk = 0; }
    // bölüm sınırı: Jonathan'ın bozucu alanı
    const Z = this.zone; if (Z) { const dx = P.x - Z.c[0], dz = P.z - Z.c[1], q = Math.hypot(dx, dz); if (q > Z.r) { const k = Math.min(1, (q - Z.r) / 14); this.push = V3(-dx / q, 0, -dz / q).multiplyScalar(16 * k + 3); this.ev.edge?.(k, dt); } if (P.y > Z.top) this.vel.y = Math.min(this.vel.y, 0), P.y = damp(P.y, Z.top, 2, dt); }
    this.maxH = Math.max(this.maxH, P.y); this.pose(dt, t);
  }
  collide(ox, oy, oz, t, inp) {
    const P = this.pos, wy = waveY(P.x, P.z, t), water = sdf(P.x, P.z) < 0;
    // kutular
    for (const s of slabs) { const dx = P.x - s.x, dz = P.z - s.z; if (dx * dx + dz * dz > (s.hl + s.hw + 2) ** 2 || P.y > s.y1 + .5 || P.y < s.y0 - .5) continue; const c = Math.cos(s.rot), n = Math.sin(s.rot), lx = dx * c - dz * n, lz = dx * n + dz * c, m = .5; if (Math.abs(lx) > s.hw + m || Math.abs(lz) > s.hl + m) continue;
      const dT = s.y1 + .35 - P.y, dB = P.y - (s.y0 - .35), dX = s.hw + m - Math.abs(lx), dZ = s.hl + m - Math.abs(lz), mn = Math.min(dT, dB, dX, dZ);
      if (mn === dT) { if (this.canLand(inp)) { P.y = s.y1; this.cd = .5; this.land(s.y1, s); return; } P.y = s.y1 + .35; this.pitch = Math.max(this.pitch, .06); } else if (mn === dB) { P.y = s.y0 - .35; this.pitch = Math.min(this.pitch, -.05); }
      else { const a = mn === dX ? [Math.sign(lx) * dX, 0] : [0, Math.sign(lz) * dZ]; P.x += a[0] * c + a[1] * n; P.z += -a[0] * n + a[1] * c; const nx = Math.sign(a[0]) * c + Math.sign(a[1]) * n, nz = -Math.sign(a[0]) * n + Math.sign(a[1]) * c; this.bump(nx, nz); } }
    if (water && P.y < 1.2) {
      const solid = solidTop(P.x, P.z); if (solid < .5 && P.y < wy + .12) {
        const steep = this.vel.y < -7; this.ev.splash?.(P.x, P.z, clamp(-this.vel.y / 16, .15, 1.4), steep); if (steep) { this.ev.plunge?.(P.x, P.z, -this.vel.y); this.state = 'swim'; this.wet = Math.max(this.wet, 1.4); this.under = 1.5; this.depth = .5; this.gs = 0; this.cover = null; this.perchO = null; this.diveA = 0; this.shake = .8; this.cd = .5; }
        else if (this.canLand(inp)) { this.state = 'swim'; this.gs = 0; this.depth = 0; this.under = 0; this.perchO = null; this.cd = .6; this.ev.land?.(); } else { P.y = wy + .14; this.sv.y = Math.max(0, this.sv.y); if (!this.skT || t - this.skT > .3) { this.skT = t; this.ev.splash?.(P.x, P.z, .12, false); } }
      }
    }
    const h = surface(P.x, P.z); if (h > 0 && P.y < h + .3) {
      const h0 = surface(ox, oz); if (h - oy > 1.2 && h - h0 > 1) { // duvara çarpma: en yakın boş yöne it
        let nx = 0, nz = 0; for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, x = P.x + Math.cos(a) * 4, z = P.z + Math.sin(a) * 4; if (surface(x, z) < P.y) { nx += Math.cos(a); nz += Math.sin(a); } } const l = Math.hypot(nx, nz); if (l < .01) { P.y = h + .4; return; } P.set(ox, oy, oz); if (surface(ox, oz) > oy) P.y = surface(ox, oz) + .4; this.bump(nx / l, nz / l);
      } else if (h - P.y > 1.6 && h0 - oy > 1.2) { /* saçak ya da tente altından geçiyor */ const f = ground(P.x, P.z) + .35; if (P.y < f) { P.y = f; if (this.canLand(inp)) { this.cd = .5; this.perchO = null; this.land(f - .3, null); return; } } }
      else { if (this.canLand(inp)) { P.y = h; this.cd = .5; this.perchO = null; this.land(h, null); return; } P.y = h + .32; this.sv.y = Math.max(0, this.sv.y); }
    }
  }
  // Kaçış taklası: hızlan düğmesine kısa basış. O an mermi işlemez
  tapla(dt, inp, t, ok) {
    this.dgc = (this.dgc || 0) - dt; if (inp.dive && !this.dvO) this.dvS = t; const kisa = !inp.dive && this.dvO && t - this.dvS < .2; this.dvO = inp.dive; if (kisa && ok && this.dgc <= 0 && !this.yuk) { const s = Math.sign(inp.x) || (this.dgy = -(this.dgy || 1)), a = this.aim.y; this.dg = { t: .46, s }; this.dgc = this.dgK || .85; this.sv.x += Math.cos(a) * s * 15; this.sv.z -= Math.sin(a) * s * 15; this.sv.y = Math.max(this.sv.y, 1.5); this.ev.dodge?.(s); }
    if (this.dg && (this.dg.t -= dt) <= 0) this.dg = null; const u = this.dg ? 1 - this.dg.t / .46 : 0; this.dgR = this.dg ? this.dg.s * 6.283 * u * u * (3 - 2 * u) : 0;
  }
  bump(nx, nz) { this.crash(V3(nx, 0, nz), Math.max(0, -(this.vel.x * nx + this.vel.z * nz))); this.pos.x += nx * .2; this.pos.z += nz * .2; }
  // Çarpma: hıza göre hasar, sersemleme ve geri sekme
  crash(n, imp) { const S = this.sv, d = S.dot(n), hard = imp > 15; if (d < 0) S.addScaledVector(n, -d * (hard ? 1.45 : 1.08)); if (hard) { S.multiplyScalar(.45); this.dazed = Math.min(.6, imp * .022); this.shake = Math.min(1, imp * .04); this.flinch(n, 1); } this.ev.bump?.(imp, n); }
  // Darbe: gövde itilen yöne savrulur, yay gibi toparlanır
  flinch(dir, k) { const y = this.yaw, f = -dir.x * Math.sin(y) - dir.z * Math.cos(y), r = dir.x * Math.cos(y) - dir.z * Math.sin(y); this.flv[0] += -f * 9 * k; this.flv[1] += -r * 9 * k; }
  pose(dt, t) {
    const F = this.fla ||= [0, 0]; for (const i of [0, 1]) { this.flv[i] += (-F[i] * 160 - this.flv[i] * 13) * dt; F[i] += this.flv[i] * dt; } this.sq = damp(this.sq, 0, 7, dt); const r = this.g.root, gr = this.state === 'perch', sw = this.state === 'swim', kb = (this.kick || 0) * .9; r.position.copy(this.pos); this.gy_ = damp(this.gy_ || 0, 0, 7, dt); r.position.y -= this.gy_; r.position.x += Math.sin(this.yaw) * kb; r.position.z += Math.cos(this.yaw) * kb; if (gr) r.position.y -= .055 * this.crouch * (1 - this.peek) + this.sq * .05; if (gr || sw) r.rotation.set(F[0], this.yaw + Math.PI, (sw ? this.roll : 0) + F[1], 'YXZ'); else r.rotation.set(-this.pitch + F[0], this.yaw + Math.PI, -this.roll + F[1] - (this.dgR || 0), 'YXZ');
    const c = Math.cos(this.yaw + Math.PI), n = Math.sin(this.yaw + Math.PI), [sx, sz] = this.slope; // eğimi kuşun yerel eksenine çevir
    this.g.animate(dt, t, { mode: gr ? 'ground' : sw ? 'swim' : 'air', flap: this.flapA, dive: this.diveA, roll: -this.roll, pitch: this.pitch, speed: this.v, brake: this.brake, hy: gr && (this.shootT > 0 || this.gs > .3 || this.war) ? clamp(wrapPi(this.aim.y - this.yaw), -1.3, 1.3) : null, hp: this.war ? this.aim.p : null, alert: this.war ? .7 : 0, cry: this.cryT > 0, hov: gr ? 0 : this.hv || 0, walk: this.gs, slope: gr ? [sx * c - sz * n, sx * n + sz * c] : null, open: this.hop ? .75 : this.peek > .1 ? .7 * this.peek : gr && this.brake ? .8 : 0, paddle: this.gs, fp: this.fp });
  }
  // Omuz üstü kamera; nişan ekranın tam ortasında
  camera(cam, dt, t, inp, cast) {
    const P0 = this.pos, st = this.state !== 'fly' && this.state !== 'approach', cs = this.cs_ ||= P0.clone(); if (cs.distanceToSquared(P0) > 36 || this.pin) cs.copy(P0); { const a = 1 - Math.exp(-(st ? 15 : 11) * dt), b = 1 - Math.exp(-(st ? 9 : 10) * dt); cs.x += (P0.x - cs.x) * (st ? 1 : a); cs.z += (P0.z - cs.z) * (st ? 1 : a); cs.y += (P0.y - cs.y) * b; } const P = this.state === 'dead' || this.fp ? P0 : cs, dead = this.state === 'dead', zm = this.zm = damp(this.zm || 0, inp.zoom && !dead ? 1 : 0, 9, dt); this.shake = Math.max(0, this.shake - dt * 1.7); this.kick = damp(this.kick || 0, 0, 11, dt); const sh = CALM ? 0 : this.shake * this.shake * .22;
    const A = this.aim, pt = A.p + this.kick, dir = V3(-Math.sin(A.y) * Math.cos(pt), Math.sin(pt), -Math.cos(A.y) * Math.cos(pt)), rt = V3(Math.cos(A.y), 0, -Math.sin(A.y)); if (dead) { cam.position.lerp(P.clone().add(V3(Math.sin(A.y) * 3, 2.2, Math.cos(A.y) * 3)), 1 - Math.exp(-2 * dt)); this.camQ.setFromRotationMatrix(new THREE.Matrix4().lookAt(cam.position, P, V3(0, 1, 0))); cam.quaternion.slerp(this.camQ, 1 - Math.exp(-5 * dt)); this.fovT(cam, 48, dt); return; }
    if (this.fp) { const h = P.clone().add(V3(0, st ? .44 : .12, 0)).addScaledVector(dir, .2); cam.position.copy(h); } else {
      const D = st ? lerp(2.0, 1.15, zm) + this.gs * .07 : lerp(2.75 + Math.min(this.v, 30) * .035 + (this.yuk || 0) * .5, 1.5, zm), up = st ? lerp(.56, .47, zm) - this.crouch * .04 + (this.cover ? .16 : 0) : lerp(.52, .32, zm), sd = st ? lerp(.46, .30, zm) : lerp(.46, .38, zm); this.cd_ = damp(this.cd_ || D, D, 5, dt); const piv = P.clone().add(V3(0, up, 0)).addScaledVector(rt, sd), bk = dir.clone().negate(); let d = this.cd_; const c0 = V3(P.x, P.y + up * .8, P.z); if (cast) { const k = cast(c0, rt, sd + .12); const st_ = k < sd + .1 ? Math.max(0, k - .12) : sd; this.sdd = damp(this.sdd ?? st_, st_, st_ < (this.sdd ?? 0) ? 16 : 5, dt); piv.copy(P).add(V3(0, up, 0)).addScaledVector(rt, this.sdd); d = Math.min(d, Math.max(.42, cast(piv, bk, d + .2) - .18)); } this.cdd = d < (this.cdd ?? d) ? damp(this.cdd, d, 10, dt) : damp(this.cdd ?? d, d, 4, dt); const w = piv.addScaledVector(bk, this.cdd); const gy = Math.max(sdf(w.x, w.z) < 0 ? waveY(w.x, w.z, t) + .16 : -99, st ? P.y + .06 : -99); if (w.y < gy) w.y = gy;
      if (this.camInit) { this.cm = 0; this.camInit = 0; this.c0 = cam.position.clone(); this.q0 = cam.quaternion.clone(); } this.cm = Math.min(1, (this.cm ?? 1) + dt / 1.3); cam.position.copy(w); if (this.cm < 1) { const u = this.cm * this.cm * (3 - 2 * this.cm); cam.position.lerpVectors(this.c0, w, u); } }
    this.lean = damp(this.lean || 0, st ? 0 : this.roll * .11, 5, dt); this.camQ.setFromEuler(new THREE.Euler(pt, A.y, this.lean, 'YXZ')); if (this.cm < 1) { const u = this.cm * this.cm * (3 - 2 * this.cm); cam.quaternion.slerpQuaternions(this.q0, this.camQ, u); } else cam.quaternion.copy(this.camQ);
    this.fovT(cam, lerp(st ? 60 : 64 + clamp(this.v - 13, 0, 26) * .85, 40, zm), dt); if (sh) cam.position.add(V3((Math.random() - .5) * sh, (Math.random() - .5) * sh, (Math.random() - .5) * sh));
  }
  fovT(cam, f, dt) { this.fov = damp(this.fov, f, 6, dt); const v = this.fov * (cam.aspect < 1 ? 1.22 : 1); if (Math.abs(cam.fov - v) > .02) { cam.fov = v; cam.updateProjectionMatrix(); } }
}
