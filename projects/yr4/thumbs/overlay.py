"""Add exact overlay text to generated thumbnail art (text is composited here,
not generated, so spelling is guaranteed). Output: 3840x2160 PNG + JPEG."""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

W, H = 3840, 2160
BOLD = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
ORANGE, WHITE = (255, 160, 50), (255, 255, 255)

# name -> list of (text, colour, size); stacked in the left text-safe area
OVERLAYS = {
    "A": [("6 MEGATONS", ORANGE, 240), ("ON THE MOON", WHITE, 180)],
    "B": [("4% → 0%", ORANGE, 380), ("CHANCE OF HIT", WHITE, 190)],
    "C": [("METEORS", WHITE, 300), ("FROM THE MOON?", ORANGE, 220)],
}


def fit(img):
    s = max(W / img.width, H / img.height)
    img = img.resize((round(img.width * s), round(img.height * s)), Image.LANCZOS)
    x, y = (img.width - W) // 2, (img.height - H) // 2
    return img.crop((x, y, x + W, y + H)).convert("RGB")


def main(name, src, out):
    img = fit(Image.open(src))
    # soft dark gradient on the left for contrast
    grad = Image.new("L", (W, H))
    gd = ImageDraw.Draw(grad)
    for x in range(W // 2):
        gd.line([(x, 0), (x, H)], fill=int(170 * (1 - x / (W / 2)) ** 1.5))
    img = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), img, grad)

    lines = OVERLAYS[name]
    fonts = [ImageFont.truetype(BOLD, sz) for _, _, sz in lines]
    heights = [f.getbbox(t)[3] - f.getbbox(t)[1] for (t, _, _), f in zip(lines, fonts)]
    gap = 60
    block = sum(heights) + gap * (len(lines) - 1)
    # A: lower-left (dark area below the impact plume); others: centred left
    y = 1500 - block // 2 if name == "A" else (H - block) // 2 - 120
    x = 200
    shadow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    for (t, c, _), f, h in zip(lines, fonts, heights):
        top = y - f.getbbox(t)[1]
        sd.text((x + 14, top + 18), t, font=f, fill=(0, 0, 0, 230))
        ld.text((x, top), t, font=f, fill=c + (255,), stroke_width=10, stroke_fill=(0, 0, 0, 255))
        y += h + gap
    shadow = shadow.filter(ImageFilter.GaussianBlur(24))
    img = Image.alpha_composite(Image.alpha_composite(img.convert("RGBA"), shadow), layer).convert("RGB")
    img.save(out + ".png")
    img.save(out + ".jpg", quality=92)
    img.resize((320, 180), Image.LANCZOS).save(out + "_mobile.png")


if __name__ == "__main__":
    main(*sys.argv[1:4])
