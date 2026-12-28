#!/usr/bin/env python3
"""Cuts the raw recordings (fetch-long-spring.mjs) into single sounds and lays them in one small file.

    python3 games/long-spring/tools/sounds/build.py <raw folder> <public/long-spring/sounds folder>

Writes ride.mp3 there, and src/sound-cues.ts with where each sound starts and how long it is.
Needs ffmpeg, numpy, scipy. The file opens with a click: the game finds it and counts from there, because every
browser adds a slightly different silence before an mp3.
"""
import json, os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt, find_peaks

SR = 44100
RAW, OUT = sys.argv[1], sys.argv[2]
HERE = os.path.dirname(os.path.abspath(__file__))

def load(n):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", f"{RAW}/{n}.mp3", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True)
    return np.frombuffer(r.stdout, np.float32).astype(np.float64)
RAWS = {f[:-4]: load(f[:-4]) for f in sorted(os.listdir(RAW)) if f.endswith(".mp3")}

def filt(x, lo=None, hi=None):
    if lo: x = sosfiltfilt(butter(2, lo, "highpass", fs=SR, output="sos"), x)
    if hi: x = sosfiltfilt(butter(2, hi, "lowpass", fs=SR, output="sos"), x)
    return x
def env(x, ms=5):
    h = int(SR * ms / 1000)
    return np.sqrt(np.convolve(x ** 2, np.ones(h) / h, "same") + 1e-14)
def cut(n, a, b, fin=0.004, fout=0.05, lo=45, hi=None):
    x = filt(RAWS[n], lo, hi)[int(a * SR):int(b * SR)].copy()
    i, o = max(1, int(fin * SR)), max(1, int(min(fout, (b - a) / 2) * SR))
    x[:i] *= np.linspace(0, 1, i)
    x[-o:] *= np.cos(np.linspace(0, np.pi / 2, o)) ** 2
    return x
def level(x, rms=0.2):
    """as loud as the others: by its loudest 50 ms, and never over the top"""
    x = x * (rms / env(x, 50).max())
    p = abs(x).max()
    return np.tanh(x / 0.9) * 0.9 if p > 0.9 else x
def hits(n, count, dur, a=0, b=1e9, lo=45, hi=None, pre=0.012, gap=0.09, rms=0.2):
    """the cleanest single blows of a recording: loud, with quiet before them"""
    x = filt(RAWS[n], lo, hi)
    e = env(x)[::44]
    pk, _ = find_peaks(e, distance=int(gap * 1000), prominence=np.percentile(e, 99) * 0.3)
    best = []
    for p in pk:
        t = p * 44 / SR
        if t < max(a, 0.09) or t > min(b, len(x) / SR - dur): continue
        before = e[max(0, p - 80):max(1, p - 25)].mean()
        after = e[min(len(e) - 1, p + int(dur * 700)):p + int(dur * 1000)].mean() if dur < 0.25 else 0
        best.append((e[p] / (before + after + 0.02 * e.max()), t))
    out = []
    for s, t in sorted(best, reverse=True)[:count]:
        # from where the blow begins, not from where it is loudest
        i = int(t * SR); w = env(x, 3); th = w[i] * 0.12; j = i
        while j > i - int(0.05 * SR) and w[j] > th: j -= 1
        out.append(level(cut(n, max(0, j / SR - 0.004), j / SR + dur, fout=dur * 0.6, lo=lo, hi=hi), rms))
    return out
def loud(n, dur, a=0, b=1e9):
    """where the loudest stretch of this length starts"""
    c = np.cumsum(RAWS[n] ** 2); d = int(dur * SR); s = c[d:] - c[:-d]
    i0, i1 = int(a * SR), min(len(s), int(b * SR))
    return (i0 + np.argmax(s[i0:i1])) / SR
def loop(x, fade=0.35):
    """its end runs over into its own beginning"""
    f = int(fade * SR); k = np.linspace(0, np.pi / 2, f)
    y = x[:-f].copy(); y[:f] = y[:f] * np.sin(k) + x[-f:] * np.cos(k)
    return y
def dense(x, floor=0.12, keep=0.14):
    """pulls the long holes out of a voice"""
    e = env(x, 40); on = e > e.max() * floor; k = int(keep * SR)
    on = np.convolve(on, np.ones(k), "same") > 0
    idx = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0])); parts = []
    for a, b in zip(idx[::2], idx[1::2]):
        s = x[a:b].copy(); f = min(400, len(s) // 2); s[:f] *= np.linspace(0, 1, f); s[-f:] *= np.linspace(1, 0, f); parts.append(s)
    return np.concatenate(parts)
def mix(*xs):
    n = max(len(x) for x in xs); y = np.zeros(n)
    for x in xs: y[:len(x)] += x
    return y
def later(x, s): return np.r_[np.zeros(int(s * SR)), x]
def even(x, sec=0.5):
    """one voice should not shout and whisper by turns"""
    e = env(x, sec * 1000); return x / (e + e.max() * 0.25)

C = {}
def add(name, xs): C[name] = xs if isinstance(xs, list) else [xs]

# the hooves
turf = hits("hoof-1", 7, 0.15, a=0.5, b=9.3, lo=50, rms=0.2)
add("turf", turf)
add("snow", hits("snow-1", 6, 0.19, lo=80, hi=5200, gap=0.4, rms=0.17))
add("wood", hits("hoof-3", 6, 0.14, a=5, b=28, lo=60, rms=0.2))
add("ice", hits("hoof-4", 5, 0.1, a=6, b=12, lo=500, rms=0.15))
# (the first of them is only drops)
add("water", hits("water", 7, 0.32, lo=150, gap=0.25, rms=0.15)[1:])
add("rot", [level(mix(filt(h, None, 420) * 1.6, 0.5 * level(cut("gurgle-2", loud("gurgle-2", 0.13, s, s + 3), loud("gurgle-2", 0.13, s, s + 3) + 0.13, 0.01, 0.07, lo=180, hi=1800))), 0.18) for h, s in zip(turf, (5, 10, 15, 20, 25))])
gr = loud("grass", 0.3)
add("grass", [level(cut("grass", t, t + 0.34, 0.09, 0.2, lo=900), 0.09) for t in (gr, 4.2, 10.3, 13.4)])
sk = [loud("ice-skate", 0.5, a, a + 3) for a in (17, 25, 30, 46)]
add("scrape", [level(cut("ice-skate", t, t + 0.5, 0.05, 0.3, lo=700), 0.11) for t in sk])

# his voice, three ways: far off, nearer, at her neck
br = RAWS["breath"]; b0 = loud("breath", 6, 1, 40)
far = mix(level(even(filt(br[int(b0 * SR):int((b0 + 6) * SR)], 90, 2600)), 0.13), level(cut("gurgle-1", 0.5, 6.5, 0.1, 0.1, lo=80), 0.12))
mid = mix(level(even(cut("gurgle-1", 23.2, 28.9, 0.05, 0.05, lo=80)), 0.17), level(filt(br[int(b0 * SR):int((b0 + 5.7) * SR)], 90, 3000), 0.06))
g2 = dense(filt(RAWS["gurgle-2"][int(4 * SR):int(31 * SR)], 80))
near = mix(level(even(g2[:int(5.7 * SR)]), 0.2), level(even(cut("gurgle-1", 15.7, 21.4, 0.05, 0.05, lo=80)), 0.12))
add("voice", [level(loop(v), 0.2) for v in (far, mid, near)])
r = loud("gurgle-2", 0.85, 22, 50); r2 = loud("gurgle-2", 0.85, 0, 21)
add("roar", [level(cut("gurgle-2", t, t + 0.9, 0.03, 0.35, lo=70), 0.26) for t in (r, r2)])
add("choke", level(cut("gurgle-3", 0, 0.88, 0.02, 0.25, lo=70), 0.2))
add("eat", [level(cut("gurgle-2", t, t + 0.4, 0.02, 0.15, lo=120), 0.18) for t in (loud("gurgle-2", 0.4, 31, 34), loud("gurgle-2", 0.4, 36, 39))])

# the bow
add("shot", [level(cut("bow-shot-1", 0.0, 0.42, 0.001, 0.2, lo=60), 0.2), level(cut("bow-shot-2", 0.05, 0.4, 0.002, 0.15, lo=60), 0.17)])
add("draw", level(cut("bow-draw", 0.0, 1.1, 0.02, 0.5, lo=120), 0.13))
add("fly", level(cut("arrow-fly", 0.03, 0.5, 0.004, 0.25, lo=200), 0.1))
add("thud", hits("arrow-hit", 3, 0.3, lo=60, gap=0.5, rms=0.2))

# wood, roots, stone
wc = RAWS["wood-crack"]
add("crack", [level(cut("wood-crack", 0.02, 0.6, 0.002, 0.3), 0.24), level(cut("wood-crack", 0.96, 1.56, 0.002, 0.3), 0.24)])
add("knock", hits("hoof-3", 3, 0.2, a=5, b=28, lo=45, hi=1600, rms=0.24))
add("creak", [level(cut("root-creak-2", a, b, 0.02, 0.12, lo=80), 0.19) for a, b in ((0.98, 1.35), (2.2, 2.66), (3.38, 3.95), (4.38, 4.8))])
c1 = [loud("root-creak-1", 0.9, a, a + 9) for a in (2, 22)]
add("groan", [level(cut("root-creak-1", t, t + 0.95, 0.03, 0.3, lo=60), 0.2) for t in c1])
add("stone", [level(cut("stone-hit", 0.03, 0.85, 0.001, 0.35, lo=80), 0.2)])
add("drag", level(cut("stone-drag", 0.0, 0.75, 0.01, 0.25, lo=50), 0.2))

# ice and water
add("icebreak", [level(mix(h, 0.8 * level(cut("ice-skid", 0.0, 0.75, 0.001, 0.45, lo=200))), 0.2) for h in hits("ice-crack", 3, 0.28, lo=500, gap=0.3)])
w0 = loud("water", 1.0, 15, 22); w1 = loud("water", 0.9, 4, 9)
add("splash", [level(cut("water", w, w + 1.0, 0.01, 0.5, lo=90), 0.24) for w in (w0, w1)])

# harps and glitter
add("harpup", level(cut("harp-up", 0.85, 5.2, 0.02, 2.0, lo=60), 0.17))
add("harpdown", level(cut("harp-down", 18.75, 21.6, 0.01, 1.4, lo=60), 0.17))
add("glitter", [level(cut("glitter", 0.1, 3.4, 0.02, 1.4, lo=400), 0.09), level(cut("glitter", 13.75, 16.6, 0.02, 1.2, lo=400), 0.09)])

# one file: a click, half a second, then sound after sound
parts = [np.zeros(int(0.1 * SR)), np.r_[0.95 * np.ones(12), -0.95 * np.ones(12)], np.zeros(int(0.5 * SR) - 24)]
pos = 0.5; cues = {}
for n, xs in C.items():
    cues[n] = []
    for x in xs:
        cues[n].append([round(pos, 4), round(len(x) / SR, 4)])
        g = np.zeros(int(0.06 * SR)); parts += [x, g]; pos += (len(x) + len(g)) / SR
y = np.clip(np.concatenate(parts), -1, 1).astype(np.float32)
os.makedirs(OUT, exist_ok=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-b:a", "96k", f"{OUT}/ride.mp3"], input=y.tobytes(), check=True)
np.save("/tmp/ride.npy", y)
with open(os.path.join(HERE, "../../src/sound-cues.ts"), "w") as f:
    f.write("/** made by tools/sounds/build.py: for each sound its takes, each [start, length] in seconds after the click */\nexport const CUES = {\n")
    for n, v in cues.items(): f.write(f"  {n}: {json.dumps(v)},\n")
    f.write("} as const satisfies Record<string, readonly (readonly [number, number])[]>;\n")
print(f"{pos:.1f} s, {sum(map(len, cues.values()))} takes, {os.path.getsize(OUT + '/ride.mp3') // 1024} kB")
