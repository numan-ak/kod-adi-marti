# Kıyafetler: vücuttan kalıp çıkar, Blender kumaş simülasyonuyla giydir
import bpy,bmesh,numpy as np,math; from goster import *; from govde import *
from mathutils import Vector
from scipy.spatial import cKDTree
S=.1 # dm -> m
def sub(F,keep): return [f for f in F if all(keep[i] for i in f)]
def tri(F): return np.array([[f[0],f[i],f[i+1]] for f in F for i in range(1,len(f)-1)])
def compact(V,F): u,i=np.unique(np.concatenate([np.array(f) for f in F]),return_inverse=True); k=0;G=[]; 
def cmesh(name,V,F):
    u=np.unique(np.concatenate([np.array(f) for f in F])); m=-np.ones(len(V),int); m[u]=np.arange(len(u)); return mesh(name,V[u],[m[f] for f in F])
def get(o):
    me=o.data; P=np.empty(len(me.vertices)*3); me.vertices.foreach_get('co',P); P=P.reshape(-1,3); return np.stack([P[:,0],P[:,2],-P[:,1]],1),[list(p.vertices) for p in me.polygons]
def setv(o,V): o.data.vertices.foreach_set('co',B(V).ravel()); o.data.update()
def act(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
def mod(o,t,**k):
    m=o.modifiers.new(t,t); [setattr(m,a,b) for a,b in k.items()]; act(o); bpy.ops.object.modifier_apply(modifier=m.name)
def cutp(o,co,no): # düzlemle kes, normal tarafını at
    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=B(np.array(co,float)),plane_no=B(np.array(no,float)),clear_outer=True,dist=1e-4); bm.to_mesh(o.data); bm.free(); o.data.update()
def loops(o):
    bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); E=[e for e in bm.edges if e.is_boundary]; adj={}
    for e in E: a,b=[v.index for v in e.verts]; adj.setdefault(a,[]).append(b); adj.setdefault(b,[]).append(a)
    L=[];seen=set()
    for s in adj:
        if s in seen: continue
        c=[s];seen.add(s)
        while 1:
            n=[q for q in adj[c[-1]] if q not in seen]
            if not n: break
            c.append(n[0]);seen.add(n[0])
        L.append(c)
    bm.free(); return L
def extrude(o,loop,rings): # rings: her biri (n,3) yeni halka konumu
    V,F=get(o); n=len(loop); prev=loop; ed={}
    for f in F:
        for a,b in zip(f,f[1:]+f[:1]): ed[(a,b)]=1
    fl=(loop[0],loop[1]) in ed
    for R in rings:
        k=np.arange(len(V),len(V)+n); V=np.concatenate([V,R])
        for i in range(n):
            j=(i+1)%n; q=[prev[i],prev[j],int(k[j]),int(k[i])]; F.append(q[::-1] if fl else q)
        prev=[int(x) for x in k]
    me=bpy.data.meshes.new(o.name); me.from_pydata(B(V).tolist(),[],F); me.shade_smooth(); o.data=me; return list(prev)
def vnorm(V,F):
    T=tri(F); n=np.cross(V[T[:,1]]-V[T[:,0]],V[T[:,2]]-V[T[:,0]]); N=np.zeros_like(V); [np.add.at(N,T[:,i],n) for i in range(3)]; return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def collider(V,extra=()):
    F=sub(GR['body'],np.ones(len(V),bool)); o=cmesh('govde',V*S,F); [None for _ in extra]; m=o.modifiers.new('c','COLLISION'); o.collision.thickness_outer=.004; o.collision.cloth_friction=12; return o
def cloth(o,pin,frames=34,grow=.05,mass=.35,stiff=18,bend=.6,q=7,self_=False,press=0):
    g=o.vertex_groups.new(name='pin'); 
    for i,w in enumerate(pin):
        if w>0: g.add([i],float(w),'REPLACE')
    m=o.modifiers.new('k','CLOTH'); c=m.settings; c.quality=q; c.mass=mass; c.tension_stiffness=c.compression_stiffness=stiff; c.shear_stiffness=stiff*.4; c.bending_stiffness=bend; c.vertex_group_mass='pin'; c.pin_stiffness=1; c.shrink_min=-grow; c.air_damping=2; c.tension_damping=c.compression_damping=12
    if press: c.use_pressure=True; c.uniform_pressure_force=press
    m.collision_settings.distance_min=.004; m.collision_settings.collision_quality=3; m.collision_settings.use_self_collision=self_; m.collision_settings.self_distance_min=.004; m.point_cache.frame_start=1; m.point_cache.frame_end=frames; s=bpy.context.scene; s.frame_start=1; s.frame_end=frames
    for f in range(1,frames+1): s.frame_set(f)
    act(o); bpy.ops.object.modifier_apply(modifier='k'); s.frame_set(1)
def smooth(o,it,f=.5,mask=None):
    V,F=get(o); E=set(); [E.update([(min(a,b),max(a,b)) for a,b in zip(f_,f_[1:]+f_[:1])]) for f_ in F]; E=np.array(list(E)); d=np.zeros(len(V)); np.add.at(d,E[:,0],1); np.add.at(d,E[:,1],1)
    for _ in range(it):
        A=np.zeros_like(V); np.add.at(A,E[:,0],V[E[:,1]]); np.add.at(A,E[:,1],V[E[:,0]]); L=A/d[:,None]-V; V=V+L*(f if mask is None else f*mask[:,None])
    setv(o,V)
def hem(o,d=.016,which=None): # kenarı içe kıvır: kalınlık hissi
    for L in loops(o):
        V,F=get(o); 
        if len(L)<8: continue
        p=V[L]; c=p.mean(0); N=vnorm(V,F)[L]; adj=np.zeros_like(p); 
        # kumaş yönü: kenar komşularının iç tarafı
        ix={v:i for i,v in enumerate(L)}; cnt=np.zeros(len(L))
        for f in F:
            for a in f:
                if a in ix:
                    for b in f:
                        if b not in ix: adj[ix[a]]+=V[b]-V[a]; cnt[ix[a]]+=1
        t=adj/np.maximum(cnt,1)[:,None]; t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-9); extrude(o,L,[p-N*.004,p-N*.0055+t*d])
def tights(V,y0,y1,arms=True,wr=.55,name='k',infl=.10,legs=False,lev=2):
    J=joints(V); F=GR['helper-tights']; W=weights(); aw=W[:,[KEEP.index(k) for k in('lowerarm01.L','upperarm01.L','wrist.L','lowerarm01.R','upperarm01.R','wrist.R')]].sum(1); k=np.ones(len(V),bool); 
    if not arms: k&=aw<.5
    N=vnorm(V,F); f=sub(F,k); o=cmesh(name,(V+N*infl)*S,f)
    if arms:
        for s in 'LR': a,b=J[KEEP.index('lowerarm01.'+s)],J[KEEP.index('wrist.'+s)]; d=(b-a)/np.linalg.norm(b-a); cutp(o,(b+d*(wr-.55))*S,d)
    if y1 is not None: cutp(o,(0,y1*S,0),(0,1,0))
    if y0 is not None:
        if arms: # yalnız gövdeyi kes: kollar y0 altına inebilir
            bm=bmesh.new(); bm.from_mesh(o.data); xl=abs(J[KEEP.index('upperleg01.L')][0])*2.35*S; vs=[v for v in bm.verts if abs(v.co.x)<xl]; st=set(vs); es=[e for e in bm.edges if e.verts[0] in st and e.verts[1] in st]; fs=[f for f in bm.faces if all(v in st for v in f.verts)]; bmesh.ops.bisect_plane(bm,geom=vs+es+fs,plane_co=B(np.array([0,y0*S,0.])),plane_no=B(np.array([0,-1.,0])),clear_outer=True,dist=1e-4); bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS'); bm.to_mesh(o.data); bm.free(); o.data.update()
        else: cutp(o,(0,y0*S,0),(0,-1,0))
    return o
