# A stereo toy orchestra, with game sounds timed to the fixed-step simulation.
from pathlib import Path
import os,json
import numpy as np, soundfile as sf
os.chdir(Path(__file__).parent)
R=48000
N=R*74
rng=np.random.default_rng(412)
tau=np.pi*2
bg=np.zeros((N,2),np.float32)
fx=np.zeros_like(bg)
def put(t,x,pan=0,dst=bg):
 i=round(t*R)
 if i>=N:return
 x=x[:N-i]
 dst[i:i+len(x),0]+=x*np.sqrt(1-pan)
 dst[i:i+len(x),1]+=x*np.sqrt(1+pan)
def clock(d):return np.arange(round(R*d))/R
def tone(st,key,d,v,mode='wood',pan=0,dst=bg):
 t=clock(d);f=440*2**((key-69)/12)
 p=f*tau*t
 if mode=='bass':
  y=np.sin(p)+.48*np.sin(2*p)+.21*np.sin(3*p)*np.exp(-9*t)
  e=np.exp(-3*t/d)*np.minimum(1,60*t)
 elif mode=='pluck':
  e=np.exp(-6*t/d)*np.minimum(1,500*t)
  y=np.sin(p+.15*np.sin(2*p))+.5*np.sin(2.004*p)+.33*np.cos(3.002*p)*np.exp(-6*t)+.17*np.sin(4.006*p)
 elif mode=='string':
  e=np.sin(np.pi*t/d)**.83;p+=.23*np.sin(33*t)
  y=np.sin(p)+.69*np.sin(1.004*p)+.37*np.sin(2.01*p)+.13*np.sin(p*3.008)
 elif mode=='flute':
  e=np.minimum(1,t*19)*np.minimum(1,(d-t)*7)
  p+=.11*np.sin(32*t)+.63*np.exp(-55*t)
  y=np.sin(p)+.19*np.sin(2*p)+.18*np.sin(3*p)+.013*rng.normal(size=len(t))
 elif mode=='chime':
  e=np.minimum(1,t*180)*np.exp(-4.7*t/d)
  y=np.sin(p)+.34*np.cos(2.01*p)*np.exp(-4*t)+.1*np.cos(4.11*p)
 else:
  e=np.minimum(1,t*300)*np.exp(-6*t/d)
  y=np.sin(p+.4*np.sin(p*2.01)*np.exp(-12*t))+.37*np.sin(3.99*p)*np.exp(-18*t)
 x=v*e*y*np.minimum(1,60*(d-t))
 put(st,x,pan,dst)
 if mode!='bass':
  put(st+.1875,x*.13,-pan,dst);put(st+.375,x*.063,pan,dst)
def air(start,d,amp,w=9,pan=0):
 t=clock(d);x=np.convolve(rng.normal(size=len(t)),np.ones(w)/np.sqrt(w),'same')
 put(start,x*amp*np.sin(np.pi*t/d)**2,pan,fx)
def bump(s,vol):
 t=clock(.32);put(s,np.sin(tau*(60*t+2.85*(1-np.exp(-51*t))))*np.exp(-16*t)*np.minimum(t*400,1)*vol)
def snap(st,v):
 for a in [0,.011,.026]:
  t=clock(.155);x=np.convolve(rng.normal(size=len(t)),[.32,.63,.32],'same')
  put(st+a,v*x*np.exp(-31*t),-.24)
 tone(st,64,.16,v*2.2,'wood',-.3)
def sweep(st,d,f1,f2,amp,pan=0):
 t=clock(d);p=tau*t*(f1+(f2-f1)*t/(2*d))
 put(st,amp*np.sin(np.pi*t/d)**1.4*(np.sin(p)+.26*np.sin(2*p)),pan,fx)
def gliss(st,pitches,gap=.076,v=.079):
 for i,key in enumerate(pitches):
  tone(st+i*gap,key,.89,v,'chime',(-1)**i*.32,fx)
# D major, B minor chase, then a recapitulation of the opening theme.
chords={'D':[38,57,62,66,69],'G':[43,55,59,62,69],'A':[45,57,61,64,69],
 'B':[35,54,59,62,66],'E':[40,55,59,62,64],'F':[42,54,57,61,66],'X':[42,54,58,61,64]}
seq='D G D A D G B A G A D B E B G A B G E X G A D G B A B F G A D B G A D G D'.split()
themes=[
 [74,78,81,83,81,78,76,74],[79,83,86,85,83,81,79,76],
 [78,76,74,69,74,76,78,81],[73,76,81,83,81,76,73,69]]
motif={'D':themes[0],'G':themes[1],'A':themes[3],'B':[71,74,78,81,78,74,73,71],
       'F':[73,78,81,85,81,78,76,73],'E':[76,79,83,86,83,81,79,76],'X':[70,73,76,82,78,76,73,70]}
for j,key in enumerate(seq):
 st=j*2;b,*h=chords[key];notes=motif[key]
 if j==34:notes=themes[2]
 chase=16<=j<22 or 26<=j<29
 drums=4<=j<12 or 16<=j<30
 soft=j>=30 or j in [0,1,12,13,14,15]
 for i,n in enumerate(h):
  tone(st+i*.025,n,2.48,.017 if soft else .010,'string',(-1)**i*.47)
 for i in range(8):
  s=st+i*.25+.015*(i%2)
  if chase:
   tone(s,h[[0,2,1,2,0,1,2,3][i]]-12,.39,.069 if i%2==0 else .046,'pluck',-.36)
   tone(s+.01,h[i%4],.45,.041,'wood',.52)
  elif j!=36:
   tone(s,h[[0,1,3,2,0,2,1,2][i]],.86,.038 if i%2 else .058,'pluck',-.46 if i%3 else .38)
  if drums:
   t=clock(.093);put(s+.015,np.diff(rng.normal(size=len(t)+1))*np.exp(-59*t)*(.012 if i%2 else .008),.46)
 if drums:
  for beat in ([0,.75,1,1.75] if chase else [0,1]):bump(st+beat,.134)
  for beat in [.5,1.5]:snap(st+beat,.024)
 if j==16 or j==26:bump(st,.25)
 for i in range(4 if chase else 2):
  tone(st+i*(.5 if chase else 1),b+[0,7,0,12][i],.71 if chase else 1.39,.091,'bass')
 if j==36:
  gliss(72,[62,69,74,78,81,86],.098,.081)
  continue
 if chase:
  for i in [0,3,5,6]:tone(st+i*.25,notes[i]-12,.36,.071,'wood',.1)
  if j%2==1:
   for i in [4,5,6,7]:tone(st+i*.25,notes[7-i],.49,.049,'chime',.26)
 else:
  mode='flute' if j in [2,3,8,9,10,11,22,23,24,25,30,31,32,33] else 'chime'
  for i,d in ([(0,.37),(2,.31),(3,.28),(4,.72),(7,.27)] if j%2==0 else [(0,.75),(3,.36),(4,.47),(6,.56)]):
   tone(st+i*.25,notes[i],d if mode=='flute' else d*2.2,.052 if mode=='flute' else .071,mode,.23)
  if j in [4,6,10,14,23,32]:
   for i in range(3):tone(st+1.25+i*.25,h[3-i]+12,.55,.044,'wood',-.37)
# Accents at real gameplay events. Separate left/right tones for the two characters.
events=json.load(open('../work/cues.json'))['events']
for st,e,i in events:
 pan=0 if i<0 else .47*(2*i-1)
 if e=='jump':sweep(st,.18,280+i*90,700+i*140,.048,pan)
 if e=='double':sweep(st,.22,570,1210,.049,pan)
 if e=='land':tone(st,48+i*5,.16,.07,'wood',pan,fx)
 if e=='star':gliss(st,[81,86,90],.084,.08)
 if e=='checkpoint':gliss(st,[78,81,86],.08,.064)
 if e in ['corn','pad']:tone(st,76+i*5,.52,.082,'chime',pan,fx)
 if e=='back':sweep(st,.45,230,46,.13);air(st,.3,.035,22)
 if e in ['seed','petal']:sweep(st,.37,360+i*210,1070+i*240,.062,pan)
 if e=='bloom':gliss(st,[62,69,74,78,81]);bump(st,.16)
 if e=='guard':gliss(st,[54,66,73],.13)
 if e=='unlock':gliss(st,[66,69,74,76,81],.095,.078)
 if e=='win':air(st,.62,.03,32);gliss(st+.2,[74,78,81,86,90],.09,.06)
for st in [1.99,4,7,9,11.5,17,25,32,35,39,44,48,52,54,58.5,60,65,70]:
 air(st-.25,.48,.037,16,.12);bump(st,.112)
for st in [7,7.24,7.46,7.7,7.92,8.12,8.36]:tone(st,72+int((st-7)*10),.31,.07,'wood',0,fx)
for i in range(11):tone(25.5+i*.5,74+(i%2)*4,.1,.08,'wood',(-1)**i*.48,fx)
for i in [36.81,41.76]:
 t=clock(.93);p=tau*172*t+2.4*np.sin(t*47)
 for k in [1,2,3]:put(i,np.sin(p*k)*np.sin(np.pi*t/.93)**2*.021,.25,fx)
for i in [44.08,47.68,50.8,67.83]:air(i,1.43,.018,46)
for i in [52.7,55,56.22,57.27]:sweep(i,.21,147,340,.094)
# Soft lead-in and tail for headphones.
gain=np.interp(np.arange(N)/R,[0,.08,31.8,32,43,44,60,68,72.45,73.95],[.2,1,1,.88,.88,1,1,.84,.83,0])[:,None]
sf.write('../work/quest.wav',np.tanh((bg+fx)*gain*1.27),R,subtype='PCM_24')
