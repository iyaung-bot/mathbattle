"""캐릭터 11명을 assets/models.bin + faces.webp 로 묶는다"""
import numpy as np,json,struct,cv2
from base import N,A
TS=512; at=np.zeros((1024,3072,3),np.uint8); meta={}; data=b''
O='bear squirrel cat dino slime robot penguin bunny kid chick fairy'.split()
for i,n in enumerate(O):
    z=np.load(f'out/{n}.npz'); at[i//6*TS:i//6*TS+TS,i%6*TS:i%6*TS+TS]=cv2.imread(f'out/{n}.png'); uv=(z['uv']+[i%6,i//6])/[6,2]; v=z['v']; V=np.zeros(len(v),dtype=[('p','<i2',3),('g','<i2'),('n','i1',3),('ao','u1'),('c','u1',4),('uv','<u2',2),('b','u1',4)]); assert V.itemsize==24
    V['p']=np.round(np.clip(v*8192,-32767,32767)); V['g']=32767; V['n']=np.round(z['hn']*127); V['ao']=255; V['c']=[255,255,255,5*32+8]; V['uv']=np.round(np.clip(uv,0,1)*65535); V['b'][:,0]=z['b0'];V['b'][:,1]=z['b1'];V['b'][:,2]=np.round(z['w']*255)
    assert np.abs(v).max()<4; a=len(data); data+=V.tobytes(); f=len(data); F=z['f'].astype('<u2').tobytes(); data+=F; data+=b'\0'*(-len(data)%4); meta[n]=[[a,len(v),f,len(z['f'])]]; print(n,len(v),len(z['f']),round(float(z['k']),3))
h=json.dumps(meta).encode(); h+=b' '*(-len(h)%4); open(A+'models.bin','wb').write(struct.pack('<I',len(h))+h+data)
from PIL import Image; Image.fromarray(at[...,::-1]).save(A+'faces.webp',quality=86,method=6)
