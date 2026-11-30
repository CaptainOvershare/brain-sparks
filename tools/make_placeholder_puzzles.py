"""Draws the placeholder puzzle pictures (all original, made with code).
Run: python3 tools/make_placeholder_puzzles.py  -> images/puzzles/*.webp (800x800)."""
import math, random
from PIL import Image, ImageDraw, ImageFilter

S = 1600            # draw big, then shrink for smooth edges
OUT = 800
random.seed(7)

def grad(top, bottom, size=S):
    img = Image.new('RGB', (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / (size - 1)
        d.line([(0, y), (size, y)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img

def grain(img, amount=10):
    noise = Image.effect_noise(img.size, amount).convert('RGB')
    return Image.blend(img, noise, 0.04)

def save(img, name):
    img = grain(img).resize((OUT, OUT), Image.LANCZOS)
    img.save(f'images/puzzles/{name}.webp', 'WEBP', quality=82, method=6)

def sunset_sea():
    img = grad((255, 120, 60), (255, 214, 120)); d = ImageDraw.Draw(img)
    d.ellipse([560, 520, 1040, 1000], fill=(255, 240, 150))
    for i, col in enumerate([(240, 90, 120), (210, 70, 140), (160, 60, 150)]):
        d.ellipse([-200 + i * 520, 200 + i * 60, 500 + i * 520, 330 + i * 60], fill=col)
    sea = grad((30, 110, 170), (10, 40, 90))
    img.paste(sea.crop((0, 0, S, 700)), (0, 900))
    for y in range(930, S, 46):
        for x in range(-50, S, 180):
            o = random.randint(-40, 40)
            d.arc([x + o, y, x + o + 140, y + 40], 200, 340, fill=(140, 200, 240), width=8)
    for y in range(920, 1500, 28):  # sun path
        w = 260 - (y - 920) // 4
        d.line([(800 - w // 2 + random.randint(-20, 20), y), (800 + w // 2 + random.randint(-20, 20), y)], fill=(255, 220, 140), width=10)
    d.polygon([(300, 1250), (520, 1250), (470, 1310), (350, 1310)], fill=(60, 30, 40))
    d.line([(410, 1250), (410, 1050)], fill=(60, 30, 40), width=12)
    d.polygon([(420, 1060), (420, 1230), (540, 1230)], fill=(255, 250, 240))
    save(img, 'sunset-sea')

def balloons():
    img = grad((120, 200, 255), (220, 245, 255)); d = ImageDraw.Draw(img)
    for cx, cy, r in [(300, 300, 150), (1250, 220, 110), (900, 500, 90)]:
        for k in range(5):
            d.ellipse([cx - r + k * 60 - 120, cy - r // 2, cx + k * 60, cy + r // 3], fill=(255, 255, 255))
    d.polygon([(0, 1400), (400, 1150), (800, 1380), (1200, 1100), (1600, 1350), (1600, 1600), (0, 1600)], fill=(90, 170, 90))
    d.polygon([(0, 1500), (500, 1330), (1000, 1520), (1600, 1420), (1600, 1600), (0, 1600)], fill=(60, 130, 70))
    palette = [[(236, 0, 140), (255, 242, 0)], [(0, 174, 239), (255, 255, 255)], [(255, 106, 61), (255, 230, 120)], [(120, 60, 200), (0, 220, 200)]]
    for (cx, cy, r), cols in zip([(500, 700, 230), (1150, 520, 170), (260, 1080, 120), (1280, 1000, 140)], palette):
        stripes = 6
        for i in range(stripes):
            x0 = cx - r + i * (2 * r / stripes)
            mask = Image.new('L', (S, S), 0); md = ImageDraw.Draw(mask)
            md.ellipse([cx - r, cy - r * 1.15, cx + r, cy + r * 1.0], fill=255)
            md.rectangle([0, 0, x0, S], fill=0); md.rectangle([x0 + 2 * r / stripes, 0, S, S], fill=0)
            img.paste(Image.new('RGB', (S, S), cols[i % 2]), (0, 0), mask)
        d.polygon([(cx - r * .45, cy + r * .85), (cx + r * .45, cy + r * .85), (cx + r * .2, cy + r * 1.25), (cx - r * .2, cy + r * 1.25)], fill=cols[0])
        d.line([(cx - r * .2, cy + r * 1.25), (cx - r * .15, cy + r * 1.55)], fill=(80, 50, 30), width=6)
        d.line([(cx + r * .2, cy + r * 1.25), (cx + r * .15, cy + r * 1.55)], fill=(80, 50, 30), width=6)
        d.rectangle([cx - r * .17, cy + r * 1.5, cx + r * .17, cy + r * 1.75], fill=(150, 90, 40))
    save(img, 'hot-air-balloons')

def tulips():
    img = grad((170, 220, 255), (255, 250, 230)); d = ImageDraw.Draw(img)
    d.ellipse([1150, 120, 1400, 370], fill=(255, 235, 120))
    d.polygon([(0, 700), (300, 560), (650, 680), (1000, 520), (1600, 660), (1600, 900), (0, 900)], fill=(120, 170, 210))
    d.rectangle([0, 820, S, S], fill=(70, 150, 60))
    # windmill
    d.polygon([(1180, 820), (1240, 500), (1320, 500), (1380, 820)], fill=(150, 90, 60))
    for a in range(4):
        ang = math.radians(a * 90 + 20)
        x, y = 1280 + 300 * math.cos(ang), 500 + 300 * math.sin(ang)
        d.line([(1280, 500), (x, y)], fill=(250, 245, 235), width=34)
    d.ellipse([1255, 475, 1305, 525], fill=(90, 60, 40))
    cols = [(236, 0, 140), (255, 210, 0), (255, 90, 60), (250, 250, 250), (160, 60, 200)]
    for row in range(9):
        y = 880 + row * 80
        size = 26 + row * 7
        col = cols[row % len(cols)]
        for x in range(-40, S + 40, int(size * 2.1)):
            xx = x + (row % 2) * size + random.randint(-8, 8)
            d.line([(xx, y + size), (xx, y + size * 2.6)], fill=(40, 110, 40), width=max(4, size // 6))
            d.ellipse([xx - size * .7, y, xx + size * .7, y + size * 1.5], fill=col)
            d.polygon([(xx - size * .7, y + size * .4), (xx - size * .35, y - size * .3), (xx, y + size * .3), (xx + size * .35, y - size * .3), (xx + size * .7, y + size * .4)], fill=col)
    save(img, 'tulip-field')

def mountain_lake():
    img = grad((255, 190, 150), (180, 220, 255)); d = ImageDraw.Draw(img)
    d.polygon([(0, 820), (380, 300), (620, 600), (900, 220), (1250, 640), (1450, 420), (1600, 600), (1600, 860), (0, 860)], fill=(110, 110, 170))
    for px, py in [(380, 300), (900, 220), (1450, 420)]:
        d.polygon([(px, py), (px - 90, py + 120), (px - 30, py + 100), (px + 10, py + 140), (px + 70, py + 110)], fill=(250, 250, 255))
    d.polygon([(0, 860), (300, 700), (700, 840), (1100, 720), (1600, 860)], fill=(70, 120, 110))
    lake = img.crop((0, 0, S, 860)).transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(6))
    lake = Image.blend(lake, Image.new('RGB', lake.size, (40, 110, 160)), 0.35)
    img.paste(lake.crop((0, 0, S, 740)), (0, 860))
    for y in range(880, S, 40):
        d.line([(random.randint(0, 1400), y), (random.randint(0, 1600), y)], fill=(200, 230, 250), width=3)
    for x in list(range(-40, 420, 90)) + list(range(1220, 1700, 90)):
        h = random.randint(300, 520); base = 1000 + random.randint(-30, 60)
        for k in range(5):
            w = 50 + k * 22; y0 = base - h + k * h // 5
            d.polygon([(x, y0), (x - w, y0 + h // 4), (x + w, y0 + h // 4)], fill=(20, 70 + k * 8, 45))
        d.rectangle([x - 10, base, x + 10, base + 50], fill=(70, 40, 30))
    save(img, 'mountain-lake')

def cmyk_shapes():
    img = Image.new('RGB', (S, S), (244, 239, 228)); d = ImageDraw.Draw(img)
    C, M, Y, K = (0, 174, 239), (236, 0, 140), (255, 230, 0), (20, 20, 24)
    cell = S // 4
    shapes = ['circle', 'quarter', 'tri', 'half', 'square', 'ring']
    cols = [C, M, Y, K]
    for r in range(4):
        for c in range(4):
            x, y = c * cell, r * cell
            bg = cols[(r + c * 2) % 4]; fg = cols[(r * 3 + c + 1) % 4]
            if fg == bg: fg = (244, 239, 228)
            d.rectangle([x, y, x + cell, y + cell], fill=bg)
            s = shapes[(r * 4 + c) % len(shapes)]
            if s == 'circle': d.ellipse([x + 50, y + 50, x + cell - 50, y + cell - 50], fill=fg)
            elif s == 'quarter': d.pieslice([x - cell, y - cell, x + cell, y + cell], 0, 90, fill=fg)
            elif s == 'tri': d.polygon([(x, y + cell), (x + cell, y + cell), (x + cell // 2, y + 40)], fill=fg)
            elif s == 'half': d.pieslice([x, y + cell // 2 - cell // 2, x + cell, y + cell + cell // 2], 180, 360, fill=fg)
            elif s == 'square': d.rectangle([x + 100, y + 100, x + cell - 100, y + cell - 100], fill=fg)
            else:
                d.ellipse([x + 40, y + 40, x + cell - 40, y + cell - 40], fill=fg)
                d.ellipse([x + 130, y + 130, x + cell - 130, y + cell - 130], fill=bg)
    save(img, 'cmyk-shapes')

def lighthouse():
    img = grad((40, 30, 90), (250, 140, 110)); d = ImageDraw.Draw(img)
    for _ in range(90):
        x, y = random.randint(0, S), random.randint(0, 700); r = random.randint(2, 5)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 250, 220))
    d.pieslice([300, 160, 1700, 760], 160, 200, fill=(255, 240, 170))
    d.polygon([(0, 1150), (500, 1050), (900, 1200), (900, 1600), (0, 1600)], fill=(70, 50, 60))
    sea = grad((60, 70, 140), (20, 25, 70)); img.paste(sea.crop((0, 0, S, 500)), (0, 1200))
    d.polygon([(0, 1150), (520, 1040), (880, 1210), (880, 1600), (0, 1600)], fill=(70, 50, 60))
    for y in range(1230, S, 50):
        x = random.randint(900, 1500); d.line([(x, y), (x + 120, y)], fill=(150, 160, 220), width=6)
    bx = 420
    for i in range(6):
        y0 = 500 + i * 100; col = (240, 60, 70) if i % 2 == 0 else (250, 248, 240)
        w0 = 90 + i * 12; w1 = 90 + (i + 1) * 12
        d.polygon([(bx - w0, y0), (bx + w0, y0), (bx + w1, y0 + 100), (bx - w1, y0 + 100)], fill=col)
    d.rectangle([bx - 100, 400, bx + 100, 500], fill=(255, 240, 160))
    d.polygon([(bx - 130, 400), (bx, 300), (bx + 130, 400)], fill=(40, 30, 50))
    d.rectangle([bx - 140, 495, bx + 140, 515], fill=(40, 30, 50))
    d.rectangle([bx - 30, 980, bx + 30, 1100], fill=(60, 40, 40))
    save(img, 'lighthouse-dusk')

def quilt():
    img = Image.new('RGB', (S, S), (250, 244, 232)); d = ImageDraw.Draw(img)
    cols = [(236, 0, 140), (0, 174, 239), (255, 220, 0), (255, 106, 61), (60, 180, 110), (120, 70, 190), (250, 250, 245)]
    n = 6; cell = S // n
    for r in range(n):
        for c in range(n):
            x, y = c * cell, r * cell
            a, b = random.sample(cols, 2)
            d.rectangle([x, y, x + cell, y + cell], fill=a)
            k = (r + c) % 3
            if k == 0:
                d.polygon([(x, y), (x + cell, y), (x, y + cell)], fill=b)
            elif k == 1:
                d.polygon([(x + cell // 2, y + 20), (x + cell - 20, y + cell // 2), (x + cell // 2, y + cell - 20), (x + 20, y + cell // 2)], fill=b)
            else:
                for s in range(0, cell, 44):
                    d.rectangle([x + s, y, x + s + 22, y + cell], fill=b)
            for s in range(10, cell, 30):  # stitches
                d.line([(x + s, y + 6), (x + s + 14, y + 6)], fill=(70, 50, 40), width=3)
                d.line([(x + 6, y + s), (x + 6, y + s + 14)], fill=(70, 50, 40), width=3)
    save(img, 'patchwork-quilt')

def night_village():
    img = grad((10, 20, 60), (60, 60, 140)); d = ImageDraw.Draw(img)
    for _ in range(140):
        x, y = random.randint(0, S), random.randint(0, 900); r = random.choice([2, 3, 4, 6])
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 250, 220))
    d.ellipse([1100, 180, 1400, 480], fill=(255, 245, 200)); d.ellipse([1180, 150, 1470, 440], fill=(18, 28, 72))
    d.polygon([(0, 1100), (400, 950), (900, 1080), (1300, 960), (1600, 1050), (1600, 1600), (0, 1600)], fill=(30, 60, 70))
    houses = [(120, 260, 300, (236, 0, 140)), (440, 220, 380, (0, 174, 239)), (720, 280, 260, (255, 200, 0)), (1060, 240, 340, (255, 106, 61)), (1340, 220, 280, (130, 80, 200))]
    for x, w, h, col in houses:
        base = 1450
        d.rectangle([x, base - h, x + w, base], fill=col)
        d.polygon([(x - 20, base - h), (x + w // 2, base - h - 140), (x + w + 20, base - h)], fill=(40, 30, 50))
        for wx in range(x + 30, x + w - 50, 90):
            for wy in range(base - h + 40, base - 120, 110):
                d.rectangle([wx, wy, wx + 50, wy + 60], fill=(255, 235, 140))
        d.rectangle([x + w // 2 - 35, base - 120, x + w // 2 + 35, base], fill=(60, 40, 40))
    d.rectangle([0, 1450, S, S], fill=(40, 90, 80))
    save(img, 'night-village')

for f in [sunset_sea, balloons, tulips, mountain_lake, cmyk_shapes, lighthouse, quilt, night_village]:
    f()
print('done')
