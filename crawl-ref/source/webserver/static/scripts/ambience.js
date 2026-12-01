define(function () {
    "use strict";
    const preference = "webtiles.ambience";
    let context, source, gain, pending, room, enabled = true;
    try { enabled = localStorage.getItem(preference) !== "false"; }
    catch (_) { /* Keep the preference for this visit when storage is blocked. */ }
    const buttons = new Set();

    // Browsers can suspend Web Audio until a trusted click or keypress.
    function unlock() {
        if (enabled && room && context?.state === "suspended") update();
    }
    document.addEventListener("click", unlock, true);
    document.addEventListener("keydown", unlock, true);

    function controls() {
        for (const button of buttons) {
            button.hidden = !room;
            button.textContent = "Ambience " + (enabled ? "on" : "off");
            button.setAttribute("aria-pressed", String(enabled));
        }
    }

    async function update() {
        if (pending) pending.abort();
        pending = null;
        if (source) {
            const now = context.currentTime;
            const level = gain.gain.value;
            gain.gain.cancelScheduledValues(now);
            gain.gain.setValueAtTime(level, now);
            gain.gain.linearRampToValueAtTime(0, now + .35);
            source.stop(now + .36);
            source = null;
        }
        controls();
        if (!enabled || !room) return;
        const request = new AbortController();
        pending = request;
        try {
            context = context || new AudioContext();
            await context.resume();
            if (request.signal.aborted) return;
            const response = await fetch("/static/music/" + room + ".ogg", {signal: request.signal});
            if (!response.ok) throw Error(response.statusText);
            const buffer = await context.decodeAudioData(await response.arrayBuffer());
            if (request.signal.aborted) return;
            source = context.createBufferSource();
            gain = context.createGain();
            source.buffer = buffer;
            source.loop = true;
            source.connect(gain).connect(context.destination);
            gain.gain.setValueAtTime(0, context.currentTime);
            gain.gain.linearRampToValueAtTime(.7, context.currentTime + 1.2);
            source.start();
        } catch (error) {
            if (request.signal.aborted) return;
            if (error.name === "NotAllowedError" && context?.state === "suspended") return;
            console.warn("Ambient audio unavailable", error);
            enabled = false;
            controls();
            for (const button of buttons) button.textContent = "Retry ambience";
        }
    }

    function setRoom(next) {
        if (next === room) return;
        room = next;
        update();
    }

    function bind(button, music) {
        buttons.add(button);
        controls();
        button.onclick = function () {
            enabled = !enabled;
            try { localStorage.setItem(preference, String(enabled)); }
            catch (_) { /* The in-memory choice still applies. */ }
            if (enabled && music) music.pause();
            update();
        };
        if (music) music.addEventListener("play", function () {
            if (enabled) {
                enabled = false;
                update();
            }
        });
    }

    return {bind, setRoom, unbind: button => buttons.delete(button)};
});
