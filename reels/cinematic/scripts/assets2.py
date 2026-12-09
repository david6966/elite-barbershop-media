"""Cinematic v2 overlays: ELITE logo (like the shop's own TikToks) + minimal statements."""
import os, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = sys.argv[1]
FONTS = sys.argv[2]
os.makedirs(OUT, exist_ok=True)
W = 1080
GOLD = (205, 165, 90)
WHITE = (245, 242, 236)
BEBAS = FONTS + "/bebas.ttf"
OSW = FONTS + "/oswald{}.ttf"


def spaced(d, xy, text, font, fill, tracking):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill)
        x += d.textlength(ch, font=font) + tracking


def spaced_w(d, text, font, tracking):
    return sum(d.textlength(c, font=font) for c in text) + tracking * (len(text) - 1)


def render(name, rows, glow=True):
    """rows: list of (text, font_path, size, color, tracking, gap_after)."""
    canvas = Image.new("RGBA", (W, 1600), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    y = 60
    for text, fp, size, col, tr, gap in rows:
        f = ImageFont.truetype(fp, size)
        tw = spaced_w(d, text, f, tr)
        spaced(d, ((W - tw) / 2, y), text, f, col, tr)
        asc, desc = f.getmetrics()
        y += asc + gap
    if glow:  # soft dark halo for legibility, no hard outlines (cinematic look)
        a = canvas.split()[3]
        halo = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        halo.putalpha(a.filter(ImageFilter.GaussianBlur(18)).point(lambda v: min(255, int(v * 1.6))))
        base = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        base.alpha_composite(Image.composite(Image.new("RGBA", canvas.size, (0, 0, 0, 150)), base, halo.split()[3]))
        base.alpha_composite(canvas)
        canvas = base
    bb = canvas.getbbox()
    canvas.crop((0, max(0, bb[1] - 40), W, bb[3] + 40)).save(f"{OUT}/{name}.png")


def logo(name, big=260, small=40):
    render(name, [("ELITE", BEBAS, big, GOLD, 6, -18), ("BARBERSHOP", OSW.format(500), small, WHITE, 14, 0)])


def statement(name, l1, l2=None, gold2=True, size=124):
    rows = [(l1, BEBAS, size, WHITE, 4, -6)]
    if l2:
        rows.append((l2, BEBAS, size, GOLD if gold2 else WHITE, 4, 0))
    render(name, rows)


logo("logo")
render("loc", [("CHIȘINĂU  ·  BOTANICA", OSW.format(300), 30, WHITE, 6, 0)])

# Reel 1
statement("r1_a", "SĂRBĂTORILE ÎNCEP", "CU O FREZĂ NOUĂ")
statement("r1_b", "ARATĂ", "ELITE.", size=150)
# Reel 2
statement("r2_a", "CRĂCIUNUL", "NU AȘTEAPTĂ.", size=140)
statement("r2_b", "LOCURI", "LIMITATE.", size=150)
# Reel 3
statement("r3_a", "NOUL AN.", None, size=170)
statement("r3_b", "NOUL TĂU", "LOOK.", size=170)

# Outro block
render("cta", [("PROGRAMĂRI PE INSTAGRAM", OSW.format(300), 34, WHITE, 6, 18),
               ("@ELITEBARBERSHOPMD", OSW.format(600), 54, GOLD, 4, 0)])
img = Image.new("RGBA", (260, 3), GOLD + (255,))
img.save(f"{OUT}/line.png")
print("ok")
