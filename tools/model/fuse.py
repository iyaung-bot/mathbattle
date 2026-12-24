"""앞·뒤·옆 그림 → 입체. 좌표: 발바닥 y=0, 목 y=1.02, 얼굴 +Z, 화면 오른쪽 +X"""
import sys, numpy as np, cv2, time
from scipy.ndimage import gaussian_filter, distance_transform_edt, map_coordinates
from scipy.sparse import coo_matrix
from skimage.measure import marching_cubes
from base import *
# neck: 앞 그림에서 목(턱 아래)의 높이 비율(발=0, 꼭대기=1) / side: 옆모습으로 쓸 그림 / deep: 앞뒤 두께 배율
AB=np.abs; H=.0125; ST=.02
MAN={'fairy':dict(f=(404,.73),l=(396,.67),r=(417,.69),b=(422,.78)),'squirrel':dict(f=(331,.83),l=(246,.68),r=(501,.72),b=(320,.8)),'bunny':dict(f=(434,.58),l=(354,.6),r=(382,.6),b=(337,.58))}
P={'bear':dict(neck=.425,side='r',top=2.08,flat=[(lambda x,y:(AB(x)>.6)&(y<.85),.5,.1)],thin=lambda x,y:(AB(x)>.6)&(y<.85),tw=.36),
 'squirrel':dict(neck=.40,side='l',top=2.2,body=.42,far=-.55,zb=-.68,zf=.62,thin=lambda x,y:x>.66+.2*(y>1.1),tw=.4),
 'cat':dict(neck=.40,side='l',top=2.22,leg=.7,det=.6,zf=.66,zb=-.68),'dino':dict(neck=.42,side='l',top=2.3,far=-.45,zf=.66,zb=-.68,thin=lambda x,y:(x>.5)&(y<.9)),
 'slime':dict(neck=.355,side='l',top=2.62,ex=3.2,kw=1.03,rev=2.66,far=-.3,flat=[(lambda x,y:(x<-.56)&(y<1.0),.45,.12),(lambda x,y:(x>.6)&(y<.8),.8,.3)],thin=lambda x,y:(y<1.0)&(AB(x)>.56),tw=.3),
 'robot':dict(neck=.35,side='l',top=2.3,ex=2.2,leg=.6,rev=2.12,flat=[(lambda x,y:(AB(x)>.5)&(y<.98),.6,.05)],thin=lambda x,y:(AB(x)>.5)&(y<.98),tw=.26),'penguin':dict(neck=.47,side='r',top=2.17,ex=2.2),
 'bunny':dict(neck=.35,side='l',top=1.98,ez=-.02,zf=.52,zb=-.55,body=.4,far=-.8,wp=lambda r,g,b,x,y:(((r-b>75)&(r>g+35)&(y>.7)&((x<-.46)|(x>.38)&(y>.75)))|((x<-.52)&(y>.98)&(y<1.75))|((x>.5)&(y>.5)&(y<1.4))),ax=lambda x,y:-.28-.5*x+.0*y,wr=.27),
 'kid':dict(neck=.45,side='l',top=2.2,ex=2.6,body=.36,zf=.56,zb=-.58,thin=lambda x,y:(AB(x)>.42)&(y<1.0),tw=.3,wp=lambda r,g,b,x,y:(x<-.42)&(y>.3)&(y<1.8)&(((r>140)&(g<115)&(b<100)&(y>1.0))|((r>190)&(b<105)&(y>1.0))|(b>r+25)),ax=lambda x,y:.42+0*x,wr=.2),
 'fairy':dict(neck=.348,side='l',top=2.9,ex=2.0,zf=.62,zb=-.66,body=.40,far=-.42,kw=1.0,foot=.36,leg=.62,thin=lambda x,y:(AB(x)>.5+np.maximum(0,y-1.2)*.9)&(y<1.48),tw=.15,wp=lambda r,g,b,x,y:((x<-.6)&(y>1.04)&(y<1.82)&~((r-b>42)&(g-b>30)&(x>-.9)&((y<1.2)|(y>1.5)|(x>-.72))))|((AB(x+.86-(1.19-y)*.373)<.065)&(y>.4)&(y<1.22)),ax=lambda x,y:.42+0*x,wr=.13)
 ,'chick':dict(neck=.40,side='l',top=2.24,ez=-.05)}
def frame(m):
    ys=np.where((m>.5).any(1))[0]; return ys.min(),ys.max()+1
def view(n,v,S):
    """그림 한 장 → (모델 단위로 맞춘 함수) 픽셀 좌표 = (u0+x*k, bot-y*k)"""
    im,m,d=load(n,v); t,b=frame(m); k=(b-t)/S; r0,r1=int(b-1.9*k*(1 if S>1.95 else .9)),int(b-1.15*k); hb=(m[max(r0,0):r1]>.5); 
    return dict(im=im,m=m,d=d,bot=b,k=k,top=t)
def samp(a,v,x,y,sgn=1): 
    u=v['u0']+sgn*x*v['k']; w=v['bot']-y*v['k']; return map_coordinates(a,[w,u],order=1,mode='nearest')
def fill(im,m):
    """배경 자리를 캐릭터 가장자리 색으로 메운다"""
    k=cv2.erode((m>.9).astype(np.uint8),np.ones((3,3)),iterations=4)>0; i=distance_transform_edt(~k,return_distances=False,return_indices=True); return im[i[0],i[1]],k
def build(n,dbg=False):
    p=P[n]; im,m,d=load(n,'f'); t,b=frame(m); S=1.02/p['neck'] if n!='bunny' else 1.02/p['neck']
    V={v:view(n,v,S) for v in 'flrb'}
    for v in 'flrb':   # 머리 가운데를 x=0(옆모습은 z=0)으로
        q=V[v]; r=[]; 
        for y in np.arange(1.2,1.75 if n!='bunny' else 1.7,.02):
            row=np.where(q['m'][int(q['bot']-y*q['k'])]>.5)[0]
            if len(row): 
                g=np.split(row,np.where(np.diff(row)>1)[0]+1); g=max(g,key=len); r.append((g[0],g[-1]))
        r=np.array(r); q['u0']=np.median((r[:,0]+r[:,1])/2); q['hw']=np.median(r[:,1]-r[:,0])/2/q['k']
    if n in MAN:  # 무기·꼬리가 머리 옆에 붙어 있어 손으로 가운데를 잡는다
        for v,(u,h) in MAN[n].items(): V[v]['u0'],V[v]['hw']=u,h
    q=V['f']; X=np.arange(-1.6,1.6+ST/2,ST); Y=np.arange(-.04,S+.06,ST); XX,YY=np.meshgrid(X,Y); xs,ys=XX,YY
    mf=samp(q['m'],q,xs,ys); M=mf>.5
    D=samp(cv2.bilateralFilter(fillnear(q['d'],q['m']),7,.3,3),q,xs,ys); B=V['b']; mb=samp(B['m'],B,xs,ys,-1); Db=samp(fillnear(B['d'],B['m']),B,xs,ys,-1)
    s=V[p['side']]; sg=-1 if p['side']=='l' else 1   # 왼쪽을 보는 그림: 앞(+z)이 화면 왼쪽
    # 옆모습으로 깊이 눈금 맞추기 (머리 구간)
    hy=(Y>1.15)&(Y<(1.9 if n!='bunny' else 1.75)); fz=[];bz=[];fd=[];bd=[]
    for i in np.where(hy)[0]:
        c=M[i]&(np.abs(X)<q['hw']*.8)
        if c.sum()<5: continue
        zz=np.arange(-1.3,1.3,.01); a=samp(s['m'],s,zz,np.full_like(zz,Y[i]),sg)>.5; a&=np.abs(zz)<s['hw']*1.35; 
        if a.sum()<5: continue
        fz.append(zz[a].max()); bz.append(zz[a].min()); fd.append(np.percentile(D[i][c],97)); bd.append(np.percentile(Db[i][c],97))
    fz,bz,fd,bd=map(np.array,(fz,bz,fd,bd))
    # 눈금: 머리 가장자리(z≈0)의 깊이값과 가장 앞(옆모습 반지름)의 깊이값을 잇는다
    HM=M&(YY>1.2)&(YY<1.65); dt=distance_transform_edt(M)*ST; rim=HM&(dt<.05)&(np.abs(XX)>q['hw']*.75)&(np.abs(XX)<q['hw']*1.1)
    ef=np.median(D[rim]); eb=np.median(Db[rim]); af=np.median(fz)*.93/(np.median(fd)-ef); ab=np.median(-bz)*.93/(np.median(bd)-eb)
    if dbg: print(n,'S%.2f hw%.2f zf%.2f zb%.2f af%.2f ab%.2f'%(S,q['hw'],np.median(fz),np.median(bz),af,ab),flush=True)
    zf=(D-ef)*af+.04; zb=-((Db-eb)*ab)-.04
    ok=mb>.5
    zb=np.clip(zb,-1.,.3); WP=None
    if 'wp' in p: c3=[samp(cv2.GaussianBlur(q['im'][...,i],(0,0),1.5),q,xs,ys) for i in range(3)]; WP=cv2.morphologyEx((p['wp'](*c3,XX,YY)&M).astype(np.uint8),cv2.MORPH_CLOSE,np.ones((5,5)))>0; WP=cv2.morphologyEx(WP.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3)))>0
    def blur(z,m,sg): return gaussian_filter(np.where(m,z,0),sg/ST)/np.maximum(gaussian_filter(m.astype(float),sg/ST),1e-3)
    # 머리: 앞모습 너비 × 옆모습 깊이로 둥근 덩어리를 만들고, 코·모자 같은 작은 굴곡만 깊이 그림에서 더한다
    top=p.get('top',2.0); y0=1.0-p.get('dn',.06); yc=(y0+top)/2; ry=(top-y0)/2; ex=p.get('ex',2.5); hw=q['hw']*p.get('kw',1.0); cx=p.get('cx',0)
    rad=np.abs((XX-cx)/hw)**ex+np.abs((YY-yc)/ry)**ex; bump=np.clip(1-rad,0,1)**(1/ex); HD=(YY>y0)&(rad<1)&M; headz=gaussian_filter(((YY>1.03)&(rad<1.12)&(YY<top+.02)).astype(float),1.2)
    Fz=p.get('zf',float(np.median(fz))*.97); Bz=p.get('zb',float(np.median(bz))*.97)
    det=np.clip(blur(zf,M,.015)-blur(zf,M,.13),-.05,.14)*np.clip((1-rad)*5,0,1)*p.get('det',.8); hf=Fz*bump+det
    hb=Bz*bump
    if WP is not None: headz=headz*(1-gaussian_filter(WP.astype(float),.8))
    zf0=zf; zf=zf*(1-headz)+hf*headz; zb=zb*(1-headz)+hb*headz; ok=ok|HD
    # 다리 쪽이 뒤로 눕는 것을 옆모습에 맞춰 세운다
    def edge(y,hi): 
        zz=np.arange(-1.3,1.3,.01); g=samp(s['m'],s,zz,np.full_like(zz,y),sg)>.5; g&=np.abs(zz)<s['hw']*1.1; return (zz[g].max() if hi else zz[g].min()) if g.any() else np.nan
    leg=(YY>.06)&(YY<.3)&M&(np.abs(XX)<q['hw']); tf=p.get('foot',np.nanmedian([edge(y,1) for y in np.arange(.08,.3,.02)])); cur=np.percentile(zf[leg],85); bend=np.clip((1.05-YY)/.85,0,1); zf=zf+bend*(tf-cur)
    cb=np.percentile(zb[leg&ok],40) if (leg&ok).any() else 0; zb=zb+bend*((tf-p.get('leg',.62))-cb)
    if dbg: print('  foot %.2f cur %.2f back %.2f'%(tf,cur,cb))
    if 'body' in p:   # 뒤 그림이 비스듬해서 쓰기 어려우면 등을 둥글게
        c=np.clip(1-np.abs(XX/.62)**2.4,0,1)**(1/2.4); lo=1-headz; zb=zb*(1-lo)+(-p['body']*c)*lo; ok=np.ones_like(ok)
    core=np.clip(1-np.abs(XX/.42)**2.5,0,1)*(YY<1.1)*(YY>.3); zb=np.where(core>0,np.minimum(np.where(ok,zb,0),-.34*core),zb); zf=np.where(core>0,np.maximum(zf,.12*core),zf)
    zf=np.maximum(zf,p.get('far',-.75))
    if 'flat' in p: 
        for rg,kk,z0 in p['flat']: g=rg(XX,YY)&M; mu=np.median(zf[g]); w=gaussian_filter(g.astype(float),1.); zf=zf*(1-w)+(z0+(zf-mu)*kk)*w
    zb=np.where(ok,zb,np.nan); r=.30; sh=np.sqrt(np.clip(1-(1-np.clip(dt/r,0,1))**2,0,1)); th=.14+.5*sh
    zb=np.where(np.isnan(zb),zf-th,zb); zb=np.minimum(zb,zf-.10-.14*sh)
    thick=np.clip(dt*2.2,.10,p.get('tw',.6))
    if 'thin' in p: k=gaussian_filter((p['thin'](XX,YY)&M).astype(float),1.2); zb=zb*(1-k)+(zf-thick)*k
    e=(1-headz)*(YY>1.25)*(1-gaussian_filter(((YY<1.75)&('thin' in p)&(AB(XX)>.44 if n in('kid','bunny') else p['thin'](XX,YY) if n=='fairy' else False)).astype(float),1)); ez=p.get('ez',.0); zf=zf*(1-e)+np.clip(zf,ez-.02,ez+.16)*e; zb=zb*(1-e)+(zf-thick)*e   # 귀·왕관
    if 'rev' in p:   # 병목·왕관처럼 둥근 기둥
        for i in np.where(Y>p['rev'])[0]:
            j=np.where(M[i])[0]
            if len(j): x0,x1=X[j[0]]-ST/2,X[j[-1]]+ST/2; c=np.sqrt(np.clip(((x1-x0)/2)**2-(X-(x0+x1)/2)**2,0,None)); zf[i],zb[i]=c+.01,-c-.01
    if WP is not None:
        w=gaussian_filter(WP.astype(float),.7); dw=distance_transform_edt(WP)*ST; ra=p.get('wr',.2); th2=ra*np.sqrt(np.clip(1-(1-np.clip(dw/ra,0,1))**2,0,1))+.03; ax=p['ax'](XX,YY); zf=zf*(1-w)+(ax+th2)*w; zb=zb*(1-w)+(ax-th2)*w
    zf=np.clip(zf,-1.2,1.3); zb=np.clip(zb,-1.4,1.0)
    zm=(zf+zb)/2; w=M.astype(float); zq=gaussian_filter(np.where(M,zm,0),2.5)/np.maximum(gaussian_filter(w,2.5),1e-3); zm=np.where(WP,zm,zq) if WP is not None else zq
    r2=np.clip(dt/.16,0,1); s2=np.sqrt(np.clip(1-(1-r2)**2,0,1)); zf=zm+(zf-zm)*(.12+.88*s2); zb=zm+(zb-zm)*(.12+.88*s2)
    zf=np.where(M,zf,0);zb=np.where(M,zb,0)
    Z=np.arange(-1.45,1.45,ST); F=np.empty((len(X),len(Y),len(Z)),np.float32); sd=np.where(M,dt,-distance_transform_edt(~M)*ST)+ (mf-.5)*ST*0
    i=distance_transform_edt(~M,return_distances=False,return_indices=True); zfe,zbe=zf[i[0],i[1]],zb[i[0],i[1]]
    for k,z in enumerate(Z): F[:,:,k]=np.minimum(np.minimum(zfe-z,z-zbe),sd).T
    F=np.clip(F,-.06,.06); F=gaussian_filter(F,.8); vv,ff,_,_=marching_cubes(F,0,spacing=(ST,)*3); vv,ff=big(vv,ff); vv=vv+np.array([X[0],Y[0],Z[0]])
    return dict(V=V,v=vv.astype(np.float32),f=ff[:,::-1].astype(np.int32),S=S,p=p,zf=zf,zb=zb,M=M,X=X,Y=Y,side=s,WP=WP)
def big(v,f):
    from scipy.sparse.csgraph import connected_components
    _,l=connected_components(coo_matrix((np.ones(len(f)*2),(np.r_[f[:,0],f[:,1]],np.r_[f[:,1],f[:,2]])),shape=(len(v),)*2),directed=False); c=np.bincount(l); k=l==c.argmax(); ix=np.cumsum(k)-1; return v[k],ix[f[k[f[:,0]]]]
def fillnear(d,m):
    k=cv2.erode((m>.6).astype(np.uint8),np.ones((3,3)),iterations=2)>0; i=distance_transform_edt(~k,return_distances=False,return_indices=True); return d[i[0],i[1]]
