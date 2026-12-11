# The camera drafts' sheets for Bryan: rows = scenes, columns = Today, A, B, C. Each cell is the game's picture (the top bar and the
# bottom tabs cut off, the cards kept) from a 390 x 844 phone screenshot at dpr 2.
#   python3 sheet.py OUT.jpg "TITLE" "SUBTITLE" ROWSPEC...   ROWSPEC = "label|img,img,img,img" (an image may be '-' for an empty cell),
#   COLS="a|b|c|d" in the environment for other column heads, CW= the cell's width (default 560)
import sys, os
from PIL import Image, ImageDraw, ImageFont
out, title, sub = sys.argv[1:4]; rows = [r.split('|') for r in sys.argv[4:]]
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tests', 'vendor', 'fonts', '')   # (the HUD's own font, as the tests' harness hands it over)
def font(n, s):
    try: return ImageFont.truetype(F + n, s)
    except Exception: return ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', s)
CW = int(os.environ.get('CW', 560)); G = 10; PAD = 26
# the stage in a 390 x 844 page: x 24..366, y 58..757 (css px)
CROP = tuple(float(v) for v in os.environ.get('CROP', '20,54,370,760').split(','))
COLS = os.environ.get('COLS', 'TODAY|A · SQUAD VIEW|B · OVER THE SHOULDER|C · LOW SQUAD VIEW').split('|')
COLSUB = os.environ.get('COLSUB', 'the map view, as the game is now|10 m behind the pair, 7 m up|3.6 m behind the lead, 2.4 m up|7 m behind the pair, 4.4 m up').split('|')
CAPS = os.environ.get('CAPS', os.environ.get('COLS', 'TODAY|A · SQUAD VIEW|B · OVER THE SHOULDER|C · LOW SQUAD VIEW')).split('|')
COLC = [(150, 160, 172), (120, 214, 255), (255, 196, 110), (150, 232, 150)]
fT, fS, fH, fh, fR, fC = font('ChakraPetch-Bold.ttf', 58), font('ChakraPetch-Medium.ttf', 30), font('ChakraPetch-Bold.ttf', 36), font('ChakraPetch-Medium.ttf', 23), font('ChakraPetch-SemiBold.ttf', 36), font('ChakraPetch-Bold.ttf', 26)
n = max(len(r[1].split(',')) for r in rows); CH = round(CW * (CROP[3] - CROP[1]) / (CROP[2] - CROP[0]))
HEAD = (112 + 38 * len(sub.split('\\n'))) if title else 0; COLH = 96; ROWH = 62; CAPH = 38
SW = PAD * 2 + n * CW + (n - 1) * G; SH = HEAD + COLH + len(rows) * (ROWH + CAPH + CH) + PAD
S = Image.new('RGB', (SW, SH), (12, 14, 17)); d = ImageDraw.Draw(S)
if title:
    d.text((PAD, 22), title, fill=(238, 242, 246), font=fT)
    yy = 100
    for line in sub.split('\\n'): d.text((PAD, yy), line, fill=(170, 180, 190), font=fS); yy += 38
for i in range(n):
    x = PAD + i * (CW + G); d.rectangle((x, HEAD + 4, x + CW, HEAD + COLH - 8), fill=(20, 24, 29))
    d.rectangle((x, HEAD + 4, x + 6, HEAD + COLH - 8), fill=COLC[i % 4])
    d.text((x + 18, HEAD + 6), COLS[i] if i < len(COLS) else '', fill=COLC[i % 4], font=fH)
    d.text((x + 18, HEAD + 52), COLSUB[i] if i < len(COLSUB) else '', fill=(170, 178, 188), font=fh)
for j, (lab, imgs) in enumerate(rows):
    y = HEAD + COLH + j * (ROWH + CAPH + CH)
    d.text((PAD, y + 12), lab, fill=(255, 214, 120), font=fR)
    for i in range(n):
        x = PAD + i * (CW + G); d.rectangle((x, y + ROWH, x + CW, y + ROWH + CAPH), fill=(20, 24, 29)); d.rectangle((x, y + ROWH, x + 6, y + ROWH + CAPH), fill=COLC[i % 4])
        d.text((x + 16, y + ROWH + 3), CAPS[i] if i < len(CAPS) else '', fill=COLC[i % 4], font=fC)
    y += CAPH
    for i, f in enumerate(imgs.split(',')):
        x = PAD + i * (CW + G)
        if f == '-' or not os.path.exists(f): d.rectangle((x, y + ROWH, x + CW, y + ROWH + CH), fill=(18, 21, 25)); continue
        im = Image.open(f).convert('RGB'); k = im.width / 390
        im = im.crop(tuple(round(v * k) for v in CROP)).resize((CW, CH), Image.LANCZOS); S.paste(im, (x, y + ROWH))
S.save(out, quality=int(os.environ.get('Q', 88)), optimize=True); print(out, S.size, os.path.getsize(out) // 1024, 'KB')
