"""Character lists for the WebTiles lobby."""
from datetime import datetime, timezone
from functools import lru_cache
import json
from pathlib import Path
import re
import subprocess

from webtiles import util


def describe(summary):
    match = re.fullmatch(r".+?, a level (\d+) (.+?)(?: of .+)?(?: \(WIZ\))?", summary)
    return (match[2], match[1]) if match else (summary, "")


@lru_cache(maxsize=512)
def save_character(binary, path, mtime_ns, size):
    # The trunk reader understands the character header in both editions.
    try:
        result = subprocess.run([binary, "-save-json", str(path.resolve())],
                                stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                                timeout=5, check=True)
        for game in json.loads(result.stdout).values():
            if game.get("loadable"):
                return describe(game["short_desc"])
    except (OSError, ValueError, subprocess.SubprocessError):
        pass
    return "", ""


def file_info(path):
    try:
        if path.is_file() and not path.is_symlink():
            return path.stat()
    except OSError:
        pass
    return None


def dump_character(path):
    try:
        with path.open("rb") as dump:
            header = dump.read(8192).decode("utf-8", "replace")
    except OSError:
        return "", "", ""
    title = re.search(r"^(?:\s*\d+\s+)?([^\n(]+?)\s+\(([^()\n]+)\)[ \t]+Turns:", header, re.M)
    level = re.search(r"\bXL:\s*(\d+)", header)
    return (title[2] if title else "", level[1] if level else "", title[1].strip() if title else "")


def character_lists(username, games, statuses):
    saves, morgues = [], []
    binary = next((game["crawl_binary"] for game in games.values()
                   if game.get("recovery_engine") == "dcss"), "./crawl")
    for game_id, game in games.items():
        engine = game.get("recovery_engine")
        edition = {"dcss": "DCSS", "bcrawl": "Improved bcrawl"}.get(engine, game["name"])
        rc_dir = Path(game["rcfile_path"])
        save_name = username + ".cs"
        root = rc_dir.resolve() / "characters" / game_id / username
        slots = util.character_slots(root, username) if engine else {}
        for number, directory in slots.items():
            path = directory / save_name
            stat = file_info(path)
            if stat:
                name, level = save_character(binary, path, stat.st_mtime_ns, stat.st_size)
                saves.append(dict(game=game_id, edition=edition, slot=number, name=name or username,
                                  level=level, time=stat.st_mtime))

        status = statuses.get(game_id)
        save_dir = rc_dir / "saves" if engine == "bcrawl" else Path("saves")
        mode = game_id.split("-")[0]
        if mode in ("sprint", "descent"):
            save_dir /= mode
        path = save_dir / save_name
        stat = file_info(path)
        if (status and status != "[slot full]") or (engine == "bcrawl" and stat):
            name, level = describe((status or "").strip("[]"))
            if engine == "bcrawl" and stat:
                name, level = save_character(binary, path, stat.st_mtime_ns, stat.st_size)
            saves.append(dict(game=game_id, edition=edition, slot=None,
                              name="Game in progress" if status == "[playing]" else name or username,
                              level=level, time=stat.st_mtime if stat else 0))
        if not engine:
            continue
        files = util.player_morgues(Path(game["morgue_path"]), username)
        for stem in sorted({Path(filename).stem for filename in files}):
            text, snapshot = (files.get(stem + ext) for ext in (".txt", ".cs"))
            path = Path(text or snapshot)
            stat = file_info(path)
            if not stat:
                continue
            stamp = stat.st_mtime
            if stem != username:
                try:
                    stamp = datetime.strptime(stem[-15:], "%Y%m%d-%H%M%S").timestamp()
                except ValueError:
                    pass
            name, level, title = dump_character(path) if text else ("", "", "")
            if not name and snapshot:
                snap = Path(snapshot)
                info = file_info(snap)
                if info:
                    name, level = save_character(binary, snap, info.st_mtime_ns, info.st_size)
            morgues.append(dict(game=game_id, edition=edition, name=name or stem, level=level, title=title,
                                time=stamp, snapshot=Path(snapshot).name if snapshot else "",
                                text=Path(text).name if text else ""))
    for entries in (saves, morgues):
        entries.sort(key=lambda entry: entry["time"], reverse=True)
        for entry in entries:
            entry["date"] = (datetime.fromtimestamp(entry["time"], timezone.utc)
                             .strftime("%d %b %Y · %H:%M:%S UTC") if entry["time"] else "")
    return saves, morgues
