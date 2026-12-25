// Ağır modellerin uzakta kullanılan sade halleri (aynı köşeler, daha az üçgen) ve zayıf cihazlar için hafif ışık hesabı
import * as THREE from 'three';
import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier';
export const sadeler = [], hazir = S.supported ? S.ready : Promise.resolve();
// oran: kalacak üçgen payı, hata: metre cinsinden en çok sapma, uzak: bu mesafeden sonra sade hali çizilir
// Hesap menü açıldıktan sonra, kare aralarında yapılır; açılışı bekletmez
const is_ = []; export function sadele(...a) { is_.push(a); }
export function sadeIs(ms) { const t = performance.now(); while (is_.length && performance.now() - t < ms) yap(...is_.shift()); return is_.length; }
function yap(m, oran, hata, uzak) {
  const g = m.geometry; if (!g.index || !S.supported) return; const P = g.attributes.position, I = g.index.array instanceof Uint32Array ? g.index.array : new Uint32Array(g.index.array);
  if (!g.boundingSphere) g.computeBoundingSphere(); const [x] = S.simplify(I, P.array, 3, Math.max(3, Math.floor(I.length * oran / 3) * 3), hata, ['Prune', 'ErrorAbsolute']);
  if (!x.length || x.length > I.length * .9) return; const lo = new THREE.BufferGeometry(); for (const k in g.attributes) lo.setAttribute(k, g.attributes[k]); lo.setIndex(new THREE.BufferAttribute(new Uint32Array(x), 1)); lo.boundingBox = g.boundingBox; lo.boundingSphere = g.boundingSphere;
  m.updateMatrixWorld(); const s = g.boundingSphere.clone().applyMatrix4(m.matrixWorld), b = g.boundingBox?.clone().applyMatrix4(m.matrixWorld); let go = lo; if (uzak < 1e6 && x.length > 6000) { const [z] = S.simplify(x, P.array, 3, Math.floor(x.length * .3 / 3) * 3, hata * 3.2, ['Prune', 'ErrorAbsolute']); if (z.length && z.length < x.length * .85) { go = new THREE.BufferGeometry(); for (const k in g.attributes) go.setAttribute(k, g.attributes[k]); go.setIndex(new THREE.BufferAttribute(new Uint32Array(z), 1)); go.boundingBox = g.boundingBox; go.boundingSphere = g.boundingSphere; } }
  sadeler.push({ m, hi: g, lo, go, s, b, uzak });
}
export function sadeLod(p) { for (const k of sadeler) { const d = k.b ? k.b.distanceToPoint(p) : Math.max(0, k.s.center.distanceTo(p) - k.s.radius); k.m.geometry = d < k.uzak ? k.hi : hf.on && d > Math.max(90, k.uzak * 2) ? k.go : k.lo; } }
export function sadeAyna(on) { for (const k of sadeler) { if (on) { k.g = k.m.geometry; k.m.geometry = k.go; } else k.m.geometry = k.g; } }

// Gölge haritası her zaman sade modelle çizilir: ana görüntünün listesi o sırada çoktan kurulmuştur
// Zayıf cihazda gölge haritasına giremeyecek kadar uzak olanlar hiç gönderilmez
export function sadeGolge(R, sc, P) { const S = R.shadowMap, f = S.render; let U = null; const kes = v => { for (const k of U) if (v) { k.o.castShadow = k.c.distanceTo(P()) - k.r < 110; } else k.o.castShadow = true; }; S.render = function (...a) { if (S.autoUpdate === false && S.needsUpdate === false) return; if (hf.on && !U && !is_.length) { U = []; for (const o of sc.children) if (o.isMesh && !o.isInstancedMesh && o.castShadow && o.geometry.boundingSphere && o.geometry.index?.count > 1500) { const b = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld); if (b.radius > 900) o.castShadow = false; else U.push({ o, c: b.center, r: b.radius }); } } if (U) kes(1); for (const k of sadeler) { k.w = k.m.geometry; k.m.geometry = hf.on ? k.go : k.lo; } f.apply(S, a); for (const k of sadeler) k.m.geometry = k.w; if (U) kes(0); }; }
export const hf = { on: 0 };
// Standart malzemenin ışık modelini Lambert'e indirir; ortam ışığını küp doku yerine yarımküre ışığı verir
export function hafif() {
  hf.on = 1; const C = THREE.ShaderChunk;
  C.lights_physical_pars_fragment += `
#undef RE_Direct
#undef RE_IndirectDiffuse
#undef RE_IndirectSpecular
void hfD(const in IncidentLight l,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 c,const in PhysicalMaterial m,inout ReflectedLight r){ vec3 e=saturate(dot(n,l.direction))*l.color; r.directDiffuse+=e*RECIPROCAL_PI*m.diffuseContribution; if(m.roughness<.5){ float g=1.-m.roughness; r.directSpecular+=e*pow(saturate(dot(n,normalize(l.direction+v))),8.+g*g*220.)*g*g*.16; } }
void hfI(const in vec3 i,const in vec3 p,const in vec3 n,const in vec3 v,const in vec3 c,const in PhysicalMaterial m,inout ReflectedLight r){ r.indirectDiffuse+=i*RECIPROCAL_PI*m.diffuseContribution; }
#define RE_Direct hfD
#define RE_IndirectDiffuse hfI
`;
  C.lights_fragment_begin = C.lights_fragment_begin.replace('#ifdef STANDARD', '#ifdef HF_YOK');
  C.lights_physical_fragment = C.lights_physical_fragment.replace('diffuseColor.rgb * ( 1.0 - metalnessFactor )', 'diffuseColor.rgb * ( 1.0 - metalnessFactor * .55 )');
}
