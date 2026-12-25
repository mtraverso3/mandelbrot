import { rectIn } from './view.js';

/**
 * Draws on the visible `canvas`, and keeps a copy of the last finished render to stretch over
 * new views until theirs is ready. A finished render is `{ canvas, view }`.
 */
export function createScreen(canvas) {
    const context = canvas.getContext('2d');
    const snapshot = document.createElement('canvas');
    // The last finished render, which zooming stretches until the next one is ready
    const rendered = { canvas: document.createElement('canvas'), view: null };

    function keep(view) {
        rendered.canvas.width = canvas.width;
        rendered.canvas.height = canvas.height;
        rendered.canvas.getContext('2d').drawImage(canvas, 0, 0);
        rendered.view = view;
    }

    function clear() {
        context.globalAlpha = 1;
        context.fillStyle = '#000';
        context.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Draws `view` by stretching the finished render `source` over it
    function drawFrom(source, view, alpha = 1) {
        const rect = rectIn(source, view, canvas);
        context.globalAlpha = alpha;
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        context.drawImage(source.canvas, rect.x, rect.y, rect.width, rect.height, 0, 0, canvas.width, canvas.height);
        context.globalAlpha = 1;
    }

    // Stretches the last finished render over the new view, so repeated zooms never resample
    // an already stretched image
    function reproject(from, to) {
        if (!rendered.view) keep(from);
        clear();
        drawFrom(rendered, to);
    }

    // Whether the last finished render covers `view`, magnified at most `most` times
    function covers(view, most) {
        if (!rendered.view) return false;
        const rect = rectIn(rendered, view, canvas);
        return rect.x >= 0 && rect.y >= 0
            && rect.x + rect.width <= rendered.canvas.width
            && rect.y + rect.height <= rendered.canvas.height
            && canvas.width / rect.width <= most;
    }

    // A copy of the last finished render, or null before the first
    function finished() {
        if (!rendered.view) return null;
        const copy = document.createElement('canvas');
        copy.width = rendered.canvas.width;
        copy.height = rendered.canvas.height;
        copy.getContext('2d').drawImage(rendered.canvas, 0, 0);
        return { canvas: copy, view: rendered.view };
    }

    // Makes `frame` the render that later zooms stretch
    function adopt(frame) {
        rendered.canvas = frame.canvas;
        rendered.view = frame.view;
    }

    // Fits the canvas to its size on the page at `scale` pixels per CSS pixel, returning whether
    // that changed it
    function resize(scale) {
        const width = Math.max(1, Math.round(canvas.clientWidth * scale));
        const height = Math.max(1, Math.round(canvas.clientHeight * scale));
        if (width === canvas.width && height === canvas.height) {
            return false;
        }
        snapshot.width = canvas.width;
        snapshot.height = canvas.height;
        snapshot.getContext('2d').drawImage(canvas, 0, 0);
        canvas.width = width;
        canvas.height = height;
        context.drawImage(snapshot, 0, 0, width, height);
        return true;
    }

    return { canvas, context, keep, clear, drawFrom, reproject, covers, finished, adopt, resize };
}
