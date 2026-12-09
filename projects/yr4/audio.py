"""Procedural score + SFX + VO mix for the YR4 video.

Everything here is synthesized with numpy (no samples, no licences to clear).
Output: build/mix_raw.wav (48 kHz stereo float), then loudness-normalised
by ffmpeg in two passes to build/mix.wav (-14 LUFS integrated, -1.5 dBTP).
"""
import json, subprocess, math, os
import numpy as np

SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
TL = json.load(open(os.path.join(HERE, "timeline.json")))
T = {s["id"]: s for s in TL}
DUR = TL[-1]["end"]
N = int(math.ceil(DUR * SR))
rng = np.random.default_rng(2032)


from timewarp import from_ref

def g(sid, off):            # reference-take scene time -> global seconds in current take
    return T[sid]["vo_start"] + from_ref(sid, off)


def keyframes(pts, n=N):
    """Piecewise-linear curve from [(sec, value), ...]."""
    xs, ys = zip(*pts)
    return np.interp(np.arange(n) / SR, xs, ys).astype(np.float32)


def place(buf, sig, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= buf.shape[1]:
        return
    if sig.ndim == 1:
        l = math.cos((pan + 1) * math.pi / 4); r = math.sin((pan + 1) * math.pi / 4)
        sig = np.stack([sig * l * 1.414, sig * r * 1.414])
    j = min(buf.shape[1], i + sig.shape[1])
    buf[:, i:j] += gain * sig[:, : j - i]


def fft_filter(x, lo=None, hi=None):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    m = np.ones_like(f)
    if lo: m *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: m *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * m, len(x)).astype(np.float32)


def env_ad(n, a, d):
    t = np.arange(n) / SR
    return np.where(t < a, t / max(a, 1e-4), np.exp(-(t - a) / d)).astype(np.float32)


# ---------------------------------------------------------------- music
def midi(m): return 440 * 2 ** ((m - 69) / 12)

CHORDS = [[50, 57, 62, 65, 69],   # Dm
          [46, 53, 58, 62, 65],   # Bb
          [53, 57, 60, 65, 69],   # F
          [48, 55, 60, 64, 67]]   # C
CH_LEN = 6.0                      # seconds per chord
BPM = 90

def pad_layer():
    out = np.zeros((2, N), np.float32)
    for k in range(int(DUR // CH_LEN) + 1):
        notes = CHORDS[k % 4]
        a, b = k * CH_LEN - 0.8, (k + 1) * CH_LEN + 0.8
        i0, i1 = max(0, int(a * SR)), min(N, int(b * SR))
        if i1 <= i0: continue
        t = np.arange(i0, i1) / SR
        w = (np.clip((t - a) / 1.6, 0, 1) * np.clip((b - t) / 1.6, 0, 1)).astype(np.float32)
        for n_i, m in enumerate(notes):
            f = midi(m)
            for side, det in ((0, -0.12), (1, 0.12)):
                s = np.zeros(len(t), np.float32)
                for h in range(1, 5):
                    s += np.sin(2 * np.pi * f * h * (1 + det / 100) * t + n_i + h) / h ** 1.6
                out[side, i0:i1] += s * w * 0.06
    t = np.arange(N) / SR
    lfo = (0.85 + 0.15 * np.sin(2 * np.pi * t / 9.0)).astype(np.float32)
    return out * lfo


def pulse_layer():
    t = np.arange(N) / SR
    step = 60 / BPM / 2           # eighth notes
    out = np.zeros(N, np.float32)
    note = np.zeros(N, np.float32)
    k = (t // CH_LEN).astype(int) % 4
    root = np.array([midi(CHORDS[i][0] - 12) for i in range(4)], np.float32)[k]
    tt = t % step
    e = np.exp(-tt / 0.09)
    phase = 2 * np.pi * np.cumsum(root) / SR
    out = (np.sin(phase) + 0.35 * np.sin(2 * phase) + 0.15 * np.sin(3 * phase)) * e
    return out.astype(np.float32) * 0.22


def sub_layer():
    t = np.arange(N) / SR
    k = (t // CH_LEN).astype(int) % 4
    root = np.array([midi(CHORDS[i][0] - 24) for i in range(4)], np.float32)[k]
    phase = 2 * np.pi * np.cumsum(root) / SR
    return (np.sin(phase) * 0.18).astype(np.float32)


def shimmer_layer():
    """Sparse high bell arpeggio for the curious/reveal moments."""
    out = np.zeros(N, np.float32)
    step = 60 / BPM
    n_bell = int(0.9 * SR)
    tb = np.arange(n_bell) / SR
    for i in range(int(DUR / step)):
        at = i * step
        ch = CHORDS[int(at // CH_LEN) % 4]
        m = ch[[2, 3, 4, 3][i % 4]] + 12
        f = midi(m)
        b = (np.sin(2 * np.pi * f * tb) + 0.3 * np.sin(2 * np.pi * f * 2.76 * tb)) * np.exp(-tb / 0.35)
        j = int(at * SR)
        out[j:j + n_bell] += b[: max(0, min(n_bell, N - j))] * 0.05
    return out


# intensity curves (0..1) keyed to scene boundaries
S = lambda sid: T[sid]["start"]
E = lambda sid: T[sid]["end"]
pad_k = keyframes([(0, 0), (3, 0.55), (S("S03"), 0.7), (S("S06"), 0.75), (S("S06") + 4, 0.45),
                   (S("S07"), 0.7), (E("S07") - 0.4, 1.0), (E("S07"), 0.0), (S("S08") + 2.5, 0.0),
                   (S("S08") + 6, 0.6), (S("S10"), 0.7), (S("S11"), 0.75), (S("S12"), 0.5),
                   (S("S12") + 2.5, 0.08), (g("S12", 17.5), 0.12), (g("S12", 20.0), 0.9),
                   (S("S13"), 0.8), (S("S14"), 0.6), (DUR - 4, 0.45), (DUR, 0)])
pulse_k = keyframes([(0, 0), (S("S03"), 0), (S("S03") + 2, 0.6), (S("S05"), 0.8), (S("S06"), 0.8),
                     (S("S06") + 2, 0.0), (S("S07"), 0.0), (S("S07") + 4, 0.8), (E("S07"), 1.0),
                     (E("S07") + 0.01, 0), (S("S10"), 0), (S("S10") + 3, 0.5), (E("S11"), 0.6),
                     (S("S12"), 0), (g("S12", 20.0), 0), (g("S12", 21.5), 0.5), (E("S13"), 0.3),
                     (S("S14") + 2, 0), (DUR, 0)])
sub_k = keyframes([(0, 0), (S("S03"), 0.3), (S("S06"), 0.6), (S("S07"), 0.6), (E("S07"), 1.0),
                   (E("S07") + 0.01, 0), (S("S09"), 0.4), (S("S12"), 0.0), (g("S12", 20.0), 0.0),
                   (g("S12", 21), 0.6), (S("S14"), 0.3), (DUR, 0)])
shim_k = keyframes([(0, 0.5), (S("S03"), 0.3), (S("S04"), 0), (S("S13"), 0), (S("S13") + 2, 0.6),
                    (DUR - 3, 0.5), (DUR, 0)])


def music():
    pad = pad_layer() * pad_k
    mono = pulse_layer() * pulse_k + sub_layer() * sub_k + shimmer_layer() * shim_k
    return pad + np.stack([mono, mono])


# ---------------------------------------------------------------- sfx
def whoosh(dur=1.6, f0=300, f1=3000):
    n = int(dur * SR)
    x = rng.standard_normal(n).astype(np.float32)
    # time-varying one-pole lowpass (python loop, short signal)
    t = np.arange(n) / n
    fc = f0 * (f1 / f0) ** np.sin(np.pi * t)
    a = np.exp(-2 * np.pi * fc / SR)
    y = np.empty(n, np.float32); s = 0.0
    for i in range(n):
        s = a[i] * s + (1 - a[i]) * x[i]; y[i] = s
    e = np.sin(np.pi * t) ** 2
    return y * e / (np.abs(y).max() + 1e-9)


def boom():
    n = int(4.0 * SR); t = np.arange(n) / SR
    f = 30 + 70 * np.exp(-t / 0.25)
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 1.1)
    crack = fft_filter(rng.standard_normal(n).astype(np.float32), hi=900) * np.exp(-t / 0.35)
    crack /= np.abs(crack).max()
    s = body + 0.6 * crack
    return (s / np.abs(s).max()).astype(np.float32)


def tick():
    n = int(0.03 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 1900 * t) * np.exp(-t / 0.006)).astype(np.float32)


def bell(freqs, dur=2.5, decay=0.8):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / (decay / (1 + i * 0.4))) / (1 + i)
            for i, f in enumerate(freqs))
    s *= np.clip(t / 0.005, 0, 1)
    return (s / np.abs(s).max()).astype(np.float32)


def low_tone():
    n = int(3.0 * SR); t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * 73.4 * t) + 0.4 * np.sin(2 * np.pi * 110 * t)) * np.sin(np.pi * t / 3.0) ** 2
    return (s / np.abs(s).max()).astype(np.float32)


def click():
    n = int(0.012 * SR)
    x = fft_filter(rng.standard_normal(n).astype(np.float32), lo=2500)
    return x * np.exp(-np.arange(n) / SR / 0.002) / (np.abs(x).max() + 1e-9)


def sfx():
    b = np.zeros((2, N), np.float32)
    place(b, whoosh(1.8, 200, 2600), g("S01", 4.3) - 0.9, 0.35, pan=-0.3)
    for i in range(8):                                   # chart points appearing
        place(b, tick(), g("S04", 1.2 + i * 0.75), 0.18, pan=-0.5 + i * 0.12)
    place(b, bell([midi(81), midi(88), midi(93)], 2.0, 0.6), g("S04", 7.76), 0.22)
    place(b, low_tone(), g("S05", 9.4) - 0.3, 0.30)
    place(b, boom(), g("S08", -0.35), 0.75)  # lands with the impact flash
    for k, off in enumerate([5.0, 7.2, 9.1, 10.6, 12.3, 13.4, 14.8]):
        place(b, whoosh(0.7, 900, 5000), g("S10", off), 0.10, pan=(-0.6 + 0.2 * k))
    for i in range(14):
        place(b, click(), g("S11", 4.0 + i * 0.85), 0.16, pan=-0.4 + 0.06 * i)
    lock = bell([1500], 0.15, 0.05)
    place(b, lock, g("S12", 13.6), 0.15); place(b, lock, g("S12", 13.78), 0.15)
    place(b, bell([midi(74), midi(81), midi(86), midi(90)], 4.0, 1.4), g("S12", 20.0), 0.30)
    return b


# ---------------------------------------------------------------- vo
def load_mp3(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "1",
                          "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


def vo_track():
    v = np.zeros(N, np.float32)
    for s in TL:
        x = load_mp3(os.path.join(HERE, "audio", "vo", s["id"] + ".mp3"))
        i = int(s["vo_start"] * SR); j = min(N, i + len(x))
        v[i:j] += x[: j - i]
    return v


def duck_curve(v, depth_db=9.0):
    hop = 480
    m = len(v) // hop
    rms = np.sqrt((v[: m * hop].reshape(m, hop) ** 2).mean(1) + 1e-12)
    active = (20 * np.log10(rms) > -45).astype(np.float32)
    # hold + smooth: attack ~80 ms, release ~400 ms
    out = np.zeros(m, np.float32); s = 0.0
    for i in range(m):
        tgt = active[i]
        c = 0.12 if tgt > s else 0.025
        s += (tgt - s) * c; out[i] = s
    gain = 10 ** (-depth_db * out / 20)
    return np.interp(np.arange(len(v)), np.arange(m) * hop, gain).astype(np.float32)


def main():
    os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
    v = vo_track()
    mus = music() * duck_curve(v)
    fx = sfx()
    mix = 0.85 * mus + fx + np.stack([v, v])
    mix /= max(1.0, np.abs(mix).max() / 0.95)
    raw = os.path.join(HERE, "build", "mix_raw.wav")
    pcm = (mix.T * 32767).astype(np.int16)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2",
                    "-i", "-", raw], input=pcm.tobytes(), check=True)
    # stems for QA / later remixing
    for name, sig in (("music", 0.85 * mus), ("sfx", fx)):
        p = (np.clip(sig, -1, 1).T * 32767).astype(np.int16)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2",
                        "-i", "-", os.path.join(HERE, "build", f"stem_{name}.wav")],
                       input=p.tobytes(), check=True)
    print("wrote", raw, f"{N / SR:.2f}s")


if __name__ == "__main__":
    main()
