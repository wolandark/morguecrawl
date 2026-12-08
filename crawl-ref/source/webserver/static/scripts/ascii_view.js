define(["jquery"], function ($) {
    "use strict";

    return function (renderer, knowledge, enums, options, engine, visuals, main) {
        const canvas = renderer.element;
        const enhanced = visuals.displayMode(engine) === "morgue";
        const baseSize = renderer.glyph_mode_font_size;
        const saved = Number(visuals.fontSize(engine));
        let size = Number.isInteger(saved) && saved >= 12 && saved <= 36 ? saved : 20;
        const controls = document.createElement("div");
        controls.className = "pixi-zoom";
        controls.setAttribute("role", "group");
        controls.setAttribute("aria-label", "Dungeon text size");
        controls.innerHTML = '<button type="button" aria-label="Smaller map text">−</button><output></output><button type="button" aria-label="Larger map text">+</button>';
        canvas.after(controls);
        const [smaller, larger] = controls.querySelectorAll("button");
        function resize(delta) {
            size = Math.max(12, Math.min(36, size + delta));
            visuals.save(engine, "ascii-font", size);
            $(document).triggerHandler("dungeon_refit");
        }
        smaller.onclick = () => resize(-2);
        larger.onclick = () => resize(2);
        controls.onmousedown = e => e.preventDefault();
        $(controls).on("keydown keypress keyup", e => e.stopPropagation());

        function layout() {
            const zoom = options.get("webtiles_map_zoom") !== false;
            controls.style.display = zoom ? "" : "none";
            smaller.disabled = size <= 12;
            larger.disabled = size >= 36;
            controls.querySelector("output").value = size + "px";
            renderer.glyph_mode_font_size = (zoom ? size : 20) *
                (engine === "bcrawl" ? window.devicePixelRatio : 1);
        }

        const footprints = [];
        const trailInk = ["#d0b886", "#b3a17e", "#998f78", "#858477", "#767b72", "#686e67"];
        let previous, travelling = false;
        function redraw(cell) {
            if (renderer.in_view(cell.x, cell.y)) renderer.render_grid_cell(cell.x, cell.y);
        }
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
        const hits = new Map();
        function hit(data) {
            if (!enhanced || reduced.matches || !renderer.in_view(data.x, data.y)) return;
            const cell = knowledge.get(data.x, data.y);
            if (!knowledge.visible(cell)) return;
            clearTimeout(hits.get(cell));
            hits.set(cell, setTimeout(function () {
                hits.delete(cell);
                redraw(cell);
            }, 140));
            redraw(cell);
        }

        // These sheets encode N, NE, E, SE, S, SW, W, NW in that order.
        const missiles = new Map();
        for (const name of ["MI_ARROW0", "MI_BOLT0", "MI_DART0", "MI_JAVELIN0", "MI_THROWING_NET0", "MI_SLUG0",
            "BOLT_STONE_ARROW", "BOLT_CRYSTAL_SPEAR", "BOLT_ICICLE", "BOLT_ICICLE_SALVO", "BOLT_LIGHT",
            "BOLT_IRON_SHOT", "BOLT_BLOOD_ARROW", "BOLT_SPLINTERSPRAY", "BOLT_PIE", "BOLT_POISON_ARROW",
            "BOLT_SHADOW_SHOT", "BOLT_FORCE_LANCE", "BOLT_HARPOON_SHOT", "BOLT_METAL_SPLINTERS",
            "BOLT_FROSTFIRE", "BOLT_SIROCCO", "BOLT_ZAP", "BOLT_SHADOW_BEAM"]) {
            const start = main[name];
            if (start === undefined) continue;
            const directions = name === "BOLT_ZAP" || name === "BOLT_SHADOW_BEAM" ? 4 : 8;
            for (let i = 0; i < directions; i++) missiles.set(start + i, ["|", "/", "-", "\\"][i % 4]);
        }
        function projectile(tile) {
            return enhanced && !reduced.matches ? missiles.get(tile) : undefined;
        }

        function clear() {
            hits.forEach(clearTimeout);
            hits.clear();
            previous = null;
            travelling = false;
            footprints.length = 0;
        }
        function travelInput(event) {
            if (renderer.ui_state !== enums.ui.NORMAL) return;
            const key = event.type === "input" ? event.originalEvent.data :
                (event.originalEvent?.key || event.key);
            travelling = event.type === "cell_click" ? event.which === 1 :
                key === "o" || key === "G" || (!key && event.which === 79 && !event.shiftKey);
        }
        function move(event, pos) {
            if (previous && pos.x === previous.x && pos.y === previous.y) return;
            const old = footprints.slice();
            if (previous && travelling && Math.max(Math.abs(pos.x - previous.x), Math.abs(pos.y - previous.y)) === 1) {
                const cell = knowledge.get(previous.x, previous.y);
                footprints.unshift(cell);
                footprints.length = Math.min(footprints.length, trailInk.length);
                redraw(cell);
            } else {
                footprints.length = 0;
            }
            previous = {x: pos.x, y: pos.y};
            old.forEach(redraw);
        }
        if (enhanced) {
            $(document).on("game_keydown.ascii", travelInput)
                .on("input.ascii", "#mobile_input input", travelInput);
            $(canvas).on("cell_click.ascii", travelInput).on("player_move.ascii", move);
        }

        function paint(cell) {
            if (!enhanced) return;
            if (hits.has(cell) && !reduced.matches) return {ink: "#fff2ce", paper: "#684133"};
            if (cell.mon) return;
            const visible = knowledge.visible(cell);
            const trail = cell.t?.travel_trail && visible;
            if (cell.col > 15 && !trail) return;
            if ((cell.mf === enums.MF_FLOOR || cell.mf === enums.MF_MAP_FLOOR) && /^[.·∙]$/.test(cell.g)) {
                const age = footprints.indexOf(cell);
                if (visible && age >= 0) return {glyph: "•", ink: trailInk[age], paper: "#000"};
                return {ink: visible ? "#93958a" : "#50565a", paper: "#000"};
            }
            if (cell.mf === enums.MF_MAP_WALL && /^[*#░▒▓█]$/.test(cell.g))
                return {glyph: "░", ink: "#66696a"};
            if (cell.mf === enums.MF_WALL && /^[#▒▓█]$/.test(cell.g)) {
                if (!visible) return {glyph: "▒", ink: "#696865"};
                const glyph = cell.g === "▓" ? "▓" : "█";
                return {glyph, ink: [6, 7, 8, 15].includes(cell.col) ? "#887e70" : undefined};
            }
        }

        function dispose() {
            clear();
            $(document).off(".ascii");
            $(canvas).off(".ascii");
            controls.remove();
            renderer.glyph_mode_font_size = baseSize;
        }
        return {enhanced, reduced, paint, hit, projectile, layout, clear, dispose};
    };
});
