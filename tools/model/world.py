"""입체 싸움터: 땅·강·다리·나무·바위·담장·성·탑을 만들고 그림자까지 구워 assets/world.bin, ground_*.webp 로 저장한다."""
import os, json, struct, sys, numpy as np, trimesh
from PIL import Image
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter, zoom
HERE = os.path.dirname(os.path.abspath(__file__)); A = HERE + '/../../assets/'
LN = json.load(open(A + 'lanes.json')); rng = np.random.default_rng(7)
X0, X1, Z0, Z1 = -46., 46., -33., 25.; PX = 34; CX = 32.; LH = 2.2
VINYL, METAL, JELLY, GLOW, MATTE, TEAM, GROUND = range(7)
def hexc(h): return np.array([int(h[i:i+2], 16)/255 for i in (1,3,5)])
def sm(a, b, x): t = np.clip((x-a)/(b-a), 0, 1); return t*t*(3-2*t)
def noise(shape, s, seed):
    r = np.random.default_rng(seed); n = gaussian_filter(r.normal(size=shape), s, mode='wrap'); return n/n.std()

# ── 땅 높이 ──
def river(z): return 1.1*np.sin(z*.18+.4), 2.75 + .35*np.sin(z*.35+1)
PTS = np.concatenate([np.array(p) for p in LN['p']]); TREE = cKDTree(PTS)
def lane_d(x, z): return TREE.query(np.stack([x, z], -1))[0]
def height(x, z):
    c, w = river(z); d = np.abs(x - c) - w; ld = lane_d(x, z)
    h = .1*np.sin(x*.9+z*.5)*np.sin(z*.8-x*.3) * sm(2.3, 3.8, ld) + .2*sm(2.2, 3.2, ld)
    back = sm(-20.6, -22.2, z); h = h + back*(1.2 + .3*np.sin(x*.6)) + sm(-25.6, -27.2, z)*(1.3 + .3*np.sin(x*.6+1))
    side = sm(38, 39.6, np.abs(x)); h = h + side*(.8 + .25*np.sin(z*.9))*(1-back) + sm(42., 43.4, np.abs(x))*1.1
    h = h - sm(19.6, 21.4, z)*.7*(1-side) 
    castle = np.minimum(np.hypot(x+CX, z), np.hypot(x-CX, z)); h = np.where(castle < 7, h*sm(5., 7., castle), h)
    k = sm(.45, -.35, d); return h*(1-k) + k*-1.5

# ── 도형 ──
class M:
    def __init__(s): s.v, s.n, s.c, s.m, s.f, s.o = [], [], [], [], [], 0
    def add(s, v, n, f, col, gloss=.2, mat=VINYL):
        v = np.asarray(v, float); s.v.append(v); s.n.append(np.asarray(n, float)); col = hexc(col) if isinstance(col, str) else np.asarray(col)
        s.c.append(np.broadcast_to(col, (len(v), 3)).copy()); s.m.append(np.full(len(v), mat*32 + int(round(gloss*31)))); s.f.append(np.asarray(f) + s.o); s.o += len(v); return s
    def arr(s): return [np.concatenate(x) for x in (s.v, s.n, s.c, s.m, s.f)]
    log = None
    def put(s, o, p=(0,0,0), ry=0, k=1.0, tint=1.0, team=None):
        if s.log is not None: s.log.append((o, p, ry, k, tint, team))
        v, n, c, m, f = o.arr() if isinstance(o, M) else o; a = np.radians(ry); R = np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
        s.v.append(v*np.array(k) @ R.T + np.array(p)); s.n.append(n @ R.T)
        c = c*np.array(tint); 
        if team is not None: t = (m//32) == TEAM; c[t] = c[t]*hexc(team)*1.0; m = np.where(t, m % 32, m)
        s.c.append(np.clip(c,0,1)); s.m.append(m); s.f.append(f + s.o); s.o += len(v); return s
def R3(rx=0, ry=0, rz=0):
    from sdf import rot; return rot(rx, ry, rz)
def bbox(c, h, b=.03, r=(0,0,0)):
    """모서리를 깎은 상자"""
    h = np.array(h, float); b = min(b, h.min()*.6); V, N, F = [], [], []; I = {}
    for sx in (-1,1):
        for sy in (-1,1):
            for sz in (-1,1):
                for ax in range(3):
                    s = np.array([sx,sy,sz], float); p = s*(h-b); p[ax] = s[ax]*h[ax]; n = np.zeros(3); n[ax] = s[ax]; I[(sx,sy,sz,ax)] = len(V); V.append(p); N.append(n*.86 + s*.12)
    def tri(*q): F.append(q)
    for ax in range(3):
        u, w = (ax+1)%3, (ax+2)%3
        for s in (-1,1):
            q = []
            for a, d in ((-1,-1),(1,-1),(1,1),(-1,1)): k = [0,0,0]; k[ax]=s; k[u]=a; k[w]=d; q.append(I[(*k,ax)])
            tri(q[0],q[1],q[2]); tri(q[0],q[2],q[3])
        for a in (-1,1):
            for d in (-1,1):
                k = [0,0,0]; k[u]=a; k[w]=d; k[ax]=-1; e = tuple(k); k[ax]=1; g = tuple(k); q = [I[(*e,u)],I[(*e,w)],I[(*g,w)],I[(*g,u)]]; tri(q[0],q[1],q[2]); tri(q[0],q[2],q[3])
    for sx in (-1,1):
        for sy in (-1,1):
            for sz in (-1,1): tri(*[I[(sx,sy,sz,a)] for a in range(3)])
    V, N, F = np.array(V), np.array(N), np.array(F); N /= np.linalg.norm(N, axis=1, keepdims=True)
    fn = np.cross(V[F[:,1]]-V[F[:,0]], V[F[:,2]]-V[F[:,0]]); bad = np.einsum('ij,ij->i', fn, N[F].sum(1)) < 0; F[bad] = F[bad][:, ::-1]; R = R3(*r)
    return V @ R.T + np.array(c, float), N @ R.T, F
def brick(c, h, ry=0, b=.03):
    """벽에 박힌 벽돌: 보이는 앞면과 비스듬한 테두리만"""
    x, y, z = h; b = min(b, x*.5, y*.5); f = np.array([(-x+b,-y+b,z),(x-b,-y+b,z),(x-b,y-b,z),(-x+b,y-b,z),(-x,-y,z-b*1.6),(x,-y,z-b*1.6),(x,y,z-b*1.6),(-x,y,z-b*1.6)]); n = np.array([(-.18,-.18,1),(.18,-.18,1),(.18,.18,1),(-.18,.18,1),(-.8,-.8,.6),(.8,-.8,.6),(.8,.8,.6),(-.8,.8,.6)]); n = n/np.linalg.norm(n,axis=1,keepdims=True)
    F = [(0,1,2),(0,2,3)]+[t for i in range(4) for t in ((i,i+4,(i+1)%4+4),(i,(i+1)%4+4,(i+1)%4))]; R = R3(0,ry,0); return f @ R.T + np.array(c, float), n @ R.T, F
def lathe(c, prof, n=12, r=(0,0,0), wob=None, sharp=.5, a0=0):
    """회전체. 꺾이는 곳은 면을 나눠 또렷하게"""
    p = np.array(prof, float); V, N, F = [], [], []; seg = p[1:] - p[:-1]; nr = np.stack([seg[:,1], -seg[:,0]], 1); nr /= np.linalg.norm(nr, axis=1, keepdims=True)+1e-9
    ang = np.arange(n+1)/n*2*np.pi + a0; o = 0
    for k in range(len(seg)):
        n0 = nr[k] if k == 0 or nr[k]@nr[k-1] < sharp else nr[k]+nr[k-1]; n1 = nr[k] if k == len(seg)-1 or nr[k]@nr[k+1] < sharp else nr[k]+nr[k+1]
        for (rad, y), q in ((p[k], n0), (p[k+1], n1)):
            q = q/np.linalg.norm(q); V.append(np.stack([np.sin(ang)*rad, np.full(n+1, y), np.cos(ang)*rad], 1)); N.append(np.stack([np.sin(ang)*q[0], np.full(n+1, q[1]), np.cos(ang)*q[0]], 1))
        for j in range(n): F += [(o+j, o+j+1, o+n+1+j+1), (o+j, o+n+1+j+1, o+n+1+j)]
        o += 2*(n+1)
    V, N, F = np.concatenate(V), np.concatenate(N), np.array(F); fn = np.cross(V[F[:,1]]-V[F[:,0]], V[F[:,2]]-V[F[:,0]]); F = F[np.linalg.norm(fn, axis=1) > 1e-9]; R = R3(*r)
    return V @ R.T + np.array(c, float), N @ R.T, F
def blob(c, r, sub=1, rough=.0, seed=0, flat=False):
    m = trimesh.creation.icosphere(subdivisions=sub, radius=1.); v = np.array(m.vertices); g = np.random.default_rng(seed); 
    if rough: v = v*(1 + rough*g.uniform(-1, 1, len(v)))[:, None]
    n = v/np.linalg.norm(v, axis=1, keepdims=True); f = np.array(m.faces); r = np.array(r if np.ndim(r) else (r,)*3, float); v = v*r
    if flat: v = v[f].reshape(-1,3); fn = np.cross(v[1::3]-v[::3], v[2::3]-v[::3]); fn /= np.linalg.norm(fn,axis=1,keepdims=True); n = np.repeat(fn,3,0)*.75 + n[f].reshape(-1,3)*.25; f = np.arange(len(v)).reshape(-1,3)
    else: n = n/r
    n /= np.linalg.norm(n, axis=1, keepdims=True); return v + np.array(c, float), n, f

# ── 소품 ──
def tree_round(seed, g=('#5fae2f','#79c63a','#4d9a2b')):
    m = M(); r = np.random.default_rng(seed); m.add(*lathe((0,0,0), [(.2,-.1),(.13,.25),(.12,.8)], 7), '#8a5a33')
    for i, (p, k) in enumerate((((0,1.35,0),.68), ((.42,1.05,.12),.46), ((-.42,1.08,.05),.48), ((.05,1.02,.4),.45), ((.0,1.85,-.03),.45), ((.1,1.1,-.35),.42))): m.add(*blob(np.array(p)+r.uniform(-.06,.06,3), k*r.uniform(.92,1.08), 1, .05, seed+i), hexc(g[(i+seed)%3])*r.uniform(.95,1.06))
    return m
def pine(seed, c=('#2f8a55','#3da065','#287a4b'), snow=False):
    m = M(); m.add(*lathe((0,0,0), [(.17,-.1),(.13,.5)], 7), '#7a4d2c')
    for i, (y, R, h) in enumerate(((.35,.8,.85),(.85,.64,.8),(1.35,.46,.85))):
        v, n, f = lathe((0,y,0), [(R*.55,.06),(R,0),(R*.93,.09),(R*.42,h*.62),(.02,h)], 9, a0=seed+i*.35, sharp=.2); m.add(v, n, f, c[i])
        if snow: m.add(*lathe((0,y+.05,0), [(R*.72,h*.3),(R*.44,h*.62),(.02,h*1.02)], 9, a0=seed+i*.35), '#f4faff')
    return m
def rock(seed, c='#8f979f'): return M().add(*blob((0,.18,0), (.5,.38,.42), 1, .16, seed, True), c)
def bush(seed, c='#6cbb35'):
    m = M()
    for i, (x, z, k) in enumerate(((0,0,.36),(.3,.08,.27),(-.29,.05,.28))): m.add(*blob((x,.2,z), (k,k*.85,k), 1, .05, seed+i), c)
    return m
def crystal(c='#53c8ff'):
    m = M()
    for x, z, h, t, a in ((0,0,1.0,.17,4),(.22,.06,.62,.12,-22),(-.2,.08,.7,.13,20),(.05,.2,.42,.1,8)): 
        v, n, f = lathe((x,-.05,z), [(t*.75,0),(t,h*.65),(.01,h)], 6, (0,0,a), sharp=.99); fn = np.cross(v[f[:,1]]-v[f[:,0]], v[f[:,2]]-v[f[:,0]]); fn /= np.linalg.norm(fn,axis=1,keepdims=True); m.add(v[f].reshape(-1,3), np.repeat(fn,3,0), np.arange(len(f)*3).reshape(-1,3), c, .9, JELLY)
    return m
def lamp():
    m = M(); m.add(*bbox((0,.06,0),(.13,.08,.13)), '#8b8f96'); m.add(*bbox((0,.55,0),(.05,.45,.05),.02), '#6d4527'); m.add(*bbox((0,1.12,0),(.11,.13,.11),.03), '#ffd35a', .3, GLOW); m.add(*bbox((0,1.29,0),(.15,.04,.15),.02), '#4a3a35'); m.add(*bbox((0,.98,0),(.13,.03,.13),.02), '#4a3a35'); return m
def crate(): 
    m = M(); m.add(*bbox((0,.27,0),(.25,.25,.25),.02), '#c98d4c')
    for y in (.06,.48): m.add(*bbox((0,y,0),(.275,.045,.275),.015), '#9a6431')
    for x in (-1,1):
        for z in (-1,1): m.add(*bbox((x*.245,.27,z*.245),(.035,.25,.035),.012), '#9a6431')
    return m
def barrel():
    m = M(); m.add(*lathe((0,0,0), [(.0,.0),(.18,0),(.24,.28),(.18,.56),(0,.56)], 10), '#a86c38')
    for y, r in ((.12,.222),(.44,.222)): m.add(*lathe((0,y,0), [(r-.02,-.03),(r+.015,-.025),(r+.015,.025),(r-.02,.03)], 10), '#5c6470', .7)
    return m
def arch(seed=0, c='#a9b0b3'):
    m = M(); g = np.random.default_rng(seed)
    for s in (-1,1):
        for i in range(4): m.add(*bbox((s*.8+g.uniform(-.03,.03),.2+i*.38,0),(.22,.185,.22),.05,(0,g.uniform(-8,8),0)), hexc(c)*g.uniform(.88,1.05))
    for i in range(7):
        a = np.pi*(i+.5)/7
        if i == 5: continue
        m.add(*bbox((np.cos(a)*.82,1.72+np.sin(a)*.72,0),(.19,.2,.21),.05,(0,0,np.degrees(a)+90)), hexc(c)*g.uniform(.88,1.05))
    m.add(*blob((-.7,2.25,.05),(.35,.16,.27),1,.1,3), '#6cbb35'); m.add(*blob((.85,1.55,.05),(.27,.12,.26),1,.1,4), '#6cbb35'); return m
def tent():
    m = M(); a = np.array
    for s in (-1,1): 
        v = a([(0,1.1,-.75),(0,1.1,.75),(s*.8,0,.85),(s*.8,0,-.85)],float); n = np.cross(v[1]-v[0], v[2]-v[0]); n = n/np.linalg.norm(n)*(1 if n[1]/1>0 else -1); f = a([(0,1,2),(0,2,3)]); fn = np.cross(v[1]-v[0],v[2]-v[0]); f = f if fn@n>0 else f[:,::-1]; m.add(v, np.tile(n,(4,1)), f, '#f3e2bd')
        m.add(*bbox((s*.41,.56,.8),(.03,.7,.03),.01,(0,0,s*36)), '#9a6431')
    m.add(a([(0,1.05,.7),(-.72,0,.75),(.72,0,.75)],float), np.tile((0,.3,.95),(3,1)), a([(0,1,2)]), '#c9a56e'); m.add(a([(0,.8,.72),(-.25,0,.78),(.25,0,.78)],float), np.tile((0,.3,.95),(3,1)), a([(0,1,2)]), '#5a4030'); return m
def flag():
    m = M(); m.add(*lathe((0,0,0), [(.09,0),(.045,.1),(.04,1.75),(0,1.8)], 6), '#7a4d2c'); m.add(*bbox((.0,1.62,.06),(.3,.03,.03),.01), '#7a4d2c')
    x = np.linspace(-.26,.26,5); y = np.linspace(1.6,.72,6); V = np.array([(a, b-(.14*(1-abs(a)/.26) if j==5 else 0), .085+.035*np.sin(j*1.1+i*.4)) for j, b in enumerate(y) for i, a in enumerate(x)]); F = [(j*5+i,j*5+i+5,j*5+i+1) for j in range(5) for i in range(4)]+[(j*5+i+1,j*5+i+5,j*5+i+6) for j in range(5) for i in range(4)]
    m.add(V, np.tile((0,.15,.98),(len(V),1)), F, (1,1,1), .2, TEAM); m.add(*blob((0,1.24,.14),(.1,.12,.03),1), '#ffd24a', .8); return m
def fence():
    m = M()
    for x in (-.55,0,.55): m.add(*bbox((x,.26,0),(.06,.32,.06),.02,(0,0,x*5)), '#9a6a3b')
    for y in (.22,.42): m.add(*bbox((0,y,.0),(.72,.05,.035),.015,(0,0,2)), '#b98350')
    return m
def wall(L, seed=0, c='#b3b9bf'):
    m = M(); g = np.random.default_rng(seed); n = max(1, round(L/.5))
    for r in range(2):
        for i in range(n + (r % 2)):
            w = L/n; x = -L/2 + w*(i+.5) - (w/2 if r % 2 else 0); hw = w/2
            if r % 2 and i in (0, n): hw = w/4; x += (w/4 if i == 0 else -w/4)
            for q in (0,180): m.add(*brick((x,.17+r*.31,0),(hw-.01,.15,.19+g.uniform(-.015,.02)),q,.04), hexc(c)*g.uniform(.86,1.06))
    m.add(*bbox((0,.33,0),(L/2,.33,.15),.02), hexc(c)*.7)
    m.add(*bbox((0,.68,0),(L/2+.03,.07,.25),.04), hexc(c)*1.08); return m
def bridge():
    m = M(); br = lambda x: .1 + .75*np.cos(min(1,abs(x)/3.1)*np.pi/2); N = 24; g = np.random.default_rng(2); Wz = 1.7
    for i in range(N):
        x = -3.2 + 6.4*(i+.5)/N; sl = np.degrees(np.arctan2(br(x+.05)-br(x-.05), .1)); m.add(*bbox((x,br(x)-.08,0),(.128,.075,Wz+.06),.025,(0,0,sl)), hexc('#b9763c')*g.uniform(.86,1.1))
    for s in (-1,1):
        for i in range(8):
            x = -3.1+6.2*i/7; end = i in (0,7); m.add(*bbox((x,br(x)+.28,s*(Wz+.02)),(.13 if end else .08,.46 if end else .34,.13 if end else .08),.03), '#8d5426')
            if end: m.add(*bbox((x,br(x)+.79,s*(Wz+.02)),(.18,.06,.18),.03), '#6d3f1c'); m.add(*blob((x,br(x)+.93,s*(Wz+.02)),.11,1), '#ffd35a', .3, GLOW)
            if i<7: x2=-3.1+6.2*(i+1)/7; xm=(x+x2)/2; sl=np.degrees(np.arctan2(br(x2)-br(x),x2-x)); m.add(*bbox((xm,(br(x)+br(x2))/2+.5,s*(Wz+.02)),(.48,.06,.055),.02,(0,0,sl)), '#a5672f'); m.add(*bbox((xm,(br(x)+br(x2))/2+.23,s*(Wz+.02)),(.48,.04,.035),.015,(0,0,sl)), '#a5672f')
        for i in range(11):   # 돌 아치
            a = np.pi*(i+.5)/11; m.add(*bbox((np.cos(a)*2.45,-1.35+np.sin(a)*1.65,s*(Wz-.14)),(.34,.24,.2),.05,(0,0,np.degrees(a)+90)), hexc('#9aa1a6')*g.uniform(.86,1.06))
        for e in (-1,1): m.add(*bbox((e*3.0,-.55,s*(Wz-.14)),(.36,.7,.24),.06), '#8f979c')
    return m
def campfire():
    m = M()
    for i in range(8): a = i*np.pi/4; m.add(*blob((np.sin(a)*.42,.08,np.cos(a)*.42),(.15,.12,.13),1,.1,i,True), '#9aa1a6')
    for i in range(3): m.add(*bbox((0,.14,0),(.36,.06,.06),.03,(0,i*60,8)), '#7a4a26')
    m.add(*blob((0,.42,0),(.2,.36,.2),1), '#ff8a1e', .3, GLOW); m.add(*blob((0,.34,.06),(.13,.22,.15),1), '#ffe65a', .3, GLOW); return m
def log():
    m = M(); m.add(*lathe((-.55,.2,0), [(0,0),(.19,0),(.19,1.1),(0,1.1)], 9, (0,0,-90)), '#96653a'); return m
def roof(m, c, R, h, n=16, rows=5):
    """기와지붕: 겹겹이 놓인 띠"""
    y0 = c[1]
    for i in range(rows):
        t0, t1 = i/rows, (i+1)/rows; r0 = R*(1-t0)**1.12+.02; r1 = R*(1-t1)**1.12+.02
        m.add(*lathe((c[0],y0,c[2]), [(r1*.85,h*t0-.015),(r0+.035,h*t0-.03),(r0+.045,h*t0+.02),(r1+.01,h*t1+.01)], n, sharp=.3), (1.0,1.0,1.0) if i%2 else (.8,.8,.84), .45, TEAM)
    m.add(*blob((c[0],y0+h+.06,c[2]), .075, 1), '#ffd24a', .95, METAL); m.add(*lathe((c[0],y0+h+.1,c[2]), [(.03,0),(.0,.2)], 6), '#ffd24a', .95, METAL)
STONE = '#e2d8c6'
def stones(m, c, R0, R1, h, rows, n, col, seed=1, door=None, bump=.012, skip=0):
    """돌벽돌을 둘러 쌓은 원통"""
    g = np.random.default_rng(seed); m.add(*lathe(c, [(R0-.05,0),(R1-.05,h)], 14), hexc(col)*.62)
    for r in range(rows):
        y = h*(r+.5)/rows; R = R0+(R1-R0)*y/h
        for i in range(n):
            a = 2*np.pi*(i+(r%2)*.5)/n; w = np.pi*R/n
            if skip and g.random() < skip: continue
            m.add(*brick((c[0]+np.sin(a)*(R-.06),c[1]+y,c[2]+np.cos(a)*(R-.06)),(w-.012,h/rows/2-.012,.085+g.uniform(0,bump)),np.degrees(a)), hexc(col)*g.uniform(.88,1.05))
def crenel(m, c, R, y, n, col, k=1):
    m.add(*lathe((c[0],c[1]+y,c[2]), [(R-.1,-.12*k),(R+.05*k,.0),(R+.05*k,.12*k),(R-.05*k,.12*k),(0,.1*k)], 16), hexc(col)*1.04)
    for i in range(n): a = 2*np.pi*(i+.5)/n; m.add(*bbox((c[0]+np.sin(a)*(R-.0),c[1]+y+.2*k,c[2]+np.cos(a)*(R-.0)),(np.pi*R/n*.62,.1*k,.055*k),.025,(0,np.degrees(a),0)), hexc(col)*1.06)
def window(m, p, ry, k=1):
    R = R3(0,ry,0); q = lambda v: np.array(p)+R@np.array(v)*k
    m.add(*bbox(q((0,0,0)),(.1*k,.13*k,.03),.02,(0,ry,0)), '#3a3344'); m.add(*lathe(q((0,.12,0)), [(0,.03),(.1*k,.03),(.1*k,-.03),(0,-.03)], 10, (90,ry,0)), '#3a3344'); m.add(*bbox(q((0,-.17,.02)),(.15*k,.035*k,.05),.015,(0,ry,0)), '#f3ead9')
def shield(m, p, ry, k=1):
    R = R3(0,ry,0); s = [(-.16,.16),(0,.2),(.16,.16),(.15,-.05),(0,-.22),(-.15,-.05)]
    for kk, z, c, mt in ((1.22,.0,'#ffcf45',METAL),(1,.03,(1,1,1),TEAM)):
        P = np.array([(0,0,z+.03)]+[(a*kk,b*kk,z+.012) for a,b in s])*k; F=[(0,(i+1)%6+1,i+1) for i in range(6)]; V=np.array(p)+P@R.T; m.add(V, np.tile(R@np.array((0,.1,1.)),(7,1))+0, F, c, .8, mt)
def tower():
    m = M(); m.add(*lathe((0,0,0), [(0,.14),(.98,.14),(1.02,.05),(1.06,-.05)][::-1], 18), '#b9bfc6'); m.add(*lathe((0,0,0), [(.84,.13),(.84,.2),(.72,.22)], 18), '#a3aab2')
    stones(m, (0,.15,0), .66, .52, 1.55, 6, 11, STONE, 3); crenel(m, (0,.15,0), .66, 1.66, 9, STONE)
    m.add(*lathe((0,1.0,0), [(.58,-.06),(.645,-.05),(.63,.06),(.56,.07)], 16), '#f2b83a', .9, METAL)
    stones(m, (0,1.92,0), .4, .4, .42, 2, 8, '#ece3d3', 5); roof(m, (0,2.36,0), .6, .85)
    for a in (-35,35,100,-100,180): window(m, (np.sin(np.radians(a))*.42,2.14,np.cos(np.radians(a))*.42), a, .75)
    m.add(*bbox((0,.45,.62),(.17,.26,.07),.03), '#8d5426'); m.add(*lathe((0,.7,.62), [(0,.07),(.17,.07),(.17,-.07),(0,-.07)], 12, (90,0,0)), '#8d5426'); m.add(*blob((.09,.45,.7),.025,0), '#ffd24a', .9, METAL)
    window(m, (.38,1.42,.42), 42, .85); shield(m, (0,1.36,.62), 0, 1.0); return m
def rubble():
    m = M(); g = np.random.default_rng(9); m.add(*lathe((0,0,0), [(0,.14),(.98,.14),(1.02,.05),(1.06,-.05)][::-1], 18), '#a5abb2'); stones(m, (0,.15,0), .66, .62, .55, 2, 11, STONE, 4, skip=.22)
    for i in range(16): a = g.uniform(0,6.28); r = g.uniform(.1,1.05); m.add(*bbox((np.sin(a)*r,.24+g.uniform(0,.22)*(1.1-r),np.cos(a)*r),(g.uniform(.09,.16),g.uniform(.07,.12),g.uniform(.08,.13)),.03,g.uniform(-40,40,3)), hexc(STONE)*g.uniform(.72,.98))
    for i in range(3): a = i*2.1; m.add(*bbox((np.sin(a)*.6,.32,np.cos(a)*.6),(.2,.03,.14),.02,(20*i-20,50*i,18)), (.75,.75,.8), .3, TEAM)
    return m
def castle():
    m = M(); m.add(*lathe((0,0,0), [(2.05,-.1),(2.0,.08),(1.9,.16),(0,.16)], 24), '#b9bfc6')
    # 앞뒤 성벽
    for z, ry in ((1.05,0),(-1.05,180)):
        for sx in (-1,1):
            for r in range(5):
                for i in range(3): x = sx*(.5+.29*i+(r%2)*.05); m.add(*brick((x,.32+r*.23,z),(.14,.108,.17),ry), hexc(STONE)*rng.uniform(.88,1.05))
            for i in range(2): m.add(*bbox((sx*(.55+.4*i),1.55,z),(.13,.11,.1),.03), hexc(STONE)*1.05)
        m.add(*bbox((0,1.37,z),(1.3,.07,.24),.03), hexc(STONE)*1.03)
    for sx in (-1,1):
        for r in range(5):
            for i in range(6): m.add(*brick((sx*1.3,.32+r*.23,-.8+.32*i),(.15,.108,.17),sx*90), hexc(STONE)*rng.uniform(.86,1.03))
        m.add(*bbox((sx*1.3,1.37,0),(.24,.07,1.0),.03), hexc(STONE)*1.03)
    m.add(*bbox((0,.75,0),(1.25,.62,.98),.03), hexc(STONE)*.7)
    # 문
    m.add(*bbox((0,.62,1.12),(.36,.48,.16),.04), '#cfd5da'); m.add(*lathe((0,1.08,1.12), [(0,.16),(.36,.16),(.36,-.16),(0,-.16)], 16, (90,0,0)), '#cfd5da'); m.add(*bbox((0,.6,1.2),(.25,.44,.12),.03), '#9a5b29'); m.add(*lathe((0,1.02,1.2), [(0,.12),(.25,.12),(.25,-.12),(0,-.12)], 14, (90,0,0)), '#9a5b29')
    for x in (-.12,.0,.12): m.add(*bbox((x,.65,1.325),(.012,.42,.01),.004), '#6d3f1c')
    for y in (.4,.85): m.add(*bbox((0,y,1.33),(.23,.03,.012),.008), '#f2b83a', .9, METAL)
    # 네 귀퉁이 탑
    for sx in (-1,1):
        for z in (1.05,-1.05): stones(m, (sx*1.32,.12,z), .47, .42, 1.75, 6, 9, STONE, 11); crenel(m, (sx*1.32,.12,z), .5, 1.82, 7, STONE, .85); roof(m, (sx*1.32,2.18,z), .47, .85, 14, 4)
        window(m, (sx*1.32,1.35,1.5), 0, .85)
    # 가운데 큰 탑
    stones(m, (0,1.3,-.15), .72, .66, 1.45, 5, 12, '#ece3d3', 13); crenel(m, (0,1.3,-.15), .74, 1.5, 9, STONE, .95); m.add(*lathe((0,2.25,-.15), [(.68,-.06),(.76,-.05),(.75,.06),(.66,.07)], 18), '#f2b83a', .9, METAL)
    stones(m, (0,2.95,-.15), .46, .46, .4, 2, 9, '#ece3d3', 15); roof(m, (0,3.36,-.15), .7, 1.15, 18, 6); shield(m, (0,2.45,.56), 0, 1.35)
    for a in (-55,55): window(m, (np.sin(np.radians(a))*.7,2.45,-.15+np.cos(np.radians(a))*.7), a, 1)
    m.add(*lathe((0,4.5,-.15), [(.025,0),(.025,.6),(0,.62)], 5), '#7a4d2c'); V = np.array([(.02,5.08,-.15),(.02,4.75,-.15),(.32,4.96,-.1),(.32,4.7,-.1),(.6,4.93,-.16)]); m.add(np.vstack([V,V]), np.vstack([np.tile((0,.1,1),(5,1)),np.tile((0,.1,-1),(5,1))]), [(0,1,2),(2,1,3),(2,3,4),(5,7,6),(7,8,6),(7,9,8)], (1,1,1), .3, TEAM)
    return m

# ── 배치 ──
def place(theme):
    w = M(); w.log = []; snow = theme == 'snow'; g = np.random.default_rng(21); H = lambda x, z: float(height(np.array([x]), np.array([z]))[0])
    leaf = ('#5fae2f','#79c63a','#4d9a2b') if not snow else ('#7fc4c0','#a5dcd6','#e9f6fb'); pc = ('#2f8a55','#3da065','#287a4b') if not snow else ('#2c7f86','#3a969a','#2a7078')
    tr = [tree_round(i, leaf) for i in range(4)]; pn = [pine(i, pc, snow) for i in range(3)]; rk = [rock(i, '#8f979f' if not snow else '#a9b7c8') for i in range(5)]; bs = [bush(i, '#6cbb35' if not snow else '#d8eef5') for i in range(3)]
    used = []
    def ok(x, z, r):
        c, ww = river(np.array(z)); 
        if abs(x - c) < ww + r*.6 or lane_d(np.array([x]), np.array([z]))[0] < LH + .1 + r*.8: return False
        for s in (0,1):
            if np.hypot(x-LN['c'][s][0], z-LN['c'][s][1]) < 6.1 + r: return False
            for l in range(3):
                for k in range(2):
                    p = LN['t'][s][l][k]
                    if np.hypot(x-p[0], z-p[1]) < 2.0 + r: return False
        return all(np.hypot(x-a, z-b) > r + q for a, b, q in used)
    def put(o, x, z, r, ry=0, k=1., force=False, y=0, **kw):
        if not force and not ok(x, z, r): return False
        used.append((x, z, r)); w.put(o, (x, H(x, z)+y, z), ry, k, **kw); return True
    def tree(x, z, k, conifer=.5):   # 길 바로 앞(남쪽)에 서서 길을 가리지 않게
        if lane_d(np.array([x]), np.array([z-1.9*k]))[0] < LH - .2: return False
        o = pn[g.integers(3)] if g.random() < conifer else tr[g.integers(4)]
        return put(o, x, z, .6*k+.05, g.uniform(0,360), k, tint=g.uniform(.93,1.07))
    for z in LN_Z: w.put(bridge(), (0,0,z), 0, 1.35)
    for sx, t in ((-1,'#2f7df0'),(1,'#f0413c')):
        c1 = '#53c8ff' if sx<0 else '#ff7be0'; c2 = '#8dff9a' if sx<0 else '#ffc14d'
        for x, z in ((26.4,-4.6),(26.4,4.6),(34.6,-11.2),(34.6,11.6),(26.6,-19.2),(26.0,18.6),(17.0,-19.4),(16.6,18.8),(8.2,-19.3),(8.4,18.7)): put(flag(), sx*x, z, .4, 0, 1.7, True, team=t)
        for z in (-2.7,2.7): put(lamp(), sx*25.4, z, .3, 0, 1.5, True)
        for z in LN_Z:
            for q in (-2.75,2.75): put(lamp(), sx*5.6, z+q, .3, 0, 1.5, True)
            for x in (17.6, 9.4): put(lamp(), sx*x, z+2.6, .3, 0, 1.45, True)
        for a in range(-80, 81, 13):   # 성 둘레 담장
            x, z = sx*(CX+.5+5.9*np.cos(np.radians(a))), 5.9*np.sin(np.radians(a))
            put(wall(1.36, a+90, '#a9bfe0' if sx<0 else '#e0aaa5'), x, z, .3, (90-a) if sx>0 else (a+90), 1.1, True)
        # 길 사이 넓은 숲: 야영지 · 유적 · 수정 동굴 · 보급소
        for cx, cz in ((9.6,-7.6),(18.6,7.4)):
            put(tent(), sx*(cx-1.6), cz-1.0, 1.25, sx*30, 1.45); put(tent(), sx*(cx+1.7), cz-1.2, 1.25, -sx*26, 1.35); put(campfire(), sx*cx, cz+.8, .7, 0, 1.2); put(log(), sx*(cx-1.4), cz+1.4, .6, 24, 1.15); put(log(), sx*(cx+1.5), cz+1.5, .6, -20, 1.15)
        for cx, cz, q in ((18.4,-7.6,1),(9.8,7.4,3)):
            for a in range(0, 360, 72): put(arch(q + a//72 + (0 if sx<0 else 4)), sx*(cx+2.5*np.cos(np.radians(a+18))), cz+1.9*np.sin(np.radians(a+18)), .85, a*1.3, 1.0)
            put(crystal(c1), sx*cx, cz, .8, 40, 2.1); put(crystal(c2), sx*(cx+1.0), cz+.8, .4, 80, 1.1)
        for cx, cz in ((26.0,-7.4),(26.0,7.6),(6.8,-3.9),(6.9,10.6)):
            put(crate(), sx*cx, cz, .5, 15, 1.5); put(crate(), sx*(cx+1.0), cz+.3, .42, 50, 1.2); put(barrel(), sx*(cx-.9), cz+.2, .4, 0, 1.4); put(crate(), sx*(cx+.3), cz+.95, .36, 70, 1.05)
        for x, z, k, c in ((13.9,-4.6,1.4,c2),(14.2,4.4,1.5,c1),(22.4,-10.4,1.4,c1),(22.6,10.2,1.3,c2),(12.0,-18.9,1.5,c1),(21.6,-19.0,1.3,c2),(12.8,19.0,1.4,c2),(21.8,18.6,1.5,c1),(36.0,-15.5,1.8,c1),(35.8,16.0,1.7,c2)): put(crystal(c), sx*x, z, .55, x*37, k)
        for x, z, a in ((7.0,-18.6,3),(9.0,-18.7,-3),(14.6,-18.6,2),(19.6,-18.6,-2),(10.2,18.0,2),(14.4,18.0,-3),(19.4,18.1,2),(31.0,-20.0,-4),(31.0,19.6,4)): put(fence(), sx*x, z, .6, a, 1.35, True)
    n = 0
    for i in range(1500):   # 길 사이 숲
        x, z = g.uniform(5.2,28), g.uniform(-12.4,12.4); k = g.uniform(.95,1.45); a = tree(x, z, k, .4 if not snow else .7); b = tree(-x, z, k, .4 if not snow else .7); n += int(a)+int(b)
        if n > 78: break
    n = 0
    for i in range(4000):   # 바깥 숲
        x, z = g.uniform(-45,45), g.uniform(-32,24)
        if not (z < -20.4 or abs(x) > 38 or z > 20.6 or (abs(x) > 34 and abs(z) > 8)): continue
        if z > 20.6 and g.random() < .55: continue
        k = g.uniform(1.3,2.1) if z < 18 else g.uniform(.8,1.1)
        if put((pn[g.integers(3)] if g.random() < (.5 if not snow else .72) else tr[g.integers(4)]), x, z, .62*k+.08, g.uniform(0,360), k, tint=g.uniform(.93,1.07)): n += 1
        if n > 150: break
    n = 0
    for i in range(3000):
        x, z = g.uniform(-38,38), g.uniform(-20.5,22); o = rk[g.integers(5)] if g.random() < .42 else bs[g.integers(3)]; n += put(o, x, z, .4, g.uniform(0,360), g.uniform(.7,1.4), y=-.02)
        if n > 260: break
    for i in range(76):   # 강가 바위
        z = g.uniform(-32,24); c, ww = river(np.array(z)); s = g.choice((-1,1)); 
        if min(abs(z-q) for q in LN_Z) < 3.1: continue
        w.put(rk[g.integers(5)], (float(c)+s*(float(ww)-g.uniform(-.1,.6)), -.7+g.uniform(-.1,.15), z), g.uniform(0,360), g.uniform(1.1,2.1), tint=.92)
    return w

def ground_mesh():
    xs = np.linspace(X0, X1, 222); zs = np.linspace(Z0, Z1, 141); X, Z = np.meshgrid(xs, zs); Y = height(X.ravel(), Z.ravel()).reshape(X.shape); e = .05
    N = np.stack([height(X.ravel()-e, Z.ravel())-height(X.ravel()+e, Z.ravel()), np.full(X.size, 2*e), height(X.ravel(), Z.ravel()-e)-height(X.ravel(), Z.ravel()+e)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True)
    i = np.arange(X.size).reshape(X.shape); a, b, c, d = i[:-1,:-1].ravel(), i[:-1,1:].ravel(), i[1:,1:].ravel(), i[1:,:-1].ravel()
    return np.stack([X.ravel(), Y.ravel(), Z.ravel()], 1), N, np.concatenate([np.stack([a,d,b],1), np.stack([b,d,c],1)])
def paint(theme, scene):
    W, Hh = int((X1-X0)*PX), int((Z1-Z0)*PX); x = X0 + (np.arange(W)+.5)/PX; z = Z0 + (np.arange(Hh)+.5)/PX; X, Z = np.meshgrid(x, z); sh = X.shape; snow = theme == 'snow'
    P = {'g':('#6fb536','#8bcb45','#57a02f'),'d':'#c9a469','s':('#cfc4ad','#b8ad97','#e0d7c4'),'gr':'#8d7f63','bed':'#3d7f8a','cl':'#9a7a52'} if not snow else {'g':('#e6f1fa','#f7fbff','#cfe2f2'),'d':'#b9c4d6','s':('#a9b5cc','#94a1bb','#c4cee0'),'gr':'#74819c','bed':'#3f78a8','cl':'#8fa3bf'}
    n1, n2, n3 = noise(sh, 46, 1), noise(sh, 8, 2), noise(sh, 1.8, 3); g = [hexc(c) for c in P['g']]
    C = g[0] + (g[1]-g[0])*sm(.1,1.2,n1+.35*n2)[...,None] + (g[2]-g[0])*sm(.3,1.4,-n1+.4*n2)[...,None]; C *= (1+.035*n3+.02*n2)[...,None]
    r = np.random.default_rng(5)   # 풀잎·꽃
    from PIL import ImageDraw
    im = Image.new('RGBA', (W, Hh)); d = ImageDraw.Draw(im)
    for _ in range(26000 if not snow else 4000):
        a, b = r.integers(W), r.integers(Hh); c = tuple(int(v*255) for v in (g[1]*1.08 if r.random()<.55 else g[2]*.94).clip(0,1)); L = r.uniform(4,9)
        for k in (-.5,0,.5): d.line([(a,b),(a+k*L*.8,b-L)], fill=c+(170,), width=2)
    fl = [(255,255,255),(255,226,90),(255,150,190),(190,160,255)] if not snow else [(190,225,255),(255,255,255)]
    for _ in range(1100):
        a, b = r.integers(W), r.integers(Hh); c = fl[r.integers(len(fl))]; q = r.uniform(2.0,3.4)
        for t in range(5): u, v = a+np.cos(t*1.257)*q*1.15, b+np.sin(t*1.257)*q*1.15; d.ellipse((u-q*.7,v-q*.7,u+q*.7,v+q*.7), fill=c+(255,))
        d.ellipse((a-q*.6,b-q*.6,a+q*.6,b+q*.6), fill=(255,200,40,255))
    o = np.asarray(im, float)/255; C = C*(1-o[...,3:]) + o[...,:3]*o[...,3:]
    ld = lane_d(X.ravel(), Z.ravel()).reshape(sh); c0 = np.minimum(np.hypot(X+CX,Z), np.hypot(X-CX,Z)); tw = np.full(sh, 9.); 
    for s in range(2):
        for l in range(3):
            for k in range(2): q = LN['t'][s][l][k]; tw = np.minimum(tw, np.hypot(X-q[0], Z-q[1]))
    dirt = sm(.16, -.16, np.minimum.reduce([ld-LH, c0-6.5, tw-2.2]) + .07*n2); C = C*(1-dirt[...,None]) + (hexc(P['d'])*(1+.05*n2+.03*n3)[...,None])*dirt[...,None]
    # 돌길(보로노이)
    gx, gz = np.meshgrid(np.arange(X0, X1, .58), np.arange(Z0, Z1, .5)); gx = gx + (np.arange(gx.shape[0]) % 2)[:,None]*.29; pt = np.stack([gx.ravel(), gz.ravel()], 1) + r.uniform(-.12,.12,(gx.size,2)); dd, ii = cKDTree(pt).query(np.stack([X.ravel(), Z.ravel()],1), k=2); e = ((dd[:,1]-dd[:,0])).reshape(sh); cid = ii[:,0].reshape(sh)
    pd = lambda f: f(pt[:,0], pt[:,1])[cid]; lp = lane_d(pt[:,0], pt[:,1]); cp = np.minimum(np.hypot(pt[:,0]+CX,pt[:,1]), np.hypot(pt[:,0]-CX,pt[:,1])); on = ((lp < LH-.24+.1*np.sin(pt[:,0]*7)) | (cp < 6.25))[cid]
    sc = np.array([hexc(c) for c in P['s']])[r.integers(0,3,len(pt))]*r.uniform(.94,1.06,(len(pt),1)); side = np.sign(pt[:,0]); tint = np.where((cp<6.25)[:,None], np.where((side<0)[:,None], hexc('#7fa8e6'), hexc('#ee8d84')), 1.0); mix = np.where((cp<6.25)[:,None], .55, 0); sc = sc*(1-mix) + sc*tint*1.05*mix
    S_ = sc[cid]*(1+.03*n3+.02*n2)[...,None]; S_ = S_*(1+.13*sm(.05,.13,e)*sm(.22,.1,e))[...,None]; k = (sm(.02,.055,e)*on)[...,None]; grout = (hexc(P['gr'])*(1+.04*n3)[...,None]); ong = (on*dirt)[...,None]
    C = C*(1-ong) + grout*ong; C = C*(1-k) + S_*k
    for s, col in ((0,'#3f86ee'),(1,'#ee5148')):   # 탑 자리 둥근 무늬
        for l in range(3):
            for q0 in LN['t'][s][l]:
                q = np.hypot(X-q0[0], Z-q0[1]); a = np.arctan2(X-q0[0], Z-q0[1]); base = np.array(hexc(P['s'][0]))*(1+.03*n3)[...,None]; ring = ((q>1.7)&(q<2.04)); seg = np.abs(((a/(2*np.pi)*20)%1)-.5) < .46; m1 = sm(2.18,2.11,q)[...,None]; C = C*(1-m1) + base*.92*m1; m2 = (ring&seg)[...,None]*.85; C = C*(1-m2) + hexc(col)*m2
    yy = height(X.ravel(), Z.ravel()).reshape(sh); gy, gx2 = np.gradient(yy, 1/PX); slope = np.hypot(gx2, gy); cl = sm(.75,1.3,slope+.1*n2)[...,None]; strata = (1+.12*np.sin(yy*16+n2*.6)+.05*n3)[...,None]; C = C*(1-cl) + hexc(P['cl'])*strata*cl
    b = sm(-.45,-.75,yy)[...,None]; C = C*(1-b) + hexc(P['bed'])*b
    # 그림자·그늘 굽기
    f = 4; xs, zs = X[::f,::f].ravel(), Z[::f,::f].ravel(); ys = height(xs, zs); O = np.stack([xs, ys+.03, zs], 1); vis = light(scene, O, np.tile((0,1.,0),(len(O),1)), 6, 14).reshape(X[::f,::f].shape); vis = zoom(vis, (sh[0]/vis.shape[0], sh[1]/vis.shape[1]), order=1); vis = gaussian_filter(vis, 2.2)
    if snow: C = C*(vis[...,None]*np.array([1.,1.,1.]) + (1-vis[...,None])*np.array([.45,.58,.8]))
    else: C = C*(vis[...,None] + (1-vis[...,None])*np.array([.30,.40,.46]))
    Image.fromarray((np.clip(C,0,1)*255).astype(np.uint8)).save(A + f'ground_{theme}.webp', quality=74, method=6)
CK = 1.9   # 성 크기
SUN = np.array([-.52,.8,.26]); SUN = SUN/np.linalg.norm(SUN)
def light(tm, O, N, ns, na):
    """햇빛(부드러운 그림자) × 주변 그늘. 1=환함"""
    r = np.random.default_rng(3); tot = np.zeros(len(O)); 
    for i in range(ns): d = SUN + r.normal(size=3)*.045; D = np.tile(d/np.linalg.norm(d), (len(O),1)); tot += ~tm.ray.intersects_any(O + N*.01, D)
    amb = np.zeros(len(O)); 
    for i in range(na): d = r.normal(size=(len(O),3)); d /= np.linalg.norm(d,axis=1,keepdims=True); D = N*1.02+d; D /= np.linalg.norm(D,axis=1,keepdims=True); loc = tm.ray.intersects_first(O + N*.01, D); amb += loc < 0
    return .5*tot/ns + .5*amb/na
def pack(v, n, c, m, ao, f, scale):
    rec = np.zeros(len(v), dtype=[('p','<i2',3),('g','<i2'),('n','i1',3),('ao','u1'),('c','u1',4),('uv','<u2',2),('b','u1',4)])
    rec['p'] = np.round(v*scale); rec['g'] = -32767; rec['n'] = np.round(n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)*127); rec['ao'] = np.round(np.clip(ao,0,1)*255); rec['c'][:,:3] = np.round(np.clip(c,0,1)*255); rec['c'][:,3] = m; rec['b'][:,2] = 255
    return rec.tobytes(), f
LN_Z = (-14.5, 0, 14.5)
if __name__ == '__main__':
    themes = sys.argv[1:] or ['fantasy', 'snow']; meta = {}; blob_ = b''
    def emit(name, v, n, c, m, ao, f, scale):
        global blob_
        key = np.hstack([np.round(v*scale), np.round(n*60), np.round(c*255), m[:,None], np.round(ao*60)[:,None]]); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); f = inv.reshape(-1)[f]; v, n, c, m, ao = v[ix], n[ix], c[ix], m[ix], ao[ix]
        out = []; F = f; 
        while len(F):   # 16비트 번호로 나누기
            u = np.full(len(v), -1); cnt = 0; k = 0; step = 512
            while k < len(F):
                q = np.unique(F[k:k+step]); new = q[u[q] < 0]
                if cnt + len(new) > 65000: break
                u[new] = np.arange(cnt, cnt+len(new)); cnt += len(new); k += step
            k = min(k, len(F)); sel = np.argsort(np.where(u < 0, 1<<30, u))[:cnt]; b, _ = pack(v[sel], n[sel], c[sel], m[sel], ao[sel], None, scale); ff = u[F[:k]].astype('<u2').tobytes(); a0 = len(blob_); blob_ += b + ff; blob_ += b'\0'*(-len(blob_) % 4); out.append([a0, cnt, a0+len(b), k*3]); F = F[k:]
        meta[name] = [out, scale]; print(name, 'verts', len(v), 'tris', len(f), 'chunks', len(out))
    gv, gn, gf = ground_mesh()
    for name, fn in (('tower', tower), ('rubble', rubble), ('castle', castle)):
        v, n, c, m, f = fn().arr(); fl = np.array([[-3,0,-3],[3,0,-3],[3,0,3],[-3,0,3]], float); tm = trimesh.Trimesh(np.vstack([v, fl]), np.vstack([f, np.array([[0,2,1],[0,3,2]])+len(v)]), process=False); emit(name, v, n, c, m, light(tm, v, n, 5, 40), f, 6000)
    lib = {}; out_place = {}
    for th in themes:
        w = place(th); v, n, c, m, f = w.arr(); extra = M()
        for s in range(2): extra.put(castle(), (LN['c'][s][0], 0, LN['c'][s][1]), 0, CK)
        ev, _, _, _, ef = extra.arr(); tm = trimesh.Trimesh(np.vstack([gv, v, ev]), np.vstack([gf, f+len(gv), ef+len(gv)+len(v)]), process=False)
        P = np.array([p for _, p, *_ in w.log], float); shade = light(tm, P + (0,1.3,0), np.tile((0,1.,0),(len(P),1)), 6, 16); L = []
        for (o, p, ry, k, tint, team), sh in zip(w.log, shade):
            a = o.arr(); key = hash((a[0].tobytes(), a[2].tobytes()))
            if key not in lib: lib[key] = (f'p{len(lib)}', a)
            L.append([int(lib[key][0][1:]), *[round(float(q), 3) for q in p], round(float(ry) % 360, 1), round(float(k), 3), round(float(tint), 2), round(float(sh), 2), 0 if team is None else 1 if team == '#2f7df0' else 2])
        out_place[th] = L; paint(th, tm)
    for nm, a in lib.values():
        v, n, c, m, f = a; ex = np.abs(v).max(); fl = np.array([[-4,-.02,-4],[4,-.02,-4],[4,-.02,4],[-4,-.02,4]], float); low = v[:,1].min() < -.4
        tm = trimesh.Trimesh(v if low else np.vstack([v, fl]), f if low else np.vstack([f, np.array([[0,2,1],[0,3,2]])+len(v)]), process=False); emit(nm, v, n, c, m, light(tm, v, n, 5, 32), f, 8000)
    emit('ground', gv, gn, np.ones_like(gv), np.full(len(gv), GROUND*32), np.ones(len(gv)), gf, 700); meta['place'] = out_place
    h = json.dumps(meta).encode(); h += b' '*(-len(h) % 4); open(A + 'world.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob_); print('world.bin', len(blob_), {k:(len(q), sum(meta['p%d'%e[0]][0][0][3]//3 for e in q)) for k,q in out_place.items()})
