import { writeMp4 } from './mp4.js';
import { createRenderer } from './renderer.js';
import { depthOf, zoomedOut } from './view.js';

// Makes videos that zoom from the whole set, at zoom 1, into a view. Each picture is cut out of a
// keyframe around the view's center. Keyframes are twice as deep as the one before, and twice as
// large as the video, so that no picture magnifies its keyframe. Depths are in doublings of the
// zoom.

const KEYFRAME_SCALE = 2;
const FRAME_RATE = 60;
// Seconds the view stays at the end
const REST_SECONDS = 1.5;
// The share of the zoom that speeds up at its start, and slows down at its end
const EASE = 0.12;
// A keyframe takes over from the last one gradually over this depth. The last lies that far before
// the end, where it has taken over in full.
const CROSSFADE = 0.25;
// Fractals hold more detail than most videos
const BITS_PER_PIXEL = 0.2;
const KEY_EVERY_SECONDS = 2;
const MAX_QUEUE = 4;
// The share of the progress that choosing how to render the keyframes counts for
const PLANNING = 0.1;

// H.264 plays everywhere, but not every browser can write it
const CODECS = ['avc1.64002a', 'avc1.4d002a', 'avc1.42002a', 'vp09.00.41.08'];

export const canMakeVideos = () => 'VideoEncoder' in window;

/** Whether a view is deep enough for a zoom into it. */
export const isDeepEnough = (view) => depthOf(view) >= 1;

async function encoderConfig(width, height) {
    const base = {
        width, height, framerate: FRAME_RATE, bitrate: Math.round(width * height * FRAME_RATE * BITS_PER_PIXEL),
    };
    for (const codec of CODECS) {
        const config = { ...base, codec, ...(codec.startsWith('avc1') && { avc: { format: 'avc' } }) };
        const { supported } = await VideoEncoder.isConfigSupported(config).catch(() => ({}));
        if (supported) return config;
    }
    throw new Error('this browser cannot encode videos of this size');
}

// How far along the zoom is after the share `t` of its time
function progress(t) {
    const top = 1 / (1 - EASE);
    if (t < EASE) return (top * t * t) / (2 * EASE);
    if (t > 1 - EASE) return 1 - (top * (1 - t) ** 2) / (2 * EASE);
    return top * (t - EASE / 2);
}

// The views of the keyframes, shallowest first, each with the iterations and color bands to render
// it with. Those are chosen from the end on, so the video ends in the colors of `state`.
async function plan(state, width, height, onProgress, signal) {
    const { view } = state;
    const deepest = depthOf(view) - CROSSFADE;
    const worker = new Worker(new URL('worker.js', import.meta.url), { type: 'module' });
    const setUp = (task) => new Promise((resolve, reject) => {
        worker.onmessage = ({ data }) => resolve(data);
        worker.onerror = (event) => reject(new Error(event.message || 'the renderer did not load'));
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        worker.postMessage(task);
    });
    const views = [];
    try {
        let { bands } = state;
        // The first may be a little further out than the video starts
        for (let depth = deepest; depth > -1; depth--) {
            const at = zoomedOut(view, CROSSFADE + deepest - depth);
            const iterations = state.autoIterations ? undefined : state.iterations;
            const chosen = await setUp({ kind: 'setup', view: at, width, height, iterations, bands });
            bands = chosen.bands;
            onProgress((deepest - depth) / (deepest + 1));
            views.unshift({ view: at, depth, iterations: chosen.iterations, bands });
        }
    } finally {
        worker.terminate();
    }
    return views;
}

/**
 * Makes a video `width` by `height` pixels large that zooms into the view in `state` within
 * `seconds`, resolving to a `Blob`. `onProgress` is given the share that is done, and `signal`, an
 * `AbortSignal`, calls it off.
 */
export async function makeVideo(state, { width, height, seconds, onProgress, signal }) {
    const config = await encoderConfig(width, height);
    const end = depthOf(state.view);
    const views = await plan({ ...state }, width, height, (share) => onProgress(PLANNING * share), signal);

    // Apart from the page's own renderer, so the page can still be used
    const settings = { ...state, autoIterations: false };
    const samples = [];
    let decoderConfig = null;
    let fail;
    const failed = new Promise((_, reject) => {
        fail = reject;
    });
    failed.catch(() => {});
    signal.addEventListener('abort', () => fail(signal.reason), { once: true });
    signal.throwIfAborted();
    const none = () => {};
    const renderer = createRenderer(settings, { canvas: null, context: null }, {
        antialias: () => 1, refineIdle: () => false,
        onProgress: none, onChange: none, onRendered: none, resume: none,
        onError: (message) => fail(new Error(message)),
    });
    const encoder = new VideoEncoder({
        output: (chunk, metadata) => {
            decoderConfig ??= metadata?.decoderConfig;
            const data = new Uint8Array(chunk.byteLength);
            chunk.copyTo(data);
            samples.push({ data, timestamp: chunk.timestamp, key: chunk.type === 'key' });
        },
        error: fail,
    });

    const picture = document.createElement('canvas');
    picture.width = width;
    picture.height = height;
    const context = picture.getContext('2d', { alpha: false });
    context.imageSmoothingQuality = 'high';
    const draw = ({ canvas, depth }, at, alpha) => {
        const share = 2 ** (depth - at);
        const [w, h] = [canvas.width * share, canvas.height * share];
        context.globalAlpha = alpha;
        context.drawImage(canvas, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h, 0, 0, width, height);
    };
    const render = async ({ view, depth, iterations, bands }) => {
        Object.assign(settings, { iterations, bands });
        const { canvas } = await renderer.renderKeyframe(view, width * KEYFRAME_SCALE, height * KEYFRAME_SCALE, false);
        return { canvas, depth };
    };

    async function encodeAll() {
        encoder.configure(config);
        await renderer.start();
        const moving = Math.max(1, Math.round(seconds * FRAME_RATE));
        const total = moving + Math.round(REST_SECONDS * FRAME_RATE);
        let index = 0;
        let last = null;
        let current = await render(views[0]);
        let next = views[1] && render(views[1]);
        for (let i = 0; i < total; i++) {
            const depth = end * progress(Math.min(i / moving, 1));
            while (index + 1 < views.length && views[index + 1].depth <= depth) {
                last = current;
                current = await next;
                index++;
                next = views[index + 1] && render(views[index + 1]);
            }
            const alpha = last ? Math.min((depth - current.depth) / CROSSFADE, 1) : 1;
            if (alpha < 1) draw(last, depth, 1);
            draw(current, depth, alpha);
            const frame = new VideoFrame(picture, {
                timestamp: Math.round((i * 1e6) / FRAME_RATE), duration: Math.round(1e6 / FRAME_RATE),
            });
            encoder.encode(frame, { keyFrame: i % (KEY_EVERY_SECONDS * FRAME_RATE) === 0 });
            frame.close();
            onProgress(PLANNING + (1 - PLANNING) * (i / total));
            while (encoder.encodeQueueSize > MAX_QUEUE) await new Promise((resolve) => setTimeout(resolve, 2));
            signal.throwIfAborted();
        }
        await encoder.flush();
        return writeMp4({ samples, config: decoderConfig, width, height, frameRate: FRAME_RATE });
    }

    try {
        return await Promise.race([encodeAll(), failed]);
    } finally {
        renderer.close();
        if (encoder.state !== 'closed') encoder.close();
    }
}
