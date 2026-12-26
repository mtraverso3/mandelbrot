import { sameBands } from './bands.js';
import { depthOf, rectIn } from './view.js';

// In pixels of a frame
const COVER_TOLERANCE = 0.01;

/**
 * Draws on the visible `canvas`, and keeps finished frames to stretch over new views until
 * theirs is ready. A frame is `{ canvas, view, bands }`, with the color bands it was drawn in.
 */
export function createScreen(canvas) {
    const context = canvas.getContext('2d');
    const snapshot = document.createElement('canvas');
    // The last finished render, then the latest frames of views on the move since
    let frames = [];

    // Makes what is on the canvas the finished render of `view`, returning its frame
    function keep(view, bands = null) {
        frames = [{ canvas: copyOf(canvas), view, bands }];
        return frames[0];
    }

    function copyOf(source) {
        const copy = document.createElement('canvas');
        copy.width = source.width;
        copy.height = source.height;
        copy.getContext('2d').drawImage(source, 0, 0);
        return copy;
    }

    // Two frames, as one may lie beside the view that the other covers
    function addFrame(frame) {
        frames = [...frames.slice(0, 1), ...frames.slice(1).slice(-1), frame];
    }

    function clear() {
        context.globalAlpha = 1;
        context.fillStyle = '#000';
        context.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Draws `view` by stretching the finished render `source` over it, except for a `hidden` part,
    // `{ left, top, right, bottom }`, that something else will cover
    function drawFrom(source, view, alpha = 1, hidden = null) {
        const rect = rectIn(source, view, canvas);
        context.save();
        if (hidden && hidden.right > hidden.left && hidden.bottom > hidden.top) {
            const { left, top, right, bottom } = hidden;
            context.beginPath();
            context.rect(0, 0, canvas.width, canvas.height);
            context.rect(left, top, right - left, bottom - top);
            context.clip('evenodd');
        }
        context.globalAlpha = alpha;
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = 'high';
        // Safari stretches a picture over the whole canvas if asked for more than there is of it, so
        // this only asks for what lies in it
        const left = Math.max(rect.x, 0);
        const top = Math.max(rect.y, 0);
        const width = Math.min(rect.x + rect.width, source.canvas.width) - left;
        const height = Math.min(rect.y + rect.height, source.canvas.height) - top;
        if (width > 0 && height > 0) {
            const scale = canvas.width / rect.width;
            context.drawImage(
                source.canvas, left, top, width, height,
                (left - rect.x) * scale, (top - rect.y) * scale, width * scale, height * scale,
            );
        }
        context.restore();
    }

    // Stretches the frames over the new view, sharpest on top, so repeated zooms never resample
    // an already stretched image. Those in other colors than the latest go below it.
    function reproject(from, to) {
        if (!frames.length) keep(from);
        // Pictures of another fractal tell nothing about this one
        frames = frames.filter((frame) => frame.view.fractal === to.fractal);
        clear();
        if (!frames.length) return;
        const { bands } = frames.at(-1);
        const matches = (frame) => sameBands(frame.bands, bands);
        const sharpness = (frame) => Math.log2(frame.canvas.width) + depthOf(frame.view);
        const order = (a, b) => matches(a) - matches(b) || sharpness(a) - sharpness(b);
        const drawn = [...frames].sort(order);
        // What lies below one that fills the canvas stays hidden
        const top = drawn.findLastIndex((frame) => fills(frame, to));
        for (const frame of drawn.slice(Math.max(top, 0))) drawFrom(frame, to);
    }

    // Whether a frame covers `view`, but for rounding, magnified at most `most` times
    function covers(view, most) {
        return frames.some((frame) => fills(frame, view, most));
    }

    function fills(frame, view, most = Infinity) {
        const rect = rectIn(frame, view, canvas);
        return rect.x >= -COVER_TOLERANCE && rect.y >= -COVER_TOLERANCE
            && rect.x + rect.width <= frame.canvas.width + COVER_TOLERANCE
            && rect.y + rect.height <= frame.canvas.height + COVER_TOLERANCE
            && canvas.width / rect.width <= most;
    }

    // A copy of the latest frame, or null before the first
    function finished() {
        const latest = frames.at(-1);
        return latest ? { ...latest, canvas: copyOf(latest.canvas) } : null;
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

    return { canvas, context, keep, addFrame, clear, drawFrom, reproject, covers, finished, resize };
}
