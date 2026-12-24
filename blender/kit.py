# Modelleme takımı: metre ölçekli kaplama, pahlı kutular, döner yüzeyler; Cycles ile köşe gölgesi pişirme
import bpy, numpy as np, math, json, gzip
LAY={n:i for i,n in enumerate('plaster stone pave asphalt roof wood metal shutter btb concrete brick fabric bitumen marble signs interior goods'.split())}
TILE=dict(plaster=4,stone=2.6,pave=3.2,asphalt=5,roof=3.2,wood=1.2,metal=2,shutter=2,btb=1.2,concrete=4,brick=1.9,fabric=2,bitumen=4,marble=3,signs=1,interior=1,goods=1)
def rgb(h):
    if not isinstance(h,str): return h
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in(0,2,4)]; return tuple(((v+.055)/1.055)**2.4 if v>.04045 else v/12.92 for v in c)
class K:
    def __init__(s): s.P=[];s.N=[];s.T=[];s.C=[];s.L=[];s.F=[];s.S=[]; s.M=[np.eye(4)]; s.r=np.random.RandomState(1); s.st('plaster')
    # dönüşüm yığını
    def push(s,x=0,y=0,z=0,ry=0,rx=0,rz=0,k=1):
        c,n=math.cos(ry),math.sin(ry); R=np.array([[c,0,n],[0,1,0],[-n,0,c]]); a,b=math.cos(rx),math.sin(rx); R=R@np.array([[1,0,0],[0,a,-b],[0,b,a]]); a,b=math.cos(rz),math.sin(rz); R=R@np.array([[a,-b,0],[b,a,0],[0,0,1]]); m=np.eye(4); m[:3,:3]=R*k; m[:3,3]=(x,y,z); s.M.append(s.M[-1]@m); return s
    def pop(s): s.M.pop(); return s
    # fx: 0 normal, 1 cam, 2 gece ışıklı, 3 pencere, 4 metal, 5 altın
    def st(s,lay,col='#ffffff',fx=0,seed=0,cell=None,tile=None): s.lay=lay; s.col=rgb(col); s.fx=fx; s.seed=seed; s.cell=cell; s.ts=tile or TILE[lay]; s.off=(0,0) if lay in('roof','pave') else tuple(s.r.rand(2)); return s
    def q(s,pts,uv=None,nrm=None):
        p=np.asarray(pts,float); n=np.cross(p[1]-p[0],p[2]-p[0]) if len(p)<4 else np.cross(p[2]-p[0],p[3]-p[1]); l=np.linalg.norm(n)
        if l<1e-10: return s
        n/=l
        if uv is None:
            if s.cell is not None: x0,y0,x1,y1=s.cell; uv=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)][:len(p)]
            else:
                a=np.abs(n)
                if a[1]>.75: uv=[(v[0]/s.ts+s.off[0],-v[2]/s.ts+s.off[1]) for v in p]
                else:
                    t=np.array([n[2],0,-n[0]]); t/=np.linalg.norm(t); b=np.cross(n,t); uv=[(v@t/s.ts+s.off[0],v@b/s.ts+s.off[1]) for v in p]
        m=s.M[-1]; R=m[:3,:3]/np.cbrt(abs(np.linalg.det(m[:3,:3]))); pw=p@m[:3,:3].T+m[:3,3]; nn=(np.asarray(nrm,float) if nrm is not None else np.repeat(n[None],len(p),0))@R.T
        idx=[0,1,2,0,2,3] if len(p)==4 else [i for k in range(1,len(p)-1) for i in(0,k,k+1)]
        for i in range(0,len(idx),3):
            t=idx[i:i+3]; s.P.append(pw[t]); s.N.append(nn[t]); s.T.append([uv[j] for j in t]); s.C.append(s.col); s.L.append(LAY[s.lay]); s.F.append(s.fx); s.S.append(s.seed)
        return s
    def box(s,x,y,z,w,h,d,b=0,skip=''): # merkez x,z; taban y. b: pah
        X0,X1,Y0,Y1,Z0,Z1=x-w/2,x+w/2,y,y+h,z-d/2,z+d/2
        if b<=0:
            F={'f':[(X0,Y0,Z1),(X1,Y0,Z1),(X1,Y1,Z1),(X0,Y1,Z1)],'b':[(X1,Y0,Z0),(X0,Y0,Z0),(X0,Y1,Z0),(X1,Y1,Z0)],'r':[(X1,Y0,Z1),(X1,Y0,Z0),(X1,Y1,Z0),(X1,Y1,Z1)],'l':[(X0,Y0,Z0),(X0,Y0,Z1),(X0,Y1,Z1),(X0,Y1,Z0)],'t':[(X0,Y1,Z1),(X1,Y1,Z1),(X1,Y1,Z0),(X0,Y1,Z0)],'u':[(X0,Y0,Z0),(X1,Y0,Z0),(X1,Y0,Z1),(X0,Y0,Z1)]}
            for k,p in F.items():
                if k not in skip: s.q(p)
            return s
        b=min(b,w*.45,h*.45,d*.45); c=np.array([x,y+h/2,z]); H=np.array([w,h,d])/2; ax=np.eye(3)
        for i in range(3):
            j,k=(i+1)%3,(i+2)%3
            for g in(1,-1):
                f=[c+ax[i]*g*H[i]+ax[j]*sj*(H[j]-b)+ax[k]*sk*(H[k]-b) for sj,sk in((-1,-1),(1,-1),(1,1),(-1,1))]; name={(0,1):'r',(0,-1):'l',(1,1):'t',(1,-1):'u',(2,1):'f',(2,-1):'b'}[(i,g)]
                if name not in skip: s.q(f if g>0 else f[::-1])
            for sj in(1,-1):
                for sk in(1,-1): # pah şeridi, yumuşak normal
                    A=c+ax[j]*sj*H[j]+ax[k]*sk*(H[k]-b); B=c+ax[j]*sj*(H[j]-b)+ax[k]*sk*H[k]; e=ax[i]*(H[i]-b); p=[A-e,A+e,B+e,B-e]; n=[ax[j]*sj]*2+[ax[k]*sk]*2
                    if sj*sk<0: p=p[::-1]; n=n[::-1]
                    nm=np.cross(p[2]-p[0],p[3]-p[1])
                    if nm@(ax[j]*sj+ax[k]*sk)<0: p=p[::-1]; n=n[::-1]
                    s.q(p,None,n)
        return s
    def lathe(s,x,y,z,prof,seg=16,a0=0,a1=2*math.pi,flat=False,uvr=None):
        pr=np.array(prof,float); d=np.diff(pr,axis=0); fn=np.stack([d[:,1],-d[:,0]],1); fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9); A=np.linspace(a0,a1,seg+1); cum=np.concatenate([[0],np.cumsum(np.linalg.norm(d,axis=1))]); rm=pr[:,0].max(); full=a1-a0
        nu=max(1,round(rm*full/s.ts)) if s.cell is None else 1
        for i in range(len(pr)-1):
            if np.linalg.norm(d[i])<1e-9: continue
            def vn(k,o): 
                if 0<=o<len(fn) and fn[i]@fn[o]>.7: v=fn[i]+fn[o]; return v/np.linalg.norm(v)
                return fn[i]
            n0,n1=vn(i,i-1),vn(i+1,i+1)
            for j in range(seg):
                S0,C0,S1,C1=math.sin(A[j]),math.cos(A[j]),math.sin(A[j+1]),math.cos(A[j+1]); (r0,y0),(r1,y1)=pr[i],pr[i+1]
                p=[(x+S0*r0,y+y0,z+C0*r0),(x+S1*r0,y+y0,z+C1*r0),(x+S1*r1,y+y1,z+C1*r1),(x+S0*r1,y+y1,z+C0*r1)]; n=[(S0*n0[0],n0[1],C0*n0[0]),(S1*n0[0],n0[1],C1*n0[0]),(S1*n1[0],n1[1],C1*n1[0]),(S0*n1[0],n1[1],C0*n1[0])]
                if s.cell is None: uv=[(nu*j/seg,cum[i]/s.ts),(nu*(j+1)/seg,cum[i]/s.ts),(nu*(j+1)/seg,cum[i+1]/s.ts),(nu*j/seg,cum[i+1]/s.ts)]
                else: a,b,c,e=s.cell; f=lambda u,v:(a+(c-a)*u,b+(e-b)*v); uv=[f(j/seg,cum[i]/cum[-1]),f((j+1)/seg,cum[i]/cum[-1]),f((j+1)/seg,cum[i+1]/cum[-1]),f(j/seg,cum[i+1]/cum[-1])]
                if r0<1e-6: s.q([p[0],p[2],p[3]],[uv[0],uv[2],uv[3]],[n[0],n[2],n[3]])
                elif r1<1e-6: s.q(p[:3],uv[:3],n[:3])
                else: s.q(p,uv,n)
        return s
    def tube(s,pts,r,seg=6,caps=False):
        P=np.array(pts,float); n=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); up=np.array([0,1,0.]) if abs(T[0][1])<.9 else np.array([1.,0,0]); u=np.cross(up,T[0]); u/=np.linalg.norm(u); rings=[]; L=0
        for i in range(n):
            u=u-T[i]*(u@T[i]); u/=np.linalg.norm(u); w=np.cross(T[i],u); rr=r[i] if hasattr(r,'__len__') else r; rings.append([(P[i]+(u*math.cos(a)+w*math.sin(a))*rr,u*math.cos(a)+w*math.sin(a)) for a in np.linspace(0,2*math.pi,seg+1)])
        for i in range(n-1):
            l=np.linalg.norm(P[i+1]-P[i])
            for j in range(seg): a,b,c,d=rings[i][j],rings[i][j+1],rings[i+1][j+1],rings[i+1][j]; s.q([a[0],b[0],c[0],d[0]],None if s.cell else [(j/seg*.3,L/s.ts),((j+1)/seg*.3,L/s.ts),((j+1)/seg*.3,(L+l)/s.ts),(j/seg*.3,(L+l)/s.ts)],[a[1],b[1],c[1],d[1]])
            L+=l
        return s
    def rod(s,a,b,r,seg=6): return s.tube([a,b],r,seg)
    def wire(s,a,b,sag,r=.012,n=8): 
        a,b=np.array(a,float),np.array(b,float); return s.tube([a+(b-a)*t-np.array([0,sag*4*t*(1-t),0]) for t in np.linspace(0,1,n)],r,3)
    def extr(s,prof,x0,x1): # (z,y) kesitini x boyunca uzat
        pr=np.array(prof,float); L=0
        for i in range(len(pr)-1):
            (z0,y0),(z1,y1)=pr[i],pr[i+1]; s.q([(x0,y0,z0),(x1,y0,z0),(x1,y1,z1),(x0,y1,z1)])
        for x,g in((x0,-1),(x1,1)): f=[(x,y,z) for z,y in pr]; s.q(f if g<0 else f[::-1]) if len(f)>2 else 0
        return s
    def arrays(s): 
        P=np.array(s.P).reshape(-1,3); N=np.array(s.N).reshape(-1,3); T=np.array(s.T,float).reshape(-1,2); r=lambda a:np.repeat(np.array(a),3,0); return P,N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9),T,r(s.C),r(s.L),r(s.F),r(s.S)
def obj(name,k,shrink=False):
    P,N,T,C,L,F,S=k.arrays()
    if shrink: # köşe örnekleri komşu yüzeyin içinde kalmasın
        q=P.reshape(-1,3,3); m=q.mean(1,keepdims=True); d=m-q; l=np.linalg.norm(d,axis=2,keepdims=True); P=(q+d*np.minimum(.22,.10/np.maximum(l,1e-6))).reshape(-1,3)+N*.006
    me=bpy.data.meshes.new(name); n=len(P); me.vertices.add(n); me.vertices.foreach_set('co',np.stack([P[:,0],-P[:,2],P[:,1]],1).ravel()); me.loops.add(n); me.loops.foreach_set('vertex_index',np.arange(n)); me.polygons.add(n//3); me.polygons.foreach_set('loop_start',np.arange(0,n,3)); me.update(); 
    uv=me.uv_layers.new(name='UV'); uv.data.foreach_set('uv',T.ravel()); a=me.attributes.new('katman','INT','FACE'); a.data.foreach_set('value',L[::3].astype(int)); c=me.color_attributes.new('Renk','FLOAT_COLOR','CORNER'); c.data.foreach_set('color',np.concatenate([C,np.ones((n,1))],1).ravel().astype(np.float32)); ao=me.color_attributes.new('AO','BYTE_COLOR','CORNER'); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); return o
def bake(o,samples=48,dist=5.,others=()):
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=samples; s.cycles.use_denoising=False; s.world=s.world or bpy.data.worlds.new('w'); s.world.light_settings.distance=dist
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o; m=o.data.color_attributes; m.active_color_index=[a.name for a in m].index('AO')
    if not o.data.materials: o.data.materials.append(bpy.data.materials.get('pis') or bpy.data.materials.new('pis'))
    bpy.ops.object.bake(type='AO',target='VERTEX_COLORS'); n=len(o.data.loops); a=np.empty(n*4,np.float32); o.data.color_attributes['AO'].data.foreach_get('color',a); return a.reshape(-1,4)[:,0]
def pack(parts,path): # parts: {ad:(K,ao)}; 16 bit konum, tekilleştirilmiş, gzip
    H={};B=b''
    for name,(k,ao) in parts.items():
        P,N,T,C,L,F,S=k.arrays(); ao=np.ones(len(P)) if ao is None else ao; lo,hi=P.min(0),P.max(0); sc=np.maximum(hi-lo,1e-6); p=np.round((P-lo)/sc*65535).astype(np.uint16); n=np.round(N*127).astype(np.int8)
        tb=np.floor(T.reshape(-1,3,2).min(1)).repeat(3,0); t=np.where((L[:,None]>=14),T,T-tb); t=np.round(t*2048).clip(0,65535).astype(np.uint16); c=np.round(np.sqrt(np.clip(C,0,1))*255).astype(np.uint8); a=np.round(np.clip(ao,0,1)*255).astype(np.uint8)
        # köşe gölgesini aynı noktalarda ortala
        rec=np.zeros(len(P),dtype=[('p','<u2',3),('n','i1',3),('l','u1'),('t','<u2',2),('c','u1',3),('f','u1'),('s','u1')]); rec['p']=p;rec['n']=n;rec['l']=L;rec['t']=t;rec['c']=c;rec['f']=F;rec['s']=S
        u,inv=np.unique(rec,return_inverse=True); inv=inv.ravel(); aa=np.bincount(inv,weights=a)/np.bincount(inv); nv=len(u); 
        g=inv.reshape(-1,3); g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2])]; # yerel sıralama
        order=np.full(nv,-1); fl=g.ravel(); _,first=np.unique(fl,return_index=True); seq=fl[np.sort(first)]; order[seq]=np.arange(len(seq)); u=u[seq]; aa=aa[seq]; g=order[g]; nv=len(u)
        f=[u['p'].astype('<u2').tobytes(),g.astype('<u4').ravel().tobytes(),u['t'].astype('<u2').tobytes(),u['n'].tobytes(),np.concatenate([u['c'],aa.round().astype(np.uint8)[:,None]],1).tobytes(),np.stack([u['l'],u['f'],u['s'],u['s']*0],1).tobytes()]
        for i,b in enumerate(f): f[i]=b+b'\0'*(-len(b)%4)
        H[name]=dict(o=len(B),v=nv,i=int(g.size),b=[len(x) for x in f],lo=lo.tolist(),sc=sc.tolist()); B+=b''.join(f); print(name,'kose',nv,'ucgen',g.size//3)
    h=json.dumps(H).encode(); h+=b' '*(-len(h)%4); d=gzip.compress(len(h).to_bytes(4,'little')+h+B,9); open(path,'wb').write(d); print(path,len(d)//1024,'KB')
