import { toColoring, tracksDerivative } from './colors.js';
import init, { View, lastOrbit, recolor, renderEscapes, renderPixels, renderRows, setUp, shareOrbit } from './mandelbrot_web.js';

let ready = null;

const target = ({ fractal, x, y, zoom }) => new View(fractal, x, y, zoom);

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
        const orbit = lastOrbit();
        self.postMessage({ ...task, iterations: chosen, bands: used, orbit }, orbit.slice(-1).map((points) => points.buffer));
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
