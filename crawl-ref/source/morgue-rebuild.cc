/**
 * @file
 * @brief Rebuild an approximate character from a morgue text file.
 *
 * A morgue holds no game state, so this starts a new game with the same seed,
 * name, species and background, then sets everything the dump lists. Item
 * identification, the explored map and monsters are lost.
**/

#include "AppHdr.h"

#include "morgue-rebuild.h"

#include "syscalls.h"
#include <fstream>
#include "chardump.h"
#include "item-use.h"
#include "package.h"
#include <regex>

#include "branch.h"
#include "end.h"
#include "env.h"
#include "files.h"
#include "item-name.h"
#include "item-prop.h"
#include "items.h"
#include "item-status-flag-type.h"
#include "jobs.h"
#include "makeitem.h"
#include "message.h"
#include "mutation.h"
#include "options.h"
#include "player-equip.h"
#include "player.h"
#include "religion.h"
#include "skills.h"
#include "species.h"
#include "state.h"
#include "stringutil.h"
#include "wiz-dgn.h"
#include "wiz-you.h"

using std::ifstream;
using std::regex;
using std::regex_search;
using std::smatch;


struct rebuild_info
{
    uint64_t seed = 0;
    string name;
    species_type species = SP_UNKNOWN;
    job_type job = JOB_UNKNOWN;
    int xl = 1, next_pct = 0;
    int stats[NUM_STATS] = { -1, -1, -1 };
    int gold = -1;
    string god;
    int stars = 0;
    vector<pair<string, double>> skills;
    vector<string> mutations;
    vector<pair<string, string>> items; // name, annotation e.g. "(worn)"
    string branch;
    int depth = 0;
};

static rebuild_info _info;

static bool _grab_int(const string &line, const char *key, int &out)
{
    const size_t p = line.find(key);
    if (p == string::npos)
        return false;
    return sscanf(line.c_str() + p + strlen(key), " %d", &out) == 1;
}

static void _parse_morgue(const string &path, rebuild_info &r)
{
    ifstream in(path.c_str());
    if (!in)
        end(1, false, "Cannot read morgue: %s", path.c_str());

    static const regex re_title("^(.+?) the .+ \\((.+)\\)\\s+Turns:");
    static const regex re_god("God:\\s+([A-Za-z]+(?: [A-Za-z]+)*)(?:\\s+\\[([*.]+)\\])?");
    static const regex re_skill("^ [-+* ] Level (\\d+\\.\\d+)(?:\\([\\d.]+\\))? (.+?)\\s*$");
    static const regex re_item("^ [a-zA-Z] - (.+?)((?: \\([^)]*\\))*)\\s*$");
    static const regex re_place("^You (?:were|are) on level (\\d+) of the (.+)\\.");

    string line;
    bool in_inventory = false;
    smatch m;
    while (getline(in, line))
    {
        if (starts_with(line, "Game seed: "))
            sscanf(line.c_str() + 11, "%" SCNu64, &r.seed);
        else if (r.name.empty() && regex_search(line, m, re_title))
        {
            r.name = m[1];
            // "Minotaur Berserker" / "Deep Elf Arcane Marksman": try each split
            const vector<string> words = split_string(" ", m[2]);
            for (size_t k = 1; k < words.size(); ++k)
            {
                string sp, jb;
                for (size_t i = 0; i < words.size(); ++i)
                    (i < k ? sp : jb) += (i == 0 || i == k ? "" : " ") + words[i];
                const species_type s = species::from_str(sp);
                const job_type j = get_job_by_name(jb.c_str());
                if (s != SP_UNKNOWN && j != JOB_UNKNOWN)
                {
                    r.species = s;
                    r.job = j;
                    break;
                }
            }
        }
        else if (starts_with(line, "Inventory:"))
            in_inventory = true;
        else if (in_inventory && starts_with(line, "   Skills:"))
            in_inventory = false;
        else if (in_inventory && regex_search(line, m, re_item))
            r.items.emplace_back(m[1], m[2]);
        else if (regex_search(line, m, re_skill))
            r.skills.emplace_back(m[2], atof(m[1].str().c_str()));
        else if (starts_with(line, "A: "))
            r.mutations = split_string(",", line.substr(3));
        else if (regex_search(line, m, re_place))
        {
            r.depth = atoi(m[1].str().c_str());
            r.branch = m[2];
        }
        else
        {
            _grab_int(line, "XL:", r.xl);
            _grab_int(line, "Next:", r.next_pct);
            _grab_int(line, "Str:", r.stats[STAT_STR]);
            _grab_int(line, "Int:", r.stats[STAT_INT]);
            _grab_int(line, "Dex:", r.stats[STAT_DEX]);
            _grab_int(line, "Gold:", r.gold);
            if (r.god.empty() && regex_search(line, m, re_god))
            {
                r.god = m[1];
                trim_string(r.god);
                r.stars = m[2].matched ? count(m[2].first, m[2].second, '*') : 0;
            }
        }
    }
}

static void morgue_rebuild_prepare(const string &path, newgame_def &choice)
{
    _info = {};
    _parse_morgue(path, _info);
    if (_info.name.empty() || _info.species == SP_UNKNOWN
        || _info.job == JOB_UNKNOWN)
    {
        end(1, false, "Could not find name/species/background in %s",
            path.c_str());
    }
    if (_info.xl < 1 || _info.xl > 27 || _info.next_pct < 0 || _info.next_pct > 100)
        end(1, false, "Invalid experience in morgue.");
    if (!choice.name.empty() && choice.name != _info.name)
        end(1, false, "Morgue belongs to another character.");
    choice.name = _info.name;
    choice.species = _info.species;
    choice.job = _info.job;
    choice.weapon = WPN_RANDOM; // skip the prompt; the kit is replaced anyway
    choice.type = crawl_state.type = GAME_TYPE_NORMAL;
    if (_info.seed)
    {
        Options.seed_from_rc = _info.seed;
        Options.pregen_dungeon = level_gen_type::full; // same seed + pregen = same dungeon
    }
}

// "129 poisoned needles" -> "q:129 poisoned needle"; "a +0 hand axe" -> "+0 hand axe"
static string _item_spec(string name)
{
    for (const char *art : { "a ", "an ", "the " })
        if (starts_with(name, art))
            name = name.substr(strlen(art));
    if (name.empty()) return name;
    if (starts_with(name, "uncursed "))
        name = name.substr(9);
    const size_t brace = name.find(" {");
    if (brace != string::npos)
        name = name.substr(0, brace);

    // "+1 dagger" -> "dagger plus:1"
    int plus = 0;
    if ((name[0] == '+' || name[0] == '-') && sscanf(name.c_str(), "%d ", &plus) == 1)
        name = name.substr(name.find(' ') + 1) + make_stringf(" plus:%d", plus);

    int qty = 0;
    if (sscanf(name.c_str(), "%d ", &qty) == 1 && qty > 1)
    {
        name = name.substr(name.find(' ') + 1);
        // singularise the head noun: the word before " of ", else the last
        size_t of = name.find(" of ");
        size_t e = of == string::npos ? name.size() : of;
        if (e > 1 && name[e - 1] == 's' && name[e - 2] != 's')
            name.erase(e - 1, 1);
        name = make_stringf("q:%d %s", qty, name.c_str());
    }
    return name;
}

static void _clear_inventory()
{
    for (auto &item : you.inv)
    {
        if (!item.defined()) continue;
        if (item_is_equipped(item)) unequip_item(item, false);
        dec_inv_item_quantity(item.link, item.quantity);
    }
}

static void _give_items()
{
    for (const auto &entry : _info.items)
    {
        const string spec = _item_spec(entry.first);
        string err;
        int idx = create_item_named(spec, you.pos(), &err);
        const size_t of = spec.find(" of ");
        if (idx == NON_ITEM && of != string::npos)
        {
            // "dagger of venom" -> "dagger ego:venom",
            // "boots of fire resistance" -> "boots ego:fire_resistance"
            string ego = spec.substr(of + 4), tags;
            const size_t tag = ego.find(" plus:");
            if (tag != string::npos)
            {
                tags = ego.substr(tag);
                ego = ego.substr(0, tag);
            }
            ego = replace_all(ego, " ", "_");
            idx = create_item_named(spec.substr(0, of) + " ego:" + ego + tags,
                                    you.pos(), &err);
        }
        // "q:129 poisoned needle" -> "q:129 needle ego:poisoned"
        size_t adj = starts_with(spec, "q:") ? spec.find(' ') + 1 : 0;
        const size_t adj_end = spec.find(' ', adj);
        if (idx == NON_ITEM && of == string::npos && adj_end != string::npos)
        {
            const string rest = spec.substr(adj_end + 1);
            const string ego = spec.substr(adj, adj_end - adj);
            idx = create_item_named(spec.substr(0, adj) + rest + " ego:" + ego,
                                    you.pos(), &err);
            if (idx == NON_ITEM)
                idx = create_item_named(spec.substr(0, adj) + rest, you.pos(), &err);
        }
        if (idx == NON_ITEM)
        {
            mprf(MSGCH_WARN, "Could not recreate '%s': %s", entry.first.c_str(), err.c_str());
            continue;
        }

        bool had[ENDOFPACK];
        for (int i = 0; i < ENDOFPACK; ++i)
            had[i] = you.inv[i].defined();
        if (!move_item_to_inv(idx, env.item[idx].quantity, true))
            continue;
        int slot = -1;
        for (int i = 0; i < ENDOFPACK; ++i)
            if (you.inv[i].defined() && !had[i])
                slot = i;
        if (slot < 0)
            continue;

        const string &ann = entry.second;
        if (ann.find("wield") != string::npos || ann.find("weapon") != string::npos
            || ann.find("worn") != string::npos || ann.find("neck") != string::npos
            || ann.find("hand") != string::npos || ann.find("finger") != string::npos)
            try_equip_item(you.inv[slot], true);
    }
}

void morgue_rebuild_apply()
{
    const rebuild_info &r = _info;

    you.experience = exp_needed(r.xl);
    level_change(true);
    if (r.xl < 27)
    {
        you.experience = exp_needed(r.xl)
            + ((exp_needed(r.xl + 1) - exp_needed(r.xl)) * uint64_t(r.next_pct) + 99) / 100;
    }

    for (const auto &sk : r.skills)
    {
        const skill_type skill = str_to_skill(sk.first);
        if (skill == SK_NONE)
            mprf(MSGCH_WARN, "Unknown skill '%s'.", sk.first.c_str());
        else
            set_skill_level(skill, sk.second);
    }

    for (string mut : r.mutations)
    {
        trim_string(mut);
        int level = 1;
        const size_t sp = mut.rfind(' ');
        if (sp != string::npos && sp + 1 < mut.size() && isdigit(mut[sp + 1]))
        {
            level = atoi(mut.c_str() + sp + 1);
            mut = mut.substr(0, sp);
        }
        const mutation_type m = mutation_from_name(mut, false);
        if (m == NUM_MUTATIONS)
            continue; // species innates and non-mutations
        while (you.get_mutation_level(m) < level
               && mutate(m, "morgue rebuild", false, true))
        {
        }
    }

    // after mutations, so their stat bonuses are not counted twice
    for (int s = 0; s < NUM_STATS; ++s)
        if (r.stats[s] >= 0)
            you.base_stats[s] += r.stats[s] - you.stat(static_cast<stat_type>(s), false);

    if (!r.god.empty())
    {
        const god_type god = str_to_god(r.god);
        if (god != GOD_NO_GOD)
        {
            if (!you_worship(god))
                join_religion(god);
            if (r.stars > 0)
            {
                you.gift_timeout = 0; // gain_piety stalls while it is set
                set_piety(piety_breakpoint(r.stars - 1));
            }
        }
    }

    if (r.gold >= 0)
        you.set_gold(r.gold);

    _clear_inventory();
    _give_items();

    calc_hp();
    calc_mp();
    set_hp(you.hp_max);
    set_mp(you.max_magic_points);
    you.redraw_stats.fill(true);
    you.redraw_experience = true;

    if (r.depth > 0)
    {
        branch_type br = branch_by_shortname(r.branch);
        if (br == NUM_BRANCHES)
            br = branch_by_abbrevname(r.branch);
        if (br != NUM_BRANCHES && r.depth <= brdepth[br]
            && level_id(br, r.depth) != level_id::current())
            go_to_level(level_pos(level_id(br, r.depth)));
    }

    mprf(MSGCH_GOD, "Rebuilt %s from the morgue. Items are unidentified and "
                    "the map is forgotten.", you.your_name.c_str());
}


// Publish a complete copy without replacing a concurrent save or recovery.
static bool _copy_save(const string &source, const string &dest)
{
    FILE *in = fopen_u(source.c_str(), "rb");
    if (!in) return false;
    string tmp = dest + ".XXXXXX";
    const int fd = mkstemp(&tmp[0]);
    FILE *out = fd < 0 ? nullptr : fdopen(fd, "wb");
    bool ok = false;
    if (out)
    {
        char buffer[16384];
        size_t n;
        while ((n = fread(buffer, 1, sizeof(buffer), in)) > 0
               && fwrite(buffer, 1, n, out) == n)
            ;
        ok = feof(in) && !ferror(in) && !ferror(out);
        if (fclose(out) != 0) ok = false;
        if (ok) ok = publish_file(tmp.c_str(), dest.c_str());
    }
    else if (fd >= 0)
        close(fd);
    if (fd >= 0) unlink_u(tmp.c_str());
    fclose(in);
    return ok;
}

void snapshot_for_morgue(const string &name)
{
    if (!Options.morgue_snapshots || !you.save || crawl_state.disables[DIS_SAVE_CHECKPOINTS])
        return;
    string dir = morgue_directory();
    if (!dir.empty() && !check_mkdir("morgue", &dir))
        return;
    you.pending_revival = true;
    you.props["death_escape_revival"] = true;
    you.props.erase("death_escape_used");
    unwind_bool saving(crawl_state.need_save, true);
    if (!you.entering_level)
        save_level(level_id::current());
    save_game(false);
    if (!_copy_save(you.save->get_filename(), dir + name + SAVE_SUFFIX))
        mpr("Could not write the death snapshot.");
}

bool prepare_morgue_recovery(const string &path, newgame_def &choice)
{
    if (choice.name.empty())
        end(1, false, "Recovery requires a character name.");
    choice.type = crawl_state.type = GAME_TYPE_NORMAL;
    if (save_exists(get_save_filename(choice.name)))
        end(1, false, "A live save already exists for this character.");
    if (ends_with(path, SAVE_SUFFIX))
    {
        if (!_copy_save(path, get_savedir_filename(choice.name)))
            end(1, false, "Could not restore the death snapshot.");
        return false;
    }
    morgue_rebuild_prepare(path, choice);
    return true;
}
