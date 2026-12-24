"""무기 그림(assets/weapons.webp)과 카드 그림(assets/pic_*.webp)"""
import numpy as np,cv2
from PIL import Image,ImageFilter
from base import load,N,A
from scipy.ndimage import distance_transform_edt
def rgba(im,m):
    k=cv2.erode((m>.9).astype(np.uint8),np.ones((3,3)),iterations=2)>0; i=distance_transform_edt(~k,return_distances=False,return_indices=True); c=im[i[0],i[1]]; w=(m[...,None]>.97); c=np.where(w,im,c); a=np.clip((m-.15)/.7,0,1); return Image.fromarray(np.dstack([np.clip(c,0,255),a*255]).astype(np.uint8),'RGBA')
def line(im,r,col=(16,20,42)):
    a=np.array(im)[...,3].astype(np.float32); d=distance_transform_edt(a<128); o=np.clip(r+.5-d,0,1)*255; o=np.maximum(o,a); b=Image.fromarray(np.dstack([np.full(a.shape,c) for c in col]+[o]).astype(np.uint8),'RGBA'); b.alpha_composite(im); return b
def fit(im,s,pad): 
    k=(s-2*pad)/max(im.size); im=im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS); o=Image.new('RGBA',(s,s),(0,0,0,0)); o.paste(im,((s-im.width)//2,(s-im.height)//2)); return o
W=[('곰돌이_무기1','F'),('뿅망치_무기1',0),('슬라임_무기2',90),('황금병아리_무기2',90),('로봇_무기1',0),('뽀짝이_무기3',0),('다람쥐_무기3',-90),('다람쥐_무기1',0),('뽀짝이_무기1',0)]
at=Image.new('RGBA',(1024,768),(0,0,0,0))
for i,(f,r) in enumerate(W):
    z=np.load(f'v/w_{f}.npz'); im=rgba(z['im'].astype(np.float32),z['m']); im=im.transpose(Image.FLIP_LEFT_RIGHT) if r=='F' else im.rotate(r,expand=True); at.paste(line(fit(im,256,10),4),(i%4*256,i//4*256))
at.save(A+'weapons.webp',quality=86,method=6)
# 카드 그림: 앞모습 그림 그대로
for n in N:
    im,m,_=load(n,'f'); ys,xs=np.where(m>.3); im,m=im[ys.min():ys.max()+1,xs.min():xs.max()+1],m[ys.min():ys.max()+1,xs.min():xs.max()+1]
    line(fit(rgba(im,m),240,7),3.2).save(A+f'pic_{n}.webp',quality=88,method=6)
