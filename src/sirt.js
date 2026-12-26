// Sırtta taşıma: taşınan kuş, taşıyanın gövdesine bağlıdır. Yeri her karede o anki gövdeden hesaplanır, bu yüzden hız ne olursa olsun kopmaz;
// yalnız yatışı ve başı yaylıdır, ağırlığı oradan belli olur
import * as THREE from 'three';
import { clamp, damp } from './util.js';
const Q = () => new THREE.Quaternion(), V = () => new THREE.Vector3(), q0 = Q(), q1 = Q(), q2 = Q(), v0 = V(), v1 = V(), E = new THREE.Euler(0, 0, 0, 'YXZ');
// T: taşıyan, Y: taşınan. o.yaw çapraz yatış, o.can 1 diri 0 bitkin, o.sure tutunma süresi
export function sirtla(T, Y, dt, o = {}) {
  const r = T.root, y = Y.root, s = r.scale.x, k = y.scale.x, B = T.body, C = Y.body, can = o.can ?? 1; T.sirtN = 3; Y.binN = 3; let S = Y.sir; if (!S || S.T !== T || S.bos) S = Y.sir = { T, u: 0, rx: 0, rz: 0, vx: 0, vz: 0, dy: 0, dv: 0, ln: null, p: null, q: null };
  q0.copy(r.quaternion).multiply(B.quaternion); v0.copy(B.position).multiplyScalar(s).applyQuaternion(r.quaternion).add(r.position); // taşıyanın gövdesi, dünyada
  if (!S.p) { q1.copy(q0).invert(); S.p = C.position.clone().multiplyScalar(k).applyQuaternion(y.quaternion).add(y.position).sub(v0).applyQuaternion(q1); if (S.p.length() > 3) S.p.setLength(3); S.q = q1.clone().multiply(y.quaternion).multiply(C.quaternion); }
  // yay: ani yatış ve dalışta taşınan bir nefes geç kalır, ama gövdeden ayrılmaz
  E.setFromQuaternion(q0, 'YXZ'); if (S.ln) { const w = Math.min(dt, .034), a = clamp(E.z - S.ln.z, -.3, .3), b = clamp(E.x - S.ln.x, -.3, .3), h = clamp((v0.y - S.ln.y) / Math.max(dt, .004) - S.ln.vy, -6, 6); S.vz += (-S.rz * 70 - S.vz * 10) * w - a * 5; S.rz = clamp(S.rz + S.vz * w, -.20, .20); S.vx += (-S.rx * 70 - S.vx * 10) * w - b * 5; S.rx = clamp(S.rx + S.vx * w, -.16, .16); S.dv += (-S.dy * 190 - S.dv * 15) * w - h * .010; S.dy = clamp(S.dy + S.dv * w, -.010, .026); S.ln = { x: E.x, z: E.z, y: v0.y, vy: S.ln.vy + h * .5 }; } else S.ln = { x: E.x, z: E.z, y: v0.y, vy: 0 };
  // sırt üstü ile karın altı arasındaki pay: iki gövde yarıçapı, tüyler hafif ezilir
  v1.set(o.x || 0, .066 * s + .093 * k + S.dy + (o.h || 0), (o.z ?? -.045) * s); q1.setFromEuler(E.set((o.rx ?? .05) + S.rx, (o.yaw || 0), (o.rz || 0) + S.rz, 'YXZ'));
  S.u = Math.min(1, S.u + dt / (o.sure ?? .6)); const u = S.u * S.u * (3 - 2 * S.u); if (u < 1) { v1.lerpVectors(S.p, v1, u).y += Math.sin(u * Math.PI) * .10; q1.copy(S.q).slerp(q2.setFromEuler(E), u); }
  q2.copy(q0).multiply(q1); v0.add(v1.applyQuaternion(q0)); y.quaternion.copy(q2).multiply(q1.copy(C.quaternion).invert()); y.position.copy(v0).sub(v1.copy(C.position).multiplyScalar(k).applyQuaternion(y.quaternion));
  for (const l of Y.legs) for (const m of [l.a, l.b, l.f, l.th]) m.visible = false; if (can < 1) { Y.bas = damp(Y.bas || 0, 1 - can, 3, dt); Y.head.rotation.x += .55 * Y.bas; Y.head.position.y -= .045 * Y.bas; Y.head.rotation.z += .30 * Y.bas; Y.bd.pose(Y.head.position, Y.head.quaternion, 0); } return v0;
}
