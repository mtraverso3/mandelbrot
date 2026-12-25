import init from './mandelbrot_web.js';
import { createAutoZoom } from './autozoom.js';
import { DEFAULT_COLORS } from './colors.js';
import { CLICK_ZOOM, setupInput } from './input.js';
import { createMotion } from './motion.js';
import * as panel from './panel.js';
import { createRenderer } from './renderer.js';
import { createScreen } from './screen.js';
import * as url from './url.js';
import { pixelSize, presetFor, rectIn, zoomAt } from './view.js';

// Keyframes are rendered sharper than the screen where the GPU makes that cheap
const GPU_KEYFRAME_SCALE = 1.5;
const RESIZE_SETTLE_MS = 150;

const state = {
    view: null,
    preset: 'mandelbrot',
    iterations: url.DEFAULT_ITERATIONS,
    autoIterations: true,
    // See `DEFAULT_COLORS`
    colors: DEFAULT_COLORS,
    backend: 'gpu',
    // [scale, phase] of the colors on screen, which the next render carries on from so points
    // keep their colors while zooming; null to choose them afresh
    bands: null,
};

const canvas = document.getElementById('view');
const screen = createScreen(canvas);
const renderer = createRenderer(state, screen, {
    antialias: panel.antialiasChoice,
    refineIdle: panel.refinesIdle,
    onProgress: panel.updateStatus,
    onChange: updateControls,
    // Links hold the colors the render chose
    onRendered: () => url.writeUrl(state, false),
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
    pixelSize: (view) => pixelSize(view, canvas),
    finished: screen.finished,
    renderKeyframe: renderer.renderKeyframe,
    rectIn: (source, view) => rectIn(source, view, canvas),
    clear: screen.clear,
    drawFrom: screen.drawFrom,
    keyframeScale: () => (renderer.usesGpu() ? GPU_KEYFRAME_SCALE : 1),
    lastRenderSeconds: renderer.lastRenderSeconds,
    speed: panel.zoomSpeed,
    onChange: panel.showAutoZoom,
    onEnd: () => {
        stopAutoZoom();
        writeUrl(false);
        render();
    },
});

const motion = createMotion({
    size: () => canvas,
    draw: (view) => screen.reproject(view, view),
    addFrame: screen.addFrame,
    renderKeyframe: renderer.renderKeyframe,
    lastRenderSeconds: renderer.lastRenderSeconds,
    onSettled: render,
});

// The keyframe on screen becomes the render later zooms stretch
function stopAutoZoom() {
    const frame = autoZoom.stop();
    if (frame) screen.adopt(frame);
}

function toggleAutoZoom() {
    if (autoZoom.active) {
        stopAutoZoom();
        writeUrl(false);
        render();
    } else {
        motion.stop();
        renderer.stop();
        autoZoom.start();
    }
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

// Shows the view in the chosen colors, rendering it again only if it has to
function updateColors() {
    if (autoZoom.active || !renderer.recolor()) render();
}

// Fits the canvas to the page and the chosen resolution
function resizeCanvas() {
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
    const from = state.view;
    state.view = view;
    screen.reproject(from, view);
}

// Moves to `view` as one of many moves in a row, which renders it in full once they stop
function move(view, { push = false, glide = false } = {}) {
    stopAutoZoom();
    if (!motion.active) renderer.stop();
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

// Goes to the chosen location, in colors chosen afresh
function goToPreset() {
    state.bands = null;
    navigate(presetFor(state.preset));
}

function zoomOut() {
    navigate(zoomAt(state.view, canvas, canvas.width / 2, canvas.height / 2, 1 / CLICK_ZOOM));
}

window.addEventListener('popstate', () => {
    url.cancelUrlUpdate();
    stopAutoZoom();
    motion.stop();
    const from = state.view;
    Object.assign(state, url.readHash());
    screen.reproject(from, state.view);
    updateControls();
    render();
});

function setupResize() {
    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, RESIZE_SETTLE_MS);
    });
}

async function main() {
    try {
        await init();
    } catch (error) {
        panel.showError(`Could not load the renderer: ${error.message}`);
        return;
    }
    Object.assign(state, url.readHash());
    history.replaceState(null, '', url.hash(state));

    panel.setupControls(state, {
        writeUrl, goToPreset, zoomOut, render, updateColors, resize, toggleAutoZoom,
        exportImage: renderer.exportImage,
    });
    setupResize();
    setupInput(canvas, {
        view: () => state.view,
        navigate, goToPreset, autoZoom, toggleAutoZoom,
        move, writeUrl,
    });
    await renderer.start();
    resizeCanvas();
    panel.updateExportScales(canvas);
    updateControls();
    render();
}

main();
