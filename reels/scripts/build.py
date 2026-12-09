"""Build the three ELITE Barbershop holiday reels (1080x1920, 30fps)."""
import os, subprocess, sys
from PIL import Image

SRC = "/root/.claude/uploads/bcb5bace-71d4-56e0-ad37-8f54f14d4620/"
S = "/tmp/claude-0/s/617284303001/scratchpad/"
A = S + "assets/"
TMP = S + "tmp/"
OUT = sys.argv[1]
os.makedirs(TMP, exist_ok=True)
os.makedirs(OUT, exist_ok=True)
FILES = {f.split("-")[0]: SRC + f for f in os.listdir(SRC)}
W, H, FPS = 1080, 1920, 30
END_DUR = 3.2


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        print(" ".join(cmd)); print(r.stderr[-3000:]); sys.exit(1)


def segment(out, key, start, dur, zoom=1.0, flash=False):
    vf = [
        f"scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos",
        f"crop={W}:{H}",
    ]
    if zoom != 1.0:
        vf += [f"scale={int(W*zoom)//2*2}:{int(H*zoom)//2*2}:flags=lanczos", f"crop={W}:{H}"]
    if key not in ("086f8a7c", "20bfbf46", "236dcffc", "4649c97a", "9921ee2a", "a3f5ccd2", "dba41141", "efebfdd1"):
        vf.append("unsharp=5:5:0.7")  # low-res phone exports
    vf += ["eq=contrast=1.07:saturation=1.12:brightness=0.01", "vignette=PI/5", f"fps={FPS}", "format=yuv420p"]
    if flash:
        vf.append("fade=in:st=0:d=0.35:color=white")
    af = f"aresample=48000,aformat=channel_layouts=stereo,afade=in:d=0.04,afade=out:st={dur-0.05}:d=0.05"
    run(["ffmpeg", "-y", "-v", "error", "-ss", str(start), "-t", str(dur), "-i", FILES[key],
         "-vf", ",".join(vf), "-af", af, "-c:v", "libx264", "-preset", "fast", "-crf", "16",
         "-c:a", "aac", "-b:a", "192k", "-t", str(dur), out])


def endcard(out):
    """Blurred, darkened still of the happy client + slow push-in; text is added in the final pass."""
    still = TMP + "end_bg.png"
    run(["ffmpeg", "-y", "-v", "error", "-ss", "1.6", "-i", FILES["dba41141"], "-frames:v", "1",
         "-vf", f"scale={W}:{H},boxblur=18:2,eq=brightness=-0.32:saturation=0.6", still])
    frames = int(END_DUR * FPS)
    run(["ffmpeg", "-y", "-v", "error", "-loop", "1", "-i", still, "-f", "lavfi", "-i",
         "anullsrc=r=48000:cl=stereo", "-filter_complex",
         f"[0]scale={W*2}:{H*2},zoompan=z='1+0.0008*on':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={frames}:s={W}x{H}:fps={FPS},"
         "vignette=PI/4,format=yuv420p[v]", "-map", "[v]", "-map", "1:a", "-t", str(END_DUR),
         "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-c:a", "aac", "-b:a", "192k", out])


def build(name, segs, texts):
    if len(sys.argv) > 2 and sys.argv[2] not in name:
        return
    parts = []
    for i, s in enumerate(segs):
        p = f"{TMP}{name}_{i:02d}.mp4"
        segment(p, *s)
        parts.append(p)
    endp = f"{TMP}{name}_end.mp4"
    endcard(endp)
    parts.append(endp)
    total = sum(s[2] for s in segs) + END_DUR
    content_end = total - END_DUR

    # concat
    lst = f"{TMP}{name}.txt"
    open(lst, "w").write("".join(f"file '{p}'\n" for p in parts))
    cat = f"{TMP}{name}_cat.mp4"
    ins = sum((["-i", p] for p in parts), [])
    n = len(parts)
    fcat = "".join(f"[{i}:v]setsar=1,settb=1/{FPS*1000},setpts=PTS-STARTPTS[v{i}];[{i}:a]asetpts=PTS-STARTPTS[a{i}];" for i in range(n))
    fcat += "".join(f"[v{i}][a{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=1[v][a]"
    run(["ffmpeg", "-y", "-v", "error", *ins, "-filter_complex", fcat, "-map", "[v]", "-map", "[a]",
         "-r", str(FPS), "-c:v", "libx264", "-preset", "fast", "-crf", "14", "-c:a", "aac", "-b:a", "192k", cat])

    # end-card text (fixed layout)
    e = content_end
    texts = texts + [
        ("end_title", e + 0.15, total, 600),
        ("divider", e + 0.45, total, 800),
        ("end_l1", e + 0.6, total, 950),
        ("end_l2", e + 1.0, total, 1140),
    ]
    inputs = ["-i", cat, "-framerate", str(FPS), "-stream_loop", "-1", "-i", A + "snow/s_%03d.png",
              "-loop", "1", "-framerate", str(FPS), "-i", A + "wm.png"]
    fc = [f"[1]format=rgba,colorchannelmixer=aa=0.55[snow]",
          "[0][snow]overlay=0:0:shortest=1[b0]",
          f"[2]format=rgba,colorchannelmixer=aa=0.85[wm]",
          f"[b0][wm]overlay=(W-w)/2:205:enable='lt(t,{content_end})'[b1]"]
    cur = "b1"
    for j, (png, t0, t1, yc) in enumerate(texts):
        idx = 3 + j
        inputs += ["-loop", "1", "-framerate", str(FPS), "-t", str(total), "-i", A + png + ".png"]
        h = Image.open(A + png + ".png").height
        fade_out = f",fade=out:st={t1-0.18:.3f}:d=0.18:alpha=1" if t1 < total - 0.01 else ""
        still = png[:-1] == "r3_list" and png != "r3_list0"
        fin = "" if still else f",fade=in:st={t0:.3f}:d=0.22:alpha=1"
        fade_out = "" if png[:-1] == "r3_list" and png != "r3_list4" else fade_out
        fc.append(f"[{idx}]format=rgba{fin}{fade_out}[t{j}]")
        y = f"{yc - h//2}" if still else f"{yc - h//2}+70*max(0\\,1-(t-{t0:.3f})/0.22)"
        fc.append(f"[{cur}][t{j}]overlay=(W-w)/2:'{y}':enable='between(t,{t0:.3f},{t1:.3f})'[c{j}]")
        cur = f"c{j}"
    fc.append(f"[{cur}]format=yuv420p,fade=out:st={total-0.4}:d=0.4[v]")
    fc.append(f"[0:a]loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000,afade=out:st={total-0.5}:d=0.5[a]")
    out = f"{OUT}/{name}.mp4"
    run(["ffmpeg", "-y", "-v", "error", *inputs, "-filter_complex", ";".join(fc),
         "-map", "[v]", "-map", "[a]", "-t", f"{total:.3f}", "-r", str(FPS),
         "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-pix_fmt", "yuv420p",
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", out])
    print(name, f"{total:.1f}s ->", out)


def timeline(segs):
    t, marks = 0, []
    for s in segs:
        marks.append(t); t += s[2]
    return marks


# ---------------- Reel 1: Transformare de sărbători ----------------
r1 = [("9921ee2a", 0.0, 2.4), ("4649c97a", 1.0, 1.6), ("086f8a7c", 0.6, 1.5, 1.12), ("efebfdd1", 1.5, 2.0),
      ("20bfbf46", 0.5, 2.0), ("a3f5ccd2", 1.0, 2.0, 1.0, True), ("dba41141", 0.3, 3.0), ("236dcffc", 1.5, 2.5, 1.3)]
m = timeline(r1)
build("ELITE_Reel1_Transformare_de_sarbatori", r1, [
    ("r1_hook", 0.1, m[1], 560),
    ("r1_proc", m[1] + 0.1, m[4], 1180),
    ("r1_fade", m[4] + 0.1, m[5], 1180),
    ("r1_reveal", m[5] + 0.15, m[6], 560),
    ("r1_smile", m[6] + 0.2, m[7], 560),
    ("r1_reveal", m[7] + 0.1, m[7] + 2.5, 560),
])

# ---------------- Reel 2: Locuri limitate ----------------
r2 = [("fd47ed27", 0.2, 2.6, 1.05), ("08e9ab4d", 0.5, 2.0), ("fba5bc23", 2.0, 2.0), ("cb40953b", 1.0, 2.0),
      ("04db1dc9", 1.0, 2.0), ("6888b12c", 1.0, 2.0), ("c9377911", 1.5, 2.0), ("fd47ed27", 4.8, 2.4, 1.0, True)]
m = timeline(r2)
build("ELITE_Reel2_Locuri_limitate_Craciun", r2, [
    ("r2_hook", 0.1, m[1], 560),
    ("r2_s1", m[1] + 0.1, m[2], 1180),
    ("r2_s2", m[2] + 0.1, m[4], 1180),
    ("r2_s3", m[4] + 0.1, m[6], 1180),
    ("r2_s4", m[6] + 0.1, m[7], 1180),
    ("r2_warn", m[7] + 0.15, m[7] + 2.4, 560),
])

# ---------------- Reel 3: Checklist de sărbători ----------------
r3 = [("efebfdd1", 0.3, 1.5), ("4649c97a", 2.5, 1.5), ("086f8a7c", 1.2, 1.5, 1.12), ("cb40953b", 3.0, 1.5),
      ("9921ee2a", 1.5, 2.0), ("20bfbf46", 2.0, 2.0, 1.0, True), ("dba41141", 0.3, 3.0), ("236dcffc", 2.0, 2.5, 1.3)]
m = timeline(r3)
build("ELITE_Reel3_Checklist_de_sarbatori", r3, [
    ("r3_title", 0.05, m[5], 440),
    ("r3_list0", 0.05, m[1], 820),
    ("r3_list1", m[1], m[2], 820),
    ("r3_list2", m[2], m[3], 820),
    ("r3_list3", m[3], m[4], 820),
    ("r3_list4", m[4], m[5], 820),
    ("r3_fix", m[5] + 0.15, m[6], 600),
    ("r3_pov", m[6] + 0.2, m[7] + 2.5, 520),
])
