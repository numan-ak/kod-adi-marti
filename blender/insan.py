# Sekiz Eminönü insanı: gövde, saç, kıyafet, ayakkabı, aksesuar; üç detay seviyesi ve iskelet ağırlıkları
import sys,pickle,time,os; from giydir import *; from yuz import fuv,VT,FC,EYE,ss
from skimage.measure import marching_cubes
from kit import rgb,bake
V0B=body(); r0=np.random.RandomState
FT=[f[:-7] for f in sum([[os.path.relpath(p,D+'targets') for p in sorted(glob.glob(D+f'targets/{d}/*.target'))] for d in('nose','chin','cheek','head','forehead','mouth','eyebrows')],[])]
FT=[f for f in FT if not any(b in f for b in('invert','age','fat','flaring','trans-','r-'))]
def face(seed,n=14,a=.38): r=r0(seed); return {f:r.rand()*a for f in r.choice(FT,n,False)}
C8=[ # üst: tür,kesim,katman,ayrıntı(1 fermuar 2 düğme 3 düz 4 blazer)
 dict(sex='male',age=.18,weight=.05,height=.1,seed=1,skin='#b98363',beard=1,hair='kisa',hc='#17110d',top=dict(len=.9,grow=.065,infl=.20,lay='fabric',det=1,collar=.45),bot=dict(lay='kot'),shoe='#d8d5cd',sole='#e9e7e2'),
 dict(sex='female',age=.45,weight=.35,height=-.2,seed=2,skin='#c99a7b',beard=0,hair='ortu',hc='#a8977f',top=dict(len=6.3,grow=.03,infl=.20,lay='fabric',det=2,collar=.0),bot=dict(lay='fabric'),shoe='#231d1a',sole='#15110f',bag=1),
 dict(sex='male',age=.95,weight=.25,height=-.2,seed=3,skin='#b07c5c',beard=0,mus=1,hair='kisa',hc='#8f8a84',cap='#4b4a46',top=dict(len=2.2,grow=.08,infl=.17,lay='fabric',det=4,collar=.0),bot=dict(lay='fabric'),shoe='#2a1d15',sole='#120e0b'),
 dict(sex='male',age=.0,weight=-.35,height=.25,seed=4,skin='#c08c6b',beard=0,hair='gur',hc='#1d140e',top=dict(len=.7,grow=.07,infl=.18,lay='orgu',det=3,collar=.0),bot=dict(lay='kot',fit=.06),shoe='#26272b',sole='#e3e1dc',back='#23303b'),
 dict(sex='female',age=.05,weight=-.15,height=.1,seed=5,skin='#cfa184',beard=0,hair='uzun',hc='#3a2416',top=dict(len=4.2,grow=.07,infl=.15,lay='fabric',det=2,collar=.4),bot=dict(lay='kot',fit=.05),shoe='#3b261b',sole='#1a1310',scarf='#8d3a34'),
 dict(sex='male',age=.5,weight=.8,height=-.1,seed=6,skin='#b27d5c',beard=1,hair='kisa',hc='#2b2420',top=dict(len=1.0,grow=.06,infl=.13,lay='fabric',det=5,collar=.0),bot=dict(lay='fabric'),shoe='#1c1a19',sole='#0f0e0d'),
 dict(sex='female',age=.25,weight=.1,height=0,seed=7,skin='#c4957a',beard=0,hair='topuz',hc='#120d0b',top=dict(len=.6,grow=.07,infl=.22,lay='fabric',det=1,collar=.5),bot=dict(lay='fabric',fit=.08),shoe='#c9c3b8',sole='#efece6',bag=1),
 dict(sex='male',age=.35,weight=-.05,height=.35,seed=8,skin='#bb8866',beard=1,hair='bere',hc='#2d3338',top=dict(len=5.0,grow=.07,infl=.18,lay='fabric',det=2,collar=.4),bot=dict(lay='fabric'),shoe='#2b1c14',sole='#120d0a',scarf='#5c6068')]
def cap(P,a,b,r0,r1): a,b=np.array(a,float),np.array(b,float); p=P-a; d=b-a; t=np.clip((p@d)/max(d@d,1e-9),0,1); return np.linalg.norm(p-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
def ell(P,c,r): r=np.array(r,float); p=P-np.array(c,float); k=np.linalg.norm(p/r,axis=-1); g=np.linalg.norm(p/r**2,axis=-1); return k*(k-1)/np.maximum(g,1e-6)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def iso(name,f,lo,hi,h): # dm
    ax=[np.arange(l,u,h) for l,u in zip(lo,hi)]; G=np.stack(np.meshgrid(*ax,indexing='ij'),-1); v,fa,_,_=marching_cubes(f(G),0,spacing=(h,)*3); return mesh(name,(v+np.array(lo))*S,fa[:,::-1])
def push(o,q,d,mask=None): # o yüzeyini q yüzeyinin dışında tut
    A,Fa=get(q); Na=vnorm(A,Fa); K=cKDTree(A)
    for _ in range(3):
        P,F=get(o); r,i=K.query(P,k=6); w=1/(r+.002); w/=w.sum(1,keepdims=True); n=(Na[i]*w[...,None]).sum(1); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); c=(A[i]*w[...,None]).sum(1); s=((P-c)*n).sum(1); mv=np.clip(d-s,0,.03)*(r[:,0]<.05)
        if mask is not None: mv=mv*mask(P)
        setv(o,P+n*mv[:,None]); smooth(o,1,.5,(mv>1e-5).astype(float))
def hood(P,a=1.): x,y,z=P[...,0],P[...,1],P[...,2]; return a*(np.sin(y*4.2+np.sin(x*2.3+z*1.9)*1.6+x*2.5*np.sign(z))*.045+np.sin(y*9+x*6-z*5)*.018)
def person(k):
    q=C8[k]; reset(); V=body(q['sex'],q['age'],q['weight'],.15 if q['sex']=='male' else -.1,q['height'],face=face(q['seed'])); J=joints(V); W=weights(); jn=lambda n:J[KEEP.index(n)]; fl=V[np.unique(sum(GR['body'],[]))][:,1].min(); parts=[]
    body_n=vnorm(V,GR['body']); col=collider(V); r=r0(q['seed']+50)
    def put(o,lay,fx,c,seed=0,uv=None,tris=(1000,220,60),rigid=None,tile=.5): parts.append(dict(o=o,lay=lay,fx=fx,c=c,seed=seed,uv=uv,tris=tris,rigid=rigid,tile=tile))
    # --- alt
    b=q['bot']; an=jn('foot.L')[1]
    if q['top']['len']<8:
        p=tights(V,an-.28,jn('upperleg01.L')[1]+.55,False,name='pant',infl=b.get('fit',.13)); smooth(p,3); mod(p,'SUBSURF',levels=2); P,_=get(p); top=P[:,1].max(); cloth(p,np.clip((P[:,1]-(top-.05))/.03,0,1),26,grow=.03,stiff=25,bend=1.2)
        hem(p,.02); put(p,b['lay'],11,'#ffffff',6 if b['lay']=='kot' else 7,tris=(2000,420,110),tile=.4)
    # --- üst
    t=q['top']; y0=jn('upperleg01.L')[1]-.62; o=tights(V,y0,jn('neck01')[1]+.12,True,name='ust',infl=t['infl']); smooth(o,4)
    L=loops(o); P,_=get(o); hl=min(L,key=lambda l:P[l][:,1].mean() if abs(P[l].mean(0)[0])<.03 else 9); nr=max(2,int(round(t['len']/.45))); h=P[hl]; hc=h.mean(0); d=h-hc; an_=np.arctan2(d[:,2],d[:,0]); rad=np.stack([np.cos(an_)*np.abs(d[:,0]).max(),0*an_,np.sin(an_)*np.abs(d[:,2]).max()],1)
    R=[]
    for i in range(1,nr+1): u=i/nr; e=ss(0,2.6,i*.45)*1.0; s=1.02+.03*min(i,4)/4+(.16 if t['len']>3 else .02)*u; R.append(np.stack([hc[0]+(d[:,0]*(1-e)+rad[:,0]*e)*s,P[hl][:,1]-t['len']*S*u,hc[2]+(d[:,2]*(1-e)+rad[:,2]*e)*s],1))
    extrude(o,hl,R); nl=max(loops(o),key=lambda l:get(o)[0][l][:,1].mean())
    if t['collar']:
        p=get(o)[0][nl]; c=p.mean(0); u=(p-c)*np.array([1,0,1]); ch=t['collar']*S; fold=t['len']>3; R=[p-u*.06+[0,ch*.5,0],p-u*.10+[0,ch,0]]+([p+u*.02+[0,ch*.9,0],p+u*.16+[0,ch*.2,0],p+u*.24-[0,ch*.35,0]] if fold else [p-u*.13+[0,ch*1.5,0]]); extrude(o,nl,R)
    mod(o,'SUBSURF',levels=2); P,_=get(o); ny=jn('neck01')[1]*S; pin=np.clip((P[:,1]-(jn('upperarm01.L')[1]*S+.03))/.05,0,1)*(np.abs(P[:,0])<1.75*S); cloth(o,pin,34 if t['len']<3 else 46,grow=t['grow'],stiff=16,bend=.5 if t['lay']!='orgu' else 1.5); (push(o,parts[0]['o'],.009,lambda P:(P[:,1]<(y0+3)*S)*(np.abs(P[:,0])<2.4*S)) if parts else 0); hem(o,.02); put(o,t['lay'],10,'#ffffff',t['det'],tris=(3600,700,190),tile=.5 if t['lay']!='orgu' else .3)
    if t['det'] in(1,2,4) : # içteki kazak yakası
        i=tights(V,jn('neck01')[1]-.30,jn('neck01')[1]+.42,False,name='ic',infl=.05); mod(i,'SUBSURF',levels=1); put(i,'orgu',0,['#8d8a84','#d8d2c6','#dfe0df','#fff','#2a2a2d','#fff','#c9b9a0','#3b3f46'][k],tris=(260,60,16),tile=.3)
    # --- ten: baş, boyun, eller
    cy=np.array([V[f][:,1].mean() for f in GR['body']]); cw=np.array([W[f][:,[KEEP.index('wrist.L'),KEEP.index('wrist.R')]].sum(1).mean() for f in GR['body']]); cx=np.array([abs(V[f][:,0]).mean() for f in GR['body']]); keep=((cy>jn('neck01')[1]-.35)&(cx<1.1)); hand=cw>.35
    for nm,k2,tr in(('bas',keep,(3600,700,90)),('el',hand,(900,150,28))):
        ids=np.where(k2)[0]; F=[GR['body'][i] for i in ids]; o=cmesh(nm,V*S,F); uv=np.array([VT[b] for i in ids for _,b in FC['body'][i]]); put(o,('sakal' if q['beard'] else 'ten'),12,q['skin'],0,uv=fuv(uv) if nm=='bas' else np.full_like(uv,.0)+[.2,.95]+(uv-uv.min(0))*.1,tris=tr)
    for s in 'lr':
        F=GR[f'helper-{s}-eye']; o=cmesh('goz'+s,V*S,F); vi=np.unique(np.concatenate(F)); c=(V[vi].min(0)+V[vi].max(0))/2; R=(V[vi].max(0)-V[vi].min(0))[0]/2; e=np.array([p for f in F for p in V[f]]); u=(e-c)/R; e0=np.array([60/85,1-26/85]); uv=(e0+u[:,:2]*[.24,.24])*EYE[2]+EYE[:2]; put(o,'ten',9,'#ffffff',0,uv=uv,tris=(100,30,6),rigid='head')
    # --- ayakkabı
    vf=W[:,[KEEP.index(n) for n in('foot.L','toe.L','foot.R','toe.R')]].sum(1); F=[f for f in GR['body'] if V[f][:,1].max()<an+.12]; o=cmesh('ayak',(V+body_n*.09)*S,F)
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.holes_fill(bm,edges=[e for e in bm.edges if e.is_boundary],sides=0); bm.to_mesh(o.data); bm.free(); mod(o,'REMESH',mode='VOXEL',voxel_size=.0045); smooth(o,14); P,F=get(o); f0=(fl-.22)*S; 0
    P2=P.copy(); P2[:,1]=np.where(P[:,1]<(fl+.02)*S,f0,P[:,1]); w=ss((fl+.20)*S,(fl+.02)*S,P[:,1]); N=vnorm(P,F); P2[:,[0,2]]+=N[:,[0,2]]*(w*.006)[:,None]; setv(o,P2); sole=np.array(rgb(q['sole'])); sh=np.array(rgb(q['shoe'])); c=np.where((P[:,1]<(fl+.12)*S)[:,None],sole,sh); put(o,'fabric',0,c,0,tris=(800,170,44),tile=.4); (push(parts[0]['o'],o,.006,lambda P:P[:,1]<(an+.7)*S) if parts[0]['fx']==11 else 0)
    # --- saç
    hv=W[:,KEEP.index('head')]>.9; H=V[np.intersect1d(np.where(hv)[0],np.unique(sum(GR['body'],[])))]; hc_=(H.max(0)+H.min(0))/2; hs=(H.max(0)-H.min(0))/2; hx=H[:,1]>jn('head')[1]+1.; hw=np.abs(H[hx][:,0]).max()
    top=H[:,1].max(); ze=H[:,2]; zc=(H[hx][:,2].max()+H[hx][:,2].min())/2; zr=(H[hx][:,2].max()-H[hx][:,2].min())/2; eye_y=V[np.unique(np.concatenate(GR['helper-l-eye']))][:,1].mean(); hcol=np.array(rgb(q['hc']))
    def scalp(th,noise,lowb=0,seed=0,cover=0,name='sac'):
        x,y,z=V0B.T; ax=np.abs(x); line=np.interp(z,[-1,-.5,-.1,.15,.40,.62,.85,1.05,1.3],[7.50-lowb,7.52-lowb,7.62-lowb,7.95,8.20,8.30,8.52,8.72,8.76]) if not cover else np.interp(z,[-1,-.2,.3,.8,1.3],[7.75,7.85,8.28,8.52,8.58]); line=line+.05*(np.sin(x*31)+np.sin(x*17+z*9))*(z>.6)+.02; m=ss(-.03,.34,y-line); ear=(ax>.70)&(y<8.36)&(y>7.6)&(z>-.25)&(z<.62); m=np.where(ear&(not cover),0,m); F=[f for f in GR['body'] if m[f].max()>.0 and V0B[f][:,1].min()>7.2]; bn=vnorm(V,GR['body']); o=cmesh(name,V*S,F); u=np.unique(np.concatenate(F)); g=o.data.attributes.new('m','FLOAT','POINT'); g.data.foreach_set('value',m[u].astype(np.float32)); mod(o,'SUBSURF',levels=2); P,F2=get(o); mm=np.empty(len(P),np.float32); o.data.attributes['m'].data.foreach_get('value',mm); N=vnorm(P,F2); smo=N.copy(); a=np.arctan2(P[:,0],P[:,2]-zc*S); vv=P[:,1]/S
        st=np.sin(a*23+np.sin(vv*3+seed)*1.3)*.5+np.sin(a*57+vv*4+seed)*.3+np.sin(a*9+vv*2.1)*.6; P=P+N*((mm**.8)*(th+noise*st)-.012*(mm<.05))[:,None]*S; setv(o,P); smooth(o,2,mask=mm); return o
    def huv(o): P,F=get(o); c=np.array([0,0,zc*S]); a=np.arctan2(P[:,0],P[:,2]-c[2]); rr=np.linalg.norm((P-c)[:,[0,2]],axis=1); U=np.stack([a/(2*np.pi)*2.0+1,P[:,1]*2.2+rr*1.2],1); out=[]; [out.extend([U[i]+([2,0] if (a[f].max()-a[f].min()>4 and a[i]<0) else [0,0]) for i in f]) for f in F]; return np.array(out)
    hh=q['hair']; T3=(900,200,50)
    if hh in('kisa','gur','topuz'):
        o=scalp(*{'kisa':(.13,.035),'gur':(.34,.09),'topuz':(.10,.03)}[hh],lowb=0,seed=k); put(o,'sac',0,hcol*1.6,0,uv=huv(o),tris=T3,rigid='head')
    if hh=='topuz': o=iso('topuz',lambda P:ell(P,(0,top-.15,zc-zr*.95),(.42,.40,.38))+hood(P,.9)*.8,(-.7,top-.8,zc-zr-.8),(.7,top+.5,zc),.045); put(o,'sac',0,hcol*1.6,0,uv=huv(o),tris=(260,60,14),rigid='head')
    if hh=='uzun':
        o=scalp(.15,.03,seed=k); put(o,'sac',0,hcol*1.6,0,uv=huv(o),tris=(500,110,30),rigid='head')
        def lf(P):
            x,y,z=P[...,0],P[...,1],P[...,2]; zb=zc-.25; d_=smin(ell(P,(0,top-1.0,zc-.12),(hw+.20,1.18,zr+.20)),cap(P*np.array([.78,1,1]),(0,top-1.2,zb-.25),(0,jn('neck01')[1]-.9,zb-.62),.78,.62),.35); a=np.arctan2(x,z-zc); d_=d_+np.sin(a*26+y*1.4+np.sin(y*2.2)*1.2)*.035+np.sin(a*61+y*2)*.014
            op=ell(P,(0,eye_y-.45,zc+zr*1.05),(.66,1.32,1.02)); return np.maximum(np.maximum(d_,-op),-(d_+.16))
        o=iso('uzun',lf,(-1.4,jn('neck01')[1]-1.6,zc-2),(1.4,top+.5,zc+1.6),.05); smooth(o,2); put(o,'sac',0,hcol*1.6,0,uv=huv(o),tris=(1500,300,70),rigid=None)
    if hh=='ortu':
        nk=jn('neck01'); 
        def of(P):
            x,y,z=P[...,0],P[...,1],P[...,2]; d_=smin(ell(P,(0,top-1.02,zc-.08),(hw+.17,1.20,zr+.20)),cap(P,(0,eye_y-.6,zc-.05),(0,nk[1]-.1,nk[2]+.15),.76,.98),.4); d_=smin(d_,cap(P*np.array([.72,1,1]),(0,nk[1]+.15,nk[2]+.15),(0,nk[1]-.95,nk[2]+.25),.80,1.28),.45)+hood(P)*ss(top-.4,top-1.6,y); op=ell(P*np.array([1,1,1]),(0,eye_y-.24,zc+zr*1.06),(.60,.99,.95)); return np.maximum(np.maximum(d_,-op),-(d_+.14))
        o=iso('ortu',of,(-2.6,nk[1]-2.4,zc-2.4),(2.6,top+.5,zc+2.6),.055); smooth(o,2); put(o,'fabric',11,'#ffffff',8,tris=(2000,420,110),tile=.6)
    if hh=='bere': o=scalp(.17,.0,cover=1,seed=k); put(o,'orgu',0,hcol,0,tris=(600,150,40),rigid='head',tile=.3); o=scalp(.07,.02,seed=k); put(o,'sac',0,np.array(rgb('#1a120d'))*1.6,0,uv=huv(o),tris=(420,90,20),rigid='head')
    if 'cap' in q:
        yb=eye_y+.62; o=iso('kasket',lambda P:np.maximum(smin(ell(P,(0,yb+.12,zc+.02),(hw+.26,.66,zr+.34)),np.maximum(ell(P,(0,yb+.02,zc+zr*.95),(.72,.20,.62)),P[...,1]-yb-.16),.12),-ell(P,(0,yb-.5,zc),(hw+.08,1.05,zr+.10)))+hood(P,.3),(-1.4,yb-.7,zc-2),(1.4,yb+1.2,zc+2.2),.045); smooth(o,2); put(o,'fabric',0,np.array(rgb(q['cap'])),0,tris=(700,160,44),rigid='head',tile=.25)
    if q.get('mus'): m=V[np.unique(np.concatenate(GR['helper-upper-teeth']))].mean(0); fz=V[(np.abs(V[:,0])<.1)&(np.abs(V[:,1]-(m[1]+.12))<.12)&hv][:,2].max(); o=iso('biyik',lambda P:np.minimum(cap(P,(.02,m[1]+.10,fz-.02),(.27,m[1]-.02,fz-.16),.085,.04),cap(P,(-.02,m[1]+.10,fz-.02),(-.27,m[1]-.02,fz-.16),.085,.04))+np.sin(P[...,0]*60)*.008,(-.5,m[1]-.3,fz-.5),(.5,m[1]+.5,fz+.3),.022); put(o,'sac',0,hcol*1.5,0,uv=huv(o),tris=(160,40,10),rigid='head')
    # --- aksesuar
    sp=jn('spine01'); nk=jn('neck01')
    if 'back' in q:
        U=get(parts[1]['o'])[0]/S; bz=U[(np.abs(U[:,0])<.5)&(np.abs(U[:,1]-sp[1])<.6)][:,2].min(); f=lambda P:smin(np.maximum(ell(P,(0,sp[1]-.6,bz-.55),(1.45,2.35,.95)),-(P[...,2]-(bz-1.6))),ell(P,(0,sp[1]-1.5,bz-1.25),(1.05,1.0,.42)),.12)+hood(P,.4); o=iso('canta',f,(-1.8,sp[1]-3.4,bz-2.2),(1.8,sp[1]+2.2,bz+.6),.07); put(o,'fabric',0,np.array(rgb(q['back'])),0,tris=(700,160,50),rigid='spine01',tile=.3)
        KT=cKDTree(U)
        def st(P,s):
            pts=[]; 
            for y in np.linspace(sp[1]+1.35,sp[1]-1.6,16): c=U[(np.abs(U[:,0]-s*(.95+.18*(sp[1]+1.35-y)/3))<.16)&(np.abs(U[:,1]-y)<.16)]; pts.append((s*(.95+.18*(sp[1]+1.35-y)/3),y,(c[:,2].max() if len(c) else sp[2]+1)+.03))
            pts=[(a,b,c-.05) for a,b,c in pts]; pts=[(s*.9,sp[1]+1.2,bz-.1),(s*.93,U[(np.abs(U[:,0]-s*.95)<.15)&(np.abs(U[:,2]-sp[2])<.2)][:,1].max()+.03,sp[2])]+pts; return np.min([cap(P*np.array([.62,1,1]),np.array(a)*[.62,1,1],np.array(b)*[.62,1,1],.12,.12) for a,b in zip(pts,pts[1:])],0)
        o=iso('kayis',lambda P:np.minimum(st(P,1),st(P,-1)),(-1.7,sp[1]-2.,bz-.6),(1.7,sp[1]+2.4,sp[2]+2.2),.06); put(o,'fabric',0,np.array(rgb(q['back']))*.6,0,tris=(900,140,24),rigid=None,tile=.3)
    if q.get('bag'):
        hp=jn('upperleg01.L'); U=get(parts[0 if q['top']['len']>=8 else 1]['o'])[0]/S; bx=U[np.abs(U[:,1]-hp[1])<.4]; bx=bx[np.abs(bx[:,0])<3][:,0].max()+.42; bc=(bx,hp[1]-.2,.1); lc=np.array(rgb('#4a2c1d' if k==1 else '#1b1a1c')); o=iso('elcanta',lambda P:np.maximum(ell(P,bc,(.55,1.35,1.75)),P[...,1]-bc[1]-.85)+hood(P,.35),(bx-1,bc[1]-1.7,-2),(bx+1,bc[1]+1.3,2.2),.07); put(o,'plaster',0,lc,0,tris=(300,80,24),rigid='root')
        sh=U[(np.abs(U[:,0]-1.35)<.15)&(np.abs(U[:,2]-nk[2])<.5)][:,1].max()+.05; ch=lambda y:U[(np.abs(U[:,0]-(bx-.45-(y-bc[1])*.10))<.3)&(np.abs(U[:,1]-y)<.3)]; pts=[(bx-.1,bc[1]+.7,.9),(1.75,sp[1]-.6,1.25),(1.42,sp[1]+.9,1.15),(1.35,sh,nk[2]),(1.45,sp[1]+.6,-1.15),(bx-.1,bc[1]+.7,-.8)]; o=iso('sap',lambda P:np.min([cap(P,a,b,.075,.075) for a,b in zip(pts,pts[1:])],0),(0,bc[1],-1.7),(bx+.6,sh+.4,1.9),.06); put(o,'plaster',0,lc*.8,0,tris=(200,50,14),rigid='spine03')
    if 'scarf' in q:
        def sf(P):
            x,y,z=P[...,0],P[...,1],P[...,2]; c=np.array([0,nk[1]+.30,nk[2]+.30]); p=P-c; rr=np.sqrt((p[...,0]/.86)**2+(p[...,2]/.92)**2); a=np.arctan2(p[...,0],p[...,2]); t1=np.sqrt(((rr-1)*.9)**2+((p[...,1]+.18*np.cos(a)*1.4)/1.25)**2)-.27; t=smin(t1,np.maximum(np.abs(y-(nk[1]-1.4))-1.6,np.sqrt((x-.28)**2+((z-(nk[2]+1.35-.10*np.abs(y-nk[1])))/.45)**2)-.42),.15); return t+np.sin(a*3+y*13+np.sin(a*5))*.035*(y>nk[1]-.3)+np.sin(x*17)*.02
        o=iso('atki',sf,(-1.6,nk[1]-3.2,nk[2]-1.4),(1.6,nk[1]+1.1,nk[2]+2.2),.055); smooth(o,1); put(o,'orgu',0,np.array(rgb(q['scarf'])),0,tris=(900,200,50),tile=.22)
    # ================= pişirme ve detay seviyeleri
    KB=cKDTree(V[:]*S); idx=np.unique(np.concatenate([np.unique(sum(GR['body'],[])),np.unique(sum(GR['helper-tights'],[]))])); KB=cKDTree(V[idx]*S); WI=W[idx]; bpy.data.objects.remove(col); out=[[],[],[]]; HI=[]
    for p in parts:
        P,F=get(p['o']); N=vnorm(P,F); p['o'].data.color_attributes.new('AO','BYTE_COLOR','CORNER'); p.update(P=P,F=F,N=N)
    for p in parts:
        o=p['o']; ao=bake(o,40,.22); vi=np.array([l.vertex_index for l in o.data.loops]); n=len(p['P']); p['ao']=np.bincount(vi,weights=ao,minlength=n)/np.maximum(np.bincount(vi,minlength=n),1)
        kk=60 if q['top']['len']>3 and o.name.startswith('ust') else 8; d,i=KB.query(p['P'],k=kk); w=1/(d+.012)**2; w/=w.sum(1,keepdims=True); p['W']=np.einsum('ij,ijk->ik',w,WI[i])
        if o.name.startswith('ust') and q['top']['len']>3: # etek: bacaklar arasında yumuşak geçiş
            y=p['P'][:,1]; g=ss((y0+.3)*S,(y0-1.6)*S,y); s_=ss(-1.3*S,1.3*S,p['P'][:,0]); Z=np.zeros_like(p['W']); kn=ss((jn('lowerleg01.L')[1]+1)*S,(jn('lowerleg01.L')[1]-1)*S,y)*.55
            for sd,ww in(('L',s_),('R',1-s_)): Z[:,KEEP.index('upperleg01.'+sd)]=ww*(1-kn)*.85; Z[:,KEEP.index('lowerleg01.'+sd)]=ww*kn*.85
            Z[:,0]=.15; ar=p['W'][:,[KEEP.index(a+s) for a in('upperarm01.','lowerarm01.','wrist.') for s in 'LR']].sum(1)<.3; p['W']=np.where(ar[:,None],p['W']*(1-g[:,None])+Z*g[:,None],p['W'])
        if p['rigid']: p['W'][:]=0; p['W'][:,KEEP.index(p['rigid'])]=1
    for p in parts:
        o=p['o']; me=o.data
        if p['uv'] is not None: 
            u=me.uv_layers.new(name='U'); u.data.foreach_set('uv',p['uv'].ravel())
        KP=cKDTree(p['P'])
        for lv in range(3):
            c=o.copy(); c.data=me.copy(); bpy.context.scene.collection.objects.link(c); nt=sum(len(f)-2 for f in p['F']); mod(c,'TRIANGULATE'); 
            if nt>p['tris'][lv]: mod(c,'DECIMATE',ratio=p['tris'][lv]/nt)
            Q,F=get(c); F=np.array(F); 
            if p['uv'] is not None: uv=np.empty(len(c.data.loops)*2,np.float32); c.data.uv_layers['U'].data.foreach_get('uv',uv); uv=uv.reshape(-1,2)
            d,i=KP.query(Q,k=1 if lv==0 else 6); 
            g=lambda a:a[i] if lv==0 else a[i].mean(1)
            N=g(p['N']); N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-6); f=F.ravel()
            if p['uv'] is None:
                fn=np.abs(np.cross(Q[F[:,1]]-Q[F[:,0]],Q[F[:,2]]-Q[F[:,0]])); ax=fn.argmax(1); fn=None; X=Q[F]; uv=np.where((ax==0)[:,None,None],X[...,[2,1]],np.where((ax==1)[:,None,None],X[...,[0,2]],X[...,[0,1]])).reshape(-1,2)/p['tile']
            c_=p['c']; c_=np.array(rgb(c_)) if isinstance(c_,str) else c_; cc=np.broadcast_to(c_,(len(Q),3)) if c_.ndim==1 else c_[KP.query(Q)[1]]; Pw=Q-np.array([0,(fl-.22)*S,0])
            out[lv].append(dict(P=Pw[f],N=N[f],T=uv,C=cc[f],lay=p['lay'],fx=p['fx'],seed=p['seed'],ao=g(p['ao'])[f],W=g(p['W'])[f])); bpy.data.objects.remove(c)
    J=J-np.array([0,fl-.22,0]); pickle.dump(dict(lod=out,J=J*S,fl=0),open(f'p{k}.pkl','wb')); print('kisi',k,[sum(len(a['P'])//3 for a in l) for l in out],flush=True); return parts
