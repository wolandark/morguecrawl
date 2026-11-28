"""Validate the actor and terrain overrides with Python and Pillow."""
import json
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent
for tile, filename in json.loads((root / "mapping.json").read_text()).items():
    terrain = tile.startswith(("FLOOR_", "WALL_"))
    if not terrain and tile != "PLAYER" and not tile.startswith("MONS_"):
        continue
    with Image.open(root / filename) as im:
        assert im.mode == "RGBA" and im.size == (64, 64), filename
        alpha = im.getchannel("A")
        assert im.resize((32, 32), Image.Resampling.NEAREST).resize(
            im.size, Image.Resampling.NEAREST).tobytes() == im.tobytes(), filename
        assert len(im.getcolors(64) or []) in range(2, 18), filename
        if terrain:
            assert alpha.getextrema() == (255, 255), filename
            print(tile, filename)
            continue
        assert {value for _, value in alpha.getcolors()} == {0, 255}, filename
        left, top, right, bottom = alpha.getbbox()
        assert abs(left + right - 64) <= 2 and bottom == 60, filename
        assert left > 0 and right < 64 and top > 0, filename
        print(tile, im.size, (left, top, right, bottom))
