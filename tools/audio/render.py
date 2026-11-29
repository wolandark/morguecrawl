"""Render the WebTiles ambient loops from seeded oscillators and filtered noise."""
import argparse
import subprocess
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from scipy import signal

ROOT = Path(__file__).resolve().parents[2]
MUSIC = ROOT / "crawl-ref/source/webserver/static/music"
RATE = 48_000
TAU = 2 * np.pi


@dataclass(frozen=True)
class Room:
    seed: int
    root_hz: float
    voices: tuple  # (frequency ratio, relative level, stereo pan)
    air_band: tuple
    metal_hz: tuple
    event_gap: tuple  # seconds between the beginnings of distant events
    water: bool
    decay: float  # seconds for the cavern impulse to decay by 60 dB
    wet: float


ROOMS = {
    "lobby": Room(81427, 73.42, ((1, .85, 0), (1.5, .32, -.22),
                  (2.003, .18, .30), (2.378, .11, -.39)), (96, 740),
                  (194, 310), (14, 29), False, 2.7, .17),
    "dungeon": Room(328901, 49, ((1, .85, 0), (1.498, .31, .23),
                    (2.007, .23, -.37), (2.242, .08, .41)), (65, 470),
                    (139, 245), (10, 25), True, 4.4, .24),
}


def drift(rng, t, gap):
    """Smoothly join random levels, with independent, irregular knot spacing."""
    knots = [0.]
    while knots[-1] <= t[-1]:
        knots.append(knots[-1] + rng.uniform(*gap))
    levels = rng.uniform(-1, 1, len(knots))
    # Interpolate the knot index first so each segment can use a raised cosine.
    index = np.interp(t, knots, np.arange(len(knots)))
    left = index.astype(int)
    blend = .5 - .5 * np.cos(np.pi * (index - left))
    return levels[left] + blend * (levels[left + 1] - levels[left])


def air(rng, n, band):
    sos = signal.butter(2, band, fs=RATE, btype="bandpass", output="sos")
    noise = signal.sosfilt(sos, rng.standard_normal(n, dtype=np.float32))
    return noise / np.sqrt(np.mean(noise**2))


def pan(mix, voice, position):
    angle = (position + 1) * np.pi / 4
    mix[:, 0] += voice * np.cos(angle)
    mix[:, 1] += voice * np.sin(angle)


def render(room, seed, seconds):
    rng = np.random.default_rng(seed)
    frames = round(seconds * RATE)
    overlap = min(8 * RATE, frames // 4)
    n = frames + overlap
    t = np.arange(n) / RATE
    # Modulation envelopes change on a scale of seconds. Sample at 20 Hz.
    knots = np.arange(0, t[-1] + .1, .05)

    def envelope(gap):
        return np.interp(t, knots, drift(rng, knots, gap))

    mix = np.zeros((n, 2), dtype=np.float32)
    for i, (ratio, level, position) in enumerate(room.voices):
        hz = room.root_hz * ratio * (1 + .0013 * envelope((8, 22)))
        phase = np.cumsum(hz) * (TAU / RATE) + rng.uniform(0, TAU)
        shade = (.5 + .5 * envelope((10, 30))) ** 2
        voice = (np.sin(phase) + (.11 + .21 * shade) * np.sin(2 * phase + .6)
                 + .065 * np.sin(3 * phase + 1.2))
        # Keep the foundation audible while higher partials emerge and recede.
        floor = .54 if i == 0 else .07
        pan(mix, level * (floor + shade) * voice, position)

    for ch in range(2):
        mix[:, ch] += .055 * (.65 + .35 * envelope((3, 15))) * air(rng, n, room.air_band)

    # Place events on a circle so the last tail can also reach the first frame.
    events = np.zeros((frames, 2), dtype=np.float32)
    start = rng.uniform(0, room.event_gap[0])
    while start < seconds:
        metallic = rng.random() < .47
        duration = rng.uniform(3, 8) if metallic else rng.uniform(.8, 3.6)
        local = np.arange(round(duration * RATE)) / RATE
        if metallic:
            hz = rng.uniform(*room.metal_hz)
            voice = np.zeros_like(local)
            for ratio, strength in ((1, 1), (1.43, .43), (2.71, .22), (4.19, .08)):
                voice += strength * np.sin(TAU * hz * ratio * local + rng.uniform(0, TAU)) * np.exp(-local * ratio * .67)
            voice *= .16 * (1 - np.exp(-local / .28))
        elif room.water:
            # A tiny pitched cavity, heard through stone rather than as a sharp tick.
            hz = rng.uniform(430, 870)
            phase = TAU * hz * (local + .032 * np.exp(-local / .042))
            voice = .15 * np.sin(phase) * (1 - np.exp(-local / .025)) * np.exp(-local / .16)
        else:
            voice = .08 * air(rng, len(local), (240, 1100)) * np.sin(np.pi * local / duration)**2
        voice *= np.minimum(1, (duration - local) / .14)
        event = np.zeros((len(local), 2), dtype=np.float32)
        pan(event, voice * rng.uniform(.6, 1), rng.uniform(-.83, .83))
        offset = round(start * RATE) % frames
        head = min(len(event), frames - offset)
        events[offset:offset + head] += event[:head]
        events[:len(event) - head] += event[head:]
        start += rng.uniform(*room.event_gap)

    # Join the continuous bed at full level. The last sample leads directly
    # into the extra rendered tail used at the beginning of the export.
    blend = (.5 - .5 * np.cos(np.linspace(0, np.pi, overlap)))[:, None]
    mix[:overlap] = mix[frames:] * (1 - blend) + mix[:overlap] * blend
    mix = mix[:frames]
    mix += events
    mono = np.mean(mix, axis=1) + np.mean(events, axis=1)
    for ch in range(2):
        tail = np.arange(round(room.decay * RATE)) / RATE
        impulse = air(rng, len(tail), (70, 1450)) * np.exp(-6.91 * tail / room.decay)
        impulse[:round(.038 * RATE)] = 0
        impulse /= np.sqrt(np.sum(impulse**2))
        wet = signal.oaconvolve(mono, impulse.astype(np.float32))
        wet[:len(impulse)-1] += wet[frames:]
        reflected = wet[:frames]
        mix[:, ch] += room.wet * np.std(mono) / np.std(reflected) * reflected

    # Put the codec boundary at a quiet, nearly flat crossing in both channels.
    # A 25-millisecond taper here keeps Vorbis edge padding inaudible.
    edge = RATE // 40
    window = mix[:8 * RATE]
    slope = np.diff(window, axis=0, prepend=window[:1])
    score = np.max(np.abs(window), axis=1) + 12 * np.max(np.abs(slope), axis=1)
    crossing = edge + np.argmin(score[edge:-edge])
    mix = np.roll(mix, -crossing, axis=0)
    taper = np.sin(np.linspace(0, np.pi / 2, edge))[:, None] ** 2
    mix[:edge] *= taper
    mix[-edge:] *= taper[::-1]

    # Same perceived role across scenes, with headroom for combat and the UI.
    mix *= min(.066 / np.sqrt(np.mean(mix**2)), .44 / np.max(np.abs(mix)))
    assert np.isfinite(mix).all() and mix.shape == (frames, 2)
    assert np.max(np.abs(mix[0] - mix[-1])) < .015, "Unexpected loop-boundary transient"
    return np.ascontiguousarray(mix, dtype="<f4")


def check_vorbis_loop(path, frames):
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path),
                                   "-f", "f32le", "-"])
    decoded = np.frombuffer(pcm, dtype="<f4").reshape(-1, 2)
    assert len(decoded) == frames, "Vorbis frame count changed"
    around_join = np.concatenate([decoded[-RATE:], decoded[:RATE]])
    typical_steps = np.quantile(np.abs(np.diff(around_join, axis=0)), .99, axis=0)
    seam = np.abs(decoded[0] - decoded[-1])
    assert np.all(seam < typical_steps), f"Vorbis loop seam too steep: {seam}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("rooms", nargs="*", metavar="ROOM", help=", ".join(ROOMS))
    parser.add_argument("--seed", type=int, help="override the preset seed")
    parser.add_argument("--seconds", type=int, default=180)
    parser.add_argument("--masters", type=Path, default=Path(__file__).parent / "masters")
    parser.add_argument("--ogg", type=Path, default=MUSIC)
    args = parser.parse_args()
    names = args.rooms or ROOMS
    if set(names) - ROOMS.keys() or args.seconds < 16:
        parser.error("choose a listed room and at least 16 seconds")
    for directory in (args.masters, args.ogg):
        directory.mkdir(parents=True, exist_ok=True)
    for name in names:
        room = ROOMS[name]
        seed = room.seed if args.seed is None else args.seed
        audio = render(room, seed, args.seconds)
        wav = args.masters / (name + ".wav")
        ogg = args.ogg / (name + ".ogg")
        ffmpeg = ["ffmpeg", "-nostdin", "-v", "error", "-y", "-bitexact"]
        subprocess.run(ffmpeg + ["-f", "f32le", "-ar", str(RATE), "-ac", "2",
                       "-i", "-", "-c:a", "pcm_s24le", "-bitexact", str(wav)],
                       input=memoryview(audio).cast("B"), check=True)
        subprocess.run(ffmpeg + ["-i", str(wav), "-c:a", "libvorbis", "-q:a", "5",
                       "-bitexact", str(ogg)], check=True)
        check_vorbis_loop(ogg, len(audio))
        print(f"{name}: seed {seed}, {len(audio)} stereo frames, {wav}, {ogg}", flush=True)


if __name__ == "__main__":
    main()
