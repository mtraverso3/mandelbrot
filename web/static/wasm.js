let module = null;

/** The renderer's code, compiled once for the page and all of its render workers. */
export function compileWasm() {
    module ??= WebAssembly.compileStreaming(fetch(new URL('mandelbrot_web_bg.wasm', import.meta.url)));
    return module;
}
