// Ses: gerçek kayıtlar (CC0) ve oyunun kendi besteleri. ses/ klasöründeki dosyalar derlemede gömülür
import { clamp } from './util.js';
const LOOP = { deniz: 11.5, ruzgar: 13.8, yagmur: 13.8, kalabalik: 13.8, pervane: 2.13773, kesif: 38.4, catisma: 38.4, patron: 27.82609, ani: 50.52632 }, PRE = { deniz: .12, ruzgar: .12, yagmur: .12, kalabalik: .12, pervane: .12 };
export class Audio {
  constructor() { this.sfx = true; this.music = true; this.vol = .9; this.B = {}; this.N = {}; this.mode = 'kesif'; this.lst = { x: 0, y: 0, z: 0, a: 0 }; this.cnt = {}; }
  start() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; const c = this.c = new C({ latencyHint: 'interactive' }), g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 4; cp.attack.value = .004; cp.release.value = .22; this.m = g(this.vol, cp); cp.connect(c.destination); this.fx = g(this.sfx ? 1 : 0, this.m); this.mu = g(this.music ? .62 : 0, this.m); this.duck = g(1, this.mu); this.vo = g(1.15, this.m);
    // açık alan yankısı: iki erken yansıma ve kısa kuyruk
    const L = c.sampleRate * 1.9 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { const u = i / L; y += ((Math.random() * 2 - 1) - y) * (.55 - .42 * u); e[i] = y * Math.pow(1 - u, 2.6) * .5; } for (const [t, a] of [[.043 + k * .011, .5], [.112 - k * .017, .34], [.23 + k * .02, .2]]) e[t * c.sampleRate | 0] += a; } this.rv = c.createConvolver(); this.rv.buffer = ir; this.rv.connect(g(.42, this.fx));
    // telsiz: dar bant
    const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 280; lp.type = 'lowpass'; lp.frequency.value = 4200; hp.connect(lp).connect(this.vo); this.rad = hp;
    this.nextGull = 3; this.nextHorn = 12; this.loadAll();
  }
  async loadAll() { // müzik ve çevre önce, kalanlar sonra
    const q = [...document.querySelectorAll('script[id^="sn-"]')].map(e => [e.id.slice(3), e]).filter(x => !x[0].startsWith('k-')), pr = n => n === 'kesif' || LOOP[n] ? 0 : 1; q.sort((a, b) => pr(a[0]) - pr(b[0])); await this.dec(q); this.hazir = 1; this.speak(this.lang);
  }
  // Konuşmalar: yalnız seçili dil açılır, öteki dilin sesleri bellekten atılır
  async speak(l) { this.lang = l; if (!this.hazir || this.kon === l) return; this.kon = l; for (const n in this.B) if (n.startsWith('k-') && !n.startsWith('k-' + l)) delete this.B[n]; await this.dec([...document.querySelectorAll(`script[id^="sn-k-${l}-"]`)].map(e => [e.id.slice(3), e]), () => this.kon === l); }
  async dec(q, ok = () => true) {
    const one = async ([n, e]) => { try { const s = atob(e.textContent), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); const b = await this.c.decodeAudioData(u.buffer); if (!ok()) return; this.B[n] = b; if (LOOP[n]) this.loop(n); } catch { } };
    const w = async () => { while (q.length && ok()) await one(q.shift()); }; await Promise.all([w(), w(), w()]);
  }
  loop(n) { const c = this.c, b = this.B[n], mus = !PRE[n], s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = mus ? .15 : PRE[n]; s.loopEnd = s.loopStart + LOOP[n]; g.gain.value = 0; s.connect(g); g.connect(mus ? this.duck : this.fx); const o = { s, g: g.gain, r: s.playbackRate, v: 0 }; // aynı tempodaki iki parça ölçü ölçüsüne kilitli başlar
    const T0 = this.T0 ??= c.currentTime + .1, el = Math.max(0, c.currentTime + .06 - T0) % LOOP[n]; s.start(Math.max(T0, c.currentTime + .06), s.loopStart + el); this.N[n] = o; }
  set(k, v) { this[k] = v; if (!this.c) return; const t = this.c.currentTime; if (k === 'sfx') { this.fx.gain.setTargetAtTime(v ? 1 : 0, t, .1); this.vo.gain.setTargetAtTime(v ? 1.15 : 0, t, .1); } if (k === 'music') this.mu.gain.setTargetAtTime(v ? .62 : 0, t, .3); }
  pause(p) { if (!this.c) return; this.held = p; const t = this.c.currentTime; this.fx.gain.setTargetAtTime(p || !this.sfx ? 0 : 1, t, .08); this.vo.gain.setTargetAtTime(p || !this.sfx ? 0 : 1.15, t, .08); }
  sleep(p) { if (this.c) p ? this.c.suspend() : this.c.resume(); }
  // Uzaklık ve yön: konum verilirse sola sağa da yerleşir
  loc(d) { if (d == null) return [1, 0, 0]; if (typeof d === 'number') return [1 / (1 + (d / 14) ** 1.5), 0, d]; const l = this.lst, x = d.x - l.x, y = d.y - l.y, z = d.z - l.z, r = Math.hypot(x, y, z), p = r > .5 ? clamp((x * Math.cos(l.a) - z * Math.sin(l.a)) / r, -1, 1) * .8 : 0; return [1 / (1 + (r / 14) ** 1.5), p, r]; }
  far(d) { return this.loc(d)[0]; }
  // name: 'marti' gibi; numaralı çeşitler arasından art arda aynı olmayanı seçer
  play(name, v = 1, o = {}) {
    if (!this.c || this.held) return null; let k = name; if (!this.B[k]) { const a = this.cnt[name] ??= (() => { let i = 1; while (document.getElementById('sn-' + name + i)) i++; return { n: i - 1, l: 0 }; })(); if (!a.n) return null; let i = 1 + Math.random() * a.n | 0; if (a.n > 1 && i === a.l) i = i % a.n + 1; a.l = i; k = name + (o.n || i); } const b = this.B[k]; if (!b) return null;
    const [at, pan, dist] = this.loc(o.d); const vol = v * at; if (vol < .012) return null; const c = this.c, t = c.currentTime + (o.w || 0), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = (o.r || 1) * (1 + (Math.random() - .5) * (o.j ?? .08)); g.gain.value = vol; let n = s; if (dist > 12) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, 15000 / (1 + (dist - 12) / 9)); n = n.connect(f); } if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(g); g.connect(o.to || this.fx); if (o.e) { const e = c.createGain(); e.gain.value = o.e; g.connect(e); e.connect(this.rv); } s.start(t); if (o.t) { g.gain.setValueAtTime(vol, t + o.t); g.gain.linearRampToValueAtTime(0, t + o.t + .12); s.stop(t + o.t + .15); } return s;
  }
  tone(type, f0, f1, dur, v, w = 0) { if (!this.c || this.held) return; const c = this.c, t = c.currentTime + w, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g).connect(this.fx); o.start(t); o.stop(t + dur + .02); }
  flap(k = 1) { this.play('kanat', .34 * k, { n: 1, r: .86, j: .2 }); }
  splash(k) { this.play('sicrat', clamp(.25 + k * .6), { r: 1.12 - k * .22, e: .15 }); }
  cry(v = .3, n = 3, pit = 1, d) { this.play('marti', clamp(v * 2.4), { r: pit, d, n: n > 3 ? 1 : n === 1 ? 2 + (Math.random() * 4 | 0) : undefined, e: .35 }); }
  pain(d) { this.play('marti', .5, { r: .82, d, n: 4 + (Math.random() * 2 | 0), t: .28, e: .2 }); }
  horn(v) { if (v > .02) this.play('vapur', clamp(v * 4), { r: .42, e: .8, j: .02 }); }
  bell(v) { this.play('can', v * 2.6, { r: 1.25 }); this.play('can', v * 2, { r: 1.25, w: .36 }); }
  shout(d) { this.play('cigligi', .32, { r: .72, t: .5, d }); }
  scream(d) { this.play('cigligi', .30, { r: .8 + Math.random() * .5, d, e: .3 }); }
  shot(k, d) { const q = [['tabanca', .8, 1.12], ['seri', .62, 1.1], ['roket', .95, 1]][k]; this.play(q[0], q[1], { r: q[2], d, e: .32, j: .1 }); if (d == null) this.tone('sine', [150, 120, 95][k], 42, [.09, .06, .22][k], [.5, .36, .8][k]); }
  boom(k = 1, d) { this.play(k > .5 ? 'patlama' : 'patla', clamp(.35 + k * .75), { d: d && typeof d === 'object' ? d : d ? d * .5 : undefined, r: k > .5 ? .95 : 1.1, e: .5 }); }
  laser(d) { this.play('lazer', .55, { d, e: .3 }); }
  zap() { this.play('zap', .22, { t: .12, j: .3 }); }
  beep(d, p = 1) { const v = this.far(d); this.tone('square', 980 * p, 980 * p, .07, .045 * v); }
  caw(d, p = 1) { this.play('karga', .6, { d, r: p, j: .2, e: .25 }); }
  hiss(d, k = 1) { this.play('tis', .55 * k, { d }); if (k > 1 || Math.random() < .5) this.play('kedi', .5, { d, r: 1.05, w: .1 }); }
  thud(k) { this.play('tok', clamp(.25 + k * .7), { r: 1.1 - k * .25 }); }
  hitmark(kill) { this.tone('triangle', kill ? 1500 : 2100, kill ? 700 : 1700, kill ? .12 : .035, kill ? .22 : .13); }
  tick(k = 0) { this.play('tik', .35, { n: k ? 2 : 1 }); }
  clank(d) { this.play('cinla', .5, { d, e: .2 }); }
  can(d) { this.play('teneke', .8, { d, r: 1.2, e: .2 }); }
  step(run, wet) { this.play('adim', run ? .20 : .11, { r: 1.7, j: .3 }); if (wet) this.play('yuz', .06, { r: 1.6, t: .12 }); }
  whoosh(v = .4, r = 1) { this.play('vuv', v, { r }); }
  cloth(v = .3) { this.play('kumas', v, { r: 1.3 }); }
  radio(on) { this.play('kusan', on ? .22 : .14, { r: 1.5 }); }
  // Seslendirme dosyası varsa çalar, süresini döndürür
  talk(id, lang, radio) { this.voN?.stop?.(); this.voN = null; const s = this.B['k-' + lang + '-' + id] && this.play('k-' + lang + '-' + id, 1, { to: radio ? this.rad : this.vo, j: 0 }); this.voN = s; return s ? s.buffer.duration : 0; }
  hush() { try { this.voN?.stop(); } catch { } this.voN = null; }
  thunder(v = .8) { this.play('gok', v, { r: .82 + Math.random() * .3, e: .4 }); }
  jingle(n, v = 1) { if (!this.c) return; this.play(n, v, { to: this.mu, j: 0 }); const t = this.c.currentTime, g = this.duck.gain, d = this.B[n]?.duration || 2; g.cancelScheduledValues(t); g.setTargetAtTime(.18, t, .05); g.setTargetAtTime(1, t + Math.max(.8, d - 1.6), .5); }
  sting() { this.jingle('vurgu', 1.1); }
  gold() { this.jingle('basari', .9); }
  lose() { this.jingle('olum', 1); }
  ding(k = 0) { this.play('jeton', .3, { r: 1 + k * .06 }); this.play('fis', .28, { r: 1 + k * .05, j: 0 }); }
  update(dt, s) { // s: {speed, alt, sea, city, dive, hornV, rain, low, pos, yaw, dron}
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime; if (s.pos) { this.lst.x = s.pos.x; this.lst.y = s.pos.y; this.lst.z = s.pos.z; this.lst.a = s.yaw; }
    const k = (n, v, r, tc = .15) => { const o = this.N[n]; if (!o) return; o.g.setTargetAtTime(v, t, tc); if (r) o.r.setTargetAtTime(r, t, .2); }, sp = clamp((s.speed - 5) / 24);
    k('ruzgar', .05 + sp * sp * .75 + s.dive * .12, .8 + sp * .65); k('deniz', s.sea * .55); k('kalabalik', s.city * .30, 1, .5); k('yagmur', (s.rain || 0) * .5, 1, .6); k('pervane', s.dron || 0, 1.9);
    const m = s.scene || this.mode; for (const n of ['kesif', 'catisma', 'patron', 'ani']) k(n, n === m ? n === 'kesif' ? .72 : 1 : 0, 0, n === m ? .35 : n === 'kesif' ? .5 : 1.1);
    if ((this.nextGull -= dt) < 0) { this.nextGull = 5 + Math.random() * 9; const a = Math.random() * 6.28, r = 25 + Math.random() * 45; this.play('marti', .5, { d: { x: this.lst.x + Math.cos(a) * r, y: this.lst.y + 8, z: this.lst.z + Math.sin(a) * r }, e: .4, j: .16 }); } if ((this.nextHorn -= dt) < 0) { this.nextHorn = 28 + Math.random() * 30; this.horn(s.hornV); }
    if (s.hurt > 0 && (this.hb = (this.hb || 0) - dt) < 0) { this.hb = .95; this.play('kalp', s.hurt * .9); }
  }
}
