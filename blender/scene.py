import bpy, math, json, sys, numpy as np
sys.path.insert(0,'.'); from kit import *; from facades import *
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.data.materials.new('pis')
LO=json.load(open('layout.json')); edge=np.array(LO['edge']); ev=lambda u:float(np.interp(u,edge[:,0],edge[:,1])); G0=2.2
# --- yol çizgisi: köprü sonu, kavis, cadde ---
A=np.array(LO['A']); Bp=np.array(LO['B']); h=(A-Bp)/np.linalg.norm(A-Bp); pr=np.array([h[1],-h[0]]); C=A+pr*30; a0=math.atan2(A[1]-C[1],A[0]-C[0])%(2*math.pi); a1=math.pi/2; path=[]
for t in np.linspace(0,1,34): a=a0+(a1-a0)*t if a0>a1 else a0+(a1+0-a0)*t; path.append((C[0]+30*math.cos(a),C[1]+30*math.sin(a)))
VC=path[-1][1]
for u in np.arange(path[-1][0]+2,166,2): path.append((u,VC))
path=np.array(path); ds=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]); T=np.gradient(path,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); NR=np.stack([-T[:,1],T[:,0]],1) # sağ (dış) taraf
sm=lambda t:t*t*(3-2*t); PY=np.array([9.6+(G0-.05-9.6)*sm(min(1,s/68)) for s in ds]); PW=np.array([15-(15-9)*sm(min(1,s/46)) for s in ds])
json.dump(dict(path=[[round(float(x),2) for x in(p[0],y,p[1])] for p,y in zip(path,PY)],hw=[round(float(w),2) for w in PW],vc=float(VC)),open('road.json','w'),default=float); print('cadde v',VC)
S=K() # duran sahne
def strip(k,i0,i1,o0,o1,dy,lay,col='#ffffff',fx=0,step=1,uvl=None):
    for i in range(i0,i1,step):
        j=min(i+step,i1); a,b=path[i],path[j]; f=lambda p,n,o,y:(p[0]+n[0]*o,y+dy,p[1]+n[1]*o); O=lambda o,q:o(q) if callable(o) else o
        P=[f(a,NR[i],O(o1,i),PY[i]),f(b,NR[j],O(o1,j),PY[j]),f(b,NR[j],O(o0,j),PY[j]),f(a,NR[i],O(o0,i),PY[i])]; ts=k.ts; k.q(P,[(ds[i]/ts,O(o1,i)/ts),(ds[j]/ts,O(o1,j)/ts),(ds[j]/ts,O(o0,j)/ts),(ds[i]/ts,O(o0,i)/ts)])
n=len(path)-1; W=lambda i:PW[i]
S.st('asphalt','#e8e6e2'); strip(S,0,n,lambda i:-PW[i]+2.2,lambda i:-3.4,0,'asphalt'); strip(S,0,n,lambda i:3.4,lambda i:PW[i]-2.2,0,'asphalt'); S.st('pave','#b9b2a8',tile=2.2); strip(S,0,n,-3.4,3.4,.01,'pave')
for o in(-2.55,-1.1,1.1,2.55): S.st('metal','#a9a7a2',4); strip(S,0,n,o-.035,o+.035,.03,'metal')
S.st('metal','#efece2')
for i in range(2,n,3): strip(S,i,i+1,-6.05,-5.93,.012,'metal'); strip(S,i,i+1,5.93,6.05,.012,'metal')
for o in(-3.5,3.5): S.st('marble','#cfcac0'); strip(S,0,n,o-.08,o+.08,.05,'marble')
# yan kaldırımlar ve bordür
def quadstrip(k,i,o0,y0,o1,y1): a,b=path[i],path[i+1]; f=lambda p,nn,o,y:(p[0]+nn[0]*o,y,p[1]+nn[1]*o); k.q([f(a,NR[i],o0(i),y0(i)),f(b,NR[i+1],o0(i+1),y0(i+1)),f(b,NR[i+1],o1(i+1),y1(i+1)),f(a,NR[i],o1(i),y1(i))])
S.st('pave','#f2eee6')
for i in range(n):
    for g in(-1,1):
        cu=lambda j:g*(PW[j]-2.2); ou=lambda j:g*PW[j]; yy=lambda j:PY[j]+.16; y0=lambda j:PY[j]-.02
        S.st('marble','#c4beb2'); quadstrip(S,i,cu,yy,cu,y0) if g>0 else quadstrip(S,i,cu,y0,cu,yy)
        S.st('pave','#f2eee6'); quadstrip(S,i,ou,yy,cu,yy) if g>0 else quadstrip(S,i,cu,yy,ou,yy)
# rampa istinat duvarı ve korkuluk
for i in range(n):
    if PY[i]<G0+.25: break
    for g in(-1,1):
        ou=lambda j:g*PW[j]; lo=lambda j:G0-.6; hi=lambda j:PY[j]+.16; hp=lambda j:PY[j]+1.15; ip=lambda j:g*(PW[j]-.3)
        S.st('stone','#e6dcc6'); (quadstrip(S,i,ou,lo,ou,hp) if g>0 else quadstrip(S,i,ou,hp,ou,lo)); (quadstrip(S,i,ip,hp,ip,hi) if g>0 else quadstrip(S,i,ip,hi,ip,hp)); S.st('marble','#ddd6c6'); (quadstrip(S,i,ou,hp,ip,hp) if g>0 else quadstrip(S,i,ip,hp,ou,hp))
iR=i
# --- meydan zemini: rıhtımdan caddeye ---
yq=lambda u,v:G0
us=np.arange(-88,126.1,1.6); S.st('pave','#fffaf0')
for a,b in zip(us[:-1],us[1:]):
    e0,e1=ev(a)+.9,ev(b)+.9
    def top(u):
        if u<-62: 
            x=u-C[0]; return C[1]+math.sqrt(max(0,19.5**2-min(0,x)**2)) if abs(x)<19 or x>0 else None
        return VC-9
    t0,t1=top(a),top(b)
    if t0 is None or t1 is None: continue
    m=max(3,int((max(t0,t1)-min(e0,e1))/1.6))
    for q in range(m):
        f0,f1=q/m,(q+1)/m; P=[(a,G0,e0+(t0-e0)*f1),(b,G0,e1+(t1-e1)*f1),(b,G0,e1+(t1-e1)*f0),(a,G0,e0+(t0-e0)*f0)]; S.q(P)
# hanların önü ve cami önü
S.st('pave','#efe9dd')
for a,b in zip(np.arange(-46,126,2.),np.arange(-44,128,2.)):
    for q in range(3): v0,v1=VC+9+q*2.7,VC+9+(q+1)*2.7; S.q([(a,G0+.11,v1),(b,G0+.11,v1),(b,G0+.11,v0),(a,G0+.11,v0)])
S.st('pave','#e9e0d0')
for a in np.arange(-100,-46,2.):
    for v in np.arange(40,112,2.):
        d=(a+1+99.1)*.834+(v+1-70.6)*.551; r=math.hypot(a+1-C[0],v+1-C[1])
        if d>-1 and (r>40 or a>-66) and v>VC+8.9-(2 if a<-66 else 0): S.q([(a,G0+.05,v+2),(a+2,G0+.05,v+2),(a+2,G0+.05,v),(a,G0+.05,v)])
# kordon taşı
S.st('marble','#cfc8b8')
for a,b in zip(us[:-1],us[1:]): S.q([(a,G0+.12,ev(a)+.75),(b,G0+.12,ev(b)+.75),(b,G0+.12,ev(b)-.12),(a,G0+.12,ev(a)-.12)]).q([(b,G0+.0,ev(b)+.75),(a,G0+.0,ev(a)+.75),(a,G0+.12,ev(a)+.75),(b,G0+.12,ev(b)+.75)][::-1]).q([(b,G0-.5,ev(b)-.12),(a,G0-.5,ev(a)-.12),(a,G0+.12,ev(a)-.12),(b,G0+.12,ev(b)-.12)])
# --- cami yan merdiveni ---
S.push(-99.1,0,70.6,math.atan2(.834,.551)); ST=9.48; ns=40; sw=26
S.st('stone','#efe4cc').box(-13,0,-.9,53,ST,1.8,.05,'u'); S.st('stone','#f3ead6').box(-13,ST-.25,-.7,53.6,.35,2.4,.05)
for i in range(ns): S.st('marble','#f4efe4'); y=G0+(ST-G0)*(1-(i+1)/ns); y1=G0+(ST-G0)*(1-i/ns); z=i*.31; S.q([(-sw/2,y1,z),(-sw/2,y1,z-.31) if 0 else (-sw/2,y1,z),(sw/2,y1,z),(sw/2,y1,z)]) if 0 else None; S.box(0,y1-(ST-G0)/ns-.02,z+.155,sw,(ST-G0)/ns+.02,.335,.0,'blru')
for x in(-sw/2-.6,sw/2+.6):
    S.st('stone','#e9dec6').extr([(0,G0-.3),(ns*.31+.6,G0-.3),(ns*.31+.6,G0+.75),(0,ST+.75)],x-.5,x+.5); S.st('marble','#e6dfd0').box(x,G0-.2,ns*.31+.9,1.4,1.5,1.4,.05); S.lathe(x,G0+1.3,ns*.31+.9,[(.5,0),(.55,.1),(.3,.25),(.42,.5),(.25,.8),(0,.9)],14)
S.pop()
# --- han dizisi ---
V=VC+9+8.1; row=[(-44,15,'han',3,1),(-28.6,11,'pls',4,2),(-17,16,'btb',5,3),(-.4,10,'brick',4,5),(None,4.5,0,0,0),(14.6,19,'han',4,4),(34,12,'deco',5,6),(46.4,9.5,'pls',3,7),(56.2,14,'btb',4,8),(None,4.5,0,0,0),(75,17,'deco',4,9),(92.4,11,'brick',4,11),(103.8,20,'han',3,12)]
tops=[]; si=0
for u,w,s,f,sd in row:
    if u is None: continue
    S.push(u+w/2,G0+.1,V,math.pi); t=building(S,w,s,f,sd,si=si); S.pop(); tops.append((u+w/2,w,t+G0,s)); si+=3+sd%2
json.dump(dict(b=[[a,b,c] for a,b,c,_ in tops],V=V),open('hans.json','w'),default=float)
print('hanlar',len(S.P))
# --- sokak eşyası ---
def lamp3(k,x,z):
    k.push(x,G0,z); k.st('metal','#1d2a2c').lathe(0,0,0,[(.24,0),(.24,.18),(.17,.26),(.13,.7),(.15,.76),(.075,.9),(.06,3.6),(.09,3.66),(.05,3.75),(.04,4.4)],12)
    for a in(0,2.094,4.188): x1,z1=math.sin(a)*.55,math.cos(a)*.55; k.st('metal','#1d2a2c').tube([(0,3.6,0),(x1*.5,3.45,z1*.5),(x1,3.6,z1),(x1,3.8,z1)],.022,5).lathe(x1,3.78,z1,[(.02,0),(.1,.05),(.1,.08)],8); k.st('metal','#fff1d2',2).lathe(x1,3.86,z1,[(.08,0),(.16,.1),(.18,.2),(.14,.34),(0,.4)],12)
    k.st('metal','#fff1d2',2).lathe(0,4.4,0,[(.08,0),(.18,.12),(.2,.24),(.15,.4),(0,.47)],12); k.pop()
def bench(k,x,z,r):
    k.push(x,G0,z,r); 
    for s in(-.75,.75): k.st('metal','#26302f').tube([(s,0,.22),(s,.4,.24),(s,.42,-.2),(s,.85,-.32)],.028,5).rod((s,0,-.24),(s,.42,-.2),.028,5)
    for i in range(5): k.st('wood','#c79a68').box(0,.42,.22-i*.105,1.9,.035,.09,.008)
    for i in range(3): k.box(0,.55+i*.12,-.235-i*.035,1.9,.09,.03,.008)
    k.pop()
def bin_(k,x,z): k.st('metal','#3b5a4a').lathe(x,G0,z,[(.2,.1),(.24,.12),(.27,.85),(.25,.88),(.21,.86),(.2,.3)],12)
def bollard(k,x,z): k.st('metal','#2a3336').lathe(x,G0,z,[(.09,0),(.09,.06),(.06,.1),(.055,.68),(.085,.72),(.085,.78),(.05,.86),(0,.89)],10)
lamps=[]
for u in np.arange(-56,125,18): 
    for v in(ev(u)+3.2,VC-11.5): lamp3(S,u,v); lamps.append([u,G0+4.5,v])
for u in np.arange(-47,110,18): bench(S,u,ev(u)+3.4,math.pi); bin_(S,u+1.6,ev(u)+3.4); 
for u in np.arange(-60,124,2.4): bollard(S,u,VC-9.4)
for u in np.arange(-42,124,3.): bollard(S,u,VC+9.5)
for u in(-20,28,70): 
    for q in range(8): S.st('metal','#e9e6dc').q([(u,G0-.034,VC-8.6+q*2.16+1.05),(u+3.4,G0-.034,VC-8.6+q*2.16+1.05),(u+3.4,G0-.034,VC-8.6+q*2.16),(u,G0-.034,VC-8.6+q*2.16)])
# çınar saksıları ve büfe
trees=[]
for u in np.arange(-38,112,18): v=VC-14.5; S.st('marble','#d9d3c6').lathe(u,G0,v,[(1.25,0),(1.3,.42),(1.05,.44),(1.0,.3)],8); S.st('goods',cell=(.76,.01,.99,.24)).lathe(u,G0+.34,v,[(1.02,0),(0,.02)],8); trees.append([u,v])
S.push(100,G0,20,.0); S.st('metal','#1f5a78').box(0,0,0,4,1.05,2.6,.04); S.st('interior','#ffffff',1,60,cell=IC(9)).box(0,1.05,0,3.8,1.25,2.4,skip='tu'); S.st('metal','#e9e6dc').box(0,2.3,0,4.8,.14,3.5,.04); S.st('signs',fx=2,cell=SG(7)).box(0,2.44,1.2,3.9,.6,.1,skip='tulrb'); S.st('signs',fx=2,cell=SG(7)).box(0,2.44,-1.2,3.9,.6,.1,skip='tulrf')
for x in(-1.9,-.65,.65,1.9): S.st('metal','#dcd9d0').box(x,1.05,1.22,.07,1.25,.07).box(x,1.05,-1.22,.07,1.25,.07)
S.pop()
# --- tramvay durağı ---
for g,v in((1,VC-3.4-1.6),(-1,VC+3.4+1.6)):
    S.push(47,G0-.05,v,0 if g>0 else math.pi); L=34; S.st('concrete','#d8d3c8').box(0,0,0,L,.32,2.7,.03,'u'); S.st('pave').q([(-L/2,.325,1.33),(L/2,.325,1.33),(L/2,.325,-1.33),(-L/2,.325,-1.33)]); S.st('metal','#d9b13a').q([(-L/2,.33,1.22),(L/2,.33,1.22),(L/2,.33,.98),(-L/2,.33,.98)])
    for x in np.arange(-9,10,4.5): S.st('metal','#5b666b').box(x,.32,-.85,.12,2.7,.12,.02); S.tube([(x,2.9,-.85),(x,3.15,-.3),(x,3.2,.8)],.05,6)
    S.st('metal','#e8ecec').box(0,3.18,.0,20,.09,2.5,.03); S.st('metal','#2f5f8f').box(0,3.08,1.24,20,.26,.05,.01); S.st('signs',fx=2,cell=BS(4)).box(-5,2.55,.4,2.6,.42,.12,skip='tulr').box(5,2.55,.4,2.6,.42,.12,skip='tulr')
    for q_,x in enumerate((-9,4.5)): S.st('signs',fx=2,cell=SG(13+q_)).box(x+2.25,1.0,-.86,3.6,.9,.05,.0,'tulr'); S.st('metal','#5b666b').box(x+2.25,.9,-.86,3.8,.08,.09).box(x+2.25,1.92,-.86,3.8,.08,.09)
    for x in(-6,2,7): S.st('metal','#9aa3a6').box(x,.72,-.5,1.7,.05,.4,.015).box(x-.6,.32,-.5,.06,.4,.3).box(x+.6,.32,-.5,.06,.4,.3)
    for x in(-15.5,15.5): S.st('metal','#5b666b').rod((x,.32,-1.25),(x,1.4,-1.25),.03)
    S.st('metal','#5b666b').rod((-16.8,1.4,-1.28),(-9.5,1.4,-1.28),.028).rod((9.5,1.4,-1.28),(16.8,1.4,-1.28),.028).rod((-16.8,.9,-1.28),(-9.5,.9,-1.28),.02).rod((9.5,.9,-1.28),(16.8,.9,-1.28),.02); S.st('metal','#c8102e').box(11.5,.32,-.6,.7,1.7,.5,.03); S.st('interior',fx=1,cell=(.02,.52,.1,.6)).box(11.5,1.25,-.34,.5,.4,.03,skip='b'); S.pop()
# katener direkleri ve telleri
pp=[]
for u in np.arange(-52,165,24):
    S.st('metal','#4d5759').lathe(u,G0,VC-7.9,[(.2,0),(.2,.5),(.12,.6),(.09,7.6),(0,7.65)],10).lathe(u,G0,VC+7.9,[(.2,0),(.2,.5),(.12,.6),(.09,7.6),(0,7.65)],10); S.st('metal','#2a2a2a').wire((u,G0+7.2,VC-7.9),(u,G0+7.2,VC+7.9),.25,.014,7); pp.append(u)
for a,b in zip(pp[:-1],pp[1:]):
    for v in(-1.83,1.83): S.st('metal','#1f1f1f').wire((a,G0+6.95,VC+v),(b,G0+6.95,VC+v),.35,.014,7).rod((a,G0+5.9,VC+v),(b,G0+5.9,VC+v),.012,3); [S.rod((a+(b-a)*t,G0+5.9,VC+v),(a+(b-a)*t,G0+6.95-.35*4*t*(1-t),VC+v),.006,3) for t in(.2,.4,.6,.8)]
for a in range(len(tops)-1): # binalar arası sarkan kablolar
    x=tops[a][0]+tops[a][1]/2; S.st('metal','#161616'); [S.wire((x-3,G0+7+q*1.3,V-.1),(x+5,G0+6.6+q*1.5,V-.1),.5,.013,7) for q in range(3)]
# --- tezgâhlar ---
def wheel(k,x,y,z,r): 
    k.push(x,y,z,0,0,0); k.st('metal','#2a2a2a'); P=[(math.cos(a)*r,math.sin(a)*r,0) for a in np.linspace(0,2*math.pi,19)]; k.tube(P,.022,5); [k.rod((0,0,0),(math.cos(a)*r,math.sin(a)*r,0),.009,3) for a in np.linspace(0,2*math.pi,9)[:-1]]; k.lathe(0,0,0,[(.04,-.03),(.04,.03)],6); k.pop()
def simit(k,x,y,z,s=1,rx=0,ry=0): 
    k.push(x,y,z,ry,rx,0,s); k.st('goods',cell=(.01,.76,.24,.99)); P=[(math.cos(a)*.075,.0,math.sin(a)*.075) for a in np.linspace(0,2*math.pi,11)]; k.tube(P,.021,5); k.pop()
def cart(k,x,z,ry,col,sg,kind):
    k.push(x,G0,z,ry); trim='#e9c25a'; k.st('metal',col).box(0,.55,0,1.7,.55,.85,.03); k.st('metal',trim,5).box(0,1.1,0,1.78,.05,.93,.015).box(0,.55,0,1.74,.05,.89,.015); 
    for sx in(-.62,.62): k.box(sx,.62,.43,.34,.4,.02,.01)
    k.st('signs',fx=2,cell=BS(sg)).box(0,.66,.44,.82,.32,.03,skip='tulrb')
    for sz in(-.46,.46): wheel(k,-.45,.32,sz,.32); wheel(k,.5,.32,sz,.32)
    k.st('metal','#5a5a5a').rod((-.95,1.0,-.3),(-1.25,1.05,-.3),.02).rod((-.95,1.0,.3),(-1.25,1.05,.3),.02).rod((-1.25,1.05,-.32),(-1.25,1.05,.32),.02)
    if kind==0:
        for sx in(-.82,.82): 
            for sz in(-.38,.38): k.st('metal',trim,5).box(sx,1.15,sz,.04,.95,.04)
        k.st('wood','#c79a68').box(0,1.45,0,1.6,.025,.72).box(0,1.15,0,1.6,.02,.72)
        for lv,(y0,mx) in enumerate(((1.19,5),(1.49,5))):
            for i in range(9):
                for j in range(3 if lv==0 else 4): 
                    for q in range(2): simit(k,-.68+i*.17,y0+q*.036,-.24+j*.17+(q*.03),1)
        for i in range(6): simit(k,-.6+i*.24,1.78,.37,1,1.5)
        k.st('metal',col).box(0,2.1,0,1.95,.07,1.1,.02)
    else:
        k.st('metal','#b9bbbb',4).lathe(-.3,1.15,0,[(.36,0),(.38,.2),(.4,.22)],18); 
        if kind==1:
            k.st('goods',cell=(.26,.76,.49,.99)); 
            for i in range(13): a=i*2.4; rr=.07*math.sqrt(i); k.push(-.3+math.cos(a)*rr*1.05,1.32+.03*(i%3),math.sin(a)*rr*1.05,a,1.45); k.lathe(0,-.11,0,[(.018,0),(.028,.05),(.027,.15),(.012,.22),(0,.225)],7); k.pop()
            for i in range(5): k.push(.45,1.2+.055*(i//3),-.2+.1*(i%3),0,0,1.57); k.lathe(0,-.11,0,[(.018,0),(.028,.05),(.027,.15),(0,.225)],7); k.pop()
        else:
            k.st('goods',fx=2,cell=(.01,.26,.24,.49)).lathe(-.3,1.3,0,[(.36,0),(0,.03)],16); k.st('goods',cell=(.51,.76,.74,.99))
            for i in range(46): a=i*2.4; rr=.052*math.sqrt(i); k.lathe(-.3+math.cos(a)*rr,1.33+.02*(i%3),math.sin(a)*rr,[(.026,0),(.03,.012),(.018,.03),(0,.036)],6)
        k.st('goods','#f4efe4',cell=(.26,.01,.49,.24)); [k.box(.45,1.15+.012*i,.22,.2,.01,.16) for i in range(6)]
        k.st('metal','#6a6a6a').rod((.78,1.1,-.35),(.78,2.15,-.35),.02).rod((-.78,1.1,-.35),(-.78,2.15,-.35),.02); n=8
        for i in range(n): c1=col if i%2 else '#f3ecd9'; xa,xb=-1+2*i/n,-1+2*(i+1)/n; k.st('fabric',c1).q([(xa,2.0,.75),(xb,2.0,.75),(xb,2.3,-.1),(xa,2.3,-.1)]).q([(xa,2.3,-.1),(xb,2.3,-.1),(xb,2.05,-.7),(xa,2.05,-.7)]).q([(xa,1.86,.75),((xa+xb)/2,1.8,.75),(xb,1.86,.75),(xb,2.0,.75),(xa,2.0,.75)]).q([(xb,1.99,.75),(xa,1.99,.75),(xa,2.29,-.1),(xb,2.29,-.1)]).q([(xb,2.29,-.1),(xa,2.29,-.1),(xa,2.04,-.7),(xb,2.04,-.7)])
    k.pop()
stalls=[]
for x,v,r,c,sg,kd in[(-18,22,.2,'#b3202a',1,0),(12,18,-.3,'#b3202a',1,0),(62,24,.1,'#b3202a',1,0),(-6,25,.5,'#e0a51c',3,1),(38,21,-.2,'#e0a51c',3,1),(24,26,.1,'#6b2f18',2,2),(80,20,-.4,'#6b2f18',2,2),(-70,64,1.0,'#b3202a',1,0)]: cart(S,x,v,r,c,sg,kd); stalls.append([x,v,r,kd])
# balıkçı tabureleri ve masalar
seats=[]; R=np.random.RandomState(5)
for bu in(-34,2):
    for i in range(7):
        for j in range(2):
            x=bu-9+i*3+R.rand()*.5; z=ev(x)+6.2+j*3.1+R.rand()*.4; S.st('wood','#b98a58').box(x,G0+.44,z,.75,.04,.75,.012); [S.st('wood','#8a6240').box(x+a*.3,G0,z+b*.3,.05,.44,.05) for a in(-1,1) for b in(-1,1)]; S.st('goods',cell=(.77,.77,.98,.98)).lathe(x+.12,G0+.48,z-.1,[(.05,0),(.1,.02),(.09,.06),(0,.075)],8); S.st('goods',cell=(.02,.52,.22,.72)).box(x-.15,G0+.48,z+.12,.2,.02,.12); S.st('metal','#dfe6e6').lathe(x+.22,G0+.48,z+.2,[(.03,0),(.035,.12)],8)
            for a in range(4): 
                t=a*1.571+.4; X,Z=x+math.sin(t)*.72,z+math.cos(t)*.72; S.st('wood',['#c0392b','#2f6f9f','#d99a2b','#3f7a55'][(i+a)%4]).box(X,G0+.33,Z,.34,.045,.34,.012); [S.box(X+p*.13,G0,Z+q*.13,.035,.33,.035) for p in(-1,1) for q in(-1,1)]; seats.append([X,Z,t])
json.dump(dict(lamps=lamps,trees=trees,stalls=stalls,seats=seats),open('props.json','w'),default=float)
print('sahne ucgen',len(S.P))
# --- balık ekmek teknesi (y=0 su) ---
Bt=K(); 
def hullk(k,L,Wd,H):
    n=26; pf=lambda t:(1-abs(t)**2.6)**.7; st=lambda i:(lambda t:(t*L/2,Wd/2*max(pf(t),.02),H+abs(t)**3*1.5))(i/n*2-1)
    for i in range(n):
        a,b=st(i),st(i+1)
        for s in(-1,1):
            bands=[(-.7,.0,.60,.86,'#7a2420'),(.0,.55,.86,.97,'#f4efe2'),(.55,1.0,.97,1.02,'#163a63')]
            for y0,y1,f0,f1,c in bands:
                Y=lambda q,y:y if y<=0 else y*q[2]; P=[(a[0],Y(a,y0),s*a[1]*f0),(b[0],Y(b,y0),s*b[1]*f0),(b[0],Y(b,y1),s*b[1]*f1),(a[0],Y(a,y1),s*a[1]*f1)]; k.st('wood',c,tile=3); k.q(P if s>0 else P[::-1])
            for yy,h_ in((.55,.07),(1.0,.12)): P=[(a[0],a[2]*yy-h_/2,s*(a[1]*1.02+.03)),(b[0],b[2]*yy-h_/2,s*(b[1]*1.02+.03)),(b[0],b[2]*yy+h_/2,s*(b[1]*1.02+.03)),(a[0],a[2]*yy+h_/2,s*(a[1]*1.02+.03))]; k.st('goods','#ffe9b0',5,cell=(.76,.26,.99,.49)); k.q(P if s>0 else P[::-1])
        k.st('wood','#d8b888'); k.q([(a[0],a[2]*.72,a[1]*.97),(b[0],b[2]*.72,b[1]*.97),(b[0],b[2]*.72,-b[1]*.97),(a[0],a[2]*.72,-a[1]*.97)]); 
        for s in(-1,1): P=[(a[0],a[2]*.72,s*a[1]*.97),(b[0],b[2]*.72,s*b[1]*.97),(b[0],b[2]*1.03,s*b[1]*.98),(a[0],a[2]*1.03,s*a[1]*.98)]; k.st('wood','#c9a06c'); k.q(P[::-1] if s>0 else P)
hullk(Bt,14.5,4.2,1.5); gold=lambda:Bt.st('goods','#ffe2a0',5,cell=(.76,.26,.99,.49))
for x in(-4.6,-2.3,0,2.3,4.6):
    for z in(-1.65,1.65): gold(); Bt.lathe(x,1.1,z,[(.09,0),(.11,.1),(.05,.2),(.055,1.2),(.08,1.35),(.05,1.45),(.06,2.1),(.12,2.25)],9)
Bt.st('wood','#fbf5e4').box(0,3.35,0,10.6,.14,4.3,.03); 
for i in range(26):
    x=-5.2+i*.416; 
    for z in(-2.16,2.16): Bt.st('fabric','#a5202a' if i%2 else '#f6ecd2'); P=[(x,3.05,z),(x+.208,2.95,z),(x+.416,3.05,z),(x+.416,3.38,z),(x,3.38,z)]; Bt.q(P).q(P[::-1])
for z in(-2.17,2.17): gold(); Bt.box(0,3.38,z,10.8,.13,.08,.02)
for x,r_,h_ in((0,1.45,1.25),(-3.4,.85,.8),(3.4,.85,.8)): Bt.st('metal','#1d4b78').lathe(x,3.48,0,[(r_*1.05,0),(r_*1.12,.12),(r_*1.05,.35),(r_*.8,h_*.7),(r_*.35,h_),(.05,h_*1.15)],18); gold(); Bt.lathe(x,3.46,0,[(r_*1.08,0),(r_*1.16,.05),(r_*1.08,.1)],18).lathe(x,3.48+h_*1.12,0,[(.05,0),(.13,.12),(.04,.26),(.09,.38),(0,.7)],8)
Bt.st('metal','#8f9496',4).box(.0,1.1,.95,5.2,.85,.8,.03); Bt.st('goods',fx=2,cell=(.01,.26,.24,.49)).q([(-2.3,1.97,1.25),(2.3,1.97,1.25),(2.3,1.97,.65),(-2.3,1.97,.65)]); Bt.st('metal','#3a3a3a')
for i in range(24): Bt.rod((-2.3+i*.2,2.02,.65),(-2.3+i*.2,2.02,1.25),.007,3)
for i in range(13):
    for j in range(2): Bt.push(-2.1+i*.35,2.05,.8+j*.27,.1); Bt.st('goods',cell=(.01,.51,.24,.74)).lathe(0,0,0,[(0,0)],3) if 0 else None; Bt.pop(); x,z=-2.1+i*.35,.8+j*.27; P=[(x-.13,2.06,z),(x-.05,2.06,z+.045),(x+.08,2.06,z+.03),(x+.12,2.06,z+.05),(x+.12,2.06,z-.05),(x+.08,2.06,z-.03),(x-.05,2.06,z-.045)]; Bt.st('goods',['#e6d2b0','#c99a62'][(i+j)%2],cell=(.02,.52,.22,.60)); Bt.q(P,[(.05,.55)]*7)
for i in range(3): Bt.st('goods',cell=(.77,.77,.98,.98)); [Bt.lathe(-3.6+j*.22,1.98-.0+.05*i,.9+.05*(i%2),[(.1,0),(.12,.03),(.08,.07),(0,.08)],8) for j in range(4)]
Bt.st('wood','#b98a58').box(-3.3,1.1,.95,1.2,.86,.8,.03); Bt.st('signs',fx=2,cell=SG(1)).box(0,2.5,2.0,4.6,.42,.05,skip='tulrb')
for x in np.arange(-4.8,5,.8): Bt.st('metal','#ffe0a4',2).lathe(x,3.0,1.95,[(0,-.05),(.045,0),(.03,.05),(0,.06)],7)
print('tekne',len(Bt.P))
# --- tramvay (5 bölüm, z ileri) ---
Tr=K()
def tram(k):
    L=30.; n=5; seg=L/n; prof=[(1.12,.32),(1.25,.45),(1.32,1.0),(1.32,1.15),(1.30,2.5),(1.22,2.95),(1.0,3.2),(.5,3.32),(0,3.34)]
    for i in range(n):
        z0,z1=-L/2+i*seg+(.12 if i else 0),-L/2+(i+1)*seg-(.12 if i<n-1 else 0); nose=(i==0)*-1+(i==n-1)
        cuts=np.linspace(z0,z1,6) if not nose else (np.concatenate([np.linspace(z0,z1-1.6,5),z1-1.6+np.array([.5,.9,1.25,1.5,1.6])]) if nose>0 else np.concatenate([z0+np.array([0,.1,.35,.7,1.1]),np.linspace(z0+1.6,z1,5)]))
        def f(z): 
            e=max(0,(z-(z1-1.6))/1.6) if nose>0 else max(0,((z0+1.6)-z)/1.6) if nose<0 else 0; return 1-.42*e**2.2,1-.16*e**2.5
        for a,b in zip(cuts[:-1],cuts[1:]):
            (wa,ha),(wb,hb)=f(a),f(b)
            for j in range(len(prof)-1):
                (x0,y0),(x1,y1)=prof[j],prof[j+1]; gl=j==3
                for s in(-1,1):
                    P=[(s*x0*wa,y0*ha if y0>1 else y0,a),(s*x0*wb,y0*hb if y0>1 else y0,b),(s*x1*wb,y1*hb if y1>1 else y1,b),(s*x1*wa,y1*ha if y1>1 else y1,a)]
                    if gl: k.st('interior','#ffffff',1,90+i,cell=(.01,.51,.12,.62))
                    else: k.st('metal','#1f4f8c' if j<2 else '#eef0ef',1 if 0 else 0,seed=3)
                    k.q(P[::-1] if s>0 else P)
        if nose:
            z=z1 if nose>0 else z0; w=.58*1.3; 
            for (x0,y0),(x1,y1),gl in[((.65,.32),(.76,1.15),0),((.76,1.15),(.72,2.35),1),((.72,2.35),(.5,2.82),0)]: k.st('interior' if gl else 'metal','#ffffff' if gl else('#1f4f8c' if y0<1 else '#eef0ef'),1 if gl else 0,90,cell=(.01,.51,.12,.62) if gl else None); P=[(-x0,y0,z),(x0,y0,z),(x1,y1,z),(-x1,y1,z)]; k.q(P if nose>0 else P[::-1])
            for s in(-1,1): k.st('metal','#fff6dc' if nose>0 else '#ff2a1a',2).box(s*.52,.7,z+nose*.01,.22,.12,.03); 
            k.st('metal','#ffb030',2).box(0,2.48,z+nose*.02,.9,.2,.03)
        if i<n-1: k.st('fabric','#2b2c2e').box(0,.4,z1+.12,2.4,2.75,.26)
        for zz in([z0+seg*.5] if i%2 else [z0+1.9,z1-1.0]):
            for s in(-1,1): 
                k.st('interior','#ffffff',1,120,cell=(.01,.51,.12,.62)); P=[(s*1.335,.42,zz-.62),(s*1.335,.42,zz+.62),(s*1.335,2.5,zz+.62),(s*1.335,2.5,zz-.62)]; k.q(P[::-1] if s>0 else P); k.st('metal','#2a2c2e'); [k.box(s*1.335,.42,zz+q,.03,2.1,.06) for q in(-.62,0,.62)]
        if not i%2: k.st('metal','#26282a').box(0,.08,(z0+z1)/2,1.9,.45,2.4,.05)
    k.st('metal','#c9cccc').box(0,3.3,-4,1.5,.28,3,.05).box(0,3.3,6,1.5,.28,2.4,.05); k.st('metal','#333333').tube([(0,3.4,0),(0,4.5,-1.1),(0,5.9,.1)],.03,4).box(0,5.86,.1,1.6,.05,.12)
tram(Tr); 
# --- araba (taksi/otomobil): beyaz tint oyunda boyanır ---
def car(k,taxi):
    c='#ffffff'; X=[(-2.15,.42,.62),(-2.05,.62,.80),(-1.2,.72,.88),(-1.05,.90,.90),(.9,.86,.90),(1.0,.84,.90),(2.0,.70,.84),(2.17,.45,.66)] # z, üst y, yarı genişlik
    def ring(z,t,w): return [(0,.22,z),(w*.88,.22,z),(w,.36,z),(w,.36+(t-.36)*.7,z),(w*.93,t,z),(0,t+.03,z)]
    for (a,b) in zip(X[:-1],X[1:]):
        A,B=ring(*a),ring(*b)
        for j in range(5):
            for s in(-1,1): f=lambda p:(s*p[0],p[1],p[2]); P=[f(A[j]),f(B[j]),f(B[j+1]),f(A[j+1])]; k.st('metal',c if j else '#1a1a1a',6 if j else 0,seed=8); k.q(P[::-1] if s>0 else P)
    for z,t,w,g in((-2.15,.42,.62,-1),(2.17,.45,.66,1)): r=ring(z,t,w); P=[(-p[0],p[1],p[2]) for p in r[::-1]]+r; P=r[1:]+[(-p[0],p[1],p[2]) for p in r[1:][::-1]]; k.st('metal','#222527'); k.q(P if g>0 else P[::-1])
    cab=[(-1.75,.84,.70,.02),(-1.05,.88,.62,.56),(-.75,.88,.60,.60),(.25,.88,.60,.60),(.55,.88,.62,.56),(1.15,.86,.74,.02)]
    for a,b in zip(cab[:-1],cab[1:]):
        for s in(-1,1):
            P=[(s*.84,a[1],a[0]),(s*.84,b[1],b[0]),(s*b[2],b[1]+b[3],b[0]),(s*a[2],a[1]+a[3],a[0])]; k.st('interior','#50606a',1,200,cell=(.01,.51,.12,.62)); k.q(P[::-1] if s>0 else P)
        gl=a[3]<.5 or b[3]<.5; k.st('interior' if gl else 'metal','#50606a' if gl else c,1 if gl else 6,200,cell=(.01,.51,.12,.62) if gl else None); k.q([(-a[2],a[1]+a[3],a[0]),(-b[2],b[1]+b[3],b[0]),(b[2],b[1]+b[3],b[0]),(a[2],a[1]+a[3],a[0])])
    for z in(-1.35,1.35):
        for s in(-1,1): k.push(s*.80,.32,z,0,0,math.pi/2); k.st('fabric','#1a1a1b').lathe(0,-.1,0,[(.2,0),(.31,.0),(.325,.04),(.325,.16),(.31,.2),(.2,.2)],18); k.st('metal','#b8babb',4).lathe(0,-.1,0,[(0,.0 if 0 else .18),(.2,.19)],12).lathe(0,-.1,0,[(.2,.01),(0,.02)],12); k.pop()
    for s in(-1,1): k.st('metal','#fff4d8',2).box(s*.55,.56,2.13,.3,.12,.1,.02); k.st('metal','#ff2414',2).box(s*.56,.58,-2.1,.26,.12,.08,.02); k.st('metal',c,6).box(s*.98,.86,.75,.16,.11,.1,.02)
    k.st('metal','#e9e6dc').box(0,.42,2.2,.5,.11,.02).box(0,.42,-2.17,.5,.11,.02)
    if taxi: k.st('metal','#ffd24a',2).box(0,1.49,-.1,.42,.15,.16,.02)
Cr=K(); car(Cr,0); Tx=K(); car(Tx,1)
# --- pişirme ---
import time; t=time.time(); parts={}
for nm,k,sp,ds_ in(('sahne',S,24,4.),('tekne',Bt,40,2.),('tramvay',Tr,32,1.2),('araba',Cr,32,1.),('taksi',Tx,32,1.)):
    o=obj('pis_'+nm,k,True); [setattr(q,'hide_render',q is not o) for q in bpy.data.objects]; ao=bake(o,sp,ds_)**.85; bpy.data.objects.remove(o); v=obj(nm,k); v.data.color_attributes['AO'].data.foreach_set('color',np.repeat(ao[:,None],4,1).ravel().astype(np.float32)); v.hide_render=True; parts[nm]=(k,ao); print(nm,'AO',round(time.time()-t),'s',ao.min(),ao.mean(),flush=True)
for q in bpy.data.objects: q.hide_render=False
import pickle; pickle.dump({n:(k.arrays(),a) for n,(k,a) in parts.items()},open('parts.pkl','wb')); pack(parts,'eminonu.bin'); bpy.ops.wm.save_as_mainfile(filepath='eminonu.blend',compress=True)
