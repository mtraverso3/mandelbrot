import { readColors, writeColors } from './colors.js';
import { fractalNames, normalizeCoordinate, normalizeZoom, presetNames } from './mandelbrot_web.js';
import { presetFor } from './view.js';

export const MAX_ITERATIONS = 10000000;
export const DEFAULT_ITERATIONS = 1500;
const URL_INTERVAL_MS = 500;

export function readHash() {
    const params = new URLSearchParams(location.hash.slice(1));
    const number = (key) => {
        const value = params.get(key);
        return value === null || value === '' ? NaN : Number(value);
    };

    const fractal = fractalNames().includes(params.get('f')) ? params.get('f') : 'mandelbrot';
    // The whole of each fractal is a preset by its name
    const preset = presetNames().includes(params.get('p')) ? params.get('p') : fractal;
    const view = {
        fractal,
        x: normalizeCoordinate(params.get('x') ?? ''),
        y: normalizeCoordinate(params.get('y') ?? ''),
        zoom: normalizeZoom(params.get('z') ?? ''),
    };
    const validView = Object.values(view).every((value) => value !== undefined);
    const iterations = Math.round(number('it'));
    const fixed = iterations >= 1 && iterations <= MAX_ITERATIONS;

    return {
        preset,
        view: validView ? view : presetFor(preset),
        iterations: fixed ? iterations : DEFAULT_ITERATIONS,
        autoIterations: !fixed,
        colors: readColors(params),
        bands: readBands(params.get('b')),
    };
}

// The color bands a shared view was drawn in, or null to choose them afresh
function readBands(text) {
    const [scale, phase] = (text ?? '').split('_').map(Number);
    return scale > 0 && Number.isFinite(scale) && Number.isFinite(phase) ? [scale, phase] : null;
}

export function hash(state) {
    const { view, iterations, autoIterations, colors, bands, preset } = state;
    return '#' + new URLSearchParams({
        ...(view.fractal !== 'mandelbrot' && { f: view.fractal }),
        x: view.x,
        y: view.y,
        z: view.zoom,
        it: autoIterations ? 'auto' : iterations,
        ...writeColors(colors),
        ...(bands && { b: bands.map((value) => Number(value.toPrecision(10))).join('_') }),
        p: preset,
    });
}

let urlTimer = null;

// Movement updates the URL again and again, and Safari throws past 100 updates in 30 seconds
export function writeUrl(state, push) {
    if (push) {
        cancelUrlUpdate();
        history.pushState(null, '', hash(state));
    } else {
        urlTimer ??= setTimeout(() => {
            urlTimer = null;
            history.replaceState(null, '', hash(state));
        }, URL_INTERVAL_MS);
    }
}

export function cancelUrlUpdate() {
    clearTimeout(urlTimer);
    urlTimer = null;
}
