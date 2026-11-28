"""Validate mapped sprites at native pixel size with Python and Pillow."""
import json
from functools import cache
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parent


@cache
def sheet(filename):
    with Image.open(root / filename) as image:
        return image.copy()


mapping = json.loads((root / "mapping.json").read_text())
for tile, entry in mapping.items():
    filename, sep, coords = entry.partition("#")
    terrain = tile.startswith(("FLOOR_", "WALL_"))
    im = sheet(filename)
    if sep:
        col, row = map(int, coords.split(","))
        assert 0 <= col < im.width // 64 and 0 <= row < im.height // 64, entry
        im = im.crop((64*col, 64*row, 64*(col+1), 64*(row+1)))
    assert im.mode == "RGBA" and im.size == (64, 64), filename
    alpha = im.getchannel("A")
    assert im.resize((32, 32), Image.Resampling.NEAREST).resize(
        im.size, Image.Resampling.NEAREST).tobytes() == im.tobytes(), filename
    assert len(im.getcolors(64) or []) in range(2, 18), filename
    if terrain:
        assert alpha.getextrema() == (255, 255), filename
        continue
    assert {value for _, value in alpha.getcolors()} == {0, 255}, filename
    left, top, right, bottom = alpha.getbbox()
    if filename.startswith("monsters/parts-"):
        # Composite layers use the joint or equipment position from the native tile.
        continue
    if tile.startswith(("DNGN_GATE_", "DNGN_VGATE_")):
        # Gate endcaps meet their neighbour; middle segments span both edges.
        vertical = tile.startswith("DNGN_VGATE_")
        if "_MIDDLE" in tile or "_RIGHT" in tile or "_DOWN" in tile:
            assert (top if vertical else left) == 0, filename
        if "_MIDDLE" in tile or "_LEFT" in tile or "_UP" in tile:
            assert (bottom if vertical else right) == 64, filename
        continue
    assert abs(left + right - 64) <= 2 and bottom == 60, filename
    assert left > 0 and right < 64 and top > 0, filename
print(f"Validated {len(mapping)} mapped sprites")
