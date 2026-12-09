"""Cinematic v2: dark moody grade, push-ins, beat-grid cuts (140 BPM), minimal text."""
import os, subprocess, sys
from PIL import Image

SRC = "/root/.claude/uploads/bcb5bace-71d4-56e0-ad37-8f54f14d4620/"
S = "/tmp/claude-0/s/617284303001/scratchpad/"
A = S + "assets2/"
TMP = S + "tmp2/"
OUT = sys.argv[1]
ONLY = sys.argv[2] if len(sys.argv) > 2 else ""
os.makedirs(TMP, exist_ok=True); os.makedirs(OUT, exist_ok=True)
FILES = {f.split("-")[0]: SRC + f for f in os.listdir(SRC)}
LOWRES = {"04db1dc9", "08e9ab4d", "6888b12c", "c9377911", "cb40953b", "ce9dd9c1", "fba5bc23", "fd47ed27"}
W, H, FPS = 1080, 1920, 30
B = 60 / 140 * 2          # one cut unit = 2 beats @140 BPM ≈ 0.857 s
OUTRO = 4 * B

GRADE = ("eq=contrast=1.14:brightness=-0.035:saturation=0.74:gamma=0.96,"
         "colorbalance=rs=-0.04:bs=0.05:rm=0.02:gm=-0.02:rh=0.05:gh=0.01:bh=-0.04,"
         "curves=all='0/0.03 0.3/0.23 0.65/0.6 1/0.92',"
         "vignette=PI/3.8,noise=alls=3:allf=t")


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(" ".join(cmd)); print(r.stderr[-3000:]); sys.exit(1)


def segment(out, key, start, units, push=0.05):
    dur = units * B
    n = int(round(dur * FPS))
    pre = "unsharp=5:5:0.6," if key in LOWRES else ""
    vf = (f"{pre}scale={int(W*1.5)}:{int(H*1.5)}:force_original_aspect_ratio=increase:flags=lanczos,"
          f"crop={int(W*1.5)}:{int(H*1.5)},setsar=1,fps={FPS},"
          f"zoompan=z='1+{push}*in/{n}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=1:s={W}x{H}:fps={FPS},"
          f"{GRADE},format=yuv420p")
    af = f"aresample=48000,aformat=channel_layouts=stereo,afade=in:d=0.03,afade=out:st={dur-0.04:.3f}:d=0.04"
    run(["ffmpeg", "-y", "-v", "error", "-ss", f"{start}", "-t", f"{dur:.4f}", "-i", FILES[key],
         "-vf", vf, "-af", af, "-frames:v", str(n), "-c:v", "libx264", "-preset", "fast", "-crf", "15",
         "-c:a", "aac", "-b:a", "192k", "-t", f"{dur:.4f}", out])
    return dur


def outro(out, key, t):
    still = TMP + "outro.png"
    run(["ffmpeg", "-y", "-v", "error", "-ss", str(t), "-i", FILES[key], "-frames:v", "1",
         "-vf", f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},{GRADE},eq=brightness=-0.17:saturation=0.6", still])
    n = int(round(OUTRO * FPS))
    run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", still, "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
         "-filter_complex", f"[0]scale={W*2}:{H*2},zoompan=z='1+0.0006*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s={W}x{H}:fps={FPS},noise=alls=3:allf=t,format=yuv420p[v]",
         "-map", "[v]", "-map", "1:a", "-frames:v", str(n), "-t", f"{OUTRO:.4f}",
         "-c:v", "libx264", "-preset", "fast", "-crf", "15", "-c:a", "aac", "-b:a", "192k", out])


def build(name, segs, texts, outro_src=("dba41141", 2.6)):
    if ONLY and ONLY not in name:
        return
    parts, marks, t = [], [], 0.0
    for i, s in enumerate(segs):
        p = f"{TMP}{name}_{i:02d}.mp4"
        marks.append(t)
        t += segment(p, *s)
        parts.append(p)
    content_end = t
    p = f"{TMP}{name}_outro.mp4"; outro(p, *outro_src); parts.append(p)
    total = content_end + OUTRO
    marks.append(content_end)

    ins = sum((["-i", p] for p in parts), [])
    n = len(parts)
    fc = "".join(f"[{i}:v]setsar=1,settb=1/30000,setpts=PTS-STARTPTS[v{i}];[{i}:a]asetpts=PTS-STARTPTS[a{i}];" for i in range(n))
    fc += "".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v][a]"
    cat = f"{TMP}{name}_cat.mp4"
    run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", fc, "-map", "[v]", "-map", "[a]", "-r", str(FPS),
         "-c:v", "libx264", "-preset", "fast", "-crf", "13", "-c:a", "aac", "-b:a", "192k", cat])

    e = content_end
    texts = [(png, marks[a] + da, (marks[b] + db) if b is not None else None, y) for png, a, da, b, db, y in texts]
    texts += [("logo", e + 0.25, total, 760), ("line", e + 0.7, total, 935),
              ("cta", e + 0.9, total, 1040), ("loc", e + 1.2, total, 1170)]
    inputs = ["-i", cat]
    fcs, cur = [], "0:v"
    for j, (png, t0, t1, yc) in enumerate(texts):
        t1 = total if t1 is None else t1
        inputs += ["-loop", "1", "-framerate", str(FPS), "-t", f"{total:.3f}", "-i", A + png + ".png"]
        h = Image.open(A + png + ".png").height
        fo = f",fade=out:st={t1-0.25:.3f}:d=0.25:alpha=1" if t1 < total - 0.01 else ""
        fcs.append(f"[{j+1}]format=rgba,fade=in:st={t0:.3f}:d=0.35:alpha=1{fo}[t{j}]")
        y = f"{yc - h//2}+28*max(0\\,1-(t-{t0:.3f})/0.45)"
        fcs.append(f"[{cur}][t{j}]overlay=(W-w)/2:'{y}':enable='between(t,{t0:.3f},{t1:.3f})'[c{j}]")
        cur = f"c{j}"
    fcs.append(f"[{cur}]fade=in:st=0:d=0.25,fade=out:st={total-0.45:.3f}:d=0.45,format=yuv420p[v]")
    fcs.append(f"[0:a]loudnorm=I=-18:TP=-1.5:LRA=11,aresample=48000,afade=out:st={total-0.5:.3f}:d=0.5[a]")
    out = f"{OUT}/{name}.mp4"
    run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fcs), "-map", "[v]", "-map", "[a]",
         "-t", f"{total:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-maxrate", "14M", "-bufsize", "28M",
         "-profile:v", "high", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
         "-movflags", "+faststart", out])
    print(name, f"{total:.1f}s ->", out)


# texts: (png, start_seg, offset, end_seg|None, offset, y_center)
# Reel 1 — "Sărbătorile încep cu o freză nouă" → "Arată ELITE."
build("ELITE_Cinematic1_Sarbatorile_incep", [
    ("efebfdd1", 0.8, 2), ("4649c97a", 1.0, 2), ("086f8a7c", 0.3, 2), ("9921ee2a", 0.0, 2),
    ("20bfbf46", 0.5, 2), ("fba5bc23", 2.0, 1), ("a3f5ccd2", 1.0, 2), ("dba41141", 0.3, 3), ("236dcffc", 2.0, 2, 0.08)],
    [("logo", 0, 0.15, 1, 0.0, 860), ("loc", 0, 0.5, 1, 0.0, 1010),
     ("r1_a", 1, 0.1, 3, 0.0, 700),
     ("r1_b", 7, 0.1, 9, 0.0, 640)])

# Reel 2 — "Crăciunul nu așteaptă." → "Locuri limitate."
build("ELITE_Cinematic2_Craciunul_nu_asteapta", [
    ("fd47ed27", 0.2, 2), ("08e9ab4d", 0.5, 2), ("fba5bc23", 2.0, 2), ("cb40953b", 1.0, 2), ("04db1dc9", 1.5, 2),
    ("6888b12c", 1.0, 2), ("c9377911", 1.5, 2), ("ce9dd9c1", 0.0, 1), ("fd47ed27", 4.8, 3)],
    [("logo", 0, 0.15, 1, 0.0, 860), ("loc", 0, 0.5, 1, 0.0, 1010),
     ("r2_a", 1, 0.1, 3, 0.0, 640),
     ("r2_b", 8, 0.1, 9, 0.0, 640)],
    outro_src=("fd47ed27", 7.0))

# Reel 3 — "Noul an." → "Noul tău look."
build("ELITE_Cinematic3_Noul_an_noul_look", [
    ("9921ee2a", 0.2, 2), ("efebfdd1", 2.5, 2), ("4649c97a", 3.0, 2), ("086f8a7c", 1.5, 1), ("cb40953b", 3.5, 1),
    ("04db1dc9", 3.0, 1), ("9921ee2a", 2.0, 1), ("20bfbf46", 2.5, 2), ("a3f5ccd2", 2.5, 2), ("dba41141", 1.0, 3)],
    [("logo", 0, 0.15, 1, 0.0, 860), ("loc", 0, 0.5, 1, 0.0, 1010),
     ("r3_a", 1, 0.1, 2, 0.0, 700),
     ("r3_b", 2, 0.05, 3, 0.0, 700),
     ("r1_b", 9, 0.2, 10, 0.0, 640)])
