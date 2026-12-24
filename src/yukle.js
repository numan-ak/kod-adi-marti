// Varlıklar: tek dosyalık derlemede sayfanın içinde gömülü, web derlemesinde VERI listesindeki adreslerden iner
const V = window.VERI || null; let top = 0, inen = 0, yaz = null;
export const varMi = id => V ? id in V : !!document.getElementById(id);
export const idler = on => V ? Object.keys(V).filter(k => k.startsWith(on)) : [...document.querySelectorAll(`script[id^="${on}"]`)].map(e => e.id);
export const uzak = !!V;
export async function veri(id) {
  if (!V) { const s = atob(document.getElementById(id).textContent.trim()), a = new Uint8Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i); return a; }
  const [u, n] = V[id]; for (let k = 0; ; k++) try { const r = await fetch(u); if (!r.ok) throw Error(r.status); const b = new Uint8Array(await r.arrayBuffer()); if (yaz) { inen += n; yaz(inen / top); } return b; } catch (e) { if (k > 2) { e.ag = 1; throw e; } await new Promise(r => setTimeout(r, 700 * (k + 1))); }
}
// Açılışta gereken dosyalar aynı anda iner; ilerleme yüzdesi buradan gelir
export function sayac(ids, f) { if (!V) return; top = ids.reduce((a, k) => a + V[k][1], 0); inen = 0; yaz = f; }
export function sayacBit() { yaz = null; }
// Oyun açıldıktan sonra sesleri tarayıcı önbelleğine alır
export async function isit(ids) { if (V) for (const k of ids) try { await (await fetch(V[k][0], { priority: 'low' })).arrayBuffer(); } catch { return; } }
