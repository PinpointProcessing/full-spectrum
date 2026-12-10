# Tone numbers for game pictures (the art targets of the AAA pass): python3 -I lum.py [--json] a.png b.png ...
# Per picture, over the map area (the top 70 px and the bottom 110 px, where the HUD sits on a 390x760 phone shot, are left out):
# mean, p5/p25/p50/p75/p95/p99 of sRGB luma (0..1), % of pixels below .06, mean chroma, mean B-R and R-B of the brightest 5%.
import sys,json
from PIL import Image
def stats(p):
    im=Image.open(p).convert('RGB');w,h=im.size;s=h/760.
    top,bot=int(70*s),int(h-110*s)
    px=list(im.crop((0,top,w,bot)).get_flattened_data() if hasattr(Image.Image,"get_flattened_data") else im.crop((0,top,w,bot)).getdata())
    L=[];C=0.;BR=0.
    for r,g,b in px:
        r/=255.;g/=255.;b/=255.
        l=.2126*r+.7152*g+.0722*b;L.append((l,r,g,b));C+=max(r,g,b)-min(r,g,b);BR+=b-r
    n=len(L);Ls=sorted(x[0] for x in L);q=lambda f:round(Ls[min(n-1,int(f*n))],3)
    hi=sorted(L,key=lambda x:x[0])[int(.95*n):]
    lo=sorted(L,key=lambda x:x[0])[:int(.25*n)]
    return {'pic':p.split('/')[-1],'mean':round(sum(Ls)/n,3),'p5':q(.05),'p25':q(.25),'p50':q(.5),'p75':q(.75),'p95':q(.95),'p99':q(.99),
            'dark%':round(100*sum(1 for x in Ls if x<.06)/n,1),'chroma':round(C/n,3),'B-R':round(BR/n,3),
            'hiR-B':round(sum(x[1]-x[3] for x in hi)/max(1,len(hi)),3),'loB-R':round(sum(x[3]-x[1] for x in lo)/max(1,len(lo)),3)}
J='--json' in sys.argv
rows=[stats(p) for p in sys.argv[1:] if p!='--json']
if J:print(json.dumps(rows))
else:
    ks=list(rows[0].keys()) if rows else []
    print(' '.join(f'{k:>8}' for k in ks))
    for r in rows:print(' '.join(f'{str(r[k])[:14]:>8}' for k in ks))
