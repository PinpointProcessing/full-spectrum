# tile.py OUT.jpg W img... : pictures side by side, each scaled to W wide
import sys
from PIL import Image
out,w=sys.argv[1],int(sys.argv[2]);ims=[Image.open(f).convert('RGB') for f in sys.argv[3:]]
ims=[im.resize((w,round(im.height*w/im.width)),Image.LANCZOS) for im in ims]
h=max(im.height for im in ims);S=Image.new('RGB',(w*len(ims)+6*(len(ims)-1),h),(20,20,20))
for i,im in enumerate(ims):S.paste(im,(i*(w+6),0))
S.save(out,quality=88)
