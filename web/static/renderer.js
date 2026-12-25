import { recolor as recolorEscapes, refinePixels } from './mandelbrot_web.js';
import { formatZoom, shorten } from './view.js';

const PREVIEW_DIVISOR = 4;
const BAND_PIXELS = 1 << 16;
// Enough bands for every worker even in small renders, which are often the slow ones
const BANDS_PER_WORKER = 4;
const GPU_START_TIMEOUT_MS = 5000;
// Renders that finish sooner go straight to full resolution without flashing the preview
const PREVIEW_DELAY_MS = 150;
const GPU_AUTO_SAMPLES = 3;
const CPU_AUTO_SAMPLES = 2;
const MAX_REFINE_ROUNDS = 16;
// Summed channel change below which a pixel stops getting more points
const SETTLED = 4;
const TO_LINEAR = Float32Array.from({ length: 256 }, (_, i) => {
    const v = i / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});

function toSrgb(v) {
    const s = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
    return Math.round(Math.min(Math.max(s, 0), 1) * 255);
}

/**
 * Renders the view and settings in `state` to `screen`, a `createScreen`, on the GPU or a pool
 * of CPU workers. One job runs at a time, and starting another drops it. Rendering also writes
 * to `state`: the `iterations` it chose where those are automatic, and the `bands` it used.
 *
 * `host` connects it to the page: `antialias()`, the points per side of a pixel or 'auto',
 * `refineIdle()`, whether to keep smoothing a still view, `onProgress(progress)`, given
 * null or `{ choosing, exporting, keyframe, smoothing, refining, onGpu, percent, elapsed }`,
 * `onChange()` when the iterations or `devices()` changed, `onError(message)`, and `resume()`,
 * called after an export that cut a render short.
 */
export function createRenderer(state, screen, host) {
    const { canvas, context: ctx } = screen;
    const workers = [];
    const idle = [];
    let queue = [];
    let generation = 0;
    let job = null;
    // What the CPU workers share of a view, computed by one of them: its color bands and the
    // points of its reference orbit
    let setup = null;
    // The view iterations were last chosen for, and the limit
    let chosen = null;
    let lastRenderSeconds = 0;
    // What the last finished render's pixels escaped with, `{ job, bands, normals, rows }`, to
    // color it again without iterating; `normals` is whether that includes the directions
    // shading needs
    let escapes = null;

    function startWorkers() {
        const count = Math.min(navigator.hardwareConcurrency || 4, 16);
        for (let i = 0; i < count; i++) {
            const worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
            worker.onmessage = ({ data }) => onBand(worker, data);
            worker.onerror = (event) => host.onError(`Render worker failed: ${event.message}`);
            workers.push(worker);
            idle.push(worker);
        }
    }

    // Renders through WebGPU in its own worker when the browser supports it
    const gpu = { worker: null, adapter: '', ready: false };

    function startGpu() {
        if (!('gpu' in navigator)) return Promise.resolve();
        return new Promise((resolve) => {
            const worker = new Worker(new URL('gpu-worker.js', import.meta.url), { type: 'module' });
            const settle = (message) => {
                clearTimeout(timer);
                if (message?.kind === 'ready') {
                    Object.assign(gpu, { worker, adapter: message.adapter, ready: true });
                    worker.onmessage = ({ data }) => onGpuMessage(data);
                    worker.onerror = (event) => onGpuMessage({ kind: 'failed', generation, reason: event.message });
                } else {
                    if (message?.reason) console.warn(`WebGPU unavailable: ${message.reason}`);
                    worker.terminate();
                }
                resolve();
            };
            const timer = setTimeout(settle, GPU_START_TIMEOUT_MS);
            worker.onmessage = ({ data }) => settle(data);
            worker.onerror = () => settle();
        });
    }

    async function start() {
        startWorkers();
        await startGpu();
    }

    function usesGpu() {
        return gpu.ready && state.backend === 'gpu';
    }

    function onGpuMessage(message) {
        if (message.generation !== generation) return;
        if (message.kind === 'band') {
            drawBand(message);
        } else if (message.kind === 'pixels') {
            drawPixels(message);
        } else if (message.kind === 'iterations') {
            onIterations(message.iterations);
        } else if (message.kind === 'failed') {
            console.warn(`GPU render failed, using the CPU: ${message.reason}`);
            if (!message.tooLarge) {
                gpu.ready = false;
                host.onChange();
            }
            const done = job?.elapsed !== undefined && (!job.refine || job.refine.finished);
            if (!job || done) return;
            job.onGpu = false;
            if (job.choosing) {
                chooseIterations();
            } else if (job.refine) {
                dispatchRefine();
            } else {
                Object.assign(job, { rows: 0, previewRows: 0, fullBands: [], escapes: [] });
                dispatchJob();
            }
        }
    }

    function dispatch() {
        while (idle.length && queue.length) {
            const worker = idle.pop();
            const task = queue.shift();
            if (task.kind !== 'setup') shareOrbit(worker);
            worker.postMessage(task);
        }
    }

    function setupServes({ view, width, height }) {
        return setup?.view === view && setup.iterations === state.iterations
            && setup.height * width === setup.width * height;
    }

    function requestSetup({ view, width, height, bands }, iterations) {
        queue = [{ generation, kind: 'setup', view, width, height, iterations, bands }];
        dispatch();
    }

    function onSetup(worker, { view: _, ...result }) {
        setup = { ...result, view: job.view, holders: new Set([worker]) };
        if (job.choosing) {
            onIterations(setup.iterations);
        } else {
            dispatchJob();
        }
    }

    // Copying the orbit's points is far cheaper than each worker computing them
    function shareOrbit(worker) {
        if (setup?.view !== job.view || !setup.orbit.length || setup.holders.has(worker)) return;
        const { view, width, height, iterations, orbit } = setup;
        worker.postMessage({ kind: 'orbit', view, width, height, iterations, orbit });
        setup.holders.add(worker);
    }

    function bandTasks(pass, width, height) {
        const fewest = Math.ceil(height / (workers.length * BANDS_PER_WORKER));
        const rowsPerBand = Math.max(1, Math.min(Math.floor(BAND_PIXELS / width), fewest));
        const tasks = [];
        for (let firstRow = 0; firstRow < height; firstRow += rowsPerBand) {
            tasks.push({
                generation,
                pass,
                view: job.view,
                width,
                height,
                iterations: state.iterations,
                normal: state.shading === 'normal',
                palette: state.palette,
                bands: setup.bands,
                firstRow,
                rowCount: Math.min(rowsPerBand, height - firstRow),
            });
        }
        const distance = (t) => Math.abs(t.firstRow + t.rowCount / 2 - height / 2);
        return tasks.sort((a, b) => distance(a) - distance(b));
    }

    // Drops whatever is rendering, so no band of an old view lands on a new one
    function stopRendering() {
        generation++;
        queue = [];
        job = null;
        if (gpu.ready) gpu.worker.postMessage({ kind: 'cancel' });
    }

    function stop() {
        stopRendering();
        escapes = null;
    }

    function render() {
        stop();
        withIterations(state.view, canvas.width, canvas.height, renderBands);
    }

    // Chooses the iteration limit for `view` first when it is automatic, then calls `then`
    function withIterations(view, width, height, then) {
        const known = chosen?.view === view && chosen.width === width && chosen.height === height
            && chosen.iterations === state.iterations;
        if (!state.autoIterations || known) {
            then();
            return;
        }
        job = { choosing: true, onGpu: usesGpu(), view, width, height, bands: state.bands, then };
        chooseIterations();
        reportProgress();
    }

    function chooseIterations() {
        const { view, width, height } = job;
        if (job.onGpu) {
            gpu.worker.postMessage({ generation, kind: 'iterations', view, width, height });
        } else {
            requestSetup(job);
        }
    }

    function onIterations(iterations) {
        state.iterations = iterations;
        chosen = { view: job.view, width: job.width, height: job.height, iterations };
        host.onChange();
        job.then();
    }

    function renderBands() {
        const { width, height } = canvas;
        const preview = document.createElement('canvas');
        preview.width = Math.max(1, Math.ceil(width / PREVIEW_DIVISOR));
        preview.height = Math.max(1, Math.ceil(height / PREVIEW_DIVISOR));
        const passes = [{ pass: 'full', width, height }];
        // The preview only beats the stretched last render where that is magnified further than
        // the preview is, or leaves part of the view uncovered
        const previewHelps = !screen.covers(state.view, PREVIEW_DIVISOR);
        if (previewHelps) passes.unshift({ pass: 'preview', width: preview.width, height: preview.height });
        startJob({ preview, previewRows: 0, fullBands: [], escapes: [] }, passes);
    }

    // Whether the canvas shows a finished render whose escapes can take on the chosen colors.
    // Smoothing may still be running, but starts over with the new colors.
    function canRecolor() {
        return escapes
            && (job === escapes.job || job?.elapsed !== undefined)
            && escapes.job.view === state.view
            && escapes.job.width === canvas.width && escapes.job.height === canvas.height
            && (escapes.normals || state.shading !== 'normal');
    }

    // Shows the finished render in the chosen palette and shading, returning false if the view has
    // to be rendered again for that
    function recolor() {
        if (!canRecolor()) return false;
        stopRendering();
        const { bands, rows, job: { view, width, height } } = escapes;
        job = { view, bands, started: performance.now(), onGpu: usesGpu(), width, height, rows: height };
        escapes.job = job;
        for (const { firstRow, packed } of rows) {
            const pixels = recolorEscapes(packed, state.shading === 'normal', state.palette, bands[0], bands[1]);
            const image = new ImageData(new Uint8ClampedArray(pixels.buffer), width);
            ctx.putImageData(image, 0, firstRow);
        }
        screen.keep(view, bands);
        smooth('full', bands);
        reportProgress();
        return true;
    }

    // Renders the view at `scale` times the canvas size, off screen, and downloads it
    function exportImage(scale) {
        const width = canvas.width * scale;
        const height = canvas.height * scale;
        const target = document.createElement('canvas');
        target.width = width;
        target.height = height;
        const interrupted = job && !job.exporting && job.elapsed === undefined;
        stopRendering();
        startJob({ exporting: true, target, interrupted }, [{ pass: 'export', width, height }]);
    }

    // Renders `view` off screen for a view on the move, resolving to the finished keyframe
    function renderKeyframe(view, width, height, chooseIterations) {
        return new Promise((resolve) => {
            stopRendering();
            const target = document.createElement('canvas');
            target.width = width;
            target.height = height;
            const start = () => startJob({ view, keyframe: true, target, resolve }, [{ pass: 'keyframe', width, height }]);
            if (chooseIterations) {
                withIterations(view, width, height, start);
            } else {
                start();
            }
        });
    }

    function startJob(fields, passes) {
        const last = passes[passes.length - 1];
        job = {
            view: state.view,
            bands: state.bands,
            ...fields,
            started: performance.now(),
            onGpu: usesGpu(),
            passes,
            width: last.width,
            height: last.height,
            rows: 0,
        };
        dispatchJob();
        reportProgress();
    }

    function dispatchJob() {
        if (job.onGpu) {
            gpu.worker.postMessage({
                generation,
                view: job.view,
                iterations: state.iterations,
                normal: state.shading === 'normal',
                palette: state.palette,
                bands: job.bands,
                passes: job.passes,
            });
        } else if (setupServes(job)) {
            queue = job.passes.flatMap(({ pass, width, height }) => bandTasks(pass, width, height));
            dispatch();
        } else {
            requestSetup(job, state.iterations);
        }
    }

    function onBand(worker, band) {
        idle.push(worker);
        if (band.generation === generation && band.kind === 'setup') {
            onSetup(worker, band);
        } else if (band.generation === generation && band.kind === 'refine') {
            drawPixels(band);
        } else if (band.generation === generation) {
            drawBand(band);
        }
        dispatch();
    }

    function drawBand({ pass, pixels, width, firstRow, rowCount, bands, escapes: packed }) {
        const image = new ImageData(new Uint8ClampedArray(pixels.buffer), width, rowCount);
        if (pass === 'preview') {
            job.preview.getContext('2d').putImageData(image, 0, firstRow);
            job.previewRows += rowCount;
            if (job.previewRows === job.preview.height) {
                const previewed = job;
                const wait = PREVIEW_DELAY_MS - (performance.now() - job.started);
                setTimeout(() => showPreview(previewed), Math.max(0, wait));
            }
            return;
        }
        const target = pass === 'full' ? ctx : job.target.getContext('2d');
        target.putImageData(image, 0, firstRow);
        job.rows += rowCount;
        if (pass === 'full') {
            job.fullBands.push({ image, firstRow });
            job.escapes.push({ packed, firstRow });
        }
        if (job.rows === job.height) {
            if (pass === 'full') {
                screen.keep(state.view, bands);
                lastRenderSeconds = (performance.now() - job.started) / 1000;
                escapes = { job, bands, normals: state.shading === 'normal', rows: job.escapes };
                // Only late previews need these
                job.fullBands = [];
            }
            if (pass === 'full' || pass === 'keyframe') state.bands = bands;
            smooth(pass, bands);
        }
        reportProgress();
    }

    function antialiasSamples() {
        const choice = host.antialias();
        return choice === 'auto' ? (usesGpu() ? GPU_AUTO_SAMPLES : CPU_AUTO_SAMPLES) : choice;
    }

    // Smooths a pass once all its rows are drawn, or finishes it where that is turned off
    function smooth(pass, bands) {
        const samples = pass === 'keyframe' ? 1 : antialiasSamples();
        if (samples > 1) {
            startRefine(pass, bands, samples);
        } else {
            finishPass(pass);
        }
    }

    function finishPass(pass) {
        job.elapsed = performance.now() - job.started;
        if (pass === 'full' && job.refine) screen.keep(state.view, job.refine.bands);
        if (pass === 'export') finishExport();
        if (pass === 'keyframe') job.resolve({ canvas: job.target, view: job.view, bands: state.bands });
    }

    function startRefine(pass, bands, samples) {
        const target = (pass === 'full' ? canvas : job.target).getContext('2d');
        const image = target.getImageData(0, 0, job.width, job.height);
        const pixels = refinePixels(image.data, job.width, job.height);
        if (!pixels.length) {
            finishPass(pass);
            return;
        }
        job.refine = {
            pass,
            bands,
            samples,
            all: pixels,
            pixels,
            slots: Uint32Array.from(pixels.keys()),
            sums: new Float32Array(pixels.length * 3),
            weights: new Float32Array(pixels.length),
            unsettled: [],
            round: 0,
            image,
            target,
            done: 0,
        };
        dispatchRefine();
    }

    function dispatchRefine() {
        const { pass, bands, samples, pixels, round } = job.refine;
        job.refine.done = 0;
        const task = {
            generation,
            kind: 'refine',
            pass,
            view: job.view,
            width: job.width,
            height: job.height,
            samples,
            iterations: state.iterations,
            normal: state.shading === 'normal',
            palette: state.palette,
            bands,
            round,
        };
        if (job.onGpu) {
            gpu.worker.postMessage({ ...task, pixels });
            return;
        }
        const perTask = Math.max(1, Math.floor(BAND_PIXELS / (samples * samples)));
        queue = [];
        for (let first = 0; first < pixels.length; first += perTask) {
            queue.push({ ...task, first, pixels: pixels.slice(first, first + perTask) });
        }
        dispatch();
    }

    // Blends each round's colors into a running average in linear light
    function drawPixels({ first, pixels: colors }) {
        const refine = job.refine;
        const { pixels, slots, sums, weights, image } = refine;
        const weight = refine.samples * refine.samples;
        const count = colors.length / 4;
        for (let i = 0; i < count; i++) {
            const slot = slots[first + i];
            const at = pixels[first + i] * 4;
            weights[slot] += weight;
            let change = 0;
            for (let c = 0; c < 3; c++) {
                sums[slot * 3 + c] += TO_LINEAR[colors[i * 4 + c]] * weight;
                const value = toSrgb(sums[slot * 3 + c] / weights[slot]);
                change += Math.abs(value - image.data[at + c]);
                image.data[at + c] = value;
            }
            if (change > SETTLED) refine.unsettled.push(slot);
        }
        const top = Math.floor(pixels[first] / job.width);
        const bottom = Math.floor(pixels[first + count - 1] / job.width) + 1;
        refine.target.putImageData(image, 0, 0, 0, top, job.width, bottom - top);
        refine.done += count;
        if (refine.done === pixels.length) finishRound();
        reportProgress();
    }

    // Keeps adding points to unsettled pixels of the view on screen until they settle
    function finishRound() {
        const refine = job.refine;
        if (refine.round === 0) {
            finishPass(refine.pass);
        } else {
            screen.keep(state.view, refine.bands);
        }
        const more = refine.pass === 'full' && host.refineIdle()
            && refine.round + 1 < MAX_REFINE_ROUNDS && refine.unsettled.length;
        if (!more) {
            refine.finished = true;
            return;
        }
        refine.round++;
        refine.slots = Uint32Array.from(refine.unsettled).sort();
        refine.pixels = refine.slots.map((slot) => refine.all[slot]);
        refine.unsettled = [];
        dispatchRefine();
    }

    function finishExport() {
        const { view, target, interrupted } = job;
        target.toBlob((blob) => {
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            const name = [view.x, view.y].map((c) => shorten(c, 12)).join('_');
            link.download = `mandelbrot_${name}_${formatZoom(view.zoom)}_${target.width}x${target.height}.png`;
            link.click();
            URL.revokeObjectURL(link.href);
        }, 'image/png');
        if (interrupted) host.resume();
    }

    function showPreview(previewed) {
        if (previewed !== job || job.elapsed !== undefined || job.refine) return;
        ctx.imageSmoothingEnabled = true;
        ctx.drawImage(job.preview, 0, 0, canvas.width, canvas.height);
        for (const band of job.fullBands) {
            ctx.putImageData(band.image, 0, band.firstRow);
        }
    }

    function reportProgress() {
        host.onProgress(job && {
            choosing: Boolean(job.choosing),
            exporting: Boolean(job.exporting),
            keyframe: Boolean(job.keyframe),
            smoothing: Boolean(job.refine),
            refining: Boolean(job.refine && !job.refine.finished),
            onGpu: job.onGpu,
            percent: job.refine
                ? Math.floor((100 * job.refine.done) / job.refine.pixels.length)
                : Math.floor((100 * job.rows) / job.height),
            // Milliseconds the finished job took
            elapsed: job.elapsed,
        });
    }

    return {
        start,
        render,
        recolor,
        renderKeyframe,
        exportImage,
        stop,
        usesGpu,
        lastRenderSeconds: () => lastRenderSeconds,
        // The GPU's name, or null without one, and the number of CPU workers
        devices: () => ({ gpu: gpu.ready ? gpu.adapter : null, workers: workers.length }),
    };
}
