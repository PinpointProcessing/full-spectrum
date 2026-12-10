# the before / now sheet for v132: python3 -I sheet132.py BEFOREDIR NOWDIR OUT.jpg
import sys
from PIL import Image, ImageDraw, ImageFont
bd, nd, out = sys.argv[1:4]
rows = [['l1-heli-hover', 'l1-beach', 'l1-close'], ['l1-yard', 'l2-cove', 'l3-dock']]
CROP = (40, 100, 740, 1160); W = 350; H = int(W * (CROP[3] - CROP[1]) / (CROP[2] - CROP[0])); G = 6; PG = 22; TOP = 30
try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17)
except Exception: font = ImageFont.load_default()
cols = len(rows[0]); SW = cols * (2 * W + G) + (cols - 1) * PG; SH = len(rows) * (H + TOP) + (len(rows) - 1) * 14
S = Image.new('RGB', (SW, SH), (14, 16, 19)); d = ImageDraw.Draw(S)
for j, row in enumerate(rows):
    for i, n in enumerate(row):
        x = i * (2 * W + G + PG); y = j * (H + TOP + 14)
        for k, (dname, lab) in enumerate(((bd, 'BEFORE'), (nd, 'NOW'))):
            im = Image.open(f'{dname}/{n}.png').convert('RGB').crop(CROP).resize((W, H), Image.LANCZOS)
            S.paste(im, (x + k * (W + G), y + TOP)); d.text((x + k * (W + G) + 4, y + 6), lab, fill=(150, 160, 170) if k == 0 else (255, 214, 120), font=font)
S.save(out, quality=86, optimize=True); print(out, S.size)
