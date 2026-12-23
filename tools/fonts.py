import sys,glob,re
from fontTools.ttLib import TTFont
from fontTools import subset
R='/home/user/mathbattle/'; txt=''.join(open(f,encoding='utf8').read() for f in glob.glob(R+'src/*'))
used={ord(c) for c in txt if ord(c)>=32}
ks=set()
for a in range(0xB0,0xC9):
    for b in range(0xA1,0xFF):
        try: ks.add(ord(bytes([a,b]).decode('euc-kr')))
        except: pass
for name,pre,out,extra in (('jua','jua','jua',ks),('bagel-fat-one','bagel-fat-one','bagel',ks)):
    print(name,len(TTFont(f'{name}/files/{pre}-korean-400-normal.woff2').getBestCmap()), len(TTFont(f'{name}/files/{pre}-latin-400-normal.woff2').getBestCmap()))
print('used',len(used))
for name,out in (('jua','jua'),('bagel-fat-one','bagel')):
    for part in ('korean','latin'):
        f=TTFont(f'{name}/files/{name}-{part}-400-normal.woff2'); cm=set(f.getBestCmap()); u=cm if name=='jua' else cm&(used|set(range(32,127)))
        o=subset.Options(); o.flavor='woff2'; o.layout_features=['kern']; o.hinting=False; s=subset.Subsetter(o); s.populate(unicodes=u); s.subset(f); f.flavor='woff2'; p=R+f'assets/{out}_{part}.woff2'; f.save(p)
        import os; print(p,os.path.getsize(p),len(u))
