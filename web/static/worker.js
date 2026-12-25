import { toColoring, tracksDerivative } from './colors.js';
import init, { View, computeOrbit, recolor, renderEscapes, renderPixels, renderRows, sample, setUp, shareOrbit } from './mandelbrot_web.js';

// How long the worker that prepares a view goes on alone, which saves quick views from waiting for
// the others
const ALONE_MS = 4;

let ready = null;

const target = ({ fractal, x, y, zoom }) => new View(fractal, x, y, zoom);

// Samples a part up to `iterations`, or a higher limit while the part can tell that it takes one and
// `raises` allows it
function samplePart({ view, width, height, parts }, part, iterations, raises) {
    for (;;) {
        const [higher, undecided, total, ...escapes] = sample(
            target(view), width, height, iterations, part, parts,
        );
        if (!higher || !raises) return { part, iterations, higher, undecided, total, escapes };
        iterations = higher;
    }
}

// Rejections alone never reach the page's `onerror`
self.onunhandledrejection = ({ reason }) => {
    throw reason;
};

self.onmessage = async ({ data: task }) => {
    // The page may pass on the code it compiled, which saves fetching it here
    if (task.kind === 'start') {
        ready = init({ module_or_path: task.module });
        await ready;
        self.postMessage({ kind: 'started' });
        return;
    }
    ready ??= init();
    await ready;
    const { view, width, height, iterations, colors, bands } = task;
    if (task.kind === 'setup') {
        const [chosen, ...used] = setUp(
            target(view), width, height, iterations,
            bands?.[0] ?? NaN, bands?.[1] ?? NaN,
        );
        self.postMessage({ ...task, iterations: chosen, bands: used });
        return;
    }
    if (task.kind === 'prepare') {
        const deadline = performance.now() + ALONE_MS;
        let limit = iterations;
        let sampled = [];
        while (sampled.length < task.parts && performance.now() < deadline) {
            const result = samplePart(task, sampled.length, limit, false);
            if (task.choosing && result.higher) {
                limit = result.higher;
                sampled = [];
            } else {
                sampled.push(result);
            }
        }
        const orbit = computeOrbit(target(view), width, height, limit);
        const answer = { generation: task.generation, kind: 'prepare', iterations: limit, orbit, sampled };
        self.postMessage(answer, orbit.slice(-1).map((points) => points.buffer));
        return;
    }
    if (task.kind === 'sample') {
        const result = samplePart(task, task.part, iterations, task.raises);
        self.postMessage({ generation: task.generation, kind: 'sample', sampled: [result] });
        return;
    }
    if (task.kind === 'orbit') {
        shareOrbit(target(view), width, height, iterations, ...task.orbit);
        return;
    }
    if (task.kind === 'refine') {
        const pixels = renderPixels(
            target(view),
            width, height, task.samples, iterations, toColoring(colors),
            task.pixels, task.round,
            bands[0], bands[1],
        );
        self.postMessage({ ...task, pixels }, [pixels.buffer]);
        return;
    }
    if (task.pass === 'full') {
        const escapes = renderEscapes(
            target(view),
            width, height, iterations, tracksDerivative(colors),
            task.firstColumn, task.firstRow, task.columnCount, task.rowCount,
            bands[0], bands[1],
        );
        const pixels = recolor(escapes, width, toColoring(colors), bands[0], bands[1]);
        self.postMessage({ ...task, pixels, escapes }, [pixels.buffer, escapes.buffer]);
        return;
    }
    const pixels = renderRows(
        target(view),
        width, height, iterations, toColoring(colors),
        task.firstRow, task.rowCount,
        bands[0], bands[1],
    );
    self.postMessage({ ...task, pixels }, [pixels.buffer]);
};
