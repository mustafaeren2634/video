"""Code-rendered visuals for 'What If Asteroid 2024 YR4 Had Hit the Moon?'.

Usage: python3 render.py <first_frame> <last_frame_exclusive> <out.mp4>
       python3 render.py --still <seconds> <out.png>
Every scene is drawn with pycairo at 1920x1080, 30 fps. Times inside a scene
are seconds relative to the start of that scene's narration clip.
"""
import cairo, math, json, random, sys, subprocess
import numpy as np
from cues import CUES
from timewarp import to_ref

W, H, FPS = 1920, 1080, 30
TL = json.load(open("timeline.json"))
TOTAL = TL[-1]["end"]
FONT = "Inter"

# ---------- palette ----------
INK = (0.93, 0.95, 1.0)
DIM = (0.62, 0.68, 0.80)
ACC = (1.0, 0.62, 0.22)      # asteroid / cloud orange
ACC2 = (0.36, 0.78, 1.0)     # cyan highlights
RED = (1.0, 0.36, 0.33)
GRN = (0.45, 0.88, 0.55)

# ---------- helpers ----------
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def ramp(t, a, b): return clamp((t - a) / (b - a)) if b != a else float(t >= a)
def ease(x): x = clamp(x); return x * x * (3 - 2 * x)
def eio(t, a, b): return ease(ramp(t, a, b))
def lerp(a, b, k): return a + (b - a) * k
def fade(t, a, b, fi=0.4, fo=0.4):
    """1 inside [a,b] with fades of fi/fo seconds."""
    return eio(t, a, a + fi) * (1 - eio(t, b - fo, b))

def rgba(ctx, c, a=1.0): ctx.set_source_rgba(c[0], c[1], c[2], a)

def text(ctx, s, x, y, size=40, color=INK, alpha=1.0, align="l", bold=False, spacing=0):
    if alpha <= 0.002: return 0
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL,
                         cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(size)
    if spacing:
        s = (" " * 0).join(s)
    ext = ctx.text_extents(s)
    w = ext.x_advance
    if align == "c": x -= w / 2
    elif align == "r": x -= w
    rgba(ctx, color, alpha)
    ctx.move_to(x, y)
    ctx.show_text(s)
    return w

def text_w(ctx, s, size, bold=False):
    ctx.select_font_face(FONT, cairo.FONT_SLANT_NORMAL,
                         cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    ctx.set_font_size(size)
    return ctx.text_extents(s).x_advance

def typed(s, k):
    n = int(round(len(s) * clamp(k)))
    return s[:n]

def pill(ctx, x, y, s, size=26, color=ACC, alpha=1.0, align="l", fill_alpha=0.16):
    if alpha <= 0.002: return
    w = text_w(ctx, s, size, True) + size * 1.2
    h = size * 1.7
    if align == "c": x -= w / 2
    elif align == "r": x -= w
    r = h / 2
    ctx.new_path()
    ctx.arc(x + r, y + r, r, math.pi / 2, 3 * math.pi / 2)
    ctx.arc(x + w - r, y + r, r, -math.pi / 2, math.pi / 2)
    ctx.close_path()
    rgba(ctx, color, fill_alpha * alpha); ctx.fill_preserve()
    ctx.set_line_width(2); rgba(ctx, color, 0.9 * alpha); ctx.stroke()
    text(ctx, s, x + size * 0.6, y + h * 0.68, size, color, alpha, bold=True)

def circle(ctx, x, y, r): ctx.new_path(); ctx.arc(x, y, max(r, 0.01), 0, 2 * math.pi)

def ring(ctx, x, y, r, color, alpha, lw=3, dash=None):
    if alpha <= 0: return
    circle(ctx, x, y, r)
    ctx.set_line_width(lw)
    if dash: ctx.set_dash(dash)
    rgba(ctx, color, alpha); ctx.stroke()
    ctx.set_dash([])

def line(ctx, x1, y1, x2, y2, color, alpha, lw=2, dash=None):
    if alpha <= 0: return
    ctx.new_path(); ctx.move_to(x1, y1); ctx.line_to(x2, y2)
    ctx.set_line_width(lw)
    if dash: ctx.set_dash(dash)
    rgba(ctx, color, alpha); ctx.stroke(); ctx.set_dash([])

def arrow(ctx, x1, y1, x2, y2, color, alpha, lw=3, head=16):
    line(ctx, x1, y1, x2, y2, color, alpha, lw)
    ang = math.atan2(y2 - y1, x2 - x1)
    ctx.new_path(); ctx.move_to(x2, y2)
    ctx.line_to(x2 - head * math.cos(ang - 0.4), y2 - head * math.sin(ang - 0.4))
    ctx.line_to(x2 - head * math.cos(ang + 0.4), y2 - head * math.sin(ang + 0.4))
    ctx.close_path(); rgba(ctx, color, alpha); ctx.fill()

# ---------- deterministic assets ----------
rng = np.random.default_rng(7)
STARS = np.column_stack([rng.uniform(0, W, 900), rng.uniform(0, H, 900),
                         rng.power(3.0, 900) * 1.8 + 0.3, rng.uniform(0, 6.28, 900),
                         rng.uniform(0.3, 1.0, 900)])
CLOUD = rng.normal(0, 1, (1600, 2)) / 2.2
CLOUD_TW = rng.uniform(0, 6.28, 1600)
MOON_CRATERS = [(rng.uniform(-0.75, 0.75), rng.uniform(-0.75, 0.75), rng.uniform(0.04, 0.17))
                for _ in range(22)]
MOON_CRATERS = [c for c in MOON_CRATERS if c[0] ** 2 + c[1] ** 2 < 0.72]
MARIA = [(-0.25, -0.2, 0.32), (0.18, -0.32, 0.22), (0.05, 0.2, 0.26), (-0.4, 0.25, 0.18)]
AST_SHAPE = [1 + 0.22 * math.sin(3 * a + 1) + 0.13 * math.cos(5 * a) + 0.08 * math.sin(7 * a + 2)
             for a in np.linspace(0, 2 * math.pi, 15, endpoint=False)]
CONTINENTS = [(-0.35, -0.15, 0.35, 0.22), (0.25, 0.25, 0.25, 0.3), (0.1, -0.45, 0.3, 0.12),
              (-0.1, 0.45, 0.18, 0.12), (0.45, -0.1, 0.12, 0.25)]

def background(ctx, gt):
    g = cairo.LinearGradient(0, 0, 0, H)
    g.add_color_stop_rgb(0, 0.012, 0.02, 0.06)
    g.add_color_stop_rgb(1, 0.03, 0.045, 0.11)
    ctx.set_source(g); ctx.paint()
    drift = gt * 3.0
    for x, y, r, ph, b in STARS:
        tw = 0.75 + 0.25 * math.sin(gt * 1.3 + ph)
        xx = (x - drift * (r / 2)) % W
        ctx.new_path(); ctx.arc(xx, y, r * 0.8, 0, 6.283)
        ctx.set_source_rgba(0.85, 0.9, 1.0, b * tw * 0.85); ctx.fill()

def earth(ctx, x, y, r, alpha=1.0, night=0.35):
    if alpha <= 0: return
    ctx.push_group()
    glow = cairo.RadialGradient(x, y, r * 0.95, x, y, r * 1.35)
    glow.add_color_stop_rgba(0, 0.35, 0.65, 1, 0.45); glow.add_color_stop_rgba(1, 0.35, 0.65, 1, 0)
    ctx.set_source(glow); circle(ctx, x, y, r * 1.35); ctx.fill()
    g = cairo.RadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r)
    g.add_color_stop_rgb(0, 0.28, 0.58, 0.95); g.add_color_stop_rgb(1, 0.05, 0.2, 0.48)
    ctx.set_source(g); circle(ctx, x, y, r); ctx.fill()
    ctx.save(); circle(ctx, x, y, r); ctx.clip()
    for cx, cy, rx, ry in CONTINENTS:
        ctx.save(); ctx.translate(x + cx * r, y + cy * r); ctx.scale(rx * r, ry * r)
        circle(ctx, 0, 0, 1); ctx.restore()
        ctx.set_source_rgba(0.3, 0.62, 0.38, 0.85); ctx.fill()
    sh = cairo.LinearGradient(x - r, y, x + r, y)
    sh.add_color_stop_rgba(0, 0, 0, 0.05, 0); sh.add_color_stop_rgba(0.55, 0, 0, 0.05, 0)
    sh.add_color_stop_rgba(1, 0, 0, 0.05, 0.4 + night)
    ctx.set_source(sh); ctx.paint()
    ctx.restore()
    ctx.pop_group_to_source(); ctx.paint_with_alpha(alpha)

def moon(ctx, x, y, r, alpha=1.0, crater_glow=None):
    if alpha <= 0: return
    ctx.push_group()
    g = cairo.RadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r)
    g.add_color_stop_rgb(0, 0.86, 0.86, 0.84); g.add_color_stop_rgb(1, 0.45, 0.46, 0.48)
    ctx.set_source(g); circle(ctx, x, y, r); ctx.fill()
    ctx.save(); circle(ctx, x, y, r); ctx.clip()
    for cx, cy, cr in MARIA:
        circle(ctx, x + cx * r, y + cy * r, cr * r); ctx.set_source_rgba(0.3, 0.31, 0.34, 0.35); ctx.fill()
    for cx, cy, cr in MOON_CRATERS:
        circle(ctx, x + cx * r, y + cy * r, cr * r * 0.6); ctx.set_source_rgba(0.25, 0.25, 0.27, 0.35); ctx.fill()
        circle(ctx, x + cx * r - cr * r * 0.1, y + cy * r - cr * r * 0.1, cr * r * 0.6)
        ctx.set_line_width(max(1, r * 0.006)); ctx.set_source_rgba(1, 1, 1, 0.18); ctx.stroke()
    sh = cairo.LinearGradient(x - r, y, x + r, y)
    sh.add_color_stop_rgba(0, 0, 0, 0, 0); sh.add_color_stop_rgba(0.6, 0, 0, 0, 0.05)
    sh.add_color_stop_rgba(1, 0, 0, 0, 0.6)
    ctx.set_source(sh); ctx.paint()
    ctx.restore()
    ctx.pop_group_to_source(); ctx.paint_with_alpha(alpha)

def asteroid(ctx, x, y, r, rot=0.0, alpha=1.0, trail=0.0, trail_ang=math.pi):
    if alpha <= 0: return
    if trail > 0:
        tx, ty = x + math.cos(trail_ang) * trail, y + math.sin(trail_ang) * trail
        g = cairo.LinearGradient(x, y, tx, ty)
        g.add_color_stop_rgba(0, 1, 0.75, 0.45, 0.55 * alpha); g.add_color_stop_rgba(1, 1, 0.75, 0.45, 0)
        ctx.set_source(g); ctx.set_line_width(r * 1.2); ctx.set_line_cap(cairo.LINE_CAP_ROUND)
        ctx.new_path(); ctx.move_to(x, y); ctx.line_to(tx, ty); ctx.stroke()
        ctx.set_line_cap(cairo.LINE_CAP_BUTT)
    ctx.new_path()
    n = len(AST_SHAPE)
    for i, k in enumerate(AST_SHAPE):
        a = rot + 2 * math.pi * i / n
        px, py = x + math.cos(a) * r * k, y + math.sin(a) * r * k * 0.8
        (ctx.move_to if i == 0 else ctx.line_to)(px, py)
    ctx.close_path()
    g = cairo.RadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r * 1.3)
    g.add_color_stop_rgba(0, 0.78, 0.66, 0.55, alpha); g.add_color_stop_rgba(1, 0.28, 0.22, 0.18, alpha)
    ctx.set_source(g); ctx.fill()

def cloud(ctx, x, y, rx, ry, ang, alpha, gt, n=1600, color=ACC, dot=2.4):
    if alpha <= 0: return
    ca, sa = math.cos(ang), math.sin(ang)
    for i in range(n):
        u, v = CLOUD[i]
        px = x + (u * rx) * ca - (v * ry) * sa
        py = y + (u * rx) * sa + (v * ry) * ca
        tw = 0.6 + 0.4 * math.sin(gt * 2.0 + CLOUD_TW[i])
        ctx.new_path(); ctx.arc(px, py, dot, 0, 6.283)
        rgba(ctx, color, alpha * 0.55 * tw); ctx.fill()

def sun_glow(ctx, x, y, r, alpha):
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    g.add_color_stop_rgba(0, 1, 0.97, 0.85, alpha); g.add_color_stop_rgba(0.12, 1, 0.9, 0.6, alpha)
    g.add_color_stop_rgba(1, 1, 0.7, 0.3, 0)
    ctx.set_source(g); circle(ctx, x, y, r); ctx.fill()

def badge_hypo(ctx, a):
    pill(ctx, 60, 50, "HYPOTHETICAL SCENARIO", 22, RED, a)

def badge_illus(ctx, a, s="ILLUSTRATIVE DIAGRAM"):
    pill(ctx, 60, 50, s, 22, ACC2, a)

def footer(ctx, s, a):
    text(ctx, s, 60, H - 46, 21, DIM, 0.85 * a)

def title_block(ctx, s, y, size, a, color=INK):
    text(ctx, s, W / 2, y, size, color, a, "c", True)

# ---------- scenes ----------
def S01(ctx, t, gt, d):
    vo = d["vo_dur"]
    push = 1 + 0.06 * ramp(t, -1, vo)
    mx, my, mr = 1290, 560, 220 * push
    dim_end = 1 - 0.75 * eio(t, vo + 0.1, vo + 0.9)
    moon(ctx, mx, my, mr, 1.0 * dim_end)
    # asteroid sweep (passes over the lunar limb)
    k = ramp(t, -0.9, 8.5)
    ax = lerp(-120, 2080, k); ay = lerp(250, 300, k) + 40 * math.sin(k * 3)
    asteroid(ctx, ax, ay, 16, rot=gt * 0.8, alpha=dim_end, trail=170, trail_ang=math.pi + 0.03)
    text(ctx, "22 DECEMBER 2032", 110, 170, 40, ACC, fade(t, 0.2, vo + 0.5, 0.6, 0.6), bold=True)
    text(ctx, "a rock ~60 m wide sweeps past the Moon", 110, 220, 30, DIM, fade(t, 3.2, vo + 0.5, 0.6, 0.6))
    # Earth chance
    ea = fade(t, 7.84, vo + 0.5, 0.6, 0.6)
    earth(ctx, 330, 700, 105, ea)
    pill(ctx, 330, 850, "IMPACT CHANCE: EARTH?", 24, ACC2, ea, "c")
    ma = fade(t, 12.08, vo + 0.5, 0.6, 0.6)
    pill(ctx, mx, my + mr + 40, "IMPACT CHANCE: MOON?", 24, ACC, ma, "c")
    ring(ctx, mx, my, mr + 18, ACC, 0.7 * ma * (0.6 + 0.4 * math.sin(gt * 4)), 3)
    # three promises
    items = [("ODDS CLIMBED", 15.6), ("ONE TELESCOPE ERASED THEM", 17.4), ("WHAT WE WOULD HAVE SEEN", 19.4)]
    for i, (s, ts) in enumerate(items):
        a = fade(t, ts, vo + 0.3, 0.4, 0.5)
        pill(ctx, 110, 330 + i * 70, f"{i + 1}  {s}", 26, INK, a, fill_alpha=0.08)
    # title card
    ta = eio(t, vo + 0.2, vo + 1.0)
    title_block(ctx, "WHAT IF ASTEROID 2024 YR4", 470, 92, ta)
    title_block(ctx, "HAD HIT THE MOON?", 590, 92, ta, ACC)

def S02(ctx, t, gt, d):
    vo = d["vo_dur"]
    # date
    da = fade(t, -0.3, 4.2, 0.4, 0.5)
    title_block(ctx, "27 DECEMBER 2024", 520, 96, da)
    text(ctx, "DISCOVERY", W / 2, 590, 34, DIM, da, "c", bold=True)
    # observatory silhouette
    oa = fade(t, 3.7, 15.2, 0.5, 0.6)
    if oa > 0:
        ctx.push_group()
        ctx.new_path(); ctx.move_to(0, H)
        pts = [(0, 870), (260, 800), (520, 830), (760, 760), (980, 800), (1250, 740), (1500, 790), (1920, 760), (1920, H)]
        for p in pts: ctx.line_to(*p)
        ctx.close_path(); ctx.set_source_rgb(0.02, 0.025, 0.04); ctx.fill()
        # dome
        cx, cy = 760, 760
        ctx.new_path(); ctx.arc(cx, cy - 40, 70, math.pi, 2 * math.pi); ctx.line_to(cx + 70, cy); ctx.line_to(cx - 70, cy)
        ctx.close_path(); ctx.set_source_rgb(0.06, 0.07, 0.1); ctx.fill()
        line(ctx, cx, cy - 110, cx + 25, cy - 175, (0.4, 0.5, 0.7), 0.8, 6)
        ctx.pop_group_to_source(); ctx.paint_with_alpha(oa)
        text(ctx, "ATLAS survey telescope  ·  Chile", 120, 690, 34, INK, fade(t, 4.2, 15.2), bold=True)
    # blink comparator
    ba = fade(t, 7.5, 15.4, 0.5, 0.5)
    if ba > 0:
        x0, y0, s = 1200, 140, 560
        ctx.save(); ctx.rectangle(x0, y0, s, s); ctx.clip()
        ctx.set_source_rgba(0, 0, 0, 0.75 * ba); ctx.paint()
        r2 = np.random.default_rng(3)
        for _ in range(140):
            px, py, pr = r2.uniform(x0, x0 + s), r2.uniform(y0, y0 + s), r2.uniform(0.6, 2.6)
            circle(ctx, px, py, pr); ctx.set_source_rgba(1, 1, 1, 0.8 * ba); ctx.fill()
        step = int((t - 7.5) * 2.2)
        k = clamp(step / 12)
        dx, dy = x0 + 120 + k * 300, y0 + 380 - k * 160
        circle(ctx, dx, dy, 3.2); ctx.set_source_rgba(1, 0.85, 0.6, ba); ctx.fill()
        ring(ctx, dx, dy, 22, ACC, ba * 0.9, 2)
        ctx.restore()
        ctx.rectangle(x0, y0, s, s); ctx.set_line_width(2); rgba(ctx, DIM, 0.6 * ba); ctx.stroke()
        text(ctx, "same patch of sky, minutes apart", x0, y0 + s + 40, 24, DIM, ba)
        na = fade(t, 11.4, 15.4, 0.3, 0.5)
        text(ctx, typed("2024 YR4", ramp(t, 11.9, 13.2)), dx + 32, dy - 18, 36, ACC, na, bold=True)
    # orbit diagram
    oa2 = fade(t, 15.0, vo + 0.8, 0.6, 0.5)
    if oa2 > 0:
        sx, sy, AU = 760, 560, 190
        sun_glow(ctx, sx, sy, 90, oa2)
        ring(ctx, sx, sy, AU, ACC2, 0.55 * oa2, 2)
        # approximate orbit: a ~2.5 AU, e ~0.66 (illustrative)
        a_, e_ = 2.5 * AU, 0.66
        b_ = a_ * math.sqrt(1 - e_ * e_); c_ = a_ * e_
        prog = eio(t, 15.3, 19.5)
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(-0.25)
        ctx.new_path()
        for i in range(int(200 * prog) + 1):
            th = math.pi + 2 * math.pi * i / 200
            # Sun at the focus (origin): perihelion a(1-e) on the -x side, aphelion on +x
            px, py = c_ - a_ * math.cos(th - math.pi), b_ * math.sin(th)
            (ctx.move_to if i == 0 else ctx.line_to)(px, py)
        ctx.set_line_width(2.5); rgba(ctx, ACC, 0.85 * oa2); ctx.set_dash([10, 8]); ctx.stroke(); ctx.set_dash([])
        ctx.restore()
        ang_e = gt * 0.6
        earth(ctx, sx + AU * math.cos(ang_e), sy + AU * math.sin(ang_e), 16, oa2)
        text(ctx, "Sun", sx, sy + 120, 24, DIM, oa2, "c")
        text(ctx, "Earth's orbit", sx + AU + 20, sy - 30, 24, ACC2, oa2)
        text(ctx, "2024 YR4 (approx. orbit)", 1250, 300, 26, ACC, oa2)
        mk = fade(t, 20.6, vo + 0.8, 0.4, 0.5)
        mx, my = sx - AU * 0.97, sy + AU * 0.25
        ring(ctx, mx, my, 26 + 6 * math.sin(gt * 5), INK, mk, 3)
        pill(ctx, mx - 30, my + 40, "2032 CLOSE PASS", 24, INK, mk, "r", 0.1)
        footer(ctx, "Orbit shape approximate, for illustration", oa2)
    footer(ctx, "Discovered by the ATLAS survey, 27 Dec 2024", fade(t, 3.7, 14.8))

def cloud_scene_state(t, phase):
    """Shared geometry for the uncertainty-cloud diagram (S03/S05)."""
    ex, ey = 760, 560
    return ex, ey

def S03(ctx, t, gt, d):
    vo = d["vo_dur"]
    ex, ey, er = 700, 560, 46
    a_all = fade(t, -0.4, vo + 0.8, 0.5, 0.5)
    badge_illus(ctx, a_all)
    earth(ctx, ex, ey, er, a_all)
    text(ctx, "Earth", ex, ey + 90, 26, DIM, a_all, "c")
    # ghost positions (we don't know where it will be)
    ga = fade(t, 1.7, 8.0, 0.5, 0.6)
    for i in range(9):
        ph = i * 0.7
        px = ex + 120 + 330 * math.sin(i * 2.1 + 0.3) * 0.9
        py = ey - 40 + 130 * math.sin(i * 1.7 + 1.1) * 0.9
        flick = 0.5 + 0.5 * math.sin(gt * 3 + ph)
        asteroid(ctx, px, py, 9, gt + i, ga * flick)
        text(ctx, "?", px + 12, py - 12, 24, ACC, ga * flick, bold=True)
    # cloud size schedule
    s = 1.0 - 0.5 * eio(t, 16.64, 19.6) - 0.22 * eio(t, 20.2, 23.5)
    rx, ry = 560 * s, 190 * s
    cx = ex + 60 * s
    ca = eio(t, 7.36, 9.0) * a_all
    cloud(ctx, cx, ey + 10 * s, rx, ry, -0.14, ca, gt)
    text(ctx, "possible positions in 2032", cx + rx * 0.35, ey - ry * 0.9 - 20, 26, ACC, ca * fade(t, 8.0, vo + 0.8))
    # earth inside highlight
    ia = fade(t, 12.48, vo + 0.8, 0.4, 0.5)
    ring(ctx, ex, ey, er + 14, ACC2, ia * (0.6 + 0.4 * math.sin(gt * 4)), 3)
    # meter: share of cloud covered by Earth
    share = (er * er) / (rx * ry)
    ma = fade(t, 12.9, vo + 0.8, 0.5, 0.5)
    x0, y0, hh = 1560, 300, 420
    text(ctx, "CHANCE OF IMPACT", x0 + 40, y0 - 40, 26, DIM, ma, "c", True)
    ctx.rectangle(x0, y0, 80, hh); ctx.set_line_width(2); rgba(ctx, DIM, 0.7 * ma); ctx.stroke()
    fh = hh * clamp(share / 0.3)
    ctx.rectangle(x0 + 6, y0 + hh - fh, 68, fh); rgba(ctx, ACC, 0.85 * ma); ctx.fill()
    text(ctx, "rises", x0 + 40, y0 + hh + 46, 26, ACC, ma * eio(t, 20.2, 21), "c", True)
    up = fade(t, 24.6, vo + 0.8, 0.3, 0.5)
    arrow(ctx, x0 + 130, y0 + hh - 40, x0 + 130, y0 + 40, ACC, up, 5, 22)
    text(ctx, "odds", x0 + 150, y0 + hh / 2, 28, ACC, up, bold=True)
    # true path, unchanged and unknown at the time
    ta = fade(t, 26.2, vo + 0.8, 0.6, 0.5)
    line(ctx, ex - 420, ey + 150, ex + 700, ey + 70, INK, 0.8 * ta, 2, [6, 8])
    text(ctx, "the real path never changed", ex - 410, ey + 190, 26, INK, ta)

def S04(ctx, t, gt, d):
    vo = d["vo_dur"]
    a = fade(t, -0.4, vo + 0.8, 0.5, 0.5)
    x0, y0, w, h = 260, 220, 1100, 600
    line(ctx, x0, y0 + h, x0 + w, y0 + h, DIM, a, 2)
    line(ctx, x0, y0, x0, y0 + h, DIM, a, 2)
    ymax = 3.5
    for v in (1, 2, 3):
        yy = y0 + h - h * v / ymax
        line(ctx, x0, yy, x0 + w, yy, DIM, 0.18 * a, 1)
        text(ctx, f"{v}%", x0 - 20, yy + 9, 24, DIM, a, "r")
    text(ctx, "Dec 2024", x0, y0 + h + 44, 24, DIM, a)
    text(ctx, "Feb 18, 2025", x0 + w * 0.88, y0 + h + 44, 24, INK, a, "c", True)
    text(ctx, "EARTH IMPACT PROBABILITY (2032)", x0, y0 - 40, 28, DIM, a, bold=True)
    # illustrative rising curve to the reported 3.1% peak
    pts = [(0, 0.1), (0.25, 0.3), (0.45, 1.2), (0.6, 1.3), (0.72, 2.2), (0.8, 2.3), (0.88, 3.1)]
    prog = eio(t, 2.3, 8.2)
    ctx.new_path()
    last = None
    for i, (fx, v) in enumerate(pts):
        if fx > prog * 0.88 + 1e-6:
            if last:
                fx0, v0 = last; k = (prog * 0.88 - fx0) / (fx - fx0)
                fx, v = prog * 0.88, lerp(v0, v, clamp(k))
            else:
                break
            px, py = x0 + w * fx, y0 + h - h * v / ymax
            ctx.line_to(px, py); last = None
            break
        px, py = x0 + w * fx, y0 + h - h * v / ymax
        (ctx.move_to if i == 0 else ctx.line_to)(px, py)
        last = (fx, v)
    ctx.set_line_width(5); rgba(ctx, ACC, a); ctx.stroke()
    pk = fade(t, 7.7, vo + 0.8, 0.3, 0.5)
    px, py = x0 + w * 0.88, y0 + h - h * 3.1 / ymax
    circle(ctx, px, py, 10); rgba(ctx, ACC, pk); ctx.fill()
    ring(ctx, px, py, 18 + 10 * ramp(t, 7.7, 8.4), ACC, pk * (1 - 0.6 * ramp(t, 7.7, 8.6)), 3)
    val = 3.1 * eio(t, 7.0, 8.6)
    text(ctx, f"{val:.1f}%", 1440, 470, 150, ACC, a * eio(t, 6.6, 7.2), bold=True)
    text(ctx, "NASA estimate, Feb 18, 2025", 1450, 530, 26, INK, a * eio(t, 8.0, 8.6))
    pill(ctx, 1450, 600, "HIGHEST EVER RECORDED", 26, INK, fade(t, 9.84, vo + 0.8, 0.4, 0.5), fill_alpha=0.1)
    text(ctx, "for an object this size", 1460, 690, 26, DIM, fade(t, 10.6, vo + 0.8))
    footer(ctx, "Peak value: NASA Planetary Defense. Curve shape illustrative.", a)

def S05(ctx, t, gt, d):
    vo = d["vo_dur"]
    a_all = fade(t, -0.4, vo + 1.4, 0.4, 0.5)
    badge_illus(ctx, a_all)
    # camera: pan right to reveal the Moon
    pan = eio(t, 11.4, 14.6)
    ex, ey, er = lerp(700, 380, pan), 560, lerp(46, 40, pan)
    mx, my, mr = lerp(1500, 1290, pan), 520, lerp(14, 70, pan)
    earth(ctx, ex, ey, er, a_all)
    moon(ctx, mx, my, mr, a_all * lerp(0.5, 1, pan))
    # cloud continues from S03 end state, shrinks and slides toward the Moon
    s0 = 0.28
    s = s0 - 0.12 * eio(t, 2.4, 7.4)
    slide = eio(t, 4.4, 7.4)
    cx = lerp(ex + 60 * s0, ex + 230, slide)
    cx = lerp(cx, mx - 10, eio(t, 11.4, 14.6))
    cy = lerp(ey + 4, my, eio(t, 11.4, 14.6))
    cloud(ctx, cx, cy, 560 * s, 190 * s, -0.14, a_all, gt, n=1200)
    # chance readout
    v = lerp(2.4, 0.0, eio(t, 6.6, 10.4))
    ra = fade(t, 0.0, 11.4, 0.3, 0.5)
    text(ctx, "EARTH IMPACT CHANCE", 1480, 320, 26, DIM, ra, "c", True)
    text(ctx, f"{v:.1f}%" if v > 0.05 else "≈ 0%", 1480, 430, 110, ACC if v > 0.05 else GRN, ra, "c", True)
    pill(ctx, 1480, 470, "EARTH: RULED OUT", 28, GRN, fade(t, 9.4, 11.6, 0.3, 0.4), "c")
    ma = fade(t, 15.0, vo + 1.4, 0.3, 0.5)
    ring(ctx, mx, my, mr + 20, ACC, ma * (0.6 + 0.4 * math.sin(gt * 4)), 4)
    title_block(ctx, "THE MOON", 860, 80, ma, ACC)
    footer(ctx, "Earth impact in 2032 ruled out by late Feb 2025 (NASA, ESA)", fade(t, 8.0, 14.0))

def S06(ctx, t, gt, d):
    vo = d["vo_dur"]
    a1 = fade(t, -0.4, 6.0, 0.4, 0.5)
    moon(ctx, 1150, 560, 260, a1)
    cloud(ctx, 1150, 560, 520, 170, -0.14, a1, gt, n=1400)
    text(ctx, "≈ 4%", 260, 520, 150, ACC, a1 * eio(t, 0.3, 1.2), bold=True)
    text(ctx, "chance of a lunar impact", 270, 580, 30, INK, a1)
    text(ctx, "mid-2025 estimate", 270, 625, 26, DIM, a1)
    # too close to the Sun
    a2 = fade(t, 5.8, 14.2, 0.5, 0.5)
    if a2 > 0:
        sxp = lerp(1500, 1180, eio(t, 6.0, 10.4))
        sun_glow(ctx, sxp, 520, 520, 0.9 * a2)
        ax = lerp(700, 1050, eio(t, 6.0, 10.4))
        asteroid(ctx, ax, 520, 10, gt, a2 * (1 - eio(t, 8.8, 10.6)))
        ring(ctx, ax, 520, 26, ACC, a2 * (1 - eio(t, 8.8, 10.6)), 2)
        text(ctx, "too close to the Sun in our sky to observe", 160, 860, 34, INK, a2)
    # months with no data
    a3 = fade(t, 10.7, 14.2, 0.3, 0.4)
    months = ["JUN", "AUG", "OCT", "DEC", "JAN"]
    k = int(clamp((t - 10.8) / 3.0) * (len(months) - 0.01))
    text(ctx, f"{months[k]}  ·  no new observations", 160, 220, 40, DIM, a3, bold=True)
    # the question
    qa = fade(t, 16.9, vo + 1.6, 0.5, 0.5)
    title_block(ctx, "IF IT DOES HIT THE MOON,", 470, 84, qa)
    title_block(ctx, "WHAT HAPPENS?", 580, 84, qa, ACC)
    badge_hypo(ctx, eio(t, vo + 0.2, vo + 1.0) * (1 - eio(t, vo + 1.2, vo + 1.6)))
    footer(ctx, "Lunar impact probability ~4% (ESA, mid-2025)", a1)

def building(ctx, x, base, hgt, w, a):
    ctx.rectangle(x, base - hgt, w, hgt); ctx.set_source_rgba(0.35, 0.42, 0.55, a); ctx.fill()
    for row in range(19):
        for col in range(3):
            ctx.rectangle(x + 6 + col * (w - 12) / 3, base - hgt + 6 + row * (hgt - 8) / 20, (w - 12) / 3 - 6, (hgt - 8) / 20 - 5)
            ctx.set_source_rgba(0.85, 0.9, 1.0, 0.25 * a); ctx.fill()

def S07(ctx, t, gt, d):
    vo = d["vo_dur"]
    a = fade(t, -0.4, vo + 0.9, 0.4, 0.4)
    badge_hypo(ctx, a)
    mx, my, mr = 1500, 620, 420
    moon(ctx, mx, my, mr, a)
    k = eio(t, -0.4, vo + 0.8)
    ax, ay = lerp(820, mx - mr * 0.78, k), lerp(160, my - mr * 0.63, k)
    asteroid(ctx, ax, ay, lerp(14, 24, k), gt * 0.6, a, trail=220 * (0.4 + k), trail_ang=math.atan2(160 - ay, 820 - ax) if k > 0.01 else -2.5)
    # size comparison
    sa = fade(t, 1.4, 6.6, 0.4, 0.5)
    if sa > 0:
        base = 820
        building(ctx, 200, base, 300, 120, sa)
        ctx.save(); ctx.translate(500, base - 150); asteroid(ctx, 0, 0, 150, 0.3, sa); ctx.restore()
        line(ctx, 160, base, 160, base - 300, INK, sa, 2); line(ctx, 150, base - 300, 170, base - 300, INK, sa, 2)
        text(ctx, "≈ 60 m", 145, base - 140, 30, INK, sa, "r", True)
        text(ctx, "≈ 20-storey building", 260, base + 44, 24, DIM, sa, "c")
        text(ctx, "2024 YR4 (est.)", 520, base + 44, 24, ACC, sa, "c")
        text(ctx, "arriving at many km/s", 240, 300, 36, INK, fade(t, 3.6, 6.6))
    # energy
    ea = fade(t, 6.7, 11.8, 0.3, 0.4)
    mt = 6.0 * eio(t, 7.4, 10.4)
    text(ctx, f"≈ {mt:.1f} million", 160, 470, 96, ACC, ea, bold=True)
    text(ctx, "tons of TNT (estimated impact energy)", 170, 530, 30, INK, ea)
    # 400 x Hiroshima grid
    ga = fade(t, 11.7, 15.6, 0.3, 0.4)
    if ga > 0:
        n = int(400 * eio(t, 12.0, 14.6))
        for i in range(n):
            gx, gy = 160 + (i % 25) * 26, 300 + (i // 25) * 26
            ctx.rectangle(gx, gy, 20, 20); rgba(ctx, ACC, 0.85 * ga); ctx.fill()
        text(ctx, "≈ 400 × Hiroshima (~15 kilotons each)", 160, 760, 34, INK, ga, bold=True)
    na = fade(t, 15.4, vo + 0.9, 0.4, 0.4)
    text(ctx, "no atmosphere", 200, 470, 70, INK, na, bold=True)
    text(ctx, "nothing to slow it down or break it up", 205, 530, 30, DIM, na)
    footer(ctx, "Size & energy: published estimates (ESA; Wiegert et al. 2025)", a)

def S08(ctx, t, gt, d):
    vo = d["vo_dur"]
    a = fade(t, -0.5, vo + 1.2, 0.05, 0.5)
    badge_hypo(ctx, a)
    zoom = eio(t, 0.3, 3.0)
    # start: the S07 framing; end: close view of the new crater on the surface
    mx, my, mr = lerp(1500, 960, zoom), lerp(620, 2280, zoom), lerp(420, 1900, zoom)
    ix, iy = lerp(1500 - 420 * 0.78, 960, zoom), lerp(620 - 420 * 0.63, 700, zoom)
    moon(ctx, mx, my, mr, a)
    cr = 120 * eio(t, 0.0, 2.6)
    sq = 0.42 + 0.58 * zoom
    if cr > 1:
        ctx.save(); circle(ctx, mx, my, mr); ctx.clip()
        ctx.translate(ix, iy); ctx.scale(1, sq)
        ra = eio(t, 9.0, 10.5)
        for i in range(30):
            ang = i * 2 * math.pi / 30 + 0.2 * math.sin(i)
            L = cr * (1.4 + 2.2 * ((i * 37) % 7) / 7) * ra
            line(ctx, cr * math.cos(ang), cr * math.sin(ang), (cr + L) * math.cos(ang), (cr + L) * math.sin(ang), (1, 1, 0.95), 0.4 * ra * a, 6)
        g = cairo.RadialGradient(-cr * 0.3, -cr * 0.3, cr * 0.1, 0, 0, cr)
        g.add_color_stop_rgba(0, 0.42, 0.42, 0.44, a); g.add_color_stop_rgba(1, 0.2, 0.2, 0.22, a)
        ctx.set_source(g); circle(ctx, 0, 0, cr); ctx.fill()
        ring(ctx, 0, 0, cr, (0.97, 0.97, 0.94), 0.9 * a, 8)
        ctx.restore()
        ec = ramp(t, 0.0, 3.4)
        if 0 < ec < 1:
            for i in range(180):
                ang = -math.pi / 2 + (i / 180 - 0.5) * 2.6
                rr = cr + 420 * ec * (0.35 + 0.65 * ((i * 53) % 11) / 11)
                px, py = ix + rr * math.cos(ang), iy + rr * math.sin(ang) * 0.8
                circle(ctx, px, py, 2.6); ctx.set_source_rgba(0.92, 0.88, 0.8, (1 - ec) * a); ctx.fill()
    sb = fade(t, 1.6, 8.4, 0.4, 0.5)
    line(ctx, 960 - 120, 900, 960 + 120, 900, INK, sb, 4)
    line(ctx, 840, 888, 840, 912, INK, sb, 3); line(ctx, 1080, 888, 1080, 912, INK, sb, 3)
    text(ctx, "≈ 1 km crater", 960, 955, 34, INK, sb, "c", True)
    fl = math.exp(-max(0.0, t + 0.35) * 5) if t > -0.35 else 0
    if fl > 0.01:
        g = cairo.RadialGradient(ix, iy, 0, ix, iy, 900)
        g.add_color_stop_rgba(0, 1, 1, 0.95, fl); g.add_color_stop_rgba(1, 1, 0.9, 0.7, 0)
        ctx.set_source(g); ctx.paint()
    ia = fade(t, 4.1, 9.0, 0.4, 0.5)
    if ia > 0:
        x0, y0, s = 1420, 120, 400
        ctx.rectangle(x0, y0, s, s); ctx.set_source_rgba(0, 0, 0.02, 0.88 * ia); ctx.fill()
        ctx.rectangle(x0, y0, s, s); ctx.set_line_width(2); rgba(ctx, DIM, 0.7 * ia); ctx.stroke()
        moon(ctx, x0 + s / 2, y0 + s / 2, 130, ia)
        f2 = math.exp(-max(0.0, t - 8.3) * 6) if t > 8.3 else 0
        circle(ctx, x0 + s / 2 - 40, y0 + s / 2 - 30, 3 + 18 * f2); ctx.set_source_rgba(1, 1, 0.9, ia * (0.25 + f2)); ctx.fill()
        text(ctx, "seen from Earth (telescope)", x0, y0 + s + 36, 24, DIM, ia)
    na = fade(t, 9.0, vo + 1.2, 0.4, 0.5)
    text(ctx, "the Moon's newest bright crater", 960, 200, 44, INK, na, "c", True)

def S09(ctx, t, gt, d):
    vo = d["vo_dur"]
    a = fade(t, -0.4, vo + 0.8, 0.4, 0.5)
    badge_hypo(ctx, a)
    mx, my, mr = 640, 640, 230
    moon(ctx, mx, my, mr, a)
    base = math.atan2(-0.8, 0.6)
    ix, iy = mx + mr * math.cos(base), my + mr * math.sin(base)
    ga = fade(t, 2.7, vo + 0.8, 0.4, 0.5)
    text(ctx, "weak gravity", 120, 200, 44, INK, ga, bold=True)
    text(ctx, "escape speed ≈ 2.4 km/s", 120, 250, 30, DIM, ga)
    ea_r = fade(t, 9.9, vo + 0.8)
    ring(ctx, mx, my, mr * 1.9, ACC2, 0.5 * ea_r, 2, [8, 10])
    text(ctx, "escape", mx + mr * 1.9 * 0.72, my + mr * 1.9 * 0.72, 24, ACC2, ea_r)
    split_sun = eio(t, 13.5, 16.5)
    split_earth = eio(t, 16.3, 19.0)
    P = 5.0
    for i in range(420):
        h1 = ((i * 7919) % 1000) / 1000.0
        h2 = ((i * 104729) % 1000) / 1000.0
        age = (t + h1 * P) % P
        if t - age < -0.2: continue
        fast = h2 > 0.45
        ang = base + (h1 - 0.5) * 1.1
        if fast:
            sp = 140 + 260 * h2
            dist = sp * age
            px, py = ix + math.cos(ang) * dist, iy + math.sin(ang) * dist
            if i % 7 == 0:   # toward Earth (right)
                k = split_earth * clamp(dist / 700)
                px, py = lerp(px, ix + dist * 1.1, k), lerp(py, iy + 40 + dist * 0.05, k)
            else:            # most: away into orbit around the Sun (left/up)
                k = split_sun * clamp(dist / 600)
                px, py = lerp(px, ix - dist * 0.9, k * 0.8), lerp(py, iy - dist * 0.55, k * 0.8)
            col, al = ACC, 0.85
        else:
            v0, gr = 160 * h2 + 60, 120
            r_ = v0 * age - 0.5 * gr * age * age
            if r_ < 0: continue
            px, py = ix + math.cos(ang) * r_, iy + math.sin(ang) * r_
            col, al = (0.85, 0.82, 0.75), 0.6
        if not (-50 < px < W + 50 and -50 < py < H + 50): continue
        circle(ctx, px, py, 2.4); rgba(ctx, col, al * a); ctx.fill()
    ca = fade(t, 5.2, 13.4, 0.3, 0.4)
    kg = 100 * eio(t, 6.8, 8.6)
    text(ctx, f"up to {kg:,.0f} million kg", 1080, 330, 64, ACC, ca, bold=True)
    text(ctx, "launched faster than escape speed", 1090, 385, 30, INK, ca)
    pill(ctx, 120, 330, "MOST  →  ORBIT AROUND THE SUN", 26, INK, fade(t, 13.5, vo + 0.8), fill_alpha=0.08)
    ea = fade(t, 16.3, vo + 0.8)
    earth(ctx, 1840, 560, 60, ea)
    pill(ctx, 1760, 680, "SOME  →  EARTH", 26, ACC2, ea, "r")
    text(ctx, "depends on the impact site", 1760, 760, 24, DIM, ea, "r")
    footer(ctx, "Ejecta estimates: Wiegert et al. 2025 (ApJL; arXiv:2506.11217)", a)

def S10(ctx, t, gt, d):
    vo = d["vo_dur"]
    a = fade(t, -0.4, vo + 0.8, 0.4, 0.5)
    badge_hypo(ctx, a)
    # sky gradient over horizon
    g = cairo.LinearGradient(0, 0, 0, H)
    g.add_color_stop_rgba(0, 0, 0, 0, 0); g.add_color_stop_rgba(1, 0.08, 0.12, 0.25, 0.9 * a)
    ctx.set_source(g); ctx.paint()
    # meteors
    rate = lerp(2, 40, eio(t, 4.5, 10.0))
    for i in range(int(rate * 3)):
        period = 3.0
        seed = (i * 0.618) % 1
        ph = (t + seed * period) % period
        life = 0.7
        if ph > life: continue
        k = ph / life
        sx = 200 + (i * 211) % 1500; sy = 80 + (i * 97) % 380
        L = 160 + (i * 13) % 140
        ex, ey = sx + L * 0.8 * k, sy + L * 0.6 * k
        g2 = cairo.LinearGradient(sx, sy, ex, ey)
        g2.add_color_stop_rgba(0, 1, 1, 1, 0); g2.add_color_stop_rgba(1, 1, 0.95, 0.85, 0.9 * a * (1 - k))
        ctx.set_source(g2); ctx.set_line_width(2.2); ctx.new_path(); ctx.move_to(sx, sy); ctx.line_to(ex, ey); ctx.stroke()
    # atmosphere glow layer
    aa = fade(t, 11.0, vo + 0.8, 0.5, 0.5)
    ctx.rectangle(0, 560, W, 40); ctx.set_source_rgba(0.35, 0.65, 1, 0.14 * aa); ctx.fill()
    text(ctx, "meteors burn up high in the atmosphere", 1860, 545, 28, ACC2, aa, "r")
    # ground
    ctx.new_path(); ctx.move_to(0, H)
    for x in range(0, W + 1, 40):
        ctx.line_to(x, 930 + 30 * math.sin(x * 0.004) + 14 * math.sin(x * 0.017))
    ctx.line_to(W, H); ctx.close_path(); ctx.set_source_rgba(0.01, 0.012, 0.02, a); ctx.fill()
    text(ctx, "DAYS AFTER IMPACT", 120, 190, 36, DIM, fade(t, -0.2, 4.2), bold=True)
    # rate bar (log scale)
    ra = fade(t, 4.3, 11.2, 0.4, 0.5)
    x0, y0 = 120, 260
    text(ctx, "meteor rate vs. normal", x0, y0 - 10, 28, INK, ra)
    for j, (lab, v) in enumerate([("normal", 0), ("10×", 1), ("100×", 2), ("1000×", 3)]):
        xx = x0 + j * 180
        text(ctx, lab, xx, y0 + 90, 26, DIM, ra)
        line(ctx, xx, y0 + 30, xx, y0 + 55, DIM, ra, 2)
    ctx.rectangle(x0 + 180, y0 + 10, 540 * eio(t, 6.7, 8.4), 22); rgba(ctx, ACC, 0.85 * ra); ctx.fill()
    text(ctx, "for a few days", x0, y0 + 150, 32, ACC, fade(t, 9.4, 11.2), bold=True)
    sa = fade(t, 14.9, vo + 0.8, 0.4, 0.5)
    pill(ctx, W / 2, 980, "ON THE GROUND: SAFE", 30, GRN, sa, "c")
    footer(ctx, "Meteor-rate estimate: Wiegert et al. 2025", a * 0.8)

def S11(ctx, t, gt, d):
    vo = d["vo_dur"]
    a = fade(t, -0.4, vo + 0.8, 0.4, 0.5)
    badge_hypo(ctx, a)
    ex, ey, er = 620, 560, 170
    earth(ctx, ex, ey, er, a)
    # satellites in orbit
    for i in range(26):
        rr = er + 40 + (i * 37) % 160
        ang = gt * (0.5 + (i % 5) * 0.12) + i
        sx, sy = ex + rr * math.cos(ang), ey + rr * math.sin(ang) * 0.42
        ctx.rectangle(sx - 3, sy - 3, 6, 6); ctx.set_source_rgba(0.85, 0.9, 1, 0.9 * a); ctx.fill()
    # lingering dust ring
    la = fade(t, 16.2, vo + 0.8, 0.8, 0.5)
    ctx.save(); ctx.translate(ex, ey); ctx.scale(1, 0.42)
    ring(ctx, 0, 0, er + 260, ACC, 0.35 * la, 30)
    ctx.restore()
    text(ctx, "debris could linger for years", ex, ey + 330, 30, ACC, la, "c", True)
    # close-up satellite
    ca = fade(t, 2.8, vo + 0.8, 0.5, 0.5)
    cx, cy = 1440, 470
    ctx.rectangle(cx - 60, cy - 50, 120, 100); ctx.set_source_rgba(0.75, 0.68, 0.45, ca); ctx.fill()
    for side in (-1, 1):
        px = cx + side * 70 - (230 if side < 0 else 0)
        ctx.rectangle(px, cy - 40, 230, 80); ctx.set_source_rgba(0.12, 0.22, 0.45, ca); ctx.fill()
        for k in range(1, 6):
            line(ctx, px + k * 230 / 6, cy - 40, px + k * 230 / 6, cy + 40, (0.5, 0.65, 0.9), 0.6 * ca, 1)
    # grains + hits
    for i in range(14):
        hit_t = 4.0 + i * 0.85
        k = ramp(t, hit_t - 0.6, hit_t)
        hx, hy = cx - 280 + (i * 97) % 520, cy - 30 + (i * 53) % 60
        if 0 < k < 1:
            line(ctx, hx - 300 * (1 - k) - 40, hy - 160 * (1 - k) - 20, hx - 300 * (1 - k), hy - 160 * (1 - k), ACC, ca, 2)
        if t >= hit_t:
            sp = math.exp(-(t - hit_t) * 4)
            circle(ctx, hx, hy, 4 + 16 * sp); ctx.set_source_rgba(1, 0.95, 0.8, ca * (0.3 + sp)); ctx.fill()
            circle(ctx, hx, hy, 3); ctx.set_source_rgba(0.1, 0.1, 0.1, ca); ctx.fill()
    text(ctx, "grain smaller than a peppercorn", cx, cy + 130, 28, INK, fade(t, 3.0, 10.8), "c")
    text(ctx, "many km/s", cx, cy + 170, 28, ACC, fade(t, 5.2, 10.8), "c", True)
    na = fade(t, 10.8, vo + 0.8, 0.4, 0.5)
    text(ctx, "hundreds to thousands", cx, 760, 56, ACC, na, "c", True)
    text(ctx, "of hits across the whole satellite fleet (estimate)", cx, 810, 26, INK, na, "c")
    footer(ctx, "Satellite-impact estimate: Wiegert et al. 2025", a * 0.8)

def jwst(ctx, x, y, s, a):
    for q, r_ in [(0, 0), (1, 0), (-1, 0), (0.5, 0.87), (-0.5, 0.87), (0.5, -0.87), (-0.5, -0.87),
                  (1.5, 0.87), (-1.5, 0.87), (1.5, -0.87), (-1.5, -0.87), (0, 1.73), (0, -1.73)][:13]:
        hx, hy = x + q * s * 1.05, y + r_ * s * 1.05
        ctx.new_path()
        for k in range(6):
            ang = math.pi / 6 + k * math.pi / 3
            (ctx.move_to if k == 0 else ctx.line_to)(hx + s * 0.6 * math.cos(ang), hy + s * 0.6 * math.sin(ang))
        ctx.close_path(); ctx.set_source_rgba(0.95, 0.75, 0.3, a); ctx.fill()

def S12(ctx, t, gt, d):
    vo = d["vo_dur"]
    a0 = fade(t, -0.4, 2.4, 0.4, 0.5)
    title_block(ctx, "FEBRUARY 2026", 560, 110, a0)
    a1 = fade(t, 2.3, 14.5, 0.5, 0.5)
    if a1 > 0:
        jwst(ctx, 420, 520, 60, a1)
        text(ctx, "James Webb Space Telescope", 420, 760, 34, INK, a1, "c", True)
        for j, (lab, ts) in enumerate([("FEB 18", 6.7), ("FEB 26", 7.7)]):
            pill(ctx, 760 + j * 230, 300, lab, 30, ACC2, fade(t, ts, 14.5, 0.3, 0.5))
        text(ctx, "two looks, eight days apart", 770, 400, 30, DIM, fade(t, 8.0, 14.5))
        # faint dot + crosshair lock
        ca = fade(t, 9.3, 14.5, 0.4, 0.5)
        x0, y0, s = 1200, 470, 460
        ctx.rectangle(x0, y0, s, s * 0.7); ctx.set_source_rgba(0, 0, 0, 0.8 * ca); ctx.fill()
        dx, dy = x0 + s * 0.55, y0 + s * 0.35
        circle(ctx, dx, dy, 2.2); ctx.set_source_rgba(1, 0.9, 0.7, ca * 0.8); ctx.fill()
        lk = eio(t, 12.2, 13.6)
        rr = lerp(160, 24, lk)
        ring(ctx, dx, dy, rr, ACC2, ca, 2)
        line(ctx, dx - rr - 20, dy, dx - rr + 8, dy, ACC2, ca, 2); line(ctx, dx + rr - 8, dy, dx + rr + 20, dy, ACC2, ca, 2)
        line(ctx, dx, dy - rr - 20, dx, dy - rr + 8, ACC2, ca, 2); line(ctx, dx, dy + rr - 8, dx, dy + rr + 20, ACC2, ca, 2)
        text(ctx, "position pinned down", x0 + s / 2, y0 + s * 0.7 + 40, 28, ACC2, ca * lk, "c", True)
    # cloud collapses off the Moon
    a2 = fade(t, 14.4, 21.2, 0.5, 0.5)
    if a2 > 0:
        moon(ctx, 960, 560, 230, a2)
        s = lerp(1.0, 0.18, eio(t, 15.2, 18.4))
        off = 330 * eio(t, 18.4, 20.6)
        cloud(ctx, 960 + off, 560 - off * 0.25, 560 * s, 190 * s, -0.14, a2, gt, n=1300)
        text(ctx, "uncertainty shrinks > 30×", 960, 900, 40, ACC, fade(t, 15.4, 21.2), "c", True)
    # to-scale miss
    a3 = fade(t, 20.9, vo + 2.2, 0.6, 0.5)
    if a3 > 0:
        mx, my, mr = 360, 560, 55
        px = mx + 22900 / 1737.4 * mr
        moon(ctx, mx, my, mr, a3)
        line(ctx, px, 0, px, H, ACC, 0.9 * a3, 3, [14, 10])
        k = eio(t, 21.5, 25.0)
        asteroid(ctx, px, lerp(-40, H + 40, k), 10, gt, a3, trail=120, trail_ang=-math.pi / 2)
        arrow(ctx, mx + mr + 6, my, px - 8, my, INK, a3 * eio(t, 22.8, 23.6), 3, 18)
        text(ctx, "≈ 22,900 km", (mx + px) / 2, my - 30, 54, INK, a3 * eio(t, 23.0, 24.0), "c", True)
        text(ctx, "from the Moon's center", (mx + px) / 2, my + 50, 28, DIM, a3 * eio(t, 24.8, 25.6), "c")
        text(ctx, "Moon and distance to scale", 1860, H - 46, 21, DIM, a3, "r")
    footer(ctx, "JWST NIRCam, Feb 18 & 26, 2026 (de Wit et al. 2026, ApJL)", fade(t, 2.3, vo + 2.2))

def S13(ctx, t, gt, d):
    vo = d["vo_dur"]
    a = fade(t, -0.4, vo + 1.2, 0.4, 0.5)
    x0, y0, w, h = 260, 260, 1400, 440
    line(ctx, x0, y0 + h, x0 + w, y0 + h, DIM, a, 2)
    for lab, fx in [("Dec 2024", 0), ("Feb 2025", 0.22), ("mid-2025", 0.45), ("Feb 2026", 0.95)]:
        text(ctx, lab, x0 + w * fx, y0 + h + 40, 24, DIM, a, "c")
    prog = eio(t, 0.0, 9.6)
    # uncertainty curve (falls)
    ctx.new_path()
    for i in range(int(200 * prog) + 1):
        fx = i / 200
        v = 0.95 * math.exp(-fx * 1.6) - (0.5 if fx > 0.93 else 0) * ramp(fx, 0.93, 0.96)
        px, py = x0 + w * fx, y0 + h - h * max(v, 0.03)
        (ctx.move_to if i == 0 else ctx.line_to)(px, py)
    ctx.set_line_width(4); rgba(ctx, ACC2, a); ctx.stroke()
    text(ctx, "uncertainty", x0 + 20, y0 + 20, 30, ACC2, a * eio(t, 3.4, 4.0), bold=True)
    # odds curve (rises then falls)
    ctx.new_path()
    for i in range(int(200 * prog) + 1):
        fx = i / 200
        v = 0.75 * math.exp(-((fx - 0.2) / 0.08) ** 2) + 0.35 * math.exp(-((fx - 0.6) / 0.25) ** 2) * (fx < 0.95)
        px, py = x0 + w * fx, y0 + h - h * v
        (ctx.move_to if i == 0 else ctx.line_to)(px, py)
    ctx.set_line_width(4); rgba(ctx, ACC, a); ctx.stroke()
    text(ctx, "impact odds (Earth, then Moon)", x0 + w * 0.24, y0 + 40, 30, ACC, a * eio(t, 3.8, 4.4), bold=True)
    fa = fade(t, 9.9, vo + 1.2, 0.5, 0.5)
    title_block(ctx, "The rock was always going to miss.", 880, 58, fa)
    text(ctx, "We just didn't know it yet.", W / 2, 950, 40, DIM, fade(t, 12.5, vo + 1.2), "c")
    footer(ctx, "Curves illustrative", a)

def S14(ctx, t, gt, d):
    vo = d["vo_dur"]
    a = fade(t, -0.4, vo + 5.2, 0.5, 1.2)
    earth(ctx, 640, 560, 160, a)
    moon(ctx, 1260, 420, 50, a)
    k = ramp(t, -0.4, vo + 5.0)
    asteroid(ctx, lerp(1900, 200, k), lerp(160, 260, k), 9, gt, a, trail=140, trail_ang=-0.05)
    pill(ctx, 960, 820, "NEXT CLOSE APPROACH TO EARTH: 2028", 30, ACC2, fade(t, 0.8, vo + 5.2, 0.4, 1.2), "c")
    qa = fade(t, 5.4, vo + 5.2, 0.5, 1.2)
    title_block(ctx, "Which near miss should we explore next?", 210, 56, qa)
    text(ctx, "Sources in the description", W / 2, 960, 26, DIM, fade(t, vo + 0.5, vo + 5.2, 0.5, 1.2), "c")

SCENES = dict(S01=S01, S02=S02, S03=S03, S04=S04, S05=S05, S06=S06, S07=S07, S08=S08,
              S09=S09, S10=S10, S11=S11, S12=S12, S13=S13, S14=S14)

def draw_frame(ctx, gt):
    background(ctx, gt)
    for sc in TL:
        if sc["start"] - 0.001 <= gt < sc["end"] + 0.001:
            d = dict(sc, vo_dur=sc["vo_ref"])  # scenes are authored in reference-take time
            SCENES[sc["id"]](ctx, to_ref(sc["id"], gt - sc["vo_start"]), gt, d)
            break

def main():
    surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
    ctx = cairo.Context(surf)
    ctx.set_antialias(cairo.ANTIALIAS_BEST)
    if sys.argv[1] == "--still":
        draw_frame(ctx, float(sys.argv[2])); surf.write_to_png(sys.argv[3]); return
    f0, f1, out = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3]
    p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgra",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-preset", "medium",
                          "-crf", "18", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    for f in range(f0, f1):
        draw_frame(ctx, f / FPS)
        surf.flush()
        p.stdin.write(bytes(surf.get_data()))
    p.stdin.close(); p.wait()

if __name__ == "__main__":
    main()
