define(["require", "./tileinfos"], function(require, tileinfos) {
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
    return {ready, paint};
});
