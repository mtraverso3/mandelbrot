import { difference, zoomRatio } from './mandelbrot_web.js';
import { depthOf, magnified, panned } from './view.js';

// Keeps the picture up with a view that moves many times in a row, by the wheel, held keys or
// fingers. Every screen refresh stretches the finished frames over the view, while new frames of
// wherever it is by then render one after another, never waiting for it to stop.

// New frames aim to take this long, shrinking down to this fraction of the canvas for it
const FRAME_SECONDS = 0.05;
const MIN_FRAME_SCALE = 0.25;
// Frames show this much more than the view, as moving on uncovers what is around it
const MARGIN = 1.25;
// Up to this much more while zooming out, for what the view uncovers until the next frame
const MAX_MARGIN = 4;
// How many times as sharp as the frames there are a new one has to be to be worth it
const SHARPER = 1.25;
// Choosing iterations can cost more than a frame, so only this many doublings of the zoom choose
// them again
const CHOOSE_ITERATIONS_EVERY = 3;
// Seconds to cover most of the way to the view when gliding
const GLIDE_SECONDS = 0.05;
// In pixels at the edge of the canvas
const GLIDE_TOLERANCE = 1;
// The view waits this long for a frame that covers it before it shows blank edges
const MAX_WAIT_MS = 3000;
// Halvings of a step to find how much of it the frames cover
const COVER_STEPS = 6;
const SETTLE_MS = 150;

/**
 * `host` connects the motion to the page: `size()`, the canvas, `draw(view)`, which tells whether
 * frames are still fading and need drawing again, `covers(view, most)`,
 * whether a frame so far fills it, magnified at most that many times, `addFrame(frame)` and
 * `renderKeyframe(view, width, height, chooseIterations)`, `lastRenderSeconds()` of the last
 * full render, and `onSettled()`, called once the view has stopped moving.
 */
export function createMotion(host) {
    let active = false;
    let request = 0;
    let lastTime = null;
    let target = null;
    // The view on screen, which follows the target, gliding there or as fast as frames cover it
    let shown = null;
    let glides = false;
    let waitingSince = null;
    let drawn = false;
    let movedAt = 0;
    // Bumped to disown the frame in flight
    let epoch = 0;
    let pending = false;
    // The view the last frame was started for, and its depth when iterations were last chosen
    let framed = null;
    // The last view looked at for whether it needs a frame
    let checked = null;
    let chosenAt = 0;
    let scale = 1;
    // Whether a frame was started since the view began to move
    let moving = false;

    const fitScale = (seconds, current) => {
        const fit = seconds > 0 ? current * Math.sqrt(FRAME_SECONDS / seconds) : 1;
        return Math.min(Math.max(fit, MIN_FRAME_SCALE), 1);
    };

    // Moves from view `from` to `to`, gradually with `glide`
    function move(from, to, glide) {
        if (!active) {
            active = true;
            shown = framed = checked = from;
            chosenAt = depthOf(from);
            scale = fitScale(host.lastRenderSeconds(), 1);
            lastTime = null;
            waitingSince = null;
            moving = false;
        }
        target = to;
        glides = glide;
        // Drags stay under the pointer, even where that uncovers blank edges
        if (!glide && zoomRatio(to.zoom, shown.zoom) >= 1) shown = to;
        drawn = false;
        movedAt = performance.now();
        requestFrame();
    }

    function requestFrame() {
        request ||= requestAnimationFrame(refresh);
    }

    function refresh(time) {
        request = 0;
        const dt = lastTime === null ? 1 / 60 : Math.min((time - lastTime) / 1000, 0.1);
        lastTime = time;
        if (shown !== target) {
            const next = followed(glides ? Math.exp(-dt / GLIDE_SECONDS) : 0, time);
            if (next !== shown) drawn = false;
            shown = next;
        }
        if (!drawn) drawn = !host.draw(shown);
        if (shown === target && performance.now() - movedAt >= SETTLE_MS) {
            stop();
            host.onSettled();
            return;
        }
        renderFrame();
        requestFrame();
    }

    // The view on screen once only `left` of the way to the target remains, or as far towards
    // that as the frames cover
    function followed(left, time) {
        const next = glided(left);
        if (host.covers(next)) {
            waitingSince = null;
            return next;
        }
        waitingSince ??= time;
        if (time - waitingSince >= MAX_WAIT_MS) return next;
        let covered = shown;
        let [near, far] = [1, left];
        for (let i = 0; i < COVER_STEPS; i++) {
            const middle = (near + far) / 2;
            const view = glided(middle);
            if (host.covers(view)) {
                covered = view;
                near = middle;
            } else {
                far = middle;
            }
        }
        return covered;
    }

    // The view between the one on screen and the target with `left` of the way remaining. The
    // point that stays in place between them, such as the one under the cursor, stays there.
    function glided(left) {
        const size = host.size();
        const dx = difference(shown.x, target.x, target.zoom);
        const dy = difference(shown.y, target.y, target.zoom);
        const ratio = zoomRatio(target.zoom, shown.zoom);
        const factor = ratio ** -left;
        const centered = Math.abs(ratio - 1) < 1e-6 ? left : (ratio ** left - 1) / (ratio - 1);
        const off = Math.max(Math.abs(dx), Math.abs(dy)) * centered * size.width;
        const stretch = Math.abs(ratio ** left - 1) * Math.max(size.width, size.height) / 2;
        if (off < GLIDE_TOLERANCE && stretch < GLIDE_TOLERANCE) return target;
        return panned(magnified(target, factor), dx * centered * factor, dy * centered * factor);
    }

    function renderFrame() {
        if (pending || checked === target) return;
        checked = target;
        const ratio = zoomRatio(target.zoom, framed.zoom);
        // It likely zooms out as much again by the next frame
        const least = ratio > 1 ? 1 : MARGIN;
        const margin = moving ? Math.min(Math.max(least / ratio, least), MAX_MARGIN) : least;
        // The frames there are hide any that is not sharper. Halfway to their edges, it is time for
        // the next.
        const needed = margin > 1 ? magnified(target, 1 / Math.sqrt(margin)) : target;
        if (host.covers(needed, SHARPER * margin / scale)) return;
        moving = true;
        framed = target;
        pending = true;
        const started = epoch;
        const since = performance.now();
        const { width, height } = host.size();
        const depth = depthOf(target);
        const choose = Math.abs(depth - chosenAt) >= CHOOSE_ITERATIONS_EVERY;
        if (choose) chosenAt = depth;
        const view = margin > 1 ? magnified(target, 1 / margin) : target;
        const across = (side) => Math.max(1, Math.round(side * scale));
        host.renderKeyframe(view, across(width), across(height), choose).then((frame) => {
            if (started !== epoch) return;
            pending = false;
            if (!choose) scale = fitScale((performance.now() - since) / 1000, scale);
            host.addFrame(frame);
            drawn = false;
        });
    }

    // Shows the view itself if it was still gliding there
    function stop() {
        if (!active) return;
        active = false;
        epoch++;
        pending = false;
        cancelAnimationFrame(request);
        request = 0;
        if (shown !== target || !drawn) host.draw(target);
    }

    return { move, stop, get active() { return active; } };
}
