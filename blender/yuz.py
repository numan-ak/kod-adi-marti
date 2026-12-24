# Yüz ve saç dokuları: taban gövdenin 3B konumundan UV uzayına boyanır (bütün kişilerde aynı UV)
import numpy as np; from govde import *; from PIL import Image
from scipy.ndimage import gaussian_filter as gf, binary_dilation, distance_transform_edt as edt
N=1024; X0,X1,Y0,Y1=.635,1.,.145,.825; EYE=(.004,.004,.125)
def uvtab():
    vt=[];C={};g=None
    for l in open(D+'3dobjs/base.obj'):
        if l[:3]=='vt ': vt.append(list(map(float,l.split()[1:3])))
        elif l[0]=='g': g=l.split()[1]
        elif l[:2]=='f ' and (g=='body' or g.endswith('-eye')): C.setdefault(g,[]).append([tuple(int(q)-1 for q in x.split('/')[:2]) for x in l.split()[1:]])
    return np.array(vt),C
VT,FC=uvtab()
def fuv(uv): return np.stack([(uv[...,0]-X0)/(X1-X0),(uv[...,1]-Y0)/(Y1-Y0)],-1)
def raster():
    V=body(); P=np.zeros((N,N,3)); M=np.zeros((N,N),bool)
    for f in FC['body']:
        u=fuv(VT[[b for _,b in f]])*N; p=V[[a for a,_ in f]]
        if u.min()<-2 or u.max()>N+2: continue
        for t in((0,1,2),(0,2,3)):
            a=u[list(t)]; q=p[list(t)]; lo=np.floor(a.min(0)).astype(int).clip(0,N-1); hi=np.ceil(a.max(0)).astype(int).clip(0,N-1); xs,ys=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1)); d=(a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1])
            if abs(d)<1e-9: continue
            w0=((a[1,1]-a[2,1])*(xs+.5-a[2,0])+(a[2,0]-a[1,0])*(ys+.5-a[2,1]))/d; w1=((a[2,1]-a[0,1])*(xs+.5-a[2,0])+(a[0,0]-a[2,0])*(ys+.5-a[2,1]))/d; w2=1-w0-w1; k=(w0>-.02)&(w1>-.02)&(w2>-.02); P[ys[k],xs[k]]=w0[k,None]*q[0]+w1[k,None]*q[1]+w2[k,None]*q[2]; M[ys[k],xs[k]]=1
    i=edt(~M,return_distances=False,return_indices=True); return P[i[0],i[1]],M
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def masks(P):
    x,y,z=P[...,0],P[...,1],P[...,2]; ax=np.abs(x); fr=ss(.7,1.0,z)
    t=np.clip((ax-.10)/.42,0,1); yc=8.315+.075*np.sin(t*2.2)-.06*t**3; th=.040*(1-t)**.6+.012; br=ss(1.25,.55,np.abs(y-yc)/th)*ss(.07,.13,ax)*ss(.54,.46,ax)*fr
    up=7.515+.052*(1-(ax/.25)**2)+.012*np.exp(-((ax-.06)/.04)**2)-.012*np.exp(-(ax/.025)**2); lo=7.505-.092*np.sqrt(np.clip(1-(ax/.23)**2,0,1)); li=ss(-.012,.012,up-y)*ss(-.012,.012,y-lo)*ss(.27,.235,ax)*ss(.9,1.05,z)
    jaw=7.62+.40*ss(.30,.62,ax); be=ss(.05,-.06,y-jaw)*ss(6.95,7.12,y+.25*(z<.6))*ss(-.05,.25,z)*(1-ss(-.015,.01,np.minimum(up-y,y-lo))*(ax<.26)); mu=ss(7.72,7.68,y)*ss(7.54,7.56,y+.10*ax*0)*ss(.36,.27,ax)*fr; be=np.maximum(be,mu); be*=1-.75*ss(.05,.02,np.abs(y-7.40))*ss(.20,.10,np.abs(ax-.17))*fr*0
    lid=np.exp(-(((ax-.30)/.17)**2+((y-8.19)/.075)**2)**2)*fr; und=np.exp(-(((ax-.28)/.15)**2+((y-8.07)/.055)**2))*fr; ck=np.exp(-(((ax-.40)/.19)**2+((y-7.86)/.17)**2))*fr; no=np.exp(-((x/.10)**2+((y-7.86)/.10)**2))*ss(1.35,1.5,z); lash=ss(.03,.0,np.abs(np.sqrt(((ax-.30)/.145)**2+((y-8.195)/.055)**2)-1)*.055)*ss(8.17,8.21,y)*fr; ear=ss(.68,.75,ax)*(y>7.6)
    return dict(br=br,li=li,be=be,mu=mu,lid=lid,und=und,ck=ck,no=no,lash=lash,ear=ear)
def make():
    r=np.random.RandomState(3); P,M=raster(); m=masks(P); n=lambda s:(lambda q:q/q.std())(gf(r.randn(N,N),s)); strand=n((5,1.0))*.6+n((1.0,4))*.4; fine=n(.8); mott=n(14)*.5+n(5)*.5; eye=Image.open(D+'eyes/materials/brown_eye.png').convert('RGB')
    P=P; gx=lambda h,k:(np.roll(h,1,1)-np.roll(h,-1,1))*k
    for nm in('ten','sakal'):
        A=np.ones((N,N,3))*.80; A*=1+.022*mott[...,None]+.018*fine[...,None]; red=np.array([1.05,.86,.84]); A*=1-(1-red)*(.75*m['ck']+.9*m['no']+.8*m['ear']+.25)[...,None]; A*=1-.20*(m['und'])[...,None]*np.array([.8,1,.9]); A*=1-.22*m['lid'][...,None]
        lc=np.array([.80,.47,.45])*.80; A=A*(1-m['li'][...,None]*.72)+lc*m['li'][...,None]*.72*(1+.08*strand[...,None]); h=.35*fine+.5*mott
        hb=m['br']*ss(-.5,.7,strand+m['br']*1.1); 
        if nm=='sakal': bb=gf(m['be'],9)*(m['li']<.3); d=bb*np.clip(.46+.13*strand+.07*fine,0,1); A=A*(1-d[...,None]*.78)+np.array([.13,.105,.09])*d[...,None]*.78; h=h+bb*strand*1.4
        X_,Y_,Z_=P[...,0],P[...,1],P[...,2]; ln=np.interp(Z_,[-1,-.5,-.1,.15,.40,.62,.85,1.05,1.3],[7.50,7.52,7.62,7.95,8.20,8.30,8.52,8.72,8.76]); er=(np.abs(X_)>.70)&(Y_<8.36)&(Y_>7.6)&(Z_>-.25)&(Z_<.62); sc=gf(ss(-.10,.10,Y_-ln+.13*ss(.25,-.1,Z_)+.02*strand)*(~er),2.5); A=A*(1-sc[...,None]*.86)+np.array([.085,.065,.055])*sc[...,None]*.86
        A=A*(1-hb[...,None]*.88)+np.array([.075,.05,.04])*hb[...,None]*.88; A*=1-.72*m['lash'][...,None]; h=h+hb*strand*2+m['li']*strand*1.2
        k=.055; nx=np.clip((np.roll(h,1,1)-np.roll(h,-1,1))*k,-.6,.6); ny=np.clip((np.roll(h,1,0)-np.roll(h,-1,0))*k,-.6,.6); R=.56-.12*m['no']-.14*m['li']+.03*fine+.2*(m['be'] if nm=='sakal' else 0)
        Bm=np.stack([nx*.5+.5,ny*.5+.5,R],-1); e=int(N*EYE[2]); s=int(N*EYE[0]); q=np.asarray(eye.resize((e,e),3))[::-1]/255.; A[s:s+e,s:s+e]=(q**1.0)*.92; Bm[s:s+e,s:s+e]=(.5,.5,.10)
        sv(nm,A,Bm)
    # saç teli
    q=np.random.RandomState(9); w=lambda a:np.fft.ifft2(np.fft.fft2(q.randn(N,N))*np.fft.fft2(np.fft.ifftshift(np.exp(-((np.arange(N)-N/2)**2)[None]/(2*a[1]**2)-((np.arange(N)-N/2)**2)[:,None]/(2*a[0]**2))))).real; f=lambda a:(lambda v:v/v.std())(w(a)); h=f((90,1.1))*.55+f((160,5))*.75+f((40,1.6))*.3; A=np.repeat(np.clip(.62+.16*h,.12,1)[...,None],3,2); nx=np.clip((np.roll(h,1,1)-np.roll(h,-1,1))*.32,-.8,.8); sv('sac',A,np.stack([nx*.5+.5,np.full((N,N),.5),np.clip(.46-.05*h,.2,.8)],-1))
    # örgü ve kot
    y,x=np.mgrid[0:N,0:N]/N; u=x*48; v=y*64; c=np.abs(np.sin(np.pi*u)); zz=np.cos(2*np.pi*(v+c*.9)); h=c**.6*(.7+.3*zz); A=np.repeat((.42+.46*h+.03*q.randn(N,N))[...,None],3,2); sv('orgu',A,np.stack([np.clip((np.roll(h,1,1)-np.roll(h,-1,1))*1.4,-1,1)*.5+.5,np.clip((np.roll(h,1,0)-np.roll(h,-1,0))*1.4,-1,1)*.5+.5,np.full((N,N),.92)],-1))
    tw=np.sin(2*np.pi*(x*160+y*160))*.5+.5; wr=f((60,1.0)); ble=f((40,40)); A=np.clip(.62+.09*tw+.016*wr+.035*ble,0,1); sv('kot',np.stack([A*.97,A,A*1.02],-1),np.stack([np.clip((np.roll(tw,1,1)-np.roll(tw,-1,1))*.35,-1,1)*.5+.5,np.clip((np.roll(tw,1,0)-np.roll(tw,-1,0))*.35,-1,1)*.5+.5,np.full((N,N),.88)],-1))
def sv(n,A,B):
    Image.fromarray((np.clip(A,0,1)[::-1]*255).astype(np.uint8)).save(f'tx/{n}_a.webp',quality=84); Image.fromarray((np.clip(B,0,1)[::-1]*255).astype(np.uint8)).save(f'tx/{n}_b.webp',quality=80)
if __name__=='__main__':
    os.makedirs('tx',exist_ok=True); make()
