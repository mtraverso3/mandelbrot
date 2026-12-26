// Serves dist/ and opens the viewer in Chromium, with or without WebGPU.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { chromium } from 'playwright';

const DIST = new URL('../../dist/', import.meta.url).pathname;
const TYPES = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.wasm': 'application/wasm',
    '.jpg': 'image/jpeg',
};
const GPU_ARGS = [
    '--enable-unsafe-webgpu',
    '--enable-features=Vulkan',
    '--use-webgpu-adapter=swiftshader',
    '--use-vulkan=swiftshader',
    // Without this, drawing to a WebGPU canvas loses the device
    '--use-angle=swiftshader',
];

export async function startViewer({ gpu }) {
    // The paths requested so far, and a test for paths to refuse as a rate limit does
    const requests = [];
    let refuses = () => false;
    const server = createServer(async (request, response) => {
        const path = normalize(new URL(request.url, 'http://localhost').pathname);
        requests.push(path);
        if (refuses(path)) {
            response.writeHead(429).end();
            return;
        }
        const file = join(DIST, path === '/' ? 'index.html' : path);
        try {
            const body = await readFile(file);
            response.writeHead(200, {
                'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
                // As in the _headers file that build.sh writes
                'cache-control': path.startsWith('/assets/') ? 'max-age=31536000, immutable' : 'no-cache',
            });
            response.end(body);
        } catch {
            response.writeHead(404).end();
        }
    });
    await new Promise((resolve) => server.listen(0, resolve));
    const browser = await chromium.launch({ args: gpu ? GPU_ARGS : [] });
    const url = `http://localhost:${server.address().port}/`;

    return {
        requests,
        refuse(test) {
            refuses = test;
        },
        async open(hash = '', { antialias = '1', smallGpu = false, userAgent } = {}) {
            const page = await browser.newPage({ viewport: { width: 240, height: 160 }, userAgent });
            page.errors = [];
            page.on('pageerror', (error) => page.errors.push(error.message));
            await page.addInitScript((value) => localStorage.setItem('antialias', value), antialias);
            if (smallGpu) await page.route('**/gpu-worker.js', capGpu);
            await page.goto(url + hash);
            await finished(page);
            return page;
        },
        async close() {
            await browser.close();
            server.close();
        },
    };
}

// Stands in for a GPU with the smallest buffers WebGPU allows
async function capGpu(route) {
    const worker = await (await route.fetch()).text();
    const cap = `
        const { get } = Object.getOwnPropertyDescriptor(GPUAdapter.prototype, 'limits');
        const caps = { maxStorageBufferBindingSize: 128 << 20, maxBufferSize: 256 << 20 };
        Object.defineProperty(GPUAdapter.prototype, 'limits', {
            get() {
                const limits = get.call(this);
                return new Proxy({}, { get: (_, name) => caps[name] ?? limits[name] });
            },
        });`;
    await route.fulfill({ contentType: 'text/javascript', body: worker + cap });
}

/** Waits for the render on screen to finish, returning its time in the settings. */
export async function finished(page) {
    await page.waitForFunction(() => / s on /.test(document.querySelector('#render-time').textContent));
    return page.textContent('#render-time');
}

/** The canvas as RGBA bytes. */
export async function pixels(page) {
    return Uint8Array.from(await page.evaluate(() => {
        const canvas = document.querySelector('#view');
        return Array.from(canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data);
    }));
}

/** How many distinct colors `rgba` holds, and whether every pixel was drawn. */
export function describe(rgba) {
    const colors = new Set();
    let opaque = true;
    for (let i = 0; i < rgba.length; i += 4) {
        colors.add((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]);
        opaque &&= rgba[i + 3] === 255;
    }
    return { colors: colors.size, opaque };
}
