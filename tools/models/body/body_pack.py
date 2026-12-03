# The refitted body (bl_body.py's JSON) and its three textures (body_tex.py) packed into one script for the game: js/body-data.js.
# Positions as uint16 over their bounds, normals int8, uvs uint16, four bones and four weights a vertex as bytes, the triangles
# uint16; the textures as data: URIs, so it loads from file:// too.
#   python3 -I body_pack.py body.json TEXDIR out.js
import sys,json,base64,os,numpy as np
src,texdir,out=sys.argv[1:4];D=json.load(open(src))
pos=np.array(D['pos'],np.float64);nor=np.array(D['nor']);uv=np.array(D['uv']);si=np.array(D['si'],np.uint8);sw=np.array(D['sw'],np.uint8);idx=np.array(D['idx'])
assert len(pos)<65536 and (sw.sum(1)==255).all()
mn=pos.min(0);rg=pos.max(0)-mn;p16=np.round((pos-mn)/rg*65535).astype('<u2')
n8=np.clip(np.round(nor*127),-127,127).astype(np.int8);u16=np.round(np.clip(uv,0,1)*65535).astype('<u2')
b64=lambda a:base64.b64encode(a.tobytes()).decode()
uri=lambda f:'data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(texdir,f),'rb').read()).decode()
q=[round(float(v),5) for v in mn]+[float(v) for v in (rg/65535)]
js=('/* The soldiers\' body (since v132): a rigged armoured figure refitted offline to the game\'s own 21-bone skeleton (figure.js\'s FB), in its\n'
    '   rest pose, with its texture repainted for each side. Made by tools/models/body (bl_body.py, body_tex.py, body_pack.py); the\n'
    '   source model and its licence are in docs/model-credits.md. Generated: do not edit by hand. */\n'
    'const BODY_DATA={n:%d,q:%s,\npos:"%s",\nnor:"%s",\nuv:"%s",\nsi:"%s",\nsw:"%s",\nidx:"%s",\ntex:{sq:"%s",\nen:"%s",\nmask:"%s"}};\n')%(
    len(pos),json.dumps(q),b64(p16),b64(n8),b64(u16),b64(si),b64(sw),b64(idx.astype('<u2')),uri('body_sq.jpg'),uri('body_en.jpg'),uri('body_mask.jpg'))
open(out,'w').write(js);print(out,len(js),'bytes;',len(pos),'verts',len(idx)//3,'tris')
