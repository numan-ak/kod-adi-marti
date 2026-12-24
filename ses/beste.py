# Kod Adı Martı müzikleri: nota burada, sesler FluidR3 GM (MIT). Çalıştır: python3 ses/beste.py
import mido, random, subprocess, os, sys
SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'; OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'muzik'); TMP='/tmp/mz'; R=random.Random(7)
N={'C':0,'Db':1,'D':2,'Eb':3,'E':4,'F':5,'F#':6,'G':7,'Ab':8,'A':9,'Bb':10,'B':11}
def p(s): return N[s[:-1]]+12*(int(s[-1])+1)
class T:
    def __init__(s,bpm,bars): s.bpm,s.bars,s.ev=bpm,bars,[]; s.ch={}
    def prog(s,c,pr,vol=100,pan=64,rev=50,ex=0): s.ch[c]=(pr,vol,pan,rev,ex)
    def n(s,c,note,b,d,v,hum=.012):
        if isinstance(note,str): note=p(note)
        b+=R.uniform(-hum,hum); v=max(1,min(127,int(v+R.uniform(-5,5)))); s.ev.append((b,c,note,d,v))
    def bend(s,c,note,b,d,v,frm): s.n(c,note+0,b,d,v); s.ev.append((b,c,'bend',frm,.16))
    def save(s,name,loop=True,tail=0,lufs=-17,br='112k'):
        L=s.bars*4; M=[]; tk=480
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
    t.save('kesif',lufs=-19)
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
    tema(t,5,32,96); t.save('catisma',lufs=-16)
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
    tema(t,5,32,108,-12); t.save('patron',lufs=-15)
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
os.makedirs(TMP,exist_ok=True); [f() for f in (kesif,catisma,patron,ani,kisa)]
