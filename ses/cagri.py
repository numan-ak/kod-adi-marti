# Çağrı: martı çığlığından geriye kalan, içi boşaltılmış ses. Kendi üretimimiz
import numpy as np, subprocess, os
SR=44100; D=7.5; n=int(SR*D); t=np.arange(n)/SR; R=np.random.default_rng(4); O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'efekt','cagri.mp3')
def ses(f0,det,ph):
    f=f0*(1+det+.006*np.sin(2*np.pi*4.6*t+ph)); f=f*np.interp(t,[0,.9,2.2,5.5,7.5],[.84,1.06,1,1,.80]); x=2*np.pi*np.cumsum(f)/SR+ph
    return sum(a*np.sin(k*x) for k,a in ((1,1),(2,.62),(3,.42),(4,.20),(5,.12),(6,.06)))
s=sum(ses(f,d,p)*g for f,g in ((146.8,.9),(220,.55),(293.7,.5),(311.1,.20)) for d,p in ((-.006,0),(.004,1.7),(.009,3.1)))
F=np.fft.rfft(s); q=np.fft.rfftfreq(n,1/SR); F*=.25+1.6*np.exp(-((q-620)/170)**2)+1.0*np.exp(-((q-1080)/200)**2); F*=1/(1+(q/2400)**4); s=np.fft.irfft(F,n)
s+=np.sin(2*np.pi*55*t+.6*np.sin(2*np.pi*.5*t))*np.abs(s).max()*.5
s*=np.interp(t,[0,1.3,4.6,7.5],[0,1,.85,0])**1.4
L=int(SR*2.4); ir=R.standard_normal(L)*np.exp(-np.arange(L)/SR*2.1); m=n+L; w=np.fft.irfft(np.fft.rfft(s,m)*np.fft.rfft(ir,m),m); s=np.pad(s,(0,L)); s=s/np.abs(s).max()+w/np.abs(w).max()*.6; s*=10**(-3/20)/np.abs(s).max()
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','64k',O],input=s.astype(np.float32).tobytes(),check=True)
