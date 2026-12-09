import os
import tempfile
import unittest
from unittest.mock import patch

from webtiles import auth, userdb


class TestRememberedLogin(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = os.path.join(directory.name, 'accounts.db')
        userdb.create_user_db(self.path)
        self.db = userdb.crawl_db(self.path)
        db_patch = patch.object(userdb, 'user_db', self.db)
        db_patch.start()
        self.addCleanup(db_patch.stop)
        self.addCleanup(self.db.close)
        userdb.upgrade_user_db()
        with self.db as db:
            db.execute("INSERT INTO dglusers (id, username, flags) VALUES (1, 'Player', 0)")

    def test_reconnect_and_restart(self):
        cookie = auth.new_login_cookie(1, 'Player')
        other_process = userdb.crawl_db(self.path)
        self.addCleanup(other_process.close)
        with patch.object(userdb, 'user_db', other_process):
            for _ in range(2):
                self.assertEqual(auth.check_login_cookie(cookie), ('Player', True))
            with other_process.execute("SELECT token_hash FROM login_sessions") as c:
                self.assertNotEqual(c.fetchone()[0], cookie)
            auth.forget_login_cookie(cookie)
        self.assertFalse(auth.check_login_cookie(cookie)[1])
        auth.forget_login_cookie(cookie)

    def test_expiry_is_checked_before_cleanup(self):
        with patch.object(auth.time, 'time', return_value=100), patch.object(auth.config, 'get', return_value=1):
            cookie = auth.new_login_cookie(1, 'Player')
        with patch.object(auth.time, 'time', return_value=86500):
            self.assertFalse(auth.check_login_cookie(cookie)[1])
            auth.purge_login_tokens()
        with self.db.execute("SELECT count(*) FROM login_sessions") as c:
            self.assertEqual(c.fetchone()[0], 0)

    def test_password_change_revokes_sessions(self):
        cookie = auth.new_login_cookie(1, 'Player')
        self.assertIsNone(userdb.change_password(1, 'new-secret'))
        self.assertFalse(auth.check_login_cookie(cookie)[1])
