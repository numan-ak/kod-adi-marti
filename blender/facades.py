# Eminönü hanları: gerçek pencere boşlukları, silmeler, dükkânlar, klimalar
import math, numpy as np
from kit import K
pi=math.pi
SG=lambda i:((i%2)*.5+.002,1-((i//2)+1)*.09375+.002,(i%2)*.5+.498,1-(i//2)*.09375-.002)
VS=lambda i:(i*.0625+.001,.002,(i+1)*.0625-.001,.248)
BS=lambda i:(.502,1-(768+(i+1)*52-2)/1024,.998,1-(768+i*52+1)/1024)
IC=lambda i:((i%4)*.25+.004,1-(i//4+1)*.25+.004,(i%4)*.25+.246,1-(i//4)*.25-.004)
def wall(k,x0,x1,y0,y1,ops,z=0):
    """ops: (x0,x1,y0,y1,kemer) açıklıklar, aynı sırada"""
    ops=sorted(ops); x=x0
    for a,b,c,d,ar in ops:
        if a>x+1e-4: k.q([(x,y0,z),(a,y0,z),(a,y1,z),(x,y1,z)])
        if c>y0+1e-4: k.q([(a,y0,z),(b,y0,z),(b,c,z),(a,c,z)])
        if ar:
            n=8; m=(a+b)/2; w=(b-a)/2; h=ar; P=[(m-w*math.cos(t),d-h+h*math.sin(t)) for t in np.linspace(0,pi,n+1)]
            for i in range(n): k.q([(P[i][0],P[i][1],z),(P[i+1][0],P[i+1][1],z),(P[i+1][0],y1,z),(P[i][0],y1,z)])
        elif d<y1-1e-4: k.q([(a,d,z),(b,d,z),(b,y1,z),(a,y1,z)])
        x=b
    if x<x1-1e-4: k.q([(x,y0,z),(x1,y0,z),(x1,y1,z),(x,y1,z)])
def window(k,a,b,c,d,ar=0,dep=.2,fr='#e8e8e4',bars=1,tr=1,wallst=None,z=0,sill=None):
    r=k.r; n=8; m=(a+b)/2; w=(b-a)/2
    top=[(m-w*math.cos(t),d-ar+ar*math.sin(t)) for t in np.linspace(0,pi,n+1)] if ar else [(a,d),(b,d)]
    if wallst: k.st(*wallst)
    k.q([(a,c,z),(a,c,z-dep),(a,top[0][1],z-dep),(a,top[0][1],z)]).q([(b,c,z-dep),(b,c,z),(b,top[-1][1],z),(b,top[-1][1],z-dep)]).q([(a,c,z),(b,c,z),(b,c,z-dep),(a,c,z-dep)])
    for i in range(len(top)-1): p,q=top[i],top[i+1]; k.q([(p[0],p[1],z-dep),(q[0],q[1],z-dep),(q[0],q[1],z),(p[0],p[1],z)])
    g=z-dep+.02; ic=IC(int(r.randint(8))); sd=int(r.randint(1,255)); k.st('interior','#ffffff',3,sd,ic)
    f=lambda x,y:(ic[0]+(ic[2]-ic[0])*(x-a)/(b-a),ic[1]+(ic[3]-ic[1])*(y-c)/(d-c))
    poly=[(a,c),(b,c)]+[top[i] for i in range(len(top)-1,-1,-1)]; k.q([(x,y,g) for x,y in poly],[f(x,y) for x,y in poly])
    k.st('metal',fr,0,0); t=.055; e=z-dep+.05; T=d-ar if ar else d
    k.box(a+t/2,c,e,t,T-c,.06,skip='bl').box(b-t/2,c,e,t,T-c,.06,skip='br').box(m,c,e,b-a-2*t,t,.06,skip='blr').box(m,T-t,e,b-a-2*t,t,.06,skip='blr')
    for i in range(bars): k.box(a+(b-a)*(i+1)/(bars+1),c+t,e,.05,T-c-2*t,.055,skip='btu')
    if tr and T-c>1.3: k.box(m,c+(T-c)*.70,e,b-a-2*t,.05,.055,skip='blr')
    if sill: k.st(*sill).box(m,c-.09,z+.05,b-a+.24,.09,.22,.012,'b')
def ac(k,x,y,z):
    k.st('metal','#d9d7cf',seed=9).box(x,y,z+.28,.82,.56,.32,.02); k.st('goods','#b8b8b4',cell=(.262,.262,.488,.488)).q([(x-.32,y+.05,z+.443),(x+.16,y+.05,z+.443),(x+.16,y+.51,z+.443),(x-.32,y+.51,z+.443)]); k.st('metal','#8b8b88').box(x-.3,y-.04,z+.2,.04,.04,.42).box(x+.3,y-.04,z+.2,.04,.04,.42); k.st('metal','#e9e6de').tube([(x+.42,y+.12,z+.25),(x+.5,y+.1,z+.14),(x+.52,y-.3,z+.05),(x+.52,y-1.3,z+.04)],.025,4)
def rail(k,x0,x1,y,z,h=.95,col='#23292b',orn=1):
    k.st('metal',col).rod((x0,y+h,z),(x1,y+h,z),.022,5).rod((x0,y+.08,z),(x1,y+.08,z),.015,4); n=max(2,int((x1-x0)/.13))
    for i in range(n+1): x=x0+(x1-x0)*i/n; k.box(x,y+.08,z,.014,h-.08,.014,skip='tu')
def cornice(k,x0,x1,y,z,st,sc=1,dent=0):
    k.st(*st); k.extr([(z-.02,y),(z+.08*sc,y),(z+.12*sc,y+.12*sc),(z+.30*sc,y+.26*sc),(z+.42*sc,y+.30*sc),(z+.44*sc,y+.46*sc),(z-.02,y+.52*sc)],x0,x1)
    if dent:
        n=int((x1-x0)/.34)
        for i in range(n): k.box(x0+(i+.5)*(x1-x0)/n,y-.02,z+.14,.15,.15,.22,skip='bt')
GOODS=[0,3,6,7,10,12]
def shop(k,a,b,h,i,closed=0,awn=1):
    r=k.r; m=(a+b)/2; w=b-a; dep=2.4; H=h-1.0
    if closed: k.st('shutter',['#c9cbc8','#6f8794','#8a4a3a','#7d8a74'][i%4]).q([(a,0,-.12),(b,0,-.12),(b,H,-.12),(a,H,-.12)]); k.st('metal','#7a7c7b').box(m,H,-.05,w,.32,.34,.02)
    else:
        [k.st('interior',cell=IC(8+(i+q)%8)).q([(a+w*q/3,0,-dep),(a+w*(q+1)/3,0,-dep),(a+w*(q+1)/3,H,-dep),(a+w*q/3,H,-dep)]) for q in range(3)]; k.st('interior',cell=IC(8+(i+3)%8)).q([(a,0,-.1),(a,0,-dep),(a,H,-dep),(a,H,-.1)]).q([(b,0,-dep),(b,0,0),(b,H,0),(b,H,-dep)])
        k.st('plaster','#e6e0d2').q([(a,H,-dep),(b,H,-dep),(b,H,0),(a,H,0)]); k.st('marble','#b9b3a6').q([(a,.03,0),(b,.03,0),(b,.03,-dep),(a,.03,-dep)])
        k.st('metal','#fff4dc',2).box(m,H-.09,-1.1,w*.7,.05,.12)
        kind=i%3
        if kind==0: # vitrin
            k.st('metal','#33383b').box(a+.05,0,-.08,.1,H,.12).box(b-.05,0,-.08,.1,H,.12).box(m,0,-.08,w,.35,.12,skip='blr').box(m-w*.12,.35,-.08,.07,H-.35,.1); k.st('interior','#ffffff',1,40,cell=(IC(8+i%8)[0],IC(8+i%8)[1],IC(8+i%8)[2],IC(8+i%8)[3])).q([(a+.1,.35,-.09),(m-w*.12,.35,-.09),(m-w*.12,H,-.09),(a+.1,H,-.09)])
        # öndeki kasalar
        n=int(w/.62)
        if kind!=0:
            for j in range(n):
                if r.rand()<.12: continue
                x=a+.35+j*(w-.7)/max(1,n-1); g=GOODS[r.randint(len(GOODS))]; k.st('wood','#d9c09a').box(x,.42,.38,.54,.16,.62,.01,'t'); k.st('wood','#8a6a48').box(x,0,.36,.5,.42,.5,skip='bu'); k.st('goods','#ffffff',cell=((g%4)*.25+.01,1-(g//4+1)*.25+.01,(g%4)*.25+.24,1-(g//4)*.25-.01)); k.q([(x-.25,.56,.67),(x+.25,.56,.67),(x+.25,.72,.12),(x-.25,.72,.12)]); 
        if kind==2:
            for j in range(int(w/.45)): # asılı ürünler
                x=a+.3+j*.45; c=['#b8322a','#2f5f8a','#d9a53a','#e9e2d2','#4b7a4a'][r.randint(5)]; k.st('fabric',c).box(x,H-1.0-.3*r.rand(),-.25,.3,.7,.12,.03)
    k.st('signs','#ffffff',2,0,SG(i%16)).box(m,H+.12,.10,w-.12,.78,.16,skip='brltu'); k.st('metal','#3a3d3f').box(m,H+.10,.08,w-.08,.82,.14,skip='f')
    for x in(-.3,.3): k.st('metal','#2b2e30').rod((m+x*w,h-.1,.1),(m+x*w,h+.06,.62),.014,4); k.st('metal','#ffe9c4',2).box(m+x*w,h-.02,.62,.16,.08,.12)
    if awn and not closed:
        c1,c2=[('#9c2b23','#efe6d0'),('#1f5b45','#efe6d0'),('#24507a','#eceae2'),('#c98a1f','#f1e8d2'),('#6c6a63','#6c6a63')][i%5]; n=max(4,int(w/.42)); y0,z0,y1,z1=H+.06,.16,H-.62,1.55
        for j in range(n):
            xa,xb=a+.05+(w-.1)*j/n,a+.05+(w-.1)*(j+1)/n; k.st('fabric',c1 if j%2 else c2); k.q([(xa,y1,z1),(xb,y1,z1),(xb,y0,z0),(xa,y0,z0)]).q([(xa,y0-.01,z0),(xb,y0-.01,z0),(xb,y1-.01,z1),(xa,y1-.01,z1)]); mm=(xa+xb)/2; k.q([(xa,y1-.2,z1),(mm,y1-.27,z1),(xb,y1-.2,z1),(xb,y1,z1),(xa,y1,z1)]); k.q([(xa,y1,z1-.01),(xb,y1,z1-.01),(xb,y1-.2,z1-.01),(mm,y1-.27,z1-.01),(xa,y1-.2,z1-.01)])
        k.st('metal','#555855').rod((a+.1,H-.5,.12),(a+.1,y1+.02,z1-.05),.016,4).rod((b-.1,H-.5,.12),(b-.1,y1+.02,z1-.05),.016,4)
def building(k,W,sty,fl,seed,D=14,si=0):
    k.r=np.random.RandomState(seed); r=k.r; g=4.6; fh=3.45; tint=dict(han=['#fffdf6','#efe6d2'],btb=['#ffffff','#cfe0dc','#e9d9b8'],deco=['#f0dfb6','#dfc6a6','#cfd6cf','#e9b99a'],brick=['#ffffff'],pls=['#e2b27e','#c9826a','#b9c6bf','#e8dcc4','#c6b39a']); w=W/2
    if sty=='han': fh=4.0; g=5.2
    H=g+fl*fh; col=tint[sty][seed%len(tint[sty])]; ms={'han':('stone',col),'btb':('btb',col),'deco':('plaster',col),'brick':('brick',col),'pls':('plaster',col)}[sty]
    # zemin kat
    n=max(2,round(W/4.6)); door=r.randint(n); bw=W/n; pier=.32
    for i in range(n):
        a,b=-w+i*bw+pier/2,-w+(i+1)*bw-pier/2
        if i==door and n>2:
            m=(a+b)/2; k.st(*ms); wall(k,a,b,0,g,[(m-1.1,m+1.1,0,3.5,1.1 if sty=='han' else 0)]); window(k,m-1.1,m+1.1,0.02,3.5,1.1 if sty=='han' else 0,.35,'#2c332f',1,1,ms); k.st('signs',fx=0,cell=SG(8)).box(m,3.75,.03,1.9,.36,.05,skip='brltu')
        else: shop(k,a,b,g,si+i,closed=r.rand()<.14,awn=r.rand()<.72)
    for i in range(n+1): k.st('stone' if sty in('han','brick') else 'marble','#d9d2c2' if sty!='han' else col).box(np.clip(-w+i*bw,-w+pier/2,w-pier/2),0,-.02,pier,g,.42,.02,'bu')
    k.st('concrete','#c9c4b8').box(0,g-.02,.02,W,.3,.36,.02,'b')
    y=g+.28; 
    if sty=='han':
        nb=max(3,round(W/2.9)); bw=W/nb
        for f in range(fl):
            y0=g+f*fh+(.28 if f==0 else 0); y1=g+(f+1)*fh; ops=[]; ar=.75 if f==fl-1 else (.28 if f==0 else 0)
            for i in range(nb): m=-w+(i+.5)*bw; c=g+f*fh+(.35 if f==1 else .95); d=g+f*fh+3.15; ops.append((m-.75,m+.75,c,d,ar))
            k.st(*ms); wall(k,-w,w,y0,y1,ops)
            for a,b,c,d,ar_ in ops:
                window(k,a,b,c,d,ar_,.28,['#e9e4d6','#4a3a2c'][seed%2],1,1,ms,sill=('stone','#efe6d4') if f!=1 else None); k.st('stone','#f2ead9'); 
                k.box(a-.11,c-.05,.04,.2,(d-ar_)-c+.05,.14,.01,'b').box(b+.11,c-.05,.04,.2,(d-ar_)-c+.05,.14,.01,'b')
                if ar_:
                    m=(a+b)/2; P=[(m-(.75+q)*math.cos(t),d-ar_+(ar_+q)*math.sin(t)) for q in(0,.22) for t in np.linspace(0,pi,9)]
                    for j in range(8): p0,p1,p2,p3=P[j],P[j+1],P[j+10],P[j+9]; k.q([(*p0,.11),(*p1,.11),(*p2,.11),(*p3,.11)]).q([(*p3,.11),(*p2,.11),(*p2,0),(*p3,0)])
                    k.box(m,d-.05,.09,.24,.4,.2,.015,'b')
                else: k.box((a+b)/2,d,.09,1.95,.2,.24,.02,'b')
                if f==1 and (r.rand()<.5 or abs((a+b)/2)<bw): # dökme demir balkon
                    k.st('stone','#e9e0cd').box((a+b)/2,c-.28,.5,2.1,.2,1.0,.03,'b'); 
                    for q in(-.75,.75): k.extr([(0,c-.9),(.18,c-.75),(.5,c-.42),(.8,c-.28),(0,c-.28)],(a+b)/2+q-.1,(a+b)/2+q+.1)
                    rail(k,a-.25,b+.25,c-.08,.96); 
                    for q in(a-.25,b+.25): k.st('metal','#23292b').rod((q,c+.87,.96),(q,c+.87,.0),.022,4).box(q,c-.08,.5,.02,.95,.02).box(q,c-.08,.96,.05,1.02,.05)
            if f<fl-1: k.st('stone','#efe6d4').box(0,y1-.12,.08,W,.24,.26,.03,'b')
        for i in range(nb+1): x=np.clip(-w+i*bw,-w+.25,w-.25); k.st('stone','#f0e8d6').box(x,g+.28,.08,.42,H-g-.28,.2,.02,'bu').box(x,g+.28,.12,.56,.5,.28,.03,'bu').box(x,H-.6,.14,.6,.42,.34,.04,'bu')
        cornice(k,-w-.05,w+.05,H,.02,('stone','#efe6d4'),1.5,1); k.st('stone','#e6ddca').box(0,H+.75,-.25,W,.75,.4,.03)
        for i in range(nb+1): k.box(np.clip(-w+i*bw,-w+.25,w-.25),H+.75,-.22,.5,1.05,.5,.04)
        top=H+.7
    elif sty=='btb':
        nb=max(2,round(W/3.4)); bw=W/nb
        for f in range(fl):
            y0=g+f*fh+(.28 if f==0 else 0); y1=g+(f+1)*fh; ops=[(-w+i*bw+.22,-w+(i+1)*bw-.22,g+f*fh+.95,g+f*fh+2.85,0) for i in range(nb)]; k.st(*ms); wall(k,-w,w,y0,y1,ops)
            for a,b,c,d,_ in ops:
                window(k,a,b,c,d,0,.14,'#b9bcbc',2,1,('concrete','#e2e0d8'),sill=('marble','#d8d4c8'))
                if r.rand()<.42: ac(k,(a+b)/2+(r.rand()-.5)*1.2,c-.78,.0)
        for i in range(nb+1): k.st('concrete','#dcd8cd').box(np.clip(-w+i*bw,-w+.13,w-.13),g+.28,.16,.24,H-g-.28,.36,.015,'bu')
        k.st('concrete','#d9d5ca').box(0,H,.12,W+.1,.42,.6,.03); top=H+.4; k.st('btb',col).box(0,H+.4,-.1,W,.7,.2)
    elif sty=='deco':
        nb=max(3,round(W/3.1)); bw=W/nb; bc=[i for i in range(nb) if (i in(0,nb-1) if nb<5 else i%3==1)]
        for f in range(fl):
            y0=g+f*fh+(.28 if f==0 else 0); y1=g+(f+1)*fh; ops=[]
            for i in range(nb): m=-w+(i+.5)*bw; ops.append((m-.95,m+.95,g+f*fh+(.12 if i in bc else .9),g+f*fh+2.65,0))
            k.st(*ms); wall(k,-w,w,y0,y1,ops)
            for i,(a,b,c,d,_) in enumerate(ops):
                window(k,a,b,c,d,0,.2,['#ece9e0','#6b4a32','#ece9e0'][seed%3],2 if i in bc else 1,1,ms,sill=None if i in bc else ('marble','#e4ded0')); m=(a+b)/2
                if i in bc: 
                    yy=g+f*fh; k.st('plaster',col).box(m,yy-.1,.62,2.7,.2,1.24,.04,'b'); k.box(m,yy+.1,1.17,2.7,.5,.12,.03).box(m-1.29,yy+.1,.6,.12,.5,1.1,.02).box(m+1.29,yy+.1,.6,.12,.5,1.1,.02); k.st('metal','#3a4044').rod((m-1.29,yy+.98,1.17),(m+1.29,yy+.98,1.17),.025,5).rod((m-1.29,yy+.8,1.17),(m+1.29,yy+.8,1.17),.014,4)
                    for q in(-1.29,-.43,.43,1.29): k.rod((m+q,yy+.6,1.17),(m+q,yy+.98,1.17),.016,4)
                    if r.rand()<.4: k.st('metal','#d8d4ca').box(m+.7,yy+.12,.5,.7,.5,.3,.02)
                    if r.rand()<.5:
                        for j in range(4): k.st('goods','#b5653f',cell=(.01,.01,.2,.2)).lathe(m-1+j*.36,yy+.6,1.17,[(.06,0),(.09,.15)],7); k.st('goods',cell=(.26,.51,.49,.74)).lathe(m-1+j*.36,yy+.74,1.17,[(.05,0),(.15,.1),(.1,.24),(0,.3)],7)
                elif r.rand()<.25: ac(k,m+(r.rand()-.5),c-.76,0)
            k.st('plaster','#f3ecdc').box(0,y1-.14,.05,W,.12,.14,.02,'b').box(0,y1-.36,.05,W,.06,.10,.01,'b')
        k.st('plaster','#efe7d6').box(0,H,.1,W+.1,.3,.7,.05); top=H+.3; k.st(*ms).box(0,H+.3,-.1,W,.9,.25,.03)
        k.box(0,H+1.2,-.1,W*.36,.55,.27,.03)
    else: # brick, pls: cumbalı dar eski ev
        nb=max(3,round(W/2.6)); bw=W/nb; cb=set(range(nb//2-(nb>4),nb//2+1)) if nb>3 else {1}; x0c,x1c=-w+min(cb)*bw+.1,-w+(max(cb)+1)*bw-.1; dz=.95
        for f in range(fl):
            y0=g+f*fh+(.28 if f==0 else 0); y1=g+(f+1)*fh; bay=0<f<fl-(fl>3); ar=.3 if sty=='brick' else 0; ops=[]
            for i in range(nb):
                if bay and i in cb: continue
                m=-w+(i+.5)*bw; ops.append((m-.55,m+.55,g+f*fh+.85,g+f*fh+2.75,ar))
            k.st(*ms); wall(k,-w,w,y0,y1,ops)
            for a,b,c,d,_ in ops:
                window(k,a,b,c,d,ar,.18,['#efece4','#5b4433'][seed%2],1,1,ms,sill=('marble','#e8e2d4'))
                if sty=='pls': k.st('plaster','#f6f1e4').box(a-.09,c-.02,.02,.15,d-c+.1,.07,.01,'b').box(b+.09,c-.02,.02,.15,d-c+.1,.07,.01,'b').box((a+b)/2,d,.05,1.55,.17,.15,.02,'b')
                if r.rand()<.22: ac(k,(a+b)/2,c-.74,0)
            if bay:
                k.st(*(('wood','#c9a47a') if seed%2 else ms)); ww=x1c-x0c; m=(x0c+x1c)/2; nn=max(2,int(ww/1.15)); o2=[(x0c+(i+.5)*ww/nn-.42,x0c+(i+.5)*ww/nn+.42,g+f*fh+.75,g+f*fh+2.7,0) for i in range(nn)]; wall(k,x0c,x1c,y0,y1,o2,dz); k.q([(x0c,y0,0),(x0c,y0,dz),(x0c,y1,dz),(x0c,y1,0)]).q([(x1c,y0,dz),(x1c,y0,0),(x1c,y1,0),(x1c,y1,dz)])
                for a,b,c,d,_ in o2: window(k,a,b,c,d,0,.1,'#f1eee6',1,1,None,z=dz)
                k.st('plaster','#f1ead9').box(m,y1-.16,dz/2+.05,ww+.2,.16,dz+.1,.02,'b')
                if f==1:
                    k.st('plaster','#e6dcc8').q([(x0c,y0,0),(x1c,y0,0),(x1c,y0,dz),(x0c,y0,dz)])
                    for q in np.linspace(x0c+.15,x1c-.15,3): k.st('wood','#7a5a3c').extr([(0,y0-.9),(.15,y0-.8),(.7,y0-.12),(.85,y0),(0,y0)],q-.08,q+.08)
        cornice(k,-w-.05,w+.05,H-.1,.0,('plaster','#efe7d6'),1.1,sty=='brick'); top=H+.4
    # yan ve arka duvarlar
    bk=('plaster',['#cfc4b0','#bdb3a2','#d6cbb6'][seed%3]); hh=top+(.7 if sty in('btb','deco','han') else 0)
    for sx in(-1,1):
        k.push(sx*w,0,-D/2,sx*pi/2); ops=[(x-.5,x+.5,g+f*fh+1,g+f*fh+2.5,0) for f in range(fl) for x in(-3,2.5) if r.rand()<.55]
        for f in range(-1,fl):
            a0=0 if f<0 else g+f*fh; a1=g+(f+1)*fh if f<fl-1 else top; oo=[o for o in ops if f>=0 and a0<o[2]<a1]; k.st(*bk); wall(k,-D/2,D/2,a0,a1,oo); [window(k,*o,.12,'#d9d6cc',1,1,bk) for o in oo]
        k.pop()
    k.push(0,0,-D,pi); 
    for f in range(-1,fl):
        a0=0 if f<0 else g+f*fh; a1=g+(f+1)*fh if f<fl-1 else top; oo=[(-w+(i+.5)*3.2-.5,-w+(i+.5)*3.2+.5,a0+1,a0+2.5,0) for i in range(int(W/3.2))] if f>=0 else []; k.st(*bk); wall(k,-w,w,a0,a1,oo); [window(k,*o,.12,'#d9d6cc',1,1,bk) for o in oo]
    k.pop()
    # çatı
    if sty in('brick','pls'):
        rh=2.2; e=.55; A=[(-w-e*.2,top,.6),(w+e*.2,top,.6),(w+e*.2,top,-D-.4),(-w-e*.2,top,-D-.4)]; q=min(W,D)/2; R1,R2=((-w+q,top+rh,-D/2),(w-q,top+rh,-D/2)) if W>D else ((0,top+rh,-q),(0,top+rh,-D+q)); k.st('roof','#e6cfc0')
        if W>D: k.q([A[0],A[1],R2,R1]).q([A[2],A[3],R1,R2]).q([A[1],A[2],R2]).q([A[3],A[0],R1])
        else: k.q([A[1],A[2],R2,R1]).q([A[3],A[0],R1,R2]).q([A[0],A[1],R1]).q([A[2],A[3],R2])
        k.st('metal','#8b8f8f').rod((-w,top-.02,.66),(w,top-.02,.66),.07,6); k.st('brick').box(w*.4,top+.6,-D*.4,.8,2.6,.6,.02).box(-w*.45,top+.6,-D*.62,.6,2.4,.6,.02); k.st('concrete').box(w*.4,top+3.2,-D*.4,1.0,.12,.8).box(-w*.45,top+3,-D*.62,.8,.12,.8)
    else:
        k.st('bitumen').q([(-w,top,0),(w,top,0),(w,top,-D),(-w,top,-D)]); k.st('concrete','#cfcabf').box(0,top,-D+.12,W,.7,.24).box(-w+.12,top,-D/2,.24,.7,D-.3).box(w-.12,top,-D/2,.24,.7,D-.3); k.st('plaster','#d5ccba').box(w*.35,top,-D*.6,3.2,2.5,3.6); k.st('metal','#6b5a48').box(w*.35-1.0,top,-D*.6+1.81,.85,1.95,.04); k.st('concrete').box(w*.35,top+2.5,-D*.6,3.5,.16,3.9)
        for j in range(2+r.randint(3)): x,z=(r.rand()-.6)*W*.7,-2-r.rand()*(D-5); k.st('metal',['#dfe3e4','#3f7fb0','#e8e4d8'][r.randint(3)]).lathe(x,top+.35,z,[(0,0),(.52,0),(.55,.1),(.55,1.15),(.5,1.25),(.2,1.32),(0,1.33)],14); k.st('metal','#6d6f6c').box(x,top,z,.9,.35,.9)
    for j in range(1+r.randint(3)): # çanak antenler
        x,z=(r.rand()-.5)*W*.8,-.5-r.rand()*3; yy=top+(.0 if sty not in('brick','pls') else .5); k.st('metal','#4b4e4f').rod((x,yy,z),(x,yy+1.1,z),.025,4); k.push(x,yy+1.1,z+.1,.5+r.rand()*.5,-.6); k.st('metal','#dcdad2').lathe(0,0,0,[(0,0),(.22,.03),(.4,.12)],14).lathe(0,-.01,0,[(.4,.12),(.22,.02),(0,-.01)],14); k.pop()
    # iniş borusu, kablolar, dikey tabela
    for x in(-w+.12,w-.12): k.st('metal','#8f8d86').tube([(x,top-.1,.14),(x,top-1,.1),(x,g+.6,.1),(x,.2,.24)],.05,6)
    for j in range(3): y=g+.5+r.rand()*fh*1.2; k.st('metal','#1b1b1b').wire((-w,y,.12),(w,y+(r.rand()-.5)*.8,.12),.25,.012,9)
    if sty!='btb' or seed%2: 
        x=(r.rand()-.5)*W*.7; y=g+1.0; k.st('metal','#2e3133').box(x,y+.2,.45,.05,.05,.9).box(x,y+2.4,.45,.05,.05,.9); c=VS(seed%8); k.st('signs',fx=2,cell=c).box(x,y,.72,.13,2.8,.62,skip='tufb'); k.st('metal','#d8d8d4').box(x,y,.72,.125,2.8,.63,skip='lr')
    return top
