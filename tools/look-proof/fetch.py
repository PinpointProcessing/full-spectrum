# fetch Poly Haven assets (CC0) at a resolution: python3 -I fetch.py OUTDIR RES kind:id [kind:id ...]   kind = m (model, gltf) or t (texture set)
import sys,os,json,urllib.request
out,res=sys.argv[1],sys.argv[2]
def get(url,path):
    if os.path.exists(path) and os.path.getsize(path)>0:return os.path.getsize(path)
    os.makedirs(os.path.dirname(path),exist_ok=True)
    req=urllib.request.Request(url,headers={'User-Agent':'asset-fetch/1.0'})
    with urllib.request.urlopen(req,timeout=120) as r,open(path,'wb') as f:
        data=r.read();f.write(data)
    return len(data)
def api(p):
    req=urllib.request.Request('https://api.polyhaven.com/'+p,headers={'User-Agent':'asset-fetch/1.0'})
    with urllib.request.urlopen(req,timeout=60) as r:return json.load(r)
for a in sys.argv[3:]:
    kind,aid=a.split(':',1)
    try:
        f=api('files/'+aid);tot=0
        if kind=='m':
            g=f['gltf'][res]['gltf'];d=os.path.join(out,'m',aid)
            tot+=get(g['url'],os.path.join(d,aid+'.gltf'))
            for rel,inc in g.get('include',{}).items():tot+=get(inc['url'],os.path.join(d,rel))
        else:
            d=os.path.join(out,'t',aid)
            for key,name in (('Diffuse','diff'),('nor_gl','nor'),('Rough','rough'),('arm','arm'),('AO','ao'),('Displacement','disp')):
                if key in f and res in f[key] and 'jpg' in f[key][res]:
                    if name in('ao','disp') :continue
                    tot+=get(f[key][res]['jpg']['url'],os.path.join(d,name+'.jpg'))
        print('%-30s %s %6.2f MB'%(aid,kind,tot/1e6))
    except Exception as e:
        print('%-30s %s FAILED %r'%(aid,kind,e))
