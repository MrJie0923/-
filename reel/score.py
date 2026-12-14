from read import *
import json,soundfile as sf
plan=json.load(open('edit.json',encoding='utf8'))
sr=48000
N=int(sr*plan['duration'])
T=np.arange(N)/sr
def track():return np.zeros((N,2),dtype='float32')
vo,music,sfx=track(),track(),track()
def put(dst,t,x,pan=0):
 i=round(sr*t); x=x[:N-i]
 dst[i:i+len(x),0]+=x*(1-pan)**.5
 dst[i:i+len(x),1]+=x*(1+pan)**.5
def tm(d):return np.arange(int(sr*d))/sr
rng=np.random.default_rng(23)
tau=np.pi*2
for st,a in zip(plan['vo'],voices()):
 a=np.copy(a)
 a[:600]*=np.linspace(0,1,600)
 a[-1600:]*=np.linspace(1,0,1600)
 a=.118*a/np.sqrt(np.mean(a**2))
 put(vo,st,np.tanh(a*1.2)*.89)
room=read('work/room.wav')
def location(st,offset,d,gain):
 t=tm(d); x=room[round(offset*sr):round(offset*sr)+len(t)]
 x=x-np.roll(x,7)*.77
 put(sfx,st,np.tanh(gain*x)*np.minimum(1,17*np.minimum(t,d-t))*.32)
location(0,4.62,1.56,8)
location(3,2.5,6.9,5)
location(10,17.1,1.74,9)
location(39.61,5.1,1.57,8)
location(48.64,24.7,5.25,4)
def note(st,n,d,v,kind='bell',pan=0,dst=music):
 t=tm(d);p=tau*440*2**((n-69)/12)*t
 if kind=='bass':
  x=np.sin(p)+.32*np.sin(2*p)+.18*np.sin(3*p)
  env=np.minimum(t*52,1)*np.exp(-2.6*t/d)
 elif kind=='bell':
  x=np.sin(p+.32*np.sin(3.003*p)*np.exp(-15*t))+.42*np.sin(p*2.005)*np.exp(-8*t)+.14*np.cos(4.11*p)
  env=np.minimum(t*270,1)*np.exp(-5*t/d)
 elif kind=='pick':
  x=(np.sin(p)+.65*np.sin(p*2.003)+.35*np.sin(p*3.002)+.26*np.sin(p*4.006)*np.exp(-17*t))*(1+.08*np.cos(32*t))
  env=np.minimum(t*390,1)*np.exp(-6*t/d)
 else:
  x=np.sin(p+.09*np.sin(32*t))+.38*np.sin(p*2.002)
  env=np.minimum(t*3,1)*np.minimum((d-t)*2,1)
 x*=env*np.minimum(1,(d-t)*70)*v
 put(dst,st,x,pan)
 if st+.18<54:put(dst,st+.178,x*.135,-pan)
def air(st,d,v,pan=0,rise=False):
 t=tm(d);x=rng.normal(size=len(t))
 x=np.convolve(x,np.ones(19)/5,'same')
 env=(np.sin(np.pi*t/d)**2 if rise else np.minimum(1,450*t)*np.exp(-7*t/d))
 put(sfx,st,x*env*v,pan)
def thump(st,v):
 t=tm(.285);put(music,st,v*np.sin(tau*(57*t+2.8*(1-np.exp(-38*t))))*np.exp(-16*t)*np.minimum(1,450*t))
def pop(st,n=470,v=.075,pan=0):
 t=tm(.19);put(sfx,st,v*np.sin(tau*(n*t-n*.63*t*np.exp(-21*t)))*np.exp(-23*t)*np.minimum(1,t*490),pan)
def ping(st,ns,g=.085,v=.075):
 for j,n in enumerate(ns):note(st+g*j,n,.85,v,'bell',(-1)**j*.25,sfx)
# Fingerpicked chords and a small, recurring music-box phrase at 120 bpm.
C=[(38,57,62,66,69),(33,57,61,64,71),(35,54,59,62,66),(31,55,59,62,69),
   (40,55,59,62,66),(33,57,61,64,69),(38,57,62,66,73),(31,55,59,62,66)]
ch=[0,0,1,2,3,4,5,0,3,4,5,0,1,1,2,3,0,1,2,3,4,5,0,3,4,5,0]
for j,c in enumerate(ch):
 if j in [0,12,13,22]:continue
 st=j*2;b,*tri=C[c]
 for z,i in enumerate([0,2,1,3,1,2,0,2]):
  u=st+z*.25+.018*(z%2)
  note(u,tri[i],1,.035 if z%2==0 else .021,'pick',.29*(-1)**z)
 if j>=4:
  for k,n in enumerate(tri):note(st+.04*k,n,2.1,.008,'pad',.5*(-1)**k)
 note(st,b,1.6,.061,'bass')
 if j in range(5,22):note(st+1.19,b+7,1,.034,'bass')
 if j in range(5,22):
  for i in [0,1.03]:thump(st+i,.077)
  for i in [.5,1.5]:
   air(st+i,.17,.032,-.14)
   note(st+i,63,.1,.022,'pick',.23)
  for i in range(4):
   t=tm(.08);put(music,st+.264+i*.5,np.diff(rng.normal(size=len(t)+1))*.005*np.exp(-70*t),.36)
 if j in [1,3,6,8,10,14,16,18,20,23]:
  for k,n in enumerate([tri[1]+12,tri[2]+12,tri[3]+12,tri[2]+12]):
   note(st+[.02,.38,.78,1.54][k],n,1.16,.026,'bell',.32*(-1)**k)
for st in [1.62,9.96,12.78,16.2,19.16,21.65,24.06,28.42,30.5,32.25,35.72,39.47,41.2,44.61,46.43]:
 air(st-.12,.225,.011,.14,True)
thump(1.71,.29);ping(1.72,[57,64,69,76])
for st in [10,10.4,10.82,12.08,12.38,12.64,30.65,31.02,31.34,31.74]:
 air(st,.18,.034);pop(st,410+int(st*1000)%320,.066)
for i in range(21):air(14.8+i*.08,.055,.026)
ping(16.33,[81,86])
for st in [19.87,20.67,21.49,22.88]:pop(st,595)
for j in range(4):pop(24.83+j*.32,540+j*92,.099,j*.29-.47)
note(26.24,46,.52,.085,'pick',.15,sfx);note(26.49,43,.7,.09,'pick',-.2,sfx)
ping(28.56,[74,78,81,86])
ping(33.9,[78,81,86],.07,.06)
ping(36.48,[57,69,76]);ping(37.18,[77,81,84])
ping(38.42,[69,76,81,85,88])
for j in range(3):
 note(41.52+j*.54,50+j*3,.49,.095,'pick',.36*(-1)**j,sfx)
air(43.6,.86,.019,0,True)
ping(44.69,[62,69,74,78,81,86],.08,.081)
ping(47.7,[81,85,86],.11,.044)
ping(52.87,[74,78,81,86],.106,.048)
gain=np.interp(T,[0,2,3,10,16,18,23.8,24.12,27.8,28.4,39,39.7,41.1,43.74,44,45,48,50.7,52.83,53,54],[.6,1,.72,.83,.89,1,1,0,0,1,.97,.39,.7,.96,0,.6,.75,.38,.33,.62,0])
def save(name,x):
 x*=np.minimum(1,(54-T)*4)[:,None]
 sf.write('work/'+name+'.wav',np.tanh(x),sr,subtype='PCM_24')
save('bed',music*gain[:,None]+sfx)
save('mix',vo+music*gain[:,None]+sfx)
