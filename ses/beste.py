# Kod Adı Martı müzikleri: nota burada, sesler FluidR3 GM (MIT). Çalıştır: python3 ses/beste.py
import mido, random, subprocess, os, sys
SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'muzik'); TMP='/tmp/mz'; R=random.Random(7)
N={'C':0,'Db':1,'D':2,'Eb':3,'E':4,'F':5,'F#':6,'G':7,'Ab':8,'A':9,'Bb':10,'B':11}
def p(s): return N[s[:-1]]+12*(int(s[-1])+1)
class T:
    def __init__(s,bpm,bars,q=4): s.bpm,s.bars,s.ev,s.q=bpm,bars,[],q; s.ch={}
    def prog(s,c,pr,vol=100,pan=64,rev=50,ex=0): s.ch[c]=(pr,vol,pan,rev,ex)
    def n(s,c,note,b,d,v,hum=.012):
        if isinstance(note,str): note=p(note)
        b+=R.uniform(-hum,hum); v=max(1,min(127,int(v+R.uniform(-5,5)))); s.ev.append((b,c,note,d,v))
    def bend(s,c,note,b,d,v,frm): s.n(c,note+0,b,d,v); s.ev.append((b,c,'bend',frm,.16))
    def save(s,name,loop=True,tail=0,lufs=-17,br='80k'):
        L=s.bars*s.q; M=[]; tk=480
        for k in range(2 if loop else 1):
            for e in s.ev:
                b=max(0,(e[0]%L if loop else e[0])+k*L)
                if e[2]=='bend':
                    for i in range(6): M.append((b+e[4]*i/5,mido.Message('pitchwheel',channel=e[1],pitch=int(e[3]*(1-i/5)))))
                else: M.append((b,mido.Message('note_on',channel=e[1],note=e[2],velocity=e[4]))); M.append((b+e[3],mido.Message('note_off',channel=e[1],note=e[2])))
        M.sort(key=lambda x:(x[0],x[1].type!='note_off')); f=mido.MidiFile(ticks_per_beat=tk); t=mido.MidiTrack(); f.tracks.append(t); t.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(s.bpm)))
        for c,(pr,vol,pan,rev,ex) in s.ch.items():
            if c!=9: t.append(mido.Message('program_change',channel=c,program=pr))
            else: t.append(mido.Message('program_change',channel=9,program=pr))
            for cc,v in ((7,vol),(10,pan),(91,rev),(93,ex)): t.append(mido.Message('control_change',channel=c,control=cc,value=v))
        last=0
        for b,m in M: k=int(b*tk); t.append(m.copy(time=max(0,k-last))); last=max(last,k)
        t.append(mido.MetaMessage('end_of_track',time=tk*8)); f.save(f'{TMP}/{name}.mid')
        subprocess.run(['fluidsynth','-ni','-q','-g','.6','-r','44100','-o','synth.reverb.room-size=.62','-o','synth.reverb.level=.7','-o','synth.reverb.damp=.35','-F',f'{TMP}/{name}.wav',SF,f'{TMP}/{name}.mid'],check=True,stdout=subprocess.DEVNULL)
        D=L*60/s.bpm; cut=['-ss',f'{D-.15:.5f}','-t',f'{D+.45:.5f}'] if loop else ['-t',f'{D+tail:.3f}']
        af=f'highpass=f=32,acompressor=threshold=-20dB:ratio=2.4:attack=18:release=180:makeup=2,loudnorm=I={lufs}:TP=-1.5:LRA=9:linear=true'+('' if loop else f',afade=t=out:st={D+tail-1.2:.2f}:d=1.2')
        # döngü: önce bütün kaydı işle, sonra ikinci turu kes; başta .15 sn, sonda .3 sn pay kalır
        subprocess.run(['ffmpeg','-y','-v','error','-i',f'{TMP}/{name}.wav','-af',af,'-ar','44100',f'{TMP}/{name}_m.wav'],check=True)
        subprocess.run(['ffmpeg','-y','-v','error']+cut+['-i',f'{TMP}/{name}_m.wav','-b:a',br,'-ar','44100',f'{OUT}/{name}.mp3'],check=True); print(name,round(D,4),os.path.getsize(f'{OUT}/{name}.mp3')//1024,'KB')
def dr(t,pat,note,v,bar,step=.25):
    for i,c in enumerate(pat):
        if c!='.': t.n(9,note,bar*4+i*step,.1,v*(1 if c=='X' else .62),.006)
CHORD=[['D3','A3','D4','F#4'],['D3','A3','D4','F#4'],['Eb3','Bb3','Eb4','G4'],['D3','A3','D4','F#4'],['G2','G3','Bb3','D4'],['C3','G3','C4','Eb4'],['Eb3','G3','Bb3','D4'],['D3','F#3','A3','C4']]
ROOT=['D','D','Eb','D','G','C','Eb','D']
# Ana ezgi: re hicaz, 8 ölçü (nota, vuruş, süre)
TEMA=[('A4',0,1.5),('Bb4',1.5,.5),('A4',2,.5),('G4',2.5,.5),('F#4',3,1),('G4',4,.5),('F#4',4.5,.5),('Eb4',5,.75),('D4',5.75,2),('G4',8.5,.5),('A4',9,.5),('Bb4',9.5,1),('A4',10.5,.5),('G4',11,1),('F#4',12,.5),('Eb4',12.5,.5),('F#4',13,.5),('D4',13.5,2),
      ('D5',16,1.5),('C5',17.5,.5),('Bb4',18,.5),('A4',18.5,.5),('G4',19,1),('Eb5',20,1),('D5',21,.5),('C5',21.5,.5),('Bb4',22,1),('G4',23,1),('A4',24,.33),('Bb4',24.33,.33),('A4',24.66,.34),('G4',25,.5),('F#4',25.5,.5),('G4',26,.5),('Eb4',26.5,1),('D4',28,3)]
def tema(t,c,off,v,tr=0,k=1,orn=True):
    for nt,b,d in TEMA:
        n=p(nt)+tr
        if orn and d>=1 and R.random()<.55: t.n(c,n+1 if (n%12) in (2,6,9) else n+2,off+b*k-.09,.08,v*.55,.004)
        t.n(c,n,off+b*k,d*k*.95,v+(8 if b%4==0 else 0))
# ---------- keşif: gece caz triosu, ud gibi çalınan gitar ----------
def kesif():
    t=T(100,16); t.prog(0,32,112,60,34); t.prog(1,24,104,46,58); t.prog(2,11,62,88,80); t.prog(3,49,54,64,90); t.prog(4,73,58,80,95); t.prog(9,40,74,64,50)
    for b in range(16):
        r=ROOT[b%8]; lo=p(r+('2' if r not in('C','D','Eb') else '2'))-(12 if r=='G' else 0); f=lo+7
        for q,(n,at,d,v) in enumerate([(lo,0,1.3,98),(f,1.5,.45,78),(lo+12,2,.8,86),(f,3,.5,74),(lo+(1 if r=='D' else -1) if b%2 else lo+3,3.5,.45,70)]): t.n(0,n,b*4+at,d,v)
        for i in (0,1,2,3): t.n(9,51,b*4+i,.2,52 if i%2==0 else 62); 
        for i in (1.66,3.66): t.n(9,51,b*4+i,.2,40)
        for i in (1,3): t.n(9,38,b*4+i,.2,30); t.n(9,44,b*4+i,.1,48)
        if b%4==3: t.n(9,37,b*4+3.66,.1,46)
        C=CHORD[b%8]
        for i,n in enumerate(C[1:]): t.n(2,p(n)+12,b*4+(.5 if b%2 else 0)+i*.02,2.2,46)
        for n in C[1:]: t.n(3,n,b*4,4,40)
    tema(t,1,0,92)
    for k,(nt,b,d) in enumerate([('A5',33,2),('G5',35,1),('F#5',36,3),('Bb5',41,1.5),('A5',42.5,1.5),('F#5',44,3),('D6',49,2),('C6',51,1),('Bb5',52,2.5),('G5',57,1),('F#5',58,1),('Eb5',59,1),('D5',60,3)]): t.n(4,nt,b,d,60)
    for b in range(8,16):
        C=CHORD[b%8]
        for i,s in enumerate([0,2,1,3,2,1]): t.n(1,p(C[s])+(12 if b%2 else 0),b*4+i*.5+.5,.45,62)
    t.save('k1',lufs=-19)
# ---------- çatışma: aynı tempo ve ton, darbuka, sürükleyen bas, yaylı ostinato ----------
def catisma():
    t=T(100,16); t.prog(0,34,108,62,16); t.prog(1,48,82,40,56); t.prog(2,61,80,84,48); t.prog(3,27,76,96,64,20); t.prog(4,44,70,30,60); t.prog(5,56,74,74,60); t.prog(9,0,112,64,26)
    for b in range(16):
        r=ROOT[b%8]; lo=p(r+'2')-(12 if r=='G' else 0)
        for i,(o,v) in enumerate([(0,112),(0,70),(12,92),(0,76),(1 if r=='D' else 3,96),(0,70),(7,90),(10,82)]): t.n(0,lo+o,b*4+i*.5,.4,v)
        for i in (1.75,3.75): t.n(0,lo,b*4+i,.2,64)
        dr(t,'X..x..x.X..x....',36,112,b); dr(t,'....X.......X...',38,100,b); dr(t,'x.x.x.x.x.x.x.x.',42,64,b); dr(t,'..X...X...X...X.',54,44,b)
        dr(t,'X.xxX.x.X.xxX.xx',61 if b%2 else 60,86,b); dr(t,'X.....X.X.......',64,96,b); dr(t,'..x.x..x..x.x..x',62,74,b)
        if b%4==3: [t.n(9,n,b*4+3+i*.25,.1,96+i*5) for i,n in enumerate((50,48,45,41))]
        if b%8==0: t.n(9,49,b*4,.5,100)
        C=CHORD[b%8]; os_=[C[2],C[3],C[1],C[3]]
        for i in range(8): t.n(1,p(os_[i%4])+(12 if b>=8 else 0),b*4+i*.5,.24,86 if i%2==0 else 66)
        for n in C[1:]: t.n(4,n,b*4,4,58)
        if b%2==1:
            for at in (0,.75,2.5): [t.n(2,p(n),b*4+at,.28,100) for n in C]
    for nt,at,d in [('D3',0,.7),('F#3',.75,.3),('G3',1,.5),('A3',1.5,1),('Bb3',2.5,.5),('A3',3,.5),('G3',3.5,.5)]:
        for b in (0,2,4,6): t.n(3,p(nt)+(5 if b==4 else 0),b*4+at,d,92)
    tema(t,5,32,96); t.save('c1',lufs=-16)
# ---------- patron: 138, davul ordusu, pirinç, koro ----------
def patron():
    t=T(138,16); t.prog(0,34,104,64,14); t.prog(1,48,90,42,56); t.prog(2,58,104,70,56); t.prog(3,52,82,64,90); t.prog(4,47,112,60,60); t.prog(5,60,92,86,66); t.prog(6,116,108,64,50); t.prog(9,48,104,64,30)
    BR=['D','D','Eb','C','D','D','Bb','Eb']
    for b in range(16):
        r=BR[b%8]; lo=p(r+'2')-(12 if r=='Bb' else 0)
        for i in range(8): t.n(0,lo+(12 if i in(3,6) else 0),b*4+i*.5,.4,106 if i in(0,3,6) else 80)
        for i in range(16): t.n(1,lo+24+[0,7,12,7,1 if r=='D' else 3,7,12,7][i%8],b*4+i*.25,.2,84 if i%4==0 else 62)
        dr(t,'X..X..X.X..X..X.',36,112,b); dr(t,'....X.......X..x',38,104,b); dr(t,'x.xxx.xxx.xxx.xx',42,56,b); dr(t,'X.xxX.xxX.xxXxxx',60,82,b)
        for at in (0,1.5,3): t.n(6,45,b*4+at,.5,112); 
        t.n(4,p('D2') if r!='C' else p('C2'),b*4,1,104); t.n(4,p('A2')-12,b*4+2.5,.5,88)
        for o in (0,12): t.n(2,lo+o,b*4,1.4,106); t.n(2,lo+o+(1 if r=='D' else 3),b*4+1.5,.45,98); t.n(2,lo+o,b*4+2,1.6,104)
        for q in (24,31,36): t.n(3,lo+q,b*4,4,70)
        if b%4==0: t.n(9,49,b*4,.5,108)
        if b%4==3: [t.n(9,n,b*4+2+i*.25,.1,92+i*4) for i,n in enumerate((50,50,48,48,45,45,41,41))]
    tema(t,5,32,108,-12); t.save('pkanca',lufs=-15)
# ---------- anı: piyano, viyolonsel; ana ezgi yavaş ----------
def ani():
    t=T(76,16); t.prog(0,0,96,58,72); t.prog(1,42,84,84,80); t.prog(2,49,52,50,90); t.prog(3,10,44,96,90)
    for b in range(16):
        C=CHORD[b%8]; seq=[C[0],C[1],C[2],C[3],C[2],C[1],C[2],C[1]]
        for i,n in enumerate(seq): t.n(0,p(n),b*4+i*.5,1.4,58 if i else 72,.025)
        for n in C[1:]: t.n(2,n,b*4,4.1,42)
    tema(t,0,0,78,12,1,False); tema(t,1,32,82,-12,1,False)
    for b in (8,10,12,14): [t.n(3,p(n)+24,b*4+i*.5+2,.6,50) for i,n in enumerate(CHORD[b%8][1:])]
    t.save('ani',lufs=-19)
def kisa():
    t=T(100,2); t.prog(0,61,110,60,80); t.prog(1,48,96,70,90); t.prog(2,47,112,64,70); t.prog(9,48,104,64,60)
    for n in ('D3','A3','D4','Eb4'): t.n(0,n,0,.5,116); 
    for n in ('D2','D3','F#3','A3','C4','Eb4'): t.n(1,n,.6,5,96); t.n(0,n,.6,2.6,104)
    t.n(2,'D2',0,1,120); t.n(2,'D2',.6,2,124); t.n(9,49,.6,2,112); t.save('vurgu',False,2,-14)
    t=T(112,2); t.prog(0,56,100,60,60); t.prog(1,24,110,70,60); t.prog(2,11,90,80,70); t.prog(9,40,90,64,40)
    for i,n in enumerate(('D4','F#4','A4','D5')): t.n(1,n,i*.25,1.5,104); t.n(2,p(n)+12,i*.25,2,80)
    for n in ('F#4','A4','D5'): t.n(0,n,1,.4,92); t.n(0,n,1.75,1.8,100)
    t.n(9,49,1.75,1,80); t.save('basari',False,1.4,-15)
    t=T(70,2); t.prog(0,42,104,60,80); t.prog(1,0,100,70,80); t.prog(2,48,80,64,90)
    for n,b,d in (('A3',0,1),('G3',1,.7),('F#3',1.7,.8),('Eb3',2.5,1),('D3',3.5,3)): t.n(0,n,b,d,96)
    for n in ('D2','A2','D3','F#3'): t.n(1,n,3.5,4,72); t.n(2,n,3.5,4,56)
    t.save('olum',False,1.8,-17)

# ================= Bölüm ve boss müzikleri: hepsi TEMA'dan türer =================
MIN={'F#':'F','Eb':'E'}  # hicazdan minöre
def nt(n,mn): 
    if not mn: return p(n)
    k=n[:-1]; return p(('F' if k=='F#' else k)+n[-1])
def tm(t,c,off,v,tr=0,k=1,mn=True,a=0,b=99,orn=.0,leg=.98):
    for n,at,d in TEMA:
        if not a<=at<b: continue
        x=nt(n,mn)+tr
        if orn and d>=1 and R.random()<orn: t.n(c,x+2,off+(at-a)*k-.1,.09,v*.5,.004)
        t.n(c,x,off+(at-a)*k,d*k*leg,v+(7 if at%4==0 else 0),.02)
# re minör yürüyüşü: Dm Bb F C | Gm Dm A7 Dm
MC=[['D','F','A'],['Bb','D','F'],['F','A','C'],['C','E','G'],['G','Bb','D'],['D','F','A'],['A','C#','E'],['D','F','A']]
N['C#']=1; N['G#']=8
def up(names,o,lo=None):
    r=[];last=-1
    for n in names:
        x=N[n]+12*(o+1)
        while x<=last: x+=12
        r.append(x); last=x
    return r
def pad(t,c,ch,b,d,v,o=3):
    for x in up(ch,o): t.n(c,x,b,d,v,.03)
# ---------- Galata: yağmur, piyano, sürdinli trompet ----------
def k2():
    t=T(92,16); t.prog(0,32,100,60,40); t.prog(1,4,86,44,70,30); t.prog(2,59,72,84,90); t.prog(3,49,46,64,100); t.prog(4,11,50,96,90); t.prog(9,40,60,64,60)
    for b in range(16):
        c=MC[b%8]; r=up(c,2)[0]; r-=12 if r>p('F2') else 0
        t.n(0,r,b*4,1.7,88); t.n(0,r+7,b*4+2.5,.9,70); (b%2) and t.n(0,r+2,b*4+3.5,.45,62)
        v=up(c+['C' if c[0]=='D' else c[0]],4)
        for at in ((.5,2.0) if b%2 else (1.0,)): [t.n(1,x-(12 if x>p('A5') else 0),b*4+at+i*.018,1.6,50) for i,x in enumerate(v)]
        pad(t,3,c,b*4,4.1,38)
        for i in range(4): t.n(9,38,b*4+i+.0,.3,20 if i%2==0 else 34); t.n(9,51,b*4+i,.2,26); 
        t.n(9,51,b*4+1.66,.2,20); t.n(9,51,b*4+3.66,.2,22); b%4==0 and t.n(9,36,b*4,.2,40)
        if b%4==2: [t.n(4,x+12,b*4+2+i*.33,1.5,44) for i,x in enumerate(up(c,4))]
    tm(t,2,0,70,0,1,True,0,16,.4); tm(t,2,40,66,0,1,True,16,32,.4); t.save('k2',lufs=-20)
def c2():
    t=T(92,16); t.prog(0,38,96,64,10); t.prog(1,48,88,40,50); t.prog(2,59,86,82,56); t.prog(3,7,62,96,40); t.prog(4,43,96,60,40); t.prog(5,56,80,76,60); t.prog(9,25,104,64,24)
    for b in range(16):
        c=MC[b%8]; r=up(c,2)[0]; r-=12 if r>p('F2') else 0
        for at,o,v in ((0,0,112),(.75,0,80),(1.5,12,92),(2,0,100),(2.75,7,84),(3.25,10,78),(3.5,12,90)): t.n(0,r+o,b*4+at,.3,v)
        dr(t,'X..x..x...X..x..',36,114,b); dr(t,'....X..x.x..X..x',38,104,b); dr(t,'xxXxxxXxxxXxxxXx',42,58,b); b%2 and dr(t,'..............X.',46,70,b)
        q=up(c,4)
        for i in range(8): t.n(1,q[[0,2,1,2,0,2,1,2][i]],b*4+i*.5,.22,84 if i%4==0 else 62)
        for at in (.5,1.25,2.5): b%2 and [t.n(3,x,b*4+at,.14,72) for x in q]
        t.n(4,r,b*4,3.8,78)
        if b%8==0: t.n(9,49,b*4,.5,96)
        if b%4==3: [t.n(9,n,b*4+3+i*.125,.1,70+i*6) for i,n in enumerate((38,38,48,48,45,45,41,41))]
    tm(t,5,0,84,0,1,True,0,16); tm(t,2,32,96,0,1,True,0,32); t.save('c2',lufs=-17)
# ---------- Kız Kulesi: lodos; ney, alçak yaylı, uzak davul ----------
def k3():
    t=T(72,12); t.prog(0,48,64,50,100); t.prog(1,77,92,76,110); t.prog(2,46,62,40,90); t.prog(3,43,84,64,70); t.prog(4,47,84,64,100); t.prog(5,52,40,64,110)
    for b in range(12):
        c=MC[(b*1)%8] if b<8 else MC[[4,5,6,7][b-8]]; r=up(c,2)[0]; r-=12 if r>p('F2') else 0
        t.n(3,r,b*4,4.05,74); pad(t,0,c,b*4,4.1,52); b>3 and pad(t,5,c,b*4,4.1,40,4)
        t.n(4,p('D2'),b*4,.9,52); t.n(4,p('D2'),b*4+.5,.9,36)
        q=up(c,3); [t.n(2,x,b*4+1+i*.5,2,48) for i,x in enumerate([q[0],q[1],q[2],q[1]+12])]
    tm(t,1,4,74,0,1,True,0,16,.8); tm(t,1,28,72,0,1,True,16,32,.8); t.save('k3',lufs=-20)
def c3():
    t=T(144,24); t.prog(0,43,104,60,40); t.prog(1,48,92,38,56); t.prog(2,61,92,84,60); t.prog(3,52,72,64,90); t.prog(6,116,116,64,60); t.prog(5,60,96,90,70); t.prog(9,48,96,64,40)
    for b in range(24):
        c=MC[(b//1)%8]; r=up(c,2)[0]; r-=12 if r>p('F2') else 0; q=up(c,4)
        for i in range(8): t.n(0,r+(0,0,7,0,0,7,0,12)[i],b*4+i*.5,.38,100 if i in(0,3,6) else 74)
        for i in range(16): t.n(1,q[(0,1,2,1)[i%4]]+(12 if b>=16 else 0),b*4+i*.25,.2,88 if i%4==0 else 60)
        dr(t,'X..X..X...X.X...',36,108,b); dr(t,'....X.......X...',38,96,b); dr(t,'x.x.x.x.x.x.x.x.',42,46,b)
        for at in ((0,1.5,3) if b%2==0 else (0,.75,1.5,2.5,3,3.5)): t.n(6,43,b*4+at,.6,112)
        pad(t,3,c,b*4,4,60,4)
        if b%4==0: t.n(9,49,b*4,.5,104)
        if b%2==0: [t.n(2,x-12,b*4,1.4,96) for x in q]
    tm(t,5,0,96,-12,1,True); tm(t,2,64,104,0,1,True); t.save('c3',lufs=-16)
# ---------- Gizlilik ----------
def gizli():
    t=T(96,8); t.prog(0,32,96,60,40); t.prog(1,45,84,40,60); t.prog(2,71,64,84,80); t.prog(3,49,36,64,100); t.prog(9,40,64,64,50)
    for b in range(8):
        r=p('D2') if b%4<2 else p('Bb1') if b%4==2 else p('A1')
        t.n(0,r,b*4,.4,90); t.n(0,r+7,b*4+1.5,.3,70); t.n(0,r+6,b*4+2.5,.3,66); t.n(0,r,b*4+3.5,.3,60)
        for at,x in ((1,'D4'),(1.5,'F4'),(2.75,'E4'),(3.25,'G#4')): t.n(1,x,b*4+at,.2,62)
        dr(t,'x...x..x..x...x.',44,44,b); dr(t,'........X.......',37,50,b); t.n(3,p('A3'),b*4,4,36); t.n(3,p('Bb3') if b%2 else p('G#3'),b*4+2,2,34)
    for n,at,d in (('A3',8,1.5),('Bb3',9.5,.5),('A3',10,1.5),('F3',12,1),('E3',13,2.5),('D4',24,1),('C#4',25,1),('Bb3',26,.5),('A3',26.5,3)): t.n(2,n,at,d,66)
    t.save('gizli',lufs=-20)
# ---------- Karga Kraliçe: 6/8, kanat titreşimi, ksilofon ----------
def pkraliçe():
    t=T(174,32,3); t.prog(0,43,100,60,36); t.prog(1,44,92,36,60); t.prog(2,13,72,96,50); t.prog(3,61,92,84,60); t.prog(4,68,84,72,70); t.prog(6,116,104,64,50); t.prog(9,48,96,64,36)
    C=[['D','F','G#'],['D','F','G#'],['Eb','G','Bb'],['D','F','A'],['G','Bb','D'],['F','G#','B'],['E','G','Bb'],['A','C#','E']]
    for b in range(32):
        c=C[(b//2)%8]; q=up(c,4); r=up(c,2)[0]; r-=12 if r>p('F2') else 0
        t.n(0,r,b*3,.8,104); t.n(0,r+7,b*3+1.5,.4,74); b%2 and t.n(0,r,b*3+2.5,.4,84)
        for x in q: t.n(1,x,b*3,3,74)
        for i in range(6): t.n(2,q[(0,1,2,2,1,0)[i]]+(12 if b%4<2 else 0),b*3+i*.5,.2,78 if i%3==0 else 54)
        t.n(9,36,b*3,.2,108); t.n(9,38,b*3+2,.2,86); [t.n(9,42,b*3+i*.5,.1,54 if i%2 else 70) for i in range(6)]; t.n(6,45,b*3+1.5,.3,92)
        if b%8==0: t.n(9,49,b*3,.4,104)
        if b%8==7: [t.n(9,n,b*3+i*.5,.1,90+i*4) for i,n in enumerate((50,50,48,47,45,41))]
        if b%4==0: [t.n(3,x-12,b*3,1.3,104) for x in q]; [t.n(3,x-12,b*3+1.5,.4,92) for x in q]
    for i,(n,d) in enumerate((('A4',3),('G#4',1.5),('A4',1.5),('F4',6),('Bb4',3),('A4',1.5),('G4',1.5),('F4',3),('E4',3))*2):
        at=48+sum(x[1] for x in ((('A4',3),('G#4',1.5),('A4',1.5),('F4',6),('Bb4',3),('A4',1.5),('G4',1.5),('F4',3),('E4',3))*2)[:i]); t.n(4,n,at,d*.95,96)
    t.save('pkralice',lufs=-16)
# ---------- Galata kedisi: 7/8 aksak, sinsi pizzicato, sonra ağır davul ----------
def pkedi():
    t=T(124,16,3.5); t.prog(0,32,108,60,40); t.prog(1,45,92,38,56); t.prog(2,70,92,80,60); t.prog(3,60,88,90,60); t.prog(4,58,96,66,50); t.prog(6,117,104,64,50); t.prog(9,0,104,64,34)
    for b in range(16):
        B=b*3.5; r=p('D2') if b%8<4 else p('Eb2') if b%8<6 else p('C2'); q=[r+24,r+27 if b%8<4 else r+28,r+31]; hv=b>=8
        for at,o,v in ((0,0,112),(1,0,84),(2,7,92),(3,3 if b%8<4 else 4,86)): t.n(0,r+o,B+at,.45,v)
        for i,at in enumerate((.5,1.5,2.5,3)): t.n(1,q[i%3],B+at,.2,80); t.n(1,q[(i+1)%3],B+at,.2,66)
        for at,n,v in ((0,36,112),(1,42,60),(2,36,96),(2.5,42,56),(3,38,96),(1.5,64,70),(.5,60,72),(2.75,60,60),(3.25,61,64)): t.n(9,n,B+at,.1,v)
        if hv: [t.n(4,r+o,B,1.6,104) for o in (0,12)]; [t.n(4,r+o,B+2,.9,96) for o in (0,12)]; t.n(6,40,B,.5,112); t.n(6,40,B+2,.5,100); t.n(6,45,B+3,.3,90)
        if b%8==0: t.n(9,49,B,.4,96)
    M=(('D3',0,1),('F3',1,1),('E3',2,.5),('Eb3',2.5,1),('D3',3.5,2),('A2',5.5,1.5),('D3',7,1),('F3',8,1),('G#3',9,1.5),('A3',10.5,2),('G#3',12.5,.5),('F3',13,1))
    for off,c in ((0,2),(14,2),(28,3),(42,3)): [t.n(c,p(n)+(12 if c==3 else 0),off+at,d*.9,96) for n,at,d in M]
    t.save('pkedi',lufs=-16)
# ---------- Demir Kanat: makine; elektronik bas ve vuruş ----------
def pdemir():
    t=T(140,24); t.prog(0,38,108,64,8); t.prog(1,81,58,36,40,30); t.prog(2,62,84,84,50); t.prog(3,55,92,64,60); t.prog(4,90,56,64,90); t.prog(5,48,88,90,60); t.prog(9,25,116,64,20)
    for b in range(24):
        r=[p('D2'),p('D2'),p('F2'),p('C2'),p('Bb1'),p('Bb1'),p('G1'),p('A1')][b%8]; mj=(b%8)in(2,3,4,5,7)
        for i in range(16):
            if i%4!=0 or b%2: t.n(0,r+(12 if i%8==6 else 0),b*4+i*.25,.18,104 if i%4==2 else 78,.003)
        q=[r+24,r+(28 if mj else 27),r+31,r+36]
        for i in range(16): t.n(1,q[(0,2,1,3,2,1)[i%6]]+(12 if b>=16 else 0),b*4+i*.25,.12,64+(i%4==0)*20,.003)
        dr(t,'X...X...X...X...',36,120,b); dr(t,'....X.......X...',38,108,b); dr(t,'..X...X...X...X.',46,74,b); dr(t,'xxxxxxxxxxxxxxxx',42,44,b); b%2 and dr(t,'...........x..xx',54,60,b)
        for x in q[:3]: t.n(4,x,b*4,4,50)
        if b%4==0: [t.n(3,x,b*4,.8,104) for x in q[:3]]
        if b%4==3: [t.n(9,38,b*4+3+i*.125,.1,60+i*8) for i in range(8)]
    tm(t,2,32,92,0,1,True,0,32,0,.8); tm(t,5,64,96,0,1,True,0,32); t.save('pdemir',lufs=-16)
# ---------- Eski dost: hüzünlü kavga; çello, piyano, uzak davul ----------
def ppoyraz():
    t=T(104,24); t.prog(0,0,88,50,60); t.prog(1,42,108,78,76); t.prog(2,48,82,40,80); t.prog(3,43,92,60,50); t.prog(4,40,92,90,80); t.prog(6,116,100,64,70); t.prog(9,48,78,64,60)
    for b in range(24):
        c=MC[b%8]; r=up(c,2)[0]; r-=12 if r>p('F2') else 0; q=up(c,3); A=[q[0],q[2],q[1]+12,q[2]+12,q[0]+12,q[2],q[1]+12,q[2]]
        for i in range(8): t.n(0,A[i],b*4+i*.5,.9,78 if i%4==0 else 56,.016)
        t.n(3,r,b*4,2,88); t.n(3,r,b*4+2.5,1.2,70)
        if b>=4:
            for i in range(8): t.n(2,q[(0,1,2,1)[i%4]]+12,b*4+i*.5,.35,70 if i%2==0 else 52)
            for at in (0,1.5,2.5): t.n(6,41,b*4+at,.6,92 if at==0 else 70)
        if b>=8: t.n(9,38,b*4+2,.3,74); dr(t,'x.x.x.x.x.x.x.x.',42,34,b)
        if b%8==0: t.n(9,49,b*4,.6,70)
    tm(t,1,0,96,-12,1,True,0,32,.4); tm(t,4,32,92,0,1,True,0,32,.3); tm(t,1,64,100,0,1,True,0,32,.3); tm(t,4,64,84,12,1,True,0,32); t.save('ppoyraz',lufs=-17)
# ---------- Jonathan: org, koro, ana ezgi bütün ağırlığıyla ----------
def pjon():
    t=T(126,24); t.prog(0,43,108,60,40); t.prog(1,48,92,38,60); t.prog(2,61,104,84,64); t.prog(3,52,100,64,100); t.prog(4,19,70,64,90); t.prog(5,57,100,70,64); t.prog(6,116,120,64,60); t.prog(7,14,84,64,100); t.prog(9,48,104,64,40)
    for b in range(24):
        c=[x for x in CHORD[b%8]]; r=p(ROOT[b%8]+'2')-(12 if ROOT[b%8]=='G' else 0); q=[p(x) for x in c[1:]]
        for i in range(8): t.n(0,r+(0,0,12,0,0,12,0,7)[i],b*4+i*.5,.4,108 if i in(0,3,6) else 80)
        for i in range(12): t.n(1,q[(0,1,2)[i%3]]+12,b*4+i/3,.28,88 if i%3==0 else 62)
        dr(t,'X.....X.X.....X.',36,116,b); dr(t,'....X.......X...',38,104,b)
        for at in (0,.75,2,2.75,3.5): t.n(6,41,b*4+at,.5,116)
        for x in q: t.n(3,x+12,b*4,4,86); t.n(4,x,b*4,4,74)
        t.n(4,r,b*4,4,84)
        if b%2==0: t.n(7,p('D4') if ROOT[b%8]!='G' else p('G4'),b*4,3,84)
        if b%4==0: t.n(9,49,b*4,.6,110)
        if b%4==3: [t.n(9,n,b*4+2+i*.25,.1,92+i*4) for i,n in enumerate((50,50,48,48,45,45,41,41))]
    tm(t,5,0,104,-12,1,False); tm(t,2,32,108,0,1,False); tm(t,3,64,110,12,1,False); tm(t,2,64,106,0,1,False); t.save('pjon',lufs=-15)
# ---------- Anılar ----------
def ani1(): # sıcak: arp, müzik kutusu; ana ezgi majörden doğar
    t=T(80,16); t.prog(0,46,96,50,90); t.prog(1,10,72,86,100); t.prog(2,49,52,64,100); t.prog(3,73,72,76,100); t.prog(4,42,78,60,90)
    C=[['F','A','C'],['C','E','G'],['D','F','A'],['Bb','D','F'],['F','A','C'],['Bb','D','F'],['C','E','G'],['F','A','C']]
    for b in range(16):
        c=C[b%8]; q=up(c,3); A=[q[0],q[2],q[0]+12,q[1]+12,q[2]+12,q[1]+12,q[0]+12,q[2]]
        for i,x in enumerate(A): t.n(0,x,b*4+i*.5,1.8,66 if i==0 else 50,.02)
        pad(t,2,c,b*4,4.1,42); t.n(4,q[0]-12 if q[0]>p('C3') else q[0],b*4,4,56)
    W=[('A4',0,1.5),('Bb4',1.5,.5),('C5',2,2),('G4',4,1),('A4',5,1),('E4',6,2),('F4',8,1.5),('G4',9.5,.5),('A4',10,2),('D5',12,1),('C5',13,1),('Bb4',14,2),('A4',16,1.5),('C5',17.5,.5),('F5',18,2),('D5',20,1),('C5',21,1),('Bb4',22,2),('G4',24,1),('A4',25,1),('Bb4',26,1),('G4',27,1),('F4',28,4)]
    [t.n(1,p(n)+12,at,d,62,.02) for n,at,d in W]; [t.n(3,n,32+at,d*.98,74,.02) for n,at,d in W]; [t.n(1,p(n)+12,32+at+.5,d,34,.02) for n,at,d in W if d>=2]; t.save('ani1',lufs=-19)
def ani2(): # kopuş: piyano ve çello, boşluklu
    t=T(66,12); t.prog(0,0,96,54,90); t.prog(1,42,104,80,96); t.prog(2,48,56,44,110); t.prog(3,43,76,64,80)
    for b in range(12):
        c=MC[b%8] if b<8 else MC[4+b-8]; q=up(c,3); r=q[0]-12
        t.n(0,r,b*4,3.8,64); [t.n(0,x,b*4+1+i*.5,2.4,50,.03) for i,x in enumerate((q[1],q[2],q[0]+12))]; b%2 and t.n(0,q[2]+12,b*4+3,1.2,44)
        pad(t,2,c,b*4,4.1,42); b>3 and t.n(3,r-12 if r>p('F2') else r,b*4,4,60)
    tm(t,1,0,90,-12,1,True,0,16,.3); tm(t,1,20,94,-12,1,True,16,32,.3); t.save('ani2',lufs=-19)
# ---------- Son uçuş ----------
def son1(): # onu taşırken
    t=T(70,16); t.prog(0,0,94,54,96); t.prog(1,42,92,82,100); t.prog(2,49,60,44,110); t.prog(3,46,54,90,100); t.prog(4,43,72,64,90)
    C=[['Bb','D','F'],['F','A','C'],['G','Bb','D'],['D','F','A'],['Bb','D','F'],['F','A','C'],['C','E','G'],['D','F','A']]
    for b in range(16):
        c=C[b%8]; q=up(c,3); A=[q[0],q[2],q[1]+12,q[2]]
        for i,x in enumerate(A): t.n(0,x,b*4+i,2,60 if i==0 else 46,.03)
        pad(t,2,c,b*4,4.2,44 if b<8 else 56); t.n(4,q[0]-12,b*4,4,58); b>=8 and [t.n(3,x+12,b*4+.5+i*.5,2,42) for i,x in enumerate(q)]
    M1=[('D5',0,3),('C5',3,1),('A4',4,4),('Bb4',8,2),('A4',10,1),('G4',11,1),('A4',12,4),('D5',16,2),('F5',18,2),('E5',20,1),('C5',21,3),('G4',24,2),('A4',26,2),('D4',28,4)]
    [t.n(0,n,at,d,72,.02) for n,at,d in M1]; [t.n(1,p(n)-12,32+at,d*.98,92,.02) for n,at,d in M1]; t.save('son1',lufs=-19)
def son2(): # o susunca: tek piyano, sonra şafak bütün yaylılarla
    t=T(66,30); t.prog(0,0,98,58,96); t.prog(1,48,96,40,110); t.prog(2,52,74,64,120); t.prog(3,42,98,84,100); t.prog(4,60,80,76,100); t.prog(5,43,92,64,90); t.prog(6,47,96,64,110); t.prog(7,40,84,96,110)
    C=[['Bb','D','F'],['F','A','C'],['G','Bb','D'],['D','F','A'],['Bb','D','F'],['F','A','C'],['C','E','G'],['D','F','A']]
    for n,at,d in (('D5',4,4),('A4',8,4),('F4',13,3),('E4',16,2),('D4',18,6)): t.n(0,n,at,d,52,.02)
    for b in range(6,28):
        c=C[(b-6)%8]; q=up(c,3); g=min(1,(b-6)/10); e=1 if b<24 else max(.3,1-(b-23)*.2)
        for i,x in enumerate((q[0],q[2],q[1]+12,q[2],q[0]+12,q[2],q[1]+12,q[2])): t.n(0,x,b*4+i*.5,1.4,(48+18*g)*e,.02)
        if b>=8: pad(t,1,c,b*4,4.2,(46+44*g)*e); pad(t,1,c,b*4,4.2,(40+44*g)*e,4); t.n(5,q[0]-12,b*4,4.1,(56+36*g)*e)
        if b>=14: pad(t,2,c,b*4,4.2,(60+20*g)*e,4)
        if b in (14,18,22): t.n(6,p('D2'),b*4,2,100); [t.n(6,p('D2'),b*4-1+i*.125,.12,40+i*7) for i in range(8)]
    M1=[('D5',0,3),('C5',3,1),('A4',4,4),('Bb4',8,2),('A4',10,1),('G4',11,1),('A4',12,4),('D5',16,2),('F5',18,2),('E5',20,1),('C5',21,3),('G4',24,2),('A4',26,2),('D5',28,4)]
    [t.n(3,p(n)-12,24+at,d*.98,88,.02) for n,at,d in M1]; [t.n(c,p(n)+o,56+at,d*.98,v,.02) for n,at,d in M1 for c,o,v in ((7,12,92),(4,-12,84),(1,0,96))]
    for n,at,d in (('A4',90,4),('F4',95,3),('D4',99,6),('D3',104,10),('A3',104,10)): t.n(0,n,at,d,50,.02)
    t.save('son2',False,3,-18)
def jenerik(): # tek piyano
    t=T(58,16); t.prog(0,0,104,62,100); t.prog(1,49,34,64,120)
    C=[['Bb','D','F'],['F','A','C'],['G','Bb','D'],['D','F','A'],['Bb','D','F'],['F','A','C'],['A','C#','E'],['D','F','A']]
    for b in range(16):
        c=C[b%8]; q=up(c,3); t.n(0,q[0]-12,b*4,3.6,54,.03); [t.n(0,x,b*4+1+i,2.2,42,.04) for i,x in enumerate((q[1],q[2],q[1]))]; b>7 and pad(t,1,c,b*4,4.2,34)
    tm(t,0,0,62,0,1,True,0,32); tm(t,0,36,54,12,1,True,0,14); tm(t,0,50,52,0,1,True,24,32); t.save('jenerik',lufs=-21)
# ---------- Bölüm geçişleri: köprü (boşalan sürü) ve Boğaz (Çağrı) ----------
def yol1(): # piyano yalnız yürür, çello ezgiyi yarım bırakır
    t=T(69,16); t.prog(0,0,100,56,96); t.prog(1,42,98,80,100); t.prog(2,49,54,44,112); t.prog(3,46,50,92,100)
    C=[['D','F','A'],['Bb','D','F'],['G','Bb','D'],['A','C#','E'],['D','F','A'],['F','A','C'],['Bb','D','F'],['A','C#','E']]
    for b in range(16):
        c=C[b%8]; q=up(c,3); t.n(0,q[0]-12,b*4,3.8,58,.03)
        for i,x in enumerate((q[0],q[2],q[1]+12,q[2])): t.n(0,x,b*4+i+.5,1.8,44+(4 if b>7 else 0),.03)
        b>3 and pad(t,2,c,b*4,4.2,38 if b<8 else 50); b>=8 and b%2==0 and [t.n(3,x+12,b*4+2+i*.5,2,38) for i,x in enumerate(q)]
    tm(t,1,16,88,-12,1,True,0,12,.2); tm(t,1,32,94,-12,1,True,0,30,.2); t.save('yol1',lufs=-19)
def yol2(): # tek nota hiç susmaz; koro yarım ses yanından sürtünür
    t=T(76,16); t.prog(0,43,104,64,90); t.prog(1,52,84,50,120); t.prog(2,47,108,64,100); t.prog(3,49,64,84,110); t.prog(4,14,52,96,120)
    for b in range(16):
        t.n(0,p('D2'),b*4,4.1,78); t.n(0,p('A2'),b*4,4.1,54); t.n(1,p('D4'),b*4,4.2,58+b)
        if b%4 in (1,3): t.n(1,p('Eb4'),b*4+1,2.9,50+b)
        if b>=4: [t.n(2,p('D2'),b*4+x,.4,v) for x,v in ((0,86),(1.5,56),(2,70),(3.5,60))]
        if b>=8: pad(t,3,(['D','F','A'],['Bb','D','F'],['G','Bb','D'],['A','C#','E'])[b%4],b*4,4.2,56)
        if b%4==0: t.n(4,p('D5'),b*4+2,3,52)
    tm(t,3,32,84,-12,1,True,0,30); t.save('yol2',lufs=-19)
os.makedirs(TMP,exist_ok=True); H=(yol1,yol2,kesif,catisma,patron,k2,c2,k3,c3,gizli,pkraliçe,pkedi,pdemir,ppoyraz,pjon,ani1,ani2,son1,son2,jenerik,kisa)
[f() for f in H if len(sys.argv)<2 or f.__name__ in sys.argv[1:]]
