"""캐릭터 모형 → 게임용 메쉬(assets/models.bin + faces.webp). 사용: python3 bake.py [이름 …]"""
import sys, os, json, struct, numpy as np
from concurrent.futures import ProcessPoolExecutor
from skimage.measure import marching_cubes
import fast_simplification as fs, trimesh
from chars import *
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('BAKE_OUT', HERE + '/../../assets'); TMP = OUT + '/.bake'
HEADK = 1.1                    # 머리 크기 배율
RECT_H = (-.8, .75, .8, 2.35)   # 얼굴 그림이 덮는 영역 (x0,y0,x1,y1)
RECT_B = (-.6, 0., .6, 1.2)

def mesh_sdf(s, h):
    lo, hi = s.lo - h*2, s.hi + h*2; n = np.ceil((hi - lo)/h).astype(int) + 1
    ax = [lo[i] + np.arange(n[i])*h for i in range(3)]; G = np.stack(np.meshgrid(*ax, indexing='ij'), -1)
    v, f, _, _ = marching_cubes(s(G).astype(np.float32), 0, spacing=(h,)*3); v = v + lo
    return v.astype(np.float32), f[:, ::-1].astype(np.int32)
def snap(s, v, n=5):
    """줄이면서 살짝 어긋난 꼭짓점을 원래 겉면 위로 되돌린다."""
    for _ in range(n):
        g = np.stack([s(v + np.eye(3)[i]*.004) - s(v - np.eye(3)[i]*.004) for i in range(3)], -1)/.008; m = np.maximum((g*g).sum(-1), .05)
        st = g*(s(v)/m)[:,None]; L = np.linalg.norm(st, axis=1, keepdims=True); v = v - st*np.minimum(1, .02/np.maximum(L, 1e-9))
    return v.astype(np.float32)
def grad(s, P, e=.004):
    g = np.stack([s(P + np.eye(3)[i]*e) - s(P - np.eye(3)[i]*e) for i in range(3)], -1)
    return g / (np.linalg.norm(g, axis=-1, keepdims=True) + 1e-9)
def orient(v, f):
    a, b, c = v[f[:,0]], v[f[:,1]], v[f[:,2]]
    return f if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() > 0 else f[:, ::-1]

def split(x):
    """꺾인 모서리에서는 면의 방향을 써서 각진 부분이 또렷하게 보이도록 꼭짓점을 나눈다."""
    v, n, *rest, f = x; fn = np.cross(v[f[:,1]]-v[f[:,0]], v[f[:,2]]-v[f[:,0]]); fn /= np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12
    idx = f.reshape(-1); face = np.repeat(fn, 3, 0); bad = np.einsum('ij,ij->i', face, n[idx]) < .5
    q = np.where(bad[:,None], np.round(face*6)/6, 9.); key = np.hstack([idx[:,None], q]); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    nn = np.where(bad[ix][:,None], face[ix], n[idx[ix]]); o = idx[ix]
    return (v[o], nn, *[r[o] for r in rest], inv.reshape(-1, 3))

def tube(t, lod):
    from scipy.interpolate import CubicSpline
    n = len(t.pts); sub = t.sub if lod == 0 else max(2, t.sub//2); m = t.sides if lod == 0 else max(8, t.sides//2)
    if t.closed: K = np.arange(n+1); CS = CubicSpline(K, np.vstack([t.pts, t.pts[:1]]), bc_type='periodic'); CR = CubicSpline(K, np.append(t.rad, t.rad[0]), bc_type='periodic'); N = n*sub; u = np.linspace(0, n, N+1)
    else: K = np.arange(n); CS = CubicSpline(K, t.pts); CR = CubicSpline(K, t.rad); N = (n-1)*sub; u = np.linspace(0, n-1, N+1)
    C, R = CS(u), np.maximum(CR(u), .01); T = CS(u, 1); T /= np.linalg.norm(T, axis=1, keepdims=True)
    up = np.array(t.flatdir if t.flatdir else (0,1,0) if t.closed else (0,0,1), float); X = []
    for k in range(N+1):
        x = up - T[k]*(up @ T[k])
        if np.linalg.norm(x) < .2: x = X[-1] - T[k]*(X[-1] @ T[k]) if X else np.cross(T[k], (1,0,0))
        x /= np.linalg.norm(x); up = up if t.flatdir else x; X.append(x)
    X = np.array(X); Y = np.cross(T, X); a = np.arange(m+1)/m*2*np.pi
    ring = lambda k, j: C[k] + R[k]*(X[k]*np.cos(a[j])*t.flat + Y[k]*np.sin(a[j]))
    nor = lambda k, j: (X[k]*np.cos(a[j])/t.flat + Y[k]*np.sin(a[j]))
    V, Nn, Co, F = [], [], [], []
    ncol = N if lod == 0 else N
    def quad(p, q, c):
        b = len(V); V.extend(p); Nn.extend(q); Co.extend([c]*len(p)); F.extend([(b,b+1,b+2),(b,b+2,b+3)] if len(p)==4 else [(b,b+1,b+2)])
    for k in range(N):
        for j in range(m):
            i0 = k*t.sub//sub
            c = hexc(t.col(i0, j+.5, (n if t.closed else n-1)*t.sub, m))
            quad([ring(k,j),ring(k+1,j),ring(k+1,j+1),ring(k,j+1)], [nor(k,j),nor(k+1,j),nor(k+1,j+1),nor(k,j+1)], c)
    if not t.closed:
        for k, s in ((0,-1),(N,1)):
            c = hexc(t.col(min(k,N-1)*t.sub//sub, .5, (n-1)*t.sub, m))
            for j in range(m):
                p = [C[k]+T[k]*s*R[k]*.35*t.flat, ring(k,j), ring(k,j+1)]; quad(p if s>0 else p[::-1], [T[k]*s, nor(k,j)*.7+T[k]*s*.7, nor(k,j+1)*.7+T[k]*s*.7][::1 if s>0 else -1], c)
    V, Nn, Co, F = np.array(V, np.float32), np.array(Nn), np.array(Co), np.array(F)
    Nn /= np.linalg.norm(Nn, axis=1, keepdims=True)
    key = np.round(np.hstack([V, Nn*.2, Co]), 4); _, ix, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    F = inv.reshape(-1)[F]; V, Nn, Co = V[ix], Nn[ix], Co[ix]
    fn = np.cross(V[F[:,1]]-V[F[:,0]], V[F[:,2]]-V[F[:,0]]); bad = np.einsum('ij,ij->i', fn, Nn[F].sum(1)) < 0; F[bad] = F[bad][:, ::-1]
    F = F[np.linalg.norm(fn, axis=1) > 1e-9]
    return V, F, Nn, Co

def build(name, idx, total, lods):
    ch = CH[name]; parts = ch['parts']; hi = []
    for p in parts:
        if isinstance(p.shape, Tube): hi.append(None); continue
        size = (p.shape.hi - p.shape.lo).max(); thin = (p.shape.hi - p.shape.lo).min(); h = min(p.res, max(size/26, .012)); h = max(min(h, thin/3.2), size/80); v, f = mesh_sdf(p.shape, h)
        hi.append((v, orient(v, f)))
    area = [0 if m is None else trimesh.Trimesh(m[0], m[1], process=False).area for m in hi]; res = []
    for lod, budget in enumerate(lods):
        tub = [tube(p.shape, lod) if isinstance(p.shape, Tube) else None for p in parts]
        w = np.array([a**.62 * p.keep for a, p in zip(area, parts)]); left = budget - sum(len(t[1]) for t in tub if t); w = w/w.sum()*left
        VS = []; KIND = []
        for p, m, t, tgt, a0 in zip(parts, hi, tub, w, area):
            if t: v, f, n, c = t; c8 = c
            else:
                v, f = m; tgt = int(max(tgt, 24 if not lod else 240 if a0 > 1.6 else 110 if a0 > .5 else 40 if a0 > .15 else 14, p.lo if lod else 0))
                if lod and a0 < .02: continue
                for ag in (3, 5, 7, 9):
                    if len(f) <= tgt*1.05: break
                    v2, f2 = fs.simplify(v, f, target_count=tgt, agg=ag); ext = (p.shape.hi - p.shape.lo).max()
                    er = np.abs(p.shape(np.asarray(v2, float)))
                    if len(f2) >= 8 and np.percentile(er, 97) < min(.05, ext*.08) and er.max() < .13 and np.abs(np.concatenate([v2.min(0) - v.min(0), v2.max(0) - v.max(0)])).max() < max(.05, ext*.09): v, f = v2, f2
                v = np.asarray(v, np.float32)
                if len(f) < len(m[1]): v = snap(p.shape, v)
                n = grad(p.shape, v); c8 = np.tile(hexc(p.col), (len(v), 1))
                fn = np.cross(v[f[:,1]]-v[f[:,0]], v[f[:,2]]-v[f[:,0]]); 
                if np.einsum('ij,ij->i', fn, n[f].sum(1)).sum() < 0: f = f[:, ::-1]
            if type(p.shape) is Blend: b, w0 = p.shape.weights(v)
            else: b = np.tile([p.bone, p.bone], (len(v), 1)); w0 = np.ones(len(v))
            uv = np.zeros((len(v), 2)); gate = np.full(len(v), -1.)
            if p.tex == 'h' or (p.tex == 'b' and ch.get('body')):
                r = RECT_H if p.tex == 'h' else RECT_B; g = np.stack([(v[:,0]-r[0])/(r[2]-r[0]), 1-(v[:,1]-r[1])/(r[3]-r[1])], 1); g = np.clip(g, .004, .996)
                col, row = idx % 5, idx // 5
                if p.tex == 'h': uv = np.stack([(col + g[:,0])/5, (row + g[:,1])*512/1280], 1)
                else: uv = np.stack([(idx + g[:,0])/10, (1024 + g[:,1]*256)/1280], 1)
                gate = np.clip(n[:,2], -1, 1)
            hw = np.where(b[:,0] == HEAD, w0, 0) + np.where((b[:,1] == HEAD) & (b[:,0] != HEAD), 1-w0, 0); v = (v + (v - np.array([0, 1.0, 0]))*(HEADK - 1)*hw[:,None]).astype(np.float32)
            VS.append((v, n, c8, np.full(len(v), p.mat*32 + int(round(p.gloss*31))), b, w0, uv, gate, f)); KIND.append(bool(t))
        VS = [split(x) if not t else x for x, t in zip(VS, KIND)]; off = 0; Z = []
        for x in VS: Z.append(x[:8] + (x[8] + off,)); off += len(x[0])
        VS = Z
        V, N, C, M, B, W, UV, GT, F = [np.concatenate([x[i] for x in VS]) for i in range(9)]
        # 그늘(앰비언트 오클루전) 굽기
        tm = trimesh.Trimesh(V, F, process=False); rng = np.random.default_rng(1); k = 48
        d = rng.normal(size=(k,3)); d /= np.linalg.norm(d, axis=1, keepdims=True); D = np.repeat(N[:,None], k, 1) + d[None]*.98; D /= np.linalg.norm(D, axis=2, keepdims=True)
        O = np.repeat(V[:,None] + N[:,None]*.012, k, 1); 
        loc, ir, _ = tm.ray.intersects_location(O.reshape(-1,3), D.reshape(-1,3), multiple_hits=False)
        dist = np.full(len(V)*k, 9.); dist[ir] = np.linalg.norm(loc - O.reshape(-1,3)[ir], axis=1); ao = np.clip(dist/.7, 0, 1).reshape(-1, k).mean(1)
        ground = np.clip(V[:,1]/.35, 0, 1)*.25 + .75; ao = np.clip(ao*1.05, 0, 1)*np.where(N[:,1]<0, ground, 1)
        rec = np.zeros(len(V), dtype=[('p','<i2',3),('g','<i2'),('n','i1',3),('ao','u1'),('c','u1',4),('uv','<u2',2),('b','u1',4)])
        rec['p'] = np.round(V*8192); rec['g'] = np.round(GT*32767); rec['n'] = np.round(N*127); rec['ao'] = np.round(ao*255); rec['c'][:,:3] = np.round(C*255); rec['c'][:,3] = M
        rec['uv'] = np.round(UV*65535); rec['b'][:,:2] = B; rec['b'][:,2] = np.round(W*255)
        res.append((rec.tobytes(), F.astype('<u2').tobytes(), len(V), len(F)))
    return name, res

def svg(ch, r, px, k):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{px}" viewBox="{r[0]} {-r[3]} {r[2]-r[0]} {r[3]-r[1]}"><defs><filter id="b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation=".014"/></filter></defs><g transform="scale(1 -1)">{ch.get(k,"")}</g></svg>'
if __name__ == '__main__':
    os.makedirs(TMP, exist_ok=True); names = list(CH); todo = sys.argv[1:] or names
    with ProcessPoolExecutor() as ex:
        for name, res in ex.map(build, todo, [names.index(n) for n in todo], [len(names)]*len(todo), [(7600, 1500)]*len(todo)):
            np.save(f'{TMP}/{name}.npy', np.array(res, dtype=object), allow_pickle=True); print(name, [(r[2], r[3]) for r in res])
    blob = b''; meta = {}
    for n in names:
        if not os.path.exists(f'{TMP}/{n}.npy'): continue
        meta[n] = []
        for v, f, nv, nf in np.load(f'{TMP}/{n}.npy', allow_pickle=True):
            meta[n].append([len(blob), nv, len(blob)+len(v), nf]); blob += v + f; blob += b'\0'*(-len(blob) % 4)
    h = json.dumps(meta).encode(); h += b' '*(-len(h) % 4); open(OUT + '/models.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob)
    page = '<body style="margin:0;width:2560px;height:1280px;position:relative">' + ''.join(
        f'<div style="position:absolute;left:{(i%5)*512}px;top:{(i//5)*512}px;width:512px;height:512px;overflow:hidden">{svg(CH[n],RECT_H,512,"svg").replace("url(#m)",f"url(#m{i})").replace(chr(34)+"m"+chr(34),chr(34)+f"m{i}"+chr(34))}</div><div style="position:absolute;left:{i*256}px;top:1024px;width:256px;height:256px;overflow:hidden">{svg(CH[n],RECT_B,256,"body")}</div>' for i, n in enumerate(names))
    open(TMP + '/faces.html', 'w').write(page)
    print('models.bin', os.path.getsize(OUT + '/models.bin'))
