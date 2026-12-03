"""Seslendirmenin kelime zamanlarından sahne, altyazı ve efekt zaman çizelgesini üretir.

Çıktı: build/timeline.json (render.html ve audio.py bunu okur).
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
OFFSET = 0.4          # sesin başına eklenen sessizlik
TOTAL = 60.5          # video süresi (sn)

words = json.load(open(os.path.join(HERE, "assets", "words.json"), encoding="utf-8"))
assert len(words) == 132, len(words)

# (gösterilecek metin, kelime sayısı). *...* arası sarı vurgulu yazılır.
CAPTIONS = [
    ("BAKIN...", 1), ("*BUHARA'DA*", 1), ("BİRİ *SANDIĞIMIZI*", 2), ("*ÇALDI.*", 1),
    ("ERTESİ GÜN", 2), ("SANDIK *YERİNDEYDİ...*", 2), ("AMA ESKİSİNDEN", 2), ("*AĞIRDI.*", 1),
    ("HARİTADAKİ *İLK ÇARPI*", 3), ("BURASIYDI.", 1),
    ("KERVANSARAYIN", 1), ("YAŞLI HANCISI", 2), ("SANDIĞI GÖRÜNCE,", 2), ("ELİNDEKİ ÇAYDANLIĞI", 2), ("*DÜŞÜRDÜ.*", 1),
    ("“*26 YIL ÖNCE*,”", 4), ("DEDİ,", 1), ("“AYNI SANDIK", 2), ("BURAYA GELDİ.", 2),
    ("SABAH NE KERVAN VARDI...", 4), ("*NE DEVELER.”*", 2),
    ("DEMİR BABA", 2), ("SANDIĞI AHIRIN", 2), ("EN DİBİNE KOYDU,", 3), ("BAŞINA", 1), ("*İKİ MUHAFIZ* DİKTİ.", 3),
    ("GECE YARISI", 2), ("*FENERLER*", 1), ("BİRER BİRER", 2), ("*SÖNDÜ.*", 1),
    ("SABAH MUHAFIZLAR", 2), ("MIŞIL MIŞIL UYUYORDU.", 3), ("*SANDIK YOKTU.*", 2),
    ("BÜTÜN GÜN", 2), ("*BUHARA'YI* ARADIK.", 2),
    ("AKŞAM AHIRA", 2), ("DÖNDÜĞÜMDE...", 1), ("SANDIK *YERİNDEYDİ.*", 2),
    ("KİLİT BOZULMAMIŞTI,", 2), ("TEK BİR ÇİZİK", 3), ("BİLE YOKTU.", 2),
    ("AMA *İKİ MUHAFIZ*", 3), ("ONU YERİNDEN", 2), ("*KALDIRAMADI.*", 1),
    ("BİRİ SANDIĞI", 2), ("*AÇMADAN...*", 1), ("İÇİNE BİR ŞEY", 3), ("*KOYMUŞTU.*", 1),
    ("SONRA YERDE", 2), ("BİR ŞEY GÖRDÜM.", 3), ("SANDIĞIN DURDUĞU YERE", 3),
    ("*KIRMIZI BİR ÇARPI*", 3), ("ÇİZİLMİŞTİ.", 1), ("YANINDA BİR TARİH:", 3), ("*1524*", 5), ("*BU YILIN TARİHİ.*", 3),
    ("SABAH *MERV'E*", 2), ("DOĞRU YOLA ÇIKTIK.", 3), ("AMA ARTIK BİLİYORDUM:", 3),
    ("*BİZİM ÇARPIMIZ*", 2), ("*DA ÇİZİLMİŞTİ.*", 2),
    ("İŞTE BU YÜZDEN", 3), ("DİYORUM Kİ...", 2),
]
assert sum(n for _, n in CAPTIONS) == len(words), sum(n for _, n in CAPTIONS)
BIG = ["*ÇALDI.*", "*AĞIRDI.*", "*SANDIK YOKTU.*", "*KOYMUŞTU.*", "*1524*", "*BU YILIN TARİHİ.*"]

def ws(i):
    return words[i]["s"] + OFFSET

caps = []
i = 0
counts = [n for _, n in CAPTIONS]
for text, n in CAPTIONS:
    caps.append({"text": text, "s": ws(i), "i": i})
    i += n
for k, c in enumerate(caps):
    nxt = caps[k + 1]["s"] if k + 1 < len(caps) else TOTAL - 0.2
    last_word = words[c["i"] + counts[k] - 1]
    c["e"] = min(nxt, last_word["e"] + OFFSET + 0.6)

SCENE_WORDS = [0, 12, 16, 24, 39, 50, 56, 63, 67, 79, 92, 115]
SCENE_IDS = ["hook", "buhara", "hanci", "flash", "guard", "lights", "morning",
             "search", "back", "lift", "floorx", "road"]
scenes = []
for k, (wi, sid) in enumerate(zip(SCENE_WORDS, SCENE_IDS)):
    s = 0.0 if k == 0 else ws(wi) - 0.2
    scenes.append({"id": sid, "s": round(s, 3)})
for k, sc in enumerate(scenes):
    sc["e"] = scenes[k + 1]["s"] if k + 1 < len(scenes) else TOTAL

out = {
    "total": TOTAL, "offset": OFFSET, "fps": 30, "w": 1080, "h": 1920,
    "scenes": scenes, "captions": caps, "big": BIG, "ticks": [],
    "cuts": {"hook": ws(5) - 0.15, "flash": ws(33) - 0.15, "back": ws(72) - 0.15, "road": ws(120) - 0.15, "floorx": ws(112) - 0.15},
    "heavy": ws(11), "drop": ws(23), "lampsOff": [ws(52), ws(53) + 0.1, ws(55)],
    "gone": ws(61), "koymus": ws(91), "xdraw": ws(100), "datex": ws(107), "ourx": ws(123),
    "stolen": ws(4), "uyudu": ws(58),
}
os.makedirs(os.path.join(HERE, "build"), exist_ok=True)
json.dump(out, open(os.path.join(HERE, "build", "timeline.json"), "w", encoding="utf-8"),
          ensure_ascii=False, indent=1)
for sc in scenes:
    print(f'{sc["id"]:10s} {sc["s"]:6.2f} – {sc["e"]:6.2f}  ({sc["e"]-sc["s"]:.2f} sn)')
