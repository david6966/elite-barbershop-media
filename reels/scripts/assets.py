"""Generate text-card PNGs, snow loop and end-card background for the reels."""
import math, os, random, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
W, H = 1080, 1920
GOLD = (222, 184, 92)
WHITE = (255, 255, 255)
FD = "/usr/share/fonts/opentype/inter/"
BLACK_F = FD + "InterDisplay-Black.otf"
BOLD_F = FD + "InterDisplay-Bold.otf"
SEMI_F = FD + "Inter-SemiBold.otf"
CHECK_F = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def parse(line):
    """'Freza *ELITE*' -> [('Freza ', white), ('ELITE', gold)]"""
    parts, gold = [], False
    for i, chunk in enumerate(line.split("*")):
        if chunk:
            parts.append((chunk, GOLD if gold else WHITE))
        gold = not gold
    return parts


def card(name, lines, size=96, font=BLACK_F, style="stroke", gap=1.18, pill=(0, 0, 0, 170)):
    """Render centered multi-line text on a transparent 1080-wide canvas, cropped tight."""
    f = ImageFont.truetype(font, size)
    canvas = Image.new("RGBA", (W, 1400), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    y = 40
    lh = int(size * gap)
    for line in lines:
        parts = parse(line)
        widths = [d.textlength(t, font=f) for t, _ in parts]
        tw = sum(widths)
        x = (W - tw) / 2
        if style == "pill":
            pad = size * 0.38
            asc, desc = f.getmetrics()
            d.rounded_rectangle([x - pad, y - pad * 0.45, x + tw + pad, y + asc + desc * 0.6 + pad * 0.45],
                                radius=int(size * 0.35), fill=pill)
        for (t, col), w in zip(parts, widths):
            if style == "stroke":
                # soft shadow
                sh = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
                ImageDraw.Draw(sh).text((x + 4, y + 8), t, font=f, fill=(0, 0, 0, 200),
                                        stroke_width=max(4, size // 10), stroke_fill=(0, 0, 0, 200))
                canvas.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)))
                d = ImageDraw.Draw(canvas)
                d.text((x, y), t, font=f, fill=col, stroke_width=max(3, size // 16), stroke_fill=(0, 0, 0))
            else:
                d.text((x, y), t, font=f, fill=col)
            x += w
        y += lh + (size * 0.35 if style == "pill" else 0)
    bbox = canvas.getbbox()
    top, bottom = max(0, bbox[1] - 30), min(canvas.height, bbox[3] + 30)
    canvas.crop((0, top, W, bottom)).save(f"{OUT}/{name}.png")


def checklist(name, items, checked, size=78):
    """Checklist rows; `checked` = how many rows show a gold tick. Last row may be '?'."""
    f = ImageFont.truetype(BLACK_F, size)
    cf = ImageFont.truetype(CHECK_F, int(size * 0.95))
    canvas = Image.new("RGBA", (W, 1400), (0, 0, 0, 0))
    d = ImageDraw.Draw(canvas)
    y = 40
    x0 = 150
    for i, item in enumerate(items):
        d.rounded_rectangle([x0 - 40, y - 22, W - x0 + 40, y + size + 30], radius=34, fill=(0, 0, 0, 175))
        d.text((x0, y), item, font=f, fill=WHITE)
        if i < checked:
            mark, col = ("?", (255, 90, 90)) if item.endswith("...") else ("✔", GOLD)
            mf = f if mark == "?" else cf
            mw = d.textlength(mark, font=mf)
            d.text((W - x0 - mw, y), mark, font=mf, fill=col)
        y += size + 80
    canvas.crop(canvas.getbbox()).save(f"{OUT}/{name}.png")


# ---------- Reel 1: Transformare ----------
card("r1_hook", ["Sărbătorile vin.", "Freza ta e *pregătită*?"], 92)
card("r1_proc", ["Precizie la fiecare detaliu"], 58, SEMI_F, "pill")
card("r1_fade", ["*Skin fade* curat"], 58, SEMI_F, "pill")
card("r1_reveal", ["Gata de *Crăciun*"], 110)
card("r1_smile", ["Încrederea vine", "cu freza *potrivită*"], 70, BOLD_F)

# ---------- Reel 2: Locuri limitate ----------
card("r2_hook", ["Programările pentru", "*Crăciun* se ocupă", "RAPID"], 92)
card("r2_s1", ["1. Tuns cu foarfeca"], 60, SEMI_F, "pill")
card("r2_s2", ["2. Degradeu la mașină"], 60, SEMI_F, "pill")
card("r2_s3", ["3. Contur & detalii"], 60, SEMI_F, "pill")
card("r2_s4", ["4. Finisaj *perfect*"], 60, SEMI_F, "pill")
card("r2_warn", ["Nu lăsa pe", "*ultima zi*"], 100)

# ---------- Reel 3: Checklist ----------
items = ["Cadourile", "Ținuta de Revelion", "Masa de Crăciun", "Freza..."]
for k in range(len(items) + 1):
    checklist(f"r3_list{k}", items, k)
card("r3_title", ["Checklist de *sărbători*"], 76, BLACK_F)
card("r3_fix", ["Lasă freza", "în grija *noastră*"], 100)
card("r3_pov", ["POV: arăți *impecabil*", "la toate pozele de familie"], 62, BOLD_F)

# ---------- Shared ----------
card("wm", ["ELITE BARBERSHOP"], 34, BOLD_F, "stroke")
card("end_title", ["*ELITE*", "BARBERSHOP"], 130, BLACK_F, gap=1.0)
card("end_l1", ["Programează-te acum", "pentru *sărbători*"], 70, BOLD_F)
card("end_l2", ["Locuri limitate · Link în bio / DM"], 46, SEMI_F, "pill", pill=(222, 184, 92, 235))

# re-render end_l2 with dark text on the gold pill
f = ImageFont.truetype(SEMI_F, 46)
img = Image.new("RGBA", (W, 200), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
t = "Locuri limitate  ·  Link în bio / DM"
tw = d.textlength(t, font=f)
x = (W - tw) / 2
d.rounded_rectangle([x - 40, 40, x + tw + 40, 140], radius=50, fill=GOLD + (255,))
d.text((x, 62), t, font=f, fill=(15, 15, 15))
img.crop(img.getbbox()).save(f"{OUT}/end_l2.png")

# thin gold divider
img = Image.new("RGBA", (420, 6), GOLD + (255,))
img.save(f"{OUT}/divider.png")

# ---------- Snow loop (90 frames = 3 s @30fps, seamless) ----------
os.makedirs(f"{OUT}/snow", exist_ok=True)
random.seed(7)
N = 90
flakes = []
for _ in range(140):
    r = random.choice([2, 2, 3, 3, 4, 5, 6, 8])
    k = 1 if r < 5 else 2  # screen heights travelled per loop
    flakes.append(dict(x=random.uniform(0, W), y=random.uniform(0, H), r=r, k=k,
                       a=random.randint(110, 230), amp=random.uniform(10, 40),
                       ph=random.uniform(0, 2 * math.pi)))
for i in range(N):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for fl in flakes:
        y = (fl["y"] + fl["k"] * H * i / N) % H
        x = fl["x"] + fl["amp"] * math.sin(2 * math.pi * i / N + fl["ph"])
        r = fl["r"]
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, fl["a"]))
    im.filter(ImageFilter.GaussianBlur(1.2)).save(f"{OUT}/snow/s_{i:03d}.png")
print("ok")
