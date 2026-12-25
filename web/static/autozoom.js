import { difference, maxZoom, zoomFromLog2 } from './mandelbrot_web.js';
import { depthOf, offsetFromCenter, panned } from './view.js';

// Zooms in continuously by stretching keyframes, each rendered AHEAD deeper than the last while
// the one before it is on screen. The view heads for a target that eases into the center, and the
// target follows the most detailed part of each new keyframe.
//
// The path is a list of segments, each heading for its own target from some zoom on. A new
// target starts a segment at the deepest keyframe, where the path already passes through its
// center, so every keyframe keeps covering the path deeper than it as long as the view moves
// slower than the keyframe's edges grow. Each segment blends in from the one it replaces with
// a smoothstep, so neither the position nor the direction of motion jumps.
//
// Depths are in doublings of the zoom, and distances in widths of the view they are measured in.

const AHEAD = 1;
// Zooming this much further than a keyframe stalls until the next one is ready. A little past
// AHEAD, so the zoom can always reach the depth where the next keyframe starts to cover it.
const MAX_STRETCH = AHEAD + 0.07;
// In keyframe pixels, so rounding never makes a keyframe miss the view it was rendered for
const COVER_TOLERANCE = 1;
// Keyframes that take longer than a doubling of the zoom come out smaller, down to this
// fraction of the canvas, so heavy regions slow the zoom less
const MIN_KEYFRAME_SCALE = 0.35;
// Iteration needs change slowly with depth, and choosing them can cost more than a keyframe
const CHOOSE_ITERATIONS_EVERY = 3;
// Keyframes closer than this would barely move the zoom along
const MIN_KEYFRAME_STEP = 1 / 8;
const CROSSFADE_MS = 250;
// The target's offset from the center shrinks as zoom^-(centering - 1). Keyframes only cover
// the path while the view moves by less than their edges grow, so targets far off center are
// centered more slowly, down to not at all, like zooming in at the cursor.
const CENTERING = 2;
const COVER_MARGIN = 0.9;
// A new path takes over from the old one gradually over this depth
const BLEND = 2;
// Seconds for the zoom rate to settle, so it eases in and out of speed changes and stalls
const EASE_SECONDS = 0.5;
// In doublings per second, so easing towards the end of the zoom arrives there
const SLOWEST = 0.25;
// Flights to a destination go faster than the chosen speed to take no longer than this
const FLIGHT_SECONDS = 10;
const DETAIL_COLUMNS = 64;
const SEARCH_RADIUS = 0.15;
// Interior is white; next to it escapes take the most iterations, so steering avoids it
const WHITE = 250;
const WHITE_NEIGHBORHOOD = 4;
const WHITE_PENALTY = 4;
// After a click, the zoom keeps its target for this much deeper
const MANUAL_DEPTH = 4;
const UI_INTERVAL_MS = 250;

/**
 * `host` connects the zoom to the page: `view()`, `show(view, withControls)`, `size()`, `finished()`,
 * `renderKeyframe(view, width, height, chooseIterations)`, `rectIn(source, view)`, `clear()`,
 * `drawFrom(source, view, alpha)`, `keyframeScale()` at most, `lastRenderSeconds()` of the
 * last full render at the canvas size, `speed()`, `onChange(active)` and
 * `onEnd(destination)`, called on reaching the deepest zoom, or the destination of a flight.
 */
export function createAutoZoom(host) {
    let active = false;
    let frameRequest = 0;
    let lastTime = 0;
    let lastUi = 0;
    let depth = 0;
    // Finished keyframes with their `depth`, shallowest first
    let keyframes = [];
    // Bumped whenever keyframes in flight stop matching the path
    let epoch = 0;
    let pending = false;
    let path = [];
    let manualUntil = 0;
    let shown = null;
    let fading = null;
    let scale = 1;
    let rate = 0;
    let rendered = 0;
    // The view a flight ends at, or null to zoom on and on
    let destination = null;
    let flightSpeed = 0;

    // The zoom and depth of the destination, or of the deepest view there is
    let end = null;

    const speed = () => Math.max(host.speed(), flightSpeed);

    function headFor(view) {
        destination = view;
        const zoom = view?.zoom ?? maxZoom();
        end = { zoom, depth: depthOf({ zoom }) };
        flightSpeed = view ? (end.depth - depth) / FLIGHT_SECONDS : 0;
    }

    function segmentAt(at) {
        return path.findLast((segment) => segment.depth <= at) ?? path[0];
    }

    // The view at depth `at` on the way along `segment`, which stops at the end
    function viewOn(segment, at) {
        if (at > end.depth) return viewOn(segment, end.depth);
        const zoom = at === end.depth ? end.zoom : zoomFromLog2(at);
        // Distances grow with the depth, but the target draws closer faster
        const shrink = 2 ** ((segment.depth - at) * (segment.centering - 1));
        const own = panned({ ...segment.target, zoom }, segment.dx * shrink, segment.dy * shrink);
        if (!segment.replaces || at >= segment.depth + BLEND) return own;
        const t = Math.max((at - segment.depth) / BLEND, 0);
        const weight = t * t * (3 - 2 * t);
        const old = viewOn(segment.replaces, at);
        return panned(old, weight * difference(own.x, old.x, zoom), weight * difference(own.y, old.y, zoom));
    }

    const viewAt = (at) => viewOn(segmentAt(at), at);

    // The fastest the view moves while `segment` blends in, as a fraction of how fast the
    // edges of keyframes grow, which bounds how fast it may move and stay covered
    function fastest(segment) {
        const { width, height } = host.size();
        const steps = 24;
        // How much the edges grow in a step, in half widths and half heights
        const growth = (BLEND * Math.LN2) / steps;
        let fastest = 0;
        let last = viewOn(segment, segment.depth);
        for (let i = 1; i <= steps; i++) {
            const next = viewOn(segment, segment.depth + (BLEND * i) / steps);
            const vx = Math.abs(difference(next.x, last.x, next.zoom)) * 2;
            const vy = Math.abs(difference(next.y, last.y, next.zoom)) * 2 * (width / height);
            fastest = Math.max(fastest, vx / growth, vy / growth);
            last = next;
        }
        return fastest;
    }

    // Heads for `target` from depth `from` on
    function aimFrom(from, target) {
        const view = path.length ? viewAt(from) : host.view();
        const replaces = path.length ? segmentAt(from) : null;
        const dx = difference(view.x, target.x, view.zoom);
        const dy = difference(view.y, target.y, view.zoom);
        const { width, height } = host.size();
        const room = Math.min(1 / 2 / Math.abs(dx), height / width / 2 / Math.abs(dy));
        const segment = { target, depth: from, dx, dy, centering: Math.max(Math.min(CENTERING, COVER_MARGIN * room), 1), replaces };
        // Blending into a sharp turn moves faster than either path, so it centers more gently
        // or, failing that, turns without blending
        while (segment.replaces && fastest(segment) > 1) {
            if (segment.centering > 1) segment.centering = Math.max(segment.centering - 0.25, 1);
            else segment.replaces = null;
        }
        path = path.filter((segment) => segment.depth < from);
        path.push(segment);
        // Segments the zoom has passed for good, and finished blends, are no longer needed
        const current = path.findLastIndex((segment) => segment.depth <= depth);
        if (current > 0) path = path.slice(current);
        for (const segment of path) {
            if (depth >= segment.depth + BLEND) segment.replaces = null;
        }
    }

    // Scales keyframes so they take about as long to render as the zoom takes to double
    function keyframeScale(seconds, current = 1) {
        const budget = 1 / speed();
        const scale = seconds > 0 ? current * Math.sqrt(budget / seconds) : host.keyframeScale();
        return Math.min(Math.max(scale, MIN_KEYFRAME_SCALE), host.keyframeScale());
    }

    function covers(frame, view) {
        const rect = host.rectIn(frame, view);
        return rect.x >= -COVER_TOLERANCE && rect.y >= -COVER_TOLERANCE
            && rect.x + rect.width <= frame.canvas.width + COVER_TOLERANCE
            && rect.y + rect.height <= frame.canvas.height + COVER_TOLERANCE;
    }


    function bestFor(view) {
        return keyframes.findLast((frame) => covers(frame, view)) ?? null;
    }

    function usable(at) {
        const best = bestFor(viewAt(at));
        return best && at - best.depth <= MAX_STRETCH ? best : null;
    }

    // The deepest the zoom can go up to `far` with what the keyframes draw
    function reach(far) {
        if (usable(far)) return far;
        let near = depth;
        for (let i = 0; i < 12; i++) {
            const middle = (near + far) / 2;
            if (usable(middle)) near = middle;
            else far = middle;
        }
        return near;
    }

    function frame(time) {
        const dt = Math.min((time - lastTime) / 1000, 0.1);
        lastTime = time;
        const easing = 1 - Math.exp(-dt / EASE_SECONDS);
        rate += (speed() - rate) * easing;
        // Eases towards where the keyframes run out, instead of stopping dead there
        const limit = reach(Math.min(depth + 2 * rate * EASE_SECONDS, end.depth));
        const eased = Math.max(depth + (limit - depth) * easing, Math.min(depth + SLOWEST * dt, limit));
        const next = Math.min(depth + rate * dt, eased);
        if (dt > 0) rate = Math.min(rate, (next - depth) / dt);
        const best = usable(next) ?? usable(depth) ?? shown;
        depth = next;
        const view = viewAt(depth);

        if (best !== shown) {
            fading = shown && { frame: shown, since: time };
            shown = best;
        }
        host.clear();
        const fade = fading ? Math.min((time - fading.since) / CROSSFADE_MS, 1) : 1;
        if (fading && fade < 1) host.drawFrom(fading.frame, view);
        if (shown) host.drawFrom(shown, view, fade);
        if (fade >= 1) fading = null;

        host.show(view, time - lastUi > UI_INTERVAL_MS);
        if (time - lastUi > UI_INTERVAL_MS) lastUi = time;
        schedule();
        if (depth >= end.depth) {
            host.onEnd(destination);
            return;
        }
        frameRequest = requestAnimationFrame(frame);
    }

    // As deep as the deepest keyframe still covers the path, so the zoom never stalls between
    // them, and no further than the zoom may stretch it
    function nextKeyframeDepth() {
        const deepest = keyframes.at(-1);
        let far = Math.min(deepest ? deepest.depth + AHEAD : depth, end.depth);
        if (!deepest || covers(deepest, viewAt(far))) return far;
        let near = deepest.depth;
        for (let i = 0; i < 8; i++) {
            const middle = (near + far) / 2;
            if (covers(deepest, viewAt(middle))) near = middle;
            else far = middle;
        }
        return Math.min(Math.max(near, deepest.depth + MIN_KEYFRAME_STEP, Math.min(depth, far)), end.depth);
    }

    function schedule() {
        const deepest = keyframes.at(-1)?.depth ?? depth - AHEAD;
        if (pending || deepest >= end.depth || deepest > depth + AHEAD) return;
        pending = true;
        const started = epoch;
        const { width, height } = host.size();
        const at = nextKeyframeDepth();
        const since = performance.now();
        const choose = rendered++ % CHOOSE_ITERATIONS_EVERY === 0;
        host.renderKeyframe(viewAt(at), Math.round(width * scale), Math.round(height * scale), choose).then((finished) => {
            if (!active || started !== epoch) return;
            pending = false;
            const frame = { ...finished, depth: at };
            // Render time grows with the pixel count, so with the square of the scale
            const seconds = (performance.now() - since) / 1000;
            scale = keyframeScale(seconds, scale);
            keyframes.push(frame);
            // Only keyframes at least as deep as the one covering the zoom are still useful
            const covering = keyframes.findLastIndex((frame) => frame.depth <= depth);
            keyframes = keyframes.slice(Math.max(covering, 0));
            if (depth >= manualUntil) steer(frame);
        });
    }

    // Keyframes deeper than the current zoom were rendered for the old path
    function dropAhead() {
        keyframes = keyframes.filter((frame) => frame.depth <= depth || frame === shown);
        epoch++;
        pending = false;
    }

    function steer(frame) {
        const target = detailNear(frame, path.at(-1).target);
        if (target) aimFrom(Math.max(frame.depth, depth), target);
    }

    // The most detailed point of `frame` near `around`, scored on a coarse grid
    function detailNear(frame, around) {
        const columns = DETAIL_COLUMNS;
        const rows = Math.max(1, Math.round((columns * frame.canvas.height) / frame.canvas.width));
        const grid = document.createElement('canvas');
        grid.width = columns;
        grid.height = rows;
        const context = grid.getContext('2d', { willReadFrequently: true });
        context.imageSmoothingQuality = 'high';
        context.drawImage(frame.canvas, 0, 0, columns, rows);
        const pixels = context.getImageData(0, 0, columns, rows).data;
        const at = (x, y) => 4 * (y * columns + x);
        const white = (x, y) => Math.min(pixels[at(x, y)], pixels[at(x, y) + 1], pixels[at(x, y) + 2]) >= WHITE;
        const whiteNear = (x, y) => {
            let count = 0;
            let total = 0;
            for (let ny = Math.max(y - WHITE_NEIGHBORHOOD, 0); ny <= Math.min(y + WHITE_NEIGHBORHOOD, rows - 1); ny++) {
                for (let nx = Math.max(x - WHITE_NEIGHBORHOOD, 0); nx <= Math.min(x + WHITE_NEIGHBORHOOD, columns - 1); nx++) {
                    count += white(nx, ny);
                    total++;
                }
            }
            return count / total;
        };

        // Keyframes span the view's width at any resolution
        const { x, y, zoom } = frame.view;
        const centerX = difference(around.x, x, zoom) * columns + columns / 2;
        const centerY = difference(around.y, y, zoom) * columns + rows / 2;
        const radius = SEARCH_RADIUS * columns;
        let best = null;
        let bestScore = 0;
        for (let y = 0; y < rows - 1; y++) {
            for (let x = 0; x < columns - 1; x++) {
                const distance = Math.hypot(x + 0.5 - centerX, y + 0.5 - centerY);
                if (distance > radius) continue;
                let contrast = 0;
                for (let channel = 0; channel < 3; channel++) {
                    const value = pixels[at(x, y) + channel];
                    contrast += Math.abs(value - pixels[at(x + 1, y) + channel]);
                    contrast += Math.abs(value - pixels[at(x, y + 1) + channel]);
                }
                const score = contrast * (1 - whiteNear(x, y)) ** WHITE_PENALTY * Math.exp(-(((2 * distance) / radius) ** 2));
                if (score > bestScore) {
                    bestScore = score;
                    best = { x: x + 0.5, y: y + 0.5 };
                }
            }
        }
        if (!best) return null;
        return panned(frame.view, (best.x - columns / 2) / columns, (best.y - rows / 2) / columns);
    }

    // Zooms on and on into detail or, given a deeper view with its center on screen, flies there
    function start(to = null) {
        if (active) return;
        active = true;
        const view = host.view();
        depth = depthOf(view);
        headFor(to);
        path = [];
        aimFrom(depth, to ?? view);
        const latest = host.finished();
        const finished = latest && { ...latest, depth: depthOf(latest.view) };
        keyframes = finished ? [finished] : [];
        shown = keyframes[0] ?? null;
        fading = null;
        pending = false;
        scale = keyframeScale(host.lastRenderSeconds());
        rate = 0;
        rendered = 0;
        epoch++;
        manualUntil = to ? Infinity : 0;
        if (finished && !to) steer(finished);
        lastTime = lastUi = performance.now();
        frameRequest = requestAnimationFrame(frame);
        host.onChange(true);
    }

    // Leaves the view as it is and returns the keyframe it is drawn from
    function stop() {
        if (!active) return null;
        active = false;
        cancelAnimationFrame(frameRequest);
        epoch++;
        host.onChange(false);
        return shown;
    }

    // Heads for a point of the canvas instead, for a while
    function retarget(px, py) {
        headFor(null);
        const { dx, dy } = offsetFromCenter(host.size(), px, py);
        aimFrom(depth, panned(viewAt(depth), dx, dy));
        manualUntil = depth + MANUAL_DEPTH;
        dropAhead();
    }

    return { start, stop, retarget, get active() { return active; } };
}
