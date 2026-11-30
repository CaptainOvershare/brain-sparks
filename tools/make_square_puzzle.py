"""Make square puzzle pictures from photos.
Usage: python3 tools/make_square_puzzle.py OUT_NAME INPUT [--top 0.15] [--left 0.5] [--size 1000]
  --top  : for tall photos, where to crop vertically (0 = keep the very top, 0.5 = centre). Default 0.15
           keeps ears and faces, which are usually in the upper part of a portrait photo.
  --left : for wide photos, where to crop horizontally (0 = left edge, 0.5 = centre). Default 0.5
Writes images/puzzles/OUT_NAME.webp, lowering quality until it is under 200 KB."""
import argparse, io
from PIL import Image, ImageOps

ap = argparse.ArgumentParser()
ap.add_argument('name'); ap.add_argument('src')
ap.add_argument('--top', type=float, default=0.15); ap.add_argument('--left', type=float, default=0.5)
ap.add_argument('--size', type=int, default=1000)
a = ap.parse_args()

im = ImageOps.exif_transpose(Image.open(a.src)).convert('RGB')
w, h = im.size; s = min(w, h)
x = int((w - s) * a.left); y = int((h - s) * a.top)
im = im.crop((x, y, x + s, y + s)).resize((a.size, a.size), Image.LANCZOS)
for q in (85, 80, 75, 70, 65, 60):
    buf = io.BytesIO(); im.save(buf, 'WEBP', quality=q, method=6)
    if buf.tell() < 200_000: break
open(f'images/puzzles/{a.name}.webp', 'wb').write(buf.getvalue())
print(f'{a.name}.webp  {w}x{h} -> crop at ({x},{y}) size {s}, q={q}, {buf.tell()//1024} KB')
