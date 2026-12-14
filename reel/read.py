from pathlib import Path
import numpy as np,subprocess,os
os.chdir(Path(__file__).parent)
def read(f,rate=48000):
 return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(f),'-ac','1','-ar',str(rate),'-f','f32le','-']),np.float32)
def voices():
 for i in range(21):
  a=read('work/vo%02d.mp3'%i)
  j=np.where(abs(a)>.009)[0]
  yield a[max(0,j[0]-2100):j[-1]+4000]
if __name__=='__main__':
 t=0
 for i,a in enumerate(voices()):
  cuts=np.where(abs(a)>.01)[0]
  print(i,round(t,2),round(len(a)/48000,2), [(round(cuts[j]/48000,2),round(cuts[j+1]/48000,2)) for j in np.where(np.diff(cuts)>6400)[0]])
  t+=len(a)/48000+.28
 print(t)
