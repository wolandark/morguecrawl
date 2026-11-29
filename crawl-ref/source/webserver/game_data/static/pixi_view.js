define(["jquery", "./vendor/pixi.min", "./map_knowledge", "./player", "./options", "./enums", "./tileinfo-player"],
function ($, PIXI, knowledge, player, options, enums, playerAtlas) {
    "use strict";

    // Consume at most one waypoint per rendered frame so corners survive bursts.
    function movement(x, y) {
        const path = [];
        let fromX = x, fromY = y, progress = 0, lastTime = 0;
        return {
            x, y,
            move(to, instant) {
                const tail = path[path.length - 1] || this;
                if (instant || Math.max(Math.abs(to.x-tail.x), Math.abs(to.y-tail.y)) > 1) {
                    path.length = 0;
                    this.x = fromX = to.x;
                    this.y = fromY = to.y;
                    progress = 0;
                } else if (tail.x !== to.x || tail.y !== to.y) {
                    if (!path.length) lastTime = performance.now();
                    path.push({x: to.x, y: to.y});
                }
            },
            advance(now) {
                if (!path.length) return false;
                const next = path[0];
                progress = Math.min(1, progress + (now-lastTime) * path.length / 75);
                lastTime = now;
                this.x = fromX + (next.x-fromX) * progress;
                this.y = fromY + (next.y-fromY) * progress;
                if (progress === 1) {
                    fromX = next.x;
                    fromY = next.y;
                    path.shift();
                    progress = 0;
                }
                return path.length > 0;
            }
        };
    }

    return function create(owner, fallback, pixelRatio = () => 1) {
        const canvas = owner.element;
        // Older WebTiles clients store cell sizes in device pixels.
        const cellWidth = () => owner.cell_width / pixelRatio();
        const cellHeight = () => owner.cell_height / pixelRatio();
        const gpu = new PIXI.Renderer({backgroundColor: 0, antialias: false});
        const stage = new PIXI.Container();
        const world = stage.addChild(new PIXI.Container());
        world.sortableChildren = true;
        // A sliding actor can overlap several cells. Draw all terrain before actors.
        const terrain = world.addChild(new PIXI.Container());
        terrain.zIndex = -Infinity;
        terrain.sortableChildren = true;
        const light = new PIXI.Filter(undefined, `
            varying vec2 vTextureCoord;
            uniform sampler2D uSampler;
            uniform highp vec4 inputSize;
            uniform vec2 lamp;
            uniform vec2 cellSize;
            void main() {
                vec4 texel = texture2D(uSampler, vTextureCoord);
                float distance = length((vTextureCoord * inputSize.xy - lamp) / cellSize);
                float glow = 1.0 - smoothstep(0.35, 8.0, distance);
                vec3 illumination = mix(vec3(0.72, 0.77, 0.86), vec3(1.42, 1.22, 1.02), glow);
                gl_FragColor = vec4(texel.rgb * illumination, texel.a);
            }`, {lamp: new Float32Array(2), cellSize: new Float32Array(2)});
        stage.filters = [light];
        const tiles = new Map();
        const painter = Object.create(owner);
        // Each stamp has two staggered soles, with a separate toe and heel.
        const footprints = Array.from({length: 8}, (_, direction) => {
            const stamp = document.createElement("canvas");
            stamp.width = stamp.height = 32;
            const ctx = stamp.getContext("2d");
            ctx.translate(16, 16);
            ctx.rotate(direction * Math.PI / 4);
            for (const [x, y] of [[-5, -7], [2, 1]]) {
                const instep = x < 0 ? 0 : 1;
                ctx.fillStyle = "#242022";
                ctx.fillRect(x, y-1, 4, 6);
                ctx.fillRect(x-1, y+1, 6, 3);
                ctx.fillRect(x+instep, y+5, 3, 3);
                ctx.fillStyle = "#ba9364";
                ctx.fillRect(x, y, 4, 4);
                ctx.fillRect(x+instep, y+4, 2, 1);
                ctx.fillRect(x+instep, y+6, 3, 1);
                ctx.fillStyle = "#dfc59e";
                ctx.fillRect(x+1, y, 2, 1);
            }
            return stamp;
        });
        const tracks = new Map();
        let lastStep = player.pos, exploring = false, newRoute = false;
        function clearTracks() {
            const old = Array.from(tracks.keys());
            tracks.clear();
            for (const cell of old)
                owner.render_grid_cell(cell.x, cell.y);
        }
        function travelInput(event) {
            let travel;
            if (event.type === "cell_click") travel = event.which === 1;
            else if (event.type === "input") travel = event.originalEvent.data === "o";
            else travel = event.which === 79 && !event.ctrlKey && !event.altKey && !event.shiftKey;
            exploring = owner.ui_state === enums.ui.NORMAL && travel;
            newRoute = true;
        }
        $(document).on("game_keydown.pixiTracks", travelInput);
        $(document).on("input.pixiTracks", "#mobile_input input", travelInput);
        $(canvas).on("cell_click.pixiTracks", travelInput);
        painter.draw_tracks = function(x, y, cell) {
            const packed = cell.t.travel_trail || 0;
            const to = packed >> 4, from = packed & 15;
            const dir = to ? to-1 : from ? (from+3)%8 : tracks.get(cell);
            if (dir === undefined || !footprints[dir] || cell.mon ||
                (player.pos.x === cell.x && player.pos.y === cell.y)) return;
            const size = this.scaled_size();
            this.ctx.imageSmoothingEnabled = false;
            this.ctx.drawImage(footprints[dir], x, y, size.width, size.height);
        };
        const stamp = document.createElement("canvas");
        function beginFigure(x, y, tile) {
            const dest = this.ctx, width = dest.canvas.width, height = dest.canvas.height;
            if (stamp.width !== width || stamp.height !== height) {
                stamp.width = width;
                stamp.height = height;
            }
            const ctx = stamp.getContext("2d");
            ctx.clearRect(0, 0, width, height);
            this.ctx = ctx;
            return () => {
                this.ctx = dest;
                const size = this.scaled_size();
                dest.save();
                dest.imageSmoothingEnabled = false;
                const px = Math.max(1, Math.round(size.width / 32));
                dest.filter = `drop-shadow(0 0 ${px}px #100e16) drop-shadow(-${px}px -${px}px ${px}px #e4d8aa)`;
                // Keep tentacle joints aligned with the terrain overlays at tile edges.
                const joined = tile >= playerAtlas.MONS_KRAKEN_TENTACLE_WATER
                    && tile <= playerAtlas.MONS_VINE_SEGMENT_W_NW;
                const extra = joined ? 0 : .2;
                dest.drawImage(stamp, Math.round(-extra*(x+size.width/2)),
                    Math.round(-extra*(y+size.height)),
                    Math.round(width*(1+extra)), Math.round(height*(1+extra)));
                dest.restore();
            };
        }
        const actors = new Map();
        const impacts = [];
        const motion = matchMedia("(prefers-reduced-motion: reduce)");
        const shadowImage = document.createElement("canvas");
        shadowImage.width = shadowImage.height = 64;
        const ink = shadowImage.getContext("2d");
        const falloff = ink.createRadialGradient(32, 32, 2, 32, 32, 32);
        falloff.addColorStop(0, "rgba(0,0,0,.85)");
        falloff.addColorStop(1, "transparent");
        ink.fillStyle = falloff;
        ink.fillRect(0, 0, 64, 64);
        const shadowTexture = PIXI.Texture.from(shadowImage);
        let heroPath = movement(player.pos.x, player.pos.y);
        function playerMove(event, pos) {
            const dx = pos.x - lastStep.x, dy = pos.y - lastStep.y;
            if (dx || dy) {
                const adjacent = Math.max(Math.abs(dx), Math.abs(dy)) === 1;
                if (newRoute || !adjacent) clearTracks();
                if (exploring && adjacent) {
                    const cell = knowledge.get(lastStep.x, lastStep.y);
                    tracks.set(cell, (8 + Math.round(Math.atan2(dx, -dy) * 4 / Math.PI)) % 8);
                    owner.render_grid_cell(cell.x, cell.y);
                }
                newRoute = false;
                lastStep = pos;
            }
            heroPath.move(pos, motion.matches || document.hidden);
            schedule();
        }
        $(canvas).on("player_move.pixi", playerMove);
        let frame = 0, disposed = false;
        gpu.view.className = "pixi-dungeon";
        canvas.after(gpu.view);
        document.body.classList.add("pixi-client");
        let percent = 100;
        try {
            const saved = Number(localStorage.getItem("dcss-map-zoom")) * 100;
            if (saved >= 50 && saved <= 400) percent = saved;
        } catch (_) { /* Storage can be disabled. */ }
        const zoomEnabled = () => !options.ready() || options.get("webtiles_map_zoom") !== false;
        const effectiveZoom = () => zoomEnabled() ? percent / 100 : 1;
        const controls = document.createElement("div");
        controls.className = "pixi-zoom";
        controls.setAttribute("role", "group");
        controls.setAttribute("aria-label", "Dungeon zoom");
        controls.innerHTML = '<button type="button" aria-label="Zoom map out">−</button><output></output><button type="button" aria-label="Zoom map in">+</button>';
        gpu.view.after(controls);
        const [minus, plus] = controls.querySelectorAll("button");
        function updateControls() {
            controls.style.display = zoomEnabled() ? "" : "none";
            minus.disabled = percent <= 50;
            plus.disabled = percent >= 400;
            controls.querySelector("output").value = percent + "%";
        }
        function changeZoom(delta) {
            if (!zoomEnabled()) return;
            const old = percent;
            percent = Math.max(50, Math.min(400, percent + delta * 10));
            if (percent === old) return;
            updateControls();
            try { localStorage.setItem("dcss-map-zoom", percent / 100); } catch (_) {}
            if (old < 100 || percent < 100) $(document).triggerHandler("dungeon_refit");
            $(canvas).triggerHandler("map_zoom");
            schedule();
        }
        minus.onclick = () => changeZoom(-1);
        plus.onclick = () => changeZoom(1);
        controls.addEventListener("mousedown", event => event.preventDefault());
        for (const type of ["keydown", "keypress", "keyup"])
            controls.addEventListener(type, event => {
                if (["Enter", " "].includes(event.key)) event.stopPropagation();
            });
        updateControls();
        let lastWheel = -Infinity;
        function wheel(event) {
            if (!zoomEnabled() || event.ctrlKey || event.metaKey || !event.deltaY) return;
            event.preventDefault();
            if (performance.now() - lastWheel < 100) return;
            lastWheel = performance.now();
            changeZoom(event.deltaY < 0 ? 1 : -1);
        }
        function zoomKey(event) {
            if (owner.ui_state !== enums.ui.NORMAL || !zoomEnabled()
                || event.target.matches?.("input, textarea, [contenteditable=true]")) return;
            if (event.code !== "NumpadAdd" && event.code !== "NumpadSubtract") return;
            event.preventDefault();
            event.stopImmediatePropagation();
            changeZoom(event.code === "NumpadAdd" ? 1 : -1);
        }
        document.addEventListener("keydown", zoomKey, true);
        canvas.addEventListener("wheel", wheel, {passive: false});

        function dispose() {
            disposed = true;
            $(canvas).off("player_move.pixi", playerMove);
            $(canvas).off(".pixiTracks");
            $(document).off(".pixiTracks", travelInput);
            canvas.removeEventListener("wheel", wheel);
            document.removeEventListener("keydown", zoomKey, true);
            controls.remove();
            cancelAnimationFrame(frame);
            gpu.view.removeEventListener("webglcontextlost", fallback);
            document.body.classList.remove("pixi-client");
            clearImpacts();
            clearActors();
            shadowTexture.destroy(true);
            light.destroy();
            stage.destroy({children: true, texture: true, baseTexture: true});
            gpu.destroy(true);
            tiles.clear();
        }
        gpu.view.addEventListener("webglcontextlost", fallback);

        function present() {
            frame = 0;
            if (disposed || !canvas.clientWidth) return;
            const w = canvas.clientWidth, h = canvas.clientHeight;
            if (gpu.screen.width !== w || gpu.screen.height !== h ||
                gpu.resolution !== devicePixelRatio) {
                gpu.resolution = devicePixelRatio;
                gpu.resize(w, h);
            }
            gpu.view.style.width = w + "px";
            gpu.view.style.height = h + "px";
            gpu.view.style.left = canvas.offsetLeft + "px";
            gpu.view.style.top = canvas.offsetTop + "px";
            const now = performance.now();
            if (motion.matches) heroPath.move(player.pos, true);
            if (heroPath.advance(now)) schedule();
            const following = owner.ui_state === enums.ui.NORMAL &&
                owner.view_center.x === player.pos.x && owner.view_center.y === player.pos.y;
            const cameraX = owner.view.x + (following ? heroPath.x - player.pos.x : 0);
            const cameraY = owner.view.y + (following ? heroPath.y - player.pos.y : 0);
            const snap = value => Math.round(value * gpu.resolution) / gpu.resolution;
            updateControls();
            const zoom = Math.max(1, effectiveZoom());
            const cw = cellWidth() * zoom, ch = cellHeight() * zoom;
            // Anchor the cell under the view centre even for even-sized viewports.
            const insetX = (Math.floor(owner.cols/2)+.5)*cellWidth()*(1-zoom);
            const insetY = (Math.floor(owner.rows/2)+.5)*cellHeight()*(1-zoom);
            world.scale.set(zoom);
            world.position.set(snap(insetX-cameraX*cw), snap(insetY-cameraY*ch));
            for (const [id, actor] of actors) {
                const cell = knowledge.get(actor.cx, actor.cy);
                if (!owner.in_view(actor.cx, actor.cy) || actorID(cell) !== id) {
                    removeActor(actor);
                    actors.delete(id);
                    continue;
                }
                const pose = id === "player" ? heroPath : actor.path;
                if (id !== "player" && pose.advance(now)) schedule();
                actor.group.position.set((snap(insetX+(pose.x-cameraX)*cw) - world.x)/zoom,
                                         (snap(insetY+(pose.y-cameraY)*ch) - world.y)/zoom);
            }
            for (const [key, tile] of tiles) {
                if (!owner.in_view(tile.cx, tile.cy)) {
                    tile.destroy({texture: true, baseTexture: true});
                    tiles.delete(key);
                }
            }
            stage.filterArea = gpu.screen;
            light.enabled = owner.ui_state === enums.ui.NORMAL && knowledge.player_on_level()
                && options.get("tile_display_mode") === "tiles";
            light.uniforms.lamp.set([snap(insetX+(heroPath.x-cameraX+.5)*cw),
                                     snap(insetY+(heroPath.y-cameraY+.5)*ch)]);
            light.uniforms.cellSize.set([cw, ch]);
            for (let i = impacts.length - 1; i >= 0; --i) {
                const impact = impacts[i];
                const t = (now - impact.start) / 680;
                if (t >= 1) {
                    impact.group.destroy({children: true});
                    impacts.splice(i, 1);
                    continue;
                }
                const {group, sparks, label, flare, big} = impact;
                group.alpha = Math.min(1, (1-t)*3);
                flare.alpha = Math.max(0, 1-t*4);
                label.y = motion.matches ? -12 : -8 - t*20;
                sparks.visible = !motion.matches;
                for (let j = 0; j < sparks.children.length; ++j) {
                    const angle = j * 2.4;
                    const r = cellWidth() * (big ? 1.1 : .7) * Math.min(1, t*2);
                    const spark = sparks.children[j];
                    spark.position.set(Math.cos(angle)*r, Math.sin(angle)*r + t*t*12);
                    spark.alpha = Math.max(0, 1-t*1.7);
                }
                if (big && !motion.matches && t < .22)
                    world.x += snap(Math.sin(t*85)*3*(1-t/.22));
                schedule();
            }
            gpu.render(stage);
        }

        function schedule() {
            if (!frame && !disposed) frame = requestAnimationFrame(present);
        }

        function actorID(cell) {
            if (options.get("tile_display_mode") !== "tiles" || !knowledge.visible(cell)) return null;
            if (knowledge.player_on_level() && cell.x === player.pos.x && cell.y === player.pos.y)
                return "player";
            return cell.mon && (cell.mon.id || "cell:" + cell.x + "," + cell.y);
        }

        function removeActor(actor) {
            actor.image.texture.destroy(true);
            actor.group.destroy({children: true});
        }

        function clearActors() {
            for (const actor of actors.values()) removeActor(actor);
            actors.clear();
        }

        function actorLayer(id, cx, cy, w, h) {
            let a = actors.get(id);
            if (a && (a.buffer.width !== 3*w || a.buffer.height !== 2*h)) {
                removeActor(a);
                a = null;
            }
            if (!a) {
                const buffer = document.createElement("canvas");
                buffer.width = 3*w;
                buffer.height = 2*h;
                const group = world.addChild(new PIXI.Container());
                const shadow = group.addChild(new PIXI.Sprite(shadowTexture));
                const image = group.addChild(new PIXI.Sprite(PIXI.Texture.from(buffer,
                    {scaleMode: PIXI.SCALE_MODES.NEAREST})));
                a = {group, shadow, image, buffer, path: id === "player" ? null : movement(cx, cy)};
                actors.set(id, a);
            }
            if (a.path) a.path.move({x: cx, y: cy}, motion.matches || document.hidden);
            a.cx = cx;
            a.cy = cy;
            a.group.zIndex = cy * 1024 + cx + .5;
            const cw = cellWidth(), ch = cellHeight();
            a.shadow.position.set(cw*.03, ch*.6);
            a.shadow.width = cw*.96;
            a.shadow.height = ch*.42;
            a.image.position.set(-cw, -ch);
            a.image.width = 3*cw;
            a.image.height = 2*ch;
            return a;
        }

        function draw(cx, cy, mapCell, cell) {
            const key = cx + "," + cy;
            let sprite = tiles.get(key);
            if (!cell && !sprite && !mapCell.g) return;
            const size = owner.scaled_size();
            // Include the preceding row and column for tall and wide Crawl art.
            const w = size.width, h = size.height;
            if (sprite && sprite.texture.width !== 2*w ||
                sprite && sprite.texture.height !== 2*h) {
                sprite.destroy({texture: true, baseTexture: true});
                tiles.delete(key);
                sprite = null;
            }
            if (!sprite) {
                const buffer = document.createElement("canvas");
                buffer.width = 2*w;
                buffer.height = 2*h;
                const texture = PIXI.Texture.from(buffer, {scaleMode: PIXI.SCALE_MODES.NEAREST});
                sprite = terrain.addChild(new PIXI.Sprite(texture));
                sprite.cx = cx;
                sprite.cy = cy;
                tiles.set(key, sprite);
            }
            painter.element = sprite.texture.baseTexture.resource.source;
            painter.ctx = painter.element.getContext("2d");
            painter.ctx.clearRect(0, 0, 2*w, 2*h);
            const id = actorID(mapCell);
            const actor = id != null && cell ? actorLayer(id, cx, cy, w, h) : null;
            if (actor) {
                // Keep the existing doll, water, cloud and status-icon compositing.
                painter.begin_figure = beginFigure;
                painter.draw_background = function(x, y, tile) {
                    owner.draw_background.call(this, x, y, tile);
                    this.ctx = actor.buffer.getContext("2d");
                    this.ctx.clearRect(0, 0, actor.buffer.width, actor.buffer.height);
                };
            }
            painter.render_cell(cx, cy, w, h, mapCell, cell);
            if (actor) {
                delete painter.begin_figure;
                delete painter.draw_background;
                actor.image.texture.baseTexture.update();
            }
            sprite.texture.baseTexture.update();
            sprite.position.set((cx-1)*cellWidth(), (cy-1)*cellHeight());
            sprite.width = 2*cellWidth();
            sprite.height = 2*cellHeight();
            sprite.zIndex = cy * 1024 + cx;
            schedule();
        }

        function overlay(idx, x, y) {
            const tile = tiles.get(x + "," + y);
            if (!tile) return;
            const actor = actors.get(actorID(knowledge.get(x, y)));
            const texture = actor ? actor.image.texture : tile.texture;
            painter.ctx = texture.baseTexture.resource.source.getContext("2d");
            const size = owner.scaled_size();
            painter.draw_main(idx, size.width, size.height);
            texture.baseTexture.update();
            schedule();
        }

        function hit({x, y, damage}) {
            const group = world.addChild(new PIXI.Container());
            group.zIndex = 1000000;
            group.position.set((x+.5)*cellWidth(), (y+.5)*cellHeight());
            const big = damage >= 10;
            const flare = group.addChild(new PIXI.Graphics());
            flare.beginFill(0xffcc85, .7).drawCircle(0, 0, cellWidth()*.43).endFill();
            const sparks = group.addChild(new PIXI.Container());
            for (let i = 0; i < (big ? 12 : 7); ++i) {
                const s = sparks.addChild(new PIXI.Graphics());
                s.beginFill(i%2 ? 0xffa04d : 0xffe1af).drawRect(-2, -1, big ? 6 : 4, 2).endFill();
                s.rotation = i*2.4;
            }
            const label = group.addChild(new PIXI.Text("−" + damage, {
                fontFamily: "monospace", fontWeight: "bold", fontSize: big ? 20 : 16,
                fill: big ? 0xffc276 : 0xfff3df, stroke: 0x29161c, strokeThickness: 3
            }));
            label.anchor.set(.5, 1);
            impacts.push({group, flare, sparks, label, big, start: performance.now()});
            schedule();
        }

        function clearImpacts() {
            for (const impact of impacts) impact.group.destroy({children: true});
            impacts.length = 0;
        }

        function clear() {
            clearImpacts();
            tracks.clear();
            lastStep = player.pos;
            exploring = false;
            heroPath = movement(player.pos.x, player.pos.y);
            clearActors();
            for (const tile of tiles.values())
                tile.destroy({texture: true, baseTexture: true});
            tiles.clear();
            schedule();
        }
        function cellAt(x, y) {
            return {x: Math.floor((x-world.x)/(world.scale.x*cellWidth())),
                    y: Math.floor((y-world.y)/(world.scale.y*cellHeight()))};
        }
        return {draw, hit, overlay, clear, schedule, dispose, cellAt, get zoom() { return Math.max(1, effectiveZoom()); },
                 get layoutScale() { return Math.min(1, effectiveZoom()); }};
    };
});
