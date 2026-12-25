# Logo: simit halkasının önünde smokinli ajan martı. python3 logo/logo.py  → simge-*.png ve logo.svg
import math, random, asyncio, os
from playwright.async_api import async_playwright
R=random.Random(11); K=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sus=''
for i in range(58):
    a=i*2.39996+R.uniform(-.1,.1); r=172+R.uniform(-19,19); x,y=256+math.cos(a)*r,238+math.sin(a)*r
    sus+=f'<ellipse cx="{x:.1f}" cy="{y:.1f}" rx="8.4" ry="4.6" transform="rotate({R.uniform(0,180):.0f} {x:.1f} {y:.1f})" fill="{"#fff1cf" if i%4 else "#f2d9a2"}"/>'
svg=f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>
<radialGradient id="s" gradientUnits="userSpaceOnUse" cx="256" cy="238" r="206"><stop offset=".68" stop-color="#7a3d12"/><stop offset=".78" stop-color="#c0701f"/><stop offset=".88" stop-color="#dc8f38"/><stop offset="1" stop-color="#7f4013"/></radialGradient>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6f78"/><stop offset="1" stop-color="#123c47"/></linearGradient>
<linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#c9c5bb"/><stop offset=".34" stop-color="#f6f1e6"/><stop offset="1" stop-color="#fffdf6"/></linearGradient>
<linearGradient id="k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffbf4a"/><stop offset="1" stop-color="#e8912a"/></linearGradient></defs>
<rect width="512" height="512" fill="#0d1a21"/>
<circle cx="256" cy="238" r="142" fill="url(#g)"/><circle cx="256" cy="238" r="172" fill="none" stroke="url(#s)" stroke-width="66"/>{sus}
<path d="M92 512C104 436 158 398 164 346 134 300 128 226 170 170 212 116 296 110 338 156 354 174 362 194 364 216L356 274C350 306 334 322 330 348 338 398 408 432 420 512Z" fill="url(#b)" stroke="#0d1a21" stroke-width="12" stroke-linejoin="round"/>
<path d="M84 520C98 448 142 410 176 390L262 520ZM430 520C420 452 372 412 336 390L262 520Z" fill="#101f27" stroke="#0d1a21" stroke-width="10" stroke-linejoin="round"/>
<path d="M176 390L262 520 214 520 168 440 196 432ZM336 390L262 520 310 520 358 440 328 432Z" fill="#24505a"/>
<path d="M350 262C384 264 418 266 446 270 436 296 392 306 348 292Z" fill="#c9701d" stroke="#0d1a21" stroke-width="10" stroke-linejoin="round"/>
<path d="M354 200C402 198 452 212 474 242 484 258 482 282 470 298 464 280 450 272 430 270 404 268 378 270 350 272Z" fill="url(#k)" stroke="#0d1a21" stroke-width="10" stroke-linejoin="round"/>
<ellipse cx="428" cy="283" rx="11" ry="7" fill="#c8321f"/><path d="M382 226q16-6 30 2" stroke="#a85f12" stroke-width="6" stroke-linecap="round" fill="none"/>
<path d="M146 176L232 184 232 210 146 194Z" fill="#0a1216"/>
<path d="M222 172L372 184C378 234 354 268 312 268 262 268 226 236 222 172Z" fill="#0a1216" stroke="#0a1216" stroke-width="10" stroke-linejoin="round"/>
<path d="M250 190L286 193 266 246C250 232 246 212 250 190ZM300 194L316 195 292 258 280 254Z" fill="#7fd0d6" opacity=".9"/>
<path d="M262 428L194 392C184 412 184 444 194 464ZM262 428L330 392C340 412 340 444 330 464Z" fill="#d1372b" stroke="#0d1a21" stroke-width="9" stroke-linejoin="round"/><rect x="243" y="408" width="38" height="40" rx="9" fill="#b3261e" stroke="#0d1a21" stroke-width="9"/>
</svg>'''
open(K+'/logo/logo.svg','w').write(svg)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); g=await b.new_page(viewport={'width':1024,'height':1024})
        await g.set_content(f'<body style="margin:0">{svg.replace("<svg ","<svg width=1024 height=1024 ",1)}'); await g.screenshot(path='/tmp/logo1024.png'); await b.close()
    from PIL import Image
    I=Image.open('/tmp/logo1024.png').convert('RGB')
    for n in (512,192,180): I.resize((n,n),Image.LANCZOS).save(f'{K}/simge-{n}.png')
asyncio.run(main())
