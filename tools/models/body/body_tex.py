# The soldier's texture repainted for the game: the armour's tan paint to olive drab (the squad) or a dusty coyote brown (theirs),
# its red stripes to a neutral light grey that the game tints (the team's colour, or their red), and a mask of where the stripes are.
#   python3 -I body_tex.py IN.jpg OUTDIR [size]
import sys,os,numpy as np
from PIL import Image
src,out=sys.argv[1],sys.argv[2];N=int(sys.argv[3]) if len(sys.argv)>3 else 512
im=Image.open(src).convert('RGB');a=np.asarray(im).astype(np.float32)/255
mx=a.max(2);mn=a.min(2);v=mx;c=mx-mn;s=np.where(mx>0,c/np.maximum(mx,1e-6),0)
r,g,b=a[...,0],a[...,1],a[...,2]
h=np.zeros_like(v);m=c>1e-6
h=np.where(m&(mx==r),((g-b)/np.maximum(c,1e-6))%6,h);h=np.where(m&(mx==g),(b-r)/np.maximum(c,1e-6)+2,h);h=np.where(m&(mx==b),(r-g)/np.maximum(c,1e-6)+4,h);h*=60
def sm(x,a0,a1):t=np.clip((x-a0)/(a1-a0),0,1);return t*t*(3-2*t)
# the red stripes: hue round 0, strongly coloured
hd=np.minimum(h,360-h)
stripe=sm(s,.45,.62)*(1-sm(hd,10,18))*sm(v,.22,.4)
# the tan paint: hue 12-45, some colour, light
paint=sm(s,.14,.26)*sm(h,8,16)*(1-sm(h,44,56))*sm(v,.34,.5)*(1-stripe)
def hsv(hh,ss,vv):
    hh=(hh%360)/60;i=np.floor(hh);f=hh-i;p=vv*(1-ss);q=vv*(1-ss*f);t=vv*(1-ss*(1-f));i=i.astype(int)%6
    R=np.choose(i,[vv,q,p,p,t,vv]);G=np.choose(i,[t,vv,vv,q,p,p]);B=np.choose(i,[p,p,t,vv,vv,q]);return np.stack([R,G,B],2)
def repaint(H,S,VK,VG=1.0,dark=1.0):
    vn=np.clip(v,0,1)**VG*VK
    pc=hsv(np.full_like(v,H),np.clip(S*(0.75+0.5*s),0,1),vn)
    base=a*dark
    o=base*(1-paint[...,None])+pc*paint[...,None]
    grey=np.repeat((0.42+0.5*v)[...,None],3,2)*np.array([.86,.86,.84])   # the stripes, neutral: the game tints them
    o=o*(1-stripe[...,None])+grey*stripe[...,None]
    return np.clip(o,0,1)
os.makedirs(out,exist_ok=True)
def save(arr,name,q=84):Image.fromarray((arr*255+.5).astype(np.uint8)).resize((N,N),Image.LANCZOS).save(os.path.join(out,name),quality=q,optimize=True)
save(repaint(78,.30,.45,1.15,.8),'body_sq.jpg')      # olive drab over a dark suit
save(repaint(33,.33,.58,1.1,.88),'body_en.jpg')        # coyote brown
Image.fromarray((np.clip(stripe*1.4,0,1)*255).astype(np.uint8)).resize((N//2,N//2),Image.LANCZOS).save(os.path.join(out,'body_mask.jpg'),quality=80,optimize=True)
for n in('body_sq.jpg','body_en.jpg','body_mask.jpg'):print(n,os.path.getsize(os.path.join(out,n)))
