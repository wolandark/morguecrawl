# Remaining monster sprites

[Before](bestiary-before.png) · [After](bestiary-after.png) · [Monster sheet at 32 pixels per tile](bestiary.png)

The two browser captures show the same room at turn 676.4 on Dungeon:1. At 100% map zoom, a tile occupied 29 screen pixels. The twelve monsters are an orc warrior, ogre, troll, eight-headed hydra, yak, adder, ice beast, hound, orc priest, wight, centaur and wyvern. The before image includes the previously approved player, terrain and items.

## Art and coverage

Image generation produced 50 reference-guided sheets using the [approved style guide](../STYLE.md). The new mappings cover 1,553 monster frames and 1,084 additional tiles for bodies, equipment-compatible bases, tentacle overlays and other composite parts. These are tile counts. One creature can have many frames. There are 860 colour variants derived from generated art, including Pandemonium lord parts. Sensed monsters keep their threat indicators. Player ghosts use their race bodies and the game's equipment layers. Dancing weapons and haunted armour retain the item selected by the game.

The runtime loads 11 sheets. To add a sprite, put a square PNG under `tiles-new/` and assign its path to the DCSS name in `mapping.json`. A packed entry such as `monsters/actors-01.png#2,3` selects column 2 and row 3, counted from zero, on a 64-pixel grid. A missing image or an invalid frame uses the original DCSS tile.

## Checks

- Cut 2,637 single sprites, verified that each matched its packed frame byte for byte, and ran `python tiles-new/validate.py` on all 2,989 mappings. Whole actors share a centered baseline. All 1,373 attachment or connected frames matched the corresponding native opacity mask at the target size.
- In Chromium, resolved every mapping using the live client's atlas names and checked all 2,989 source rectangles against the images passed to the drawing context. All twelve monsters in the room drew their expected packed frames. Each of their twelve map cells changed between screenshots.
- Exercised an unmapped tile, a missing PNG and an out-of-bounds frame. Each selected the original draw path. A valid frame from the same test still rendered. The classic client also opened the saved room.
- The local server on port 8080 served the updated mapping, loader and monster sheet. The screenshots used an isolated game so the comparison could be repeated without moving a player in their regular save.

## Original tiles retained intentionally

DCSS uses `MONS_PROGRAM_BUG` and the following eight names for its error graphic. They remain available as diagnostics.

```text
MONS_KRAKEN_TENTACLE_SEGMENT_E_NE
MONS_KRAKEN_TENTACLE_SEGMENT_E_SE
MONS_KRAKEN_TENTACLE_SEGMENT_N_NE
MONS_KRAKEN_TENTACLE_SEGMENT_N_NW
MONS_KRAKEN_TENTACLE_SEGMENT_S_SE
MONS_KRAKEN_TENTACLE_SEGMENT_S_SW
MONS_KRAKEN_TENTACLE_SEGMENT_W_NW
MONS_KRAKEN_TENTACLE_SEGMENT_W_SW
```

Five mutant-beast layers are fully transparent in DCSS. Painting them would give a beast a part it has yet to grow. These are `MUTANT_BEAST_WING_BASE_4`, `MUTANT_BEAST_HORN`, `MUTANT_BEAST_HORN_1`, `MUTANT_BEAST_HORN_2` and `MUTANT_BEAST_HORN_3`.

## Files changed

Paths are relative to `webserver/game_data/static/`.

```text
cell_renderer.js
pixi_view.js
sprite_overrides.js
tiles-new/mapping.json
tiles-new/monsters/actors-01.png
tiles-new/monsters/actors-02.png
tiles-new/monsters/actors-03.png
tiles-new/monsters/actors-04.png
tiles-new/monsters/actors-05.png
tiles-new/monsters/parts-01.png
tiles-new/monsters/parts-02.png
tiles-new/monsters/parts-03.png
tiles-new/monsters/parts-04.png
tiles-new/monsters/parts-05.png
tiles-new/monsters/parts-06.png
tiles-new/review/bestiary-before.png
tiles-new/review/bestiary-after.png
tiles-new/review/bestiary.png
tiles-new/review/step-4.md
tiles-new/validate.py
```
