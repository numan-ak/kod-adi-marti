// Menüde ok tuşları ve oyun koluyla gezinme; okuma ekranı ve sahnelerde de kol çalışır
const yon = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
export class Gezgin {
  constructor(ui, inp, durum) {
    this.ui = ui; this.inp = inp; this.d = durum; this.b = []; this.t = 0;
    addEventListener('keydown', e => { if (!yon[e.code] || !this.kap() || e.target.closest?.('input,select')) return; e.preventDefault(); this.git(yon[e.code]); });
  }
  // Açık ekranın kabı; oyun sürerken yoktur
  kap() { for (const id of ['kur', 'end', 'foto']) { const e = document.getElementById(id); if (e && !e.hidden && e.getClientRects().length && e.querySelector('button')) return e; } const p = document.querySelector('.panel:not([hidden])'); return p || (this.ui.open === 'menu' ? document.getElementById('menu') : null); }
  liste(k) { return [...k.querySelectorAll('button:not([disabled]),a[href]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; }); }
  odak(e) { e.focus({ focusVisible: true, preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); document.body.classList.add('gez'); }
  git([x, y]) {
    const k = this.kap(); if (!k) return; const L = this.liste(k); if (!L.length) return; const a = document.activeElement; if (!k.contains(a) || !document.body.classList.contains('gez') && !a.matches(':focus-visible')) { this.odak(L.find(e => e.id === 'pl' || e.classList.contains('or')) || L[0]); return; }
    const r = a.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; let b = null, bk = 1e9; for (const e of L) { if (e === a) continue; const q = e.getBoundingClientRect(), dx = Math.max(q.left - r.right, r.left - q.right, 0) * Math.sign(q.left + q.width / 2 - cx), dy = Math.max(q.top - r.bottom, r.top - q.bottom, 0) * Math.sign(q.top + q.height / 2 - cy), mx = q.left + q.width / 2 - cx, my = q.top + q.height / 2 - cy, ileri = x ? mx * x : my * y, kenar = x ? q.left + q.width / 2 - cx : q.top + q.height / 2 - cy; if (ileri < 4 || Math.abs(kenar) < 4 || (x ? x > 0 ? q.left < r.right - 4 : q.right > r.left + 4 : y > 0 ? q.top < r.bottom - 4 : q.bottom > r.top + 4) || y && Math.abs(dx) > 420) continue; const uz = x ? Math.abs(mx) + Math.abs(dy) * 4 + Math.abs(my) * .3 : Math.abs(my) + Math.abs(dx) * 4 + Math.abs(mx) * .15; if (uz < bk) { bk = uz; b = e; } } if (b) this.odak(b);
  }
  bas() { const k = this.kap(), a = document.activeElement; if (!k) return; if (!k.contains(a)) { this.git([0, 1]); return; } const { a: n, v } = a.dataset; a.click(); setTimeout(() => { const q = this.kap(); if (!q || q.contains(document.activeElement) && document.activeElement !== document.body) return; const e = this.liste(q).find(e => e.dataset.a === n && e.dataset.v === v) || this.liste(q).find(e => e.id === 'pl') || this.liste(q)[0]; if (e) this.odak(e); }, 60); }
  up(now) {
    let g = null; if (!this.yok) try { g = [...navigator.getGamepads?.() || []].find(q => q?.connected); } catch { this.yok = 1; } if (!g) return;
    const B = this.b, N = g.buttons.map(q => q.pressed), ilk = i => N[i] && !B[i], k = this.d(), ex = g.axes[0] || 0, ey = g.axes[1] || 0; let y = null;
    if (k !== 'oyun') {
      const s = N[12] || ey < -.6 ? 'ArrowUp' : N[13] || ey > .6 ? 'ArrowDown' : N[14] || ex < -.6 ? 'ArrowLeft' : N[15] || ex > .6 ? 'ArrowRight' : null; if (s !== this.s) { this.s = s; y = s; this.t = now + 380; } else if (s && now > this.t) { y = s; this.t = now + 130; }
      if (k === 'oku' || k === 'sahne') { if (ilk(0) || ilk(1) || ilk(9)) this.inp.on.key?.('Space'); }
      else { if (y) this.git(yon[y]); if (ilk(0)) this.bas(); else if (ilk(1) || ilk(9)) this.inp.on.key?.('Escape'); }
    } else if (ilk(12)) this.inp.on.key?.('KeyT');
    this.b = N;
  }
}
