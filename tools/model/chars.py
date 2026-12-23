"""그림 10장을 설계도로 삼아 만든 캐릭터 입체 모형. 단위: 발바닥 y=0, 정수리 y≈2, 얼굴은 +Z 쪽."""
import numpy as np
from sdf import *
BODY, HEAD, ARM_A, ARM_B, LEG_A, LEG_B, TAIL = range(7)   # A=화면 왼쪽(-x), B=오른쪽(+x)
VINYL, METAL, JELLY, GLOW, MATTE = range(5)

class Tube:
    """줄무늬를 또렷하게 넣을 수 있는 관(목도리, 꼬리 등)"""
    def __init__(self, pts, rad, col, sides=16, sub=4, flat=1.0, closed=False, flatdir=None):
        self.pts, self.rad, self.col, self.sides, self.sub, self.flat, self.closed, self.flatdir = np.array(pts,float), rad, col, sides, sub, flat, closed, flatdir

class Part:
    def __init__(self, bone, shape, col, gloss=.45, mat=VINYL, tex=None, res=.03, keep=1.0, lo=0):
        self.bone, self.shape, self.col, self.gloss, self.mat, self.tex, self.res, self.keep = bone, shape, col, gloss, mat, tex, res, keep
        self.lo = lo

def hexc(h):
    if len(h) == 4: h = '#' + ''.join(c*2 for c in h[1:])
    return tuple(int(h[i:i+2], 16)/255 for i in (1,3,5))
def band(head, y, h, out=.03, tilt=0, k=.03):
    t = np.tan(np.radians(tilt))
    return head.grow(out).mask(lambda P: np.abs(P[...,1] - y - P[...,0]*t) - h, k)
def leaf(a, b, w, th=.035, ro=(0,0,0)):
    """리본 꼬리, 스카프 자락"""
    a, b = np.array(a,float), np.array(b,float); d = b-a; L = np.linalg.norm(d); d/=L
    up = np.array([0,0,1.]); s = np.cross(d, up); s/= np.linalg.norm(s)+1e-9; up = np.cross(s, d); c=(a+b)/2
    def f(P):
        q = P-c; u=(q@d)/(L/2); v=q@s; t=q@up; ww = w*np.clip(.55+.45*u,.1,1)
        k0=np.sqrt(np.abs(u)**4+np.abs(v/ww)**2.6+np.abs(t/th)**2)
        return (k0-1)*th*.8
    m=np.array([L/2+w]*3); return S(f, c-m, c+m)
def legs(x, top, rt, ra, foot, ang=.02, z=0):
    out=[]
    for b, s in ((LEG_A,-1),(LEG_B,1)):
        out.append((b, cone((s*x*.92, top, z), (s*(x+ang), foot[1]*1.1, z+.01), rt, ra)))
        out.append((b, ell((s*(x+ang), foot[1], z+foot[2]*.35), foot)))
    return out
def mir(f): return f(-1), f(1)

# ── 얼굴 그리기(SVG, 모델 좌표 그대로) ─────────────────────────────
def eye(x, y, rx, ry, iris='#4a2c1c', hi=-1, spark=False, lash=True, white=.0, tilt=0):
    rx *= 1.09; ry *= 1.07; s = f'<g transform="translate({x} {y}) rotate({tilt})">'
    s += f'<ellipse rx="{rx*1.12}" ry="{ry*1.1}" fill="#2a1712"/>' if lash else ''
    s += f'<ellipse cy="{-ry*.03}" rx="{rx}" ry="{ry}" fill="#fff"/>'
    ix = -np.sign(x)*rx*white
    s += f'<ellipse cx="{ix}" rx="{rx*.86}" ry="{ry*.9}" fill="#140b0a"/>'
    s += f'<ellipse cx="{ix}" cy="{-ry*.3}" rx="{rx*.68}" ry="{ry*.52}" fill="{iris}"/>'
    s += f'<ellipse cx="{ix}" cy="{ry*.08}" rx="{rx*.55}" ry="{ry*.6}" fill="#120a0a"/>'
    s += f'<ellipse cx="{ix-hi*rx*.3}" cy="{ry*.38}" rx="{rx*.3}" ry="{ry*.29}" fill="#fff"/>'
    s += f'<circle cx="{ix+hi*rx*.36}" cy="{-ry*.45}" r="{rx*.13}" fill="#fff" opacity=".9"/>'
    if spark:
        a = rx*.24; b = a*.22; cx, cy = ix+hi*rx*.1, -ry*.46
        s += f'<path transform="translate({cx} {cy})" d="M0 {a}L{b} {b}L{a} 0L{b} {-b}L0 {-a}L{-b} {-b}L{-a} 0L{-b} {b}Z" fill="#fff"/>'
    return s + '</g>'
def eyes(x, y, rx, ry, **k): return eye(-x, y, rx, ry, **k) + eye(x, y, rx, ry, **k)
def blush(x, y, r=.12, c='#ff6f61', o=.62):
    return ''.join(f'<ellipse cx="{s*x}" cy="{y}" rx="{r}" ry="{r*.78}" fill="{c}" opacity="{o}" filter="url(#b)"/>' for s in (-1,1))
def mouth(y, w, h, x=0, dark='#5a1c1a', tongue='#f0746a', teeth=0, line=None):
    s = f'<g transform="translate({x} {y})"><clipPath id="m"><path d="M{-w} 0Q0 {-h*.28} {w} 0Q{w*.75} {-h} 0 {-h}Q{-w*.75} {-h} {-w} 0Z"/></clipPath>'
    s += f'<g clip-path="url(#m)"><rect x="{-w}" y="{-h}" width="{2*w}" height="{h*1.1}" fill="{dark}"/><ellipse cy="{-h*.98}" rx="{w*.6}" ry="{h*.42}" fill="{tongue}"/>'
    if teeth==1: s += f'<rect x="{-w}" y="{-h*.36}" width="{2*w}" height="{h*.5}" fill="#fff"/>'
    if teeth==2: s += f'<rect x="{-w*.2}" y="{-h*.55}" width="{w*.4}" height="{h*.5}" rx=".012" fill="#fff"/>'
    s += '</g>'
    if line: s += f'<path d="M{-w*1.12} {h*.08}Q{-w*.5} {-h*.3} 0 {h*.2}Q{w*.5} {-h*.3} {w*1.12} {h*.08}M0 {h*.2}V{h*.5}" fill="none" stroke="{line}" stroke-width=".02" stroke-linecap="round"/>'
    return s + '</g>'
def brow(x, y, w, h, c, tilt=0):
    return ''.join(f'<rect x="{-w}" y="{-h}" width="{2*w}" height="{2*h}" rx="{h}" fill="{c}" transform="translate({s*x} {y}) rotate({s*tilt})"/>' for s in (-1,1))

CH = {}
def char(fn): CH[fn.__name__] = fn(); return fn
PIV = dict(neck=(0,1.02,0), arm=(.36,.9,0), hip=(.2,.4,0), tail=(0,.5,-.3))

def crown(c, R, h, tilt=0, n=5, bone=HEAD):
    ring = torus((0,0,0), R, .03, sy=1.3); parts=[]
    def wall(P):
        a = np.arctan2(P[...,0], P[...,2]); t = np.abs(((a/(2*np.pi)*n) % 1) - .5)*2
        top = h*(.32 + .62*t**1.3); q = np.hypot(P[...,0], P[...,2]) - (R + np.clip(P[...,1],0,h)*.28)
        return np.maximum(np.abs(q) - .017, np.maximum(P[...,1]-top, -P[...,1]))
    m = R*1.5+.05; w = S(wall, (-m,-.02,-m), (m,h+.02,m))
    r=(0,0,tilt); M=rot(0,0,tilt)
    parts.append(Part(bone, ring.at(c,r), '#f2b632', .9, METAL, res=.018))
    parts.append(Part(bone, w.at(c,r), '#f5bd3a', .9, METAL, res=.016))
    ti = torus((0,h*.0,0), R, .02); 
    for i in range(n):
        a = 2*np.pi*i/n; p = np.array([np.sin(a)*(R*1.0+h*.27), h*1.0, np.cos(a)*(R*1.0+h*.27)])
        parts.append(Part(bone, ell(np.array(c)+M@p, .036), '#ffd04a', .95, METAL, res=.02))
        a += np.pi/n; p = np.array([np.sin(a)*(R+.035), h*.18, np.cos(a)*(R+.035)])
        parts.append(Part(bone, ell(np.array(c)+M@p, .026), '#ff5d6c' if i%2 else '#58c7ff', .95, VINYL, res=.02))
    return parts

@char
def bear():
    B, L, D = '#b56a30', '#e0a566', '#4a2416'
    hd = sup((0,1.5,0), (.6,.5,.53), 2.35)
    tor = Blend([(BODY, ell((0,.7,0), (.44,.46,.38)))] + legs(.27,.4,.2,.17,(.18,.1,.25)) +
        [(ARM_A, cone((-.34,.93,0), (-.6,.86,.26), .14, .12)), (ARM_B, cone((.34,.93,0), (.6,.86,.26), .14, .12)), (BODY, ell((0,.55,-.38), .13))], .12)
    P = [Part(BODY, tor, B, .4, tex='b', keep=1.2), Part(HEAD, hd, B, .4, tex='h', keep=1.3)]
    for s in (-1,1):
        P += [Part(HEAD, torus((s*.47,1.94,-.04), .135, .062, (90,0,0)), B, .4), Part(HEAD, ell((s*.47,1.94,-.05), (.13,.13,.035)), '#8f4f28', .3)]
        a = ARM_A if s<0 else ARM_B
        g = Blend([(a, ell((s*.68,.93,.42), (.27,.25,.27))), (a, ell((s*.47,1.0,.52), (.1,.14,.12), (0,0,s*20))), (a, cone((s*.6,.87,.26), (s*.66,.9,.36), .17, .18))], .05)
        P += [Part(a, g, '#f4587c', .95), Part(a, torus((s*.585,.86,.225), .155, .035, (68,s*-14,0)), '#ff86a2', .9)]
    P += [Part(HEAD, ell((0,1.33,.43), (.25,.2,.17)), L, .4, tex='h'), Part(HEAD, ell((0,1.44,.585), (.085,.058,.05)), D, .95)]
    P += [Part(HEAD, Blend([(HEAD, cone((0,1.96,.05), (dx,2.1-abs(dx)*.3,.12), .06, .015)) for dx in (-.09,.02,.12)], .04), B, .4)]
    P += [Part(HEAD, band(hd, 1.79, .075, .03), '#2f6fd6', .35), Part(HEAD, ell((.56,1.8,-.16), .07), '#2f6fd6', .35),
          Part(HEAD, leaf((.57,1.8,-.17), (.84,1.93,-.2), .085), '#2f6fd6', .35), Part(HEAD, leaf((.57,1.8,-.17), (.8,1.62,-.2), .085), '#2f6fd6', .35)]
    svg = brow(.27,1.665,.06,.024,D,18) + eyes(.27,1.47,.115,.135, iris='#6b3a22', spark=True) + blush(.42,1.29,.1) + mouth(1.31,.12,.13,line=D)
    return dict(parts=P, svg=svg, name='곰돌이')

@char
def squirrel():
    B, C, D = '#c9762f', '#fbe3b8', '#6a3216'
    hd = Blend([(HEAD, sup((0,1.46,0), (.6,.48,.5), 2.3)), (HEAD, ell((-.36,1.27,.08), (.28,.24,.32))), (HEAD, ell((.36,1.27,.08), (.28,.24,.32)))], .15)
    tor = Blend([(BODY, ell((0,.62,0), (.42,.45,.37))), (LEG_A, ell((-.26,.33,.04), (.23,.27,.28))), (LEG_B, ell((.26,.33,.04), (.23,.27,.28))), (LEG_A, ell((-.24,.07,.2), (.15,.075,.2))), (LEG_B, ell((.24,.07,.2), (.15,.075,.2))),
        (ARM_A, cone((-.33,.88,.02), (-.46,.66,.2), .12, .11)), (ARM_A, cone((-.46,.66,.2), (-.37,.66,.42), .11, .1)), (ARM_B, cone((.33,.88,.02), (.46,.66,.2), .12, .11)), (ARM_B, cone((.46,.66,.2), (.37,.66,.42), .11, .1))], .09)
    P = [Part(BODY, tor, B, .3, tex='b', keep=1.2), Part(HEAD, hd, B, .3, tex='h', keep=1.4)]
    for s in (-1,1):
        P += [Part(HEAD, ell((s*.4,1.97,-.05), (.15,.24,.09), (0,0,-s*18)).cut(ell((s*.4,1.97,.06), (.1,.18,.07), (0,0,-s*18)), .03), B, .3), Part(HEAD, ell((s*.4,1.97,-.02), (.1,.18,.03), (0,0,-s*18)), '#f3a58e', .3)]
        a = ARM_A if s<0 else ARM_B; x=s*.33
        P += [Part(a, Blend([(a, ell((x,.7,.5), (.13,.16,.13))), (a, cone((x,.6,.5),(x,.52,.5),.06,.015))], .05), '#b0622a', .75),
              Part(a, Blend([(a, ell((x,.8,.5), (.17,.105,.17))), (a, cone((x,.88,.5),(x+.03,.98,.5),.028,.022))], .04), '#6d3d1f', .35)]
    P += [Part(HEAD, ell((0,1.33,.47), (.2,.13,.12)), C, .3, tex='h'), Part(HEAD, ell((0,1.405,.575), (.065,.045,.04)), '#54240f', .95),
          Part(HEAD, Blend([(HEAD, cone((0,1.9,.05), (dx,2.06-abs(dx)*.3,.1), .06, .015)) for dx in (-.11,.0,.11)], .04), B, .3)]
    P += [Part(HEAD, band(hd, 1.78, .085, .03), '#33323c', .5), Part(HEAD, ell((.55,1.78,-.14), .07), '#33323c', .5), Part(HEAD, leaf((.55,1.78,-.14), (.84,1.95,-.2), .09), '#33323c', .5), Part(HEAD, leaf((.55,1.78,-.14), (.82,1.62,-.2), .09), '#33323c', .5)]
    P += [Part(BODY, torus((0,.99,.02), .31, .075, (8,0,0), .85), '#e0332f', .4), Part(BODY, ell((0,.95,.38), (.075,.065,.06)), '#e0332f', .4),
          Part(BODY, leaf((0,.94,.38), (-.17,.76,.42), .085), '#e0332f', .4), Part(BODY, leaf((0,.94,.38), (.17,.76,.42), .085), '#e0332f', .4)]
    cols = ['#5d2c14','#c9762f','#f6d6a0','#c9762f','#5d2c14','#c9762f','#e9b06c','#c9762f']
    P += [Part(TAIL, Tube([(0,.3,-.3),(.12,.28,-.62),(.36,.6,-.82),(.52,1.05,-.72),(.62,1.42,-.55),(.86,1.5,-.42),(.98,1.25,-.38)], [.1,.2,.27,.29,.27,.21,.05], lambda i,j,n,m: cols[int(j/m*8)%8], sides=24, sub=6), B, .3)]
    svg = f'<g fill="{C}"><path d="M-.8 1.32C-.62 1.32 -.58 1.42 -.5 1.6C-.42 1.72 -.2 1.72 -.12 1.55Q-.05 1.42 0 1.42Q.05 1.42 .12 1.55C.2 1.72 .42 1.72 .5 1.6C.58 1.42 .62 1.32 .8 1.32V.7H-.8Z"/></g>'
    svg += eyes(.28,1.46,.135,.15, iris='#3a2219') + blush(.45,1.24,.11) + mouth(1.31,.1,.12,teeth=2,line='#54240f')
    body = f'<ellipse cx="0" cy=".56" rx=".29" ry=".36" fill="{C}"/>'
    return dict(parts=P, svg=svg, body=body, name='다람쥐')

@char
def cat():
    W, T = '#f3f6fb', '#9fe0e0'
    hd = sup((0,1.45,0), (.61,.49,.5), 2.3)
    tor = Blend([(BODY, ell((0,.6,0), (.36,.42,.32)))] + legs(.18,.36,.17,.15,(.15,.09,.2)) +
        [(ARM_A, cone((-.28,.85,0), (-.36,.66,.2), .12,.11)), (ARM_A, cone((-.36,.66,.2), (-.1,.6,.42), .11,.1)), (ARM_B, cone((.28,.85,0), (.38,.7,.2), .12,.11)), (ARM_B, cone((.38,.7,.2), (.2,.68,.46), .11,.1))], .1)
    P = [Part(BODY, tor, W, .5, tex='b', keep=1.2), Part(HEAD, hd, W, .5, tex='h', keep=1.3)]
    for s in (-1,1):
        e = Blend([(HEAD, cone((s*.3,1.8,-.02), (s*.52,2.1,-.04), .16,.05)), (HEAD, cone((s*.47,1.7,-.02), (s*.52,2.1,-.04), .15,.05))], .08)
        P += [Part(HEAD, e, W, .5), Part(HEAD, S(lambda P, e=e: e(P - np.array((0,-.03,.075))) + .035, e.lo, e.hi + (0,0,.05)), T, .4)]
        c = (s*.27,1.76,.47); r = (-26, s*20, s*8); f = star2(.24,.6)
        P += [Part(HEAD, prism(c, lambda x,y,f=f: np.abs(f(x,y)+.03)-.034, .06, .025, r, .3), '#f3c9a0', .95, METAL, res=.02),
              Part(HEAD, prism(c, lambda x,y,f=f: f(x,y)+.03, .035, .015, r, .3), '#a34df0', .55, res=.022)]
    P += [Part(HEAD, band(hd, 1.68, .05, .025), '#8a45dd', .5)]
    P += [Part(TAIL, Tube([(0,.35,-.25),(.1,.3,-.5),(.3,.45,-.66),(.4,.75,-.66),(.34,.95,-.6)], [.09,.09,.09,.09,.05], lambda i,j,n,m: T if i>n*.72 else W, sides=12, sub=4), W, .5)]
    # 비눗방울 총 (앞을 향함)
    g=ARM_B; y=.72
    P += [Part(g, cone((.1,y,.3), (.1,y,.6), .105,.105), '#23bfb4', .8), Part(g, cone((.1,y+.005,.58), (.1,y+.005,.74), .1,.09), '#ffd93b', .8), Part(g, torus((.1,y,.57),.1,.025,(90,0,0)), '#d64fd0', .8),
          Part(g, cone((.1,y,.76), (.1,y,.86), .07,.05), '#d64fd0', .8), Part(g, torus((.1,y,.95),.06,.018,(90,0,0)), '#23bfb4', .8), Part(g, box((.1,.55,.4),(.045,.13,.06),.03,(18,0,0)), '#23bfb4', .8), Part(g, ell((.1,y,.22),.075), '#d64fd0', .8),
          Part(g, box((.1,.845,.46),(.03,.03,.13),.02), '#ffd93b', .8)]
    svg = eyes(.25,1.4,.12,.135, iris='#2d6f80') + blush(.42,1.24,.115,'#ff7d86') + '<path d="M-.095 1.3Q-.085 1.235 -.045 1.24Q-.005 1.245 0 1.29Q.005 1.245 .045 1.24Q.085 1.235 .095 1.3" fill="none" stroke="#3a2430" stroke-width=".022" stroke-linecap="round"/><ellipse cx="0" cy="1.31" rx=".026" ry=".017" fill="#ff9aa8"/>'
    return dict(parts=P, svg=svg, name='냥이')

@char
def dino():
    G, F, Y, D = '#5fb52f', '#9ad94f', '#f4d437', '#2e8f4e'
    face = sup((0,1.4,.08), (.55,.46,.44), 2.3)
    hood = sup((0,1.46,-.05), (.69,.6,.57), 2.2).cut(sup((0,1.4,.42), (.555,.47,.6), 2.3), .06)
    tor = Blend([(BODY, ell((0,.6,0), (.41,.44,.36)))] + legs(.24,.36,.21,.19,(.2,.1,.24)) +
        [(ARM_A, cone((-.32,.86,0), (-.44,.68,.2), .14,.12)), (ARM_A, cone((-.44,.68,.2), (-.2,.66,.42), .12,.1)), (ARM_B, cone((.32,.86,0), (.44,.68,.2), .14,.12)), (ARM_B, cone((.44,.68,.2), (.2,.66,.42), .12,.1))], .1)
    P = [Part(BODY, tor, G, .4, tex='b', keep=1.2), Part(HEAD, face, F, .45, tex='h', keep=1.2), Part(HEAD, hood, G, .4, keep=1.5)]
    P += [Part(HEAD, ell((0,1.27,.45), (.22,.14,.13)), F, .45, tex='h')]
    sp = lambda b, p, d, r: Part(b, cone(p, np.array(p)+np.array(d), r, .02), Y, .5)
    P += [sp(HEAD,(0,2.0,.12),(0,.2,.05),.11), sp(HEAD,(0,2.0,-.18),(0,.2,-.05),.12), sp(HEAD,(0,1.82,-.46),(0,.15,-.14),.11), sp(HEAD,(0,1.52,-.6),(0,.07,-.17),.1), sp(HEAD,(0,1.22,-.55),(0,.0,-.15),.08), sp(BODY,(0,.86,-.32),(0,.06,-.14),.08)]
    for c, r in (((.42,1.86,.16),(.13,.08,.1)), ((-.4,1.9,.05),(.1,.06,.12)), ((.63,1.6,-.12),(.06,.12,.12)), ((-.64,1.56,-.1),(.05,.13,.1)), ((.3,1.95,-.28),(.12,.08,.1)), ((-.45,1.7,-.4),(.12,.12,.1))):
        P.append(Part(HEAD, ell(c, r).both(sup((0,1.46,-.05), (.7,.61,.58), 2.2), .01), D, .4))
    P += [Part(TAIL, Blend([(TAIL, cone((0,.42,-.2),(.06,.26,-.55),.24,.17)), (TAIL, cone((.06,.26,-.55),(.2,.3,-.86),.17,.09)), (TAIL, cone((.2,.3,-.86),(.34,.45,-1.02),.09,.03))], .08), G, .4),
          sp(TAIL,(.04,.5,-.48),(.0,.14,-.04),.07), sp(TAIL,(.13,.42,-.7),(.02,.13,-.03),.06), sp(TAIL,(.23,.4,-.88),(.03,.1,-.02),.045)]
    for s in (-1,1):
        for i in (-1,0,1): P.append(Part(LEG_A if s<0 else LEG_B, ell((s*.26+i*.1,.055,.29-abs(i)*.03), (.045,.045,.05)), '#e3f7a8', .6, res=.022))
    # 손에 든 불꽃
    fl = Blend([(ARM_B, ell((0,.72,.5), (.16,.16,.13))), (ARM_B, cone((0,.8,.5),(.02,1.06,.5),.1,.015)), (ARM_B, cone((-.09,.76,.5),(-.13,.93,.5),.07,.012)), (ARM_B, cone((.09,.76,.5),(.14,.95,.5),.07,.012))], .05)
    P += [Part(ARM_B, fl, '#ff8a1e', .3, GLOW), Part(ARM_B, Blend([(ARM_B, ell((0,.69,.6), (.095,.1,.06))), (ARM_B, cone((0,.73,.6),(.01,.88,.58),.06,.01))], .04), '#ffe65a', .3, GLOW)]
    svg = brow(.26,1.62,.05,.02,D,12) + eyes(.27,1.42,.115,.14, iris='#2f5a2a') + blush(.4,1.21,.105,'#ff7a5c',.7) + mouth(1.245,.11,.12) + f'<g fill="#3f8a34"><ellipse cx="-.055" cy="1.33" rx=".018" ry=".013"/><ellipse cx=".055" cy="1.33" rx=".018" ry=".013"/></g><g fill="{D}" opacity=".55"><ellipse cx="0" cy="1.7" rx=".05" ry=".035"/><ellipse cx="-.11" cy="1.75" rx=".035" ry=".025"/><ellipse cx=".11" cy="1.75" rx=".035" ry=".025"/></g>'
    body = '<ellipse cx="0" cy=".52" rx=".27" ry=".33" fill="#c5ec86"/>'
    return dict(parts=P, svg=svg, body=body, name='뽀짝이')

@char
def slime():
    Y, O, C, W = '#ffc659', '#ee9526', '#9a4410', '#8a5630'
    def hf(P):
        t = np.clip((P[...,1]-1.0)/.85, 0, 1); w = .66 - .17*t**1.6; d = .56 - .15*t**1.6
        q = (np.abs(P[...,0]/w)**2.7 + np.abs(P[...,2]/d)**2.7 + 1e-9)**(1/2.7)
        a = (q-1)*d + .13; b = np.abs(P[...,1]-1.42) - (.46-.13)
        return np.minimum(np.maximum(a,b),0) + np.hypot(np.maximum(a,0), np.maximum(b,0)) - .13
    hd = S(hf, (-.7,.93,-.62), (.7,1.92,.62))
    def drip(P):
        a = np.arctan2(P[...,0], P[...,2]); L = 1.66 - .075*np.sin(a*5+.6) - .06*np.sin(a*8+2) - .05*np.sin(a*3-1)
        return (np.minimum(L, 1.73) - P[...,1])*.75
    cap = hd.grow(.05).mask(drip, .06)
    tor = Blend([(BODY, sup((0,.62,0), (.36,.4,.3), 2.3))] + legs(.2,.36,.17,.17,(.18,.1,.22)) + [(ARM_A, cone((-.3,.86,0), (-.5,.6,.16), .1,.1)), (ARM_B, cone((.3,.86,0), (.5,.62,.2), .1,.1)), (ARM_A, ell((-.52,.56,.2),.11)), (ARM_B, ell((.52,.58,.24),.11))], .08)
    P = [Part(BODY, tor, O, .9, JELLY, keep=1.2), Part(HEAD, hd, Y, .9, JELLY, tex='h', keep=1.2), Part(HEAD, cap, C, 1.0, JELLY, keep=1.4, lo=420)]
    P += crown((0,1.92,0), .2, .22)
    for s in (-1,1):
        a = ARM_A if s<0 else ARM_B
        P += [Part(a, ell((s*.36,.9,.0), (.2,.14,.2), (0,0,-s*28)).mask(lambda P: .84-P[...,1]-.0, .02), '#e8a92e', .9, METAL)]
    P += [Part(BODY, prism((.17,.8,.3), poly2([(-.075,.07),(.0,.085),(.075,.07),(.07,-.03),(0,-.1),(-.07,-.03)]), .03, .015, (-12,14,0), .12), '#f2b632', .95, METAL, res=.018)]
    sh=(-.56,.6,.36); r=(90,0,0)
    P += [Part(ARM_A, cyl(sh, .27, .035, .02, r), W, .3), Part(ARM_A, torus(sh, .27, .035, r), '#5d3719', .35), Part(ARM_A, ell((sh[0],sh[1],sh[2]+.03),(.075,.075,.06)), '#c9955a', .8), Part(ARM_A, box((sh[0]-.13,sh[1],sh[2]+.036),(.008,.22,.006),.004), '#5d3719', .2), Part(ARM_A, box((sh[0]+.13,sh[1],sh[2]+.036),(.008,.22,.006),.004), '#5d3719', .2)]
    P += [Part(ARM_B, cone((.54,.52,.24),(.54,.62,.28),.04,.04), W, .4), Part(ARM_B, box((.54,.68,.3),(.13,.03,.045),.02,(20,0,-16)), '#f2b632', .95, METAL),
          Part(ARM_B, prism((.62,.94,.4), poly2([(-.065,-.28),(.065,-.28),(.07,.16),(0,.28),(-.07,.16)]), .028, .02, (20,0,-16), .32), '#ffb52e', 1.0, JELLY, res=.022)]
    svg = eyes(.26,1.36,.12,.14, iris='#7a3b1c') + blush(.44,1.2,.1,'#ff5f63',.7) + '<path d="M-.085 1.24Q0 1.17 .085 1.24" fill="none" stroke="#6b2a10" stroke-width=".024" stroke-linecap="round"/>'
    return dict(parts=P, svg=svg, name='푸딩 슬라임')

@char
def robot():
    W, B, D = '#f6f8fb', '#5eb1ee', '#132238'
    hd = lathe((0,0,0), [(.96,.02),(.98,.3),(1.05,.46),(1.2,.56),(1.36,.58),(1.52,.52),(1.66,.38),(1.76,.27),(1.84,.25),(1.92,.25)])
    tor = Blend([(BODY, sup((0,.62,0), (.34,.38,.29), 2.3))] + legs(.18,.34,.15,.15,(.17,.1,.21)) + [(ARM_A, cone((-.3,.86,0), (-.5,.6,.1), .1,.09)), (ARM_B, cone((.3,.86,0), (.5,.6,.1), .1,.09)), (ARM_A, ell((-.53,.53,.14),.11)), (ARM_B, ell((.53,.53,.14),.11))], .06)
    P = [Part(BODY, tor, W, .95, tex='b', keep=1.2), Part(HEAD, hd, W, .95, keep=1.2)]
    H = heart2(.43); off=1.34
    fr = lambda P: H(P[...,0], (P[...,1]-off)*1.0)
    front = lambda P: -P[...,2]
    P += [Part(HEAD, hd.grow(.085).mask(lambda P: np.maximum(np.abs(fr(P)+.02)-.05, np.maximum(front(P), .985-P[...,1])), .02), B, .8, res=.022, keep=1.5, lo=360),
          Part(HEAD, hd.grow(.05).mask(lambda P: np.maximum(fr(P)+.03, front(P)), .01), D, .45, tex='h', res=.025, keep=1.6, lo=260)]
    for s in (-1,1):
        P += [Part(HEAD, cyl((s*.6,1.32,0), .15, .055, .03, (0,0,90)), B, .8), Part(HEAD, cyl((s*.655,1.32,0), .09, .03, .02, (0,0,90)), '#d9f1ff', .9)]
        a = ARM_A if s<0 else ARM_B; c=np.array((s*.64,.6,.24)); yw=s*38; r=(90,yw,0); nn=rot(0,yw,0)@np.array((0,0,1.))
        P += [Part(a, ell(c, (.25,.25,.06), (0,yw,0)), B, .9), Part(a, torus(c, .235, .032, r), '#3d8fd6', .9, keep=1.6), Part(a, torus(c+nn*.045, .13, .018, r), '#aee9ff', .9, GLOW, keep=1.6), Part(a, ell(c+nn*.05, (.07,.07,.035), (0,yw,0)), '#d9f1ff', .95)]
    P += [Part(HEAD, cyl((0,1.99,0), .3, .08, .035), '#3d9ae6', .8)]
    for i in range(12):
        a=2*np.pi*i/12; P.append(Part(HEAD, cone((np.sin(a)*.295,1.95,np.cos(a)*.295),(np.sin(a)*.295,2.03,np.cos(a)*.295),.022,.022), '#7cc3f5', .8, res=.022))
    P += [Part(HEAD, Blend([(HEAD, ell((0,2.07,0),(.1,.05,.1))), (HEAD, cone((0,2.08,0),(.03,2.22,0),.028,.028)), (HEAD, cone((.03,2.22,0),(.08,2.28,0),.028,.028))], .03), '#7cc3f5', .8), Part(HEAD, ell((.1,2.32,0),.07), '#aee0ff', .95)]
    P += [Part(BODY, prism((.13,.76,.265), heart2(.075), .03, .012, (-14,14,0), .12), '#3d9ae6', .9, res=.016)]
    svg = ''.join(f'<path d="M{x-.075} 1.37Q{x-.07} 1.475 {x} 1.475Q{x+.07} 1.475 {x+.075} 1.37" fill="none" stroke="#63f0ff" stroke-width=".042" stroke-linecap="round"/>' for x in (-.16,.16)) + ''.join(f'<ellipse cx="{x}" cy="1.3" rx=".058" ry=".04" fill="#ff7f86"/>' for x in (-.2,.2)) + '<path d="M-.05 1.29Q0 1.25 .05 1.29" fill="none" stroke="#63f0ff" stroke-width=".026" stroke-linecap="round"/>'
    return dict(parts=P, svg=svg, name='밀크 로봇', glowtex=True)

@char
def penguin():
    K, W, O, R = '#2c313d', '#ffffff', '#ff9f1f', '#e2313a'
    hd = sup((0,1.46,0), (.6,.53,.52), 2.2)
    tor = Blend([(BODY, ell((0,.62,0), (.45,.56,.4)))], .1)
    P = [Part(BODY, tor, K, .5, tex='b', keep=1.0), Part(HEAD, hd, K, .55, tex='h', keep=1.3)]
    for s in (-1,1):
        a = ARM_A if s<0 else ARM_B
        P += [Part(a, Blend([(a, ell((s*.42,.72,.12), (.11,.27,.17), (-30,0,s*16))), (a, ell((s*.33,.6,.33), (.13,.11,.13)))], .12), K, .5)]
        P += [Part(LEG_A if s<0 else LEG_B, Blend([(LEG_A if s<0 else LEG_B, ell((s*(.2+i*.075),.05,.22-abs(i)*.04), (.06,.05,.13))) for i in (-1,0,1)]+[(LEG_A if s<0 else LEG_B, ell((s*.2,.07,.08), (.13,.07,.14)))], .05), O, .5)]
    P += [Part(HEAD, Blend([(HEAD, ell((0,1.4,.53), (.115,.05,.12))), (HEAD, ell((0,1.42,.56), (.05,.05,.1)))], .04), O, .6), Part(HEAD, ell((0,1.3,.49), (.085,.035,.11)), '#f07f12', .6), Part(HEAD, ell((0,1.35,.51), (.082,.045,.085)), '#8e2723', .4)]
    P += [Part(TAIL, cone((0,.2,-.34),(0,.16,-.52),.1,.03), K, .5)]
    sc = lambda i,j,n,m: R if (i//2)%2==0 else '#fff6ea'
    ring = [(np.sin(a)*.42, 1.0-.03*np.cos(a), np.cos(a)*.38) for a in np.linspace(0,2*np.pi,17)[:-1]]
    P += [Part(BODY, Tube(ring, [.1]*16, sc, sides=12, sub=2, closed=True), R, .1, MATTE)]
    P += [Part(BODY, Tube([(.22,1.0,.4),(.26,.85,.47),(.27,.66,.47),(.27,.46,.45)], [.085,.095,.1,.1], sc, sides=12, sub=4, flat=.45, flatdir=(0,0,1)), R, .1, MATTE)]
    g=ARM_B; x=-.02
    P += [Part(g, cone((x,.7,.32),(x,.7,.62),.115,.125), '#f3f7fb', .8), Part(g, cone((x,.7,.6),(x,.7,.8),.115,.12), '#2e7fe0', .8), Part(g, torus((x,.7,.86),.12,.035,(90,0,0)), '#5ec1ff', .8), Part(g, cyl((x,.7,.86),.1,.02,.01,(90,0,0)), '#14304f', .5),
          Part(g, box((x,.52,.42),(.045,.14,.06),.03,(18,0,0)), '#2e7fe0', .8), Part(g, box((x,.6,.64),(.06,.05,.1),.03), '#ffb52e', .7), Part(g, ell((x,.86,.52),(.115,.115,.115)), '#eef6ff', .15, MATTE), Part(g, ell((x,.7,.27),.1), '#2e7fe0', .8)]
    svg = '<path d="M0 1.44C.08 1.5 .06 1.78 .29 1.78C.5 1.78 .53 1.6 .53 1.42C.53 1.1 .3 .98 0 .98C-.3 .98 -.53 1.1 -.53 1.42C-.53 1.6 -.5 1.78 -.29 1.78C-.06 1.78 -.08 1.5 0 1.44Z" fill="#fff"/>' + eyes(.265,1.5,.12,.135, iris='#2d5876') + blush(.38,1.27,.1,'#ff7d86')
    body = '<ellipse cx="0" cy=".5" rx=".34" ry=".42" fill="#fff"/>'
    return dict(parts=P, svg=svg, body=body, name='펭귄')

@char
def bunny():
    W, K, O = '#fafafc', '#f9a9b4', '#ff8424'
    hd = sup((0,1.4,0), (.53,.44,.46), 2.2)
    tor = Blend([(BODY, ell((0,.58,0), (.33,.42,.3)))] + legs(.17,.34,.16,.14,(.14,.09,.2)) + [(BODY, ell((0,.42,-.3),.12)),
        (ARM_A, cone((-.26,.85,0), (-.42,.72,.18), .11,.1)), (ARM_A, cone((-.42,.72,.18), (-.4,.86,.4), .1,.1)), (ARM_B, cone((.26,.85,0), (.3,.68,.26), .11,.1)), (ARM_B, cone((.3,.68,.26), (-.1,.72,.44), .1,.1))], .08)
    P = [Part(BODY, tor, W, .45, keep=1.2), Part(HEAD, hd, W, .45, tex='h', keep=1.3)]
    for s,rz in ((-1,8),(1,-16)):
        P += [Part(HEAD, ell((s*.25,2.08,-.05), (.145,.42,.09), (0,0,rz)).cut(ell((s*.25,2.08,.05), (.1,.35,.075), (0,0,rz)), .03), W, .45), Part(HEAD, ell((s*.25,2.08,-.025), (.105,.355,.035), (0,0,rz)), K, .35)]
    P += [Part(HEAD, Blend([(HEAD, ell((-.05,1.25,.42),(.09,.07,.08))),(HEAD, ell((.05,1.25,.42),(.09,.07,.08)))],.05), W, .45, tex='h'), Part(HEAD, ell((0,1.315,.475),(.04,.028,.03)), '#ff8fa0', .7)]
    P += [Part(BODY, torus((0,.98,.02), .28, .08, (6,0,0), .8), O, .3), Part(BODY, leaf((.02,.95,.3),(-.03,.58,.36),.1,.04), O, .3)]
    a=ARM_A; c=np.array((-.52,1.06,.12))
    prof=[(-.66,.03),(-.55,.15),(-.35,.22),(-.05,.265),(.3,.27),(.55,.24),(.68,.19)]
    P += [Part(a, lathe(c, prof, (90,0,0)), '#ff8424', .6, keep=1.2), Part(a, torus(c+(0,0,.7), .17, .045, (90,0,0)), '#8b929c', .95, METAL), Part(a, cyl(c+(0,0,.69), .15, .02, .01, (90,0,0)), '#20242c', .3)]
    for z,rr in ((-.35,.222),(-.05,.267),(.28,.272)): P.append(Part(a, torus(c+(0,0,z), rr-.012, .017, (90,0,0)), '#e0661a', .5, res=.025))
    P += [Part(a, Tube([c+(0,.24,-.08),c+(0,.35,-.02),c+(0,.35,.2),c+(0,.24,.26)], [.028]*4, lambda i,j,n,m:'#6c7480', sides=8, sub=3), '#6c7480', .8, METAL), Part(a, box(c+(.0,-.3,.24),(.045,.11,.06),.03,(12,0,0)), '#4c525c', .6)]
    for d in ((0,.12,-.3),(.13,.02,-.28),(-.13,.02,-.28),(.02,-.1,-.27)): 
        e=c+(0,0,-.62); P.append(Part(a, leaf(e, e+np.array(d), .1, .05), '#46b53c', .4))
    svg = eyes(.225,1.42,.105,.13, iris='#6b3240') + blush(.35,1.25,.095,'#ff7d8c') + mouth(1.235,.065,.09,line='#6b3240')
    return dict(parts=P, svg=svg, name='당근 토끼')

@char
def kid():
    K, H, R, Y, B = '#ffd0a6', '#2e2a30', '#e8332c', '#ffc424', '#2f86e0'
    hd = sup((0,1.42,0), (.52,.45,.46), 2.2)
    tor = Blend([(BODY, sup((0,.72,0), (.32,.26,.25), 2.4)), (ARM_A, cone((-.26,.86,0),(-.38,.76,.1),.13,.125)), (ARM_B, cone((.26,.86,0),(.38,.76,.1),.13,.125))], .07)
    P = [Part(HEAD, hd, K, .35, tex='h', keep=1.3), Part(BODY, tor, R, .3), Part(BODY, cone((0,.92,0),(0,1.05,0),.13,.13), K, .35),
         Part(BODY, Blend([(BODY, sup((0,.5,0),(.31,.14,.25),2.4)), (LEG_A, cone((-.17,.44,0),(-.2,.33,.01),.16,.165)), (LEG_B, cone((.17,.44,0),(.2,.33,.01),.16,.165))], .05), Y, .3)]
    for s in (-1,1):
        l = LEG_A if s<0 else LEG_B; a = ARM_A if s<0 else ARM_B
        P += [Part(l, cone((s*.2,.3,.01),(s*.21,.14,.01),.1,.09), K, .35), Part(l, Blend([(l, ell((s*.22,.11,.02),(.125,.1,.14))),(l, ell((s*.23,.09,.14),(.135,.085,.16)))],.05), '#e8332c', .6), Part(l, sup((s*.225,.03,.09),(.145,.035,.24),2.6), '#fff', .4),
              Part(HEAD, ell((s*.53,1.32,-.02),(.085,.12,.07)), K, .35)]
    P += [Part(ARM_A, Blend([(ARM_A, cone((-.38,.76,.1),(-.36,.84,.36),.09,.08)),(ARM_A, ell((-.3,.88,.45),.105))],.04), K, .35), Part(ARM_B, Blend([(ARM_B, cone((.38,.76,.1),(.18,.66,.38),.09,.08)),(ARM_B, ell((-.0,.65,.46),.105))],.04), K, .35)]
    # 머리카락
    def fr(P):
        a = np.arctan2(P[...,0], P[...,2]); L = np.where(np.abs(a)<1.15, 1.63-.05*np.cos(a*9)+.0*a, 1.28+.06*np.cos(a*7)); return (L - P[...,1])*.8
    P += [Part(HEAD, hd.grow(.075).mask(fr, .05), H, .55, keep=1.4)]
    lk = lambda a,b,r,r2=.02: (HEAD, cone(a,b,r,r2))
    hair = S(lambda P: hd.grow(.1).mask(fr,.05)(P), hd.lo-.11, hd.hi+.11)
    P[-1] = Part(HEAD, Blend([(HEAD, hair),
        lk((-.36,1.72,.33),(-.44,1.47,.38),.13), lk((-.2,1.76,.4),(-.24,1.53,.47),.14), lk((-.0,1.78,.42),(-.06,1.55,.5),.14), lk((.18,1.77,.4),(.13,1.55,.48),.14), lk((.35,1.72,.33),(.33,1.5,.42),.13),
        lk((-.47,1.66,.12),(-.56,1.36,.12),.12), lk((.47,1.66,.12),(.56,1.36,.12),.12), lk((-.45,1.8,.02),(-.63,1.88,.05),.12), lk((.45,1.82,-.05),(.64,1.72,.0),.12), lk((.48,1.5,-.22),(.62,1.34,-.24),.12), lk((-.48,1.5,-.22),(-.62,1.34,-.24),.12),
        lk((0,1.3,-.42),(0,1.05,-.46),.16), lk((.25,1.3,-.38),(.3,1.06,-.4),.15), lk((-.25,1.3,-.38),(-.3,1.06,-.4),.15), lk((.05,1.86,-.02),(.0,2.13,.0),.07,.015), lk((.07,1.86,-.02),(.18,2.05,.02),.07,.015)], .07), H, .42, keep=2.2, res=.026)
    P += [Part(HEAD, ell((0,1.34,.46),(.05,.04,.04)), '#ffbd92', .4)]
    # 뿅망치 (두 손으로)
    h0=np.array((.12,.56,.46)); h1=np.array((-.62,1.12,.42)); dr=(h1-h0)/np.linalg.norm(h1-h0); ang=np.degrees(np.arctan2(-dr[0],dr[1])); g=ARM_A; c=h1+dr*.15; ax=rot(0,0,ang)@np.array((1,0,0))
    P += [Part(g, cone(h0,h1,.045,.045), B, .7), Part(g, cone(h0,h0+dr*.06,.06,.055), '#1f66bd', .7), Part(g, box(h1-dr*.02,(.085,.09,.08),.03,(0,0,ang)), B, .7)]
    P += [Part(g, cyl(c,.17,.1,.02,(0,0,ang+90)), R, .75)]
    for s in (-1,1):
        P += [Part(g, torus(c+ax*s*o,.155,.035,(0,0,ang+90)), Y, .7) for o in (.12,.165,.21)] + [Part(g, cyl(c+ax*s*.3,.2,.075,.035,(0,0,ang+90)), R, .75)]
    P += [Part(g, prism(c+(0,0,.175), star2(.08,.5), .02, .008, (0,0,ang), .1), '#ffd93b', .8, res=.016), Part(g, prism(h1+dr*0+(0,0,.085), star2(.05,.5), .015, .006, (0,0,ang), .07), '#ffd93b', .8, res=.014)]
    svg = brow(.23,1.6,.085,.03,H,16) + eyes(.22,1.41,.105,.125, iris='#5a3322') + blush(.35,1.25,.1,'#ff7a5c',.55) + mouth(1.25,.11,.12,teeth=1)
    return dict(parts=P, svg=svg, name='뿅망치 어린이')

@char
def chick():
    Y, O, G = '#ffdc3f', '#ff8f1f', '#f0ae2c'
    hd = sup((0,1.38,0), (.61,.53,.52), 2.2)
    P = [Part(BODY, ell((0,.56,0),(.42,.42,.37)), Y, .4), Part(HEAD, hd, Y, .4, tex='h', keep=1.3)]
    for s in (-1,1):
        a = ARM_A if s<0 else ARM_B; l = LEG_A if s<0 else LEG_B
        P += [Part(a, Blend([(a, ell((s*.45,.68,.04),(.1,.2,.14),(0,0,s*32))),(a, ell((s*.55,.52,.05),(.07,.1,.1),(0,0,s*40)))],.08), '#ffd02e', .4)]
        P += [Part(l, Blend([(l, cone((s*.17,.24,0),(s*.18,.06,.02),.055,.045))]+[(l, cone((s*.18,.05,.03),(s*.18+i*.1,.035,.22-abs(i)*.03),.04,.032)) for i in (-1,0,1)]+[(l, cone((s*.18,.05,.02),(s*.18,.035,-.08),.04,.03))],.04), O, .5)]
    P += [Part(HEAD, Blend([(HEAD, ell((0,1.33,.55),(.17,.055,.15))),(HEAD, ell((0,1.355,.56),(.07,.055,.12)))],.04), O, .6), Part(HEAD, ell((0,1.19,.51),(.11,.04,.13)), '#f07412', .6), Part(HEAD, ell((0,1.26,.52),(.105,.06,.1)), '#9c2b22', .4)]
    P += [Part(BODY, torus((0,.93,.0), .34, .065, (6,0,0), 1.0), G, .9, METAL), Part(BODY, ell((0,.89,.37),(.065,.055,.05)), '#ffc94a', .95, METAL), Part(BODY, leaf((0,.89,.37),(-.15,.74,.4),.075), G, .9, METAL), Part(BODY, leaf((0,.89,.37),(.15,.74,.4),.075), G, .9, METAL)]
    def cape(P):
        a = np.arctan2(P[...,0], -P[...,2]); y=P[...,1]; t=np.clip((.95-y)/.8,0,1)
        q = np.hypot(P[...,0], P[...,2]) - (.36+.32*t + .035*t*np.sin(a*9)); return np.maximum(np.maximum(np.abs(q)*.8-.022, np.abs(a)-(1.35+.12*t)), np.maximum(y-.95, .13+.03*np.cos(a*9)-y))
    P += [Part(TAIL, S(cape,(-.76,.08,-.76),(.76,.97,.4)), G, .85, METAL, res=.024, keep=1.3)]
    P += crown((.16,1.88,0), .2, .22, -14)
    svg = eyes(.255,1.42,.115,.13, iris='#5a3418', spark=True) + blush(.4,1.23,.11,'#ff7a5c',.65)
    return dict(parts=P, svg=svg, name='황금 병아리')
