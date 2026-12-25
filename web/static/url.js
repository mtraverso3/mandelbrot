import { maxZoom, normalizeCoordinate, paletteNames, presetNames } from './mandelbrot_web.js';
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

    const preset = presetNames().includes(params.get('p')) ? params.get('p') : 'mandelbrot';
    const view = {
        x: normalizeCoordinate(params.get('x') ?? ''),
        y: normalizeCoordinate(params.get('y') ?? ''),
        zoom: number('z'),
    };
    const validView = view.x !== undefined && view.y !== undefined && view.zoom > 0 && view.zoom <= maxZoom();
    const iterations = Math.round(number('it'));
    const fixed = iterations >= 1 && iterations <= MAX_ITERATIONS;

    return {
        preset,
        view: validView ? view : presetFor(preset),
        iterations: fixed ? iterations : DEFAULT_ITERATIONS,
        autoIterations: !fixed,
        shading: params.get('s') === 'flat' ? 'flat' : 'normal',
        palette: paletteNames().includes(params.get('c')) ? params.get('c') : 'classic',
    };
}

export function hash(state) {
    const { view, iterations, autoIterations, shading, palette, preset } = state;
    return '#' + new URLSearchParams({
        x: view.x,
        y: view.y,
        z: view.zoom,
        it: autoIterations ? 'auto' : iterations,
        s: shading,
        c: palette,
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
