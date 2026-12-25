import init, { GpuViewer } from './mandelbrot_web.js';

// Renders in quick succession share buffers, which are too large to hold on to for longer
const RELEASE_AFTER_MS = 2000;

let viewer = null;

const ready = (async () => {
    await init();
    try {
        viewer = await GpuViewer.create();
        self.postMessage({ kind: 'ready', adapter: viewer.adapterName });
    } catch (error) {
        self.postMessage({ kind: 'unavailable', reason: error.message ?? String(error) });
    }
})();

let latest = null;
let releaseTimer = null;

// Renders a job's passes in order; a newer job cancels whatever is still running
self.onmessage = async ({ data: job }) => {
    latest = job;
    clearTimeout(releaseTimer);
    await ready;
    if (job.kind === 'cancel') {
        viewer.cancel();
        releaseTimer = setTimeout(() => viewer.release(), RELEASE_AFTER_MS);
        return;
    }
    const { generation, view, iterations, normal, palette, bands } = job;
    try {
        if (job.kind === 'iterations') {
            const limit = await viewer.autoIterations(view.x, view.y, view.zoom, job.width, job.height);
            if (limit !== undefined) self.postMessage({ kind: 'iterations', generation, iterations: limit });
            return;
        }
        if (job.kind === 'refine') {
            await viewer.refine(
                view.x, view.y, view.zoom,
                job.width, job.height, job.samples, iterations, normal, palette,
                bands[0], bands[1],
                job.pixels, job.round,
                (first, pixels) => self.postMessage({ kind: 'pixels', generation, first, pixels }, [pixels.buffer]),
            );
            return;
        }
        const full = job.passes[job.passes.length - 1];
        const chosen = await viewer.chooseBands(
            view.x, view.y, view.zoom,
            full.width, full.height, iterations,
            bands?.[0] ?? NaN, bands?.[1] ?? NaN,
        );
        if (!chosen) return;
        const used = Array.from(chosen);
        for (const { pass, width, height } of job.passes) {
            // Starting a pass would cancel a newer job
            if (latest !== job) return;
            const finished = await viewer.render(
                view.x, view.y, view.zoom,
                width, height, iterations, normal, palette,
                used[0], used[1],
                pass === 'full',
                (firstRow, pixels, escapes) => {
                    const band = {
                        kind: 'band', generation, pass, pixels, width, firstRow,
                        rowCount: pixels.length / 4 / width, bands: used, escapes,
                    };
                    self.postMessage(band, escapes ? [pixels.buffer, escapes.buffer] : [pixels.buffer]);
                },
            );
            if (!finished) return;
        }
    } catch (error) {
        self.postMessage({ kind: 'failed', generation, tooLarge: error.name === 'TooLarge', reason: error.message ?? String(error) });
    } finally {
        if (latest === job) releaseTimer = setTimeout(() => viewer.release(), RELEASE_AFTER_MS);
    }
};
