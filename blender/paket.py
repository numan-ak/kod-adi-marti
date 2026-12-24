import pickle,json,gzip,base64,glob,sys,numpy as np; from govde import PAR
L0={n:i for i,n in enumerate('plaster stone pave asphalt roof wood metal shutter btb concrete brick fabric bitumen marble signs interior goods ten sakal sac orgu kot'.split())}
H={};B=b'';J=[]
for k in range(8):
    d=pickle.load(open(f'p{k}.pkl','rb')); J.append(np.round(d['J'],4).tolist())
    for lv,parts in enumerate(d['lod']):
        LONG={1:.62,4:1.0,7:.92,2:0}.get(k,0)
        for a in parts:
            if a['fx']==11 and a['seed']!=8 and LONG:
                hem=[b for b in parts if b['fx']==10][0]['P'][:,1].min()+.10; q=(a['P'][:,1].reshape(-1,3).max(1)<hem).repeat(3)
                for n_ in ('P','N','T','C','ao','W'): a[n_]=a[n_][q]
        c=lambda f:np.concatenate([f(a) for a in parts]); n=lambda a:len(a['P']); P=c(lambda a:a['P']); N=c(lambda a:a['N']); T=c(lambda a:a['T']); C=c(lambda a:a['C']); ao=c(lambda a:a['ao']); W=c(lambda a:a['W']); lay=c(lambda a:np.full(n(a),L0[a['lay']])); fx=c(lambda a:np.full(n(a),a['fx'])); sd=c(lambda a:np.full(n(a),a['seed']))
        T=T-np.floor(T.reshape(-1,3,2).min(1)).repeat(3,0); lo,hi=P.min(0),P.max(0); sc=np.maximum(hi-lo,1e-6)
        ix=np.argsort(-W,1)[:,:4]; w=np.take_along_axis(W,ix,1); w/=w.sum(1,keepdims=True); w8=np.round(w*255).astype(int); w8[:,0]+=255-w8.sum(1); ix=np.where(w8>0,ix,0)
        rec=np.zeros(len(P),dtype=[('p','<u2',3),('l','u1'),('f','u1'),('t','<u2',2)]); rec['p']=np.round((P-lo)/sc*65535); rec['l']=lay; rec['f']=fx; rec['t']=np.round(T*2048).clip(0,65535)
        u,fi,inv=np.unique(rec,return_index=True,return_inverse=True); g=inv.ravel().reshape(-1,3); g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2])]; fl=g.ravel(); _,f1=np.unique(fl,return_index=True); seq=fl[np.sort(f1)]; od=np.full(len(u),-1); od[seq]=np.arange(len(seq)); g=od[g]; s=fi[seq]; u=u[seq]; nv=len(s); q8=lambda a:np.round(np.clip(a,0,1)*255).astype(np.uint8)
        f=[u['p'].tobytes(),g.astype('<u4').tobytes(),u['t'].tobytes(),np.round(N[s]*127).astype(np.int8).tobytes(),np.concatenate([q8(np.sqrt(C[s]*.8)),q8(ao[s])[:,None]],1).tobytes(),np.stack([lay[s],fx[s],sd[s],sd[s]*0],1).astype(np.uint8).tobytes(),ix[s].astype(np.uint8).tobytes(),w8[s].astype(np.uint8).tobytes()]
        for i,b in enumerate(f): f[i]=b+b'\0'*(-len(b)%4)
        H[f'i{k}_{lv}']=dict(o=len(B),v=nv,i=int(g.size),b=[len(x) for x in f],lo=lo.tolist(),sc=sc.tolist()); B+=b''.join(f)
h,q=pickle.load(open('hareket.pkl','rb')); H['_']=dict(J=J,par=PAR,clip=h,q=base64.b64encode(q.tobytes()).decode())
h=json.dumps(H,separators=(',',':')).encode(); h+=b' '*(-len(h)%4); d=gzip.compress(len(h).to_bytes(4,'little')+h+B,9); open('insan.bin','wb').write(d); print(len(d)//1024,'KB',{k:(v['v'],v['i']//3) for k,v in H.items() if k!='_'})
