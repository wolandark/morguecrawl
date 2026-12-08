"""Run with the WebTiles virtualenv and its webserver directory on PYTHONPATH."""
import contextlib
import io
import json
from pathlib import Path
import runpy
import tempfile
import unittest
from unittest.mock import patch

import config as settings
from webtiles import config, userdb


class LobbyLoginTest(unittest.TestCase):
    def verify(self, password):
        result = io.StringIO()
        credentials = io.StringIO(json.dumps(["rOgUe", password]))
        with contextlib.redirect_stdout(result), patch("sys.stdin", credentials):
            runpy.run_path(str(Path(__file__).with_name("verify.py")))
        return result.getvalue().strip()

    def test_live_password_and_restrictions(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(settings, "server_path", tmp), \
                patch.object(settings, "password_db", str(Path(tmp) / "passwd.db3"), create=True):
            config.init_config_from_module(settings)
            userdb.user_db = userdb.ensure_user_db_exists(quiet=True)
            self.assertIsNone(userdb.register_user("Rogue", "first-password", ""))
            self.assertEqual(self.verify("first-password"), "Rogue")
            userdb.change_password(userdb.get_user_info("Rogue").id, "replacement")
            with self.assertRaises(SystemExit):
                self.verify("first-password")
            self.assertEqual(self.verify("replacement"), "Rogue")
            userdb.set_account_hold("Rogue", True)
            with self.assertRaises(SystemExit):
                self.verify("replacement")
            userdb.set_ban("Rogue")
            with self.assertRaises(SystemExit):
                self.verify("replacement")


if __name__ == "__main__":
    unittest.main()
