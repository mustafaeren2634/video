"""Seslendirmenin kelime zamanlarından sahne, altyazı ve efekt zaman çizelgesini üretir.

Çıktı: build/timeline.json (render.html ve audio.py bunu okur).
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OFFSET = 0.4          # sesin başına eklenen sessizlik (ilk "tık" efekti için)
TOTAL = 63.0          # video süresi (sn)

words = json.load(open(os.path.join(HERE, "assets", "words.json"), encoding="utf-8"))
assert len(words) == 141, len(words)

# (gösterilecek metin, kelime sayısı). *...* arası sarı vurgulu yazılır.
CAPTIONS = [
    ("BAKIN...", 1), ("BU SANDIĞI TAŞIYAN", 3), ("*SON KERVANDAN...*", 2),
    ("GERİYE BİR TEK", 3), ("*BEN KALDIM.*", 2),
    ("YIL *1524*", 6), ("*SEMERKANT*", 1),
    ("ADIM *KEREM*", 2), ("14 YAŞINDA", 3), ("BİR DEVECİ ÇIRAĞIYIM", 3),
    ("O GECE KERVANBAŞI", 3), ("*DEMİR BABA*", 2), ("*DEMİR BİR SANDIK*", 3), ("GETİRDİ", 1),
    ("KİLİDİNDE", 1), ("*ANAHTAR DELİĞİ*", 2), ("BİLE YOKTU", 2),
    ("KAPAĞINA TEK BİR CÜMLE", 4), ("KAZINMIŞTI:", 1),
    ("*“İSTANBUL'DAN ÖNCE AÇAN,*", 3), ("*YOLDA KALIR.”*", 2),
    ("TEK BİR SANDIK İÇİN", 4), ("*40 DEVE*", 2), ("*20 MUHAFIZ...*", 2), ("*NEDEN?*", 1),
    ("GECE YARISI", 2), ("DEVELERİN BÖĞÜRMESİYLE", 2), ("UYANDIM.", 1),
    ("SANDIĞIN BAŞINDA", 2), ("BİR *GÖLGE* VARDI.", 3),
    ("YAKLAŞTIM.", 1),
    ("SANDIĞIN İÇİNDEN", 2), ("BİR *SES* GELİYORDU.", 3),
    ("*TIK...*", 1), ("*TIK...*", 1), ("*TIK...*", 1),
    ("SANKİ BİRİ", 2), ("*İÇERİDEN VURUYORDU.*", 2),
    ("GÖLGE KAÇTI,", 2), ("AMA YERE", 2), ("BİR *HARİTA* DÜŞÜRDÜ.", 3),
    ("HARİTADA *İPEK YOLU* VARDI", 4), ("VE YOLUN ÜSTÜNDE", 3), ("*6 KIRMIZI ÇARPI.*", 3),
    ("HER ÇARPININ YANINDA", 3), ("BİR TARİH VARDI.", 3),
    ("HER BİRİ,", 2), ("BU SANDIĞI TAŞIRKEN", 3), ("*KAYBOLAN* BİR KERVANDI.", 3),
    ("*BİZ YEDİNCİSİYDİK.*", 2),
    ("SABAH DEMİR BABA", 3), ("HARİTAYI GÖRÜNCE", 2), ("*BEMBEYAZ* KESİLDİ.", 2),
    ("TEK KELİME ETTİ:", 3), ("*“YÜKLENİN.”*", 1),
    ("İLK DURAK", 2), ("*BUHARA'YDI.*", 1),
    ("VE HARİTADAKİ", 2), ("*İLK ÇARPI...*", 2), ("TAM ORADA DURUYORDU.", 3),
    ("İŞTE BU YÜZDEN", 3), ("DİYORUM Kİ...", 2),
]
assert sum(n for _, n in CAPTIONS) == len(words), sum(n for _, n in CAPTIONS)

# Fısıltıdaki "tık"ların gerçek yerleri (sessizlik analizinden; transkript burada kayık).
TICKS_AUDIO = [33.25, 34.01, 34.74]
TICKS = [t + OFFSET for t in TICKS_AUDIO]

def ws(i):
    return words[i]["s"] + OFFSET

caps = []
i = 0
for text, n in CAPTIONS:
    caps.append({"text": text, "s": ws(i), "i": i})
    i += n
# "tık" altyazılarını gerçek tık anlarına oturt
tick_caps = [c for c in caps if c["text"] == "*TIK...*"]
for c, t in zip(tick_caps, TICKS):
    c["s"] = t - 0.05
for k, c in enumerate(caps):
    nxt = caps[k + 1]["s"] if k + 1 < len(caps) else TOTAL - 0.2
    last_word = words[min(c["i"] + [n for _, n in CAPTIONS][k] - 1, len(words) - 1)]
    c["e"] = min(nxt, last_word["e"] + OFFSET + 0.6)

# Sahnelerin başladığı kelimeler
SCENE_WORDS = [0, 11, 26, 35, 50, 59, 69, 82, 89, 113, 115, 126]
SCENE_IDS = ["storm", "semerkant", "arrival", "lock", "caravan", "night",
             "listen", "flee", "map", "face", "dawn", "bukhara"]
scenes = []
for k, (wi, sid) in enumerate(zip(SCENE_WORDS, SCENE_IDS)):
    s = 0.0 if k == 0 else ws(wi) - 0.2
    scenes.append({"id": sid, "s": round(s, 3)})
for k, sc in enumerate(scenes):
    sc["e"] = scenes[k + 1]["s"] if k + 1 < len(scenes) else TOTAL

# Haritadaki 6 çarpının belirdiği anlar ("altı kırmızı çarpı" sırasında)
x0 = ws(96)
XMARKS = [round(x0 + 0.32 * k, 3) for k in range(6)]
DATES_AT = ws(99)

out = {
    "total": TOTAL, "offset": OFFSET, "fps": 30, "w": 1080, "h": 1920,
    "scenes": scenes, "captions": caps, "ticks": TICKS,
    "xmarks": XMARKS, "datesAt": DATES_AT,
    "yuklenin": ws(125), "buhara": ws(128), "ilkCarpi": ws(131), "neden": ws(58),
    "baba": ws(29), "sandik": ws(31), "golge": ws(67), "kacti": ws(82), "harita": ws(87),
    "cuts": {"semerkant": ws(18) - 0.15, "lock": ws(40) - 0.15, "night": ws(64) - 0.15,
             "listen": ws(70) - 0.15, "bukhara": ws(129) - 0.15, "dawn": ws(122) - 0.15},
    "biz": ws(113), "bembeyaz": ws(120), "uyandim": ws(63), "kerem": ws(19),
}
os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
json.dump(out, open(os.path.join(HERE, "build", "timeline.json"), "w", encoding="utf-8"),
          ensure_ascii=False, indent=1)
for sc in scenes:
    print(f'{sc["id"]:10s} {sc["s"]:6.2f} – {sc["e"]:6.2f}  ({sc["e"]-sc["s"]:.2f} sn)')
