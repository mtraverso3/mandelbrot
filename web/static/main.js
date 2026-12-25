import init from './mandelbrot_web.js';
import { createAutoZoom } from './autozoom.js';
import { CLICK_ZOOM, setupInput } from './input.js';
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
    shading: 'normal',
    palette: 'classic',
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
    renderer.render();
}

// Shows the view in the chosen palette and shading, rendering it again only if it has to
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
    const from = state.view;
    state.view = view;
    screen.reproject(from, view);
}

function navigate(view, { push = true } = {}) {
    showView(view);
    writeUrl(push);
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
        stopRendering: renderer.stop,
        showView, writeUrl, render,
    });
    await renderer.start();
    resizeCanvas();
    panel.updateExportScales(canvas);
    updateControls();
    render();
}

main();
