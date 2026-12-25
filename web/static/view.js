import { difference, maxZoom, pan, presetView, zoomAt as zoomView } from './mandelbrot_web.js';

// Where things lie in a view `{ x, y, zoom }`, drawn at `size`, a canvas or `{ width, height }`.
// Centers are exact decimal strings, so arithmetic on them happens in wasm.

const BASE_VIEW_WIDTH = 3;

export function pixelSize(view, size) {
    return BASE_VIEW_WIDTH / view.zoom / size.width;
}

export function offsetFromCenter(view, size, px, py) {
    const pixel = pixelSize(view, size);
    return { dx: (px - size.width / 2) * pixel, dy: (py - size.height / 2) * pixel };
}

export function zoomAt(view, size, px, py, factor) {
    const { dx, dy } = offsetFromCenter(view, size, px, py);
    const [x, y, zoom] = zoomView(view.x, view.y, view.zoom, dx, dy, factor);
    return { x, y, zoom: Number(zoom) };
}

export function zoomToRect(view, size, px, py, factor) {
    const { dx, dy } = offsetFromCenter(view, size, px, py);
    const [x, y] = pan(view.x, view.y, view.zoom, dx, dy);
    return { x, y, zoom: Math.min(view.zoom * factor, maxZoom()) };
}

// Where `view` lies in `source`, a finished render `{ canvas, view }`, in its pixels
export function rectIn(source, view, size) {
    const image = source.canvas;
    const oldSize = BASE_VIEW_WIDTH / source.view.zoom / image.width;
    const ratio = pixelSize(view, size) / oldSize;
    const topLeft = offsetFromCenter(view, size, 0, 0);
    return {
        x: (difference(view.x, source.view.x) + topLeft.dx) / oldSize + image.width / 2,
        y: (difference(view.y, source.view.y) + topLeft.dy) / oldSize + image.height / 2,
        width: size.width * ratio,
        height: size.height * ratio,
    };
}

// How many times deeper `view` is than zoom 1, as a power of 2
export const depthOf = (view) => Math.log2(view.zoom);

// `view` zoomed out around its center by 2 to the power of `doublings`
export const zoomedOut = (view, doublings) => ({ ...view, zoom: view.zoom / 2 ** doublings });

// Whether zooming in from `view` leads to `target`: it is deeper, with its center on screen
export function leadsTo(view, target, size) {
    const pixel = pixelSize(view, size);
    return target.zoom > view.zoom
        && Math.abs(difference(target.x, view.x)) < (pixel * size.width) / 2
        && Math.abs(difference(target.y, view.y)) < (pixel * size.height) / 2;
}

export function presetFor(name) {
    const view = presetView(name);
    return view && { x: view[0], y: view[1], zoom: Number(view[2]) };
}

export function formatZoom(zoom) {
    return zoom >= 1e4 ? zoom.toExponential(3) : zoom.toPrecision(4);
}

export function shorten(coordinate, digits) {
    const point = coordinate.indexOf('.');
    return point === -1 ? coordinate : coordinate.slice(0, point + 1 + digits);
}
