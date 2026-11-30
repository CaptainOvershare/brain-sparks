"""Builds the brain graphic assets from tools/brain-source.jpg (Jon's artwork, black background).
- images/brand/brain-hero.webp : transparent background ("unscreen": black -> transparent) for the home title
- images/brand/brain-logo.webp : small, tighter crop for the top bar
- icons/*.png                  : app icons on black
Run: python3 tools/make_brand_assets.py"""
import io
import numpy as np
from PIL import Image

src = Image.open('tools/brain-source.jpg').convert('RGB')
W = src.size[0]
k = W / 1024  # the artwork was drawn on a 1024 grid

def crop(box1024):
    x0, y0, x1, y1 = [int(v * k) for v in box1024]
    return src.crop((x0, y0, x1, y1))

def unscreen(img):
    """Black becomes transparent; colours keep their exact look when shown over black."""
    a = np.asarray(img).astype(np.float64) / 255
    alpha = a.max(axis=2)
    alpha = np.where(alpha < 0.03, 0, alpha)            # clean up near-black JPEG noise
    rgb = np.where(alpha[..., None] > 0, a / np.maximum(alpha[..., None], 1e-6), 0)
    out = np.dstack([np.clip(rgb, 0, 1), alpha]) * 255
    return Image.fromarray(out.astype(np.uint8), 'RGBA')

def webp(img, path, limit):
    for q in (90, 85, 80, 75, 70, 60):
        b = io.BytesIO(); img.save(b, 'WEBP', quality=q, method=6, alpha_quality=90)
        if b.tell() < limit: break
    open(path, 'wb').write(b.getvalue()); print(path, img.size, f'{b.tell() // 1024} KB q{q}')

full = crop((60, 60, 964, 964))                 # whole burst with a little margin
webp(unscreen(full).resize((640, 640), Image.LANCZOS), 'images/brand/brain-hero.webp', 150_000)
brain = crop((190, 235, 840, 885))              # just the brain, for tiny sizes
webp(unscreen(brain).resize((128, 128), Image.LANCZOS), 'images/brand/brain-logo.webp', 30_000)

def icon(size, path, pad=0.0, source=full):
    canvas = Image.new('RGB', (size, size), (5, 5, 6))
    inner = int(size * (1 - 2 * pad))
    art = unscreen(source).resize((inner, inner), Image.LANCZOS)   # transparent art, so no inner square edge
    canvas.paste(art, ((size - inner) // 2,) * 2, art)
    canvas.quantize(colors=200, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE).save(path, optimize=True)
    print(path, size)

icon(512, 'icons/icon-512.png')
icon(192, 'icons/icon-192.png')
icon(180, 'icons/apple-touch-icon.png')
icon(512, 'icons/icon-maskable-512.png', pad=0.1)   # keeps the brain inside the 80% safe zone
icon(48, 'icons/favicon-48.png', source=brain)
icon(32, 'icons/favicon-32.png', source=brain)

# favicon.ico at the site root, with 16, 32 and 48 px images inside (tight brain crop reads best that small)
ico = Image.new('RGB', (256, 256), (5, 5, 6)); _a = unscreen(brain).resize((256, 256), Image.LANCZOS); ico.paste(_a, (0, 0), _a)
ico.save('favicon.ico', format='ICO', sizes=[(16, 16), (32, 32), (48, 48)]); print('favicon.ico 16/32/48')
