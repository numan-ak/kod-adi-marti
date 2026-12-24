// Kod Adı Martı: açılış, kalite, oyun döngüsü
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { U, clamp, damp, lerp } from './util.js';
import { makeAtlas, makeCityMaterial } from './build.js';
import { Sky } from './sky.js';
import { Water, waveY } from './water.js';
import { buildTerrain, buildQuays, buildBuildings, buildTrees, green, buildGlows, updateLod, mirrorLod } from './city.js';
import { buildLandmarks, buildFlags } from './landmarks.js';
import { Life } from './life.js';
import { Gull } from './gull.js';
import { Ground } from './ground.js';
import { buildPier } from './pier.js';
import { Meydan, unpack } from './meydan.js';
import { toW } from './meydanyer.js';
import props from './props.json';
import { Yer } from './dunya.js';
import { Efekt } from './efekt.js';
import { Ajan } from './ajan.js';
import { cast, covers } from './dunya.js';
import { Player, Input } from './player.js';
import { Game, store } from './game.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { sdf, surface, ground, ll } from './geo.js';
import { idler, isit } from './yukle.js';
import { YARIS, MIS, SON_OKU } from './hikaye.js';
import { E as EK, coarse, onSize, measure, px, ios, app } from './ekran.js';

const $ = s => document.querySelector(s);
const opt = { lang: (navigator.language || 'tr').startsWith('tr') ? 'tr' : 'en', sfx: true, music: true, q: 'auto', inv: false, sens: 1, amb: 1, zor: 1, ...store.get('marti.opt', {}) };
const hq = new URLSearchParams(location.search), Q = { high: { mirror: .55, shadow: 2048, shadowR: 130, atlas: 512, pr: 1.75, post: 1, envEvery: 3, hi: 1 }, mid: { mirror: .4, shadow: 1024, shadowR: 90, atlas: 512, pr: 1.25, post: 1, envEvery: 5, hi: 1 }, low: { low: 1, mirror: coarse ? .3 : .25, shadow: 1024, shadowR: 60, atlas: 256, pr: 1.25, post: 0, envEvery: 9, hi: 0 } };
let lv = hq.get('q') || opt.q; if (!Q[lv]) lv = coarse ? 'low' : (navigator.hardwareConcurrency || 4) >= 8 ? 'high' : 'mid'; const q = Q[lv];
if (hq.get('lang')) opt.lang = hq.get('lang') === 'en' ? 'en' : 'tr';
const ui = new UI(opt), audio = new Audio(); audio.lang = ui.lang; audio.sfx = opt.sfx; audio.amb = opt.amb; audio.music = opt.music;

const next = () => new Promise(r => document.hidden ? setTimeout(r, 0) : requestAnimationFrame(() => setTimeout(r, 0)));
let this_ = 0; const step = async i => { $('#ag').style.setProperty('--p', Math.min(1, ((this_ += 1) + .5) / 7)); $('#lp').textContent = ui.t.loads[i]; await next(); };

async function boot() {
  let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('#c'), antialias: !q.post, powerPreference: 'high-performance', stencil: false }); } catch (e) { $('#lp').textContent = ui.t.err; return; }
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .82; renderer.shadowMap.enabled = q.shadow > 0; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.info.autoReset = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .12, 9000); scene.add(cam);
  await step(0); const sky = new Sky(scene, q), water = new Water(scene, q, sky.noise);
  await step(1); const atlas = makeAtlas(q.atlas), mat = makeCityMaterial(atlas, q.hi);
  const mey = await Meydan.load(q.low, q.hi, k => { $('#lp').textContent = ui.t.loads[1] + ' %' + Math.round(k * 100); });
  await step(2); const dyn = { flags: [] }, lamps = []; buildTerrain(scene, mat); buildQuays(scene, mat, lamps);
  await step(4); buildLandmarks(scene, mat, q.hi, lamps, dyn);
  await step(3); const st = buildBuildings(scene, mat, q); mey.bridge = dyn.bridge; mey.build(scene); for (const [u, v] of props.trees) green.unshift(toW(u, v)); for (const [u, y, v] of props.lamps) { const [x, z] = toW(u, v); lamps.push(x, y, z); } buildTrees(scene, q);
  await step(5); const life = new Life(scene, mat, q, dyn, water); mey.folk(scene, life.crowd); buildFlags(scene, dyn.flags); const glows = buildGlows(scene, lamps, 5);
  await step(6); const gull = new Gull(q.low); scene.add(gull.root); const pier = buildPier(scene, dyn); const pl = new Player(gull), inp = new Input($('#c')); inp.invert = opt.inv; inp.sens = opt.sens; const yer = new Yer(new Ground(scene, life.ferries)); pl.G = yer.build(scene, mat); const game = new Game(scene, pl, life, audio, ui); game.mey = mey; mey.whoosh = n => audio.play('kumas', Math.min(.6, .1 * n), { r: 1.6 }); mey.bell = t => { const d = Math.hypot(t.p[0] - pl.pos.x, t.p[2] - pl.pos.z); if (d < 120) audio.bell(.16 * (1 - d / 120)); };
  const fx = new Efekt(scene, q.low), kedi = await unpack('pk-kedi'), A = new Ajan({ scene, pl, inp, game, life, mey, audio, ui, fx, sky, cam, kedi, mat, yer, low: q.low }); ui.A = A; ui.apply(); ui.hp(A);
  // açılış pozu: martı iskele babasında
  const vd = new THREE.Vector3(-.95, 0, .31).normalize();
  const toPier = () => { pl.pos.set(pier.x, pier.y, pier.z); const h = new THREE.Vector3(.31, 0, .95).multiplyScalar(.84).addScaledVector(vd, -.54); pl.yaw = Math.atan2(-h.x, -h.z); pl.land(pier.y, null, 'pier'); pl.pos.y = pier.y; pl.pin = true; }; const lnd = pl.ev.land; pl.ev.land = null; toPier(); pl.ev.land = lnd; gull.fold = gull.g = 1;

  let comp = null, bloom, dof = null, dk = 0; if (q.post) {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); rt.depthTexture = new THREE.DepthTexture(4, 4); rt.depthTexture.type = THREE.UnsignedIntType; comp = new EffectComposer(renderer, rt); comp.addPass(new RenderPass(scene, cam)); bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .24, .55, 1.25); comp.addPass(bloom); dof = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tD: { value: null }, uF: { value: 1.4 }, uK: { value: 0 }, uA: { value: 1.7 }, uNF: { value: new THREE.Vector2(.12, 9000) } }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse,tD; uniform float uF,uK,uA; uniform vec2 uNF; float dz(vec2 p){ float z=texture2D(tD,p).r; return uNF.x*uNF.y/(uNF.y-z*(uNF.y-uNF.x)); } float coc(float d){ return clamp(abs(d-uF)-.22,0.,1e4)/max(d,.05)*uK; } void main(){ float d=dz(u),c=min(coc(d),1.); vec3 s=texture2D(tDiffuse,u).rgb; float w=1.; float R=.0125; for(int i=1;i<34;i++){ float f=float(i),r=sqrt(f/34.),a=f*2.39996; vec2 o=vec2(cos(a)/uA,sin(a))*r*R; vec2 q=u+o; float e=dz(q),k=min(coc(e),1.); float g=e<d?k:min(k,c); float ww=smoothstep(r-.12,r+.02,g); vec3 t=texture2D(tDiffuse,q).rgb; ww*=1.+min(dot(t,vec3(.33)),2.)*.12; s+=t*ww; w+=ww; } gl_FragColor=vec4(s/w,1.); }` }); dof.render = function (r, wb, rb, ...a) { this.uniforms.tD.value = rb.depthTexture; ShaderPass.prototype.render.call(this, r, wb, rb, ...a); }; dof.enabled = false; comp.addPass(dof); comp.addPass(new OutputPass());
    comp.addPass(new ShaderPass({ uniforms: { tDiffuse: { value: null }, uT: U.uTime }, vertexShader: 'varying vec2 u; void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u; uniform sampler2D tDiffuse; uniform float uT; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.10); c=mix(c,c*c*(3.-2.*c),.12); c*=mix(vec3(.97,.99,1.05),vec3(1.03,1.,.96),smoothstep(.15,.7,l)); vec2 q=u-.5; c*=1.-dot(q,q)*.42; c+=(fract(sin(dot(u*973.1+uT,vec2(12.9898,78.233)))*43758.5)-.5)*.014; gl_FragColor=vec4(c,1.);}' }));
  }
  let pr = Math.min(devicePixelRatio || 1, q.pr), W = 0, H = 0; const size = () => { W = EK.W; H = EK.H; if (!W || !H) return; renderer.setPixelRatio(pr); renderer.setSize(W, H, false); if (comp) { comp.setPixelRatio(pr); comp.setSize(W, H); } water.resize(W * pr, H * pr); cam.aspect = W / H; cam.updateProjectionMatrix(); }; onSize(() => size()); size();
  // gürültü dokusu (geri dönüş sahneleri)
  { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), d = x.createImageData(128, 128); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); $('#grain').style.backgroundImage = `url(${c.toDataURL()})`; }

  let ft = null, startT = 0, sR = q.shadowR, t = 0, playing = false, held = false, menuA = 0; A.weather(0);
  let skT = 0; const wind = pl.wind; const on = ui.on = {
    yaris() { audio.start(); wide(); ui.show(null); ui.puan(null); ui.fade(() => { playing = true; ui.playing = true; A.on = 1; on.resume(); A.hp = A.mx; A.yaris(); ui.hp(A); }); if (!coarse) inp.lock(); },
    play(i) { audio.start(); if (!opt.zs) { ui.modI = i; ui.show('mod'); return; } wide(); if (playing && i == null) { on.resume(); return; } ui.show(null); ui.fade(() => { playing = true; ui.playing = true; A.on = 1; on.resume(); A.hp = A.mx; A.L = MIS; A.start(i ?? A.s.m, 1); ui.hp(A); }); if (!coarse) inp.lock(); },
    foto(v) { if (v && !(playing && held)) return; ft = v ? { a: pl.aim.y + .5, p: .12, r: 2.6, q: new Map() } : null; $('#foto').hidden = !v; $('#foto p').textContent = coarse ? ui.t.fotoIt : ui.t.fotoI; ui.show(v ? null : 'menu'); },
    cek() { draw(); const s = renderer.domElement, c = document.createElement('canvas'); c.width = s.width; c.height = s.height; const x = c.getContext('2d'); x.drawImage(s, 0, 0); const h = c.height * .045; x.font = `800 ${h}px 'Sofia Sans Extra Condensed Variable'`; x.textBaseline = 'middle'; const T = ui.t.endP.join(' ').toLocaleUpperCase(ui.lang), w = x.measureText(T).width; x.fillStyle = '#b3261e'; x.fillRect(h * .8, c.height - h * 2.1, w + h * .9, h * 1.35); x.fillStyle = '#f2e7cf'; x.fillText(T, h * 1.25, c.height - h * 1.38); c.toBlob(async b => { const f = new File([b], 'marti.jpg', { type: 'image/jpeg' }); if (coarse && navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'marti.jpg'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }, 'image/jpeg', .93); },
    free() { audio.start(); wide(); $('#end').hidden = true; ui.show(null); ui.fade(() => { playing = true; ui.playing = true; A.on = 1; on.resume(); A.hp = A.mx; A.L = MIS; document.body.classList.remove('yaris'); A.serbest(); }); if (!coarse) inp.lock(); },
    resume() { held = false; inp.enabled = true; ui.show(null); document.body.classList.add('play'); document.body.classList.remove('dur'); audio.pause(false); $('#c').focus(); if (!inp.locked) inp.lock(); },
    pause() { if (!playing || held) return; held = true; pT = performance.now(); inp.enabled = false; inp.unlock(); inp.mf = inp.mz = false; inp.k = {}; document.body.classList.remove('play'); document.body.classList.add('dur'); $('#pl').dataset.t = 'cont'; ui.apply(); ui.show('menu'); audio.pause(true); },
    ended() { held = true; inp.enabled = false; inp.unlock(); document.body.classList.remove('play'); }, over() { A.save(); location.reload(); }, opt(k) { if (k === 'sfx' || k === 'music') audio.set(k, opt[k]); if (k === 'fps') $('#fps').hidden = !opt.fps; if (k === 'amb') audio.amb = opt.amb; if (k === 'inv') inp.invert = opt.inv; if (k === 'sens') inp.sens = opt.sens; }
  };
  // telefonda yatay ekran: tam ekrana geç, yönü kilitle; olmuyorsa ekran.js sayfayı çevirir
  const wide = async () => { if (!coarse) return; try { if (!document.fullscreenElement) await (document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }) ?? document.documentElement.webkitRequestFullscreen?.()); } catch { } try { await screen.orientation?.lock?.('landscape'); } catch { } setTimeout(measure, 300); };
  addEventListener('pointerdown', () => audio.start(), { once: true }); addEventListener('keydown', () => audio.start(), { once: true }); let pT = 0; inp.on.key = c => { if (A.okuyor && !held && ['Space', 'Enter', 'KeyE', 'KeyT'].includes(c)) { ui.okuIleri(); return; } if (c === 'KeyT' && A.ani && !held) { A.skip(); return; } if (A.ani?.kilit && c === 'Space') return; if (A.cine && !held && ['Space', 'Enter', 'KeyE', 'KeyT'].includes(c)) { if (performance.now() - skT > 400) { skT = performance.now(); A.skip(); } return; } if (ft && (c === 'Escape' || c === 'KeyP')) { on.foto(0); pT = performance.now(); return; } if (c === 'Escape' || c === 'KeyP') { if (performance.now() - pT < 350) return; if (held) { if (playing && ui.open) ui.open === 'menu' ? on.resume() : ui.show('menu'); else if (!playing) ui.show('menu'); } else playing ? on.pause() : ui.show('menu'); return; } if (!playing || held) return; if (/^Digit[1-7]$/.test(c)) A.slot(+c[5] - 1); else ({ KeyE: () => A.use(), KeyQ: () => A.wheel(1), KeyF: () => A.melee(), KeyX: () => A.drop(), KeyR: () => A.reload(), KeyC: () => { pl.fp = !pl.fp; }, KeyT: () => A.skip(), KeyM: () => { opt.music = !opt.music; ui.keep(); on.opt('music'); }, Tab: () => A.wheel(1) })[c]?.(); };
  inp.on.wheel = d => A.wheel(d); inp.on.unlock = () => on.pause();
  const jy = $('#joy'); inp.on.joy = j => { if (!coarse) return; jy.style.opacity = j ? 1 : 0; if (j) { jy.style.transform = `translate(${j.x}px,${j.y}px)`; jy.firstElementChild.style.transform = `translate(${j.dx * 40}px,${j.dy * 40}px)`; } };
  document.querySelectorAll('[data-h]').forEach(b => { const k = b.dataset.h, s = v => e => { e.preventDefault(); inp.btn[k] = v; b.classList.toggle('dn', v); if (k === 'fire') { if (v && e.pointerId != null) { b.setPointerCapture?.(e.pointerId); inp.aimT = { id: e.pointerId, ...px(e) }; } else if (inp.aimT?.id === e.pointerId) inp.aimT = null; } }; b.addEventListener('pointerdown', s(true)); b.addEventListener('pointermove', e => inp.drag(e)); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, s(false)); if (k !== 'fire') b.addEventListener('pointerleave', s(false)); });
  addEventListener('mousedown', () => { if (A.okuyor && !held && !coarse) ui.okuIleri(); }); addEventListener('visibilitychange', () => { if (document.hidden && playing && !held) on.pause(); audio.sleep(document.hidden); });

  const E = new THREE.Euler(0, 0, 0, 'YXZ');
  const sim = dt => {
    { const ag = A.slT > 0; if (ag) { A.slT -= dt; dt *= A.slT < .18 ? lerp(1, A.slow, A.slT / .18) : A.slow; } audio.agir((ag && A.slU > .4 || A.ani_?.gt || A.sok > 0) && playing ? 1 : 0); } t += dt; U.uTime.value = t; const st_ = A.wx?.storm ? 2.6 : 1, ws = (3.2 + Math.sin(t * .05) * 1.4 + Math.sin(t * .23) * .6) * (playing ? st_ : 1); wind.set(ws * .74, 0, -ws * .67); life.update(dt, t, cam.position); mey.update(dt, t, pl, cam.position, wind); fx.update(dt, cam.position, ws, A.rain || 0);
    if (playing) { if (A.cine) { inp.x = inp.y = 0; inp.flap = inp.dive = inp.fire = inp.zoom = false; inp.mx = inp.my = 0; } else { inp.read(); if (A.ani?.kilit) { inp.x = inp.y = 0; inp.flap = inp.dive = false; } if (A.okuyor) { inp.x = inp.y = inp.mx = inp.my = 0; inp.flap = inp.dive = inp.fire = inp.zoom = false; } if (pl.state !== 'dead') pl.steer(dt, inp); } if (!A.cine || pl.state === 'perch' && !A.cine.film) pl.update(dt, t, inp); game.update(dt, t); A.update(dt, t); if (A.cine) A.cineCam(cam); else pl.camera(cam, dt, t, inp, (o, d, l) => cast(o, d, l, pl.state === 'dead' ? null : pl.G).k); }
    else { // açılış: yakın plan, hafif nefes alan kamera
      menuA += dt; inp.x = inp.y = 0; inp.flap = false; pl.pin = true; pl.update(dt, t, inp); const nar = W < H, p = pl.pos, rt = new THREE.Vector3(-vd.z, 0, vd.x), D = nar ? 1.95 : 1.32, br = Math.sin(menuA * .23) * .035; cam.position.set(p.x, p.y + .16 + Math.sin(menuA * .31) * .012, p.z).addScaledVector(vd, -D).addScaledVector(rt, (nar ? .02 : -.36) + br); const la = new THREE.Vector3(p.x, p.y + (nar ? -.30 : .165), p.z).addScaledVector(rt, (nar ? .02 : -.36) + br * .3).addScaledVector(vd, 2); cam.lookAt(la); if (cam.fov !== 44) { cam.fov = pl.fov = 44; cam.updateProjectionMatrix(); } game.parts.update(dt); A.t = t; A.bolt(dt);
    }
    const P = pl.pos, sd = sdf(P.x, P.z); let hv = 0; for (const f of life.ferries) hv = Math.max(hv, .13 / (1 + f.m.position.distanceTo(P) / 90)); audio.update(dt, { speed: playing && !A.cine ? pl.vel.length() : 6, alt: P.y, dive: pl.diveA, sea: clamp(1 - P.y / 70) * clamp(.4 - sd / 80), city: A.ch === 0 || !playing ? clamp(1 - P.y / 60) * clamp(.3 + sd / 120) : 0, hornV: hv, rain: A.rain || 0, pos: P, yaw: playing ? pl.aim.y : 0, dron: playing ? A.dron : 0, scene: !playing ? 'k1' : A.cine?.film ? 'jenerik' : A.ani ? A.ani.S.muz : null, war: playing && A.combat, hurt: A.son_ ? A.son_.sag ? .55 * (1 - A.son_.p) + .12 : 0 : playing && !A.dead && A.hp < 28 ? .8 : 0, kalp: A.son_ ? 1 + A.son_.p * 1.6 : 0 });
  };
  let degr = 0, fr = 0, fdt = .016; const draw = () => { renderer.info.reset(); U.uCam.value.copy(cam.position); { const st = pl.state !== 'fly' && pl.state !== 'approach'; sR += ((st ? (q.low ? 26 : 46) : q.shadowR) - sR) * .06; sky.zoom(Math.round(sR / 6) * 6); if (bloom) bloom.strength += ((st ? .10 : .24) - bloom.strength) * .05; if (dof) { dk += ((st ? (A.cine ? .55 : playing ? (A.combat ? .03 : .09) : .95) : .05) - dk) * .05; dof.enabled = !pl.fp && dk > .02; dof.uniforms.uK.value = dk; dof.uniforms.uF.value = Math.max(.4, cam.position.distanceTo(A.cine ? A.cine.e.pos : pl.pos)); dof.uniforms.uA.value = cam.aspect; } } sky.follow(pl.pos); updateLod(cam.position, (q.low ? 420 : q === Q.mid ? 650 : 900) * (degr ? .6 : 1)); fr++; sky.env(renderer, t); water.update(cam); cam.updateMatrixWorld(); if (water.rt && (!degr || fr & 1)) { mirrorLod(true); water.mirror(renderer, cam, [gull.root, game.parts.o, life.fm, pier.G, ...mey.small(), ...fx.hide(), A.kr.m, A.beam, ...A.en.filter(e => e.o).map(e => e.o)]); mirrorLod(false); } renderer.toneMappingExposure = lerp(.92 - .16 * clamp(sky.e * 1.4), 1.3, U.uNight.value) * (1 + Math.max(0, A.lgF || 0) * .9); if (comp) comp.render(); else renderer.render(scene, cam); if (playing) ui.hud(A, cam, fdt); };
  // fotoğraf modu: martının çevresinde serbest kamera
  const fotoKam = () => { const c = pl.pos.clone(); c.y += .22; const d = new THREE.Vector3(Math.sin(ft.a) * Math.cos(ft.p), Math.sin(ft.p), Math.cos(ft.a) * Math.cos(ft.p)), k = Math.max(.5, Math.min(ft.r, cast(c, d, ft.r + .3).k - .25)); cam.position.copy(c).addScaledVector(d, k); cam.lookAt(c); if (cam.fov !== 50) { cam.fov = pl.fov = 50; cam.updateProjectionMatrix(); } };
  { const F = $('#foto'), ar = () => { const [a, b] = [...ft.q.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }; F.addEventListener('pointerdown', e => { if (e.target.tagName === 'BUTTON') return; ft.q.set(e.pointerId, px(e)); F.setPointerCapture(e.pointerId); }); F.addEventListener('pointermove', e => { const o = ft?.q.get(e.pointerId); if (!o) return; const n = px(e); if (ft.q.size > 1) { const a = ar(); ft.q.set(e.pointerId, n); ft.r = clamp(ft.r * a / Math.max(20, ar()), .7, 14); return; } ft.a -= (n.x - o.x) * .006; ft.p = clamp(ft.p + (n.y - o.y) * .005, -.5, 1.4); ft.q.set(e.pointerId, n); }); for (const n of ['pointerup', 'pointercancel']) F.addEventListener(n, e => ft?.q.delete(e.pointerId)); F.addEventListener('wheel', e => { ft.r = clamp(ft.r * Math.exp(e.deltaY * .001), .7, 14); }, { passive: true }); }
  $('#fps').hidden = !opt.fps; let fT = 0, fN = 0; const sayFps = raw => { fT += raw; fN++; if (fT > .5) { if (opt.fps) $('#fps').textContent = Math.round(fN / fT) + ' fps, ' + Math.round(W * pr) + '×' + Math.round(H * pr); fT = fN = 0; } };
  let last = 0, acc = 0, n = 0, slow = 0; const loop = now => {
    requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; measure(); sayFps(raw); if (A.okuyor && playing && !held) return; if (held && playing) { if (ft) fotoKam(); draw(); return; } const dt = fdt = Math.min(raw, .05); const k = dt > .026 ? 2 : 1; for (let i = 0; i < k; i++) sim(dt / k); draw();
    if (raw < .5) { acc += raw; n++; } if (acc > 1.6) { const ms = acc / n * 1000; acc = n = 0; const mx = Math.min(devicePixelRatio || 1, q.pr); if (ms > 25 && pr > .6) { if (++slow > 1) { pr = Math.max(.6, pr * .85); size(); slow = 0; if (pr < .85) degr = 1; } } else { slow = 0; if (ms < 12.5 && pr < mx) { pr = Math.min(mx, pr * 1.08); size(); } } }
  };
  sky.env(renderer, 0, true); window.MARTI = { MIS, SON: SON_OKU, sim, draw, settle() { const st = pl.state !== 'fly'; sR = st ? (q.low ? 26 : 46) : q.shadowR; dk = st ? (A.cine ? .55 : playing ? (A.combat ? .03 : .09) : .95) : .05; if (bloom) bloom.strength = st ? .10 : .24; }, pl, cam, game, life, sky, ui, inp, on, renderer, scene, st, mey, pier, gull, A, fx, yer, covers, surf: surface, get playing() { return playing; }, go(i) { playing = true; ui.playing = true; A.on = 1; held = false; inp.enabled = true; ui.show(null); document.body.classList.add('play'); A.start(i, 1); }, set day(v) { sky.set(v); sky.envT = -99; }, get t() { return t; } };
  if (A.s.win) document.body.classList.add('win'); if (ios && !app) { const e = document.createElement('div'); e.id = 'iosn'; e.innerHTML = `<b>${ui.t.iosT}</b>${ui.t.iosP}`; $('#menu').append(e); }
  ui.show('menu'); sim(.016); draw(); $('#ag').style.setProperty('--p', 1); await next(); document.body.classList.add('ready'); if (!hq.has('still')) requestAnimationFrame(n => { last = n; loop(n); }); { const L = idler('sn-').filter(k => !/^sn-k-(tr|en)-/.test(k)), m = L.filter(k => /^sn-[kc]1$/.test(k)); setTimeout(() => isit([...m, ...L.filter(k => !/^sn-([kc][123]|p[a-z]+|ani\d|son\d|gizli|jenerik)$/.test(k))]), 1500); }
}
boot().catch(e => { console.error(e); $('#lp').textContent = e?.ag ? ui.t.errN : ui.t.err; });
