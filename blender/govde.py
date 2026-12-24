# MakeHuman (CC0) taban ağından yaş, kilo, cinsiyet ve yüz çeşitliliği olan gövdeler; iskelet ve yürüyüş aktarımı
import numpy as np, json, os, glob, functools
D=os.environ.get('MH','makehuman/makehuman/data')+'/'
V0=[];UV=[];GR={};g=None
for l in open(D+'3dobjs/base.obj'):
    t=l.split()
    if not t: continue
    if t[0]=='v': V0.append([float(x) for x in t[1:4]])
    elif t[0]=='g': g=GR.setdefault(t[1],[])
    elif t[0]=='f': g.append([int(x.split('/')[0])-1 for x in t[1:]])
V0=np.array(V0)
@functools.lru_cache(None)
def tgt(n):
    i,d=[],[]
    for l in open(D+'targets/'+n+'.target'):
        if l[0]!='#' and l.strip(): t=l.split(); i.append(int(t[0])); d.append([float(x) for x in t[1:4]])
    return np.array(i,int),np.array(d).reshape(-1,3)
def add(V,n,w):
    if abs(w)<1e-4: return
    i,d=tgt(n); V[i]+=d*w
def body(sex='male',age=.0,weight=0,muscle=0,height=0,race='caucasian',face={},extra={}):
    # age 0 genç .. 1 yaşlı, weight/muscle/height -1..1
    V=V0.copy(); W=[('averageweight',1-abs(weight))]+([('maxweight',weight)] if weight>0 else [('minweight',-weight)] if weight<0 else []); M=[('averagemuscle',1-abs(muscle))]+([('maxmuscle',muscle)] if muscle>0 else [('minmuscle',-muscle)] if muscle<0 else [])
    for a,wa in(('young',1-age),('old',age)):
        add(V,f'macrodetails/{race}-{sex}-{a}',wa)
        for w,ww in W:
            for m,wm in M:
                add(V,f'macrodetails/universal-{sex}-{a}-{m}-{w}',wa*ww*wm)
                if height: add(V,f'macrodetails/height/{sex}-{a}-{m}-{w}-{"max" if height>0 else "min"}height',wa*ww*wm*abs(height))
    for k,v in {**face,**extra}.items(): add(V,k,v)
    return V
SK=json.load(open(D+'rigs/default.mhskel')); WT=json.load(open(D+'rigs/default_weights.mhw'))['weights']
# oyunda kalan kemikler
KEEP=['root','spine03','spine01','neck01','head','clavicle.L','upperarm01.L','lowerarm01.L','wrist.L','clavicle.R','upperarm01.R','lowerarm01.R','wrist.R','upperleg01.L','lowerleg01.L','foot.L','upperleg01.R','lowerleg01.R','foot.R','toe.L','toe.R']
PAR=[-1,0,1,2,3,2,5,6,7,2,9,10,11,0,13,14,0,16,17,15,18]
def anc(b):
    s=b[-1] if b[-2]=='.' else ''
    if b.startswith('toe'): return KEEP.index('toe.'+s)
    while b not in KEEP: b=SK['bones'][b]['parent']
    return KEEP.index(b)
WM=np.zeros((len(V0),len(KEEP)))
for b,l in WT.items():
    k=anc(b)
    for i,w in l: WM[i,k]+=w
def weights():
    W=WM.copy(); s=W.sum(1); W[s<1e-6,0]=1; return W/W.sum(1,keepdims=True)
def joints(V):
    J=[]
    for b in KEEP:
        k=b if not b.startswith('toe') else 'toe2-1.'+b[-1]; J.append(V[SK['joints'][SK['bones'][k]['head']]].mean(0))
    J=np.array(J); 
    for s in 'LR': J[KEEP.index('toe.'+s)][0]=J[KEEP.index('foot.'+s)][0]
    return J
def tail(V,b): return V[SK['joints'][SK['bones'][b]['tail']]].mean(0)
# ---- BVH
def bvh(path):
    L=open(path).read().split('\n'); names=[];par=[];off=[];ch=[];st=[];end=False;i=0
    while 'MOTION' not in L[i]:
        t=L[i].split()
        if t and t[0] in('ROOT','JOINT'): names.append(t[1]);par.append(st[-1] if st else -1);off.append(None);ch.append([]);cur=len(names)-1
        elif t and t[0]=='End': end=True
        elif t and t[0]=='{': st.append(cur if not end else -9)
        elif t and t[0]=='}': st.pop(); end=False
        elif t and t[0]=='OFFSET' and not end: off[cur]=[float(x) for x in t[1:]]
        elif t and t[0]=='CHANNELS': ch[cur]=t[2:]
        i+=1
    n=int(L[i+1].split()[1]); ft=float(L[i+2].split()[-1]); X=np.array([[float(x) for x in l.split()] for l in L[i+3:i+3+n]])
    return names,par,np.array(off),ch,X,ft
def rx(a,ax):
    c,s=np.cos(a),np.sin(a); return np.array({'X':[[1,0,0],[0,c,-s],[0,s,c]],'Y':[[c,0,s],[0,1,0],[-s,0,c]],'Z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def bglob(path):
    n,p,o,ch,X,ft=bvh(path); R=np.zeros((len(X),len(n),3,3)); T=np.zeros((len(X),len(n),3))
    for f in range(len(X)):
        c=0
        for j in range(len(n)):
            m=np.eye(3); t=o[j].copy()
            for q in ch[j]:
                v=X[f,c]; c+=1
                if q.endswith('position'): t['XYZ'.index(q[0])]=v if p[j]<0 else v
                else: m=m@rx(np.radians(v),q[0])
            if p[j]<0: R[f,j]=m; T[f,j]=t
            else: R[f,j]=R[f,p[j]]@m; T[f,j]=T[f,p[j]]+R[f,p[j]]@t
    rest=np.zeros((len(n),3))
    for j in range(len(n)): rest[j]=o[j]+(rest[p[j]] if p[j]>=0 else 0)
    return n,p,rest,R,T,ft
