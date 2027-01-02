# Kedi: yumuşak birleşen hacimlerden tek parça gövde, iskelet ağırlıkları, tüy boyu ve yönü. Çıktı: kedi.bin
import numpy as np, bpy, json, gzip, sys
from skimage.measure import marching_cubes
from scipy.ndimage import map_coordinates
A=np.array
# ---------- İskelet (dinlenme duruşu, metre; z ileri, y yukarı) ----------
B=[('kok',None,(0,.245,-.125)),('pel','kok',(0,.245,-.125)),('bel','pel',(0,.250,-.040)),('gog','bel',(0,.248,.050)),('boy','gog',(0,.272,.118)),('bas','boy',(0,.318,.170)),('cene','bas',(0,.300,.196)),
 ('k0','pel',(0,.262,-.180)),('k1','k0',(0,.262,-.232)),('k2','k1',(0,.250,-.284)),('k3','k2',(0,.240,-.336)),('k4','k3',(0,.242,-.388)),('k5','k4',(0,.256,-.436))]
for s,n in((1,'L'),(-1,'R')):
    B+=[('ku'+n,'bas',(s*.033,.350,.166)),('on0'+n,'gog',(s*.040,.232,.082)),('on1'+n,'on0'+n,(s*.043,.150,.056)),('on2'+n,'on1'+n,(s*.040,.046,.076)),
        ('ar0'+n,'pel',(s*.038,.238,-.122)),('ar1'+n,'ar0'+n,(s*.048,.152,-.072)),('ar2'+n,'ar1'+n,(s*.043,.082,-.150)),('ar3'+n,'ar2'+n,(s*.042,.018,-.126))]
I={b[0]:i for i,b in enumerate(B)}; RP=A([b[2] for b in B],float)
# ---------- Hacimler ----------
def ell(P,c,r,rx=0):
    q=P-A(c)
    if rx: y,z=q[...,1]*np.cos(rx)+q[...,2]*np.sin(rx),-q[...,1]*np.sin(rx)+q[...,2]*np.cos(rx); q=np.stack([q[...,0],y,z],-1)
    r=A(r); k0=np.linalg.norm(q/r,axis=-1); k1=np.linalg.norm(q/(r*r),axis=-1); return k0*(k0-1)/np.maximum(k1,1e-9)
def cap(P,a,b,ra,rb,sc=(1,1,1)):
    sc=A(sc); P=P*sc; a=A(a)*sc; b=A(b)*sc; d=b-a; t=np.clip(((P-a)@d)/(d@d),0,1); return np.linalg.norm(P-a-t[...,None]*d,axis=-1)-(ra+(rb-ra)*t)
def sm(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
def sx(a,b,k): return -sm(-a,-b,k)
def govde(P):
    X=P.copy(); X[...,0]=np.abs(X[...,0]); Q=X
    g=ell(P,(0,.232,.056),(.060,.076,.088)); g=sm(g,ell(P,(0,.226,-.030),(.058,.064,.092)),.05); g=sm(g,ell(P,(0,.238,-.122),(.053,.058,.072)),.05)
    g=sm(g,cap(P,(0,.268,-.14),(0,.276,.07),.030,.034),.04); g=sm(g,ell(Q,(.031,.262,.078),(.021,.048,.038)),.03)
    b=cap(P,(0,.262,.092),(0,.308,.158),.054,.044); b=sm(b,ell(P,(0,.262,.128),(.050,.052,.044)),.03); g=sm(g,b,.035)
    # arka but ve ön omuz
    g=sm(g,ell(Q,(.036,.205,-.112),(.030,.068,.054),.25),.028)
    on=cap(Q,(.040,.232,.082),(.043,.150,.056),.031,.0215); on=sm(on,cap(Q,(.043,.150,.056),(.040,.046,.076),.0205,.0145),.014); on=sm(on,ell(Q,(.041,.118,.060),(.020,.036,.022)),.012)
    pn=ell(Q,(.040,.022,.090),(.0185,.0175,.025)); on=sm(on,pn,.014)
    ar=cap(Q,(.040,.215,-.115),(.048,.152,-.072),.038,.024); ar=sm(ar,cap(Q,(.048,.152,-.072),(.043,.082,-.150),.0225,.0125),.016); ar=sm(ar,cap(Q,(.043,.082,-.150),(.042,.022,-.126),.0125,.0125),.010); ar=sm(ar,ell(Q,(.042,.018,-.108),(.0175,.0150,.027)),.012)
    for d in(-.0115,-.0038,.0038,.0115):
        z=.0235-abs(d)*.45; on=sm(on,ell(Q,(.040+d,.0135,.090+z),(.0066,.0100,.0115)),.0035); ar=sm(ar,ell(Q,(.042+d,.0115,-.108+z+.002),(.0062,.0092,.0110)),.0035)
    g=sm(g,on,.022); g=sm(g,ar,.022)
    # kuyruk
    T=RP[[I['k%d'%i] for i in range(6)]].tolist()+[[0,.276,-.478]]; R=[.0200,.0180,.0172,.0168,.0162,.0150,.0090]; k=None
    for i in range(6): c=cap(P,T[i],T[i+1],R[i],R[i+1]); k=c if k is None else sm(k,c,.01)
    g=sm(g,k,.022)
    # baş
    h=ell(P,(0,.329,.182),(.0475,.0410,.0470)); h=sm(h,ell(Q,(.026,.309,.188),(.0265,.0245,.0300)),.018); h=sm(h,cap(P,(0,.332,.212),(0,.3165,.236),.0155,.0095),.014)
    h=sm(h,ell(Q,(.0105,.3015,.2315),(.0135,.0110,.0135)),.009); h=sm(h,ell(Q,(.019,.3435,.2110),(.0165,.0075,.0120)),.010)
    h=sx(h,-ell(Q,(.0225,.3245,.2310),(.0125,.0088,.0110)),.008)      # göz çukuru
    h=sm(h,ell(P,(0,.3130,.2435),(.0066,.0048,.0046)),.004)           # burun
    h=sx(h,-cap(Q,(0,.3075,.2475),(0,.2985,.2475),.0012,.0012),.003)   # dudak yarığı
    h=sx(h,-ell(P,(0,.2945,.2290),(.0135,.0035,.0240)),.004)           # ağız boşluğu
    e=cap(Q,(.0310,.348,.172),(.0445,.398,.160),.0225,.0035,(1,1,1.55)); ic=cap(Q,(.0315,.352,.1845),(.0440,.392,.1700),.0165,.0015,(1,1,1.3)); e=sx(e,-ic,.004); h=sm(h,e,.012)
    return sm(g,h,.026)
def cene(P): return sm(ell(P,(0,.2885,.2150),(.0140,.0070,.0215)),ell(P,(0,.2880,.2290),(.0090,.0075,.0075)),.006)
def mesh(f,lo,hi,h,tris,ad):
    ax=[np.arange(l,u,h) for l,u in zip(lo,hi)]; F=np.empty([len(a) for a in ax],np.float32)
    for i,x in enumerate(ax[0]): F[i]=f(np.stack(np.meshgrid([x],ax[1],ax[2],indexing='ij'),-1).astype(float))[0]
    v,t,_,_=marching_cubes(F,0,spacing=(h,)*3); v=v+A(lo); me=bpy.data.meshes.new(ad); me.from_pydata(v.tolist(),[],t.tolist()); o=bpy.data.objects.new(ad,me); bpy.context.scene.collection.objects.link(o); vg=o.vertex_groups.new(name='w'); q=np.where((v[:,2]>.15)&(v[:,1]>.27),.86,np.where(v[:,1]<.05,.6,.0)) if ad=='g' else np.zeros(len(v))
    for w in np.unique(q): vg.add(np.nonzero(q==w)[0].tolist(),float(w),'REPLACE')
    m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/len(t)); m.vertex_group='w'; m.invert_vertex_group=True; m.vertex_group_factor=1 if ad=='g' else 0; bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='d'); o.select_set(False)
    V=A([p.co[:] for p in o.data.vertices]); T=A([list(p.vertices) for p in o.data.polygons]); e=.0012; N=np.stack([f(V+np.eye(3)[i]*e)-f(V-np.eye(3)[i]*e) for i in range(3)],1); N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
    V-=N*f(V)[:,None].clip(-.002,.002)
    fn=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); q=(fn*N[T].mean(1)).sum(1)<0; T[q]=T[q][:,::-1]; return V,N,T
def ao(f,V,N):
    s=0; 
    for d,w in((.004,.3),(.010,.3),(.022,.25),(.045,.15)): s=s+w*np.clip(f(V+N*d)/d,0,1)
    return np.clip(.25+.75*s,0,1)
SEG=[('pel',(0,.245,-.17),(0,.25,-.06),.062),('bel',(0,.25,-.06),(0,.25,.01),.064),('gog',(0,.245,.03),(0,.25,.095),.074),('boy',(0,.27,.105),(0,.308,.150),.052),('bas',(0,.325,.175),(0,.315,.225),.050)]
T6=[RP[I['k%d'%i]] for i in range(6)]+[A((0,.276,-.478))]
SEG+=[('k%d'%i,T6[i],T6[i+1],.019) for i in range(6)]
def agir(V,cn=False):
    W=np.zeros((len(V),len(B)))
    if cn: W[:,I['cene']]=1; return W
    D=np.full((len(V),len(B)),9.)
    sg=lambda P,a,b:np.linalg.norm(P-A(a)-np.clip(((P-A(a))@(A(b)-A(a)))/((A(b)-A(a))@(A(b)-A(a))),0,1)[:,None]*(A(b)-A(a)),axis=1)
    for n,a,b,r in SEG: D[:,I[n]]=sg(V,a,b)/r
    for s,n in((1,'L'),(-1,'R')):
        yan=np.where(V[:,0]*s>-.004,1,1e3)
        for b,c,e,r in(('on0','on0','on1',.034),('on1','on1','on2',.022),('on2','on2',(s*.04,.016,.105),.021),('ar0','ar0','ar1',.040),('ar1','ar1','ar2',.022),('ar2','ar2','ar3',.016),('ar3','ar3',(s*.042,.013,-.092),.019)):
            D[:,I[b+n]]=sg(V,RP[I[c+n]],RP[I[e+n]] if isinstance(e,str) else e)/r*yan
        D[:,I['on0'+n]]+=np.clip((V[:,1]-.235)*14,0,3); D[:,I['ar0'+n]]+=np.clip((V[:,1]-.245)*14,0,3)
        ku=(V[:,1]>.358)&(V[:,0]*s>.012); D[ku]=9; D[ku,I['ku'+n]]=.1; gc=(V[:,1]>.348)&(V[:,1]<=.358)&(V[:,0]*s>.012); D[gc,I['ku'+n]]=D[gc].min(1)+.05
    m=D.min(1,keepdims=True); return np.exp(-(D-m)/.16)
def tuy(V,N):
    x,y,z=V.T; ax=np.abs(x); ba=np.clip((z-.135)/.03,0,1)*(y>.262); ku=(y>.352)&(z>.13); ba_=ba>0
    L=np.full(len(V),.0095); F=np.tile(A([0,-.35,-1.]),(len(V),1))
    bac=np.clip((.165-y)/.05,0,1)*(z>-.19); L=L*(1-bac)+.0045*bac; F=F*(1-bac[:,None])+bac[:,None]*A([0,-1,-.15]); L[(y<.035)&(z>-.2)]=.0022
    k=z<-.195; L[k]=.0135; F[k]=[0,-.15,-1]
    b=(y<.185)&(y>.13)&(z>-.1)&(z<.09)&(ax<.04); L[b]=.0125; F[b]=[0,-.8,-.5]
    gg=(z>.09)&(y<.285)&(y>.2); L[gg]=.0140; F[gg]=[0,-1,-.25]
    c=A([0,.314,.245]); yz=V-c; yz/=np.linalg.norm(yz,axis=1,keepdims=True)+1e-9; F=np.where(ba_[:,None],yz*A([1,1,1])+A([0,0,-.25]),F)
    dd=np.linalg.norm(V-c,axis=1); Lb=np.clip(.0012+(dd-.010)*.085,.0010,.0062); L=np.where(ba_,np.minimum(L,Lb),L); ya=ba_&(y<.322)&(ax>.030); L[ya]=.0095
    L[ku]=.0024; R=np.zeros(len(V)) # 0 tüy 1 burun 2 kulak içi 3 ağız 4 göz çevresi
    R[(dd<.0078)&(z>.2405)&(y>.3085)]=1; kic=(V[:,2]>.155)&(np.abs(cap(np.stack([ax,y,z],1),(.0315,.352,.1845),(.0440,.392,.1700),.0165,.0015,(1,1,1.3)))<.0025)&(y>.357); R[kic]=2; L[kic]=.0016
    R[(np.abs(y-.2945)<.0042)&(z>.205)&(ax<.0135)&(np.abs(N[:,1])>.55)]=3; L[R==3]=0; L[R==1]=0
    q=np.sqrt(((ax-.0225)/.0135)**2+((y-.3245)/.0098)**2); gz=(q<1)&(z>.205); R[gz&(R==0)]=4; L[gz]=.0004
    F-=N*(F*N).sum(1,keepdims=True); F/=np.linalg.norm(F,axis=1,keepdims=True)+1e-9; return L,F,R
H={}; Bn=b''
for ad,tri,h,ct in(('y',int(sys.argv[1]) if len(sys.argv)>1 else 8000,.0021,420),('d',2100,.0030,120)):
    V,N,T=mesh(govde,(-.085,-.006,-.500),(.085,.412,.262),h,tri,'g'); O=ao(govde,V,N); W=agir(V); L,F,R=tuy(V,N)
    v,n,t=mesh(cene,(-.03,.27,.18),(.03,.305,.25),.0011,ct,'c'); o=np.clip(ao(cene,v,n),0,1); w=agir(v,True); l=np.full(len(v),.0022); r=np.where((n[:,1]>.45),3,0); l[r==3]=0; f=np.tile(A([0,-.3,-1.]),(len(v),1))
    T=np.concatenate([T,t+len(V)]); V,N,O,W,L,F,R=[np.concatenate(q) for q in((V,v),(N,n),(O,o),(W,w),(L,l),(F,f),(R,r))]
    ix=np.argsort(-W,1)[:,:4]; w4=np.take_along_axis(W,ix,1); w4/=w4.sum(1,keepdims=True); w8=np.round(w4*255).astype(int); w8[:,0]+=255-w8.sum(1); ix=np.where(w8>0,ix,0)
    fl=T.ravel(); _,f1=np.unique(fl,return_index=True); seq=fl[np.sort(f1)]; od=np.full(len(V),-1); od[seq]=np.arange(len(seq)); T=od[T]; V,N,O,L,F,R,ix,w8=[a[seq] for a in(V,N,O,L,F,R,ix,w8)]
    lo,hi=V.min(0),V.max(0); i8=lambda a:np.round(np.clip(a,-1,1)*127).astype(np.int8); pad=lambda a:np.concatenate([a,np.zeros((len(a),1),a.dtype)],1)
    f=[np.concatenate([np.round((V-lo)/(hi-lo)*65535).astype('<u2'),np.zeros((len(V),1),'<u2')],1).tobytes(),T.astype('<u2').tobytes(),pad(i8(N)).tobytes(),pad(i8(F)).tobytes(),np.stack([np.round(O*255),np.round(np.clip(L/.016,0,1)*255),R*40,R*0],1).astype(np.uint8).tobytes(),ix.astype(np.uint8).tobytes(),w8.astype(np.uint8).tobytes()]
    f=[b+b'\0'*(-len(b)%4) for b in f]; H[ad]=dict(o=len(Bn),v=len(V),i=int(T.size),b=[len(x) for x in f],lo=lo.tolist(),sc=(hi-lo).tolist()); Bn+=b''.join(f); print(ad,len(V),len(T),{int(k):int((R==k).sum()) for k in np.unique(R)})
H['_']=[[b[0],I[b[1]] if b[1] else -1,*b[2]] for b in B]
h=json.dumps(H,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); d=gzip.compress(len(h).to_bytes(4,'little')+h+Bn,9); open('kedi.bin','wb').write(d); print(len(d)//1024,'KB')
np.savez('kedi_on.npz',V=V,N=N,T=T,R=R,L=L)
