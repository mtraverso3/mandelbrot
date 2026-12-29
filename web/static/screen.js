import { sameBands } from './bands.js';
import { depthOf, rectIn } from './view.js';

// In pixels of a frame
const COVER_TOLERANCE = 0.01;
// New frames fade in over this long
const FADE_MS = 150;
// Frames this many times as sharp as the one around them blend into it at their edges
const BLEND_SHARPNESS = 1.2;
const BLEND_EDGE = 0.25;
const EDGE_STOPS = 8;
// The veil starts to lift after this long at most, so slow renders show as they come
const VEIL_MS = 400;
const VEIL_FADE_MS = 200;

export function smoothstep(t) {
    const x = Math.min(Math.max(t, 0), 1);
    return x * x * (3 - 2 * x);
}

/** Makes `canvas` fade out over the share `edge` of the way from each side to the center. */
export function fadeEdges(canvas, edge) {
    const context = canvas.getContext('2d');
    const { width, height } = canvas;
    context.globalCompositeOperation = 'destination-in';
    for (const [right, bottom] of [[width, 0], [0, height]]) {
        const gradient = context.createLinearGradient(0, 0, right, bottom);
        for (let i = 0; i <= EDGE_STOPS; i++) {
            const t = i / EDGE_STOPS;
            const color = `rgb(0 0 0 / ${smoothstep(t)})`;
            gradient.addColorStop((t * edge) / 2, color);
            gradient.addColorStop(1 - (t * edge) / 2, color);
        }
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);
    }
    context.globalCompositeOperation = 'source-over';
}

/**
 * Draws on the visible `canvas`, and keeps finished frames to stretch over new views until
 * theirs is ready. A frame is `{ canvas, view, bands }`, with the color bands it was drawn in.
 */
export function createScreen(canvas) {
    const context = canvas.getContext('2d');
    const snapshot = document.createElement('canvas');
    // Holds the picture up in front while a render replaces it, then fades out
    const veil = document.createElement('canvas');
    veil.className = 'veil';
    veil.hidden = true;
    canvas.after(veil);
    let veilTimer;
    // The last finished render, then the latest frames of views on the move since. Those have the
    // time `since` when they came, and `until` when they give way to later ones.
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

    function opacity({ since = -Infinity, until = Infinity }) {
        const now = performance.now();
        return Math.min(Math.max(Math.min(now - since, until - now) / FADE_MS, 0), 1);
    }

    // Keeps the last one that is there in full, as it may lie beside the view that the new one
    // covers, and those after it. Earlier ones fade out.
    function addFrame(frame) {
        const now = performance.now();
        const full = frames.findLastIndex((other) => opacity(other) === 1);
        frames = frames.map((other, i) => (i > 0 && i < full ? { until: now + FADE_MS, ...other } : other));
        frames.push({ ...frame, since: now });
    }

    // Hides what the next render does to the canvas until `lift`
    function cover() {
        clearTimeout(veilTimer);
        veil.width = canvas.width;
        veil.height = canvas.height;
        veil.getContext('2d').drawImage(canvas, 0, 0);
        veil.style.transition = 'none';
        veil.style.opacity = 1;
        veil.hidden = false;
        veilTimer = setTimeout(lift, VEIL_MS);
    }

    function lift() {
        if (veil.hidden) return;
        clearTimeout(veilTimer);
        veil.style.transition = `opacity ${VEIL_FADE_MS}ms`;
        veil.style.opacity = 0;
        veilTimer = setTimeout(dropVeil, VEIL_FADE_MS);
    }

    function dropVeil() {
        if (veil.hidden) return;
        clearTimeout(veilTimer);
        veil.hidden = true;
        // Frees its memory
        veil.width = veil.height = 0;
    }

    function clear() {
        dropVeil();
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
    // an already stretched image. Those in other colors than the latest go below it. Returns
    // whether some are still fading, so it has to be drawn again.
    function reproject(from, to) {
        if (!frames.length) keep(from);
        const now = performance.now();
        // Pictures of another fractal tell nothing about this one
        frames = frames.filter(({ view, until }) => view.fractal === to.fractal && !(until <= now));
        clear();
        if (!frames.length) return false;
        const { bands } = frames.at(-1);
        const matches = (frame) => sameBands(frame.bands, bands);
        const sharpness = (frame) => Math.log2(frame.canvas.width) + depthOf(frame.view);
        const order = (a, b) => matches(a) - matches(b) || sharpness(a) - sharpness(b);
        const drawn = [...frames].sort(order);
        // What lies below one that fills the canvas stays hidden
        const bottom = Math.max(drawn.findLastIndex((frame) => opacity(frame) === 1 && fills(frame, to)), 0);
        // Whether frames so far fill the canvas, for others to blend into, and how sharp the last was
        let filled = false;
        let below = 0;
        let fading = false;
        for (const frame of drawn.slice(bottom)) {
            const whole = fills(frame, to);
            const alpha = filled ? opacity(frame) : 1;
            const blends = filled && !whole && sharpness(frame) - below > Math.log2(BLEND_SHARPNESS);
            drawFrom(blends ? softened(frame) : frame, to, alpha);
            fading ||= alpha < 1;
            filled ||= whole;
            below = sharpness(frame);
        }
        return fading;
    }

    // `frame` with edges that fade out
    function softened(frame) {
        if (!frame.soft) {
            frame.soft = copyOf(frame.canvas);
            fadeEdges(frame.soft, BLEND_EDGE);
        }
        return { ...frame, canvas: frame.soft };
    }

    // Whether a frame covers `view`, but for rounding, magnified at most `most` times
    function covers(view, most) {
        return frames.some((frame) => !frame.until && fills(frame, view, most));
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
        return latest ? { ...latest, canvas: copyOf(latest.canvas), soft: null } : null;
    }

    // Fits the canvas to its size on the page at `scale` pixels per CSS pixel, returning whether
    // that changed it. The picture keeps its center and fills the width, as views do.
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
        const drawn = (snapshot.height * width) / snapshot.width;
        context.drawImage(snapshot, 0, (height - drawn) / 2, width, drawn);
        return true;
    }

    return { canvas, context, keep, addFrame, clear, drawFrom, reproject, covers, finished, resize, cover, lift };
}
