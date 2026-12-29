import init, { difference } from './mandelbrot_web.js';
import { createAutoZoom } from './autozoom.js';
import { showShift } from './colorpanel.js';
import { DEFAULT_COLORS } from './colors.js';
import { createCycle } from './cycle.js';
import { findMinibrot as searchMinibrot } from './finder.js';
import { CLICK_ZOOM, setupInput } from './input.js';
import { createJulia } from './julia.js';
import { createMotion } from './motion.js';
import * as panel from './panel.js';
import { setupPlaces } from './places.js';
import { createRenderer } from './renderer.js';
import { createScreen } from './screen.js';
import * as url from './url.js';
import { makeVideo } from './video.js';
import { formatZoom, hasMinibrots, leadsTo, presetFor, rectIn, zoomAt } from './view.js';
import { compileWasm } from './wasm.js';

// Keyframes are rendered sharper than the screen where the GPU makes that cheap
const GPU_KEYFRAME_SCALE = 1.5;
const RESIZE_SETTLE_MS = 150;
// Long enough for a download to have begun
const REVOKE_AFTER_MS = 60000;
// Color positions in one cycle of a palette, as in color.rs
const BANDS_PER_CYCLE = 16;

const state = new Proxy({
    view: null,
    preset: 'mandelbrot',
    iterations: url.DEFAULT_ITERATIONS,
    autoIterations: true,
    // See `DEFAULT_COLORS`
    colors: DEFAULT_COLORS,
    backend: 'gpu',
    // The color bands on screen, as in bands.js, which the next render carries on from so points
    // keep their colors while zooming; null to choose them afresh
    bands: null,
}, {
    set(target, key, value) {
        target[key] = value;
        if (key === 'view' || key === 'colors') julia.update();
        return true;
    },
});

const canvas = document.getElementById('view');
const screen = createScreen(canvas);
const renderer = createRenderer(state, screen, {
    antialias: panel.antialiasChoice,
    refineIdle: panel.refinesIdle,
    onProgress: panel.updateStatus,
    onChange: updateControls,
    // Links hold the colors the render chose
    onRendered: () => {
        screen.lift();
        url.writeUrl(state, false);
    },
    onError: panel.showError,
    resume: render,
});

const autoZoom = createAutoZoom({
    view: () => state.view,
    show: (view, withControls) => {
        state.view = view;
        if (withControls) writeUrl(false);
    },
    size: () => ({ width: canvas.width, height: canvas.height }),
    finished: screen.finished,
    renderKeyframe: renderer.renderKeyframe,
    rectIn: (source, view) => rectIn(source, view, canvas),
    clear: screen.clear,
    drawFrom: screen.drawFrom,
    keyframeScale: () => (renderer.usesGpu() ? GPU_KEYFRAME_SCALE : 1),
    lastRenderSeconds: renderer.lastRenderSeconds,
    speed: panel.zoomSpeed,
    onChange: panel.showAutoZoom,
    onEnd: (destination) => {
        stopAutoZoom();
        // Short flights may end before the destination reaches the center
        if (destination && isBeside(destination, state.view)) {
            move(destination, { glide: true });
            return;
        }
        if (destination) state.view = destination;
        writeUrl(false);
        renderGently();
    },
});

// Whether views at the same zoom are more than a pixel apart
function isBeside(view, other) {
    return ['x', 'y'].some((axis) => Math.abs(difference(view[axis], other[axis], view.zoom)) * canvas.width > 1);
}

const motion = createMotion({
    size: () => canvas,
    draw: (view) => screen.reproject(view, view),
    covers: screen.covers,
    addFrame: screen.addFrame,
    renderKeyframe: renderer.renderKeyframe,
    lastRenderSeconds: renderer.lastRenderSeconds,
    onSettled: renderGently,
});

const julia = createJulia(document.querySelector('#julia canvas'), {
    canvas,
    view: () => state.view,
    colors: () => state.colors,
});

function toggleJulia() {
    julia.show(!julia.shown);
    panel.showJulia(julia.shown);
    try {
        localStorage.setItem('julia', String(julia.shown));
    } catch {}
}

const cycle = createCycle({
    speed: () => state.colors.cycling,
    advance: (cycles) => {
        if (autoZoom.active || motion.active || !renderer.canRecolor()) return false;
        const shift = wrap(state.colors.shift + cycles);
        state.colors = { ...state.colors, shift };
        showShift(shift);
        return renderer.previewColors();
    },
});

const wrap = (shift) => shift - Math.floor(shift);

// The picture on screen becomes the render later zooms stretch
function stopAutoZoom() {
    const bands = autoZoom.stop();
    if (bands) screen.keep(state.view, bands);
}

function toggleAutoZoom() {
    if (autoZoom.active) {
        stopAutoZoom();
        writeUrl(false);
        renderGently();
    } else {
        startAutoZoom();
    }
}

function startAutoZoom(destination) {
    motion.stop();
    renderer.keepPreview();
    renderer.stop();
    autoZoom.start(destination);
}

function updateControls() {
    panel.updateControls(state, renderer.devices());
}

function writeUrl(push) {
    url.writeUrl(state, push);
    updateControls();
}

function render() {
    stopAutoZoom();
    motion.stop();
    renderer.render();
}

// Renders the view that is on screen already, fading over to the finished picture
function renderGently() {
    screen.cover();
    render();
}

// Shows the view in the chosen colors, rendering it again only if it has to
function updateColors() {
    const show = state.colors.cycling ? renderer.previewColors : renderer.recolor;
    if (autoZoom.active || !show()) render();
}

// Changes some of the colors, `live` if more changes follow right away
function setColors(changes, live = false) {
    state.colors = { ...state.colors, ...changes };
    if (live) {
        if (!autoZoom.active && !motion.active) renderer.previewColors();
        return;
    }
    writeUrl(false);
    updateColors();
}

// The color in the middle of the picture stays, and the others draw closer to it or move away
function setDensity(density, live) {
    const { density: from, shift } = state.colors;
    const cycles = renderer.medianPosition() / BANDS_PER_CYCLE;
    setColors({ density, shift: wrap(shift + (from - density) * cycles) }, live);
    showShift(state.colors.shift);
}

function setCycling(cycling) {
    state.colors = { ...state.colors, cycling };
    writeUrl(false);
    cycle.start();
    // Smooths the picture it stopped at
    if (!cycling && !autoZoom.active) renderer.recolor();
}

// Fits the canvas to the page and the chosen resolution
function resizeCanvas() {
    renderer.keepPreview();
    if (!screen.resize(panel.resolutionScale())) return false;
    panel.updateExportScales(canvas);
    return true;
}

function resize() {
    if (resizeCanvas()) render();
}

// Moves to `view` right away by stretching the last render; the caller renders it
function showView(view) {
    stopAutoZoom();
    motion.stop();
    renderer.keepPreview();
    const from = state.view;
    state.view = view;
    screen.reproject(from, view);
}

// Moves to `view` as one of many moves in a row, which renders it in full once they stop
function move(view, { push = false, glide = false } = {}) {
    stopAutoZoom();
    if (!motion.active) {
        renderer.keepPreview();
        renderer.stop();
    }
    const from = state.view;
    state.view = view;
    motion.move(from, view, glide);
    writeUrl(push);
}

function navigate(view) {
    showView(view);
    writeUrl(true);
    render();
}

const prefersStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Zooms to `view`, near the one on screen, without a jump
function glideTo(view) {
    if (prefersStill()) navigate(view);
    else move(view, { push: true, glide: true });
}

// Goes to `view` by zooming in on it where that leads there
function flyTo(view) {
    if (prefersStill() || !leadsTo(state.view, view, canvas)) {
        navigate(view);
        return;
    }
    // The flight updates this entry of the history, so going back returns to where it began
    writeUrl(true);
    startAutoZoom(view);
}

// Tells what went wrong in plain words, and the rest in the console
function fail(message, error) {
    console.error(error);
    panel.showError(message);
}

let searching = false;

async function findMinibrot() {
    if (searching || !hasMinibrots(state.view)) return;
    if (autoZoom.active) toggleAutoZoom();
    searching = true;
    panel.showSearch('running');
    const from = state.view;
    let found;
    try {
        found = await searchMinibrot(from, canvas, state.iterations);
    } catch (error) {
        fail('The search failed.', error);
    }
    searching = false;
    const moved = state.view !== from || autoZoom.active;
    panel.showSearch(found || moved ? 'done' : 'nothing');
    if (found && !moved) flyTo(found);
}

let videoAbort = null;

// Makes a video into the view and saves it, or calls off the one being made
async function toggleVideo() {
    if (videoAbort) {
        videoAbort.abort();
        return;
    }
    if (autoZoom.active) toggleAutoZoom();
    videoAbort = new AbortController();
    const { signal } = videoAbort;
    const showProgress = (share) => panel.showVideoProgress(share, state.view);
    showProgress(0);
    const name = `${state.view.fractal}_zoom_${formatZoom(state.view.zoom)}.mp4`;
    try {
        const video = await makeVideo(state, { ...panel.videoChoice(), onProgress: showProgress, signal });
        save(video, name);
    } catch (error) {
        if (!signal.aborted) fail('The video could not be made.', error);
    }
    videoAbort = null;
    showProgress(null);
}

function save(blob, name) {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), REVOKE_AFTER_MS);
}

// Goes to the chosen location, in colors chosen afresh
function goToPreset() {
    state.bands = null;
    navigate(presetFor(state.preset));
}

function zoomOut() {
    glideTo(zoomAt(state.view, canvas, canvas.width / 2, canvas.height / 2, 1 / CLICK_ZOOM));
}

// Shows what the page's link says
function showLink() {
    url.cancelUrlUpdate();
    stopAutoZoom();
    motion.stop();
    renderer.keepPreview();
    const from = state.view;
    Object.assign(state, url.readHash());
    cycle.start();
    screen.reproject(from, state.view);
    updateControls();
    render();
}

window.addEventListener('popstate', showLink);

function openPlace(hash) {
    history.pushState(null, '', hash);
    showLink();
}

async function copyLink() {
    try {
        await navigator.clipboard.writeText(new URL(url.hash(state), location.href).href);
        panel.showCopied();
    } catch (error) {
        fail('The link could not be copied. Copy it from the address bar instead.', error);
    }
}

function setupResize() {
    let resizeTimer;
    const settle = () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, RESIZE_SETTLE_MS);
    };
    // For moves to a screen with another pixel ratio
    window.addEventListener('resize', settle);
    // Phones may change the size of the page without telling the window
    new ResizeObserver(settle).observe(canvas);
}

async function main() {
    try {
        await init({ module_or_path: await compileWasm() });
    } catch (error) {
        fail('The page did not load completely. Reload to try again.', error);
        return;
    }
    Object.assign(state, url.readHash());
    history.replaceState(null, '', url.hash(state));

    panel.setupControls(state, {
        writeUrl, goToPreset, zoomOut, render, resize, toggleAutoZoom, findMinibrot, copyLink, toggleJulia, toggleVideo,
        setColors, setDensity, setCycling,
        exportImage: renderer.exportImage,
    });
    setupPlaces(state, canvas, openPlace);
    setupInput(canvas, {
        view: () => state.view,
        navigate, glideTo, goToPreset, autoZoom, toggleAutoZoom, findMinibrot, toggleJulia,
        move, writeUrl,
    });
    await renderer.start();
    resizeCanvas();
    setupResize();
    panel.updateExportScales(canvas);
    updateControls();
    render();
    cycle.start();
    try {
        if (localStorage.getItem('julia') === 'true') toggleJulia();
    } catch {}
}

main();
