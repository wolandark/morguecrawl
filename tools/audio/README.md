# WebTiles ambience

From the checkout root, run `python tools/audio/render.py`. The offline renderer uses NumPy, SciPy and FFmpeg with libvorbis. The checked-in recordings were made with NumPy 2.5.5, SciPy 1.18.1 and FFmpeg 9.0.2. Running the same toolchain with the same seed reproduces the files.

The default render writes 180-second, 48 kHz stereo 24-bit PCM masters to `tools/audio/masters/` and Vorbis files to `crawl-ref/source/webserver/static/music/`. WebTiles serves only the OGG files. All oscillators, filtered air, water, metal and room responses originate in the script.

```sh
python tools/audio/render.py dungeon --seed 58 --seconds 30 --masters /tmp/crawl-audio/wav --ogg /tmp/crawl-audio/ogg
```

Each `Room` preset specifies a seed, drone fundamental, partials and panning, air passband in Hz, metal frequency range in Hz, event spacing in seconds, type of environmental sound, reverb decay and wet level. To score another branch, add a preset, render it by name, and map the game's player-place string to that name in the WebTiles client.

The lobby button and the in-game Ambience button control the same playback preference for the current page. Playback follows the active room, through the main Dungeon in either edition. Leaving a scored location fades the bed out. Selecting Play on the existing music player switches to that track.
