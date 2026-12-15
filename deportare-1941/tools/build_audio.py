#!/usr/bin/env python3
"""Build the full soundtrack: place voice lines on the timeline, pitch-shift child voices,
compute lip-sync envelopes + caption word timings, mix SFX/ambience/music. Outputs:
build/mix.wav, build/lines.json, build/env.json"""
import json, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'data'))
import words_raw as WR

SR = 48000
TL = json.load(open(os.path.join(ROOT, 'data/timeline.json')))
DUR = TL['duration']
N = int(DUR * SR)
B = os.path.join(ROOT, 'build')
os.makedirs(os.path.join(B, 'wav'), exist_ok=True)

def dec(src, dst, af=None):
    if not os.path.exists(dst) or os.path.getmtime(dst) < os.path.getmtime(src):
        cmd = ['ffmpeg', '-v', 'error', '-y', '-i', src]
        if af: cmd += ['-af', af]
        cmd += ['-ar', str(SR), '-ac', '1', dst]
        subprocess.check_call(cmd)
    x, sr = sf.read(dst, dtype='float32')
    assert sr == SR
    return x if x.ndim == 1 else x.mean(1)

def stereo(path):
    x, sr = sf.read(path, dtype='float32')
    if x.ndim == 1: x = np.stack([x, x], 1)
    return x

# ---------------- voices ----------------
raw_words = {}
for lst in [WR.ILEANA, WR.MAMA, WR.VASILICA, WR.OFITER, WR.ACTIVIST, WR.TATA_TEST, WR.BATRANA, WR.TATA]:
    for lid, words in lst: raw_words[lid] = words

voice_src = {}
for k, sp in TL['speakers'].items():
    src = os.path.join(ROOT, 'audio/voices', sp['file'])
    af = None
    if abs(sp['pitch'] - 1) > 1e-3:
        af = f"rubberband=pitch={sp['pitch']}:tempo=1:formant=shifted"
    voice_src[k] = dec(src, os.path.join(B, 'wav', f"v_{sp['name']}.wav"), af)
voice_src['T1'] = dec(os.path.join(ROOT, 'audio/voices/test_tata.mp3'), os.path.join(B, 'wav', 'v_tata_test.wav'))

def ir(rt60, pre=0.01, seed=1, bright=0.5):
    r = np.random.default_rng(seed)
    n = int(SR * rt60 * 1.2)
    t = np.arange(n) / SR
    h = r.standard_normal(n) * np.exp(-6.9 * t / rt60)
    sos = butter(2, 2500 + 5000 * bright, 'low', fs=SR, output='sos'); h = sosfilt(sos, h)
    h = np.concatenate([np.zeros(int(pre * SR)), h]); h /= np.sqrt((h ** 2).sum())
    return h.astype(np.float32)
IR_ROOM = ir(0.45, 0.004, 1, 0.3)
IR_YARD = ir(0.9, 0.03, 2, 0.4)
IR_STATION = ir(1.6, 0.04, 3, 0.5)
IR_WAGON = ir(0.35, 0.003, 4, 0.2)

def space_for(t):
    if t < 50.6: return IR_ROOM, 0.22
    if t < 62: return IR_YARD, 0.18
    if t < 84.5: return IR_STATION, 0.25
    if t < 92: return IR_WAGON, 0.2
    return None, 0

dry = {}   # per speaker name -> mono track (for envelopes)
vox = np.zeros((N, 2), np.float32)
lines_out = []
order = sorted(TL['lines'].items(), key=lambda kv: kv[1])
for lid, t0 in order:
    k = lid[0]; sp = TL['speakers'][k]; name = sp['name']
    words = raw_words[lid]
    src = voice_src['T1'] if lid == 'T1' else voice_src[k]
    s0, s1 = words[0][1], words[-1][2]
    a = max(0, s0 - 0.06); b = min(len(src) / SR, s1 + 0.22)
    seg = src[int(a * SR):int(b * SR)].copy()
    fade = int(0.012 * SR); seg[:fade] *= np.linspace(0, 1, fade); seg[-fade * 4:] *= np.linspace(1, 0, fade * 4)
    # loudness normalise each line (rms of voiced part)
    rms = np.sqrt(np.mean(seg[np.abs(seg) > 0.01] ** 2) + 1e-9)
    target = {'ileana': 0.085, 'batrana': 0.085}.get(name, 0.095)
    if lid in ('I9', 'M3', 'O1', 'O3', 'O4'): target = 0.11
    seg *= target / rms
    start = t0 - (s0 - a)
    i0 = int(start * SR)
    seg = seg[:max(0, N - i0)]
    narr = lid in TL['narration']
    if name not in dry: dry[name] = np.zeros(N, np.float32)
    if not narr: dry[name][i0:i0 + len(seg)] += seg
    out = seg
    if not narr:
        h, wet = space_for(t0)
        if h is not None:
            w = fftconvolve(seg, h)[:len(seg) + int(0.8 * SR)] * wet
            out = np.zeros(len(w), np.float32); out[:len(seg)] += seg; out += w
    out = out[:max(0, N - i0)]
    vox[i0:i0 + len(out), 0] += out; vox[i0:i0 + len(out), 1] += out
    shift = t0 - s0
    lines_out.append({
        'id': lid, 'spk': name, 'narr': narr, 't0': round(t0, 3), 't1': round(s1 + shift, 3),
        'words': [{'w': w, 's': round(s + shift, 3), 'e': round(e + shift, 3)} for w, s, e in words],
        **({'cap': TL['captions'][lid]} if lid in TL['captions'] else {}),
    })

# lip-sync envelopes, 60 Hz
FPSE = 60
env = {}
for name, x in dry.items():
    hop = SR // FPSE
    sos = butter(2, [200, 3500], 'band', fs=SR, output='sos')
    y = sosfilt(sos, x)
    n = len(y) // hop
    rms = np.sqrt((y[:n * hop].reshape(n, hop) ** 2).mean(1))
    nz = rms[rms > 1e-4]
    if len(nz) == 0: continue
    ref = np.percentile(nz, 90)
    e = np.clip(rms / ref, 0, 1.2)
    e = np.where(e < 0.08, 0, e)
    # attack/release smoothing
    sm = np.zeros_like(e); v = 0
    for i, q in enumerate(e):
        v = v + (q - v) * (0.65 if q > v else 0.35); sm[i] = v
    env[name] = [round(float(q), 3) for q in sm]
json.dump({'fps': FPSE, 'env': env}, open(os.path.join(B, 'env.json'), 'w'))
json.dump(lines_out, open(os.path.join(B, 'lines.json'), 'w'), ensure_ascii=False, indent=0)

# ---------------- SFX / ambience ----------------
mix = np.zeros((N, 2), np.float32)
def place(name, t, src_a=0, src_b=None, gain=1.0, fin=0.05, fout=0.3, pan=0.0, lp=None, hp=None, rate=1.0):
    p = os.path.join(B, 'wav', name + '.wav')
    if not os.path.exists(p): print('missing', name); return
    x = stereo(p)
    if rate != 1.0:
        idx = np.arange(0, len(x) - 1, rate); x = np.stack([np.interp(idx, np.arange(len(x)), x[:, c]) for c in range(2)], 1).astype(np.float32)
    b = len(x) if src_b is None else int(src_b * SR)
    x = x[int(src_a * SR):b].copy()
    if lp: x = sosfilt(butter(2, lp, 'low', fs=SR, output='sos'), x, axis=0)
    if hp: x = sosfilt(butter(2, hp, 'high', fs=SR, output='sos'), x, axis=0)
    fi, fo = int(fin * SR), int(fout * SR)
    if fi: x[:fi] *= np.linspace(0, 1, fi)[:, None]
    if fo: x[-fo:] *= np.linspace(1, 0, fo)[:, None]
    x *= gain
    if pan: x[:, 0] *= (1 - max(0, pan)); x[:, 1] *= (1 + min(0, pan))
    i0 = int(t * SR)
    if i0 < 0: x = x[-i0:]; i0 = 0
    x = x[:max(0, N - i0)]
    mix[i0:i0 + len(x)] += x

def synth(n_sec, f):
    t = np.arange(int(n_sec * SR)) / SR
    return f(t).astype(np.float32)

def add(x, t, gain=1.0):
    if x.ndim == 1: x = np.stack([x, x], 1)
    i0 = int(t * SR); x = x[:max(0, N - i0)] * gain
    mix[i0:i0 + len(x)] += x

rng = np.random.default_rng(7)
# clock ticking in the room 3.8–13
tick = np.zeros(int(0.06 * SR), np.float32)
tt = np.arange(len(tick)) / SR
tick += (rng.standard_normal(len(tick)) * np.exp(-tt * 180)).astype(np.float32)
tick = sosfilt(butter(2, [1800, 6000], 'band', fs=SR, output='sos'), tick).astype(np.float32)
for i, t in enumerate(np.arange(4.0, 13.2, 0.5)):
    add(tick * (0.5 if i % 2 else 0.35) * min(1, (t - 3.9) * 1.2), t, 0.25)

# night ambience: crickets + dogs + truck approaching
place('crickets', 0.0, 0, 13.5, gain=1.6, fin=0.5, fout=1.5)
place('crickets', 4.0, 0, 13.0, gain=0.6, fin=1.0, fout=2.0, lp=2500)      # muffled inside
place('dogs', 7.6, 0, 13.0, gain=0.45, fin=1.0, fout=2.5, lp=3000, pan=0.3)
place('truck', 8.6, 3.0, 22.0, gain=1.6, fin=3.0, fout=2.5, lp=1800)        # engine approaching, muffled through walls
# knocks: first series (4 bangs) at 13.3, second series under the pause in T1
place('knocks', 13.3 - 2.67, 2.55, 4.3, gain=1.25, fin=0.01, fout=0.2)
place('knocks', 21.75 - 7.59, 7.45, 8.95, gain=1.0, fin=0.01, fout=0.2)
# low tension drone 13–38.6
def drone(t):
    sw = np.clip(t / 3, 0, 1) * np.clip((25.6 - t) / 3, 0, 1)
    x = 0.5 * np.sin(2 * np.pi * 49 * t) + 0.3 * np.sin(2 * np.pi * 73.5 * t + np.sin(t * 0.7)) + 0.15 * np.sin(2 * np.pi * 98.3 * t)
    return x * sw * (0.7 + 0.3 * np.sin(t * 0.9))
d = synth(25.6, drone)
add(d, 13.0, 0.045)
# match strike ~19.1 and door creak ~24.0: use generated files if present, else synthesize
if os.path.exists(os.path.join(B, 'wav', 'match.wav')): place('match', 18.91, 0.0, 2.6, gain=3.0, fin=0.0, fout=0.8)
else:
    n = int(0.9 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * (np.exp(-t * 30) * 0.8 + np.exp(-((t - 0.12) ** 2) / 0.002) * 0.6 + 0.08 * np.exp(-t * 3))
    s = sosfilt(butter(2, [1500, 9000], 'band', fs=SR, output='sos'), s).astype(np.float32)
    add(s, 19.05, 0.35)
if os.path.exists(os.path.join(B, 'wav', 'creak.wav')): place('creak', 23.75, 0.3, 3.4, gain=4.0, fin=0.1, fout=0.6)
else:
    n = int(1.6 * SR); t = np.arange(n) / SR
    f = 190 + 120 * np.sin(t * 2.4) + 40 * np.sin(t * 17)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sign(np.sin(ph)) * (0.5 + 0.5 * rng.random(n) ** 3) * np.clip(t * 8, 0, 1) * np.clip((1.6 - t) * 3, 0, 1)
    s = sosfilt(butter(2, [300, 3000], 'band', fs=SR, output='sos'), s).astype(np.float32)
    add(s, 23.95, 0.07)
# outside the door: crickets/dogs louder when door is open (24–50)
place('crickets', 24.2, 13.5, 29.9, gain=0.9, fin=0.6, fout=1.0)
place('crickets', 39.0, 0.0, 12.0, gain=0.7, fin=1.0, fout=1.0)
place('dogs', 24.4, 13.0, 20.0, gain=0.35, fin=0.5, fout=1.0, pan=-0.3)
place('truck', 24.3, 12.0, 25.0, gain=0.9, fin=1.0, fout=1.0, lp=1500)
place('truck', 37.0, 10.0, 24.0, gain=0.7, fin=1.0, fout=1.0, lp=1500)
# yard: truck idling loud, dogs, crowd
place('truck', 50.6, 6.0, 18.0, gain=2.4, fin=0.5, fout=0.5)
place('dogs', 50.6, 0.0, 9.0, gain=0.7, fin=0.3, fout=1.0, pan=0.4)
place('crickets', 50.6, 0.0, 12.0, gain=1.0, fin=0.3, fout=1.0)
if os.path.exists(os.path.join(B, 'wav', 'crowd.wav')):
    place('crowd', 50.6, 2.0, 10.4, gain=0.9, fin=0.6, fout=1.2)
    place('crowd', 62.0, 4.0, 25.0, gain=0.8, fin=1.2, fout=1.5)
    place('crowd', 77.0, 15.0, 24.5, gain=1.0, fin=0.5, fout=1.5)
# truck ride
place('truck', 58.6, 9.0, 13.0, gain=2.8, fin=0.4, fout=0.6, lp=2500)
# station: locomotive steam, whistle
place('locomotive', 62.0, 0.0, 22.5, gain=1.0, fin=1.0, fout=1.5)
# wagon door slam & train interior
place('wagon_door', 84.6 - 3.0, 2.3, 5.0, gain=1.0, fin=0.02, fout=0.6)
place('train_inside', 85.2, 0.0, 7.2, gain=0.5, fin=0.6, fout=1.2, lp=3000)
# siberia wind
place('wind', 91.6, 0.0, 9.0, gain=2.4, fin=0.8, fout=1.5)
# music: soft intro, return at packing montage to the end
place('music', 0.0, 0.0, 12.5, gain=0.55, fin=0.2, fout=2.5)
place('music', 38.6, 120.0 - (DUR - 38.6) - 1.2, 120.0, gain=0.9, fin=2.0, fout=3.0)

# duck ambience+music under voice
venv = np.abs(vox[:, 0])
hop = 480
nh = len(venv) // hop
ve = venv[:nh * hop].reshape(nh, hop).max(1)
ve = np.convolve(ve, np.ones(30) / 30, 'same')
duck = 1 - 0.45 * np.clip(ve / 0.05, 0, 1)
duck = np.repeat(duck, hop)
duck = np.concatenate([duck, np.ones(N - len(duck))])[:N]
final = mix * duck[:, None] + vox
peak = np.abs(final).max()
print('peak before limit', peak)
final = np.tanh(final / 0.9) * 0.9 if peak > 0.9 else final
final *= 0.95 / max(0.95, np.abs(final).max())
sf.write(os.path.join(B, 'mix.wav'), final, SR, subtype='PCM_16')
print('lines', len(lines_out), 'env speakers', list(env.keys()))
