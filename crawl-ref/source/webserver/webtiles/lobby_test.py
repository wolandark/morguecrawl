import os
from pathlib import Path

from tornado.template import Loader

from webtiles.characters import character_lists


def test_new_and_resume(tmp_path):
    templates = Loader(str(Path(__file__).resolve().parents[1] / "templates"))
    games = {
        "dcss-web-trunk": dict(name="Play trunk", recovery_engine="dcss", crawl_binary="./crawl",
                               rcfile_path=str(tmp_path), morgue_path=str(tmp_path)),
        "seeded-web-trunk": dict(name="Seeded", rcfile_path=str(tmp_path)),
        "custom": dict(name="Custom", rcfile_path="custom"),
    }
    statuses = {"dcss-web-trunk": "[slot full]", "seeded-web-trunk": "[Ada, a level 8 Deep Elf Wizard]",
                "custom": "[Older save <unknown>]"}
    new = templates.load("game_links.html").generate(games=games, save_info=statuses).decode()
    assert "New game" in new and "Resume game" in new
    assert 'data-start-new="dcss-web-trunk"' in new and "In Resume game" in new
    assert new.count('data-game_id="dcss-web-trunk"') == 1

    old = "morgue-Ada-20261101-140000"
    recent = "morgue-Ada-20261102-140000"
    for stem, character in [(old, "Minotaur Berserker"), (recent, "Djinni Firebug"), ("Ada", "Vine Stalker Monk")]:
        (tmp_path / (stem + ".txt")).write_text(f"Ada the Adventurer ({character})   Turns: 100\nXL: 3")
    os.utime(tmp_path / "Ada.txt", (1, 1))
    (tmp_path / (recent + ".cs")).touch()
    (tmp_path / "morgue-Bob-20261103-140000.txt").touch()
    saves, morgues = character_lists("Ada", games, statuses)
    assert [row["name"] for row in morgues] == ["Djinni Firebug", "Minotaur Berserker", "Vine Stalker Monk"]
    assert morgues[0]["snapshot"] == recent + ".cs" and morgues[0]["text"] == recent + ".txt"
    assert morgues[0]["level"] == "3"
    resume = templates.load("resume_games.html").generate(saves=saves, morgues=morgues).decode()
    assert 'href="#play-seeded-web-trunk"' in resume and 'href="#play-dcss-web-trunk"' not in resume
    assert "Deep Elf Wizard" in resume and "Level 8" in resume
    assert "Older save &lt;unknown&gt;" in resume and "Crawl out of the morgue" in resume
    assert "<select" not in resume and "Bob" not in resume
