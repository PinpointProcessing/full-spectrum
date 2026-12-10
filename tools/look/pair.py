# before | after, side by side: python3 -I pair.py BEFOREDIR AFTERDIR OUT.jpg name1 name2 ... [--h=760]
import sys
from PIL import Image,ImageDraw
args=[a for a in sys.argv[1:] if not a.startswith('--')];H=next((int(a[4:]) for a in sys.argv if a.startswith('--h=')),700)
bd,ad,out=args[:3];names=args[3:];cols=[]
for n in names:
    try:a=Image.open(f'{bd}/{n}.png').convert('RGB')
    except Exception:a=None
    try:b=Image.open(f'{ad}/{n}.png').convert('RGB')
    except Exception:b=None
    for im in(a,b):
        if im is None:continue
        im=im.resize((int(im.width*H/im.height),H),Image.LANCZOS);cols.append(im)
W=sum(c.width for c in cols)+4*(len(cols)-1);s=Image.new('RGB',(W,H),(20,20,20));x=0
for c in cols:s.paste(c,(x,0));x+=c.width+4
s.save(out,quality=88);print(out,s.size)
