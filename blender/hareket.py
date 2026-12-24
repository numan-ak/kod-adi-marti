# Hareketler: MakeHuman yürüyüş kaydı ve elle kurulan pozlar; kemik başına dünya dönüşü (kuaterniyon)
import numpy as np,json,base64,pickle; from govde import *
from scipy.spatial.transform import Rotation as Ro, Slerp
C=np.array([[1,0,0],[0,0,1],[0,-1,0]],float); V=body(); J=joints(V); I=KEEP.index
CH={'upperarm01':'lowerarm01','lowerarm01':'wrist','upperleg01':'lowerleg01','lowerleg01':'foot'}
def rdir(b):
    n,s=b.split('.'); 
    if n=='wrist': t=V[SK['joints'][SK['bones']['finger3-1.'+s]['head']]].mean(0)
    else: t=J[I(CH[n]+'.'+s)]
    d=t-J[I(b)]; return d/np.linalg.norm(d)
def mn(a,b): a=a/np.linalg.norm(a); b=np.array(b,float)/np.linalg.norm(b); v=np.cross(a,b); s=np.linalg.norm(v); return np.eye(3) if s<1e-8 else Ro.from_rotvec(v/s*np.arctan2(s,a@b)).as_matrix()
n,p,rest,R,T,ft=bglob(D+'animations/walks/walk1.bvh'); rest=rest@C.T; R=np.einsum('ij,fbjk,lk->fbil',C,R,C)
MP={'root':'Hips','spine03':'Spine2','spine01':'Spine3','neck01':'Neck','head':'Head'}
for s in 'LR': MP.update({f'clavicle.{s}':f'Clavicle_{s}',f'upperarm01.{s}':f'UpArm_{s}',f'lowerarm01.{s}':f'LoArm_{s}',f'wrist.{s}':f'Hand_{s}',f'upperleg01.{s}':f'UpLeg_{s}',f'lowerleg01.{s}':f'LoLeg_{s}',f'foot.{s}':f'Foot_{s}',f'toe.{s}':f'Toe_{s}'})
BC={'UpArm':'LoArm','LoArm':'Hand','UpLeg':'LoLeg','LoLeg':'Foot'}
def walk(k):
    b=MP[k]; j=n.index(b); q=b.split('_'); A=np.eye(3)
    if q[0] in BC: A=mn(rdir(k),rest[n.index(BC[q[0]]+'_'+q[1])]-rest[j])
    if q[0]=='Hand': A=mn(rdir(k),[1 if q[1]=='L' else -1,0,.0])
    return R[:,j]@A
def loopup(M,m): k=Ro.from_matrix(np.concatenate([M,M[:1]])); return Slerp(np.linspace(0,1,len(M)+1),k)(np.arange(m)/m).as_matrix()
W0=np.stack([walk(k) for k in KEEP],1)
for i in range(21): pass
walkc=np.stack([loopup(W0[:,b],42) for b in range(21)],1)
def pose(sp=(0,0,0),hd=(0,0,0),**d): # sp: gövde eğimi (derece xyz), hd: baş
    G=np.tile(np.eye(3),(21,1,1)); e=lambda a:Ro.from_euler('xyz',a,degrees=True).as_matrix(); sp=np.array(sp,float); G[I('spine03')]=e(sp*.5); G[I('spine01')]=e(sp); G[I('neck01')]=e(sp+np.array(hd)*.4); G[I('head')]=e(sp+np.array(hd))
    for s in 'LR':
        m=1 if s=='L' else -1; G[I('clavicle.'+s)]=G[I('spine01')]
        for a,b in(('ua','upperarm01'),('fa','lowerarm01'),('ha','wrist'),('ul','upperleg01'),('ll','lowerleg01')):
            t=d.get(a+s,d.get(a)); 
            if t is None: t=d['fa'+s] if a=='ha' and 'fa'+s in d else d['fa'] if a=='ha' else (.07,-1,.0) if a=='ul' else (.03,-1,-.03)
            t=np.array(t,float)*np.array([m,1,1]); X=mn(rdir(b+'.'+s),t)
            if a in('fa','ha'): # avuç içe dönsün
                tw=np.radians(d.get('tw',-55))*m*(.6 if a=='fa' else 1); X=Ro.from_rotvec(t/np.linalg.norm(t)*tw).as_matrix()@X
            G[I(b+'.'+s)]=X
        yaw=Ro.from_euler('y',12*m,degrees=True).as_matrix(); G[I('foot.'+s)]=yaw@Ro.from_euler('x',d.get('ft',0),degrees=True).as_matrix(); G[I('toe.'+s)]=G[I('foot.'+s)]
    return G
def seq(f,m): return np.stack([f(2*np.pi*i/m) for i in range(m)])
S_,C_=np.sin,np.cos
#Q0=[pose((3,6*S_(2*np.pi*i/42+PH),0),(0,-4*S_(2*np.pi*i/42+PH),0),**{f'ua{s}':(.13,-1,-.06+.36*m*S_(2*np.pi*i/42+PH)) for s,m in(('L',1),('R',-1))},**{f'fa{s}':(.02,-1,.20+.42*max(0,m*S_(2*np.pi*i/42+PH))+.25*m*S_(2*np.pi*i/42+PH)) for s,m in(('L',1),('R',-1))}) for i in range(42)] if False else None
def walkarms():
    # sağ bacak öndeyken sol kol öne: faz bacak kaydından okunur
    z=np.array([(walkc[i,I('upperleg01.R')]@(J[I('lowerleg01.R')]-J[I('upperleg01.R')]))[2]-(walkc[i,I('upperleg01.L')]@(J[I('lowerleg01.L')]-J[I('upperleg01.L')]))[2] for i in range(42)]); z=z/np.abs(z).max()
    for i in range(42):
        q=pose((3,5*z[i],0),(0,-3*z[i],0),uaL=(.12,-1,-.05+.34*z[i]),uaR=(.12,-1,-.05-.34*z[i]),faL=(.03,-1,.24+.40*z[i]),faR=(.03,-1,.24-.40*z[i]))
        for b in ['clavicle.','upperarm01.','lowerarm01.','wrist.']:
            for s in 'LR': walkc[i,I(b+s)]=q[I(b+s)]
walkarms()
idle=seq(lambda a:pose((1+.6*S_(a),2*S_(a),.8*C_(a)),(3+2*S_(a),14*S_(a),0),ua=(.20,-1,-.03+.015*S_(a)),fa=(.10,-1,.22+.02*S_(a)),ulL=(.10,-1,.05),ulR=(.12,-1,-.03)),24)
sit=seq(lambda a:pose((6+.8*S_(a),3*S_(a),0),(2+3*C_(a),12*S_(a),0),ua=(.22,-.9,.30),fa=(-.05,-.32,.95),ul=(.62,-.12,.78),ll=(-.10,-1,.06)),24)
photo=seq(lambda a:pose((-1,3*S_(a),0),(8,0,0),ua=(.18,-.72,.62),fa=(-.42,.62,.66),tw=-20),12)
phone=seq(lambda a:pose((3+.5*S_(a),0,0),(24+1.5*S_(a),-6,0),uaR=(.14,-1,.18),faR=(-.42,.18,.88),uaL=(.18,-1,-.02),faL=(.08,-1,.2),ulL=(.13,-1,.02)),12)
work=seq(lambda a:pose((9+3*S_(a),7*S_(a),0),(12,4*S_(a),0),uaL=(.20,-.93,.34+.12*S_(a)),faL=(-.12+.25*S_(a),-.20+.12*C_(a),.92),uaR=(.20,-.93,.34-.14*S_(a)),faR=(-.18-.2*S_(a),-.16-.14*C_(a),.92)),24)
fish=seq(lambda a:pose((4+.7*S_(a),5*S_(a),0),(8+2*C_(a),12*S_(a),0),uaR=(.10,-.97,.16),faR=(-.10,-.22+.03*S_(a),.95),uaL=(.16,-.97,.12),faL=(-.30,-.10+.03*S_(a),.90),ulL=(.10,-1,.10),ulR=(.13,-1,-.04)),24)
def ch(i):
    G=walkc[i].copy(); a=2*np.pi*i/42; Q=pose((13,8*S_(a),0),(-6,0,0),uaL=(.45,.55+.25*S_(a*2),.75),faL=(.10,.9,.35+.35*S_(a*2)),uaR=(.30,-.75,.45*S_(a)),faR=(-.1,-.1,.95),tw=0)
    for b in ['spine03','spine01','neck01','head']+[x+s for x in('clavicle.','upperarm01.','lowerarm01.','wrist.') for s in 'LR']: G[I(b)]=Q[I(b)]
    for s in 'LR':
        for b in('upperleg01.','lowerleg01.'): v=Ro.from_matrix(G[I(b+s)]@np.linalg.inv(G[I(b+s)]*0+mn(rdir(b+s),(0,-1,0)))).as_rotvec(); G[I(b+s)]=Ro.from_rotvec(v*1.3).as_matrix()@mn(rdir(b+s),(0,-1,0))
    return G
chase=np.stack([ch(i) for i in range(42)])
CL=dict(walk=walkc,idle=idle,sit=sit,photo=photo,phone=phone,work=work,chase=chase,fish=fish)
if __name__=='__main__':
    o=0;H={};Q=[]
    for k,a in CL.items(): H[k]=[o,len(a)]; o+=len(a); Q.append(Ro.from_matrix(a.reshape(-1,3,3)).as_quat())
    q=np.round(np.concatenate(Q)*32767).astype('<i2'); pickle.dump((H,q),open('hareket.pkl','wb')); print(H,q.nbytes)
