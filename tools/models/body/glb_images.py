# The pictures inside a .glb, written out as files (the soldier's texture, for body_tex.py):
#   python3 -I glb_images.py MODEL.glb OUTDIR        -> OUTDIR/img0.jpg, img1.jpg, ... and a line about each
import sys, json, struct, os
src, out = sys.argv[1], sys.argv[2]; b = open(src, 'rb').read(); off = 12; chunks = []
while off < len(b):
    n, t = struct.unpack('<I4s', b[off:off + 8]); chunks.append((t, b[off + 8:off + 8 + n])); off += 8 + n
J = json.loads(chunks[0][1]); B = chunks[1][1]; os.makedirs(out, exist_ok=True)
for i, im in enumerate(J.get('images', [])):
    bv = J['bufferViews'][im['bufferView']]; d = B[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
    ext = 'png' if im.get('mimeType') == 'image/png' else 'jpg'; f = os.path.join(out, 'img%d.%s' % (i, ext)); open(f, 'wb').write(d)
    print(f, im.get('name'), len(d), 'bytes')
