#!/usr/bin/env python3
"""Assemble a vertical Short from scene images/clips, narration and word timings.

Usage: python3 render.py            -> out/silent.mp4 (video only, audio mixed by mix.sh)
Inputs (relative to this folder):
  shots.json          shot list: id, start (sec), video (bool)
  images/<id>.jpg     still for every shot
  clips/<id>.mp4      optional AI video clip; used instead of the still when present
  audio/words.json    word timings from speech-to-text
  fonts/              caption + sign fonts
"""
import json, math, os, subprocess, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
W, H, FPS = 1080, 1920, 30
XFADE = 0.30          # crossfade length between shots (seconds)
TAIL = 0.6            # silence after the last word

def p(*a): return os.path.join(HERE, *a)

shots = json.load(open(p("shots.json")))
words = [w for w in json.load(open(p("audio/words.json")))["words"]
         if w.get("type") == "word" and not w["text"].startswith("[")]
TOTAL = words[-1]["end"] + TAIL
for i, s in enumerate(shots):
    s["end"] = shots[i + 1]["start"] if i + 1 < len(shots) else TOTAL

# ---------------------------------------------------------------- motion presets
# (zoom_from, zoom_to, pan_x_from, pan_x_to, pan_y_from, pan_y_to) ; pan in fraction of slack
MOTIONS = [
    (1.00, 1.14, 0.0, 0.0, 0.0, 0.0),     # slow push in
    (1.16, 1.02, 0.0, 0.0, 0.0, 0.0),     # pull out
    (1.12, 1.12, -0.8, 0.8, 0.0, 0.0),    # pan left -> right
    (1.12, 1.12, 0.0, 0.0, 0.8, -0.8),    # tilt down -> up (reveal sky)
    (1.05, 1.18, 0.5, -0.3, 0.6, -0.2),   # diagonal push
]

def ease(t):  # smooth in/out
    return t * t * (3 - 2 * t)

def cover(img, w=W, h=H):
    ih, iw = img.shape[:2]
    s = max(w / iw, h / ih)
    img = cv2.resize(img, (round(iw * s), round(ih * s)), interpolation=cv2.INTER_LANCZOS4)
    ih, iw = img.shape[:2]
    x, y = (iw - w) // 2, (ih - h) // 2
    return img[y:y + h, x:x + w]

def sharpen(img):
    blur = cv2.GaussianBlur(img, (0, 0), 1.2)
    return cv2.addWeighted(img, 1.45, blur, -0.45, 0)

class StillShot:
    def __init__(self, s, idx):
        src = cv2.imread(p("images", s["id"] + ".jpg"))
        self.base = sharpen(cover(src, int(W * 1.25), int(H * 1.25)))  # supersampled
        self.variants = None   # optional per-time overrides (sign numbers)
        self.m = MOTIONS[s.get("motion", idx % len(MOTIONS))]
        self.s = s

    def frame(self, t):
        s, m = self.s, self.m
        dur = s["end"] - s["start"] + XFADE
        u = ease(min(max((t - s["start"] + XFADE / 2) / dur, 0), 1))
        z = m[0] + (m[1] - m[0]) * u
        z *= 1.0 + 0.006 * math.sin(t * 1.7)                      # breathing
        img = self.base
        if self.variants:
            for (t0, v) in self.variants:
                if t >= t0: img = v
        bh, bw = img.shape[:2]
        scale = z * W / bw
        sw, sh = bw * scale, bh * scale
        slack_x, slack_y = (sw - W) / 2, (sh - H) / 2
        px = (m[2] + (m[3] - m[2]) * u) * slack_x + 6 * math.sin(t * 0.9)
        py = (m[4] + (m[5] - m[4]) * u) * slack_y + 6 * math.cos(t * 0.7)
        tx = (W - sw) / 2 + px
        ty = (H - sh) / 2 + py
        M = np.float32([[scale, 0, tx], [0, scale, ty]])
        return cv2.warpAffine(img, M, (W, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)

class ClipShot:
    def __init__(self, s, path):
        cap = cv2.VideoCapture(path)
        self.frames = []
        while True:
            ok, f = cap.read()
            if not ok: break
            self.frames.append(f)
        self.fps = cap.get(cv2.CAP_PROP_FPS) or 24
        self.s = s
        clip_len = len(self.frames) / self.fps
        need = s["end"] - s["start"] + XFADE
        self.speed = min(1.0, clip_len / need)   # slow down if the clip is too short
        self.cache = {}

    def frame(self, t):
        local = max(0.0, t - self.s["start"] + XFADE / 2) * self.speed
        i = min(int(local * self.fps), len(self.frames) - 1)
        if i not in self.cache:
            self.cache = {i: cover(self.frames[i])}
        return self.cache[i]

# ---------------------------------------------------------------- captions
FONT = ImageFont.truetype(p("fonts/ArchivoBlack.ttf"), 96)
HIGHLIGHT = {"close", "worse.", "closed", "insane?!\"", "\"are", "braess's", "paradox.",
             "slower.", "shortcut.", "river...", "week.\"", "same"}

def caption_groups():
    groups, cur = [], []
    for w in words:
        cur.append(w)
        txt = " ".join(x["text"] for x in cur)
        last = w["text"]
        short = len(last.strip('".,!?')) <= 3 and not last[-1] in ".,!?…"
        if not short or len(txt) > 12:
            groups.append(cur); cur = []
    if cur: groups.append(cur)
    out = []
    for i, g in enumerate(groups):
        t0 = g[0]["start"]
        t1 = groups[i + 1][0]["start"] if i + 1 < len(groups) else g[-1]["end"] + 0.4
        t1 = min(t1, g[-1]["end"] + 0.5)
        text = " ".join(x["text"] for x in g)
        hl = any(x["text"].lower() in HIGHLIGHT for x in g)
        out.append((t0, t1, text, hl))
    return out

def render_caption(text, hl):
    pad = 40
    l, t, r, b = FONT.getbbox(text, stroke_width=12)
    img = Image.new("RGBA", (r - l + pad * 2, b - t + pad * 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # soft drop shadow
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).text((pad - l + 6, pad - t + 8), text, font=FONT, fill=(0, 0, 0, 160),
                            stroke_width=12, stroke_fill=(0, 0, 0, 160))
    sh = sh.filter(ImageFilter.GaussianBlur(6))
    img.alpha_composite(sh)
    fill = (255, 214, 10, 255) if hl else (255, 255, 255, 255)
    d.text((pad - l, pad - t), text, font=FONT, fill=fill, stroke_width=12, stroke_fill=(0, 0, 0, 255))
    return np.array(img)

CAPS = [(t0, t1, render_caption(txt, hl)) for (t0, t1, txt, hl) in caption_groups()]

def blend_rgba(frame, rgba, cx, cy, scale=1.0):
    if scale != 1.0:
        rgba = cv2.resize(rgba, None, fx=scale, fy=scale, interpolation=cv2.INTER_LINEAR)
    h, w = rgba.shape[:2]
    x0, y0 = int(cx - w / 2), int(cy - h / 2)
    x1, y1 = x0 + w, y0 + h
    fx0, fy0, fx1, fy1 = max(x0, 0), max(y0, 0), min(x1, W), min(y1, H)
    if fx1 <= fx0 or fy1 <= fy0: return
    sub = rgba[fy0 - y0:fy1 - y0, fx0 - x0:fx1 - x0]
    a = sub[..., 3:4].astype(np.float32) / 255.0
    bgr = sub[..., [2, 1, 0]].astype(np.float32)
    roi = frame[fy0:fy1, fx0:fx1].astype(np.float32)
    frame[fy0:fy1, fx0:fx1] = (bgr * a + roi * (1 - a)).astype(np.uint8)

def draw_caption(frame, t):
    for (t0, t1, spr) in CAPS:
        if t0 <= t < t1:
            k = min((t - t0) / 0.09, 1.0)
            sc = 0.78 + 0.22 * (1 - (1 - k) ** 3) + (0.04 * math.sin(k * math.pi) if k < 1 else 0)
            blend_rgba(frame, spr, W / 2, H * 0.60, sc)
            return

# ---------------------------------------------------------------- sign overlay (shot s12)
def sign_variants(shot, box):
    """box = (x0, y0, x1, y1) of the blank LED panel, as fractions of the source image."""
    font = ImageFont.truetype(p("fonts/Orbitron.ttf"), 10)
    try: font.set_variation_by_name("Black")
    except Exception: pass
    out = []
    base = shot.base
    bh, bw = base.shape[:2]
    x0, y0, x1, y1 = int(box[0] * bw), int(box[1] * bh), int(box[2] * bw), int(box[3] * bh)
    for t0, label in [(0, "75 MIN"), (44.68, "65 MIN"), (46.04, "50 MIN"), (47.04, "40 MIN")]:
        img = Image.fromarray(cv2.cvtColor(base, cv2.COLOR_BGR2RGB)).convert("RGBA")
        size = 10
        while True:
            f = font.font_variant(size=size + 4)
            l, t, r, b = f.getbbox(label)
            if r - l > (x1 - x0) * 0.86 or b - t > (y1 - y0) * 0.62: break
            size += 4; font = f
        l, t, r, b = font.getbbox(label)
        tx = x0 + ((x1 - x0) - (r - l)) / 2 - l
        ty = y0 + ((y1 - y0) - (b - t)) / 2 - t
        col = (255, 150, 20, 255) if label != "40 MIN" else (60, 255, 120, 255)
        glow = Image.new("RGBA", img.size, (0, 0, 0, 0))
        ImageDraw.Draw(glow).text((tx, ty), label, font=font, fill=col)
        glow = glow.filter(ImageFilter.GaussianBlur(10))
        img.alpha_composite(glow); img.alpha_composite(glow)
        ImageDraw.Draw(img).text((tx, ty), label, font=font, fill=col)
        out.append((t0, cv2.cvtColor(np.array(img.convert("RGB")), cv2.COLOR_RGB2BGR)))
    return out

# ---------------------------------------------------------------- main
def main():
    objs = []
    for i, s in enumerate(shots):
        clip = p("clips", s["id"] + ".mp4")
        o = ClipShot(s, clip) if os.path.exists(clip) else StillShot(s, i)
        if s["id"] == "s12" and isinstance(o, StillShot) and "sign_box" in s:
            o.variants = sign_variants(o, s["sign_box"])
        objs.append(o)
        print(f"{s['id']}: {'clip' if isinstance(o, ClipShot) else 'still'} "
              f"{s['start']:.2f}-{s['end']:.2f}", file=sys.stderr)

    os.makedirs(p("out"), exist_ok=True)
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
                           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
                           "-c:v", "libx264", "-preset", "medium", "-crf", "18",
                           "-pix_fmt", "yuv420p", p("out/silent.mp4")], stdin=subprocess.PIPE)
    n = int(round(TOTAL * FPS))
    for fi in range(n):
        t = fi / FPS
        idx = max(i for i, s in enumerate(shots) if s["start"] <= t) if t >= shots[0]["start"] else 0
        frame = objs[idx].frame(t)
        # crossfade into the next shot around the boundary
        if idx + 1 < len(shots):
            b = shots[idx + 1]["start"]
            if t > b - XFADE / 2:
                a = (t - (b - XFADE / 2)) / XFADE
                nxt = objs[idx + 1].frame(t)
                frame = cv2.addWeighted(nxt, a, frame, 1 - a, 0)
        if idx > 0:
            b = shots[idx]["start"]
            if t < b + XFADE / 2:
                a = (t - (b - XFADE / 2)) / XFADE
                prev = objs[idx - 1].frame(t)
                frame = cv2.addWeighted(frame, a, prev, 1 - a, 0)
        frame = frame.copy()
        draw_caption(frame, t)
        ff.stdin.write(frame.tobytes())
        if fi % 150 == 0: print(f"frame {fi}/{n}", file=sys.stderr)
    ff.stdin.close(); ff.wait()
    print("done", p("out/silent.mp4"))

if __name__ == "__main__":
    main()
