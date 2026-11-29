define(function () {
    "use strict";

    return function createPaneLayout(root, redraw) {
        const stats = root.querySelector("#stats");
        const log = root.querySelector("#messages_container");
        const measure = document.createElement("span");
        measure.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
        stats.append(measure);
        let frame = 0;
        function schedule() {
            if (!frame) frame = requestAnimationFrame(() => {
                frame = 0;
                if (root.isConnected) redraw();
            });
        }

        function divider(id, label, vertical, panel) {
            const handle = document.createElement("div");
            handle.id = id;
            handle.className = "pane-divider";
            handle.tabIndex = 0;
            handle.title = label;
            handle.setAttribute("role", "separator");
            handle.setAttribute("aria-label", label);
            handle.setAttribute("aria-controls", panel);
            handle.setAttribute("aria-orientation", vertical ? "vertical" : "horizontal");
            root.append(handle);
            const key = "webtiles." + id;
            let fraction = 0, size, extent, low, high, offset;
            try { fraction = Number(localStorage.getItem(key)); } catch (_) {}
            function persist() {
                try { localStorage.setItem(key, String(fraction)); } catch (_) {}
            }
            function move(px) {
                fraction = Math.min(high, Math.max(low, px)) / extent;
                schedule();
            }
            const coordinate = e => vertical ? e.clientX : e.clientY;
            handle.onpointerdown = e => {
                if (e.button !== 0 || !e.isPrimary) return;
                e.preventDefault();
                offset = size - (extent - coordinate(e));
                handle.setPointerCapture(e.pointerId);
            };
            handle.onpointermove = e => {
                if (handle.hasPointerCapture(e.pointerId)) move(extent - coordinate(e) + offset);
            };
            handle.onlostpointercapture = persist;
            handle.onkeydown = e => {
                const keys = vertical ? ["ArrowLeft", "ArrowRight"] : ["ArrowUp", "ArrowDown"];
                if (!keys.includes(e.key)) return;
                e.preventDefault();
                e.stopPropagation();
                move(size + (e.key === keys[0] ? 16 : -16));
                persist();
            };
            return (available, initial, minimum) => {
                extent = available;
                low = Math.min(minimum, Math.round(extent * 0.3));
                high = Math.round(extent * 0.6);
                size = Math.round(Math.min(high, Math.max(low, fraction > 0 && fraction <= 1
                    ? fraction * extent : initial)));
                handle.setAttribute("aria-valuemin", low);
                handle.setAttribute("aria-valuemax", high);
                handle.setAttribute("aria-valuenow", size);
                return size;
            };
        }
        const sidebarSize = divider("sidebar-divider", "Resize sidebar", true, "right_column");
        const logSize = divider("messages-divider", "Resize message log", false, "message_pane");

        return function fit(width, height, statChars, messageLines) {
            measure.style.width = statChars + "ch";
            const style = getComputedStyle(stats);
            const naturalWidth = measure.getBoundingClientRect().width
                + parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
            const line = parseFloat(getComputedStyle(root.querySelector("#messages")).lineHeight);
            const sidebar = sidebarSize(width, naturalWidth, 200);
            const messages = logSize(height, line * (messageLines + 1), Math.ceil(2 * line));
            const atEnd = log.scrollTop + log.clientHeight >= log.scrollHeight - 1;
            root.style.setProperty("--sidebar-width", sidebar + "px");
            root.style.setProperty("--log-height", messages + "px");
            log.style.maxHeight = Math.max(line, messages - line) + "px";
            if (atEnd) log.scrollTop = log.scrollHeight;
            return { width: width - sidebar, height: height - messages,
                     sidebar: root.querySelector("#right_column").clientWidth };
        };
    };
});
