"""배경을 지운 그림 읽기 (cut.py가 먼저 만든다)"""
import os
os.chdir(os.path.dirname(os.path.abspath(__file__))+"/.work")
A=os.path.dirname(os.path.abspath(__file__))+"/../../assets/"
import numpy as np, cv2
N='bear squirrel cat dino slime robot penguin bunny kid chick fairy'.split()
DISC={'penguin':lambda r,g,b:((r-b)>60)|((r+g+b)<240),'kid':lambda r,g,b:((r-b)>78),'bunny':lambda r,g,b:(g-r)<11}
def load(n,v):
    z=np.load(f'v/{n}_{v}.npz'); im=z['im'].astype(np.float32); m=np.load(f'v/{n}_{v}_m.npy'); m=np.maximum(m,0).copy(); d=z['d'];
    if n=='fairy' and v=='f':   # 별막대 둘레의 반짝이는 입체로 만들지 않는다
        for x,y,r in((233,315,13),(275,392,9),(266,462,13),(249,344,9)): cv2.circle(m,(x,y),r,0,-1)
    H=m.shape[0]
    if n in DISC:   # 발밑 받침대 지우기
        b=cv2.GaussianBlur(im,(0,0),1.2); k=DISC[n](b[...,0],b[...,1],b[...,2]).astype(np.uint8); k=cv2.morphologyEx(k,cv2.MORPH_OPEN,np.ones((3,3))); 
        ys=np.where((m>.5).any(1))[0]; bot=ys.max(); wd=(m>.5).sum(1); y0=bot-int({'bunny':.075}.get(n,.15)*(bot-ys.min()))
        m=m.copy(); m[y0:]*=cv2.GaussianBlur(k[y0:].astype(np.float32),(0,0),.8)
    c=(m>.5).astype(np.uint8); q,l,s,_=cv2.connectedComponentsWithStats(c); j=1+s[1:,4].argmax(); lim=.06 if n in('cat','chick','penguin','fairy') else .012; ok=np.isin(l,[i for i in range(1,q) if s[i][4]>lim*s[j][4] or i==j]).astype(np.uint8)
    m=m*cv2.dilate(ok,np.ones((5,5)))
    h=(m<=.5).astype(np.uint8); q,l,s,_=cv2.connectedComponentsWithStats(h)   # 눈 반짝임 같은 작은 구멍 메우기
    for i in range(1,q):
        if s[i][4]<900: m=np.where(cv2.dilate((l==i).astype(np.uint8),np.ones((5,5)))>0,1.,m)
    return im,m.astype(np.float32),d
