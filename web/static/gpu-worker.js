import { sameBands } from './bands.js';
import { toColoring } from './colors.js';
import init, { GpuViewer, View } from './mandelbrot_web.js';

// Renders in quick succession share buffers, which are too large to hold on to for longer
const RELEASE_AFTER_MS = 2000;

let viewer = null;

const target = ({ fractal, x, y, zoom }) => new View(fractal, x, y, zoom);

const ready = (async () => {
    await init();
    try {
        viewer = await GpuViewer.create();
        self.postMessage({ kind: 'ready', adapter: viewer.adapterName });
        openCanvas();
    } catch (error) {
        self.postMessage({ kind: 'unavailable', reason: error.message ?? String(error) });
    }
})();

// Passes that need no more than their picture are drawn to this canvas, which saves reading them
// back from the GPU. Null where the browser cannot do that.
let canvas = null;

async function openCanvas() {
    try {
        if (!await canvasWorks()) return;
        const opened = new OffscreenCanvas(1, 1);
        viewer.drawTo(opened);
        canvas = opened;
    } catch (error) {
        console.warn(`Reading every frame back from the GPU: ${error.message ?? error}`);
    }
}

// Safari takes the picture off the canvas without waiting for the GPU to finish it, so parts of it
// can be blank or out of date. Every browser on iPhones is Safari inside.
const IS_SAFARI = /AppleWebKit/.test(navigator.userAgent) && !/Chrom(e|ium)\//.test(navigator.userAgent);

// Some setups lose the device over drawing to a canvas, or leave the canvas blank, so this tries
// it on a device of its own
async function canvasWorks() {
    if (IS_SAFARI) return false;
    const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
    const device = await adapter.requestDevice();
    const trial = new OffscreenCanvas(1, 1);
    const context = trial.getContext('webgpu');
    context.configure({ device, format: 'rgba8unorm', alphaMode: 'premultiplied' });
    const encoder = device.createCommandEncoder();
    const view = context.getCurrentTexture().createView();
    const clearValue = [1, 1, 1, 1];
    encoder.beginRenderPass({ colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store', clearValue }] }).end();
    device.queue.submit([encoder.finish()]);
    const copy = new OffscreenCanvas(1, 1).getContext('2d');
    copy.drawImage(trial.transferToImageBitmap(), 0, 0);
    const drawn = copy.getImageData(0, 0, 1, 1).data.every((channel) => channel === 255);
    device.destroy();
    return drawn;
}

// Draws a pass on the canvas and passes it on as bitmaps, resolving to whether it finished
function draw({ generation, view, iterations, colors }, { pass, width, height }, bands) {
    return viewer.draw(
        target(view),
        width, height, iterations, toColoring(colors),
        bands,
        (firstRow) => {
            const bitmap = canvas.transferToImageBitmap();
            const band = {
                kind: 'band', generation, pass, bitmap, width,
                firstColumn: 0, columnCount: width, firstRow, rowCount: bitmap.height, bands,
            };
            self.postMessage(band, [bitmap]);
        },
    );
}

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
    const { generation, view, iterations, colors, bands } = job;
    try {
        if (job.kind === 'iterations') {
            const limit = await viewer.autoIterations(target(view), job.width, job.height);
            if (limit !== undefined) self.postMessage({ kind: 'iterations', generation, iterations: limit });
            return;
        }
        if (job.kind === 'refine') {
            await viewer.refine(
                target(view),
                job.width, job.height, job.samples, iterations, toColoring(colors),
                bands,
                job.pixels, job.round,
                (first, pixels) => self.postMessage({ kind: 'pixels', generation, first, pixels }, [pixels.buffer]),
            );
            return;
        }
        const full = job.passes[job.passes.length - 1];
        const chosen = await viewer.chooseBands(
            target(view),
            full.width, full.height, iterations,
            bands ?? [],
        );
        if (!chosen) return;
        // The page only shifts the last picture into place if it keeps its colors
        const used = Array.from(chosen);
        const shifts = job.shiftParts && sameBands(used, bands);
        if (shifts) self.postMessage({ kind: 'shift', generation });
        const whole = ({ width, height }) => [{ left: 0, top: 0, width, height }];
        for (const { pass, width, height } of job.passes) {
            if (canvas && (pass === 'preview' || pass === 'keyframe')) {
                if (latest !== job) return;
                if (!await draw(job, { pass, width, height }, used)) return;
                continue;
            }
            for (const part of shifts ? job.shiftParts : whole({ width, height })) {
                // Starting a pass would cancel a newer job
                if (latest !== job) return;
                const finished = await viewer.render(
                    target(view),
                    width, height, iterations, toColoring(colors),
                    used,
                    [part.left, part.top, part.width, part.height],
                    pass === 'full',
                    (row, pixels, escapes) => {
                        const band = {
                            kind: 'band', generation, pass, pixels, width,
                            firstColumn: part.left, columnCount: part.width,
                            firstRow: part.top + row, rowCount: pixels.length / 4 / part.width,
                            bands: used, escapes,
                        };
                        self.postMessage(band, escapes ? [pixels.buffer, escapes.buffer] : [pixels.buffer]);
                    },
                );
                if (!finished) return;
            }
        }
    } catch (error) {
        self.postMessage({ kind: 'failed', generation, tooLarge: error.name === 'TooLarge', reason: error.message ?? String(error) });
    } finally {
        if (latest === job) releaseTimer = setTimeout(() => viewer.release(), RELEASE_AFTER_MS);
    }
};
