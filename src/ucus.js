// Kamera uçuşu: geçişin kendisi yolu gösterir. Arada bina varsa üstünden aşar
import { clamp } from './util.js';
import { surface } from './geo.js';
const yum = u => u * u * u * (u * (u * 6 - 15) + 10);
const yay = k => 1 - (2 * k - 1) ** 4;
export const UZAK = 420;
// uzaklığa göre süre
export const sure = d => clamp(.95 + d / 62, 1.1, 3.2);
export class Ucus {
  constructor(cam, hedef, T) { this.p = cam.position.clone(); this.q = cam.quaternion.clone(); this.f = cam.fov; this.T = T ?? sure(this.p.distanceTo(hedef)); this.L = 0; for (let u = .12; u <= .921; u += .04) { const k = yum(u), x = this.p.x + (hedef.x - this.p.x) * k, y = this.p.y + (hedef.y - this.p.y) * k, z = this.p.z + (hedef.z - this.p.z) * k, g = surface(x, z) + 2 - y; if (g > 0) this.L = Math.max(this.L, g / yay(k)); } this.yok = this.L > 45; } // yok: temiz yol bulunamadı, görüntü eriyerek geçilir
  // cam o an varış pozundadır; u ile başlangıçtan oraya taşınır
  uygula(cam, u) { const k = yum(clamp(u)), y = yay(k) * this.L; cam.position.lerpVectors(this.p, cam.position, k); cam.position.y += y; cam.quaternion.slerpQuaternions(this.q, cam.quaternion.clone(), k); const f = this.f + (cam.fov - this.f) * k; if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } }
}
