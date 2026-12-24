# CC0 kayıtlardan oyunun ses takımını hazırlar (kırpma, düzey, kusursuz döngü). Kaynak: npm game-sound-effects
import subprocess, numpy as np, os, sys
S=sys.argv[1]+'/'; O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'efekt')+'/'; os.makedirs(O,exist_ok=True); SR=44100
def rd(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',S+f+'.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32).copy()
def wr(n,a,pk,br):
    a=a*(10**(pk/20)/max(1e-6,np.abs(a).max())); subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a',br,O+n+'.mp3'],input=a.astype(np.float32).tobytes(),check=True)
def one(n,srcs,d=None,fade=.12,pk=-2,br='72k',mix=False):
    A=[]
    for i,f in enumerate(srcs):
        a=rd(f); th=np.abs(a).max()*.03; a=a[max(0,int(np.argmax(np.abs(a)>th))-60):]
        if d: a=a[:int(d*SR)]
        k=min(len(a),int(fade*SR)); a[-k:]*=np.linspace(1,0,k)**1.5
        if mix: A.append(a)
        else: wr(f'{n}{i+1}' if len(srcs)>1 else n,a,pk,br)
    if mix: L=max(map(len,A)); s=np.zeros(L); [s.__iadd__(np.pad(a/np.abs(a).max(),(0,L-len(a)))) for a in A]; wr(n,s,pk,br)
def loop(n,f,x=1.2,pk=-3,br='56k',rep=0):
    a=rd(f) if isinstance(f,str) else f; k=int(x*SR); w=np.linspace(0,1,k); b=a[:-k].copy(); b[:k]=b[:k]*np.sqrt(w)+a[-k:]*np.sqrt(1-w); m=int(.12*SR); b2=np.concatenate([b[-m:],b,b[:2*m]]); wr(n,b2,pk,br); print("  %s: %.5f,"%(n,len(b)/SR))
g='opengameart/'
one('marti',[g+f'seagull-{i}' for i in (1,2,3,4,5)],2.6,.3); one('karga',[g+'crow-1']); one('kedi',[g+'cat-2',g+'cat-3']); one('tis',[g+'hiss-1',g+'hiss-3'])
one('tabanca',[g+'gunshot-4'],.95,.5); one('seri',[g+'gunshot-3'],.55,.35); one('roket',[g+'gunshot-1','sci-fi-sounds/explosionCrunch_000'],1.6,.8,mix=True)
one('doldur',[g+'reload-4',g+'reload-1']); one('bos',['rpg-audio/metalClick'],.2,.05); one('kusan',['rpg-audio/metalLatch']); one('kanat',[g+'wing_flap-2',g+'wing_flap-1'],.42,.15)
one('patlama',['sci-fi-sounds/lowFrequency_explosion_000','sci-fi-sounds/explosionCrunch_004'],2,.8,-1,'96k',True); one('patla',['sci-fi-sounds/explosionCrunch_001'],1.2,.4)
one('lazer',['sci-fi-sounds/laserLarge_001']); one('zap',[g+'electric-1'],.5,.15); one('gok',[g+'thunder-1'],4,1.5); one('sicrat',[g+'splash-3',g+'splash-2']); one('yuz',[g+'swim-1'])
one('adim',[f'impact-sounds/footstep_concrete_00{i}' for i in range(5)],pk=-6); one('tok',[f'impact-sounds/impactPunch_medium_00{i}' for i in (0,1,3)]); one('cinla',[f'impact-sounds/impactMetal_light_00{i}' for i in (0,3)]); one('teneke',[f'impact-sounds/impactPlate_light_00{i}' for i in (0,3)])
one('vuv',[g+'whoosh-2',g+'whoosh-5']); one('kumas',['rpg-audio/cloth2','rpg-audio/cloth3']); one('ye',[g+'eat-1',g+'eat-4']); one('korna',[g+'car_horn-1']); one('cigligi',[g+'scream-1'],1.2,.5); one('can',[g+'bell-3']); one('jeton',['rpg-audio/handleCoins2']); one('kalp',[g+'heartbeat-1']); one('vapur',[g+'steam_whistle-1'],pk=-3); one('sis',[g+'spray-2'],1.8,.9); one('fis',['interface-sounds/confirmation_001']); one('tik',['interface-sounds/click_002','interface-sounds/select_001'])
w=[rd(g+f'ocean_wave-{i}') for i in (1,2,3,4,1,3)]; L=int(13*SR); s=np.zeros(L); p=0
for i,a in enumerate(w):
    k=int(.5*SR); a[:k]*=np.linspace(0,1,k); a[-k:]*=np.linspace(1,0,k); q=int(p*SR); a=a[:L-q]; s[q:q+len(a)]+=a*(.8+.2*(i%2)); p+=2.1
loop('deniz',s,1.5); loop('ruzgar',g+'wind-4'); loop('yagmur',g+'rain-1'); loop('kalabalik',g+'crowd-1'); loop('pervane',g+'helicopter-2',.4)
