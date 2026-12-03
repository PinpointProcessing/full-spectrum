# The helicopter built by bl_heli.py (heli.json) packed the way js/models.js reads a model (tools/models/convert.py's format):
# per part int16 positions, int8 normals, uint8 colours, uint16 indices; added to MODEL_DATA as 'heli'.
#   python3 -I heli_pack.py heli.json js/heli-data.js
import sys,json,struct,base64,os
src,out=sys.argv[1],sys.argv[2];D=json.load(open(src));parts=D['parts']
m=max(abs(c) for p in parts for v in p['pos'] for c in v) or 1;blob=bytearray();meta=[]
for p in parts:
    nv,ni=len(p['pos']),len(p['idx']);assert nv<65536
    for v in p['pos']:blob+=struct.pack('<3h',*[max(-32767,min(32767,round(c/m*32767))) for c in v])
    for v in p['nor']:
        l=(v[0]**2+v[1]**2+v[2]**2)**.5 or 1;blob+=struct.pack('<3b',*[max(-127,min(127,round(c/l*127))) for c in v])
    for c in p['col']:blob+=struct.pack('<3B',*[max(0,min(255,round(k*255))) for k in c])
    if len(blob)%2:blob+=b'\0'
    blob+=struct.pack('<%dH'%ni,*p['idx'])
    meta.append(dict(n=p['name'],p=[round(c,4) for c in p['pivot']],v=nv,i=ni))
xs=[v for p in parts for v in p['pos']]
M=dict(m=round(m,5),src='tools/models/heli/bl_heli.py',box=[[round(min(v[k] for v in xs),3) for k in range(3)],[round(max(v[k] for v in xs),3) for k in range(3)]],parts=meta,d=base64.b64encode(bytes(blob)).decode(),hub=D['hub'],R=D['R'],tr=D['tr'],cant=D['cant'])
with open(out,'w') as f:
    f.write("/* The squad's helicopter: our own model, built by a script in Blender (tools/models/heli/bl_heli.py: a hull lofted from\n   cross-sections, the shading in its creases baked into the vertex colours) and packed by heli_pack.py the way js/models.js\n   reads a model. Parts: body, glass, hub and blades (both about the mast's top), tail (the tail rotor, about its hub).\n   In its own metres: x across (+x its left), y up from the ground under its wheels, z along, nose to +z. */\n")
    f.write("if(typeof MODEL_DATA!=='undefined')MODEL_DATA.heli="+json.dumps(M,separators=(',',':'))+";\n")
print('wrote',out,os.path.getsize(out),'bytes;',sum(p['v'] for p in meta),'verts',sum(p['i'] for p in meta)//3,'tris; box',M['box'])
