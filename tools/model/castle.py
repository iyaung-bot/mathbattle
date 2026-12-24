"""선생님이 3D 빌드로 만든 성(castle_src.npz)을 게임 모형으로 바꾼다. lite=False 자세한 것(선생님 큰 화면), lite=True 가벼운 것(학생)."""
import os, numpy as np, trimesh
import fast_simplification as fs
from scipy.spatial import cKDTree
HERE = os.path.dirname(os.path.abspath(__file__)); D = np.load(HERE + '/castle_src.npz'); PARTS = [str(x) for x in D['parts']]
VINYL, METAL, JELLY, GLOW, MATTE, TEAM = range(6)
CK, TK, BK = 1.9, 1.7, 1.35   # 게임에서 곱하는 크기(성·탑·다리)
SCALE = {'castle1': .0435/CK, 'castle2': .0412/CK, 'castle3': .0386/CK, 'ruin': .0412/CK, 'tower': .0365/TK, 'rubble': .0365/TK}
def hexc(h): return np.array([int(h[i:i+2], 16)/255 for i in (1,3,5)])
#            색, 윤기, 재질, 가벼운 판에서 남길 면의 비율
LOOK = {'base': ('#b4bac1', .15, VINYL, .34), 'roof': ((1,1,1), .4, TEAM, .24), 'ruin_roof': ((.92,.92,.95), .3, TEAM, .3), 'banner': ((1,1,1), .25, TEAM, 1),
        'door': ('#a5642f', .15, VINYL, 1), 'beam': ('#7a4522', .1, VINYL, 1), 'bridge_deck': ('#b9763c', .12, VINYL, 1), 'bridge_rail': ('#8d5426', .12, VINYL, .55), 'rail_caps': ('#f2b83a', .85, METAL, .5),
        'door_trim': ('#f2b83a', .85, METAL, 1), 'star': ('#f2b83a', .9, METAL, 1), 'finial': ('#f2b83a', .9, METAL, .1), 'flag_pole': ('#f2b83a', .85, METAL, .16), 'banner_rod': ('#f2b83a', .85, METAL, .4), 'window': ('#ffd66b', .3, GLOW, .12), 'lantern': ('#ffd66b', .3, GLOW, .3), 'tower': ('#efe2c4', .12, VINYL, .1), 'ruin_tower': ('#e6d8ba', .1, VINYL, 1)}
STONE = ('#efe2c4', .12, VINYL, 1)
def weld(v, f):
    _, ix, inv = np.unique(np.round(v*200), axis=0, return_index=True, return_inverse=True); f = inv.reshape(-1)[f]; return v[ix], f[(f[:,0]!=f[:,1])&(f[:,1]!=f[:,2])&(f[:,0]!=f[:,2])]
def crease(v, f, deg=38):
    """꺾인 곳은 각지게, 둥근 곳은 매끈하게"""
    a, b, c = v[f[:,0]], v[f[:,1]], v[f[:,2]]; w = np.cross(b-a, c-a); ar = np.linalg.norm(w, axis=1); keep = ar > 1e-9; f, w, ar = f[keep], w[keep], ar[keep]; u = w/ar[:,None]
    at = [[] for _ in range(len(v))]
    for i, t in enumerate(f):
        for q in t: at[q].append(i)
    N = np.zeros((len(f), 3, 3)); lim = np.cos(np.radians(deg))
    for i, t in enumerate(f):
        for j, q in enumerate(t): k = np.array(at[q]); k = k[u[k] @ u[i] > lim]; N[i, j] = w[k].sum(0)
    N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12; return v[f].reshape(-1,3), N.reshape(-1,3), np.arange(len(f)*3).reshape(-1,3), keep
def split(v, n, f, k, mx):
    """긴 면을 잘게 나눠 그늘이 곱게 구워지게 한다"""
    for _ in range(6):
        e = np.stack([np.linalg.norm(v[f[:,i]]-v[f[:,(i+1)%3]], axis=1) for i in range(3)], 1); j = e.argmax(1); m = e.max(1) > mx
        if not m.any(): break
        # 이웃 면과 어긋나지 않게: 긴 변의 가운데 점은 두 면이 같은 자리에 만든다
        a, b, c = f[np.arange(len(f)), j], f[np.arange(len(f)), (j+1)%3], f[np.arange(len(f)), (j+2)%3]; i = np.where(m)[0]; o = len(v); q = o + np.arange(len(i))
        v = np.vstack([v, (v[a[i]]+v[b[i]])/2]); nn = n[a[i]]+n[b[i]]; n = np.vstack([n, nn/(np.linalg.norm(nn,axis=1,keepdims=True)+1e-9)])
        f = np.vstack([f[~m], np.stack([a[i], q, c[i]], 1), np.stack([q, b[i], c[i]], 1)]); k = np.concatenate([k[~m], k[i], k[i]])
    return v, n, f, k
def turn(prof, n, a0=0.):
    """물레로 빚기: (반지름, 높이) 줄을 돌린다. 마디마다 면을 나눠 또렷하게"""
    a = np.arange(n+1)/n*2*np.pi + a0; V, N, F, o = [], [], [], 0
    for (r0, z0), (r1, z1) in zip(prof[:-1], prof[1:]):
        q = np.array([z1-z0, r0-r1], float); q /= np.linalg.norm(q)+1e-9
        for rr, zz in ((r0, z0), (r1, z1)): V.append(np.stack([np.cos(a)*rr, np.sin(a)*rr, np.full(n+1, zz)], 1)); N.append(np.stack([np.cos(a)*q[0], np.sin(a)*q[0], np.full(n+1, q[1])], 1))
        for j in range(n): F += [(o+j, o+j+1, o+n+2+j), (o+j, o+n+2+j, o+n+1+j)]
        o += 2*(n+1)
    v, n_, f = np.concatenate(V), np.concatenate(N), np.array(F); w = np.cross(v[f[:,1]]-v[f[:,0]], v[f[:,2]]-v[f[:,0]]); return v, n_, f[np.linalg.norm(w, axis=1) > 1e-9]
def box(x0, x1, y0, y1, z0, z1, a):
    """바깥(+x)을 보는 상자를 a 만큼 돌린다: 윗면·바깥·안쪽·옆면"""
    P = np.array([(x,y,z) for x in (x0,x1) for y in (y0,y1) for z in (z0,z1)], float); Q = (((1,3,7,5),(0,0,1)), ((4,5,7,6),(1,0,0)), ((0,2,3,1),(-1,0,0)), ((0,1,5,4),(0,-1,0)), ((2,6,7,3),(0,1,0))); V, N, F = [], [], []
    for q, n in Q:
        t = P[list(q)]; o = len(V)*4; w = np.cross(t[1]-t[0], t[2]-t[0]); V.append(t); N.append(np.tile(n, (4,1))); F += [(o,o+1,o+2),(o,o+2,o+3)] if w @ np.array(n) > 0 else [(o,o+2,o+1),(o,o+3,o+2)]
    R = np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); return np.concatenate(V) @ R.T, np.concatenate(N).astype(float) @ R.T, np.array(F)
def join(L):
    o = 0; V, N, F, I = [], [], [], []
    for i, (v, n, f) in enumerate(L): V.append(v); N.append(n); F.append(f+o); I.append(np.full(len(f), i)); o += len(v)
    return np.concatenate(V), np.concatenate(N), np.concatenate(F), np.concatenate(I)
BLOCKS = {75: 26, 97: 32, 120: 38, 50: 18}
def fresh(part, v, lite):
    """둥근 부품은 도면 치수를 재서 알맞은 면 수로 새로 빚는다 → 점, 방향, 면, 조각 번호 (없으면 None)"""
    lo, hi = v.min(0), v.max(0); h = hi[2]-lo[2]
    if part == 'base':
        r = round(np.hypot(*v[:,:2].T).max()*.994); r = min(BLOCKS, key=lambda k: abs(k-r)); n = BLOCKS[r]; top = h-1.8; k = 5 if lite else max(8, r//6); c = turn([(r-5-(r-5)*i/k, top) for i in range(k+1)], 28 if lite else 72); w = 2*np.pi*r/n-1.6
        return join([c]+[box(r-5, r, -w/2, w/2, 0, h, 2*np.pi*i/n) for i in range(n)])
    if part == 'roof' and lite:
        c = np.append((lo[:2]+hi[:2])/2, lo[2]); r = (hi[0]-lo[0])/2; a = turn([(r*.7, 0), (r, 0), (r, 2.5), (r*.6, h*.36), (r*.68, h*.35), (r*.32, h*.68), (r*.38, h*.67), (.1, h)], 14 if r > 15 else 10); return a[0]+c, a[1], a[2], np.zeros(len(a[2]), int)
    if part == 'tower' and lite:
        q = v[v[:,2] < lo[2]+.1]; c = np.append((q[:,:2].min(0)+q[:,:2].max(0))/2, lo[2]); r = np.ptp(q[:,0])/2-4; g = np.random.default_rng(int(r*7+h)); L = [turn([(r+4, 0), (r+4, 3), (r, 11), (r*.94, h-13), (r+3, h-7), (r+3, h), (0, h)], 14)]; m = 7 if r > 14 else 3
        for i in range(m): z = 16+(h-36)*i/(m-1); a = -np.pi/2 + (-1)**i*(.55+.5*g.random()); L.append(box(r*.9, r*.97+1.3, -r*.25, r*.25, z-2.25, z+2.25, a))
        V, N, F, I = join(L); return V+c, N, F, I
    if part == 'window' and lite:
        x, y = (lo[0]+hi[0])/2, lo[1]; L = []
        for k, dy in ((1.45, -.0), (1., -.5)):
            a = np.linspace(0, np.pi, 7); w = (hi[0]-lo[0])/2*k; e = 2*(k-1)*3; P = np.array([(x-w, y+dy, lo[2]-e), (x+w, y+dy, lo[2]-e)]+[(x+w*np.cos(t), y+dy, hi[2]-(hi[0]-lo[0])/2+w*np.sin(t)) for t in a]); L.append((P, np.tile((0,-1.,0), (len(P),1)), np.array([(0, i, i+1) for i in range(1, len(P)-1)])))
        return join(L)
    if part in ('finial', 'flag_pole') and lite:
        c = np.append((lo[:2]+hi[:2])/2, lo[2]); R = (hi[0]-lo[0])/2; a = turn([(R*.8, 0), (R, h*.35), (R*.5, h*.7), (.05, h)] if part == 'finial' else [(R*.42, 0), (R*.42, h-4.6), (R, h-3), (R*.6, h-.6), (0, h)], 6); return a[0]+c, a[1], a[2], np.zeros(len(a[2]), int)
def walk(x): a = np.abs(x); return np.where(a < 4.19, .135+1.01*np.cos(np.minimum(a,4.19)/4.19*np.pi/2), np.where(a < 4.52, .135*(4.52-a)/.33, 0))   # src/lanes.js 의 다리 높이와 같다
def warp(v):
    """다리: 캐릭터가 걷는 높이에 바닥이 꼭 맞게 휜다"""
    s = 4.52/77.5; x = v[:,0]; top = np.where(np.abs(x) <= 60.5, 27-(109-np.sqrt(109**2-np.minimum(np.abs(x),60.5)**2)), 9.); y = walk(x*s) - .02 + (v[:,2]-top)*s
    y = np.where((np.abs(x) > 60.5) & (v[:,2] < .6), -1.0, y); return np.stack([x*s, y, -v[:,1]*s*1.27], 1)/BK
def cad(name, lite, seed=1):
    """→ 점, 방향, 색, 재질, 면"""
    v, n, f, fid, ar, pt, bd = [D[name+'_'+k] for k in 'vnfiapb']; v = v.astype(float); n = n/127.; f = f.astype(int); g = np.random.default_rng(seed); V, N, C, M, F = [], [], [], [], []; o = 0
    under = lambda t: (v[f[t]][:,:,2].max(1) < .05) if name != 'bridge' else np.zeros(t.sum(), bool)
    for b in np.unique(bd):
        t = bd == b; part = PARTS[pt[t][0]]
        if part == 'flag': continue   # 깃발 천은 반 마크를 새겨 게임이 직접 그린다(펄럭임)
        col, gloss, mat, keep = LOOK.get(part, STONE); col = hexc(col) if isinstance(col, str) else np.array(col, float)
        t[np.where(t)[0][under(t)]] = False; q = f[t]; ids = fid[t]; big = ar[t]
        new = fresh(part, v[np.unique(q)], lite)
        if new: vv, nn, ff, ids = new; src = np.arange(len(ff)); vv = vv[ff].reshape(-1,3); nn = nn[ff].reshape(-1,3); ff = np.arange(len(vv)).reshape(-1,3); big = np.where(ids > 0, 60., 9e9)
        elif lite and keep >= 1: vv = v[q].reshape(-1,3); nn = n[q].reshape(-1,3); ff = np.arange(len(vv)).reshape(-1,3); src = np.arange(len(q))
        elif lite:
            w, r = weld(v, q); u = np.unique(r); mp = np.full(len(w), -1); mp[u] = np.arange(len(u)); w, r = w[u], mp[r]; tr = cKDTree(np.vstack([v[q].mean(1)]+[v[q][:,i]*.6+v[q].mean(1)*.4 for i in range(3)]))
            pv, pf = fs.simplify(w.astype('f4'), r.astype('i4'), target_reduction=1-keep, agg=6); w, r = weld(pv.astype(float), pf.astype(int))
            vv, nn, ff, _ = crease(w, r, 42 if mat != TEAM else 30); src = tr.query(vv.reshape(-1,3,3).mean(1))[1] % len(q)
        else:
            u = np.unique(q); mp = np.full(len(v), -1); mp[u] = np.arange(len(u)); vv, nn, ff, src = split(v[u], n[u], mp[q], np.arange(len(q)), {'tower': 26, 'ruin_tower': 26, 'base': 30, 'roof': 22, 'flag': 40}.get(part, 13))
            vv = vv[ff].reshape(-1,3); nn = nn[ff].reshape(-1,3); ff = np.arange(len(vv)).reshape(-1,3)
        idk, bg = ids[src], big[src]
        # 튀어나온 돌은 하나하나 조금씩 다른 색
        tint = 1 + g.uniform(-.13, .05, 70000); small = (bg < (260 if part != 'bridge_deck' else 1e9)) & (part not in ('window','star','flag','flag_pole','finial','roof','lantern')); k = np.where(small, tint[idk], 1.)[:,None]*np.ones((1,3))
        z = vv[:,2]; c = np.repeat(k, 3, 0).reshape(-1,3)*col
        if part == 'roof': h = (z-z.min())/np.ptp(z); c = c*(.86+.2*h)[:,None]
        mm = np.full(len(vv), mat*32+int(round(gloss*31)))
        if part == 'window' and lite: e = np.repeat(ids[src] == 0, 3); c[e] = hexc('#cdbf9e'); mm[e] = VINYL*32+3   # 창틀
        V.append(vv); N.append(nn); C.append(np.clip(c,0,1)); M.append(mm); F.append(ff+o); o += len(vv)
    V, N, C, M, F = [np.concatenate(x) for x in (V, N, C, M, F)]
    if name == 'bridge':
        e = 1e-3; V2 = warp(V); T = warp(V+N*0.05)-V2; N = T/(np.linalg.norm(T,axis=1,keepdims=True)+1e-9); V = V2   # 휘어도 방향은 거의 같다
    else: V = np.stack([V[:,0], V[:,2], -V[:,1]], 1)*SCALE[name]; N = np.stack([N[:,0], N[:,2], -N[:,1]], 1)
    return V, N, C, M, F
if __name__ == '__main__':
    for k in ('castle1','castle2','castle3','ruin','tower','rubble','bridge'): print(k, *[(len(cad(k,q)[4]), cad(k,q)[0].min(0).round(2), cad(k,q)[0].max(0).round(2)) for q in (True, False)])
