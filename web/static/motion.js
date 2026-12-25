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
// Choosing iterations can cost more than a frame, so only this many doublings of the zoom choose
// them again
const CHOOSE_ITERATIONS_EVERY = 3;
// Seconds to cover most of the way to the view when gliding
const GLIDE_SECONDS = 0.05;
// In pixels at the edge of the canvas
const GLIDE_TOLERANCE = 0.25;
const SETTLE_MS = 150;

/**
 * `host` connects the motion to the page: `size()`, the canvas, `draw(view)`, `addFrame(frame)`
 * and `renderKeyframe(view, width, height, chooseIterations)`, `lastRenderSeconds()` of the last
 * full render, and `onSettled()`, called once the view has stopped moving.
 */
export function createMotion(host) {
    let active = false;
    let request = 0;
    let lastTime = null;
    let target = null;
    // The view on screen, which glides towards the target
    let shown = null;
    let drawn = false;
    let movedAt = 0;
    // Bumped to disown the frame in flight
    let epoch = 0;
    let pending = false;
    // The view the last frame was started for, and its depth when iterations were last chosen
    let framed = null;
    let chosenAt = 0;
    let scale = 1;

    const fitScale = (seconds, current) => {
        const fit = seconds > 0 ? current * Math.sqrt(FRAME_SECONDS / seconds) : 1;
        return Math.min(Math.max(fit, MIN_FRAME_SCALE), 1);
    };

    // Moves from view `from` to `to`, gradually with `glide`
    function move(from, to, glide) {
        if (!active) {
            active = true;
            shown = framed = from;
            chosenAt = depthOf(from);
            scale = fitScale(host.lastRenderSeconds(), 1);
            lastTime = null;
        }
        target = to;
        if (!glide) shown = to;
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
            shown = glided(dt);
            drawn = false;
        }
        if (!drawn) host.draw(shown);
        drawn = true;
        if (shown === target && performance.now() - movedAt >= SETTLE_MS) {
            stop();
            host.onSettled();
            return;
        }
        renderFrame();
        requestFrame();
    }

    // The view on screen after another `dt` seconds. The point that stays in place between it
    // and the target, such as the one under the cursor, stays there all the way.
    function glided(dt) {
        const size = host.size();
        const left = Math.exp(-dt / GLIDE_SECONDS);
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
        if (pending || framed === target) return;
        pending = true;
        const zoomsIn = zoomRatio(target.zoom, framed.zoom) > 1;
        framed = target;
        const started = epoch;
        const since = performance.now();
        const { width, height } = host.size();
        const depth = depthOf(target);
        const choose = Math.abs(depth - chosenAt) >= CHOOSE_ITERATIONS_EVERY;
        if (choose) chosenAt = depth;
        const view = zoomsIn ? target : magnified(target, 1 / MARGIN);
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
