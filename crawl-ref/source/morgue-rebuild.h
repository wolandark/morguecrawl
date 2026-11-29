/**
 * @file
 * @brief Rebuild an approximate character from a morgue text file.
**/
#pragma once

#include "newgame-def.h"

// Parse the morgue and fill in name/species/job/seed for the new game.
bool prepare_morgue_recovery(const string &path, newgame_def &choice);
void snapshot_for_morgue(const string &name);
// Apply XL, stats, skills, god, gold, mutations, inventory and depth to the
// freshly created character.
void morgue_rebuild_apply();
