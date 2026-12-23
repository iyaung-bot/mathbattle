"""입체 도형(부호 거리 함수)을 섞어 캐릭터를 빚는 작은 도구."""
import numpy as np

def rot(rx=0, ry=0, rz=0):
    x, y, z = np.radians([rx, ry, rz])
    X = np.array([[1,0,0],[0,np.cos(x),-np.sin(x)],[0,np.sin(x),np.cos(x)]])
    Y = np.array([[np.cos(y),0,np.sin(y)],[0,1,0],[-np.sin(y),0,np.cos(y)]])
    Z = np.array([[np.cos(z),-np.sin(z),0],[np.sin(z),np.cos(z),0],[0,0,1]])
    return Z @ Y @ X

class S:
    def __init__(self, f, lo, hi):
        self.f, self.lo, self.hi = f, np.array(lo, float), np.array(hi, float)
    def __call__(self, P): return self.f(P)
    def at(self, c=(0,0,0), r=(0,0,0)):
        """원점에서 만든 도형을 돌린 뒤 c로 옮긴다."""
        c = np.array(c, float); R = rot(*r); f = self.f
        C = np.array([[x,y,z] for x in (self.lo[0],self.hi[0]) for y in (self.lo[1],self.hi[1]) for z in (self.lo[2],self.hi[2])]) @ R.T + c
        return S(lambda P: f((P - c) @ R), C.min(0), C.max(0))
    def grow(self, a):
        f = self.f; return S(lambda P: f(P) - a, self.lo - a, self.hi + a)
    def cut(self, o, k=0.0):
        f = self.f
        return S(lambda P: smax(f(P), -o.f(P), k), self.lo, self.hi)
    def both(self, o, k=0.0):
        f = self.f
        return S(lambda P: smax(f(P), o.f(P), k), np.maximum(self.lo, o.lo), np.minimum(self.hi, o.hi))
    def mask(self, g, k=0.0):
        """g(P)<0 인 곳만 남긴다."""
        f = self.f
        return S(lambda P: smax(f(P), g(P), k), self.lo, self.hi)

def smin(a, b, k):
    if k <= 0: return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)

def ell(c, r, ro=(0,0,0)):
    r = np.array(r if np.ndim(r) else (r,r,r), float)
    def f(P):
        k0 = np.linalg.norm(P / r, axis=-1); k1 = np.linalg.norm(P / (r*r), axis=-1)
        return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
    return S(f, -r, r).at(c, ro)
def sup(c, r, p=2.5, ro=(0,0,0)):
    """통통한 네모 공 (초타원체)"""
    r = np.array(r, float)
    def f(P):
        q = np.abs(P / r) + 1e-6
        k0 = (q ** p).sum(-1) ** (1/p)
        g = np.linalg.norm((q ** (p-1)) / r, axis=-1) * k0 ** (1-p)
        return (k0 - 1) / np.maximum(g, 1e-6)
    return S(f, -r, r).at(c, ro)
def cone(a, b, ra, rb):
    a, b = np.array(a, float), np.array(b, float); ba = b - a; L = ba @ ba
    def f(P):
        t = np.clip(((P - a) @ ba) / L, 0, 1)
        return np.linalg.norm(P - a - t[..., None] * ba, axis=-1) - (ra + (rb - ra) * t)
    m = max(ra, rb)
    return S(f, np.minimum(a, b) - m, np.maximum(a, b) + m)
def box(c, h, r=.02, ro=(0,0,0)):
    h = np.array(h, float)
    def f(P):
        q = np.abs(P) - (h - r)
        return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r
    return S(f, -h, h).at(c, ro)
def torus(c, R, r, ro=(0,0,0), sy=1.0):
    """XZ 평면에 놓인 고리. sy = 단면 세로 비율"""
    def f(P):
        q = np.hypot(P[...,0], P[...,2]) - R
        return np.hypot(q, P[...,1] / sy) - r
    return S(f, (-R-r, -r*sy, -R-r), (R+r, r*sy, R+r)).at(c, ro)
def cyl(c, R, h, r=.02, ro=(0,0,0)):
    """세로축 원기둥(모서리 둥글게)"""
    def f(P):
        a = np.hypot(P[...,0], P[...,2]) - (R - r); b = np.abs(P[...,1]) - (h - r)
        return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a,0), np.maximum(b,0)) - r
    return S(f, (-R,-h,-R), (R,h,R)).at(c, ro)
def lathe(c, prof, ro=(0,0,0), k=1.0):
    """세로축 회전체. prof = [(y, r), ...] 아래→위"""
    p = np.array(prof, float); R = p[:,1].max()
    from scipy.interpolate import PchipInterpolator
    F = PchipInterpolator(p[:,0], p[:,1]); lo, hi = p[0,0], p[-1,0]; D = F.derivative()
    def f(P):
        y = np.clip(P[...,1], lo, hi); q = np.hypot(P[...,0], P[...,2])
        d = (q - F(y)) / np.sqrt(1 + np.clip(D(y),-4,4)**2)
        o = np.maximum(lo - P[...,1], P[...,1] - hi)
        return np.maximum(d, o)
    return S(f, (-R,lo,-R), (R,hi,R)).at(c, ro)
def prism(c, f2, half, r=.01, ro=(0,0,0), ext=1.0):
    """2D 도형(f2)을 Z 방향으로 두께를 준 것"""
    def f(P):
        a = f2(P[...,0], P[...,1]) + r; b = np.abs(P[...,2]) - (half - r)
        return np.minimum(np.maximum(a, b), 0) + np.hypot(np.maximum(a,0), np.maximum(b,0)) - r
    return S(f, (-ext,-ext,-half), (ext,ext,half)).at(c, ro)

def star2(R, inner=.55, n=5):
    v = np.array([[(R if i%2==0 else R*inner)*np.sin(np.pi*i/n), (R if i%2==0 else R*inner)*np.cos(np.pi*i/n)] for i in range(2*n)])
    return poly2(v)
def poly2(v):
    v = np.array(v, float)
    def f(x, y):
        d = np.full(x.shape, 1e9); s = np.zeros(x.shape, bool); n = len(v)
        for i in range(n):
            a, b = v[i], v[(i+1)%n]; e = b - a
            wx, wy = x - a[0], y - a[1]
            t = np.clip((wx*e[0] + wy*e[1]) / (e@e), 0, 1)
            d = np.minimum(d, np.hypot(wx - e[0]*t, wy - e[1]*t))
            c = (a[1] > y) != (b[1] > y)
            with np.errstate(divide='ignore', invalid='ignore'):
                s ^= c & (x < (b[0]-a[0]) * (y - a[1]) / (b[1]-a[1] + 1e-12) + a[0])
        return np.where(s, -d, d)
    return f
def heart2(w):
    t = np.linspace(0, 2*np.pi, 40, endpoint=False)
    return poly2(np.stack([w*np.sin(t)**3, w*(13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t))/16], 1))

class Blend(S):
    """여러 도형을 부드럽게 이어 붙인다. items=[(뼈, 도형)]"""
    def __init__(self, items, k=.12):
        self.items, self.k = items, k
        self.lo = np.min([s.lo for _, s in items], 0); self.hi = np.max([s.hi for _, s in items], 0)
    def f(self, P):
        d = None
        for _, s in self.items:
            e = s(P); d = e if d is None else smin(d, e, self.k)
        return d
    def weights(self, P, sharp=.05):
        W = np.zeros((len(P), 8)); D = np.full((len(P), 8), 1e9)
        for b, s in self.items: D[:, b] = np.minimum(D[:, b], s(P))
        W = np.exp(-(D - D.min(1, keepdims=True)) / sharp)
        o = np.argsort(-W, 1)[:, :2]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True)
        return o, w[:, 0]
