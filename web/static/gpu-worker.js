import init, { GpuViewer } from './mandelbrot_web.js';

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

// Renders a job's passes in order; a newer job cancels whatever is still running
self.onmessage = async ({ data: job }) => {
    await ready;
    if (job.kind === 'cancel') {
        viewer.cancel();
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
        for (const { pass, width, height } of job.passes) {
            const finished = await viewer.render(
                view.x, view.y, view.zoom,
                width, height, iterations, normal, palette,
                bands?.[0] ?? NaN, bands?.[1] ?? NaN,
                (firstRow, pixels, used) => {
                    const band = {
                        kind: 'band', generation, pass, pixels, width, firstRow,
                        rowCount: pixels.length / 4 / width, bands: Array.from(used),
                    };
                    self.postMessage(band, [pixels.buffer]);
                },
            );
            if (!finished) return;
        }
    } catch (error) {
        self.postMessage({ kind: 'failed', generation, tooLarge: error.name === 'TooLarge', reason: error.message ?? String(error) });
    }
};
