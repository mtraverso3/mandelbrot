import init, { View, findMinibrot } from './mandelbrot_web.js';

const ready = init();

self.onmessage = async ({ data: { view, aspect, iterations } }) => {
    try {
        await ready;
        const found = findMinibrot(new View(view.fractal, view.x, view.y, view.zoom), aspect, iterations);
        self.postMessage({ view: found && { ...view, x: found[0], y: found[1], zoom: found[2] } });
    } catch (error) {
        self.postMessage({ error: error.message ?? String(error) });
    }
};
