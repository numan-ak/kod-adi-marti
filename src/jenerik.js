// Jenerik: şafakta sürüyle şehrin üstünden son uçuş, üstünde akan yazılar
import * as THREE from 'three';
import { FILM, SAFAK, ez, up } from './sahne.js';
import { V3 } from './dunya.js';
import { ll } from './geo.js';
import { clamp, lerp } from './util.js';
import { esc } from './ui.js';
import { fedora } from './techizat.js';
const T0 = 8, T1 = 52, T2 = 60; // başlık biter, yazılar biter, sahne biter
const Y = [
  [['Yapım ve yönetim', 'Produced and directed by'], ['Numan AK']],
  [['Hikâye ve oyun tasarımı', 'Story and game design'], ['Numan AK']],
  [['Oynayanlar', 'Cast'], [['Martı', 'Gull'], ['Jonathan'], ['Simitçi Nuri', 'Nuri the simit seller'], ['Poyraz'], ['Kanca'], ['Karga Kraliçe', 'The Crow Queen'], ['Tekir Paşa', 'Tekir Pasha'], ['Demir Kanat', 'Iron Wing']]],
  [['Sesler', 'Voices'], ['elevenlabs.io']],
  [['Müzik', 'Music'], [['Bu oyun için yazıldı', 'Written for this game']]],
  [['Ses efektleri', 'Sound effects'], ['Kenney', ['OpenGameArt katkıcıları', 'OpenGameArt contributors']]],
  [['İnsan modelleri', 'Human models'], ['MakeHuman']],
  [['Araçlar', 'Made with'], ['Three.js', 'Blender', 'Sofia Sans']],
  [['Mekân', 'Location'], [['Eminönü, Galata, Karaköy, Kız Kulesi', 'Eminönü, Galata, Karaköy, the Maiden\'s Tower'], 'İstanbul']],
  [['Saygıyla', 'With respect to'], ['Richard Bach', ['Martı Jonathan Livingston', 'Jonathan Livingston Seagull']]],
  [null, [['Sürüden kovulan bütün martılara.', 'For every gull cast out of the flock.']]]
];
const BAS = [['Bir', 'Numan AK', 'oyunu'], ['A', 'Numan AK', 'game']], SON = [['Kırk martı.', 'Hepsi evde.'], ['Forty gulls.', 'All of them home.']];
const P = (lo, la, h) => { const [x, z] = ll(lo, la); return V3(x, h, z); }, E = () => document.querySelector('#jen');
const kapa = () => { const e = E(); e.className = ''; e.innerHTML = ''; };
const ac = ui => { const e = E(), i = ui.li, t = q => esc(Array.isArray(q) ? q[i] ?? q[0] : q); e.innerHTML = `<h2><i>${BAS[i][0]}</i><b>${BAS[i][1]}</b><i>${BAS[i][2]}</i></h2><div>${Y.map(([a, b]) => `<section>${a ? `<small>${t(a)}</small>` : ''}${b.map(q => `<p>${t(q)}</p>`).join('')}</section>`).join('')}</div><h3><span>${SON[i][0]}</span><span>${SON[i][1]}</span></h3>`; e.className = 'on'; };
// yazılar sahne saatiyle akar: duraklatınca durur
const ak = s => { const e = E(), d = e.children[1]; if (!d) return; e.classList.toggle('bas', s > .8 && s < T0 - 1.2); e.classList.toggle('son', s > T1 + .8 && s < T2 - .4); const H = e.clientHeight, L = d.offsetHeight, u = clamp((s - T0) / (T1 - T0)); d.style.transform = `translateY(${lerp(H + 10, -L - 10, u)}px)`; d.style.visibility = u > 0 && u < 1 ? 'visible' : 'hidden'; };
// a'dan b'ye uçuş; kam: kuşa göre yan, geri, yükseklik (başta ve sonda), bak: bakılan yerin ileri payı
const cek = (d, a, b, kam, fov, eg = 0) => { let A, B, D, S; return {
  d, on() { A = a(); B = b(); D = B.clone().sub(A).setY(0).normalize(); S = V3(-D.z, 0, D.x); },
  a(M, F, u, s) { const y = (k, o) => A.clone().lerp(B, k).addScaledVector(S, o + Math.sin(k * 5) * eg).add(V3(0, Math.sin(k * 7) * .8, 0)); F.uc(M.G, y, u * .97, 0, { flap: s % 4.2 > 2.4 ? .06 : .5 }); F.uc(M.C, y, Math.max(0, u * .97 - .012), 1.7, { flap: .7, wob: .15 }); M.p = M.G.root.position; M.suru(F, y, u * .97, D, S); ak(M.gec + s); M.son = M.gec + s; },
  c(M, u) { const k = ez(u), p = M.p.clone().addScaledVector(S, lerp(kam[0], kam[3], k)).addScaledVector(D, lerp(kam[1], kam[4], k)).add(V3(0, lerp(kam[2], kam[5], k), 0)); return [p, M.p.clone().addScaledVector(D, kam[6]).add(V3(0, kam[7] || 0, 0)), fov, M.p]; } }; };
FILM.jenerik = { wx: { ...SAFAK, cloud: .75, fog: 1.1 }, ch: 0,
  mk(F) {
    const A = F.A; this.G = F.kus('marti0'); (this.G.sapkaJ ||= fedora(this.G)).visible = true; this.C = F.kus('genc'); this.C.root.scale.setScalar(.92); this.gec = 0; this.p = V3(); const f = A.life.fm, n = 38, m = F.koy(new THREE.InstancedMesh(f.geometry, f.material, n)); m.frustumCulled = false; const O = new THREE.Object3D(); ac(A.ui); A.audio.sus = 0; setTimeout(() => A.cine?.film && A.audio.talk('num', A.audio.lang), 2600);
    this.suru = (F, y, k, D, S) => { for (let i = 0; i < n; i++) { const r = (i >> 1) + 1, s = i & 1 ? 1 : -1, ph = i * 1.7, h = y(k, 0); h.addScaledVector(D, -4 - r * 2.1 + Math.sin(F.t * .5 + ph) * .9).addScaledVector(S, s * (1.6 + r * 1.55) + Math.sin(F.t * .37 + ph * 2) * .9); h.y += 1.2 + Math.sin(F.t * .8 + ph) * .7 + (i % 3) * .6; O.position.copy(h); O.rotation.set(0, Math.atan2(D.x, D.z) + Math.sin(F.t * .6 + ph) * .1, Math.sin(F.t * .7 + ph) * .14, 'YXZ'); O.scale.setScalar(A.cam.position.distanceToSquared(h) < 49 ? .0001 : .95); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.instanceMatrix.needsUpdate = true; };
  },
  shots: [
    cek(8, () => P(28.9800, 41.0195, 9), () => P(28.9812, 41.0196, 13), [2.2, 5.5, .3, -1.5, 6.5, 1.2, -6], 46),
    cek(13, () => P(28.9776, 41.0238, 62), () => P(28.9736, 41.0268, 74), [-7, -9, 3.5, 6, -10, 2, 14, -1], 50, 2),
    cek(13, () => P(28.9752, 41.0215, 24), () => P(28.9728, 41.0180, 19), [5, 6, 1.5, 8, -7, 5, 3], 50, 2),
    cek(13, () => P(28.9742, 41.0184, 58), () => P(28.9684, 41.0174, 84), [-6, -9, 2.5, 6, -11, 3.5, 24, 0], 50, 2),
    cek(13, () => P(29.0000, 41.0208, 16), () => P(29.0060, 41.0216, 30), [3, -7, 1.2, 1, -20, -4, 26, 3], 44, 1)
  ] };
{ let g = 0; for (const s of FILM.jenerik.shots) { const o = s.on, b = g; s.on = (M, F) => { M.gec = b; o(M, F); }; g += s.d; } }
export { kapa as jenerikKapa };
