"""입체에 그림 색 입히기 → assets/models.bin + faces.webp"""
import sys, json, struct, numpy as np, cv2, xatlas, trimesh, time, os
import fast_simplification as fs
from concurrent.futures import ProcessPoolExecutor
from fuse import *
TS=512; OUT=os.environ.get('OUT','out'); SIZE={'bunny':2.95,'robot':2.62,'slime':2.45,'squirrel':2.4,'cat':2.4,'chick':2.45,'kid':2.35,'bear':2.35,'dino':2.35,'penguin':2.2,'fairy':2.72}
BODY,HEAD,AA,AB,LA,LB,TAIL=range(7)
def nrm(a): return a/(np.linalg.norm(a,axis=-1,keepdims=True)+1e-9)
def vnorm(v,f):
    fn=np.cross(v[f[:,1]]-v[f[:,0]],v[f[:,2]]-v[f[:,0]]); n=np.zeros_like(v); [np.add.at(n,f[:,i],fn) for i in range(3)]; return nrm(n)
def smooth(v,f,k=6):
    e=np.vstack([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); e=np.vstack([e,e[:,::-1]]); A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),shape=(len(v),)*2).tocsr(); A.data[:]=1; g=np.asarray(A.sum(1)).ravel()[:,None]
    for _ in range(k): v=v+.55*(A@v/g-v); v=v-.57*(A@v/g-v)
    return v.astype(np.float32)
def colors(r,P,Nn,n):
    """점 P(법선 N)의 색: 앞·뒤·옆 그림을 방향에 따라 섞는다"""
    V=r['V']; C=np.zeros((len(P),3)); W=np.zeros(len(P))[:,None]; zfi=map_coordinates(np.where(r['M'],r['zf'],-9.),[(P[:,1]-r['Y'][0])/ST,(P[:,0]-r['X'][0])/ST],order=1,mode='nearest')
    def add(v,h,sg,w):
        nonlocal C,W
        q=V[v]; 
        if 'fl' not in q: q['fl'],_=fill(q['im'],q['m'])
        c=np.stack([samp(q['fl'][...,i],q,h,P[:,1],sg) for i in range(3)],-1); C+=c*w[:,None]; W+=w[:,None]
    nx,nz=Nn[:,0],Nn[:,2]; st=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1))
    wf=st(r['p'].get('f0',-.08),r['p'].get('f1',.25),nz); wb=st(.05,.4,-nz)*(1-wf); ws=np.clip(1-wf-wb,0,1)
    add('f',P[:,0],1,wf+1e-4); add('b',P[:,0],-1,wb)
    g=[(P[:,1]-r['Y'][0])/ST,(P[:,0]-r['X'][0])/ST]; tm=np.zeros(len(P))
    if 'thin' in r['p']: tm=np.maximum(tm,(r['p']['thin'](P[:,0],P[:,1])).astype(float))
    if r['WP'] is not None: tm=np.maximum(tm,map_coordinates(gaussian_filter(r['WP'].astype(float),1),g,order=1,mode='nearest')>.3)
    if n!='bear': wf=np.where(tm>0,1-wb*(n in('robot',)),wf); wb=np.where(tm>0,1-wf,wb); ws=np.clip(1-wf-wb,0,1)
    L,R=('l','r') if not r['p'].get('one') else (r['p']['one'],)*2; sgn=lambda v:-1 if v=='l' else 1
    side_ok=(P[:,1]>1.0)|True; 
    body=(P[:,1]<1.0) if r['p'].get('sidehead') else np.zeros(len(P),bool); use=ws*(~body); rest=ws*body
    a=use*(nx>0); b=use*(nx<=0); add(L,P[:,2],sgn(L),a); add(R,P[:,2],sgn(R),b); add('f',P[:,0],1,rest)
    C=C/W; up=np.clip((Nn[:,1]-.72)/.2,0,1)*(P[:,1]>1.6)*r['p'].get('up',1)   # 정수리는 부드러운 색으로
    q=V['f']; bl=[cv2.GaussianBlur(q['fl'][...,i],(0,0),16) for i in range(3)]; c=np.stack([samp(b,q,P[:,0],P[:,1]-.05) for b in bl],-1); return C*(1-up[:,None]*.75)+c*up[:,None]*.75
def weights(n,r,v):
    st=lambda a,b,x:np.clip((x-a)/(b-a),0,1)**2*(3-2*np.clip((x-a)/(b-a),0,1)); x,y,z=v.T; wp=np.zeros(len(v))
    if r['WP'] is not None: wp=map_coordinates(gaussian_filter(r['WP'].astype(float),.8),[(y-r['Y'][0])/ST,(x-r['X'][0])/ST],order=1,mode='nearest'); wp=(wp>.35).astype(float)
    b0=np.zeros(len(v),int); w=np.ones(len(v)); b1=np.zeros(len(v),int)
    def put(b,k):
        nonlocal b0,w
        m=k>.02; b0=np.where(m,b,b0); w=np.where(m,k,w)
    put(LA,st(.40,.24,y)*(x<0)); put(LB,st(.40,.24,y)*(x>=0))
    if n in('bear','slime','robot'): put(AA,st(.44,.64,-x)*(y<1.02)); put(AB,st(.44,.64,x)*(y<1.02))
    if n=='kid': put(AA,np.maximum(st(.40,.56,-x)*(y<.95),wp*(x<0))); put(AB,st(.40,.56,x)*(y<1.0)*(y>.35))
    if n=='fairy': put(TAIL,((np.abs(x)>.5+np.maximum(0,y-1.2)*.9)*(y<1.48)*(z<-.02)*(1-wp)).astype(float)); put(AA,np.maximum(st(.40,.56,-x)*(y<.98)*(y>.5)*(z>-.02),wp*(x<0))); put(AB,st(.40,.56,x)*(y<.98)*(y>.5)*(z>-.02))
    if n=='chick': put(AA,st(.44,.62,-x)*(y<1.0)*(y>.3)); put(AB,st(.44,.62,x)*(y<1.0)*(y>.3))
    hd=st(.97,1.13,y)*(1-wp)*(1-(b0==TAIL)); 
    hand={'bear':(x>.5)*(y<.85),'slime':(x>.6)*(y<.85),'robot':(x<-.5)*(y<.98),'kid':np.maximum(wp*(x<0),((x<-.72)*(y>.85)*(y<1.6))|((x<-.5)*(y>.9)*(y<1.3)))}.get(n)   # 공격할 때 큰 무기로 바뀌는 손 무기
    if hand is not None: m=hand>0; b0=np.where(m,TAIL,b0); w=np.where(m,1,w); hd=np.where(m,0,hd)
    if n=='squirrel': put(TAIL,st(.72,.95,x)); hd=hd*(1-st(.8,.95,x))
    put(HEAD,hd); return dict(b0=b0,b1=b1,w=w)
def bake(n):
    t0=time.time(); r=build(n); v=smooth(r['v'],r['f'],8); f=r['f']; V0,F0=fs.simplify(v,f,target_count=2100,agg=5); V0=V0.astype(np.float32); F0=F0.astype(np.uint32)
    at=xatlas.Atlas(); at.add_mesh(V0,F0,vnorm(V0,F0).astype(np.float32)); co=xatlas.ChartOptions(); co.max_cost=6; co.normal_deviation_weight=1.2; po=xatlas.PackOptions(); po.resolution=TS; po.padding=4; po.bilinear=True; po.create_image=False; at.generate(co,po)
    mp,F,uv=at[0]; Vv=V0[mp]; W0,H0=at.width,at.height; uvp=uv*np.array([W0,H0])*(TS/max(W0,H0)) if uv.max()<=1.001 else uv*(TS/max(W0,H0)); 
    sm=trimesh.Trimesh(v,f,process=False); from scipy.spatial import cKDTree; kt=cKDTree(v); hn=vnorm(v,f); hn=nrm(sum(hn[i] for i in kt.query(v,k=9)[1].T)); 
    # 텍셀마다 3D 위치
    pos=np.zeros((TS,TS,3),np.float32); cov=np.zeros((TS,TS),bool)
    for tri in F:
        a=uvp[tri]; x0,y0=np.floor(a.min(0)-1).astype(int); x1,y1=np.ceil(a.max(0)+1).astype(int); x0,y0=max(x0,0),max(y0,0); x1,y1=min(x1,TS),min(y1,TS); gx,gy=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5)
        d=(a[1,1]-a[2,1])*(a[0,0]-a[2,0])+(a[2,0]-a[1,0])*(a[0,1]-a[2,1]); 
        if abs(d)<1e-9: continue
        l0=((a[1,1]-a[2,1])*(gx-a[2,0])+(a[2,0]-a[1,0])*(gy-a[2,1]))/d; l1=((a[2,1]-a[0,1])*(gx-a[2,0])+(a[0,0]-a[2,0])*(gy-a[2,1]))/d; l2=1-l0-l1; e=-.02; ok=(l0>=e)&(l1>=e)&(l2>=e); 
        if not ok.any(): continue
        p=l0[...,None]*Vv[tri[0]]+l1[...,None]*Vv[tri[1]]+l2[...,None]*Vv[tri[2]]; pos[y0:y1,x0:x1][ok]=p[ok]; cov[y0:y1,x0:x1]|=ok
    P=pos[cov]; _,ix=kt.query(P); T=np.zeros((TS,TS,3),np.float32); T[cov]=colors(r,P,hn[ix],n); i=distance_transform_edt(~cov,return_distances=False,return_indices=True); T=T[i[0],i[1]]
    os.makedirs(OUT,exist_ok=True); cv2.imwrite(f'{OUT}/{n}.png',np.clip(T,0,255).astype(np.uint8)[...,::-1])
    W=weights(n,r,Vv); k=SIZE[n]/r['S']; np.savez(f'{OUT}/{n}.npz',**W,v=Vv,f=F,uv=uvp/TS,hn=hn[kt.query(Vv)[1]],k=k,S=r['S'],hw=r['V']['f']['hw']); print(n,len(Vv),len(F),'k%.2f'%k,round(time.time()-t0,1),flush=True)
if __name__=='__main__':
    L=sys.argv[1].split(',') if len(sys.argv)>1 else N
    with ProcessPoolExecutor(4) as ex: list(ex.map(bake,L))
