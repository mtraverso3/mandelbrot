import init, { findMinibrot } from './mandelbrot_web.js';

const ready = init();

self.onmessage = async ({ data: { view, aspect, iterations } }) => {
    try {
        await ready;
        const found = findMinibrot(view.x, view.y, view.zoom, aspect, iterations);
        self.postMessage({ view: found && { x: found[0], y: found[1], zoom: Number(found[2]) } });
    } catch (error) {
        self.postMessage({ error: error.message ?? String(error) });
    }
};
