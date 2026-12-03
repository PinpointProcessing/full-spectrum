# The surfaces' pictures (js/surf-data.js): small tiling pictures cut from scanned ground and wall textures (Poly Haven, CC0),
# which post.js lays over the painted ground and props.js over the props, so a flat colour reads as asphalt, concrete, sand,
# grass or weathered paint.
#   python3 -I surf_pack.py OUT.js SIZE name=mode:path[:opt,opt] ...
# mode g: grey (the scan's brightness, its broad light and dark evened out by `flat`, its mean put at mid grey and its contrast
#   at `std`); mode c: colour (its saturation times `sat`, its brightness times `gain`).
# opts: flat=0..1 (how much of the broad light and dark to take out, default .6), std=N (grey: the contrast, 0-255 units,
#   default 30), sat=K, gain=K, q=N (the JPEG's quality), rot=1 (a quarter turn).
# Each tile is a JPEG in a data: address, so the page still runs from file://. The scans tile, and so do these.
import sys,io,base64,json
import numpy as np
from PIL import Image
out,size=sys.argv[1],int(sys.argv[2])
def blur_wrap(a,sig):
    # a gaussian blur that wraps round the edges (the tile must still tile), done in the frequency domain
    h,w=a.shape[:2];fy=np.fft.fftfreq(h)[:,None];fx=np.fft.fftfreq(w)[None,:];k=np.exp(-2*(np.pi*sig)**2*(fx*fx+fy*fy))
    if a.ndim==2:return np.real(np.fft.ifft2(np.fft.fft2(a)*k))
    return np.stack([np.real(np.fft.ifft2(np.fft.fft2(a[...,c])*k)) for c in range(a.shape[2])],-1)
tiles={};info={};total=0
for arg in sys.argv[3:]:
    name,rest=arg.split('=',1);parts=rest.split(':');mode,path=parts[0],parts[1]
    o={'flat':.6,'std':30.,'sat':1.,'gain':1.,'q':80,'rot':0}
    if len(parts)>2:
        for kv in parts[2].split(','):
            k,v=kv.split('=');o[k]=float(v)
    im=Image.open(path).convert('RGB')
    if o['rot']:im=im.transpose(Image.ROTATE_90)
    im=im.resize((size,size),Image.LANCZOS);a=np.asarray(im).astype(np.float64)
    if mode=='g':
        l=a[...,0]*.299+a[...,1]*.587+a[...,2]*.114
        l=l-o['flat']*(blur_wrap(l,size/7.)-l.mean())
        l=(l-l.mean())/(l.std()+1e-6)*o['std']+128.
        res=Image.fromarray(np.clip(l,0,255).astype(np.uint8),'L');mean=[128/255.]
    else:
        a=a-o['flat']*(blur_wrap(a,size/7.)-a.mean((0,1)))
        l=(a[...,0]*.299+a[...,1]*.587+a[...,2]*.114)[...,None]
        a=np.clip((l+(a-l)*o['sat'])*o['gain'],0,255)
        res=Image.fromarray(a.astype(np.uint8),'RGB');mean=[round(float(v),4) for v in ((a/255.)**2.2).mean((0,1))]   # (its mean as light, so the game can keep a painted brightness)
    b=io.BytesIO();kw={'subsampling':0} if mode=='c' else {};res.save(b,'JPEG',quality=int(o['q']),optimize=True,**kw);raw=b.getvalue();total+=len(raw)
    tiles[name]='data:image/jpeg;base64,'+base64.b64encode(raw).decode();info[name]={'mode':mode,'mean':mean,'kb':round(len(raw)/1024,1)}
    print('%-10s %s %6.1f KB'%(name,mode,len(raw)/1024))
with open(out,'w') as f:
    f.write('"use strict";\n/* The surfaces\' pictures: tiling tiles cut from scanned textures (Poly Haven, CC0: docs/model-credits.md), built by\n   tools/models/surf/surf_pack.py. post.js (surfTex) turns them into textures: the ground\'s grain, the props\' grime. */\n')
    f.write('const SURF_DATA={v:1,size:%d,info:%s,\n tiles:{\n'%(size,json.dumps(info,separators=(',',':'))))
    f.write(',\n'.join("  %s:'%s'"%(k,v) for k,v in tiles.items()))
    f.write('\n }};\n')
print('total %.1f KB of JPEG, the file %.1f KB'%(total/1024,(total*4/3)/1024))
