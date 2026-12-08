"""Check a terminal login inside the running WebTiles environment."""
import json
import sys
from pathlib import Path
import config as settings
from webtiles import config, userdb

config.init_config_from_module(settings)
name, password = json.load(sys.stdin)
db = Path(config.get("password_db"))
if not db.is_file():
    sys.exit(1)
userdb.user_db = userdb.crawl_db(db)
matched, canonical, _ = userdb.user_passwd_match(name, password)
if not matched or userdb.dgl_account_hold(userdb.get_user_info(canonical).flags):
    sys.exit(1)
print(canonical)
