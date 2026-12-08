define(["jquery", "comm", "./map_knowledge", "./view_data", "./monster_list",
        "./minimap", "./dungeon_renderer"],
function ($, comm, map_knowledge, view_data, monster_list, minimap,
          dungeon_renderer) {
    "use strict";

    // Message indicating any invisible monsters nearby whose location was
    // never known to the player.
    var inv_mons_msg;

    function invalidate(minimap_too)
    {
        var b = map_knowledge.bounds();
        if (!b) return;

        var view = dungeon_renderer.view;

        var xs = minimap_too ? b.left : view.x;
        var ys = minimap_too ? b.top : view.y;
        var xe = minimap_too ? b.right : view.x + dungeon_renderer.cols - 1;
        var ye = minimap_too ? b.bottom : view.y + dungeon_renderer.rows - 1;
        for (var x = xs; x <= xe; x++)
            for (var y = ys; y <= ye; y++)
        {
            map_knowledge.touch(x, y);
        }
    }

    function display()
    {
        // Update the display.
        if (!map_knowledge.bounds())
            return;

        var t1 = new Date();

        if (map_knowledge.reset_bounds_changed())
            minimap.center();

        var dirty_locs = map_knowledge.dirty();
        for (var i = 0; i < dirty_locs.length; i++)
        {
            var loc = dirty_locs[i];
            var cell = map_knowledge.get(loc.x, loc.y);
            cell.dirty = false;
            monster_list.update_loc(loc);
            dungeon_renderer.render_loc(loc.x, loc.y, cell);
            minimap.update(loc.x, loc.y, cell);
        }
        map_knowledge.reset_dirty();

        dungeon_renderer.animate();

        monster_list.update(inv_mons_msg);

        var render_time = (new Date() - t1);
        if (!window.render_times)
            window.render_times = [];
        if (window.render_times.length >= 20)
            window.render_times.shift();
        window.render_times.push(render_time);
    }

    function combat_hit(data)
    {
        const canvas = dungeon_renderer.element;
        if (!canvas || !canvas.clientWidth || !dungeon_renderer.in_view(data.x, data.y))
            return;

        if (dungeon_renderer.ascii?.enhanced) return dungeon_renderer.ascii.hit(data);
        if (dungeon_renderer.pixi) {
            dungeon_renderer.pixi.hit(data);
            return;
        }
        const cell = dungeon_renderer.canvas_coords(data.x, data.y);
        const sx = canvas.clientWidth / canvas.width;
        const sy = canvas.clientHeight / canvas.height;
        const hit = document.createElement("span");
        hit.className = "combat-hit";
        hit.dataset.cell = data.x + "," + data.y;
        hit.setAttribute("aria-hidden", "true");
        hit.style.left = (canvas.offsetLeft + cell.x * sx) + "px";
        hit.style.top = (canvas.offsetTop + cell.y * sy) + "px";
        hit.style.width = (cell.width * sx) + "px";
        hit.style.height = (cell.height * sy) + "px";
        const number = document.createElement("b");
        const earlier = canvas.parentNode.querySelectorAll(
            '.combat-hit[data-cell="' + hit.dataset.cell + '"]');
        if (earlier.length)
            number.style.marginTop = -(earlier.length % 3) * 0.85 + "em";
        number.textContent = "−" + data.damage;
        hit.append(number);
        canvas.after(hit);
        hit.addEventListener("animationend", event => {
            if (event.animationName === "damage-rise")
                hit.remove();
        });

        if (data.damage >= 10 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        {
            if (!canvas.getAnimations().some(anim => anim.id === "combat-shake"))
                canvas.animate([{translate: "0"}, {translate: "-3px 1px"},
                                {translate: "2px -1px"}, {translate: "0"}],
                               {duration: 140, id: "combat-shake"});
        }
    }

    function clear_map()
    {
        $(".combat-hit").remove();
        if (dungeon_renderer.ascii) dungeon_renderer.ascii.clear();
        map_knowledge.clear();

        dungeon_renderer.clear();

        minimap.clear();

        monster_list.clear();

        inv_mons_msg = "";
    }

    // Message handlers
    function handle_map_message(data)
    {
        if (data.clear)
            clear_map();

        if (data.player_on_level != null)
            map_knowledge.set_player_on_level(data.player_on_level);

        if (data.vgrdc)
            minimap.do_view_center_update(data.vgrdc.x, data.vgrdc.y);

        if (data.cells)
            map_knowledge.merge(data.cells);

        if ("invis_mon_desc" in data)
            inv_mons_msg = data.invis_mon_desc;

        // Mark cells overlapped by dirty cells as dirty
        $.each(map_knowledge.dirty().slice(), function (i, loc) {
            var cell = map_knowledge.get(loc.x, loc.y);
            // high cell
            if (cell.t && cell.t.sy && cell.t.sy < 0)
                map_knowledge.touch(loc.x, loc.y - 1);
            // left overlap
            if (cell.t && cell.t.left_overlap && cell.t.left_overlap < 0)
            {
                map_knowledge.touch(loc.x - 1, loc.y);
                // If we overlap at both top *and* left, we may additionally
                // overlap diagonally.
                if (cell.t.sy && cell.t.sy < 0)
                    map_knowledge.touch(loc.x - 1, loc.y - 1);
            }
        });

        display();
    }

    function handle_vgrdc(data)
    {
    }

    comm.register_handlers({
        "map": handle_map_message,
        "combat_hit": combat_hit,
    });

    return {
        invalidate: invalidate,
        display: display,
    };
});
