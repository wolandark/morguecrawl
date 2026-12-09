import hashlib
import secrets
import time

from tornado.ioloop import IOLoop

from webtiles import config, userdb


def purge_login_tokens():
    with userdb.user_db as db:
        db.execute("DELETE FROM login_sessions WHERE expires <= ?", (time.time(),))


def purge_login_tokens_timeout():
    purge_login_tokens()
    IOLoop.current().call_later(3600, purge_login_tokens_timeout)


def _digest(cookie):
    return hashlib.sha256(cookie.encode("utf-8")).hexdigest()


def new_login_cookie(user_id, username):
    cookie = username + "%20" + secrets.token_hex(32)
    expires = time.time() + 86400 * config.get('login_token_lifetime')
    with userdb.user_db as db:
        db.execute("INSERT INTO login_sessions (token_hash, user_id, expires) VALUES (?, ?, ?)",
                   (_digest(cookie), user_id, expires))
    return cookie


def check_login_cookie(cookie):
    if not isinstance(cookie, str) or not cookie:
        return None, False
    with userdb.user_db.execute("""
        SELECT username FROM login_sessions JOIN dglusers ON dglusers.id = user_id
        WHERE token_hash = ? AND expires > ?
    """, (_digest(cookie), time.time())) as cursor:
        row = cursor.fetchone()
    return (row[0], True) if row else (None, False)


def forget_login_cookie(cookie):
    if isinstance(cookie, str) and cookie:
        with userdb.user_db as db:
            db.execute("DELETE FROM login_sessions WHERE token_hash = ?", (_digest(cookie),))
