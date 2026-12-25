// Ağır modellerin uzakta kullanılan sade halleri (aynı köşeler, daha az üçgen) ve zayıf cihazlar için hafif ışık hesabı
import * as THREE from 'three';
import { MeshoptSimplifier as S } from 'meshoptimizer/simplifier';
export const sadeler = [], hazir = S.supported ? S.ready : Promise.resolve();
// oran: kalacak üçgen payı, hata: metre cinsinden en çok sapma, uzak: bu mesafeden sonra sade hali çizilir
export function sadele(m, oran, hata, uzak) {
  const g = m.geometry; if (!g.index || !S.supported) return; const P = g.attributes.position, I = g.index.array instanceof Uint32Array ? g.index.array : new Uint32Array(g.index.array);
  if (!g.boundingSphere) g.computeBoundingSphere(); const [x] = S.simplify(I, P.array, 3, Math.max(3, Math.floor(I.length * oran / 3) * 3), hata, ['Prune', 'ErrorAbsolute']);
  if (!x.length || x.length > I.length * .9) return; const lo = new THREE.BufferGeometry(); for (const k in g.attributes) lo.setAttribute(k, g.attributes[k]); lo.setIndex(new THREE.BufferAttribute(new Uint32Array(x), 1)); lo.boundingBox = g.boundingBox; lo.boundingSphere = g.boundingSphere;
  m.updateMatrixWorld(); const s = g.boundingSphere.clone().applyMatrix4(m.matrixWorld), b = g.boundingBox?.clone().applyMatrix4(m.matrixWorld); sadeler.push({ m, hi: g, lo, s, b, uzak });
}
export function sadeLod(p) { for (const k of sadeler) k.m.geometry = (k.b ? k.b.distanceToPoint(p) : Math.max(0, k.s.center.distanceTo(p) - k.s.radius)) < k.uzak ? k.hi : k.lo; }
export function sadeAyna(on) { for (const k of sadeler) { if (on) { k.g = k.m.geometry; k.m.geometry = k.lo; } else k.m.geometry = k.g; } }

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
