# İnsanlar ve güvercinler: yumuşak birleşimli hacim (SDF), Blender ile sadeleştirme ve köşe gölgesi
import bpy, sys, math, numpy as np, pickle
sys.path.insert(0,'.'); from kit import *; from skimage.measure import marching_cubes
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.data.materials.new('pis')
def cap(P,a,b,r0,r1,sq=(1,1,1)):
    a,b,q=np.array(a,float),np.array(b,float),1/np.array(sq,float); p=(P-a)*q; d=(b-a)*q; t=np.clip((p@d)/max(d@d,1e-9),0,1); return np.linalg.norm(p-t[...,None]*d,axis=-1)-(r0+(r1-r0)*t)
def ell(P,c,r): r=np.array(r,float); p=(P-np.array(c,float)); k=np.linalg.norm(p/r,axis=-1); g=np.linalg.norm(p/r**2,axis=-1); return k*(k-1)/np.maximum(g,1e-6)
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def cut(P,y0,f,*a): return np.maximum(f(P,*a),y0-P[...,1]) # etek ucu düz kesilir
def fold(P,am=.0045): # kumaş kırışığı
    x,y,z=P[...,0],P[...,1],P[...,2]; return am*(np.sin(y*46+np.sin(x*21+z*17)*2.2)*np.sin(x*30+z*26+y*9)+.6*np.sin(y*95+x*40))
def field(P,G): # G: {grup:(k,[(fn,args)],bölge)}
    out=[]
    for k,prims,reg,*_ in G:
        d=None
        for f,*a in prims: e=f(P,*a); d=e if d is None else smin(d,e,k)
        out.append(d+(fold(P) if reg==2 else fold(P,.003) if reg==3 else 0))
    return np.stack(out)
class Arr:
    def __init__(s,*a): s.a=a
    def arrays(s): return s.a
def build(G,lo,hi,h,tris,colf,limbf,name,perv=False):
    lo,hi=np.array(lo),np.array(hi); ax=[np.arange(l,u,h) for l,u in zip(lo,hi)]; g=np.stack(np.meshgrid(*ax,indexing='ij'),-1); vs,fs,off,pid=[],[],0,[]; Fl=field(g,G); pt=np.array([x[3] if len(x)>3 else 0 for x in G])
    for p_ in np.unique(pt): v_,f_,_,_=marching_cubes(Fl[pt==p_].min(0),0,spacing=(h,)*3); vs.append(v_+lo); fs.append(f_+off); off+=len(v_)
    v=np.concatenate(vs); f=np.concatenate(fs)
    me=bpy.data.meshes.new(name); me.from_pydata([(p[0],-p[2],p[1]) for p in v],[],[tuple(int(i) for i in t) for t in f]); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o); m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,tris/len(f)); bpy.context.view_layer.objects.active=o; o.select_set(True); bpy.ops.object.modifier_apply(modifier='d')
    me=o.data; V=np.array([(p.co[0],p.co[2],-p.co[1]) for p in me.vertices]); F=np.array([list(p.vertices) for p in me.polygons]); e=.004; GI=np.abs(field(V,G)).argmin(0); IX=np.arange(len(V)); Gn=np.stack([(field(V+np.eye(3)[i]*e,G)[GI,IX]-field(V-np.eye(3)[i]*e,G)[GI,IX]) for i in range(3)],1); Gn/=np.maximum(np.linalg.norm(Gn,axis=1,keepdims=True),1e-9)
    c=V[F].mean(1); fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]); 
    if (fn*Gn[F].mean(1)).sum(1).mean()<0: F=F[:,::-1]
    FV=field(V,G); gi=np.abs(FV).argmin(0); reg=np.array([x[2] for x in G])[gi]; plim=pt[gi]; me.color_attributes.new('AO','BYTE_COLOR','CORNER'); me.shade_smooth(); ao=bake(o,64,.5)**.8; ao=np.bincount([l.vertex_index for l in me.loops],weights=ao,minlength=len(V))/np.maximum(np.bincount([l.vertex_index for l in me.loops],minlength=len(V)),1); o.hide_render=True
    i=F.ravel(); cn=V[F].mean(1); fr=np.array([x[2] for x in G])[np.abs(field(cn,G)).argmin(0)]; C,fx=colf(cn,fr,Gn[F[:,0]]) if not perv else colf(V,reg,Gn); C=C.repeat(3,0) if not perv else C[i]; fx=fx.repeat(3) if not perv else fx[i]; S=limbf(V,reg,plim); print(name,len(V),len(F),flush=True)
    return Arr(V[i],Gn[i],np.stack([np.arctan2(V[i,0],V[i,2]+.0001)*.25+1,V[i,1]*.9],1),C,np.full(len(i),LAY['fabric']),fx,S[i]),ao[i]
SK,HA,TO,BO,SH,AC=0,1,2,3,4,5 # ten, saç, üst, alt, ayakkabı, aksesuar
def person(kind,tris=3400,h_=.0105):
    fem=kind in(1,4); L=lambda s:[(cap,(s*.085,.93,0),(s*.092,.50,.012),.088 if not fem else .084,.062),(cap,(s*.092,.50,.012),(s*.095,.10,-.01),.064,.052)]; G=[]
    if kind==1: G.append((.03,[(cut,.36,cap,(0,1.0,0),(0,.30,.0),.140,.205,(1,1,.80))],TO)) # uzun manto
    G+= [(.02,L(-1),BO,1),(.02,L(1),BO,2)]
    G+= [(.015,[(cap,(s*.095,.045,-.055),(s*.108,.036,.125),.045,.040),(cap,(s*.095,.03,-.06),(s*.106,.026,.13),.044,.038)],SH,1 if s<0 else 2) for s in(-1,1)]
    w=.92 if fem else 1; belly=.03 if kind==2 else 0
    G.append((.055,[(ell,(0,1.0,.0),(.158*(1.06 if fem else 1),.135,.118+belly)),(ell,(0,1.13,.005+belly*.5),(.152*w,.17,.115+belly)),(ell,(0,1.30,.0),(.178*w,.175,.122)),(cap,(-.155*w,1.415,-.008),(.155*w,1.415,-.008),.06,.06)],TO))
    if kind!=1: G.append((.02,[(cut,.835 if kind in(0,2) else .90,cap,(0,1.05,.0),(0,.80,.0),.146+belly*.4,.158+belly*.4,(1.14,1,.88))],TO))
    G.append((.012,[(cap,(0,1.455,-.012),(0,1.50,-.004),.072,.062)],TO if kind!=3 else AC))
    for s in(-1,1): G.append((.03,[(cap,(s*.195*w,1.40,-.008),(s*.238*w,1.13,-.02),.060,.049),(cap,(s*.238*w,1.13,-.02),(s*.232*w,.905,.055),.050,.041)],TO,3 if s<0 else 4)); G.append((.015,[(ell,(s*.229*w,.845,.075),(.024,.052,.040)),(cap,(s*.216*w,.86,.10),(s*.205*w,.82,.115),.012,.010)],SK,3 if s<0 else 4))
    G.append((.02,[(cap,(0,1.46,-.005),(0,1.57,.005),.052,.050),(ell,(0,1.668,.002),(.073,.098,.090)),(ell,(-.040,1.632,.055),(.022,.022,.022)),(ell,(.040,1.632,.055),(.022,.022,.022)),(ell,(0,1.61,.030),(.054,.052,.062)),(cap,(0,1.670,.090),(0,1.642,.106),.007,.012),(ell,(-.076,1.645,-.004),(.010,.030,.020)),(ell,(.076,1.645,-.004),(.010,.030,.020)),(cap,(-.032,1.688,.084),(.032,1.688,.084),.011,.011)],SK))
    if kind==1: G.append((.02,[(ell,(0,1.675,-.012),(.088,.108,.100)),(cap,(0,1.58,-.02),(0,1.45,-.01),.074,.105)],AC)) # başörtüsü
    elif kind==2: G.append((.012,[(ell,(0,1.735,-.006),(.092,.046,.108)),(cap,(0,1.722,.06),(0,1.712,.125),.040,.034,(1.5,.45,1))],AC)) # kasket
    elif kind==4: G.append((.02,[(ell,(0,1.690,-.018),(.086,.096,.098)),(cap,(0,1.68,-.06),(0,1.47,-.085),.070,.050,(1.1,1,.8))],HA))
    else: G.append((.015,[(ell,(0,1.702,-.014),(.081,.082,.094)),(ell,(0,1.655,-.040),(.079,.075,.066))],HA))
    if kind==3: G.append((.03,[(ell,(0,1.24,-.175),(.135,.195,.075)),(ell,(0,1.14,-.235),(.10,.09,.035))],AC)); [G.append((.01,[(cap,(s*.115,1.44,.03),(s*.125,1.18,.105),.020,.018)],AC)) for s in(-1,1)] # sırt çantası
    if kind==4: G.append((.015,[(ell,(.262,.92,.0),(.045,.10,.13))],AC)); G.append((.008,[(cap,(.255,1.0,.0),(-.12,1.44,.04),.012,.012)],AC))
    hair={0:'#221a15',2:'#8b8781',3:'#2e2018',4:'#4a2d1b',1:'#222'+'222'}[kind]; acc={1:'#b7a58c',2:'#3e4146',3:'#26303a',0:'#333333',4:'#6b3f2a'}[kind]; skin={0:'#c9956f',1:'#d8a883',2:'#bd8866',3:'#cf9c77',4:'#dbab86'}[kind]
    def colf(V,r,N):
        C=np.ones((len(V),3))*.8; 
        for q,h in((SK,skin),(HA,hair),(SH,['#1d1a18','#2a2320','#3a2a20','#d9d6cf','#54392a'][kind]),(AC,acc)): C[r==q]=rgb(h)
        X,Y,Z=V.T; f=(r==SK)&(Y>1.5)
        return C,np.where(r==TO,10,np.where(r==BO,11,np.where(f,12+kind,0)))
    def limb(V,r,pl):
        l=pl.copy()
        if kind==1: l[(r==TO)&(V[:,1]<.93)&(l==0)]=5
        return l
    return build(G,(-.36,-.01,-.32),(.36,1.82,.30),h_,tris,colf,limb,'insan%d'%kind)
def pigeon(fly):
    G=[(.02,[(ell,(0,.115,.0),(.047,.050,.090)),(ell,(0,.125,.045),(.044,.050,.055)),(cap,(0,.150,.068),(0,.205,.088),.030,.021)],0),(.008,[(ell,(0,.222,.094),(.0195,.020,.024))],1),(.004,[(cap,(0,.219,.113),(0,.213,.131),.0045,.0022)],2),(.01,[(cap,(0,.100,-.085),(0,.080,-.175),.024,.020,(1.5,.42,1))],3)]
    if not fly:
        for s in(-1,1): G.append((.01,[(ell,(s*.036,.128,-.018),(.017,.036,.088)),(cap,(s*.026,.115,-.07),(s*.012,.095,-.150),.016,.007,(.7,1,1))],4)); G.append((.003,[(cap,(s*.018,.075,.005),(s*.020,.008,.010),.006,.0042),(cap,(s*.020,.005,.0),(s*.022,.004,.032),.0045,.003)],5))
    else:
        for s in(-1,1): G.append((.012,[(cap,(s*.04,.135,.03),(s*.15,.140,.035),.050,.048,(1,.16,1)),(cap,(s*.15,.140,.035),(s*.30,.138,-.035),.048,.020,(1,.14,1))],4))
    def colf(V,r,N):
        X,Y,Z=V.T; C=np.zeros((len(V),3)); g=np.array(rgb('#8b939c')); C[:]=g; C[r==1]=rgb('#5b646e'); C[r==2]=rgb('#2a2624'); C[r==3]=np.where((Z[r==3]<-.15)[:,None],np.array(rgb('#2c3036')),g*.9); C[r==4]=rgb('#a9b0b6'); C[r==5]=rgb('#b5503f'); nk=(r==0)&(Y>.15); C[nk]=np.where((np.sin(V[nk,0]*90+V[nk,1]*60)>0)[:,None],np.array(rgb('#3f6b5a')),np.array(rgb('#6a4a72'))); 
        wb=(r==4)&((np.abs(Z+.045)<.008)|(np.abs(Z+.085)<.008)) if not fly else (r==4)&((np.abs(X)>.24)|(Z<-.03)&(np.abs(X)>.05)); C[wb]=rgb('#33383e'); ey=(r==1)&(np.abs(Y-.226)<.0045)&(np.abs(Z-.102)<.0045); C[ey]=rgb('#d9612a'); return C,np.zeros(len(V))
    def limb(V,r,pl): return np.where(r==4,np.clip(np.abs(V[:,0])/.32*200,0,250),0) if fly else np.where((r==1)|(r==2)|((r==0)&(V[:,1]>.17)),1,np.where(r==5,2,0))
    return build(G,(-.36 if fly else -.08,-.005,-.21),(.36 if fly else .08,.26,.15),.0052,520 if not fly else 600,colf,limb,'guvercin%d'%fly,True)
if __name__=='__main__':
    parts={}
    for i in range(5): parts['insan%d'%i]=person(i)
    for i in range(5): parts['uzak%d'%i]=person(i,620,.016)
    for f in(0,1): parts['guvercin%d'%f]=pigeon(f)
    pack(parts,'life.bin'); bpy.ops.wm.save_as_mainfile(filepath='canlilar.blend',compress=True)
    # önizleme
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.samples=24; s.render.resolution_x=1200; s.render.resolution_y=560; pal=[('#2b3a52','#3a3f48'),('#6b5a4a','#2a2a2c'),('#6d6a55','#4a4640'),('#b0432f','#3b5270'),('#d9d2c2','#2c3440')]
    for i,(n,(a,ao)) in enumerate((q for q in parts.items() if q[0][0]!='u')):
        P,N,T,C,L,F,S=a.arrays(); C=C.copy()
        if i<5: C[F==10]=rgb(pal[i][0]); C[F==11]=rgb(pal[i][1])
        z=P*(1 if i<5 else 3.2)+np.array([(i-2.6)*.62 if i<5 else 1.75+(i-5)*.6+(i==6)*.35,0 if i<5 else .1+(i==6)*.7,0]); me=bpy.data.meshes.new('p'); me.from_pydata([(p[0],-p[2],p[1]) for p in z],[],[(j,j+1,j+2) for j in range(0,len(z),3)]); c=me.color_attributes.new('R','FLOAT_COLOR','CORNER'); c.data.foreach_set('color',np.concatenate([C,np.ones((len(C),1))],1).ravel().astype(np.float32)); me.normals_split_custom_set([(q[0],-q[2],q[1]) for q in N]); m=bpy.data.materials.new('r'); m.use_nodes=True; at=m.node_tree.nodes.new('ShaderNodeVertexColor'); at.layer_name='R'; m.node_tree.links.new(at.outputs[0],m.node_tree.nodes['Principled BSDF'].inputs[0]); me.materials.append(m); o=bpy.data.objects.new('p',me); s.collection.objects.link(o)
    bpy.ops.object.camera_add(location=(.1,-5.2,1.15),rotation=(1.53,0,0)); s.camera=bpy.context.object; s.camera.data.lens=42; bpy.ops.object.light_add(type='SUN',rotation=(.8,.4,.3)); bpy.context.object.data.energy=3; s.world=bpy.data.worlds.new('w2'); s.world.use_nodes=True; s.world.node_tree.nodes['Background'].inputs[0].default_value=(.6,.7,.85,1); s.render.filepath='onizleme.png'; bpy.ops.render.render(write_still=True)
