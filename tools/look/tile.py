# tile pictures into a sheet: python3 -I tile.py OUT.jpg COLS [crop=l,t,r,b] [w=N] a.png b.png ...   (a name is drawn on each)
import sys
from PIL import Image,ImageDraw
out=sys.argv[1];cols=int(sys.argv[2]);rest=sys.argv[3:];crop=None;w=None
while rest and '=' in rest[0] and not rest[0].endswith('.png') and not rest[0].endswith('.jpg'):
    k,v=rest.pop(0).split('=')
    if k=='crop':crop=tuple(int(x) for x in v.split(','))
    if k=='w':w=int(v)
ims=[]
for p in rest:
    im=Image.open(p).convert('RGB')
    if crop:im=im.crop(crop)
    if w:im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    d=ImageDraw.Draw(im);n=p.split('/')[-2]+'/'+p.split('/')[-1].rsplit('.',1)[0];d.rectangle((0,0,8+7*len(n),16),fill=(0,0,0));d.text((4,2),n,fill=(255,230,120));ims.append(im)
W=max(i.width for i in ims);H=max(i.height for i in ims);rows=(len(ims)+cols-1)//cols
sh=Image.new('RGB',(W*cols+4*(cols-1),H*rows+4*(rows-1)),(20,20,20))
for k,im in enumerate(ims):sh.paste(im,((k%cols)*(W+4),(k//cols)*(H+4)))
sh.save(out,quality=88);print(out,sh.size)
