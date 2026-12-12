import numpy as np, wave
from scipy.signal import butter,sosfilt,fftconvolve
sr=48000; rng=np.random.default_rng(314)
mix=np.zeros((sr*30,2));tau=2*np.pi
def sound(start,dur,vol,fn,pan=0,attack=.01,release=.04):
 i=round(start*sr);n=min(round(dur*sr),len(mix)-i);t=np.arange(n)/sr
 wave1=fn(t)*vol*np.minimum(1,t/attack)*np.minimum(1,(n/sr-t)/release)
 mix[i:i+n]+=wave1[:,None]*np.sqrt([1-pan,1+pan])
def noise(t,lo,hi):
 a=sosfilt(butter(3,[lo,hi],btype='bandpass',fs=sr,output='sos'),rng.normal(size=len(t)));return a/(a.std()+1e-8)
def note(at,m,v=.1,d=4,pan=0,pad=False):
 f=440*2**((m-69)/12)
 def fn(t):
  p=t*tau*f
  if pad:return (.5*np.sin(p)+.31*np.sin(p*1.004)+.24*np.sin(p*.996)+.092*np.sin(2*p))*(1+.12*np.sin(4*t))
  return (np.sin(p)+.29*np.sin(2.001*p)*np.exp(-2*t)+.116*np.sin(3.012*p)+.105*np.sin(5.04*p)*np.exp(-4*t))*np.exp(-t*4/d)+.025*noise(t,550,2600)*np.exp(-44*t)
 sound(at,d,v,fn,pan,.92 if pad else .006,.96 if pad else .16)
for i,(a,d,ch) in enumerate([(0,6,[38,45,53,64]),(4.8,5.3,[34,41,50,57]),(8.7,5.2,[41,48,57,64]),(12.3,4.7,[36,43,52,62]),(15.8,4.8,[34,41,53,57]),(19,3.66,[33,45,52,61]),(23.72,6.28,[38,45,54,57,64,69])]):
 for j,m in enumerate(ch):note(a+.063*j,m,.049 if j<3 else .025,d-.07*j,(-1)**j*.41,True)
for i,(t,m) in enumerate([(1,69),(2.33,76),(4.91,77),(5.72,76),(6.3,74),(7.78,69),(9,53),(9.7,60),(10.3,65),(11,69),(12.6,67),(13.22,72),(14.3,76),(15.54,74),(16.63,69),(17.51,65),(18.89,62),(20.18,61),(21.49,57),(24,50),(24.16,57),(24.28,62),(24.54,69),(25.42,76),(26.3,78),(27.09,81),(28.48,74)]):
 note(t,m,.086 if m<75 else .058,4.2,.3*np.sin(i))
sound(0,30,.012,lambda t:noise(t,95,470)*(.68+.29*np.sin(1.67*t)),0,.8,1.3)
def chirp(a,d,f,b,v,p=0):
 sound(a,d,v,lambda t:np.sin(tau*(f*t+(b-f)*t*t/(2*d)))+.21*np.sin(tau*(f*t+(b-f)*t*t/(2*d))*2),p,.018,.036)
def hit(a,f,v,p=0):
 sound(a,.35,v,lambda t:(np.sin(tau*f*t)*np.exp(-19*t)+noise(t,800,4500)*.55*np.exp(-60*t)),p,.001)
for a,d,p in [(3.57,.79,-.22),(4.79,.72,-.07),(12.62,.81,-.3),(14.21,.8,-.25),(15.54,1.94,.2),(22.62,.62,-.28)]:
 sound(a,d,.018,lambda t:noise(t,470,1380)*np.sin(np.pi*t/d),p)
 chirp(a,d,322,106,.019,p);hit(a+d,191,.037,p)
chirp(3.75,.18,485,730,.046);chirp(4,.31,742,887,.039)
sound(9,3.45,.036,lambda t:noise(t,64,365)*np.sin(t*np.pi/3.45)*(.73+.21*np.sin(t*58)))
for i in range(24):hit(9+3.37*np.arccos(1-2*(i+.5)/24)/np.pi,85,.017)
hit(17.45,96,.24,.38);hit(17.53,334,.1,.38)
for i in range(7):chirp(17.48+i*.15,.117,426+i*81,461+i*81,.028,.4)
for i in range(4):chirp(17.77+1.45*i,.22,593-i*81,477-i*81,.052,-.35)
hit(19.53,58,.26);sound(19.46,2.28,.061,lambda t:noise(t,38,189)*(.82+.14*np.cos(64*t)),0,.25,.36)
sound(19.63,2.22,.019,lambda t:noise(t,1200,4600),0,.52,.55)
chirp(19.7,1.91,72,152,.046)
hit(21.63,52,.21);chirp(22.26,.51,720,91,.053,-.29);hit(23.33,116,.076,-.18)
for i,m in enumerate([81,86,88,93,90,97,93,100]):note(24.69+i*.376,m,.018,2,.62-.17*i)
for j in range(2):
 t=np.arange(sr*2)/sr;ir=rng.normal(size=t.size)*np.exp(-4.1*t)*(t>.028)
 ir*=.224/np.linalg.norm(ir);mix[:,j]+=fftconvolve(mix[:,j],ir)[:len(mix)]
mix*=np.clip(np.arange(len(mix))[::-1]/(sr*1.16),0,1)[:,None]
mix=np.tanh(mix*2.45);mix*=.88/abs(mix).max()
print('rms',np.mean(mix**2)**.5)
with wave.open('score.wav','wb') as f:
 f.setparams((2,2,sr,0,'NONE',''));f.writeframes((mix*32767).astype('<i2').tobytes())
