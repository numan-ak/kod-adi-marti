// Ana ekrana yükleme sorusu ve tam ekran
import { coarse, ios, app } from './ekran.js';
const UA = navigator.userAgent, mac = /Macintosh/.test(UA) && !ios && /Safari\//.test(UA) && !/Chrom|Firefox|Edg/.test(UA) && +(/Version\/(\d+)/.exec(UA)?.[1] || 0) >= 17, and = /Android/.test(UA);
const Z = 'marti.kur', GUN = 864e5, sus = () => { try { return Date.now() - (+localStorage.getItem(Z) || 0) < 3 * GUN; } catch { return true; } }, yaz = v => { try { localStorage.setItem(Z, v); } catch { } };
const T = {
  tr: { b: coarse ? 'Oyunu ana ekrana ekleyelim mi?' : 'Oyunu bilgisayarına ekleyelim mi?', p: 'Kendi simgesiyle, tam ekran açılır.', e: coarse ? 'Ana ekrana ekle' : 'Yükle', h: 'Şimdi değil', t: 'Tamam', ios: ['Tarayıcıda <b>Paylaş</b> düğmesine dokun.', '<b>Ana Ekrana Ekle</b> seçeneğini seç.', 'Oyunu yeni simgeden aç.'], mac: ['Üstteki <b>Dosya</b> menüsünü aç.', '<b>Dock\'a Ekle</b> seçeneğini seç.', 'Oyunu Dock\'taki simgeden aç.'], and: ['Tarayıcının <b>⋮</b> menüsünü aç.', '<b>Ana ekrana ekle</b> seçeneğini seç.', 'Oyunu yeni simgeden aç.'] },
  en: { b: coarse ? 'Add the game to your home screen?' : 'Install the game on this computer?', p: 'It gets its own icon and opens full screen.', e: coarse ? 'Add to home screen' : 'Install', h: 'Not now', t: 'Got it', ios: ['Tap <b>Share</b> in the browser.', 'Choose <b>Add to Home Screen</b>.', 'Open the game from its new icon.'], mac: ['Open the <b>File</b> menu at the top.', 'Choose <b>Add to Dock</b>.', 'Open the game from the Dock.'], and: ['Open the browser\'s <b>⋮</b> menu.', 'Choose <b>Add to home screen</b>.', 'Open the game from its new icon.'] }
};
export function kurSor(ui, bos) { // bos: oyuncu hâlâ menüde mi
  if (app || sus() || !/^https?:/.test(location.protocol)) return; const e = document.querySelector('#kur'); let ac = 0;
  const kapat = () => { e.hidden = true; yaz(Date.now()); };
  const goster = () => {
    if (ac || !bos()) return; const t = T[ui.lang], K = window.KUR, s = K ? null : ios ? t.ios : mac ? t.mac : and ? t.and : null; if (!K && !s) return; ac = 1;
    e.innerHTML = `<div><img src="${window.EN ? '../' : ''}simge-192.png" alt="" width="84" height="84"><h2>${t.b}</h2><p>${t.p}</p>${s ? `<ol>${s.map(q => `<li>${q}</li>`).join('')}</ol>` : ''}<nav>${K ? `<button class="or" data-k="e">${t.e}</button><button data-k="h">${t.h}</button>` : `<button class="or" data-k="h">${t.t}</button>`}</nav></div>`; e.hidden = false;
    e.onclick = async q => { q.stopPropagation(); const k = q.target.closest('[data-k]')?.dataset.k; if (k === 'e') { const K = window.KUR; window.KUR = null; kapat(); try { await K.prompt(); if ((await K.userChoice).outcome === 'accepted') yaz(Date.now() + 3650 * GUN); } catch { } } else if (k === 'h' || q.target === e) kapat(); };
  };
  addEventListener('appinstalled', () => { e.hidden = true; yaz(Date.now() + 3650 * GUN); }); if (window.KUR || ios || mac) setTimeout(goster, 2600); else { addEventListener('beforeinstallprompt', () => setTimeout(goster, 1200)); if (and) setTimeout(goster, 6000); }
}
// Tam ekran: yalnız bir dokunuş ya da tuşla açılabilir. iPhone tarayıcısı izin vermez, orada ana ekran simgesi tam ekran açar
export const tam = { t: -9e9, on: () => !!(document.fullscreenElement || document.webkitFullscreenElement) };
export async function tamEkran(ac = true) {
  const d = document, r = d.documentElement; try { if (!ac) { if (tam.on()) await (d.exitFullscreen?.() ?? d.webkitExitFullscreen?.()); return; } if (!tam.on() && !app) { tam.t = performance.now(); await (r.requestFullscreen?.({ navigationUI: 'hide' }) ?? r.webkitRequestFullscreen?.()); } } catch { }
  if (coarse && ac) try { await screen.orientation?.lock?.('landscape'); } catch { }
}
