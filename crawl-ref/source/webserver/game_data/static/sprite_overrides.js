define(["require", "./tileinfos", "./tileinfo-player"], function(require, tileinfos, tileinfo_player) {
    "use strict";

    // Atlas indices overlap between textures. Key by texture as well as index.
    const images = new Map();
    const sheets = new Map();
    function load(file) {
        if (!sheets.has(file)) {
            const img = new Image();
            img.src = require.toUrl("./tiles-new/" + file);
            sheets.set(file, img.decode().then(() => img));
        }
        return sheets.get(file);
    }

    const ready = fetch(require.toUrl("./tiles-new/mapping.json"))
        .then(response => {
            if (!response.ok) throw new Error(response.statusText);
            return response.json();
        })
        .then(mapping => Promise.all(Object.entries(mapping).map(async ([name, entry]) => {
            try {
                const [file, frame] = entry.split("#");
                const img = await load(file);
                let x = 0, y = 0, size = img.naturalWidth;
                if (frame !== undefined) {
                    if (!/^\d+,\d+$/.test(frame)) throw new Error("invalid sprite coordinates");
                    size = 64;
                    [x, y] = frame.split(",").map(coord => Number(coord) * size);
                    if (x + size > img.naturalWidth || y + size > img.naturalHeight)
                        throw new Error("sprite outside sheet");
                } else if (!size || size !== img.naturalHeight) {
                    throw new Error("expected a square sprite");
                }
                for (let i = 0; i < 7; ++i) {
                    const atlas = tileinfos(i);
                    const idx = atlas[name];
                    if (Number.isInteger(idx))
                        images.set(atlas.get_img(idx) + ":" + idx, {img, x, y, size});
                }
            } catch (error) {
                console.warn("Using original tile for " + name, error);
            }
        })))
        .catch(error => console.warn("Using original tiles", error));

    function paint(ctx, atlas, idx, x, y, width, height, clip = 32) {
        const sprite = images.get(atlas.get_img(idx) + ":" + idx);
        if (!sprite) return false;
        const fraction = Math.max(0, Math.min(32, clip)) / 32;
        ctx.imageSmoothingEnabled = false;
        if (fraction)
            ctx.drawImage(sprite.img, sprite.x, sprite.y, sprite.size, sprite.size * fraction,
                          x, y, width, height * fraction);
        return true;
    }
    const cloakHoods = new Map([
        [tileinfo_player.CLOAK_RED, tileinfo_player.HELM_HOOD_RED],
        [tileinfo_player.CLOAK_BLUE, tileinfo_player.HELM_HOOD_CYAN],
        [tileinfo_player.CLOAK_MAGENTA, tileinfo_player.HELM_HOOD_PURPLE],
        [tileinfo_player.CLOAK_YELLOW, tileinfo_player.HELM_HOOD_YBROWN],
        [tileinfo_player.CLOAK_BLACK, tileinfo_player.HELM_HOOD_BLACK2],
        [tileinfo_player.CLOAK_GRAY, tileinfo_player.HELM_HOOD_GRAY],
        [tileinfo_player.CLOAK_LBROWN, tileinfo_player.HELM_HOOD_YBROWN],
        [tileinfo_player.CLOAK_GREEN, tileinfo_player.HELM_HOOD_GREEN],
        [tileinfo_player.CLOAK_CYAN, tileinfo_player.HELM_HOOD_CYAN],
        [tileinfo_player.CLOAK_WHITE, tileinfo_player.HELM_HOOD_WHITE2]
    ]);

    function playerDoll(doll)
    {
        if (!doll?.length) return [[tileinfo_player.PLAYER, 32]];
        if (!doll.some(([tile]) => tile >= tileinfo_player.BASE_MINOTAUR && tile <= tileinfo_player.MINOTAUR_3))
            return doll;

        const horns = doll.findIndex(([tile]) => tile >= tileinfo_player.HELM_HORNS1 && tile <= tileinfo_player.HELM_HORNS3);
        if (horns >= 0) {
            const cape = doll.find(([tile]) => cloakHoods.has(tile));
            if (!cape) return doll;
            // The hood sits behind the horns and takes the cloak colour.
            return [...doll.slice(0, horns), [cloakHoods.get(cape[0]), doll[horns][1]],
                    ...doll.slice(horns)];
        }

        // Equipped headwear occupies the server's horn layer.
        const hood = doll.findIndex(([tile]) => tile >= tileinfo_player.HELM_HOOD_GRAY
            && tile <= tileinfo_player.HELM_HOOD_ASSASSIN && tile !== tileinfo_player.HELM_MASK_NINJA_BLACK);
        if (hood < 0) return doll;
        return [...doll.slice(0, hood + 1), [tileinfo_player.HELM_HORNS2, doll[hood][1]],
                ...doll.slice(hood + 1)];
    }

    return {ready, paint, playerDoll};
});
