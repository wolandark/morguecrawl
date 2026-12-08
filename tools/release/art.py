"""Prepare mapped sprites for native tilegen, or verify the compiled game atlases."""
import json
import re
import sys
from functools import lru_cache
from pathlib import Path

from PIL import Image

art = Path(__file__).resolve().parents[2] / "crawl-ref/source/webserver/game_data/static/tiles-new"
source = Path(sys.argv[2]).resolve()
tiles = source / "rltiles"
overrides = tiles / "morgue-art"


@lru_cache(maxsize=12)
def sheet(filename):
    with Image.open(art / filename) as image:
        return image.convert("RGBA")


if sys.argv[1] == "prepare":
    overrides.mkdir(exist_ok=False)
    for name, entry in json.loads((art / "mapping.json").read_text()).items():
        filename, _, frame = entry.partition("#")
        image = sheet(filename)
        if frame:
            x, y = (64 * int(n) for n in frame.split(","))
            assert 0 <= x <= image.width - 64 and 0 <= y <= image.height - 64, entry
            image = image.crop((x, y, x + 64, y + 64))
        assert re.fullmatch("[A-Z0-9_]+", name) and image.size == (64, 64), entry
        image.resize((32, 32), Image.Resampling.NEAREST).save(overrides / (name + ".png"))
elif sys.argv[1] == "verify":
    # Check packed pixels using the same coordinates compiled into the executable.
    for atlas, name in (("floor", "FLOOR_GREY_DIRT"), ("player", "MONS_RAT")):
        code = (tiles / f"tiledef-{atlas}.cc").read_text()
        names = code.split(f"_tile_{atlas}_name[", 1)[1].split("};", 1)[0]
        idx = re.findall(r'"(\w+)"', names).index(name)
        coords = re.findall(r"tile_info\(([\d, ]+)\)", code)[idx]
        w, h, ox, oy, x, y, ex, ey = map(int, coords.split(","))
        with Image.open(source / f"dat/tiles/{atlas}.png") as page:
            sprite = Image.new("RGBA", (w, h))
            sprite.paste(page.convert("RGBA").crop((x, y, ex, ey)), (ox, oy))
        expected = Image.open(overrides / (name + ".png")).convert("RGBA")
        assert sprite.convert("RGBa").tobytes() == expected.convert("RGBa").tobytes(), name
        print(f"Verified {name} in {atlas}.png")
else:
    sys.exit("usage: art.py prepare|verify path/to/crawl-ref/source")
