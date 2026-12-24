# Döşenebilir PBR dokuları: A = renk, B = (normal x, normal y, pürüzlülük)
import numpy as np, cv2, sys
from PIL import Image, ImageDraw, ImageFont
N=1024; rs=np.random.RandomState
Y,X=np.mgrid[0:N,0:N]/N
def fbm(seed,beta=1.8,lo=1,hi=400,ax=1.,ay=1.):
    r=rs(seed); f=np.fft.fftfreq(N)*N; fx,fy=np.meshgrid(f,f); k=np.sqrt((fx*ax)**2+(fy*ay)**2); a=np.where((k>=lo)&(k<=hi),1/np.maximum(k,1)**beta,0)
    h=np.fft.ifft2(a*np.exp(2j*np.pi*r.rand(N,N))).real; h-=h.mean(); return h/h.std()
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def col(*h): return np.array([int(h[0][i:i+2],16) for i in(1,3,5)])/255.
def mix(a,b,t): t=t[...,None] if np.ndim(t)==2 else t; return a*(1-t)+b*t
def blur(h,s): 
    p=int(s*4)+1; q=np.pad(h,p,mode='wrap').astype(np.float32); return cv2.GaussianBlur(q,(0,0),s)[p:-p,p:-p]
def save(n,A,H,R,st,size=N,qa=82,qb=84):
    A=np.clip(A,0,1); dx=(np.roll(H,-1,1)-np.roll(H,1,1))*st; dy=(np.roll(H,-1,0)-np.roll(H,1,0))*st; l=np.sqrt(dx*dx+dy*dy+1)
    # oyuklara koyuluk
    cav=np.clip((H-blur(H,6))*.9+1,.72,1.12); A=A*cav[...,None]
    B=np.stack([-dx/l*.5+.5,dy/l*.5+.5,np.clip(R,0,1)],-1)
    a=Image.fromarray((np.clip(A,0,1)*255).astype('uint8')); b=Image.fromarray((B*255).astype('uint8'))
    if size!=N: a=a.resize((size,size),Image.LANCZOS); b=b.resize((size,size),Image.LANCZOS)
    a.save(f'tex/{n}_a.webp',quality=qa,method=6); b.save(f'tex/{n}_b.webp',quality=qb,method=6); a.save(f'tex/{n}_a.png')
def cells(rows,cols,off,seed,jit=0.):
    """dikdörtgen örgü: (kenar uzaklığı, taş kimliği rastgelesi x3)"""
    r=rs(seed); v=Y*rows; j=np.floor(v).astype(int)%rows; u=X*cols+(j%2)*off+0; u=u%cols
    i=np.floor(u).astype(int)%cols; fu,fv=u-np.floor(u),v-np.floor(v); W,Hh=1/cols,1/rows
    d=np.minimum(np.minimum(fu,1-fu)*W,np.minimum(fv,1-fv)*Hh); T=r.rand(rows,cols,4); return d,T[j,i],fu,fv
g1,g2,g3=fbm(1,1.7),fbm(2,1.1,8,500),fbm(3,2.3,1,40); streak=fbm(4,1.6,1,300,.12,1.) # dikey akıntı: y boyunca uzun
streak=fbm(4,1.5,1,400,1.,8.)
def plaster():
    h=g2*.05+g1*.05; peel=sm(1.15,1.5,g1*.8+fbm(7,1.4,3,300)*.5); crack=np.abs(fbm(8,1.6,2,200)); cr=sm(.035,.0,crack)*sm(.2,1.2,g3)
    A=mix(col('#e9e5dc'),col('#cfc8ba'),sm(-1,1.8,g3)*.6); A=mix(A,col('#8f8778'),sm(.6,2.4,streak)*.42); A*= (1+g2*.018)[...,None]; A=mix(A,mix(col('#a89c8b'),col('#8c8377'),sm(-1,1,g2)),peel); A=mix(A,col('#5b544a'),cr*.7)
    save('plaster',A,h-peel*.35-cr*.4,.86+g2*.03-peel*.0,2.2)
def stone():
    d,T,fu,fv=cells(6,4,.5,5); warp=fbm(9,1.5,4,200)*.0009; j=sm(.0042,.0015,d+warp); e=sm(.0,.012,d+warp*2)
    A=mix(col('#cdbf9f'),col('#ded3b8'),T[...,0]); A=mix(A,col('#b09b78'),(T[...,1]>.8)*.5); A=mix(A,col('#a39377'),sm(.3,2,g1)*.45); A=mix(A,col('#6d6558'),sm(.8,2.6,streak+g3*.4)*.6); pit=sm(1.5,2.2,fbm(10,1.0,20,400)); A=mix(A,col('#7e7157'),pit*.6); A*=(1+g2*.03)[...,None]; A=mix(A,col('#8b8069'),j)
    save('stone',A,e*.9+T[...,2]*.25+g2*.07+g1*.06-pit*.4-j*.5,.84+g2*.03,2.4)
def pave():
    d,T,fu,fv=cells(5,3,.5,15); j=sm(.0038,.0012,d); e=sm(0,.008,d); sp=fbm(16,.35,60,512); sp2=fbm(17,.5,30,512)
    A=mix(col('#8e8b85'),col('#a8a49c'),T[...,0]); A=mix(A,col('#8a7a70'),(T[...,1]>.86)*.5); A*=(1+np.clip(sp,-2,2)*.075+np.clip(sp2,-2,2)*.04)[...,None]; dirt=sm(.2,2.2,g3+fbm(18,1.3,3,200)*.5); A=mix(A,col('#5c564d'),dirt*.45); gum=sm(2.7,2.9,fbm(19,.7,12,60)); A=mix(A,col('#3f3c38'),gum*.75); A=mix(A,col('#4c473f'),j)
    save('pave',A,e*.55+T[...,2]*.16+sp2*.03+sp*.02-j*.4,.74+dirt*.12-T[...,3]*.12+sp*.02,2.6,qb=80)
def asphalt():
    a=fbm(21,.15,90,512); b=fbm(22,.5,40,400); A=mix(col('#4b4a48'),col('#6a6864'),sm(-1.2,1.6,a+b*.5)); A=mix(A,col('#3a3937'),sm(.4,1.8,g3+g1*.4)*.5); cr=sm(.02,0,np.abs(fbm(23,1.7,2,250)))*sm(.0,1,g3); A=mix(A,col('#22211f'),cr); patch=((X>.12)&(X<.46)&(Y>.55)&(Y<.86)); A[patch]*=.82
    save('asphalt',A,a*.10+b*.10-cr*.8,.9-sm(.5,2,g1)*.12,2.2,qa=76,qb=72)
def roof():
    nx,ny=16,10; r=rs(31); v=Y*ny; j=np.floor(v).astype(int)%ny; u=X*nx; i=np.floor(u).astype(int)%nx; fu,fv=u%1,v%1; T=r.rand(ny,nx,4)[j,i]
    c=np.sin(np.pi*np.clip((fu-.02)/.62,0,1)); lo=-.55*np.sin(np.pi*np.clip((fu-.60)/.40,0,1)); prof=np.where(fu<.64,c,lo); h=prof*1.0+(1-fv)*.0+fv*.38+ (T[...,2]-.5)*.12
    A=mix(col('#b8674a'),col('#cc8763'),T[...,0]); A=mix(A,col('#8d5240'),(T[...,1]>.75)*.6); A=mix(A,col('#d9ab8c'),(T[...,3]>.88)*.5); li=sm(.9,1.9,fbm(32,1.2,6,300)); A=mix(A,mix(col('#7d7a5c'),col('#a9a588'),sm(-1,1,g2)),li*.75); A=mix(A,col('#4a3930'),sm(.4,2.4,g1+g3*.5)*.45); A*=(1+g2*.03)[...,None]; A*=np.clip(.55+prof*.35+.25,.45,1.1)[...,None]
    edge=sm(.96,1.,fv); A*=(1-edge*.5)[...,None]; save('roof',A,h*5+g2*.12,.88+g2*.02,1.1)
def wood():
    np_=8; r=rs(41); u=X*np_; i=np.floor(u).astype(int)%np_; fu=u%1; T=r.rand(np_,4)[i]; gr=fbm(42,1.2,2,500,1.,22.); gr2=fbm(43,.9,20,512,1.,40.); d=np.minimum(fu,1-fu)/np_; j=sm(.0030,.0008,d); off=np.stack([np.roll(gr[:,k],int(1000*r.rand())*0) for k in range(N)],1)
    A=mix(col('#a98a63'),col('#8c6c48'),T[...,0]); A=mix(A,col('#5f452c'),sm(.1,1.8,gr)*.6); A=mix(A,col('#cdb48d'),sm(.4,2,-gr2)*.25); A=mix(A,col('#857c70'),sm(.2,1.6,g3+T[...,1]-.3)*.4); A=mix(A,col('#1e150d'),j)
    save('wood',A,gr*.10+gr2*.05+sm(0,.006,d)*.6-j*.6,.72+gr2*.03,2.2)
def metal():
    sc=fbm(51,.8,4,500,1.,6); A=mix(col('#e6e6e4'),col('#cfcfcb'),sm(-1,1.5,g1)); chip=sm(2.45,2.6,fbm(52,1.25,5,400)+g3*.25); A=mix(A,mix(col('#7a4526'),col('#4a2b1b'),sm(-.5,.8,g2)),chip); halo=sm(2.1,2.55,fbm(52,1.25,5,400)+g3*.25); A=mix(A,col('#b98f6b'),(halo-chip).clip(0)*.6); A=mix(A,col('#8b877e'),sm(.7,2.3,streak)*.35)
    save('metal',A,g2*.012-chip*.35+sc*.01,.42+chip*.45+g2*.02,1.8,size=512)
def shutter():
    k=20; f=(Y*k)%1; h=np.sin(np.pi*f)**.6; A=mix(col('#b9bab8'),col('#a3a4a2'),sm(-1,1,g1)); A=mix(A,col('#7c5a40'),sm(1.1,2.1,g1+streak*.5)*.7); A*=(.62+.42*h)[...,None]; save('shutter',A,h*2.2+g2*.03,.55+g2*.02,1.5,size=512)
def btb(): # 60'lar cam mozaik cephe
    k=48; d,T,_,_=cells(k,k,0,61); j=sm(.0022,.0009,d); A=mix(col('#d9dcd6'),col('#b9c3c0'),T[...,0]); A=mix(A,col('#8fa3a3'),(T[...,1]>.86)*.7); miss=(T[...,2]>.992); A=mix(A,col('#8d877a'),miss*1.); A=mix(A,col('#8d887c'),j*.8); A=mix(A,col('#7c766a'),sm(.5,2.3,streak+g3*.3)*.45); save('btb',A,sm(0,.003,d)*.5+T[...,3]*.12-miss*.5,.32+j*.5+miss*.4,2.0)
def concrete():
    A=mix(col('#b1ada4'),col('#98948b'),sm(-1.5,1.5,g1)); A=mix(A,col('#6d695f'),sm(.6,2.3,streak)*.55); p=sm(1.8,2.4,fbm(71,.8,20,300)); A=mix(A,col('#77736a'),p); A*=(1+g2*.025)[...,None]; save('concrete',A,g2*.06+g1*.05-p*.4,.88+g2*.03,2.,size=512)
def brick():
    d,T,fu,fv=cells(24,8,.5,81); w=fbm(82,1.3,10,300)*.0006; j=sm(.0040,.0018,d+w); A=mix(col('#a65a43'),col('#8a4634'),T[...,0]); A=mix(A,col('#6b3a30'),(T[...,1]>.85)*.7); A=mix(A,col('#c9826a'),(T[...,1]<.12)*.5); A*=(1+g2*.05)[...,None]; A=mix(A,col('#a89d8c')*1.,j); A=mix(A,col('#5b4c42'),sm(.7,2.2,streak+g3*.4)*.4); save('brick',A,sm(.001,.006,d+w)*.9+T[...,2]*.15+g2*.07,.88+g2*.02,2.2)
def fabric():
    a=np.sin(X*2*np.pi*170)*np.sin(Y*2*np.pi*170); A=np.ones((N,N,3))*.86; A=mix(A,col('#9c958a'),sm(.2,2.2,g3+streak*.5)*.4); A*=(1+a*.04+g2*.01)[...,None]; save('fabric',A,a*.10+fbm(91,2.4,1,20)*.5,.9+a*.02,1.5,size=512)
def bitumen():
    a=fbm(95,.3,80,512); A=mix(col('#6f6e6b'),col('#565553'),sm(-1,1,g1)); s=((X*4)%1); A*=(1-sm(.012,.0,np.minimum(s,1-s)/4*4)*.4)[...,None]; A=mix(A,col('#8f897c'),sm(.6,2,g3)*.5); A*=(1+a*.05)[...,None]; save('bitumen',A,a*.08+g1*.05,.93+a*.02,2.,size=512)
def marble():
    v=np.abs(fbm(97,1.9,2,200)+.4*g1); A=mix(col('#dcdad4'),col('#c9c6be'),sm(-1,1.5,g3)); A=mix(A,col('#8d8f92'),sm(.12,0,v)*.5); w=sm(.3,1.9,g1+streak*.3); A=mix(A,col('#8f8878'),w*.4); save('marble',A,g2*.03-sm(.05,0,v)*.1,.5+w*.25+g2*.03,1.6,size=512)
F=lambda n,s:(ImageFont.truetype(f'fonts/{n}-latin.ttf',s),ImageFont.truetype(f'fonts/{n}-latin-ext.ttf',s))
def text(d,xy,s,fn,size,fill,maxw=None,shadow=None):
    f=F(fn,size); g=[f[0] if ord(c)<256 or c=='ı' else f[1] for c in s]; w=sum(q.getlength(c) for q,c in zip(g,s))
    if maxw and w>maxw: return text(d,xy,s,fn,int(size*maxw/w),fill,None,shadow)
    x=xy[0]-w/2; asc=f[0].getmetrics()[0]
    for q,c in zip(g,s):
        if shadow: d.text((x+2,xy[1]+2),c,font=q,fill=shadow,anchor='ls')
        d.text((x,xy[1]),c,font=q,fill=fill,anchor='ls'); x+=q.getlength(c)
def signs(): # 2x8 yatay (512x112), altta dikey tabelalar ve isimler; tüm adlar uydurma
    im=Image.new('RGB',(N,N),'#888'); d=ImageDraw.Draw(im)
    S=[('BEREKET LOKUM','lobster','#7b1020','#f6d98a'),('HALİÇ BALIK EKMEK','oswald','#0f4c81','#ffffff'),('ŞİFA BAHARAT','alfa-slab-one','#1f5c34','#ffe9a8'),('KURUKAHVECİ NURİ','lobster','#3b2114','#f0d8a8'),
       ('YILDIZ TUHAFİYE','kanit','#f4f1e8','#b31224'),('DÖVİZ  EXCHANGE','oswald','#ffd400','#111111'),('GÜNEŞ ELEKTRİK','roboto-condensed','#e8561c','#ffffff'),('İSKELE BÜFE','oswald','#c4161c','#ffffff'),
       ('MARMARA HAN','roboto-condensed','#2b2b2b','#d8b45a'),('ÇINAR ÇAY OCAĞI','lobster','#23402d','#f5efda'),('ÖZ KARADENİZ','alfa-slab-one','#ffffff','#0b3f77'),('SAAT TAMİRİ','kanit','#1b1b1f','#ffffff'),
       ('ORKİDE PASTANESİ','lobster','#f3d9df','#8a1c48'),('LÂLELİ KUMAŞ','oswald','#54307a','#ffffff'),('UCUZLUK DÜNYASI','alfa-slab-one','#ffe000','#d1101b'),('LİMAN KIRTASİYE','kanit','#ffffff','#14693b')]
    for i,(t,f,bg,fg) in enumerate(S):
        x,y=(i%2)*512,(i//2)*96; d.rectangle([x,y,x+511,y+95],fill=bg); d.rectangle([x+4,y+4,x+507,y+91],outline=fg,width=2); text(d,(x+256,y+66),t,f,58,fg,440)
    V=[('OTEL','#b01020','#fff'),('ECZANE','#0e7a3c','#fff'),('HAN','#1c2d4a','#f0cf7a'),('DİŞ','#fff','#0c62a8'),('KASAP','#fff','#c1121f'),('LOKANTA','#e2b007','#231a08'),('TERZİ','#30343a','#fff'),('FOTO','#e8541a','#fff')]
    for i,(t,bg,fg) in enumerate(V):
        x=i*64; d.rectangle([x,768,x+63,1023],fill=bg); n=len(t); st=236/n
        for k,c in enumerate(t): text(d,(x+32,768+12+st*(k+.78)),c,'oswald',int(min(46,st*.95)),fg)
    x0=512; d.rectangle([512,768,1023,1023],fill='#e9e4d6')
    items=[('BALIK EKMEK','oswald','#0f4c81','#fff'),('SİMİT','lobster','#b3151d','#ffe9b8'),('KESTANE','lobster','#5b2b12','#ffd88a'),('SÜT MISIR','kanit','#f2b400','#7c1010')]
    for i,(t,f,bg,fg) in enumerate(items): y=768+i*52; d.rectangle([512,y,1023,y+51],fill=bg); text(d,(768,y+39),t,f,42,fg,460)
    d.rectangle([512,976,1023,1023],fill='#0a3a78'); text(d,(768,1012),'EMİNÖNÜ','roboto-condensed',38,'#fff')
    a=np.asarray(im)/255.; a=mix(a,col('#7b7468'),sm(.5,2.2,streak+g1*.4)*.35); save('signs',a,g2*.006,.38+g1*.03,1.,qa=90,qb=60)
def interiors(): # 4x4: perde, jaluzi, raf görüntüleri
    im=Image.new('RGB',(N,N)); d=ImageDraw.Draw(im); r=rs(5)
    for c in range(16):
        x,y=(c%4)*256,(c//4)*256
        if c<8: # pencere içi
            d.rectangle([x,y,x+255,y+255],fill=['#26282a','#2f2b27','#1d2226','#332f2a'][c%4]); 
            for k in range(3): d.rectangle([x+r.randint(256),y+r.randint(120,256),x+r.randint(256)+40 if 0 else x+255,y+255],fill=tuple(int(v) for v in r.randint(24,60,3)))
            q=c%8
            if q in(0,1,5): 
                cw=[70,128,95][[0,1,5].index(q)]; base=np.array([[214,206,190],[188,176,158],[150,60,52]][[0,1,5].index(q)])
                for s in range(cw):
                    sh=.72+.28*np.sin(s*.42+np.sin(s*.13)*2); cc=tuple((base*sh).astype(int)); d.line([x+s,y,x+s,y+255],fill=cc); d.line([x+255-s,y,x+255-s,y+255],fill=cc)
            elif q in(2,6):
                e=[256,150][q==6]
                for s in range(0,e,9): d.rectangle([x,y+s,x+255,y+s+6],fill=(196,194,186)); d.line([x,y+s+7,x+255,y+s+7],fill=(90,88,82))
            elif q==3: d.rectangle([x,y,x+255,y+110],fill=(206,200,186)); d.rectangle([x,y+106,x+255,y+112],fill=(150,142,126))
            elif q==7:
                for k in range(5): 
                    bx=x+20+k*44; d.rectangle([bx,y+170-r.randint(60),bx+34,y+255],fill=tuple(int(v) for v in r.randint(60,190,3)))
        else: # dükkân içleri
            K_=c-8; d.rectangle([x,y,x+255,y+255],fill=['#5a4d40','#6a5a48','#4d4a48','#d8d0c0','#5b5148','#e2ded4','#4a3626','#efe6d6'][K_]); P=lambda *q:tuple(int(max(0,min(255,v))) for v in q); sh=lambda q,k:P(*[v*k for v in q])
            if K_==3: # askıda giysiler
                for row in(0,1):
                    y0=y+14+row*124; d.line([x,y0,x+255,y0],fill='#777',width=4); px=x+2
                    while px<x+250:
                        w=r.randint(14,24); q=[(150,40,44),(40,70,120),(230,226,214),(60,60,64),(196,150,60),(90,120,90),(200,120,140)][r.randint(7)]
                        for k in range(w): d.line([px+k,y0+4+abs(k-w//2)//2,px+k,y0+96+r.randint(4)],fill=sh(q,.7+.4*np.sin(k*.8)**2))
                        px+=w+1
            elif K_==2: # kumaş topları
                for row in range(5):
                    y0=y+4+row*50; d.rectangle([x,y0+44,x+255,y0+49],fill='#8a6f52'); px=x+2
                    while px<x+248:
                        w=r.randint(18,34); q=[(176,40,60),(50,90,140),(222,200,150),(70,120,100),(140,90,150),(220,130,60),(240,236,224)][r.randint(7)]
                        for k in range(42): d.line([px,y0+2+k,px+w-2,y0+2+k],fill=sh(q,.65+.45*np.sin(k/42*3.14)))
                        d.ellipse([px+w//2-6,y0+16,px+w//2+6,y0+28],fill=sh(q,.55)); px+=w
            elif K_ in(1,6): # kavanoz / baharat
                for row in range(5 if K_==1 else 4):
                    hh=50 if K_==1 else 63; y0=y+2+row*hh; d.rectangle([x,y0+hh-7,x+255,y0+hh-2],fill='#94744e'); st=26 if K_==1 else 42
                    for px in range(x+2,x+250,st):
                        q=[(190,60,30),(214,160,40),(120,70,40),(90,110,50),(230,200,140),(150,40,40),(70,40,28)][r.randint(7)]
                        if K_==1: d.rounded_rectangle([px+2,y0+12,px+st-4,y0+hh-8],4,fill=sh(q,.95)); d.rectangle([px+4,y0+14,px+7,y0+hh-12],fill=sh(q,1.35)); d.rectangle([px+3,y0+6,px+st-5,y0+12],fill='#c9c2b2'); d.rectangle([px+4,y0+24,px+st-6,y0+33],fill='#efe8d6')
                        else: d.ellipse([px,y0+18,px+st-4,y0+46],fill=q); d.polygon([(px+4,y0+30),(px+st//2-2,y0+6),(px+st-8,y0+30)],fill=sh(q,1.15)); d.rectangle([px,y0+34,px+st-4,y0+hh-8],fill='#c8b48c')
            elif K_ in(5,7): # lokum kutuları, tepsiler
                for row in range(5):
                    y0=y+4+row*50; d.rectangle([x,y0+43,x+255,y0+47],fill='#b9a98c')
                    if K_==7 and row%2: 
                        for px in range(x+4,x+246,30):
                            d.rectangle([px,y0+20,px+27,y0+42],fill='#c9ccce'); [d.ellipse([px+2+a*8,y0+22+b*9,px+9+a*8,y0+30+b*9],fill=P(*np.array([[200,130,60],[236,214,170],[170,60,80]][(px//30)%3])*(.85+.3*r.rand()))) for a in range(3) for b in range(2)]
                    else:
                        px=x+3
                        while px<x+246:
                            w=r.randint(24,40); n_=r.randint(2,5); q=[(150,24,44),(236,222,190),(30,80,70),(200,150,60)][r.randint(4)]
                            for b in range(n_): d.rectangle([px,y0+42-(b+1)*9,px+w-3,y0+41-b*9],fill=sh(q,.85+.2*(b%2)),outline=sh(q,.5)); 
                            px+=w
            else: # küçük paketler
                for s_ in range(6):
                    yy=y+4+s_*41; d.rectangle([x,yy+34,x+255,yy+38],fill='#9b8a70'); px=x+3
                    while px<x+248:
                        w=r.randint(12,26); hh=r.randint(18,31); q=[(196,40,40),(240,190,40),(40,90,150),(236,236,230),(40,130,90),(230,110,40)][r.randint(6)]; d.rectangle([px,yy+34-hh,px+w-2,yy+33],fill=q); d.rectangle([px+2,yy+34-hh*2//3,px+w-4,yy+34-hh//3],fill=sh(q,1.4 if sum(q)<450 else .55)); px+=w
    a=np.asarray(im)/255.; save('interior',a,g2*0,np.full((N,N),.7),0,qa=80,qb=30)
def goods(): # 4x4: simit, susam, mısır, kestane, ekmek, balık, buz, limon, turşu, köz, gazete, tahta tabela
    im=np.zeros((N,N,3)); s=256
    def cell(i): return (slice((i//4)*s,(i//4)*s+s),slice((i%4)*s,(i%4)*s+s))
    sub=lambda a:a[:s*4:1,:][:s,:s]; n1,n2=g2[:s,:s],g1[:s,:s]; y,x=np.mgrid[0:s,0:s]
    c=mix(col('#9a5522'),col('#c98338'),sm(-1,1.2,n2)); r=rs(3); im_=(c*255).astype('uint8').copy()
    for _ in range(900): cv2.ellipse(im_,(int(r.randint(s)),int(r.randint(s))),(4,2),float(r.randint(180)),0,360,tuple(int(v) for v in (np.array([238,214,160])*(.8+.25*r.rand())).clip(0,255)),-1,cv2.LINE_AA)
    im[cell(0)]=im_/255.
    im_=np.zeros((s,s,3),'uint8'); im_[:]=(150,110,30)
    for a in range(0,s+16,16):
        for b in range(0,s+16,15): cv2.ellipse(im_,(b+(a//16%2)*7,a),(8,7),0,0,360,(246,200+int(r.randint(25)),70),-1,cv2.LINE_AA); cv2.circle(im_,(b+(a//16%2)*7-2,a-2),2,(255,236,150),-1,cv2.LINE_AA)
    im[cell(1)]=im_/255.
    im_=np.zeros((s,s,3),'uint8'); im_[:]=(40,22,14)
    for _ in range(170): p=(int(r.randint(s)),int(r.randint(s))); k=.7+.5*r.rand(); cv2.ellipse(im_,p,(17,13),float(r.randint(180)),0,360,tuple(int(v*k) for v in(112,58,30)),-1,cv2.LINE_AA); cv2.line(im_,(p[0]-7,p[1]),(p[0]+7,p[1]+3),(226,190,120),3,cv2.LINE_AA)
    im[cell(2)]=im_/255.
    im[cell(3)]=mix(col('#b9783a'),col('#dba45c'),sm(-1,1,n2))*(1+n1*.03)[...,None]
    f=np.sin(y/s*np.pi); im[cell(4)]=mix(mix(col('#dfe4e6'),col('#5d7c8c'),sm(.45,.05,y/s)),col('#2b4552'),(np.sin(x*.12+np.sin(y*.05)*2)>.75)*(y<s*.4)*.7)*(1+n1*.02)[...,None]
    im[cell(5)]=mix(col('#dfe9ee'),col('#a9bcc6'),sm(-.8,1.2,g2[s:2*s,:s])); im[cell(6)]=mix(col('#f2cf2b'),col('#d9a916'),sm(-1,1,n1)); im[cell(7)]=mix(col('#8fae3a'),col('#5d7a22'),sm(-1,1,n1)); 
    em=sm(-.2,1.4,g1[s:2*s,s:2*s]+n1*.4); im[cell(8)]=mix(col('#1a1512'),col('#ff6a1a'),em); im[cell(9)]=mix(col('#d8d4ca'),col('#4a4844'),((y%14<5)&(np.sin(x*.7+y)>-.5))*.7)
    im[cell(10)]=mix(col('#c33227'),col('#8f1d18'),sm(-1,1,n1)); im[cell(11)]=mix(col('#c9a24a'),col('#8d6420'),sm(-.6,1,n1))
    im[cell(12)]=mix(col('#9cc27e'),col('#5f8f4c'),sm(-1,1,n1)); im[cell(13)]=col('#e8e6df'); im[cell(14)]=col('#d5a07c')*(1+n1*.015)[...,None]; im[cell(15)]=col('#2a211c')*(1+n1*.08)[...,None]
    R=np.full((N,N),.6); save('goods',im,g2*.02,R,1.,qa=86,qb=60)
fs=dict(plaster=plaster,stone=stone,pave=pave,asphalt=asphalt,roof=roof,wood=wood,metal=metal,shutter=shutter,btb=btb,concrete=concrete,brick=brick,fabric=fabric,bitumen=bitumen,marble=marble,signs=signs,interior=interiors,goods=goods)
if __name__=='__main__':
    for n in (sys.argv[1:] or fs): fs[n]()
