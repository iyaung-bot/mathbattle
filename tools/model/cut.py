"""characters/ 그림에서 배경을 지우고(BiRefNet) 깊이를 읽는다(Depth Anything V2) → .work/v
사용: python3 cut.py [영어이름,…]   (이름은 base.py의 N)"""
import os, sys, numpy as np, cv2, onnxruntime as ort, urllib.request
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__)); os.makedirs(H+'/.work/v',exist_ok=True); os.chdir(H+'/.work'); R=H+'/../../characters/'
URL={'bi.onnx':'https://github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx','dav2b.onnx':'https://github.com/fabio-sim/Depth-Anything-ONNX/releases/download/v2.0.0/depth_anything_v2_vitb.onnx'}
for f,u in URL.items():
    if not os.path.exists(f): urllib.request.urlretrieve(u,f)
N=dict(bear='곰돌이',squirrel='다람쥐',cat='냥이',dino='뽀짝이',slime='슬라임',robot='로봇',penguin='펭귄',bunny='토끼',kid='뿅망치',chick='황금병아리',fairy='별요정'); V=dict(f='앞',l='왼쪽',r='오른쪽',b='뒤')
W='곰돌이_무기1 뿅망치_무기1 슬라임_무기2 황금병아리_무기2 로봇_무기1 뽀짝이_무기3 다람쥐_무기3 다람쥐_무기1 뽀짝이_무기1'.split()
bi=ort.InferenceSession('bi.onnx'); dp=ort.InferenceSession('dav2b.onnx')
def run(s,im,n):
    x=cv2.resize(im,(n,n),interpolation=cv2.INTER_AREA).astype(np.float32)/255; x=((x-[.485,.456,.406])/[.229,.224,.225]).astype(np.float32)[None].transpose(0,3,1,2); return np.squeeze(s.run(None,{s.get_inputs()[0].name:x})[-1])
def mask(im): return cv2.resize((1/(1+np.exp(-run(bi,im,1024)))).astype(np.float32),im.shape[1::-1])
def big(m):
    q,l,s,_=cv2.connectedComponentsWithStats((m>.5).astype(np.uint8)); j=1+s[1:,4].argmax(); return l==j,s[j]
def read(f): return cv2.resize(np.array(Image.open(R+f+'.png').convert('RGB')),(1360,765),interpolation=cv2.INTER_AREA)
for n in (sys.argv[1].split(',') if len(sys.argv)>1 else N):
    for v,k in V.items():
        im=read(N[n]+'_'+k); _,s=big(mask(im)); S=765; cx=int(np.clip(s[0]+s[2]/2-S/2,0,1360-S)); im=im[:,cx:cx+S]; d=cv2.resize(run(dp,im,518),(S,S)).astype(np.float32); np.savez_compressed(f'v/{n}_{v}.npz',im=im,d=d); np.save(f'v/{n}_{v}_m.npy',mask(im))
    print(n,flush=True)
if len(sys.argv)<2:
    for f in W:
        im=read(f)[:,120:1240]; y=mask(im); k,_=big(y); y=y*cv2.dilate(k.astype(np.uint8),np.ones((5,5))); ys,xs=np.where(y>.3); b=np.s_[ys.min():ys.max()+1,xs.min():xs.max()+1]; np.savez(f'v/w_{f}.npz',im=im[b],m=y[b]); print(f,flush=True)
