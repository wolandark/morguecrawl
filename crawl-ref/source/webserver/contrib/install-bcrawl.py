#!/usr/bin/env python3
"""Build a separate WebTiles copy of a local bcrawl checkout and add it to the lobby."""
import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess

parser = argparse.ArgumentParser(description=__doc__)
input_tree = parser.add_mutually_exclusive_group(required=True)
input_tree.add_argument("checkout", type=Path, nargs="?")
input_tree.add_argument("--prepared", action="store_true", help="use source already unpacked in .bcrawl-web with system build dependencies")
parser.add_argument("-j", "--jobs", type=int, default=2)
args = parser.parse_args()
source = Path(__file__).resolve().parents[2]
build = source / ".bcrawl-web"
game = build / "crawl-ref/source"
state = source / "rcs/bcrawl"
patches = [Path(__file__).with_name(name).resolve() for name in
           ("bcrawl-web.patch", "bcrawl-pixi.patch", "bcrawl-visuals.patch", "bcrawl-panes.patch", "bcrawl-save-slots.patch", "bcrawl-ascii.patch")]

def git(*arguments, cwd=build, check=True):
    return subprocess.run(["git", *arguments], cwd=cwd, check=check,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)

if args.checkout:
    original = args.checkout.expanduser().resolve()
    if not build.exists():
        subprocess.run(["git", "clone", "--no-hardlinks", str(original), str(build)], check=True)
    if git("rev-parse", "HEAD").stdout != git("rev-parse", "HEAD", cwd=original).stdout:
        parser.error("Build checkout and input checkout have different revisions.")
# Later patches update some of the same lines. Resume after the latest installed one.
pending = patches
for i in reversed(range(len(patches))):
    if git("apply", "--reverse", "--check", str(patches[i]), check=False).returncode == 0:
        pending = patches[i + 1:]
        break
for patch in pending:
    subprocess.run(["git", "apply", str(patch)], cwd=build, check=True)
# The local fork already has its historical submodules. Reuse their sources.
if args.checkout:
    for dep in (original / "crawl-ref/source/contrib").iterdir():
        dest = game / "contrib" / dep.name
        if dep.is_dir() and (dep / ".git").exists() and (not dest.exists() or not any(dest.iterdir())):
            shutil.copytree(dep, dest, dirs_exist_ok=True, ignore=shutil.ignore_patterns(".git", "*.o", "*.a"))
shutil.copyfile(source.parent / "settings/morgue-ascii.rc", game.parent / "settings/morgue-ascii.rc")
shutil.copyfile(source / "dat/defaults/webtiles-sounds.txt", game / "dat/defaults/webtiles-sounds.txt")
# Use the same renderer and artwork, with bcrawl's own tile IDs and UI protocol.
shared = source / "webserver/game_data/static"
client = game / "webserver/game_data/static"
for name in ("pixi_view.js", "pixi.css", "sprite_overrides.js", "vendor/pixi.min.js", "vendor/pixi.LICENSE", "tiles-new"):
    link = client / name
    link.parent.mkdir(parents=True, exist_ok=True)
    if not link.is_symlink() or link.resolve() != shared / name:
        link.symlink_to(os.path.relpath(shared / name, link.parent), target_is_directory=(shared / name).is_dir())
subprocess.run(["make", f"-j{args.jobs}", "WEBTILES=y"], cwd=game, check=True)
for folder in ("running", "saves", "sockets", "ttyrecs", "morgues"):
    (state / folder).mkdir(parents=True, exist_ok=True)
entry = dict(id="bcrawl-web", name="Play improved bcrawl", recovery_engine="bcrawl",
             crawl_binary=str(game / "crawl"), cwd=str(game), dir_path=str(game),
             client_path=str(game / "webserver/game_data"), show_save_info=False,
             rcfile_path=str(state), macro_path=str(state), morgue_path=str(state / "morgues/%n"),
             socket_path=str(state / "sockets"), inprogress_path=str(state / "running"),
             ttyrec_path=str(state / "ttyrecs/%n"),
             options=["-extra-opt-last", "save_dir = " + str(state / "saves") + "/"])
# JSON is also YAML. Absolute paths allow launching the older binary in its own cwd.
config = source / "webserver/games.d/bcrawl-local.yaml"
temp = config.with_suffix(".tmp")
temp.write_text(json.dumps({"games": [entry]}, indent=2) + "\n")
temp.replace(config)
print(f"Installed {entry['id']} in {config}")
