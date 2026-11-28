define(["require", "./tileinfos"], function(require, tileinfos) {
    "use strict";

    // Atlas indices overlap between textures. Key by texture as well as index.
    const images = new Map();
    const ready = fetch(require.toUrl("./tiles-new/mapping.json"))
        .then(response => {
            if (!response.ok) throw new Error(response.statusText);
            return response.json();
        })
        .then(mapping => Promise.all(Object.entries(mapping).map(async ([name, file]) => {
            const img = new Image();
            img.src = require.toUrl("./tiles-new/" + file);
            try {
                await img.decode();
                if (!img.naturalWidth || img.naturalWidth !== img.naturalHeight)
                    throw new Error("expected a square sprite");
                for (let i = 0; i < 7; ++i) {
                    const atlas = tileinfos(i);
                    const idx = atlas[name];
                    if (Number.isInteger(idx)) images.set(atlas.get_img(idx) + ":" + idx, img);
                }
            } catch (error) {
                console.warn("Using original tile for " + name, error);
            }
        })))
        .catch(error => console.warn("Using original tiles", error));

    function paint(ctx, atlas, idx, x, y, width, height, clip = 32) {
        const img = images.get(atlas.get_img(idx) + ":" + idx);
        if (!img) return false;
        const fraction = Math.max(0, Math.min(32, clip)) / 32;
        ctx.imageSmoothingEnabled = false;
        if (fraction)
            ctx.drawImage(img, 0, 0, img.width, img.height * fraction,
                          x, y, width, height * fraction);
        return true;
    }
    return {ready, paint};
});
