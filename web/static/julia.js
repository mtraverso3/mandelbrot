import { offsetFromCenter, panned } from './view.js';

// Each point of a fractal stands for a Julia set. This shows that of the point under the
// pointer, or at the center of the view without one, in a corner of the page.

const SHARP_AFTER_MS = 120;

/**
 * Draws on `corner` while shown. `host` connects it to the page: `canvas`, with the picture the
 * pointer moves over, `view()` and `colors()`. It has to call `update()` when those change.
 */
export function createJulia(corner, host) {
    const context = corner.getContext('2d');
    let worker = null;
    let shown = false;
    let frameRequest = 0;
    let pointer = null;
    let busy = false;
    // What the picture shows or is about to
    let latest = {};
    let changed = 0;

    host.canvas.addEventListener('pointermove', (event) => {
        const { left, top, width, height } = host.canvas.getBoundingClientRect();
        pointer = { x: (event.clientX - left) / width, y: (event.clientY - top) / height };
        update();
    });
    // Fingers leave no pointer behind, so the last touched point stays
    host.canvas.addEventListener('pointerleave', (event) => {
        if (event.pointerType !== 'mouse') return;
        pointer = null;
        update();
    });

    function start() {
        worker = new Worker(new URL('julia-worker.js', import.meta.url), { type: 'module' });
        worker.onmessage = ({ data: { size, pixels } }) => {
            busy = false;
            corner.width = corner.height = size;
            context.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer), size), 0, 0);
        };
        worker.onerror = (event) => console.warn(`Julia preview failed: ${event.message}`);
    }

    // Draws anew if anything changed
    function update() {
        if (shown) frameRequest ||= requestAnimationFrame(frame);
    }

    // Coarser on the move than at rest, to keep up with the pointer. Goes on until it is sharp.
    function frame(time) {
        frameRequest = 0;
        const [view, colors] = [host.view(), host.colors()];
        if (view !== latest.view || colors !== latest.colors || pointer !== latest.pointer) {
            changed = time;
            latest = { view, colors, pointer, size: 0 };
        }
        const rests = time - changed > SHARP_AFTER_MS;
        const sharp = rests ? Math.min(window.devicePixelRatio || 1, 2) : 1;
        const size = 2 * Math.round((corner.clientWidth * sharp) / 2);
        if (busy || !rests) update();
        if (busy || size <= latest.size) return;
        latest.size = size;
        busy = true;
        const { x, y } = pointer ?? { x: 0.5, y: 0.5 };
        const { width, height } = host.canvas;
        const { dx, dy } = offsetFromCenter(host.canvas, x * width, y * height);
        const point = panned(view, dx, dy);
        worker.postMessage({ fractal: view.fractal, x: Number(point.x), y: Number(point.y), size, colors });
    }

    function show(on) {
        if (on === shown) return;
        shown = on;
        corner.parentElement.hidden = !on;
        cancelAnimationFrame(frameRequest);
        frameRequest = 0;
        if (!on) return;
        if (!worker) start();
        latest = {};
        update();
    }

    return { show, update, get shown() { return shown; } };
}
