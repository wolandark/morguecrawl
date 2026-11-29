from pathlib import Path

from tornado.template import Loader


def test_shared_slot_and_custom_save():
    template_dir = Path(__file__).resolve().parents[1] / "templates"
    menu = Loader(str(template_dir)).load("game_links.html")
    games = {
        "dcss-web-trunk": {"name": "Play trunk", "rcfile_path": "trunk", "recovery_engine": "dcss"},
        "seeded-web-trunk": {"name": "Seeded", "rcfile_path": "trunk"},
        "bcrawl-web": {"name": "Play improved bcrawl", "rcfile_path": "bcrawl", "recovery_engine": "bcrawl"},
        "custom": {"name": "Custom", "rcfile_path": "custom"},
    }
    html = menu.generate(games=games, save_info={
        "dcss-web-trunk": "[slot full]",
        "seeded-web-trunk": "[Ada, a level 8 Deep Elf Wizard]",
        "custom": "[Older save <unknown>]",
    }, slots={"dcss-web-trunk": [2], "bcrawl-web": [1]},
        disabled=lambda status: status == "[slot full]").decode()
    assert "Saved characters" in html
    assert "Deep Elf Wizard" in html and "<dd>8</dd>" in html and "<dd>None</dd>" in html
    assert "Older save &lt;unknown&gt;" in html
    assert 'href="#play-seeded-web-trunk"' in html and 'href="#play-dcss-web-trunk"' not in html
    assert html.count('data-game_id="dcss-web-trunk"') == 1
    choices = html.split('<template id="new_game_editions">')[1].split('</template>')[0]
    assert 'data-start-new="dcss-web-trunk"' in choices
    assert 'data-start-new="bcrawl-web"' in choices
    assert 'href="#play-dcss-web-trunk/slot/2"' in choices
    assert 'href="#play-bcrawl-web/slot/1"' in choices
    assert 'href="#play-bcrawl-web"' not in choices
