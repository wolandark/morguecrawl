# Doors, stairs, altars and common items

The browser comparison shows the same wizard test room on Dungeon:1 at game time 593.2. At 100% zoom each tile occupies 29 screen pixels. The room includes five door states, two stair directions, two escape hatches, five altars and nine items. The inventory check covered a hand axe, animal skin and a cloak.

[Before](objects-before.png) · [After](objects-after.png) · [Object sheet](objects.png) · [Joined gates](gates.png)

## Coverage

The single mapping adds 194 feature tile names and 91 item tile names. The features include connected gates in both orientations, transparent and Crypt doors, branch-specific stairs, hatches, and altar variants. The common item selection includes plain and enchanted early equipment, stones and poisoned darts, gold quantities, all 23 potion appearances, and 12 scroll tiles. The original potion-type labels still overlay the new bottles. Unmapped equipment and artefacts use the original DCSS art.

Each PNG is 64 × 64 and uses nearest-neighbour enlargement of a 32 × 32 pixel grid. The validator checks the palette, alpha, alignment and gate joins. The Jiyva altar changes shape between its twelve frames. Gold piles use the generated coin with counts matching the original quantity tiles.

## Files in this phase

Paths are relative to `webserver/game_data/static/`.

```text
cell_renderer.js
pixi_view.js
tiles-new/features/dngn_abyssal_stair.png
tiles-new/features/dngn_altar_ashenzari.png
tiles-new/features/dngn_altar_beogh.png
tiles-new/features/dngn_altar_cheibriados.png
tiles-new/features/dngn_altar_dithmenos.png
tiles-new/features/dngn_altar_dithmenos_1.png
tiles-new/features/dngn_altar_dithmenos_2.png
tiles-new/features/dngn_altar_dithmenos_3.png
tiles-new/features/dngn_altar_ecumenical.png
tiles-new/features/dngn_altar_elyvilon.png
tiles-new/features/dngn_altar_fedhas.png
tiles-new/features/dngn_altar_gozag.png
tiles-new/features/dngn_altar_gozag_1.png
tiles-new/features/dngn_altar_gozag_2.png
tiles-new/features/dngn_altar_hepliaklqana.png
tiles-new/features/dngn_altar_hepliaklqana_1.png
tiles-new/features/dngn_altar_hepliaklqana_2.png
tiles-new/features/dngn_altar_hepliaklqana_3.png
tiles-new/features/dngn_altar_hepliaklqana_4.png
tiles-new/features/dngn_altar_hepliaklqana_5.png
tiles-new/features/dngn_altar_ignis.png
tiles-new/features/dngn_altar_jiyva.png
tiles-new/features/dngn_altar_jiyva_1.png
tiles-new/features/dngn_altar_jiyva_10.png
tiles-new/features/dngn_altar_jiyva_11.png
tiles-new/features/dngn_altar_jiyva_2.png
tiles-new/features/dngn_altar_jiyva_3.png
tiles-new/features/dngn_altar_jiyva_4.png
tiles-new/features/dngn_altar_jiyva_5.png
tiles-new/features/dngn_altar_jiyva_6.png
tiles-new/features/dngn_altar_jiyva_7.png
tiles-new/features/dngn_altar_jiyva_8.png
tiles-new/features/dngn_altar_jiyva_9.png
tiles-new/features/dngn_altar_kikubaaqudgha.png
tiles-new/features/dngn_altar_lugonu.png
tiles-new/features/dngn_altar_makhleb.png
tiles-new/features/dngn_altar_makhleb_1.png
tiles-new/features/dngn_altar_makhleb_2.png
tiles-new/features/dngn_altar_makhleb_3.png
tiles-new/features/dngn_altar_makhleb_4.png
tiles-new/features/dngn_altar_makhleb_5.png
tiles-new/features/dngn_altar_makhleb_6.png
tiles-new/features/dngn_altar_makhleb_7.png
tiles-new/features/dngn_altar_nemelex_xobeh.png
tiles-new/features/dngn_altar_nemelex_xobeh_1.png
tiles-new/features/dngn_altar_nemelex_xobeh_2.png
tiles-new/features/dngn_altar_nemelex_xobeh_3.png
tiles-new/features/dngn_altar_nemelex_xobeh_4.png
tiles-new/features/dngn_altar_okawaru.png
tiles-new/features/dngn_altar_pakellas.png
tiles-new/features/dngn_altar_pakellas_1.png
tiles-new/features/dngn_altar_pakellas_2.png
tiles-new/features/dngn_altar_pakellas_3.png
tiles-new/features/dngn_altar_qazlal.png
tiles-new/features/dngn_altar_qazlal_1.png
tiles-new/features/dngn_altar_qazlal_2.png
tiles-new/features/dngn_altar_ru.png
tiles-new/features/dngn_altar_shining_one.png
tiles-new/features/dngn_altar_sif_muna.png
tiles-new/features/dngn_altar_sif_muna_1.png
tiles-new/features/dngn_altar_sif_muna_2.png
tiles-new/features/dngn_altar_sif_muna_3.png
tiles-new/features/dngn_altar_trog.png
tiles-new/features/dngn_altar_uskayaw.png
tiles-new/features/dngn_altar_vehumet.png
tiles-new/features/dngn_altar_vehumet_1.png
tiles-new/features/dngn_altar_wu_jian.png
tiles-new/features/dngn_altar_xom.png
tiles-new/features/dngn_altar_xom_1.png
tiles-new/features/dngn_altar_xom_2.png
tiles-new/features/dngn_altar_xom_3.png
tiles-new/features/dngn_altar_xom_4.png
tiles-new/features/dngn_altar_xom_5.png
tiles-new/features/dngn_altar_xom_6.png
tiles-new/features/dngn_altar_xom_7.png
tiles-new/features/dngn_altar_yredelemnul.png
tiles-new/features/dngn_altar_zin.png
tiles-new/features/dngn_altar_zin_1.png
tiles-new/features/dngn_altar_zin_2.png
tiles-new/features/dngn_altar_zin_3.png
tiles-new/features/dngn_altar_zin_4.png
tiles-new/features/dngn_altar_zin_5.png
tiles-new/features/dngn_broken_clear_door.png
tiles-new/features/dngn_broken_door.png
tiles-new/features/dngn_broken_door_crypt.png
tiles-new/features/dngn_closed_clear_door.png
tiles-new/features/dngn_closed_door.png
tiles-new/features/dngn_closed_door_crypt.png
tiles-new/features/dngn_escape_hatch_down.png
tiles-new/features/dngn_escape_hatch_up.png
tiles-new/features/dngn_exit_dungeon.png
tiles-new/features/dngn_fleshy_orifice.png
tiles-new/features/dngn_fleshy_orifice_1.png
tiles-new/features/dngn_fleshy_orifice_2.png
tiles-new/features/dngn_gate_broken_clear_left.png
tiles-new/features/dngn_gate_broken_clear_middle.png
tiles-new/features/dngn_gate_broken_clear_right.png
tiles-new/features/dngn_gate_broken_left.png
tiles-new/features/dngn_gate_broken_left_crypt.png
tiles-new/features/dngn_gate_broken_middle.png
tiles-new/features/dngn_gate_broken_middle_crypt.png
tiles-new/features/dngn_gate_broken_right.png
tiles-new/features/dngn_gate_broken_right_crypt.png
tiles-new/features/dngn_gate_closed_clear_left.png
tiles-new/features/dngn_gate_closed_clear_middle.png
tiles-new/features/dngn_gate_closed_clear_right.png
tiles-new/features/dngn_gate_closed_left.png
tiles-new/features/dngn_gate_closed_left_crypt.png
tiles-new/features/dngn_gate_closed_middle.png
tiles-new/features/dngn_gate_closed_middle_crypt.png
tiles-new/features/dngn_gate_closed_right.png
tiles-new/features/dngn_gate_closed_right_crypt.png
tiles-new/features/dngn_gate_open_clear_left.png
tiles-new/features/dngn_gate_open_clear_middle.png
tiles-new/features/dngn_gate_open_clear_right.png
tiles-new/features/dngn_gate_open_left.png
tiles-new/features/dngn_gate_open_left_crypt.png
tiles-new/features/dngn_gate_open_middle.png
tiles-new/features/dngn_gate_open_middle_crypt.png
tiles-new/features/dngn_gate_open_right.png
tiles-new/features/dngn_gate_open_right_crypt.png
tiles-new/features/dngn_gate_runed_clear_left.png
tiles-new/features/dngn_gate_runed_clear_middle.png
tiles-new/features/dngn_gate_runed_clear_right.png
tiles-new/features/dngn_gate_runed_left.png
tiles-new/features/dngn_gate_runed_middle.png
tiles-new/features/dngn_gate_runed_right.png
tiles-new/features/dngn_gate_sealed_clear_left.png
tiles-new/features/dngn_gate_sealed_clear_middle.png
tiles-new/features/dngn_gate_sealed_clear_right.png
tiles-new/features/dngn_gate_sealed_left.png
tiles-new/features/dngn_gate_sealed_middle.png
tiles-new/features/dngn_gate_sealed_right.png
tiles-new/features/dngn_metal_stairs_down.png
tiles-new/features/dngn_metal_stairs_up.png
tiles-new/features/dngn_one_way_stairs_down.png
tiles-new/features/dngn_one_way_stairs_up.png
tiles-new/features/dngn_open_clear_door.png
tiles-new/features/dngn_open_door.png
tiles-new/features/dngn_open_door_crypt.png
tiles-new/features/dngn_runed_clear_door.png
tiles-new/features/dngn_runed_door.png
tiles-new/features/dngn_sealed_clear_door.png
tiles-new/features/dngn_sealed_door.png
tiles-new/features/dngn_sealed_stairs_down.png
tiles-new/features/dngn_sealed_stairs_up.png
tiles-new/features/dngn_shoals_stairs_down.png
tiles-new/features/dngn_shoals_stairs_up.png
tiles-new/features/dngn_slimy_stairs_down.png
tiles-new/features/dngn_slimy_stairs_up.png
tiles-new/features/dngn_stone_stairs_down.png
tiles-new/features/dngn_stone_stairs_up.png
tiles-new/features/dngn_unknown_altar.png
tiles-new/features/dngn_vgate_broken_clear_down.png
tiles-new/features/dngn_vgate_broken_clear_middle.png
tiles-new/features/dngn_vgate_broken_clear_up.png
tiles-new/features/dngn_vgate_broken_down.png
tiles-new/features/dngn_vgate_broken_down_crypt.png
tiles-new/features/dngn_vgate_broken_middle.png
tiles-new/features/dngn_vgate_broken_middle_crypt.png
tiles-new/features/dngn_vgate_broken_up.png
tiles-new/features/dngn_vgate_broken_up_crypt.png
tiles-new/features/dngn_vgate_closed_clear_down.png
tiles-new/features/dngn_vgate_closed_clear_middle.png
tiles-new/features/dngn_vgate_closed_clear_up.png
tiles-new/features/dngn_vgate_closed_down.png
tiles-new/features/dngn_vgate_closed_down_crypt.png
tiles-new/features/dngn_vgate_closed_middle.png
tiles-new/features/dngn_vgate_closed_middle_crypt.png
tiles-new/features/dngn_vgate_closed_up.png
tiles-new/features/dngn_vgate_closed_up_crypt.png
tiles-new/features/dngn_vgate_open_clear_down.png
tiles-new/features/dngn_vgate_open_clear_middle.png
tiles-new/features/dngn_vgate_open_clear_up.png
tiles-new/features/dngn_vgate_open_down.png
tiles-new/features/dngn_vgate_open_down_crypt.png
tiles-new/features/dngn_vgate_open_middle.png
tiles-new/features/dngn_vgate_open_middle_crypt.png
tiles-new/features/dngn_vgate_open_up.png
tiles-new/features/dngn_vgate_open_up_crypt.png
tiles-new/features/dngn_vgate_runed_clear_down.png
tiles-new/features/dngn_vgate_runed_clear_middle.png
tiles-new/features/dngn_vgate_runed_clear_up.png
tiles-new/features/dngn_vgate_runed_down.png
tiles-new/features/dngn_vgate_runed_middle.png
tiles-new/features/dngn_vgate_runed_up.png
tiles-new/features/dngn_vgate_sealed_clear_down.png
tiles-new/features/dngn_vgate_sealed_clear_middle.png
tiles-new/features/dngn_vgate_sealed_clear_up.png
tiles-new/features/dngn_vgate_sealed_down.png
tiles-new/features/dngn_vgate_sealed_middle.png
tiles-new/features/dngn_vgate_sealed_up.png
tiles-new/features/dngn_zot_stairs_down.png
tiles-new/features/dngn_zot_stairs_up.png
tiles-new/items/arm_animal_skin.png
tiles-new/items/arm_boots.png
tiles-new/items/arm_buckler.png
tiles-new/items/arm_buckler_magic.png
tiles-new/items/arm_cloak.png
tiles-new/items/arm_gloves.png
tiles-new/items/arm_leather_armour.png
tiles-new/items/arm_leather_armour_magic.png
tiles-new/items/arm_ring_mail.png
tiles-new/items/arm_ring_mail_magic.png
tiles-new/items/arm_robe.png
tiles-new/items/arm_robe_magic.png
tiles-new/items/arm_scale_mail.png
tiles-new/items/gold01.png
tiles-new/items/gold02.png
tiles-new/items/gold03.png
tiles-new/items/gold04.png
tiles-new/items/gold05.png
tiles-new/items/gold06.png
tiles-new/items/gold07.png
tiles-new/items/gold08.png
tiles-new/items/gold09.png
tiles-new/items/gold10.png
tiles-new/items/gold16.png
tiles-new/items/gold19.png
tiles-new/items/gold23.png
tiles-new/items/gold25.png
tiles-new/items/mi_dart_poisoned.png
tiles-new/items/mi_stone.png
tiles-new/items/potion_offset.png
tiles-new/items/potion_offset_1.png
tiles-new/items/potion_offset_10.png
tiles-new/items/potion_offset_11.png
tiles-new/items/potion_offset_12.png
tiles-new/items/potion_offset_13.png
tiles-new/items/potion_offset_14.png
tiles-new/items/potion_offset_15.png
tiles-new/items/potion_offset_16.png
tiles-new/items/potion_offset_17.png
tiles-new/items/potion_offset_18.png
tiles-new/items/potion_offset_19.png
tiles-new/items/potion_offset_2.png
tiles-new/items/potion_offset_20.png
tiles-new/items/potion_offset_21.png
tiles-new/items/potion_offset_22.png
tiles-new/items/potion_offset_3.png
tiles-new/items/potion_offset_4.png
tiles-new/items/potion_offset_5.png
tiles-new/items/potion_offset_6.png
tiles-new/items/potion_offset_7.png
tiles-new/items/potion_offset_8.png
tiles-new/items/potion_offset_9.png
tiles-new/items/scr_blinking.png
tiles-new/items/scr_enchant_armour.png
tiles-new/items/scr_enchant_weapon.png
tiles-new/items/scr_fear.png
tiles-new/items/scr_fog.png
tiles-new/items/scr_identify.png
tiles-new/items/scr_immolation.png
tiles-new/items/scr_noise.png
tiles-new/items/scr_poison.png
tiles-new/items/scr_revelation.png
tiles-new/items/scr_teleportation.png
tiles-new/items/scroll.png
tiles-new/items/thelm_helm.png
tiles-new/items/wpn_club.png
tiles-new/items/wpn_club_magic.png
tiles-new/items/wpn_dagger.png
tiles-new/items/wpn_dagger_magic.png
tiles-new/items/wpn_falchion.png
tiles-new/items/wpn_falchion_magic.png
tiles-new/items/wpn_flail.png
tiles-new/items/wpn_flail_magic.png
tiles-new/items/wpn_hand_axe.png
tiles-new/items/wpn_hand_axe_magic.png
tiles-new/items/wpn_mace.png
tiles-new/items/wpn_mace_magic.png
tiles-new/items/wpn_short_sword.png
tiles-new/items/wpn_short_sword_magic.png
tiles-new/items/wpn_shortbow.png
tiles-new/items/wpn_sling.png
tiles-new/items/wpn_spear.png
tiles-new/items/wpn_spear_magic.png
tiles-new/items/wpn_whip.png
tiles-new/mapping.json
tiles-new/review/gates.png
tiles-new/review/objects-after.png
tiles-new/review/objects-before.png
tiles-new/review/objects.png
tiles-new/review/step-3.md
tiles-new/validate.py
```

## Image prompts

The built-in image generator produced the source sheets with transparent background enabled. Each prompt starts with the following style guide verbatim.

> Clean dark-fantasy pixel art. Light every figure from the top left. Use a limited palette, crisp pixel clusters, a clear dark outline and a transparent background. Center each figure in its grid cell with its feet on the same baseline.

The doors, stairs, altar, gear, potion, scroll and enchanted equipment prompts continue with this shared paragraph.

> A production sprite sheet for Dungeon Crawl Stone Soup viewed from above and slightly from the front, straight-on and orthographic. Strict regular grid. Identical square cell dimensions, exactly one centered isolated complete object per cell, clearly separated by generously transparent margins on all sides. No lettering, labels, cell dividers, scenery, ground, shadows outside silhouettes or decorative framing. Compose as true 32x32 retro pixel icons with broad decisive color clusters, readable at 1x.

### Doors

4 columns x 4 rows, square atlas. Show all 16 entries in this exact row-major order. Each is a single front-facing dungeon doorway, no ground, styled within same squat stone jamb footprint. Row 1: closed iron-braced oak door; same open oak door swung aside with clear transparent passage; same closed warned door marked by a big glowing cyan rune; same closed sealed door crossed by thick red chains. Row 2: broken oak doorway, splintered planks and an open passage; closed see-through barred portcullis with visible gaps; fully lifted portcullis with empty passage; closed iron portcullis with luminous turquoise warning rune and gaps. Row 3: sealed barred door with red crossed chains and gaps; broken portcullis bent upwards; closed gothic crypt door bone-white skull carved into stone; open crypt doorway showing transparent passage. Row 4: broken crypt door rubble; fleshy closed magical orifice red membranous folds; fleshy open orifice wide black aperture; ruined fleshy opening torn apart with a clear passage.

### Stairs

6 columns x 3 rows, wide 2:1 image, 18 icons. Design stairways using old video game up/down language: UP is a freestanding raised flight with exposed masonry side and a bright landing at top. DOWN is a recessed stairwell cut into earth with a stone curb, steps dwindling into black hole. All staircases an oblique side view to see ascending vs descending; a physical staircase only, no signs, no arrows. Row 1: gray stone DOWN stairwell; gray stone UP stairs; wood escape hatch with ladder DOWN into black hole; wooden ladder UP rising from ground; sea-blue shell stone DOWN stairwell; sea-blue shell stone UP steps. Row 2: iron metal DOWN stairwell; iron metal UP steps; violet draconic stone DOWN stairwell; violet draconic stone UP steps; lime slime covered DOWN stairwell; lime slime covered UP steps. Row 3: blocked UP stairs barred with red chains; blocked DOWN stairwell barred with red chains; one-way UP stairs with golden raised threshold; one-way DOWN stairwell with golden threshold; chaotic violet spiral abyssal staircase; dungeon exit, golden daylight shining through an ancient stone arch.

### Altars1

4 by 4 square sheet of 16 separate ancient religious altars on squat stone plinths with prominent iconic silhouettes. Strict row-major subjects. Row 1: Zin lawful white marble silver scales; the Shining One brilliant gold sunburst on ivory; Kikubaaqudgha bleached skulls above black obsidian; Yredelemnul purple-black basalt funerary obelisk. Row 2: Xom grinning two-tone carnival mask; Vehumet magenta crystal with destructive magic; Okawaru crossed iron swords over bronze shield; Makhleb brazier with demonic red flame. Row 3: Sif Muna open azure spellbook; Trog notched bloodied great axe embedded in a stump; Nemelex Xobeh fanned ornate purple playing cards; Elyvilon white feathered wings. Row 4: Lugonu corrupted fractured violet stone vortex; Beogh rough tusked orc head idol; Jiyva translucent lime green gelatinous mound on dark plinth; Fedhas lush plant with white blossoms on mossy stump.

### Altars2

4 columns by 3 rows, 12 religious altar icons, front overhead view. Row 1: Cheibriados bronze hourglass; Ashenzari shattered dark tablet tightly bound by silver chains; Dithmenos hooded shadow effigy with violet eyes; Gozag small golden shrine piled with coins. Row 2: Qazlal lightning bolt emerging from storm cloud on stone plinth; Ru stone sacrificial palm with red wound; Pakellas bronze arcane apparatus with turquoise crystal; Uskayaw ruby dancing mask with sweeping gold ribbons. Row 3: Hepliaklqana weathered sandstone ancestor bust; Wu Jian three distinct curved jade swords; Ignis a dying orange ember in a cracked iron brazier; mysterious ecumenical altar plain weatherworn stone with an obscured neutral symbol and a gray drape.

### Gear

6 columns x 4 rows, 24 distinct loose dungeon loot icons. Each centered on transparent. Worn practical equipment resting on a diagonal, bright edge highlights, simple broad chunky silhouettes. Row 1: plain steel dagger; straight short sword; oak club; heavy flanged iron mace; single-bit hand axe; long ash spear. Row 2: leather cord sling; strung shortbow; curved falchion; iron chain flail; coiled leather whip; single round smooth throwing stone. Row 3: sleeveless brown leather armor; folded blue cloth robe; iron ring mail shirt; overlapping steel scale mail; round wood buckler; brown leather boots pair. Row 4: rough animal pelt; pair of leather gloves; plain iron helmet; hunter's cloak deep green; three poison-tipped green throwing darts; a single round hammered gold coin at slight oblique angle with a thick visible raised rim.

### Potions

6 columns x 4 rows, 24 separate icons. First 23 icons are squat potion bottles upright with a cork stopper, no words or labels, distinct bottle silhouettes and a glint of glass, filled with liquid exactly as specified. Last is a mysterious altar. Row 1: plain unknown colorless glass bottle; brilliant royal blue bottle; jet black potion with silver rim; metallic silver bottle; cyan vial; magenta bottle. Row 2: orange vial; very dark smoky bottle; ruby red flask; yellow potion; emerald green bottle; brown potion. Row 3: pink flask; white milky bottle; pale green bubbly potion with big bubbles; cloudy gray potion; sparkling effervescent light blue; copper fizzy with many bubbles. Row 4: ornate golden potion; murky swamp green; puce dusty brownish-purple; deep wine violet-red; sky blue potion; final icon instead of potion is an ANONYMOUS altar, a mysterious dark gray stone monolith with a gray veil and no insignia.

### Scrolls

4 columns x 3 rows of 12 distinct magic scroll icons exactly. Each a parchment open scroll with curled ends, a single bold highly legible magical sigil occupying its face, no words. Row 1: unidentified warm parchment scroll tied shut with plain brown cord (only closed scroll); identify yellow scroll with large eye; teleportation purple scroll with curved teleport arrow; fear blue scroll with frightened skull. Row 2: noise gray scroll with sound waves; enchant weapon mint scroll with a blade; enchant armour mint scroll with a shield; blinking violet scroll with tiny blink star. Row 3: fog blue scroll with pale cloud; revelation golden scroll with compass rose; immolation dark red scroll with bright flame; poison ochre scroll with green venom droplet.

### Enchanted

Four columns by three rows of twelve isolated enchanted equipment icons. Each has one conspicuous blue-white magical inlay and a little turquoise glint on metal, a sturdy profile, and excellent silhouette at native 32-pixel size. Keep generous empty padding inside each cell. Row 1: a small runed dagger, a longer straight short sword, a heavy flanged iron mace with azure runes, a single-bladed hand axe. Row 2: a long ash spear, short wooden club with runic bands, curved falchion, spiked flail attached by chain. Row 3: an enchanted brown leather jerkin with bright stitching, an enchanted dark violet robe with celestial embroidery, a round wooden buckler with an arcane central boss, iron ring-mail shirt with blue runic clasp.

### Gates

Production sheet of fourteen WIDE HORIZONTAL GATES for the approved dark fantasy tile set. Overall atlas is almost square, composed of TWO columns and SEVEN rows. Each entry is a single extra-wide, low rectangular gateway spanning three square floor tiles across (3:1 width to height). All entries separated by wide strips of fully transparent background. Straight-on view. Continuous horizontal stone lintel, only two outer jambs, parallel iron bands and repeatable center span. The OPEN state must have a clear transparent interior. Large simple chunky stone blocks. Exact row order left then right: row 1 closed iron-braced oak gate / same oak gate swung OPEN with transparent passage; row 2 closed oak gate with luminous cyan warning runes / closed oak gate barred by red seals and chains; row 3 splintered broken oak gate / closed see-through iron portcullis; row 4 open fully lifted portcullis / barred portcullis with cyan warning runes; row 5 iron bars bound in red sealing chains / broken bent bars portcullis raised; row 6 closed gray crypt gate with bone skulls / open crypt gate with transparent opening; row 7 broken crumbling crypt gate / a plain disused stone lintel. No captions, no grid lines, no individual repeated arched doors. Two long objects across each of seven rows.
