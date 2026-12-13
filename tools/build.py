"""Pre-records all course audio (edge-tts) into audio/ and makes the app icons.
Run: python tools/build.py   (needs node + edge-tts + Pillow)"""
import asyncio, json, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
AUDIO = os.path.join(ROOT, "audio")
VOICES = {"ar": "ar-SA-ZariyahNeural", "eg": "ar-EG-SalmaNeural"}
RATE = "-10%"  # a little slower for learners


def fnv(s):
    h = 0x811C9DC5
    for b in s.encode("utf-8"):
        h ^= b
        h = (h * 0x01000193) & 0xFFFFFFFF
    return f"{h:08x}"


async def record(items):
    import edge_tts
    sem = asyncio.Semaphore(8)
    done = []

    async def one(text, lang):
        h = fnv(lang + "|" + text)
        f = os.path.join(AUDIO, h + ".mp3")
        if not os.path.exists(f):
            async with sem:
                for _ in range(3):
                    try:
                        b = b""
                        async for ch in edge_tts.Communicate(text, VOICES[lang], rate=RATE).stream():
                            if ch["type"] == "audio":
                                b += ch["data"]
                        if b:
                            open(f, "wb").write(b)
                            break
                    except Exception as e:
                        print("retry", text, e)
        if os.path.exists(f):
            done.append(h)

    await asyncio.gather(*(one(t, l) for t, l in items))
    return done


def icons():
    from PIL import Image, ImageDraw, ImageFont
    d = os.path.join(ROOT, "icons")
    os.makedirs(d, exist_ok=True)
    for size, name in [(512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")]:
        im = Image.new("RGB", (size, size), "#0f1720")
        dr = ImageDraw.Draw(im)
        dr.rounded_rectangle([size * .06] * 2 + [size * .94] * 2, radius=size * .2, fill="#14382c")
        font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", int(size * .62))
        dr.text((size / 2, size * .40), "ع", font=font, fill="#e7b84a", anchor="mm")
        im.save(os.path.join(d, name))


if __name__ == "__main__":
    os.makedirs(AUDIO, exist_ok=True)
    tmp = os.path.join(tempfile.gettempdir(), "arabic_items.json")
    subprocess.run(["node", os.path.join(ROOT, "tools", "dump.js"), tmp], check=True)
    items = {(t, l) for t, l in json.load(open(tmp, encoding="utf-8"))}
    print(len(items), "sounds")
    done = asyncio.run(record(sorted(items)))
    json.dump(sorted(set(done)), open(os.path.join(AUDIO, "list.json"), "w"))
    print(len(set(done)), "recorded")
    icons()
