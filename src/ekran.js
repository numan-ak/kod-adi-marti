// Ekran: telefonda oyun hep yatay. Tarayıcı yönü kilitleyemiyorsa (iPhone) sayfanın kendisi çevrilir
export const E = { W: 1, H: 1, rot: false };
export const coarse = matchMedia('(pointer:coarse)').matches;
export const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
export const app = matchMedia('(display-mode:fullscreen)').matches || matchMedia('(display-mode:standalone)').matches || navigator.standalone === true;
const subs = [];
export function measure() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return; const rot = coarse && h > w, W = rot ? h : w, H = rot ? w : h; if (W === E.W && H === E.H && rot === E.rot) return; Object.assign(E, { W, H, rot });
  const r = document.documentElement, s = document.body.style; r.classList.toggle('rot', rot); r.style.setProperty('--vw', W / 100 + 'px'); r.style.setProperty('--vh', H / 100 + 'px'); s.width = W + 'px'; s.height = H + 'px'; s.transform = rot ? `translateX(${w}px) rotate(90deg)` : ''; subs.forEach(f => f());
}
export const onSize = f => subs.push(f);
// Dokunma noktası: çevrilmiş sayfada oyunun kendi eksenine taşınır
export const px = e => E.rot ? { x: e.clientY, y: E.H - e.clientX } : { x: e.clientX, y: e.clientY };
measure(); addEventListener('resize', measure); addEventListener('orientationchange', () => { for (const t of [60, 300, 700]) setTimeout(measure, t); }); visualViewport?.addEventListener('resize', measure);
// Yakınlaştırma yok: kıstırma, çift dokunma, uzun basma
if (coarse) {
  const P = e => { if (e.cancelable) e.preventDefault(); }, o = { passive: false }; for (const n of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick', 'contextmenu', 'selectstart']) document.addEventListener(n, P, o);
  document.addEventListener('touchstart', e => { if (e.touches.length > 1 && !e.target.closest('.panel') || e.target.closest('#c,#tb,#hud')) P(e); }, o); document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest('.panel,#mek,#end')) P(e); }, o);
  let last = 0; document.addEventListener('touchend', e => { const n = performance.now(); if (n - last < 340 && !e.target.closest('button,a')) P(e); last = n; }, o);
}
