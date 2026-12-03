"""Ses miksi: seslendirme + kodla üretilen efektler + Hicaz makamında alçak müzik.

Hepsi numpy ile sentezlenir (telifli ses yok). Çıktı: build/mix.wav
"""
import json
import os
import subprocess

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
B = os.path.join(HERE, "build")
SR = 48000
TL = json.load(open(os.path.join(B, "timeline.json"), encoding="utf-8"))
N = int(TL["total"] * SR)
rng = np.random.default_rng(7)

# ---------- seslendirme ----------
raw = os.path.join(B, "voice.wav")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", os.path.join(HERE, "assets", "voice_raw.mp3"),
                "-ac", "1", "-ar", str(SR), raw], check=True)
import wave
with wave.open(raw) as w:
    v = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
voice = np.zeros(N, np.float32)
o = int(TL["offset"] * SR)
voice[o:o + len(v)] = v[: N - o]

fx = np.zeros(N, np.float32)
music = np.zeros(N, np.float32)


def add(buf, t, sig, gain=1.0):
    i = int(t * SR)
    if i >= N:
        return
    j = min(N, i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def env(n, a=0.005, d=None, curve=4.0):
    t = np.arange(n) / SR
    e = np.minimum(1, t / max(a, 1e-4))
    if d:
        e *= np.exp(-t * curve / d)
    return e.astype(np.float32)


def lowpass(x, cutoff):
    # tek kutuplu basit alçak geçiren
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.zeros_like(x)
    acc = 0.0
    for k in range(len(x)):
        acc = (1 - a) * x[k] + a * acc
        y[k] = acc
    return y


def lp_fast(x, cutoff):
    # FFT ile alçak geçiren (uzun sinyaller için)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / np.sqrt(1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)


def bp_fast(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= (1 / np.sqrt(1 + (f / hi) ** 4)) * (1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4))
    return np.fft.irfft(X, len(x)).astype(np.float32)


# ---------- efekt sentezleri ----------
def knock(pitch=180, dur=0.35):
    """Ahşaba vurma: rezonanslı kısa darbe ("tık")."""
    n = int(dur * SR)
    t = np.arange(n) / SR
    body = (np.sin(2 * np.pi * pitch * t) + 0.5 * np.sin(2 * np.pi * pitch * 2.3 * t) + 0.25 * np.sin(2 * np.pi * pitch * 4.1 * t))
    click = rng.standard_normal(n) * np.exp(-t * 300)
    s = body * np.exp(-t * 28) + bp_fast(click.astype(np.float32), 800, 4000) * 0.6
    return (s / np.max(np.abs(s))).astype(np.float32)


def boom(f0=55, dur=2.2):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 * (1 + 1.5 * np.exp(-t * 12))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2)
    s += lp_fast(rng.standard_normal(n).astype(np.float32), 200) * np.exp(-t * 6) * 0.8
    return (s / np.max(np.abs(s))).astype(np.float32)


def drum(f0=90, dur=0.8):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = f0 * (1 + 0.8 * np.exp(-t * 30))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 7)
    s += bp_fast(rng.standard_normal(n).astype(np.float32), 150, 1500) * np.exp(-t * 25) * 0.5
    return (s / np.max(np.abs(s))).astype(np.float32)


def whoosh(dur=0.6, lo=300, hi=3000):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = bp_fast(rng.standard_normal(n).astype(np.float32), lo, hi)
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    s *= e
    return (s / np.max(np.abs(s))).astype(np.float32)


def metal(f0=420, dur=1.4):
    n = int(dur * SR)
    t = np.arange(n) / SR
    partials = [1, 2.76, 5.4, 8.93]
    s = sum(np.sin(2 * np.pi * f0 * p * t) * np.exp(-t * (3 + p)) / (1 + i) for i, p in enumerate(partials))
    s += rng.standard_normal(n) * np.exp(-t * 80) * 0.5
    return (s / np.max(np.abs(s))).astype(np.float32)


def bell(f0=330, dur=3.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = sum(np.sin(2 * np.pi * f0 * p * t) * np.exp(-t * d) * a for p, d, a in [(1, 1.2, 1), (2.0, 1.8, .5), (2.4, 2.5, .4), (3.0, 3, .25), (4.2, 4, .2)])
    return (s / np.max(np.abs(s))).astype(np.float32)


def camel_groan(dur=1.3):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 95 + 40 * np.sin(np.pi * t / dur) - 25 * t
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(np.sin(k * ph) / k for k in range(1, 18))
    s = bp_fast(saw.astype(np.float32), 120, 900) * np.sin(np.pi * t / dur) ** 0.7
    s *= 1 + 0.3 * np.sin(2 * np.pi * 9 * t)
    return (s / np.max(np.abs(s))).astype(np.float32)


def steps(count, interval):
    out = np.zeros(int((count * interval + 0.3) * SR), np.float32)
    for k in range(count):
        st = bp_fast(rng.standard_normal(int(0.12 * SR)).astype(np.float32), 100, 900) * env(int(0.12 * SR), 0.002, 0.08)
        i = int(k * interval * SR)
        out[i:i + len(st)] += st * (0.8 + 0.2 * rng.random())
    return out / np.max(np.abs(out))


def paper(dur=0.7):
    n = int(dur * SR)
    s = bp_fast(rng.standard_normal(n).astype(np.float32), 1500, 7000)
    crackle = (rng.random(n) > 0.995) * rng.standard_normal(n) * 3
    s = s * (0.4 + 0.6 * np.abs(np.sin(np.arange(n) / SR * 23))) + crackle.astype(np.float32)
    s *= np.sin(np.pi * np.arange(n) / n)
    return (s / np.max(np.abs(s))).astype(np.float32)


def scratch(dur=1.6):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = bp_fast(rng.standard_normal(n).astype(np.float32), 2000, 6000) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 7 * t)))
    s *= np.sin(np.pi * t / dur)
    return (s / np.max(np.abs(s))).astype(np.float32)


def wind(dur, strength=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = lp_fast(rng.standard_normal(n).astype(np.float32), 500)
    s2 = bp_fast(rng.standard_normal(n).astype(np.float32), 600, 2500)
    gust = 0.6 + 0.4 * np.sin(2 * np.pi * 0.23 * t) * np.sin(2 * np.pi * 0.07 * t + 1)
    out = (s / np.max(np.abs(s)) + 0.35 * s2 / np.max(np.abs(s2)) * gust) * gust * strength
    return out.astype(np.float32)


def fade(sig, fi=0.3, fo=0.5):
    n = len(sig)
    e = np.ones(n, np.float32)
    a, b = int(fi * SR), int(fo * SR)
    if a:
        e[:a] = np.linspace(0, 1, a)
    if b:
        e[-b:] = np.minimum(e[-b:], np.linspace(1, 0, b))
    return sig * e


sc = {s["id"]: s for s in TL["scenes"]}
caps = TL["captions"]
cuts = TL["cuts"]

# açılış "tık"ı (dizinin imzası) + ahırda hafif rüzgâr
add(fx, 0.02, knock(170), 0.5)
add(fx, 0.0, fade(wind(sc["hook"]["e"] + 0.5, .6), 0.05, 1.0), 0.12)
add(fx, TL["stolen"] - 0.05, drum(80, 1.0), 0.4)
add(fx, cuts["hook"] - 0.1, whoosh(0.4, 300, 2000), 0.15)
add(fx, TL["heavy"], boom(40, 2.0), 0.6)
add(fx, TL["heavy"], knock(90, 0.5), 0.5)
# sahne geçişlerinde yumuşak vuş
for x in TL["scenes"][1:]:
    add(fx, x["s"] - 0.25, whoosh(0.5, 400, 2500), 0.09)
# Buhara: çan, kalabalık, deve
add(fx, sc["buhara"]["s"] + 0.05, bell(262), 0.12)
add(fx, sc["buhara"]["s"], fade(bp_fast(rng.standard_normal(int(2.4 * SR)).astype(np.float32), 200, 1200), 0.3, 0.5), 0.03)
# hancı: çaydanlık düşer, yere çarpar
add(fx, TL["drop"] + 0.42, metal(620, 1.0), 0.28)
add(fx, TL["drop"] + 0.42, knock(240, 0.25), 0.2)
# geri dönüş: uzun kabaran vuş + rüzgâr
add(fx, sc["flash"]["s"] - 0.3, whoosh(1.2, 200, 4000), 0.18)
add(fx, cuts["flash"], fade(wind(sc["flash"]["e"] - cuts["flash"], .8), 0.3, 0.4), 0.16)
# muhafızlar: adımlar
add(fx, sc["guard"]["s"] + 0.2, steps(6, 0.45), 0.18)
# fenerler söner: her biri "püf"
for t in TL["lampsOff"]:
    add(fx, t, whoosh(0.25, 800, 5000), 0.18)
# sabah: horlama + sandık yok vuruşu
for k in range(3):
    n = int(1.0 * SR); tt = np.arange(n) / SR
    snore = bp_fast(rng.standard_normal(n).astype(np.float32), 80, 400) * np.sin(np.pi * tt / 1.0) ** 2
    add(fx, sc["morning"]["s"] + 0.2 + k * 1.1, snore / np.max(np.abs(snore)), 0.07)
add(fx, TL["gone"] - 0.05, drum(70, 1.2), 0.5)
add(fx, TL["gone"] - 0.05, boom(45, 2.0), 0.3)
# çarşı: kalabalık + koşan adımlar
add(fx, sc["search"]["s"], fade(bp_fast(rng.standard_normal(int(1.8 * SR)).astype(np.float32), 200, 1500), 0.2, 0.3), 0.06)
add(fx, sc["search"]["s"], steps(8, 0.2), 0.16)
# sandık geri döndü
add(fx, sc["back"]["s"] + 0.6, drum(90, 1.0), 0.35)
add(fx, cuts["back"], bell(880, 2.0), 0.06)
# kaldıramadılar: ahşap gıcırtıları
for k in range(6):
    add(fx, sc["lift"]["s"] + 0.3 + k * 0.6, knock(120 + 15 * (k % 3), 0.25), 0.12)
add(fx, TL["koymus"], boom(48, 2.2), 0.45)
# kazınan çarpı ve tarih
add(fx, TL["xdraw"], scratch(0.4), 0.18)
add(fx, TL["xdraw"] + 0.35, scratch(0.4), 0.18)
add(fx, TL["datex"], scratch(0.8), 0.12)
add(fx, cuts["floorx"] - 0.05, boom(42, 2.6), 0.55)
add(fx, cuts["floorx"] - 0.05, drum(60, 1.2), 0.4)
# Merv yolu: kâğıt, bizim çarpımız
add(fx, sc["road"]["s"], paper(0.8), 0.18)
add(fx, TL["ourx"], drum(110, 0.6), 0.35)
add(fx, TL["ourx"] + 0.3, drum(95, 0.8), 0.4)
add(fx, TL["ourx"] + 0.3, boom(45, 2.2), 0.4)
# döngü: son saniyede ahır rüzgârı geri gelir
add(fx, TL["total"] - 1.6, fade(wind(1.6, .6), 1.2, 0.0), 0.12)

# ---------- müzik: Hicaz dronu + ud benzeri tel ----------
t = np.arange(N) / SR
D2 = 73.42
drone = (np.sin(2 * np.pi * D2 * t) + 0.6 * np.sin(2 * np.pi * D2 * 1.5 * t + 0.3) + 0.3 * np.sin(2 * np.pi * D2 * 2 * t))
drone *= 0.7 + 0.3 * np.sin(2 * np.pi * 0.1 * t)
music += (drone / 2).astype(np.float32) * 0.5


def pluck(freq, dur=1.6):
    # Karplus-Strong tel sesi
    n = int(dur * SR)
    p = int(SR / freq)
    buf = rng.uniform(-1, 1, p).astype(np.float32)
    out = np.zeros(n, np.float32)
    for k in range(n):
        out[k] = buf[k % p]
        buf[k % p] = 0.996 * 0.5 * (buf[k % p] + buf[(k + 1) % p])
    return out / np.max(np.abs(out))


# Hicaz dizisi (D'den): D Eb F# G A Bb C D
SC = [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 523.25, 587.33]
motif = [0, 1, 2, 1, 0, None, 2, 3, 4, 3, 2, 1, 0, None, 4, 5, 4, 2, 1, 0, None, None]
cache = {}
step = 0.75
k = 0
tt = 6.0
while tt < TL["total"] - 2:
    note = motif[k % len(motif)]
    if note is not None:
        f = SC[note] / 2
        if f not in cache:
            cache[f] = pluck(f, 1.8)
        add(music, tt, cache[f], 0.22)
    k += 1
    tt += step
# gerilim anlarında müziği kıs (tıklar, "biz yedincisiydik")
duck = np.ones(N, np.float32)
for a, b in [(TL["cuts"]["floorx"] - 0.2, TL["cuts"]["floorx"] + 1.5), (TL["ourx"] - 0.2, TL["ourx"] + 1.5), (TL["heavy"] - 0.3, TL["heavy"] + 0.8)]:
    i, j = int(a * SR), int(b * SR)
    duck[i:j] = 0.15
duck = lp_fast(duck, 3)
music *= duck
music = lp_fast(music, 2500)

# ---------- miks ----------
def norm(x, peak):
    return x / (np.max(np.abs(x)) + 1e-9) * peak

voice_n = norm(voice, 0.9)
mix = voice_n + fx * 0.9 + norm(music, 1.0) * 0.07
# yumuşak sınırlayıcı
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix = norm(mix, 0.95)
out = (mix * 32767).astype(np.int16)
with wave.open(os.path.join(B, "mix.wav"), "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(out.tobytes())
print("mix.wav", len(out) / SR, "sn")
