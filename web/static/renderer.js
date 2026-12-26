import { positionIn, sameBands } from './bands.js';
import { toColoring, tracksDerivative } from './colors.js';
import { View, chooseBands, difference, recolor as recolorEscapes, refinePixels } from './mandelbrot_web.js';
import { createPainter } from './painter.js';
import { formatZoom, shorten } from './view.js';
import { compileWasm } from './wasm.js';

const PREVIEW_DIVISOR = 4;
const BAND_PIXELS = 1 << 16;
// Enough bands for every worker even in small renders, which are often the slow ones
const BANDS_PER_WORKER = 4;
const GPU_START_TIMEOUT_MS = 5000;
const WORKER_COUNT = Math.min(navigator.hardwareConcurrency || 4, 16);
// Waits before loading a worker again, long enough in all to outlast the site's 10 s rate limit
const WORKER_RETRY_MS = [1000, 3000, 8000];
// The first limit tried when choosing one, as in RenderOptions::default
const FIRST_LIMIT = 1500;
// How many parts the points that choose color bands and limits are sampled in
const SAMPLE_PARTS = 2 * WORKER_COUNT;
// Renders that finish sooner go straight to full resolution without flashing the preview
const PREVIEW_DELAY_MS = 150;
// In pixels, for pans to count as whole ones
const SHIFT_TOLERANCE = 0.01;
const GPU_AUTO_SAMPLES = 3;
const CPU_AUTO_SAMPLES = 2;
const MAX_REFINE_ROUNDS = 16;
// Rounds after the first go on for up to this long, or slow devices would be busy for minutes
const REFINE_IDLE_MS = 5000;
// Summed channel change below which a pixel stops getting more points
const SETTLED = 4;
// Points that tell which color is in the middle
const MEDIAN_SAMPLES = 2000;
// As in recolor.rs
const INTERIOR = 0xffffffff;
const COUNT_BIAS = 16;
// Numbers for each pixel that supersample.rs returns
const PIXEL_SUMS = 5;

function toLinear(hex) {
    const v = parseInt(hex, 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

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
 * `onChange()` when the iterations or `devices()` changed, `onRendered()` once the view is drawn,
 * `onError(message)`, and `resume()`, called after an export that cut a render short.
 */
export function createRenderer(state, screen, host) {
    const { canvas, context: ctx } = screen;
    const workers = new Set();
    let startedWorkers = false;
    let missingWorkers = 0;
    const idle = [];
    let queue = [];
    let generation = 0;
    let job = null;
    // What the CPU workers share of a view: its iteration limit, the points of its reference orbit,
    // computed by one of them, and its color bands, null until all of them have sampled the view
    let setup = null;
    // The view iterations were last chosen for, and the limit
    let chosen = null;
    let lastRenderSeconds = 0;
    // The last finished render, `{ job, bands, tracked, colors, iterations, samples, smoothed, frame }`.
    // Its `job.escapes` hold what every pixel escaped with, to color it again without iterating
    // and to keep what stays in view after a pan. `tracked` is whether that includes the
    // directions and distances that shading and outlines need, `smoothed` whether `frame`, its picture, is.
    let last = null;
    const painter = createPainter();

    // Only once there is work for them, as the GPU usually does it all
    function startWorkers() {
        if (startedWorkers) return;
        startedWorkers = true;
        for (let i = 0; i < WORKER_COUNT; i++) startWorker();
    }

    async function startWorker(attempt = 0) {
        const module = await compileWasm();
        if (closed) return;
        const worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
        workers.add(worker);
        worker.onmessage = ({ data }) => {
            if (data.kind === 'started') {
                idle.push(worker);
                dispatch();
            } else {
                onBand(worker, data);
            }
        };
        worker.onerror = ({ message }) => {
            if (message) {
                console.error(message);
                host.onError('Rendering failed. Reload the page to try again.');
                return;
            }
            // Without a message, its script did not load, and it never got any work
            worker.terminate();
            workers.delete(worker);
            if (attempt < WORKER_RETRY_MS.length) {
                setTimeout(() => startWorker(attempt + 1), WORKER_RETRY_MS[attempt]);
            } else if (++missingWorkers === WORKER_COUNT) {
                host.onError('The page did not load completely. Reload to try again.');
            }
        };
        worker.postMessage({ kind: 'start', module });
    }

    // Renders through WebGPU in its own worker when the browser supports it
    const gpu = { worker: null, adapter: '', ready: false };
    let closed = false;

    function startGpu() {
        if (!('gpu' in navigator)) return Promise.resolve();
        return new Promise((resolve) => {
            const worker = new Worker(new URL('gpu-worker.js', import.meta.url), { type: 'module' });
            const settle = (message) => {
                clearTimeout(timer);
                if (message?.kind === 'ready' && !closed) {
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

    // Ends its workers for good
    function close() {
        stop();
        closed = true;
        for (const worker of workers) worker.terminate();
        gpu.worker?.terminate();
    }

    function usesGpu() {
        return gpu.ready && state.backend === 'gpu';
    }

    function onGpuMessage(message) {
        if (message.generation !== generation) {
            message.bitmap?.close();
            return;
        }
        if (message.kind === 'band') {
            drawBand(message);
        } else if (message.kind === 'pixels') {
            drawPixels(message);
        } else if (message.kind === 'shift') {
            drawShifted();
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
                Object.assign(job, { done: 0, previewRows: 0, fullBands: [] });
                dispatchJob();
            }
        }
    }

    function dispatch() {
        if (queue.length) startWorkers();
        const send = (worker, task) => {
            idle.splice(idle.indexOf(worker), 1);
            queue.splice(queue.indexOf(task), 1);
            if (task.kind !== 'prepare') shareOrbit(worker);
            if (task.kind === 'sample') setup.running.add(task.part);
            worker.postMessage(task);
        };
        for (const task of [...queue]) {
            const owner = ownerOf(task);
            if (idle.includes(owner)) send(owner, task);
        }
        while (idle.length && queue.length) send(idle[idle.length - 1], queue[0]);
    }

    // The worker that can go on from what it did for the last orbit, or for the same samples at a
    // lower limit, if any. Others get the same results, but have to start over.
    function ownerOf({ kind, part }) {
        if (kind === 'prepare') return setup.preparer;
        return kind === 'sample' ? setup.owners.get(part) : undefined;
    }

    function setupServes({ view, width, height }) {
        return setup?.bands && setup.view === view && setup.iterations === state.iterations
            && setup.height * width === setup.width * height;
    }

    // Sets up a view for `iterations`, or for a limit to choose if there are none
    function requestSetup({ view, width, height, bands }, iterations) {
        setup = {
            view, width, height, iterations: iterations ?? FIRST_LIMIT, choosing: iterations === undefined,
            // The limit up to which the orbit is known
            orbit: [], orbitLimit: 0, holders: new Set(), preparer: setup?.preparer,
            // The latest result of each part of the samples, who found it, and the parts under way
            samples: new Map(), owners: new Map(), running: new Set(),
            lastBands: bands, bands: null,
        };
        sampleOn();
    }

    // Requests what the setup still needs, until it can choose color bands
    function sampleOn() {
        const { view, width, height, iterations, choosing, orbitLimit, samples, running } = setup;
        const task = { generation, view, width, height, iterations, choosing, parts: SAMPLE_PARTS };
        // One worker computes the orbit and samples alone at first, as others need the orbit too
        if (setup.preparing) return;
        if (orbitLimit < iterations) {
            setup.preparing = true;
            queue = [{ ...task, kind: 'prepare' }];
            dispatch();
            return;
        }
        const missing = Array.from({ length: SAMPLE_PARTS }, (_, part) => part)
            .filter((part) => samples.get(part)?.iterations !== iterations);
        if (!missing.length) {
            finishSetup();
            return;
        }
        const raises = choosing && orbitLimit === Infinity;
        queue = missing.filter((part) => !running.has(part))
            .map((part) => ({ ...task, kind: 'sample', part, raises }));
        dispatch();
    }

    function onPrepared(worker, { iterations, orbit, sampled }) {
        // An orbit that ends before the limit stays the same at any other
        const ended = !orbit.length || orbit.at(-1).length / 2 <= iterations;
        Object.assign(setup, {
            iterations, orbit, orbitLimit: ended ? Infinity : iterations,
            holders: new Set([worker]), preparer: worker, preparing: false,
        });
        onSampled(worker, sampled);
    }

    function onSampled(worker, sampled) {
        for (const result of sampled) {
            setup.running.delete(result.part);
            setup.owners.set(result.part, worker);
            setup.samples.set(result.part, result);
            if (setup.choosing) {
                setup.iterations = Math.max(setup.iterations, result.higher || result.iterations);
            }
        }
        sampleOn();
    }

    function finishSetup() {
        const { view, iterations, choosing, lastBands } = setup;
        const samples = [...setup.samples.values()];
        const sum = (key) => samples.reduce((total, part) => total + part[key], 0);
        const [higher, ...bands] = chooseBands(
            new View(view.fractal, view.x, view.y, view.zoom), iterations,
            sum('undecided'), sum('total'), Float64Array.from(samples.flatMap((part) => part.escapes)),
            lastBands ?? [],
        );
        if (choosing && higher) {
            setup.iterations = higher;
            sampleOn();
            return;
        }
        setup.bands = bands;
        if (job.choosing) {
            onIterations(iterations);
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

    // Tasks for one part of a pass, by default all of it
    function bandTasks({ pass, width, height }, part = { left: 0, top: 0, width, height }) {
        const fewest = Math.ceil(part.height / (WORKER_COUNT * BANDS_PER_WORKER));
        const rowsPerBand = Math.max(1, Math.min(Math.floor(BAND_PIXELS / part.width), fewest));
        const bottom = part.top + part.height;
        const tasks = [];
        for (let firstRow = part.top; firstRow < bottom; firstRow += rowsPerBand) {
            tasks.push({
                generation,
                pass,
                view: job.view,
                width,
                height,
                iterations: state.iterations,
                colors: state.colors,
                bands: setup.bands,
                firstColumn: part.left,
                columnCount: part.width,
                firstRow,
                rowCount: Math.min(rowsPerBand, bottom - firstRow),
            });
        }
        const distance = (t) => Math.abs(t.firstRow + t.rowCount / 2 - height / 2);
        return tasks.sort((a, b) => distance(a) - distance(b));
    }

    // Drops whatever is rendering, so no band of an old view lands on a new one
    function stop() {
        generation++;
        queue = [];
        job = null;
        if (gpu.ready) gpu.worker.postMessage({ kind: 'cancel' });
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
        const shift = shiftFromLast();
        const fields = { preview, previewRows: 0, fullBands: [], escapes: new Uint32Array(width * height * 2), shift };
        if (shift) fields.bands = last.bands;
        // The preview only beats the stretched last render where that is magnified further than
        // the preview is, or leaves part of the view uncovered
        const previewHelps = !screen.covers(state.view, PREVIEW_DIVISOR);
        if (previewHelps && !shift) passes.unshift({ pass: 'preview', width: preview.width, height: preview.height });
        startJob(fields, passes);
    }

    // How far the view moved from the last finished render, `{ from, dx, dy, parts }` in whole
    // pixels with the parts of the canvas that uncovered, or null if none of its pixels stay
    function shiftFromLast() {
        const { width, height } = canvas;
        const { view } = state;
        const same = last
            && last.job.view.fractal === view.fractal
            && last.job.view.zoom === view.zoom
            && last.job.width === width && last.job.height === height
            && last.job.onGpu === usesGpu()
            && last.iterations === state.iterations
            && last.tracked === tracksDerivative(state.colors)
            && last.colors === state.colors
            && last.samples === antialiasSamples();
        if (!same) return null;
        const moved = ['x', 'y'].map((axis) => difference(view[axis], last.job.view[axis], view.zoom) * width);
        const [dx, dy] = moved.map(Math.round);
        const exact = Math.hypot(moved[0] - dx, moved[1] - dy) < SHIFT_TOLERANCE;
        if (!exact || (!dx && !dy) || Math.abs(dx) >= width || Math.abs(dy) >= height) return null;
        const parts = [];
        const top = Math.max(-dy, 0);
        const rows = height - Math.abs(dy);
        if (dy) parts.push({ left: 0, top: dy > 0 ? rows : 0, width, height: Math.abs(dy) });
        if (dx) parts.push({ left: dx > 0 ? width - dx : 0, top, width: Math.abs(dx), height: rows });
        return { from: last, dx, dy, parts };
    }

    // Moves what stays in view of the last render into place, leaving its new parts to render
    function drawShifted() {
        const { shift: { from, dx, dy, parts }, escapes, width, height } = job;
        const left = Math.max(-dx, 0);
        const columns = width - Math.abs(dx);
        for (let y = Math.max(-dy, 0); y < Math.min(height - dy, height); y++) {
            const start = (y + dy) * width + left + dx;
            escapes.set(from.job.escapes.subarray(2 * start, 2 * (start + columns)), 2 * (y * width + left));
        }
        ctx.drawImage(from.frame.canvas, -dx, -dy);
        job.shifted = true;
        job.pixels = parts.reduce((sum, part) => sum + part.width * part.height, 0);
    }

    // Whether only the new parts of the job's picture still need smoothing
    function smoothsParts() {
        return job.shifted && job.shift.from.smoothed;
    }

    // Those of `pixels` that lie in the new parts of a shifted picture, or right beside them
    function inNewParts(pixels) {
        const { width, shift: { parts } } = job;
        const near = (at, start, length) => at >= start - 1 && at <= start + length;
        return pixels.filter((pixel) => {
            const x = pixel % width;
            const y = Math.floor(pixel / width);
            return parts.some((part) => near(x, part.left, part.width) && near(y, part.top, part.height));
        });
    }

    // Whether the canvas shows a finished render whose escapes can take on the chosen colors.
    // Smoothing may still be running, but starts over with the new colors.
    function canRecolor() {
        return last
            && (job === last.job || job?.elapsed !== undefined)
            && last.job.view === state.view
            && last.job.width === canvas.width && last.job.height === canvas.height
            && (last.tracked || !tracksDerivative(state.colors));
    }

    // Shows the finished render in the chosen colors, returning false if the view has
    // to be rendered again for that
    function recolor() {
        if (!canRecolor()) return false;
        const { bands, job: { width, height, escapes } } = last;
        restartLast({ started: performance.now() });
        ctx.putImageData(colored(escapes, bands, width), 0, 0);
        keepColors();
        smooth('full', bands);
        reportProgress();
        return true;
    }

    // Like `recolor`, but for colors that go on changing: fast, and leaving edges unsmoothed.
    // `recolor` or `keepPreview` has to follow once they stop.
    function previewColors() {
        if (!canRecolor()) return false;
        const picture = painter.paint(last.job, last.bands, state.colors);
        if (!picture) return recolor();
        if (!job?.previewing) {
            restartLast({ previewing: true, elapsed: lastRenderSeconds * 1000 });
            reportProgress();
        }
        ctx.drawImage(picture, 0, 0);
        return true;
    }

    // Makes the colors of a preview those that moving the view starts from
    function keepPreview() {
        if (job?.previewing && last.colors !== state.colors) keepColors();
    }

    // Puts a job in charge that has already rendered what the last one did
    function restartLast(fields) {
        stop();
        const { bands, job: { view, width, height, escapes } } = last;
        const pixels = width * height;
        job = { view, bands, onGpu: usesGpu(), width, height, escapes, pixels, done: pixels, ...fields };
        last = { ...last, job };
    }

    function keepColors() {
        last = {
            ...last,
            colors: state.colors,
            samples: antialiasSamples(),
            smoothed: false,
            frame: screen.keep(last.job.view, last.bands),
        };
    }

    // The color position of the last render's median point, before density and shift
    function medianPosition() {
        if (!last) return 0;
        const { bands, job: { escapes } } = last;
        const counts = [];
        const step = 2 * Math.max(1, Math.floor(escapes.length / 2 / MEDIAN_SAMPLES));
        for (let i = 1; i < escapes.length; i += step) {
            // The high words, which hold the count from its eighth binary place up
            if (escapes[i] !== INTERIOR) counts.push(escapes[i] / 256 - COUNT_BIAS);
        }
        if (!counts.length) return 0;
        counts.sort((a, b) => a - b);
        return positionIn(bands, counts[counts.length >> 1]);
    }

    function colored(escapes, bands, width) {
        const pixels = recolorEscapes(escapes, width, toColoring(state.colors), bands);
        return new ImageData(new Uint8ClampedArray(pixels.buffer), width);
    }

    // Renders the view at `scale` times the canvas size, off screen, and downloads it
    function exportImage(scale) {
        const width = canvas.width * scale;
        const height = canvas.height * scale;
        const target = document.createElement('canvas');
        target.width = width;
        target.height = height;
        const interrupted = job && !job.exporting && job.elapsed === undefined;
        stop();
        startJob({ exporting: true, target, interrupted }, [{ pass: 'export', width, height }]);
    }

    // Renders `view` off screen for a view on the move, resolving to the finished keyframe
    function renderKeyframe(view, width, height, chooseIterations) {
        return new Promise((resolve) => {
            stop();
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
        const { width, height } = passes[passes.length - 1];
        job = {
            view: state.view,
            bands: state.bands,
            ...fields,
            started: performance.now(),
            onGpu: usesGpu(),
            passes,
            width,
            height,
            // How many pixels to render, and how many are
            pixels: width * height,
            done: 0,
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
                colors: state.colors,
                bands: job.bands,
                passes: job.passes,
                shiftParts: job.shift?.parts,
            });
        } else if (setupServes(job)) {
            if (job.shift && sameBands(setup.bands, job.bands)) {
                drawShifted();
                queue = job.shift.parts.flatMap((part) => bandTasks(job.passes[0], part));
            } else {
                queue = job.passes.flatMap((pass) => bandTasks(pass));
            }
            dispatch();
        } else {
            requestSetup(job, state.iterations);
        }
    }

    function onBand(worker, band) {
        idle.push(worker);
        if (band.generation === generation && band.kind === 'prepare') {
            onPrepared(worker, band);
        } else if (band.generation === generation && band.kind === 'sample') {
            onSampled(worker, band.sampled);
        } else if (band.generation === generation && band.kind === 'refine') {
            drawPixels(band);
        } else if (band.generation === generation) {
            drawBand(band);
        }
        dispatch();
    }

    // The GPU's previews and keyframes come as a `bitmap`, everything else as `pixels`
    function drawBand({ pass, bitmap, pixels, firstColumn, columnCount, firstRow, rowCount, bands, escapes }) {
        const image = pixels && new ImageData(new Uint8ClampedArray(pixels.buffer), columnCount, rowCount);
        const put = (target) => {
            if (image) {
                target.putImageData(image, firstColumn, firstRow);
            } else {
                target.drawImage(bitmap, firstColumn, firstRow);
                bitmap.close();
            }
        };
        if (pass === 'preview') {
            put(job.preview.getContext('2d'));
            job.previewRows += rowCount;
            if (job.previewRows === job.preview.height) {
                const previewed = job;
                const wait = PREVIEW_DELAY_MS - (performance.now() - job.started);
                setTimeout(() => showPreview(previewed), Math.max(0, wait));
            }
            return;
        }
        put(pass === 'full' ? ctx : job.target.getContext('2d'));
        job.done += columnCount * rowCount;
        if (pass === 'full') {
            job.fullBands.push({ image, firstColumn, firstRow });
            for (let row = 0; row < rowCount; row++) {
                const packed = escapes.subarray(2 * row * columnCount, 2 * (row + 1) * columnCount);
                job.escapes.set(packed, 2 * ((firstRow + row) * job.width + firstColumn));
            }
        }
        if (job.done === job.pixels) {
            if (pass === 'full') {
                // Had it rendered the whole picture
                const share = job.pixels / (job.width * job.height);
                lastRenderSeconds = (performance.now() - job.started) / 1000 / share;
                last = {
                    job,
                    bands,
                    tracked: tracksDerivative(state.colors),
                    colors: state.colors,
                    iterations: state.iterations,
                    samples: antialiasSamples(),
                    smoothed: false,
                    frame: screen.keep(state.view, bands),
                };
                // Only late previews need these
                job.fullBands = [];
            }
            if (pass === 'full' || pass === 'keyframe') state.bands = bands;
            if (pass === 'full') host.onRendered();
            smooth(pass, bands);
            // Or every render would hold on to all those before it
            job.shift = null;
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
        // Cycling colors would drop the smoothing right away
        if (samples > 1 && !(pass === 'full' && state.colors.cycling)) {
            startRefine(pass, bands, samples);
        } else {
            finishPass(pass);
        }
    }

    function finishPass(pass) {
        job.elapsed = performance.now() - job.started;
        if (pass === 'full') {
            if (job.refine) last.frame = screen.keep(state.view, job.refine.bands);
            last.smoothed = !state.colors.cycling;
        }
        if (pass === 'export') finishExport();
        if (pass === 'keyframe') job.resolve({ canvas: job.target, view: job.view, bands: state.bands });
    }

    function startRefine(pass, bands, samples) {
        const target = (pass === 'full' ? canvas : job.target).getContext('2d');
        const image = target.getImageData(0, 0, job.width, job.height);
        // Smoothed parts of a shifted picture no longer tell which pixels need it
        const raw = smoothsParts() ? colored(job.escapes, bands, job.width) : image;
        let pixels = refinePixels(raw.data, job.width, job.height);
        if (smoothsParts()) pixels = inNewParts(pixels);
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
            sums: new Float32Array(pixels.length * PIXEL_SUMS),
            unsettled: [],
            round: 0,
            roundStarted: 0,
            // When the first round was done
            idleSince: 0,
            image,
            target,
            done: 0,
        };
        dispatchRefine();
    }

    function dispatchRefine() {
        const { pass, bands, samples, pixels, round } = job.refine;
        job.refine.done = 0;
        job.refine.roundStarted = performance.now();
        const task = {
            generation,
            kind: 'refine',
            pass,
            view: job.view,
            width: job.width,
            height: job.height,
            samples,
            iterations: state.iterations,
            colors: state.colors,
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

    // Blends each round's points into a running average in linear light
    function drawPixels({ first, sums: added }) {
        const refine = job.refine;
        const { pixels, slots, sums, image, round } = refine;
        const interior = [0, 2, 4].map((at) => toLinear(state.colors.interior.slice(at, at + 2)));
        const count = added.length / PIXEL_SUMS;
        for (let i = 0; i < count; i++) {
            const slot = slots[first + i];
            const at = pixels[first + i] * 4;
            const own = slot * PIXEL_SUMS;
            for (let k = 0; k < PIXEL_SUMS; k++) sums[own + k] += added[i * PIXEL_SUMS + k];
            const weight = sums[own + 3];
            const inside = weight > 0 ? sums[own + 4] / (round + 1) : 1;
            let change = 0;
            for (let c = 0; c < 3; c++) {
                const outside = weight > 0 ? sums[own + c] / weight : 0;
                const value = toSrgb(outside + (interior[c] - outside) * inside);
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
        const now = performance.now();
        if (refine.round === 0) {
            refine.idleSince = now;
            finishPass(refine.pass);
        } else {
            last.frame = screen.keep(state.view, refine.bands);
        }
        // As long as this one took for each pixel
        const nextRound = (now - refine.roundStarted) * (refine.unsettled.length / refine.pixels.length);
        const more = refine.pass === 'full' && host.refineIdle()
            && refine.round + 1 < MAX_REFINE_ROUNDS && refine.unsettled.length
            && now + nextRound - refine.idleSince <= REFINE_IDLE_MS;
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
            link.download = `${view.fractal}_${name}_${formatZoom(view.zoom)}_${target.width}x${target.height}.png`;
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
            ctx.putImageData(band.image, band.firstColumn, band.firstRow);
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
                : Math.floor((100 * job.done) / job.pixels),
            // Milliseconds the finished job took
            elapsed: job.elapsed,
        });
    }

    return {
        start: startGpu,
        render,
        recolor,
        previewColors,
        keepPreview,
        medianPosition,
        canRecolor,
        renderKeyframe,
        exportImage,
        stop,
        close,
        usesGpu,
        lastRenderSeconds: () => lastRenderSeconds,
        // The GPU's name, or null without one, and the number of CPU workers
        devices: () => ({ gpu: gpu.ready ? gpu.adapter : null }),
    };
}
