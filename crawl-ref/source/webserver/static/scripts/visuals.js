define(["jquery"], function ($) {
    "use strict";

    // Renderer capabilities and artwork preferences belong to this browser.
    const session = new Map();
    function key(engine, option) { return "webtiles." + engine + "." + option; }

    function read(engine, option) {
        const id = key(engine, option);
        if (session.has(id)) return session.get(id);
        try { return localStorage.getItem(id); }
        catch (_) { return null; }
    }

    function enabled(engine, option) { return read(engine, option) !== "false"; }

    function displayMode(engine) {
        const mode = read(engine, "display");
        return ["tiles", "classic", "morgue"].includes(mode) ? mode : "rc";
    }

    function save(engine, option, value) {
        const id = key(engine, option);
        try {
            localStorage.setItem(id, String(value));
            session.delete(id);
        } catch (_) {
            session.set(id, String(value));
        }
    }

    function start(engine, load, renderer, cellPrototype, pixelRatio) {
        const canvas = renderer.element;
        let active = true;
        const current = () => active && canvas.isConnected && renderer.element === canvas;

        function redraw() {
            for (let y = renderer.view.y; y < renderer.view.y + renderer.rows; ++y)
                for (let x = renderer.view.x; x < renderer.view.x + renderer.cols; ++x)
                    renderer.render_grid_cell(x, y);
        }

        function stopPixi() {
            if (renderer.pixi) renderer.pixi.dispose();
            renderer.pixi = null;
        }

        function fallback() {
            stopPixi();
            $(document).triggerHandler("dungeon_refit");
            redraw();
            $(canvas).triggerHandler("map_zoom");
        }

        const mode = displayMode(engine);
        if (mode === "classic" || mode === "morgue") return () => {};

        if (enabled(engine, "art")) {
            load(["./sprite_overrides"], overrides => {
                overrides.ready.then(() => {
                    if (!current()) return;
                    cellPrototype.spriteOverrides = overrides;
                    redraw();
                });
            }, error => console.warn("Using original tiles", error));
        }

        if (enabled(engine, "pixi") && new URLSearchParams(location.search).get("renderer") !== "classic") {
            load(["./pixi_view"], create => {
                if (!current()) return;
                try {
                    renderer.pixi = create(renderer, fallback, pixelRatio);
                    $(document).triggerHandler("dungeon_refit");
                    redraw();
                    $(canvas).triggerHandler("map_zoom");
                } catch (error) {
                    if (renderer.pixi) fallback();
                    console.warn("Using the classic dungeon renderer", error);
                }
            }, error => console.warn("PixiJS unavailable, using classic renderer", error));
        }

        return function () {
            active = false;
            stopPixi();
            delete cellPrototype.spriteOverrides;
        };
    }

    return {enabled, displayMode, fontSize: engine => read(engine, "ascii-font"), save, start};
});
