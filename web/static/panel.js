import { setupColorControls, updateColorControls } from './colorpanel.js';
import { maxZoom, presetNames } from './mandelbrot_web.js';
import { DEFAULT_ITERATIONS, MAX_ITERATIONS } from './url.js';
import { canMakeVideos, isDeepEnough } from './video.js';
import { depthOf, describeZoom, hasMinibrots, presetFor, shorten } from './view.js';

// In doublings of the zoom
const DEEP = Math.log2(1e10);
const EXPORT_SCALES = [1, 2, 4, 8];
// Browsers refuse canvases with a longer side than this
const MAX_CANVAS_SIDE = 16384;

const $ = (id) => document.getElementById(id);

export function showError(message) {
    $('error-text').textContent = message;
    $('error').hidden = false;
}

export function updateControls(state, devices) {
    const { view } = state;
    const preset = presetFor(state.preset);
    const atPreset = Object.keys(preset).every((key) => preset[key] === view[key]);
    $('preset').value = atPreset ? state.preset : 'custom';
    $('find-minibrot').hidden = !hasMinibrots(view);
    updateColorControls(state.colors);
    updateVideoControls(view);
    const gpuOption = $('backend').options[0];
    gpuOption.disabled = devices.gpu === null;
    gpuOption.textContent = devices.gpu === null ? 'GPU (unavailable)' : 'GPU';
    $('backend').value = devices.gpu === null ? 'cpu' : state.backend;
    $('iterations').value = state.iterations;
    $('auto-iterations').checked = state.autoIterations;
    const digits = Math.max(15, Math.ceil(depthOf(view) * Math.log10(2)) + 5);
    const imaginary = view.y.startsWith('-') ? `− ${shorten(view.y.slice(1), digits)}` : `+ ${shorten(view.y, digits)}`;
    $('center').textContent = `${shorten(view.x, digits)} ${imaginary}i`;
    $('zoom').textContent = describeZoom(view.zoom);
    $('zoom-limit').hidden = view.zoom !== maxZoom();
    $('deep-hint').hidden = state.autoIterations || depthOf(view) < DEEP;
}

// Shows the `progress` a renderer reports: nothing next to the zoom once a render is done, but
// how long it took in the settings
export function updateStatus(progress) {
    $('status').textContent = statusOf(progress);
    const done = progress?.elapsed !== undefined && !progress.keyframe;
    $('render-time').textContent = done
        ? `${(progress.elapsed / 1000).toFixed(2)} s on ${progress.onGpu ? 'GPU' : 'CPU'}` : '';
}

function statusOf(progress) {
    // While zooming, the picture shows how it goes
    if (!progress || progress.keyframe || progress.elapsed !== undefined) return '';
    if (progress.choosing) return 'Rendering';
    const task = progress.exporting ? 'Saving' : progress.smoothing ? 'Smoothing' : 'Rendering';
    return `${task} ${progress.percent}%`;
}

export function resolutionScale() {
    const choice = $('resolution').value;
    return choice === 'device' ? Math.min(window.devicePixelRatio || 1, 2) : Number(choice);
}

export function antialiasChoice() {
    const choice = $('antialias').value;
    return choice === 'auto' ? choice : Number(choice);
}

export const refinesIdle = () => $('refine-idle').checked;

export const zoomSpeed = () => Number($('zoom-speed').value);

export function showAutoZoom(active) {
    $('autozoom').textContent = active ? 'Stop zooming' : 'Auto zoom';
    $('autozoom').setAttribute('aria-pressed', String(active));
    $('quick').textContent = active ? 'Stop zooming' : 'Zoom out';
}

const NOTE_MS = 2000;

/** Shows whether a search for a minibrot is `'running'`, `'done'` or found `'nothing'`. */
export function showSearch(state) {
    const button = $('find-minibrot');
    const labels = { running: 'Searching', done: 'Find a minibrot', nothing: 'None nearby' };
    button.disabled = state !== 'done';
    button.textContent = labels[state];
    if (state === 'nothing') setTimeout(() => showSearch('done'), NOTE_MS);
}

const VIDEO_HINTS = {
    ready: '',
    shallow: 'Zoom in first to make a video.',
    making: 'Keep this tab open.',
    unsupported: 'Your browser can\'t make videos.',
};
let videoShare = null;

function updateVideoControls(view) {
    const making = videoShare !== null;
    const hint = !canMakeVideos() ? 'unsupported' : making ? 'making' : isDeepEnough(view) ? 'ready' : 'shallow';
    $('video-hint').textContent = VIDEO_HINTS[hint];
    $('video-hint').hidden = hint === 'ready';
    $('make-video').textContent = making ? `Cancel (${Math.floor(100 * videoShare)}%)` : 'Make video';
    $('make-video').disabled = hint === 'shallow' || hint === 'unsupported';
    for (const id of ['video-size', 'video-seconds']) $(id).disabled = making;
}

/** Shows that a `share` of a video is made, or with null that none is being made. */
export function showVideoProgress(share, view) {
    videoShare = share;
    updateVideoControls(view);
}

export function videoChoice() {
    const [width, height] = $('video-size').value.split('x').map(Number);
    return { width, height, seconds: Number($('video-seconds').value) };
}

export const showJulia = (shown) => {
    $('toggle-julia').checked = shown;
};

export function showCopied() {
    $('copy-link').textContent = 'Copied';
    setTimeout(() => {
        $('copy-link').textContent = 'Copy link';
    }, NOTE_MS);
}

export function updateExportScales({ width, height }) {
    const select = $('export-scale');
    const chosen = Number(select.value) || 1;
    select.replaceChildren(...EXPORT_SCALES
        .filter((scale) => Math.max(width, height) * scale <= MAX_CANVAS_SIDE)
        .map((scale) => new Option(`${width * scale}×${height * scale}`, scale)));
    select.value = [...select.options].some((option) => Number(option.value) === chosen) ? chosen : 1;
}

function setPanelCollapsed(collapsed) {
    const toggle = $('toggle-panel');
    $('panel').classList.toggle('collapsed', collapsed);
    toggle.textContent = collapsed ? 'Menu' : '–';
    toggle.title = collapsed ? '' : 'Hide controls';
    toggle.setAttribute('aria-expanded', String(!collapsed));
}

// Where the panel lies along the bottom, as in style.css, the picture moves up to have its center
// in the middle of what is left. The panel hides the gap below it.
function setupCentering() {
    const alongBottom = window.matchMedia('(max-width: 600px) and (orientation: portrait)');
    const center = () => {
        const open = alongBottom.matches && !$('panel').classList.contains('collapsed');
        const covered = open ? $('panel').offsetHeight : 0;
        document.documentElement.style.setProperty('--picture-shift', `${-Math.round(covered / 2)}px`);
    };
    new ResizeObserver(center).observe($('panel'));
    alongBottom.addEventListener('change', center);
}

/**
 * Fills in the panel and connects its controls to `state` and to `host`: `writeUrl(push)`,
 * `goToPreset()`, `zoomOut()`, `render()`, `resize()`, `exportImage(scale)`,
 * `toggleAutoZoom()`, `findMinibrot()`, `copyLink()`, `toggleJulia()`, `toggleVideo()`, and what `setupColorControls` takes.
 */
export function setupControls(state, host) {
    const presetSelect = $('preset');
    const groups = ['Fractals', 'Places'].map((label) => {
        const group = document.createElement('optgroup');
        group.label = label;
        return group;
    });
    for (const name of presetNames()) {
        const isWhole = name === presetFor(name).fractal;
        // The fractals have proper names
        const label = name.replace(isWhole ? /\b./g : /^./, (first) => first.toUpperCase()).replaceAll('-', ' ');
        groups[isWhole ? 0 : 1].append(new Option(label, name));
    }
    presetSelect.append(...groups);
    presetSelect.add(new Option('Custom', 'custom', false, false));
    presetSelect.lastElementChild.disabled = true;

    presetSelect.addEventListener('change', () => {
        state.preset = presetSelect.value;
        host.goToPreset();
    });
    setupColorControls(host);
    $('backend').addEventListener('change', (event) => {
        state.backend = event.target.value;
        host.render();
    });
    $('iterations').addEventListener('change', (event) => {
        const value = Math.round(Number(event.target.value));
        state.iterations = Math.min(Math.max(Number.isFinite(value) ? value : DEFAULT_ITERATIONS, 1), MAX_ITERATIONS);
        state.autoIterations = false;
        host.writeUrl(false);
        host.render();
    });
    $('auto-iterations').addEventListener('change', (event) => {
        state.autoIterations = event.target.checked;
        host.writeUrl(false);
        host.render();
    });
    $('resolution').addEventListener('change', () => host.resize());
    const antialias = $('antialias');
    try {
        const saved = localStorage.getItem('antialias');
        if ([...antialias.options].some((option) => option.value === saved)) antialias.value = saved;
    } catch {}
    antialias.addEventListener('change', () => {
        try {
            localStorage.setItem('antialias', antialias.value);
        } catch {}
        host.render();
    });
    const refineIdle = $('refine-idle');
    try {
        refineIdle.checked = localStorage.getItem('refine-idle') !== 'false';
    } catch {}
    refineIdle.addEventListener('change', () => {
        try {
            localStorage.setItem('refine-idle', String(refineIdle.checked));
        } catch {}
        if (refineIdle.checked) host.render();
    });
    $('zoom-out').addEventListener('click', () => host.zoomOut());
    // Stands in for the two buttons needed most while the panel is hidden
    $('quick').addEventListener('click', () => {
        if ($('autozoom').getAttribute('aria-pressed') === 'true') host.toggleAutoZoom();
        else host.zoomOut();
    });
    $('close-error').addEventListener('click', () => {
        $('error').hidden = true;
    });
    $('reset').addEventListener('click', () => host.goToPreset());
    $('download').addEventListener('click', () => host.exportImage(Number($('export-scale').value)));
    $('make-video').addEventListener('click', () => host.toggleVideo());
    $('toggle-julia').addEventListener('change', () => host.toggleJulia());
    $('copy-link').addEventListener('click', () => host.copyLink());
    $('find-minibrot').addEventListener('click', () => host.findMinibrot());
    $('autozoom').addEventListener('click', () => host.toggleAutoZoom());

    $('toggle-help').addEventListener('click', () => {
        const help = $('help');
        help.hidden = !help.hidden;
        $('toggle-help').setAttribute('aria-expanded', String(!help.hidden));
    });
    $('toggle-panel').addEventListener('click', () => {
        setPanelCollapsed(!$('panel').classList.contains('collapsed'));
    });
    setPanelCollapsed(window.matchMedia('(max-width: 600px), (max-height: 500px)').matches);
    setupCentering();
    for (const details of document.querySelectorAll('#panel details')) {
        const key = `open-${details.id}`;
        try {
            details.open = localStorage.getItem(key) === 'true';
        } catch {}
        details.addEventListener('toggle', () => {
            if (details.open) details.scrollIntoView({ block: 'nearest' });
            try {
                localStorage.setItem(key, String(details.open));
            } catch {}
        });
    }
}
