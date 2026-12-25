import { toColoring } from './colors.js';
import init, { renderJulia } from './mandelbrot_web.js';

const ready = init();

self.onmessage = async ({ data: { x, y, size, colors } }) => {
    await ready;
    const pixels = renderJulia(x, y, size, toColoring(colors));
    self.postMessage({ size, pixels }, [pixels.buffer]);
};
