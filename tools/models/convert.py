# Kenney's GLB vehicle models (CC0) into the game's own compact data: js/models-data.js.
#   python3 -I tools/models/convert.py KITS_DIR OUT.js name=kit/file[,name=kit/file...]
# KITS_DIR holds the unzipped kits (car-kit, train-kit, watercraft-kit), each with "Models/GLB format/<file>.glb" and its
# Textures/colormap.png. Every model's parts (its body, each wheel or bogie) are kept apart with their pivots so wheels can turn;
# the palette picture is baked into vertex colours (the models are flat-coloured), so the game needs no loader and no textures:
# per vertex 3 int16 for where it is (scaled to the model's size), 3 int8 for its normal, 3 uint8 for its colour; uint16 indices.
import sys, json, struct, base64, os
from PIL import Image
kits, out, picks = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
CT = {5120: ('b', 1), 5121: ('B', 1), 5122: ('h', 2), 5123: ('H', 2), 5125: ('I', 4), 5126: ('f', 4)}
NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}
def quat_rot(q, v):
    x, y, z, w = q; vx, vy, vz = v
    tx, ty, tz = 2 * (y * vz - z * vy), 2 * (z * vx - x * vz), 2 * (x * vy - y * vx)
    return (vx + w * tx + (y * tz - z * ty), vy + w * ty + (z * tx - x * tz), vz + w * tz + (x * ty - y * tx))
def load(path):
    b = open(path, 'rb').read(); jl = struct.unpack_from('<I', b, 12)[0]; J = json.loads(b[20:20 + jl]); bin0 = 20 + jl + 8
    def acc(i):
        a = J['accessors'][i]; bv = J['bufferViews'][a['bufferView']]; f, sz = CT[a['componentType']]; n = NC[a['type']]
        off = bin0 + bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', sz * n)
        return [struct.unpack_from('<' + f * n, b, off + k * stride) for k in range(a['count'])]
    tex = Image.open(os.path.join(os.path.dirname(path), 'Textures', 'colormap.png')).convert('RGB'); W, H = tex.size
    parent = {}
    for i, n in enumerate(J['nodes']):
        for c in n.get('children', []): parent[c] = i
    def world(i):   # translation, rotation and scale down from the root (the kits use translations; rotations and scales are applied too)
        chain = []
        while i is not None: chain.append(J['nodes'][i]); i = parent.get(i)
        def tf(v, nrm=False):
            for n in chain:
                s = n.get('scale', [1, 1, 1]); v = (v[0] * s[0], v[1] * s[1], v[2] * s[2]) if not nrm else v
                if 'rotation' in n: v = quat_rot(n['rotation'], v)
                if not nrm:
                    t = n.get('translation', [0, 0, 0]); v = (v[0] + t[0], v[1] + t[1], v[2] + t[2])
            return v
        return tf
    parts = []
    for i, n in enumerate(J['nodes']):
        if 'mesh' not in n: continue
        tf = world(i); piv = tf((0, 0, 0)); P, N, C, I = [], [], [], []
        for pr in J['meshes'][n['mesh']]['primitives']:
            base = len(P); pos = acc(pr['attributes']['POSITION']); nor = acc(pr['attributes']['NORMAL']); uv = acc(pr['attributes']['TEXCOORD_0'])
            for p, q, t in zip(pos, nor, uv):
                P.append(tf(p)); N.append(tf(q, True)); C.append(tex.getpixel((min(W - 1, max(0, int(t[0] % 1 * W))), min(H - 1, max(0, int(t[1] % 1 * H))))))
            idx = [k[0] for k in acc(pr['indices'])] if 'indices' in pr else list(range(len(pos)))
            I += [base + k for k in idx]
        parts.append(dict(name=n['name'], pivot=piv, P=P, N=N, C=C, I=I))
    return parts
models = {}
for pick in picks:
    name, src = pick.split('='); kit, fn = src.split('/')
    parts = load(os.path.join(kits, kit, 'Models', 'GLB format', fn + '.glb'))
    m = max(abs(c) for p in parts for v in p['P'] for c in v) or 1; blob = bytearray(); meta = []
    for p in parts:
        nv, ni = len(p['P']), len(p['I']); assert nv < 65536
        for v in p['P']: blob += struct.pack('<3h', *[max(-32767, min(32767, round(c / m * 32767))) for c in v])
        for v in p['N']:
            l = (v[0] ** 2 + v[1] ** 2 + v[2] ** 2) ** .5 or 1; blob += struct.pack('<3b', *[max(-127, min(127, round(c / l * 127))) for c in v])
        for c in p['C']: blob += struct.pack('<3B', *c)
        if len(blob) % 2: blob += b'\0'
        blob += struct.pack('<%dH' % ni, *p['I'])
        meta.append(dict(n=p['name'], p=[round(c, 4) for c in p['pivot']], v=nv, i=ni))
    xs = [v for p in parts for v in p['P']]
    models[name] = dict(m=round(m, 5), src=src, box=[[round(min(v[k] for v in xs), 3) for k in range(3)], [round(max(v[k] for v in xs), 3) for k in range(3)]], parts=meta, d=base64.b64encode(bytes(blob)).decode())
    print(name, src, sum(p['v'] for p in meta), 'verts', len(blob), 'bytes', models[name]['box'])
with open(out, 'w') as f:
    f.write('/* Vehicle models: Kenney\'s Car Kit and Train Kit (www.kenney.nl), Creative Commons Zero (public domain),\n   converted by tools/models/convert.py: per model its size, its parts (name, pivot, vertex and index counts) and one packed\n   block (int16 positions, int8 normals, uint8 colours, uint16 indices). Built into meshes by js/models.js. */\n')
    f.write('const MODEL_DATA=' + json.dumps(models, separators=(',', ':')) + ';\n')
print('wrote', out, os.path.getsize(out))
