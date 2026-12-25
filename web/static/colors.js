import { Coloring, normalizePalette, paletteNames } from './mandelbrot_web.js';

export const DEFAULT_COLORS = {
    // A built-in palette's name, or a gradient as text
    palette: 'classic',
    shading: 'normal',
    // Where the light comes from, in degrees clockwise from the right, and how dark its shadows are
    lightAngle: 45,
    lightStrength: 0.7,
    // Of points in the set, in hex
    interior: 'ffffff',
    // How fast colors change from point to point, and how far they are moved along the palette, in
    // cycles
    density: 1,
    shift: 0,
    // How fast they move along by themselves, in cycles per second
    cycling: 0,
};

export const MIN_DENSITY = 1 / 16;
export const MAX_DENSITY = 16;
const MAX_CYCLING = 1;

/** The colors in a link's parameters. What is missing or malformed is left at its default. */
export function readColors(params) {
    const number = (key, fallback, min, max) => {
        const value = params.get(key);
        const parsed = value ? Number(value) : NaN;
        return Number.isFinite(parsed) ? Math.min(Math.max(parsed, min), max) : fallback;
    };
    const defaults = DEFAULT_COLORS;
    // The button still works then
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const interior = params.get('i') ?? '';
    return {
        palette: normalizePalette(params.get('c') ?? '') ?? defaults.palette,
        shading: params.get('s') === 'flat' ? 'flat' : 'normal',
        lightAngle: number('a', defaults.lightAngle, 0, 360),
        lightStrength: number('l', defaults.lightStrength, 0, 1),
        interior: /^[0-9a-f]{6}$/i.test(interior) ? interior.toLowerCase() : defaults.interior,
        density: number('d', defaults.density, MIN_DENSITY, MAX_DENSITY),
        shift: number('o', defaults.shift, 0, 1),
        cycling: still ? 0 : number('v', defaults.cycling, -MAX_CYCLING, MAX_CYCLING),
    };
}

/** The parameters `readColors` takes, with only the first two there when they are the defaults. */
export function writeColors(colors) {
    const params = { s: colors.shading, c: colors.palette };
    const keys = { a: 'lightAngle', l: 'lightStrength', i: 'interior', d: 'density', o: 'shift', v: 'cycling' };
    for (const [key, name] of Object.entries(keys)) {
        const value = colors[name];
        if (value !== DEFAULT_COLORS[name]) params[key] = typeof value === 'number' ? Number(value.toFixed(6)) : value;
    }
    return params;
}

export const isBuiltIn = (palette) => paletteNames().includes(palette);

/** `colors` for one call into wasm, which uses it up. */
export function toColoring({ palette, interior, shading, lightAngle, lightStrength, density, shift }) {
    return new Coloring(palette, interior, shading === 'normal', lightAngle, lightStrength, density, shift);
}
