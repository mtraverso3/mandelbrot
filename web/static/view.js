import {
    difference, pan, presetView, zoomAt as zoomView, zoomFromLog2, zoomLog2, zoomRatio,
} from './mandelbrot_web.js';

// Where things lie in a view `{ fractal, x, y, zoom }`, drawn at `size`, a canvas or
// `{ width, height }`. The last three are exact decimal strings, as they go past what numbers hold, so arithmetic on them
// happens in wasm. Distances are fractions of the view's width, in both directions.

// `view` moved to where wasm says
const movedTo = (view, [x, y, zoom]) => ({ ...view, x, y, zoom });

export function offsetFromCenter(size, px, py) {
    return { dx: (px - size.width / 2) / size.width, dy: (py - size.height / 2) / size.width };
}

export const panned = (view, dx, dy) => movedTo(view, pan(view.x, view.y, view.zoom, dx, dy));

export function zoomAt(view, size, px, py, factor) {
    const { dx, dy } = offsetFromCenter(size, px, py);
    return movedTo(view, zoomView(view.x, view.y, view.zoom, dx, dy, factor));
}

// `view` zoomed in by `factor` around its center
export const magnified = (view, factor) => movedTo(view, zoomView(view.x, view.y, view.zoom, 0, 0, factor));

export function zoomToRect(view, size, px, py, factor) {
    const { dx, dy } = offsetFromCenter(size, px, py);
    return magnified(panned(view, dx, dy), factor);
}

// Where `view` lies in `source`, a finished render `{ canvas, view }`, in its pixels
export function rectIn(source, view, size) {
    const image = source.canvas;
    const { x, y, zoom } = source.view;
    const width = zoomRatio(zoom, view.zoom) * image.width;
    const height = (width / size.width) * size.height;
    return {
        x: difference(view.x, x, zoom) * image.width + (image.width - width) / 2,
        y: difference(view.y, y, zoom) * image.width + (image.height - height) / 2,
        width,
        height,
    };
}

// How many times deeper `view` is than zoom 1, as a power of 2
export const depthOf = (view) => zoomLog2(view.zoom);

// `view` zoomed out around its center by 2 to the power of `doublings`
export const zoomedOut = (view, doublings) => ({ ...view, zoom: zoomFromLog2(depthOf(view) - doublings) });

// Whether zooming in from `view` leads to `target`: it is deeper, with its center on screen
export function leadsTo(view, target, size) {
    return target.fractal === view.fractal
        && zoomRatio(target.zoom, view.zoom) > 1
        && Math.abs(difference(target.x, view.x, view.zoom)) < 1 / 2
        && Math.abs(difference(target.y, view.y, view.zoom)) < size.height / size.width / 2;
}

// Whether the search for minibrots knows the fractal
export const hasMinibrots = (view) => view.fractal === 'mandelbrot';

export function presetFor(name) {
    const view = presetView(name);
    if (!view) return undefined;
    const [x, y, zoom, fractal] = view;
    return { fractal, x, y, zoom };
}

export function formatZoom(zoom) {
    const number = Number(zoom);
    if (Number.isFinite(number)) return number >= 1e4 ? number.toExponential(3) : number.toPrecision(4);
    const [mantissa, exponent] = zoom.split('e');
    // Rounding may carry over into the exponent
    const [digits, carry] = Number(mantissa).toExponential(3).split('e');
    return `${digits}e+${Number(exponent) + Number(carry)}`;
}

// For people to read, like 50,000× or 1.730 × 10⁶
export function describeZoom(zoom) {
    const number = Number(zoom);
    if (number < 1e6) return `${number.toLocaleString('en', { maximumSignificantDigits: 4 })}×`;
    const [digits, exponent] = formatZoom(zoom).split('e+');
    return `${digits} × 10${[...exponent].map((digit) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[digit]).join('')}`;
}

export function shorten(coordinate, digits) {
    const point = coordinate.indexOf('.');
    return point === -1 ? coordinate : coordinate.slice(0, point + 1 + digits);
}
