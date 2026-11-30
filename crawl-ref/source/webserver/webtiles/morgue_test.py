from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from tornado.testing import AsyncHTTPTestCase
from tornado.web import Application

from webtiles import config
from webtiles.server import morgue_routes


class TestMorgueLinks(AsyncHTTPTestCase):
    def get_app(self):
        return Application(morgue_routes)

    def test_report_links(self):
        filename = "morgue-Ada-20261130-121345.txt"
        with TemporaryDirectory() as tmp, patch.dict(config.games, clear=True):
            for edition in ("dcss-web-trunk", "bcrawl-web"):
                game = config.GameConfig(dict(id=edition, morgue_path=tmp + "/" + edition + "/%n",
                                              morgue_url="/morgue/%g/"), use_template=False)
                config.games[edition] = game
                directory = Path(game.templated("morgue_path", username="Ada"))
                directory.mkdir(parents=True)
                (directory / filename).write_text(edition)
                prefix = game.templated("morgue_url", username="Ada")
                assert self.fetch(prefix + filename).body.decode() == edition
                snapshot = filename[:-3] + "cs"
                (directory / snapshot).write_bytes(b"private save")
                assert self.fetch(prefix + snapshot).code == 404
                (directory / "Ada.txt").symlink_to(directory / snapshot)
                assert self.fetch(prefix + "Ada.txt").code == 404
            legacy = self.fetch("/None" + filename, follow_redirects=False)
            assert legacy.code == 302
            assert self.fetch(legacy.headers["Location"]).body == b"dcss-web-trunk"
