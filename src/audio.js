// Ses: gerçek kayıtlar (CC0) ve oyunun kendi besteleri. ses/ klasöründeki dosyalar derlemede gömülür
import { clamp } from './util.js';
import { veri, varMi, idler } from './yukle.js';
const LOOP = { deniz: 11.5, yagmur: 13.8, kalabalik: 13.8, pervane: 2.13773 }, PRE = { deniz: .12, yagmur: .12, kalabalik: .12, pervane: .12 };
// Müzik döngülerinin tam uzunluğu (ses/beste.py yazdırır). Aynı bölümün keşif ve çatışma parçası ölçü ölçüsüne kilitlidir
const MUZ = { k1: 38.4, c1: 38.4, k2: 41.73913, c2: 41.73913, k3: 40, c3: 40, gizli: 20, pkanca: 27.82609, pkralice: 33.10345, pkedi: 27.09677, pdemir: 41.14286, ppoyraz: 55.38462, pjon: 45.71429, ani1: 48, yol1: 55.65217, yol2: 50.52632, ani2: 43.63636, son1: 54.85714, jenerik: 66.2069 }, TEK = ['son2'];
// Parça başına ses eşitleme: hepsi aynı yükseklikte duyulur. VO: konuşma seviyesi
const MG = {ani1: 1.07, ani2: 1.15, c1: 0.83, c2: 0.92, c3: 0.82, gizli: 1.11, jenerik: 1.43, k1: .85, k2: .94, k3: .94, pdemir: 0.82, pjon: 0.73, pkanca: 0.74, pkedi: 0.81, pkralice: 0.82, ppoyraz: 0.92, son1: 1.04, yol1: 1.16, yol2: 1.1}, VO = 1.3;
export class Audio {
  constructor() { this.sfx = true; this.music = true; this.vol = .9; this.B = {}; this.N = {}; this.mode = 'k1'; this.amb = 1; this.M = {}; this.want = ['k1', 'c1']; this.lst = { x: 0, y: 0, z: 0, a: 0 }; this.cnt = {}; }
  start() {
    if (this.c) { this.c.resume(); return; } const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { navigator.audioSession.type = 'playback'; } catch { } const c = this.c = new C({ latencyHint: 'interactive' }), g = (v, to) => { const n = c.createGain(); n.gain.value = v; if (to) n.connect(to); return n; };
    const cp = c.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 4; cp.attack.value = .004; cp.release.value = .22; // çıkışta yalnız taşmayı tutan sınırlayıcı; konuşma kendi yolundan gelir, patlama ve müzik onu aşağı çekemez
    const son = c.createDynamicsCompressor(); son.threshold.value = -3; son.knee.value = 0; son.ratio.value = 20; son.attack.value = .002; son.release.value = .09; son.connect(c.destination); this.m = g(this.vol, cp); cp.connect(son); const lf = this.lf = c.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 20000; lf.connect(this.m); this.fk = g(1, lf); this.mk = g(1, lf); this.fx = g(this.sfx ? 1 : 0, this.fk); this.cv = g(0, this.fx); this.mu = g(this.music ? .80 : 0, this.mk); this.duck = g(1, this.mu); { const p = c.createBiquadFilter(), h = c.createBiquadFilter(); p.type = 'peaking'; p.frequency.value = 2800; p.Q.value = .8; p.gain.value = 2.5; h.type = 'highpass'; h.frequency.value = 95; h.connect(p).connect(g(this.vol, son)); this.vo = g(this.sfx ? VO : 0, h); }
    // açık alan yankısı: iki erken yansıma ve kısa kuyruk
    const L = c.sampleRate * 1.9 | 0, ir = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const e = ir.getChannelData(k); let y = 0; for (let i = 0; i < L; i++) { const u = i / L; y += ((Math.random() * 2 - 1) - y) * (.55 - .42 * u); e[i] = y * Math.pow(1 - u, 2.6) * .5; } for (const [t, a] of [[.043 + k * .011, .5], [.112 - k * .017, .34], [.23 + k * .02, .2]]) e[t * c.sampleRate | 0] += a; } this.rv = c.createConvolver(); this.rv.buffer = ir; this.rv.connect(g(.42, this.fx));
    // telsiz: dar bant
    const hp = c.createBiquadFilter(), lp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 280; lp.type = 'lowpass'; lp.frequency.value = 4200; hp.connect(lp).connect(g(1.35, this.vo)); this.rad = hp;
    this.nextGull = 14; this.nextHorn = 40; this.hava(); this.loadAll();
  }
  // Rüzgâr: kayıt yerine hiç tekrar etmeyen yumuşak hava akışı; tiz uçlar kesik
  hava() {
    const c = this.c, L = c.sampleRate * 7 | 0, b = c.createBuffer(2, L, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0, z = 0; for (let i = 0; i < L; i++) { y += (Math.random() * 2 - 1 - y) * .055; z += (y - z) * .12; d[i] = z * 6; } const f = c.sampleRate * .4 | 0; for (let i = 0; i < f; i++) { const u = i / f; d[i] = d[i] * Math.sqrt(u) + d[L - f + i] * Math.sqrt(1 - u); } }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopEnd = 6.6; f.type = 'lowpass'; f.frequency.value = 300; f.Q.value = .3; g.gain.value = 0; s.connect(f).connect(g).connect(this.cv); s.start(); this.rz = { f: f.frequency, g: g.gain };
  }
  async loadAll() { // müzik ve çevre önce, kalanlar sonra
    const q = idler('sn-').map(k => k.slice(3)).filter(x => !x.startsWith('k-') && !MUZ[x] && !TEK.includes(x)), pr = n => LOOP[n] ? 1 : 0; q.sort((a, b) => pr(a) - pr(b)); await this.muz(); await this.dec(q); this.hazir = 1; this.speak(this.lang);
  }
  // Müzik: yalnız sıradaki parçalar bellekte durur, gerisi atılır
  bolum(L) { if (L.join() === this.want.join()) return; this.want = L; if (this.c) this.muz(); }
  async muz() {
    for (const n in this.B) if ((MUZ[n] || TEK.includes(n)) && !this.want.includes(n) && !(this.M[n]?.v > 0)) { delete this.B[n]; this.kes(n); }
    await this.dec(this.want.filter(n => !this.B[n] && varMi('sn-' + n)), () => true);
  }
  kes(n) { const o = this.M[n]; if (o) { try { o.s.stop(); } catch { } delete this.M[n]; } }
  cal(n) { const c = this.c, L = MUZ[n], s = c.createBufferSource(), g = c.createGain(); s.buffer = this.B[n]; s.loop = true; s.loopStart = .15; s.loopEnd = .15 + L; g.gain.value = 0; s.connect(g).connect(this.duck); const es = { k: 'c', c: 'k' }[n[0]] + n[1], q = /^[kc][123]$/.test(n) && this.M[es]?.t0, t = c.currentTime + .05, t0 = q || t; s.start(t, .15 + (q ? (t - q) % L : 0)); return this.M[n] = { s, g: g.gain, v: 0, t0, off: 0 }; }
  tek(n, v = 1) { this.sus = 1; const s = this.play(n, v, { to: this.mu, j: 0 }); this.tk = s; if (s) s.onended = () => { if (this.tk === s) this.tk = null; }; return s ? s.buffer.duration : 0; }
  agir(k) { if (this.c && k !== this.ag) { this.ag = k; this.lf.frequency.setTargetAtTime(k ? 620 : 20000, this.c.currentTime, k ? .05 : .22); } }
  // Konuşmalar: yalnız seçili dil açılır, öteki dilin sesleri bellekten atılır
  async speak(l) { this.lang = l; if (!this.hazir || this.kon === l) return; this.kon = l; for (const n in this.B) if (n.startsWith('k-') && !n.startsWith('k-' + l)) delete this.B[n]; await this.dec(idler(`sn-k-${l}-`).map(k => k.slice(3)), () => this.kon === l); }
  async dec(q, ok = () => true) {
    const one = async n => { try { const u = await veri('sn-' + n); const b = await this.c.decodeAudioData(u.buffer); if (!ok()) return; this.B[n] = b; if (LOOP[n]) this.loop(n); } catch { } };
    const w = async () => { while (q.length && ok()) await one(q.shift()); }; await Promise.all([w(), w(), w()]);
  }
  loop(n) { const c = this.c, b = this.B[n], s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = PRE[n]; f.type = 'lowpass'; f.Q.value = .3; f.frequency.value = { deniz: 1100, yagmur: 3000, kalabalik: 750, pervane: 1300 }[n]; s.loopEnd = s.loopStart + LOOP[n]; g.gain.value = 0; s.connect(f).connect(g).connect(this.cv); s.start(); this.N[n] = { s, g: g.gain, r: s.playbackRate, v: 0 }; }
  set(k, v) { this[k] = v; if (!this.c) return; const t = this.c.currentTime; if (k === 'sfx') { this.fx.gain.setTargetAtTime(v ? 1 : 0, t, .1); this.vo.gain.setTargetAtTime(v ? this.vk() : 0, t, .1); } if (k === 'music') this.mu.gain.setTargetAtTime(v ? .80 : 0, t, .3); }
  pause(p) { if (!this.c) return; this.held = p; const t = this.c.currentTime; this.fx.gain.setTargetAtTime(p || !this.sfx ? 0 : 1, t, .08); this.vo.gain.setTargetAtTime(p || !this.sfx ? 0 : this.vk(), t, .08); }
  // Konuşma düzeyi: 0 kapalı, 1 az, 2 normal. Kapalıyken altyazı sürer
  vk() { return VO * [0, .5, 1][this.ko ?? 2]; }
  konus(k) { this.ko = k; if (!this.c) return; if (!k) this.hush(); if (this.sfx && !this.held) this.vo.gain.setTargetAtTime(this.vk(), this.c.currentTime, .1); }
  sleep(p) { if (this.c) p ? this.c.suspend() : this.c.resume(); }
  // Uzaklık ve yön: konum verilirse sola sağa da yerleşir
  loc(d) { if (d == null) return [1, 0, 0]; if (typeof d === 'number') return [1 / (1 + (d / 14) ** 1.5), 0, d]; const l = this.lst, x = d.x - l.x, y = d.y - l.y, z = d.z - l.z, r = Math.hypot(x, y, z), p = r > .5 ? clamp((x * Math.cos(l.a) - z * Math.sin(l.a)) / r, -1, 1) * .8 : 0; return [1 / (1 + (r / 14) ** 1.5), p, r]; }
  far(d) { return this.loc(d)[0]; }
  // name: 'marti' gibi; numaralı çeşitler arasından art arda aynı olmayanı seçer
  play(name, v = 1, o = {}) {
    if (!this.c || this.held) return null; let k = name; if (!this.B[k]) { const a = this.cnt[name] ??= (() => { let i = 1; while (varMi('sn-' + name + i)) i++; return { n: i - 1, l: 0 }; })(); if (!a.n) return null; let i = 1 + Math.random() * a.n | 0; if (a.n > 1 && i === a.l) i = i % a.n + 1; a.l = i; k = name + (o.n || i); } const b = this.B[k]; if (!b) return null;
    const [at, pan, dist] = this.loc(o.d); const vol = v * at; if (vol < .012) return null; const c = this.c, t = c.currentTime + (o.w || 0), s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = (o.r || 1) * (1 + (Math.random() - .5) * (o.j ?? .08)); g.gain.value = vol; let n = s; if (dist > 12) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(700, 15000 / (1 + (dist - 12) / 9)); n = n.connect(f); } if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; n = n.connect(p); } n.connect(g); g.connect(o.to || this.fx); if (o.e) { const e = c.createGain(); e.gain.value = o.e; g.connect(e); e.connect(this.rv); } s.start(t); if (o.t) { g.gain.setValueAtTime(vol, t + o.t); g.gain.linearRampToValueAtTime(0, t + o.t + .12); s.stop(t + o.t + .15); } return s;
  }
  tone(type, f0, f1, dur, v, w = 0) { if (!this.c || this.held) return; const c = this.c, t = c.currentTime + w, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0006, t + dur); o.connect(g).connect(this.fx); o.start(t); o.stop(t + dur + .02); }
  flap(k = 1) { this.play('kanat', .34 * k, { n: 1, r: .86, j: .2 }); }
  splash(k) { this.play('sicrat', clamp(.25 + k * .6), { r: 1.12 - k * .22, e: .15 }); }
  cry(v = .3, n = 3, pit = 1, d) { this.play('marti', clamp(v * 2.4), { r: pit, d, n: n > 3 ? 1 : n === 1 ? 2 + (Math.random() * 4 | 0) : undefined, e: .35 }); }
  // Seslendirilmemiş replik: konuşan kuşun kısa, yumuşak mırıltısı
  mir(p) { this.play('marti', .17, { r: p * .92, n: 2 + (Math.random() * 3 | 0), t: .34, e: .3, to: this.vo }); }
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
  talk(id, lang, radio) { this.voN?.stop?.(); this.voN = null; if (this.ko === 0) return null; const s = this.B['k-' + lang + '-' + id] && this.play('k-' + lang + '-' + id, 1, { to: radio ? this.rad : this.vo, j: 0 }); this.voN = s; if (s) { this.kis(s.buffer.duration); s.onended = () => { if (this.voN === s) { this.voN = null; this.kis(0); } }; } return s ? s.buffer.duration : 0; }
  // Biri konuşurken müzik ve çevre yumuşakça çekilir, söz bitince geri gelir
  kis(d) { if (!this.c) return; const t = this.c.currentTime; for (const [n, v] of [[this.mk, .42], [this.fk, .55]]) { const p = n.gain; p.cancelScheduledValues(t); if (d) p.setTargetAtTime(v, t, .09); p.setTargetAtTime(1, t + Math.max(0, d - .05), .45); } }
  hush() { if (this.voN) this.kis(0); try { this.voN?.stop(); } catch { } this.voN = null; }
  thunder(v = .8) { this.play('gok', v, { r: .82 + Math.random() * .3, e: .4 }); }
  jingle(n, v = 1) { if (!this.c) return; this.play(n, v, { to: this.mu, j: 0 }); const t = this.c.currentTime, g = this.duck.gain, d = this.B[n]?.duration || 2; g.cancelScheduledValues(t); g.setTargetAtTime(.18, t, .05); g.setTargetAtTime(1, t + Math.max(.8, d - 1.6), .5); }
  sting() { this.jingle('vurgu', 1.1); }
  gold() { this.jingle('basari', .9); }
  lose() { this.jingle('olum', 1); }
  ding(k = 0) { this.play('jeton', .3, { r: 1 + k * .06 }); this.play('fis', .28, { r: 1 + k * .05, j: 0 }); }
  update(dt, s) { // s: {speed, alt, sea, city, dive, hornV, rain, low, pos, yaw, dron}
    const c = this.c; if (!c || c.state !== 'running') return; const t = c.currentTime; if (s.pos) { this.lst.x = s.pos.x; this.lst.y = s.pos.y; this.lst.z = s.pos.z; this.lst.a = s.yaw; }
    const k = (n, v, r, tc = .4) => { const o = this.N[n]; if (!o) return; o.g.setTargetAtTime(v, t, tc); if (r) o.r.setTargetAtTime(r, t, .2); }, sp = clamp((s.speed - 6) / 26), gust = .8 + .2 * Math.sin(t * .37) * Math.sin(t * .83 + 1);
    this.cv.gain.setTargetAtTime([0, .45, 1][this.amb] * (s.war ? .45 : 1), t, .8); this.rz.g.setTargetAtTime((.10 + sp * sp * .22 + s.dive * .06) * gust, t, .25); this.rz.f.setTargetAtTime(190 + sp * 620 + s.dive * 260, t, .3);
    k('deniz', s.sea * .20); k('kalabalik', s.city * .07, 1, .9); k('yagmur', (s.rain || 0) * .16, 1, .9); k('pervane', (s.dron || 0) * .42, 1.6, .2);
    // müzik: istenen parça hazırsa geçiş yapar, değilse eldeki sürer
    const m = s.scene || this.mode, rd = m === 'sus' || this.sus || this.M[m] || this.B[m] && this.cal(m); if (rd) for (const n in this.M) { const o = this.M[n], on = n === m && !this.sus, v = on ? MG[n] ?? 1 : 0; if (v !== o.v) { o.v = v; o.off = 0; o.g.setTargetAtTime(v, t, on ? .5 : 1.0); } if (!on && (o.off += dt) > 6 && !(/^[kc][123]$/.test(n) && this.want.includes(n))) this.kes(n); }
    if ((this.nextGull -= dt) < 0) { this.nextGull = 22 + Math.random() * 30; if (this.amb && !s.war && !s.scene) { const a = Math.random() * 6.28, r = 55 + Math.random() * 60; this.play('marti', .42 * this.amb, { d: { x: this.lst.x + Math.cos(a) * r, y: this.lst.y + 8, z: this.lst.z + Math.sin(a) * r }, e: .4, j: .16 }); } } if ((this.nextHorn -= dt) < 0) { this.nextHorn = 75 + Math.random() * 70; if (this.amb && !s.war) this.horn(s.hornV * .5 * this.amb); }
    if (s.hurt > 0 && (this.hb = (this.hb || 0) - dt) < 0) { this.hb = s.kalp || .95; this.play('kalp', s.hurt * .9, { r: s.kalp ? .8 : 1 }); }
  }
}
