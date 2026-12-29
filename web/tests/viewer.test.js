import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, describe as suite, test } from 'node:test';
import { describe, finished, pixels, startViewer } from './harness.js';

const DEEP = '#x=-1.24949889563508492587065068503213228909045011806661'
    + '&y=0.03033300303590165779311010118330780526875599532123&z=4.7e16&it=24000';

suite('views', { timeout: 60_000 }, () => {
    let viewer;
    before(async () => {
        viewer = await startViewer({ gpu: false });
    });
    after(() => viewer.close());

    test('reads the zoom of links as numbers do', async () => {
        for (const [link, zoom] of [
            ['26335070', '26335070'],
            ['4.7e%2B16', '47000000000000000'],
            ['1.2345678901234567e%2B30', '1.2345678901234567e30'],
            ['0.05', '0.05'],
            ['1e250', '1e250'],
            ['1e1000', '1e1000'],
            // The preset's
            ['1e1001', '74370000'],
            ['Infinity', '74370000'],
            ['0', '74370000'],
            ['', '74370000'],
        ]) {
            const page = await viewer.open(`#x=0&y=1&z=${link}&it=500&p=spirals`);
            assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('z'), zoom, link);
            await page.close();
        }
    });

    test('measures views past what numbers hold', async () => {
        const page = await viewer.open();
        const measured = await page.evaluate(async () => {
            const { depthOf, formatZoom, leadsTo, panned, rectIn } = await import(new URL('view.js', document.querySelector('script[src]').src));
            const size = { width: 200, height: 100 };
            const at = (zoom) => ({ x: '-0.75', y: '0.1', zoom });
            const view = at('1e1000');
            const moved = panned(view, 0.25, -0.125);
            return {
                moved,
                rect: rectIn({ canvas: size, view }, { ...moved, zoom: '2e1000' }, size),
                depth: depthOf(view),
                leads: [leadsTo(at('1e999'), moved, size), leadsTo(moved, view, size), leadsTo(view, at('1e1001'), size)],
                formatted: ['1', '26335070', '1e1000', '9.99996e999'].map(formatZoom),
            };
        });
        assert.equal(measured.moved.x, `-0.74${'9'.repeat(998)}25`);
        assert.equal(measured.moved.zoom, '1e1000');
        const { x, y, width, height } = measured.rect;
        for (const [value, expected] of [[x, 100], [y, 0], [width, 100], [height, 50]]) {
            assert.ok(Math.abs(value - expected) < 1e-6, `${value} instead of ${expected}`);
        }
        assert.ok(Math.abs(measured.depth - 1000 * Math.log2(10)) < 1e-6);
        assert.deepEqual(measured.leads, [true, false, true]);
        assert.deepEqual(measured.formatted, ['1.000', '2.634e+7', '1.000e+1000', '1.000e+1000']);
        await page.close();
    });

    test('fades in new frames while the view moves', async () => {
        const page = await viewer.open();
        const shades = await page.evaluate(async () => {
            const { createScreen } = await import(new URL('screen.js', document.querySelector('script[src]').src));
            let now = 1000;
            performance.now = () => now;
            const picture = (color) => {
                const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 40 });
                const context = canvas.getContext('2d');
                context.fillStyle = color;
                context.fillRect(0, 0, 60, 40);
                return canvas;
            };
            const at = (zoom) => ({ fractal: 'mandelbrot', x: '0', y: '1', zoom });
            const canvas = picture('black');
            const screen = createScreen(canvas);
            screen.keep(at('1'));
            // Zooms in on a white frame, then out to a black one around it
            const shades = [];
            const view = at('2');
            const draw = (shown) => {
                const fading = screen.reproject(shown, shown);
                const { data } = canvas.getContext('2d').getImageData(0, 0, 60, 40);
                shades.push([fading, data[4 * (20 * 60 + 30)], data[4 * (20 * 60 + 8)]]);
            };
            screen.addFrame({ canvas: picture('white'), view, bands: null });
            for (const wait of [0, 75, 75]) {
                now += wait;
                draw(view);
            }
            draw(at('1.5'));
            return shades;
        });
        const [before, half, after, out] = shades;
        assert.deepEqual(before, [true, 0, 0]);
        assert.equal(half[0], true);
        assert.ok(half[1] > 100 && half[1] < 155, `${half[1]} halfway`);
        assert.deepEqual(after, [false, 255, 255]);
        assert.deepEqual(out.slice(0, 2), [false, 255]);
        assert.ok(out[2] < 200, `the edge of the smaller frame is ${out[2]}`);
        await page.close();
    });

    test('fades over to the finished picture', async () => {
        const page = await viewer.open('#p=seahorse-spiral');
        await page.evaluate(() => {
            window.seen = [];
            const veil = document.querySelector('.veil');
            new MutationObserver(() => window.seen.push(veil.hidden)).observe(veil, { attributeFilter: ['hidden'] });
        });
        await page.keyboard.press('+');
        await page.waitForFunction(() => window.seen.includes(true));
        assert.deepEqual(await page.evaluate(() => window.seen), [false, true]);
        assert.deepEqual(page.errors, []);
        await page.close();
    });

    test('brings in keyframes gradually during auto zoom', async () => {
        const page = await viewer.open();
        // As Safari draws more of a picture than there is
        await page.evaluate(() => {
            const { prototype } = CanvasRenderingContext2D;
            const { drawImage } = prototype;
            prototype.drawImage = function (image, x, y, width, height, ...to) {
                if (!to.length) {
                    drawImage.call(this, ...arguments);
                    return;
                }
                const [left, top] = [Math.max(x, 0), Math.max(y, 0)];
                const right = Math.min(x + width, image.width);
                const bottom = Math.min(y + height, image.height);
                drawImage.call(this, image, left, top, right - left, bottom - top, ...to);
            };
        });
        const { largestStep, center, side, corner } = await page.evaluate(async () => {
            const load = (name) => import(new URL(name, document.querySelector('script[src]').src));
            const [{ createAutoZoom }, { createScreen }, { rectIn }] = await Promise.all(
                ['autozoom.js', 'screen.js', 'view.js'].map(load),
            );
            // Keyframes are alternately black and white, and come half a second after their request
            let now = 0;
            let refresh;
            const arriving = [];
            performance.now = () => now;
            window.requestAnimationFrame = (callback) => {
                refresh = callback;
            };
            const picture = (color) => {
                const canvas = Object.assign(document.createElement('canvas'), { width: 60, height: 40 });
                const context = canvas.getContext('2d');
                context.fillStyle = color;
                context.fillRect(0, 0, 60, 40);
                return canvas;
            };
            const canvas = picture('black');
            const screen = createScreen(canvas);
            let view = { fractal: 'mandelbrot', x: '0', y: '1', zoom: '1' };
            screen.keep(view);
            const start = view;
            let count = 0;
            const zoom = createAutoZoom({
                ...screen,
                view: () => start,
                show: (shown) => {
                    view = shown;
                },
                size: () => canvas,
                rectIn: (source, shown) => rectIn(source, shown, canvas),
                renderKeyframe: (rendered) => new Promise((resolve) => {
                    const color = count++ % 2 ? 'black' : 'white';
                    arriving.push({ at: now + 500, arrive: () => resolve({ canvas: picture(color), view: rendered }) });
                }),
                keyframeScale: () => 1,
                lastRenderSeconds: () => 0.5,
                speed: () => 1.4,
                onChange: () => {},
                onEnd: () => {},
            });
            zoom.start({ ...start, zoom: '1000' });
            const shades = () => canvas.getContext('2d').getImageData(0, 0, 60, 40).data.filter((_, i) => i % 4 === 0);
            let last = shades();
            let largestStep = 0;
            const center = [];
            const side = [];
            const corner = [];
            for (let i = 0; i < 300; i++) {
                now += 1000 / 60;
                while (arriving[0]?.at <= now) {
                    arriving.shift().arrive();
                    await new Promise((resolve) => setTimeout(resolve));
                }
                refresh(now);
                const next = shades();
                largestStep = Math.max(largestStep, ...next.map((shade, pixel) => Math.abs(shade - last[pixel])));
                last = next;
                center.push(next[20 * 60 + 30]);
                side.push(next[20 * 60 + 5]);
                corner.push(next[0]);
            }
            return { largestStep, center, side, corner };
        });
        assert.ok(largestStep < 30, `a pixel changed by ${largestStep} at once`);
        // The first keyframe is white
        const whiteAt = (shades) => shades.findIndex((shade) => shade > 200);
        assert.ok(whiteAt(center) > 0);
        assert.ok(side[whiteAt(center)] < 20, 'covers no more than the center at first');
        assert.ok(whiteAt(corner) > whiteAt(center) + 20, 'shows in the center well before the corners');
        assert.deepEqual(page.errors, []);
        await page.close();
    });

    test('brings what auto zoom heads for to the center', async () => {
        const page = await viewer.open();
        const offsets = await page.evaluate(async () => {
            const load = (name) => import(new URL(name, document.querySelector('script[src]').src));
            const [{ createAutoZoom }, { createScreen }, { panned, rectIn }, { difference }] = await Promise.all(
                ['autozoom.js', 'screen.js', 'view.js', 'mandelbrot_web.js'].map(load),
            );
            // Keyframes come a third of a second after their request
            let now = 0;
            let refresh;
            performance.now = () => now;
            window.requestAnimationFrame = (callback) => {
                refresh = callback;
            };
            const picture = () => Object.assign(document.createElement('canvas'), { width: 40, height: 80 });
            const start = { fractal: 'mandelbrot', x: '0', y: '1', zoom: '1' };
            const offsets = [];
            for (const [dx, dy, clicked] of [[0.45, 0, false], [0.2, 0.9, false], [0.45, 0, true], [0.2, 0.9, true]]) {
                const canvas = picture();
                const screen = createScreen(canvas);
                screen.keep(start);
                const target = { ...panned(start, dx, dy), zoom: '1000' };
                const arriving = [];
                let view = start;
                const zoom = createAutoZoom({
                    ...screen,
                    view: () => start,
                    show: (shown) => {
                        view = shown;
                    },
                    size: () => canvas,
                    rectIn: (source, shown) => rectIn(source, shown, canvas),
                    renderKeyframe: (rendered) => new Promise((resolve) => {
                        arriving.push({ at: now + 333, arrive: () => resolve({ canvas: picture(), view: rendered }) });
                    }),
                    keyframeScale: () => 1,
                    lastRenderSeconds: () => 0.3,
                    speed: () => 1.4,
                    onChange: () => {},
                    onEnd: () => {},
                });
                zoom.start(clicked ? null : target);
                if (clicked) zoom.retarget((0.5 + dx) * canvas.width, canvas.height / 2 + dy * canvas.width);
                while (Number(view.zoom) < 1000 && now < 1e5) {
                    now += 1000 / 60;
                    while (arriving[0]?.at <= now) {
                        arriving.shift().arrive();
                        await new Promise((resolve) => setTimeout(resolve));
                    }
                    refresh(now);
                }
                zoom.stop();
                offsets.push(Math.hypot(...['x', 'y'].map((axis) => difference(target[axis], view[axis], view.zoom))));
            }
            return offsets;
        });
        for (const offset of offsets) assert.ok(offset < 0.05, `ends ${offset} of the width off center`);
        await page.close();
    });

    test('centers the picture above the menu on phones', async () => {
        const page = await viewer.open();
        await page.setViewportSize({ width: 400, height: 680 });
        const centers = () => page.evaluate(() => {
            const picture = document.querySelector('#view').getBoundingClientRect();
            const panel = document.querySelector('#panel');
            const open = !panel.classList.contains('collapsed');
            return [picture.top + picture.height / 2, (open ? panel.getBoundingClientRect().top : innerHeight) / 2];
        });
        const assertCentered = async () => {
            await page.waitForTimeout(400);
            const [picture, free] = await centers();
            assert.ok(Math.abs(picture - free) <= 1, `centered at ${picture} instead of ${free}`);
        };
        await assertCentered();
        await page.click('#toggle-panel');
        await assertCentered();
        await page.click('#colors > summary');
        await assertCentered();
        await page.click('#toggle-panel');
        await assertCentered();
        await page.close();
    });

    test('fits the canvas when only the page changes its size', async () => {
        const page = await viewer.open();
        await page.evaluate(() => {
            document.documentElement.style.height = '120px';
        });
        await page.waitForFunction(() => document.querySelector('#view').height === 120);
        await page.close();
    });
});

for (const gpu of [false, true]) {
    const device = gpu ? 'GPU' : 'CPU';
    suite(device, { timeout: 240_000 }, () => {
        let viewer;
        before(async () => {
            viewer = await startViewer({ gpu });
        });
        after(() => viewer.close());

        async function assertDraws(page, on = device) {
            const { colors, opaque } = describe(await pixels(page));
            assert.ok(opaque, 'every pixel should be drawn');
            assert.ok(colors > 50, `only ${colors} colors`);
            assert.match(await finished(page), new RegExp(` s on ${on}`));
            assert.deepEqual(page.errors, []);
            assert.ok(await page.isHidden('#error'));
        }

        for (const [name, hash] of [
            ['the full set', ''],
            ['a preset', '#p=seahorse-spiral'],
            ['a deep view', DEEP],
        ]) {
            test(`draws ${name}`, async () => {
                await assertDraws(await viewer.open(hash));
            });
        }

        test('loads every file once, and only the page when reloading', async () => {
            viewer.requests.length = 0;
            const page = await viewer.open();
            const loaded = viewer.requests.filter((path) => path !== '/favicon.ico');
            assert.deepEqual(loaded.toSorted(), [...new Set(loaded)].sort());
            viewer.requests.length = 0;
            await page.reload();
            await finished(page);
            await assertDraws(page);
            assert.deepEqual(viewer.requests, ['/']);
        });

        test('draws once workers load that were refused at first', { skip: gpu }, async () => {
            let refused = 0;
            const until = Date.now() + 3000;
            viewer.refuse((path) => path.endsWith('/worker.js') && Date.now() < until && ++refused);
            try {
                await assertDraws(await viewer.open());
            } finally {
                viewer.refuse(() => false);
            }
            assert.ok(refused > 1, 'workers should have been refused');
        });

        test('draws with a very high iteration limit', async () => {
            await assertDraws(await viewer.open('#x=-0.12&y=0.74&z=1&it=1300000&s=flat'));
        });

        test('uses the CPU only for views too large for the GPU', async () => {
            // Inside the set but not at the center of any part of it, so the orbit runs to the limit
            const page = await viewer.open('#x=-0.1&y=0.1&z=1e40&it=2700000', { smallGpu: true });
            assert.match(await finished(page), / s on CPU/);
            assert.ok(describe(await pixels(page)).opaque, 'every pixel should be drawn');
            assert.deepEqual(page.errors, []);
            await page.evaluate(() => { location.hash = '#p=seahorse-spiral'; });
            await page.waitForFunction((on) => document.querySelector('#render-time').textContent.endsWith(on), device);
            await assertDraws(page);
        });

        test('smooths with anti-aliasing', async () => {
            await assertDraws(await viewer.open('#p=seahorse-spiral', { antialias: '2' }));
        });

        test('recolors to what a fresh render shows', async () => {
            const page = await viewer.open('#p=spirals');
            const shown = await pixels(page);
            await page.selectOption('#palette', 'ocean', { force: true });
            const recolored = await pixels(page);
            const fresh = await pixels(await viewer.open('#p=spirals&c=ocean'));
            assert.notDeepEqual(recolored, shown);
            assert.ok(recolored.every((value, i) => Math.abs(value - fresh[i]) <= 2));
            await assertDraws(page);
        });

        test('draws the colors of a link', async () => {
            const colors = '#s=flat&c=102030&i=ff0080';
            const { colors: count } = describe(await pixels(await viewer.open(colors)));
            assert.equal(count, 2);
            const lit = await viewer.open('#p=spirals&c=000764-ffffff_2500-ffaa00_9000&a=200&l=0.4&d=2.5&o=0.3');
            await assertDraws(lit);
        });

        test('shares the exact picture by link', async () => {
            const page = await viewer.open('#p=spirals');
            await page.keyboard.press('-');
            await page.waitForFunction(() => !/ s on /.test(document.querySelector('#render-time').textContent));
            await finished(page);
            await page.waitForTimeout(600);
            const shared = await viewer.open(new URL(page.url()).hash);
            // Comparing them with `deepEqual` runs out of memory where they differ
            assert.ok(Buffer.from(await pixels(shared)).equals(await pixels(page)));
        });

        test('keeps the colors while zooming in', async () => {
            const page = await viewer.open('#x=-0.7436438870&y=0.1318259042&z=2');
            const bands = async () => {
                // The last zoom glides for a while, and the link follows half a second after it
                await page.waitForTimeout(1500);
                return new URLSearchParams(new URL(page.url()).hash.slice(1)).get('b').split('_');
            };
            const start = await bands();
            assert.equal(start.length, 2);
            for (let i = 0; i < 5; i++) {
                const url = page.url();
                await page.keyboard.press('+');
                await page.waitForURL((now) => now.href !== url);
                await finished(page);
            }
            const end = await bands();
            assert.ok(end.length > 2, 'other bands only from some count on');
            assert.deepEqual(end.slice(0, 2), start);
            const shared = await viewer.open(new URL(page.url()).hash);
            assert.ok(Buffer.from(await pixels(shared)).equals(await pixels(page)));
        });

        const setSlider = (page, id, value, type) => page.evaluate(([id, value, type]) => {
            const slider = document.getElementById(id);
            slider.value = value;
            slider.dispatchEvent(new Event(type));
        }, [id, value, type]);

        test('previews colors as a fresh render shows them', async () => {
            const view = '#p=spirals&b=9_1_600_20_1000_40&c=000764-ffffff_2500-ffaa00_9000&i=140028&l=0.4&k=003c1e';
            const page = await viewer.open(view);
            await setSlider(page, 'light-angle', 200, 'input');
            await setSlider(page, 'shift', 0.3, 'input');
            await setSlider(page, 'outline', 2, 'input');
            const previewed = await pixels(page);
            const fresh = await pixels(await viewer.open(`${view}&a=200&o=0.3&w=4`));
            const off = previewed.filter((value, i) => Math.abs(value - fresh[i]) > 2).length;
            assert.ok(off < previewed.length / 1000, `${off} of ${previewed.length} channels differ`);
            await setSlider(page, 'shift', 0.3, 'change');
            assert.ok((await pixels(page)).every((value, i) => Math.abs(value - fresh[i]) <= 2));
            assert.deepEqual(page.errors, []);
        });

        test('renders again for an outline that flat shading did not prepare', async () => {
            const page = await viewer.open('#p=spirals&s=flat');
            await setSlider(page, 'outline', 2, 'change');
            await finished(page);
            const fresh = await pixels(await viewer.open('#p=spirals&s=flat&w=4'));
            assert.ok((await pixels(page)).every((value, i) => Math.abs(value - fresh[i]) <= 2));
        });

        test('cycles colors, also in views moved to meanwhile', async () => {
            const page = await viewer.open('#p=spirals&v=0.2');
            const shift = () => page.inputValue('#shift').then(Number);
            const cycles = async () => {
                const from = await shift();
                await page.waitForFunction((from) => Number(document.querySelector('#shift').value) !== from, from);
            };
            const first = await pixels(page);
            await cycles();
            assert.notDeepEqual(await pixels(page), first);
            await page.keyboard.press('+');
            await finished(page);
            await cycles();
            await page.evaluate(() => document.querySelector('#cycle').click());
            await page.waitForTimeout(100);
            const stopped = await shift();
            await page.waitForTimeout(600);
            assert.equal(await shift(), stopped);
            assert.ok(!page.url().includes('&v='));
            await assertDraws(page);
        });

        test('edits a palette', async () => {
            const page = await viewer.open('#c=000000-ffffff&s=flat');
            await page.setViewportSize({ width: 320, height: 420 });
            await page.click('#toggle-panel');
            await page.click('#colors > summary');
            await page.click('#palette-editor summary');
            // The panel scrolls to what was opened
            await page.waitForTimeout(100);
            const { x, y, width } = await page.locator('#gradient').boundingBox();
            const palette = async () => {
                await page.waitForTimeout(600);
                return new URLSearchParams(new URL(page.url()).hash.slice(1)).get('c');
            };
            await page.mouse.click(x + width / 4, y + 5);
            assert.match(await palette(), /^000000_0-(7f7f7f|808080)_25\d\d-ffffff_5000$/);
            await page.fill('#stop-color', '#ff0000');
            await page.mouse.move(x + width / 4, y + 5);
            await page.mouse.down();
            await page.mouse.move(x + width * 0.75, y + 5, { steps: 3 });
            await page.mouse.up();
            assert.match(await palette(), /^000000_0-ffffff_5000-ff0000_75\d\d$/);
            await page.click('#remove-stop');
            assert.equal(await palette(), '000000-ffffff');
            assert.equal(await page.inputValue('#palette'), 'custom');
            await page.click('#reset-colors');
            assert.equal(await palette(), 'classic');
            await finished(page);
            await assertDraws(page);
        });

        test('updates the URL sparingly while scrolling', async () => {
            const page = await viewer.open('');
            const updates = await page.evaluate(async () => {
                let count = 0;
                for (const name of ['pushState', 'replaceState']) {
                    const original = history[name];
                    history[name] = (...args) => {
                        count++;
                        original.apply(history, args);
                    };
                }
                const init = { deltaY: -5, clientX: 90, clientY: 60, cancelable: true };
                for (let i = 0; i < 60; i++) {
                    document.querySelector('#view').dispatchEvent(new WheelEvent('wheel', init));
                    await new Promise(requestAnimationFrame);
                }
                return count;
            });
            assert.ok(updates <= 5, `${updates} updates`);
            await page.waitForTimeout(600);
            const zoom = Number(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('z'));
            assert.ok(Math.abs(zoom - 1.0025 ** 300) < 1e-6, `zoom ${zoom}`);
        });

        // Without waiting for the wheel to rest, as only new frames cover what zooming out uncovers
        test('renders while the view moves', async () => {
            const page = await viewer.open('#p=seahorse-spiral');
            const uncovered = await page.evaluate(async () => {
                const canvas = document.querySelector('#view');
                const context = canvas.getContext('2d');
                const black = () => context.getImageData(0, 0, canvas.width, 1).data
                    .every((value, i) => i % 4 === 3 || value === 0);
                const init = { deltaY: 10, clientX: 120, clientY: 80, cancelable: true };
                let count = 0;
                const start = performance.now();
                while (performance.now() - start < 1500) {
                    canvas.dispatchEvent(new WheelEvent('wheel', init));
                    await new Promise(requestAnimationFrame);
                    if (performance.now() - start > 750 && black()) count++;
                }
                return count;
            });
            assert.equal(uncovered, 0, 'frames that left the top row black');
            await finished(page);
            await assertDraws(page);
        });

        test('leaves no blank edges when zooming out fast', async () => {
            const page = await viewer.open('#p=spirals');
            // Clears to a color no palette has, and counts how often any of it is left on screen
            await page.evaluate(() => {
                const canvas = document.querySelector('#view');
                const { fillRect } = CanvasRenderingContext2D.prototype;
                CanvasRenderingContext2D.prototype.fillRect = function (...rect) {
                    if (this.canvas === canvas) this.fillStyle = '#ff00fe';
                    fillRect.apply(this, rect);
                };
                window.blank = 0;
                window.drawn = 0;
                const check = () => {
                    const { data } = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
                    const isBlank = (i) => data[i] === 255 && data[i + 1] === 0 && data[i + 2] === 254;
                    window.drawn++;
                    window.blank += Array.from({ length: data.length / 4 }, (_, i) => 4 * i).some(isBlank);
                    requestAnimationFrame(check);
                };
                requestAnimationFrame(check);
            });
            const assertCovered = async () => {
                await page.waitForTimeout(300);
                await finished(page);
                const { drawn, blank } = await page.evaluate(() => ({ drawn: window.drawn, blank: window.blank }));
                assert.ok(drawn > 5, `only ${drawn} pictures`);
                assert.equal(blank, 0, `${blank} of ${drawn} pictures with blank edges`);
            };
            const zoom = await page.textContent('#zoom');
            await page.mouse.move(80, 60);
            for (let i = 0; i < 15; i++) await page.mouse.wheel(0, 200);
            await assertCovered();
            const wheeled = await page.textContent('#zoom');
            assert.notEqual(wheeled, zoom);

            const touches = await page.context().newCDPSession(page);
            const touch = (type, spread) => touches.send('Input.dispatchTouchEvent', {
                type,
                touchPoints: spread ? [{ x: 120 - spread, y: 80, id: 0 }, { x: 120 + spread, y: 80, id: 1 }] : [],
            });
            await touch('touchStart', 100);
            for (let spread = 80; spread >= 20; spread -= 20) await touch('touchMove', spread);
            await touch('touchEnd');
            await assertCovered();
            assert.notEqual(await page.textContent('#zoom'), wheeled);
            assert.deepEqual(page.errors, []);
        });

        test('zooms and pans', async () => {
            const page = await viewer.open('#p=seahorse-spiral');
            const start = await pixels(page);
            for (const key of ['+', 'ArrowLeft']) {
                const url = page.url();
                await page.keyboard.press(key);
                // Playwright hears of a new URL a moment later
                await page.waitForURL((now) => now.href !== url);
                await finished(page);
            }
            await assertDraws(page);
            assert.notDeepEqual(await pixels(page), start);
        });

        test('glides into a click, as one step of the history', async () => {
            const page = await viewer.open('#p=seahorse-spiral');
            const before = page.url();
            const zoom = await page.textContent('#zoom');
            const start = await pixels(page);
            await page.mouse.click(200, 120);
            await page.waitForURL((now) => now.href !== before);
            await finished(page);
            await assertDraws(page);
            assert.notDeepEqual(await pixels(page), start);
            assert.notEqual(await page.textContent('#zoom'), zoom);
            await page.goBack();
            assert.equal(await page.textContent('#zoom'), zoom);
            assert.deepEqual(page.errors, []);
        });

        test('keeps the shortcuts working after a click on a button', async () => {
            const page = await viewer.open('#p=spirals');
            await page.setViewportSize({ width: 700, height: 600 });
            await page.click('#toggle-panel');
            await page.click('#toggle-help');
            const shown = () => page.textContent('#zoom');
            const zoom = await shown();
            await page.keyboard.press('+');
            assert.notEqual(await shown(), zoom);
            await page.focus('#colors summary');
            await page.keyboard.press(' ');
            assert.ok(await page.isVisible('#palette'), 'space opens the section');
            assert.equal(await page.getAttribute('#autozoom', 'aria-pressed'), 'false');
        });

        test('zooms out, or stops zooming, without opening the menu', async () => {
            const page = await viewer.open('#p=spirals');
            const shown = () => page.textContent('#zoom');
            const zoom = await shown();
            assert.ok(await page.isHidden('#panel-body'));
            await page.click('#quick');
            assert.notEqual(await shown(), zoom);
            await finished(page);
            await page.evaluate(() => document.querySelector('#autozoom').click());
            assert.equal(await page.textContent('#quick'), 'Stop zooming');
            await page.click('#quick');
            assert.equal(await page.getAttribute('#autozoom', 'aria-pressed'), 'false');
            assert.equal(await page.textContent('#quick'), 'Zoom out');
            assert.deepEqual(page.errors, []);
        });

        test('closes an error', async () => {
            const page = await viewer.open('#p=spirals');
            await page.evaluate(() => {
                navigator.clipboard.writeText = () => Promise.reject(new Error('denied'));
                document.querySelector('#copy-link').click();
            });
            await page.waitForSelector('#error:not([hidden])');
            await page.click('#close-error');
            assert.ok(await page.isHidden('#error'));
        });

        test('saves, names, opens and removes places', async () => {
            const page = await viewer.open('#p=spirals&c=ocean');
            await page.setViewportSize({ width: 320, height: 480 });
            await page.waitForTimeout(300);
            await finished(page);
            const saved = await pixels(page);
            await page.click('#toggle-panel');
            await page.click('#places summary');
            await page.click('#save-place');
            await page.fill('#places-list input', 'Blue <b>spirals</b>');
            await page.keyboard.press('Tab');
            await page.selectOption('#preset', 'tendrils');
            await page.reload();
            await finished(page);
            await page.click('#toggle-panel');
            assert.equal(await page.inputValue('#places-list input'), 'Blue <b>spirals</b>');
            const url = page.url();
            await page.click('#places-list .place');
            await finished(page);
            assert.ok((await pixels(page)).every((value, i) => Math.abs(value - saved[i]) <= 2));
            assert.equal(await page.inputValue('#palette'), 'ocean');
            await page.goBack();
            assert.equal(page.url(), url);
            await page.click('#places-list [aria-label^=Remove]');
            assert.equal(await page.locator('#places-list li').count(), 0);
            assert.ok(await page.isHidden('#places-list'));
            assert.deepEqual(page.errors, []);
        });

        test('renders a moving view again only where that shows more', async () => {
            const page = await viewer.open('#p=seahorse-spiral');
            await page.evaluate(() => {
                window.frames = 0;
                const { drawImage } = CanvasRenderingContext2D.prototype;
                const rendered = new Set();
                CanvasRenderingContext2D.prototype.drawImage = function (source, ...rest) {
                    // Views on the move are drawn from the last render, then from newer frames
                    if (this.canvas.id === 'view' && rest.length === 8 && !rendered.has(source)) {
                        rendered.add(source);
                        window.frames++;
                    }
                    return drawImage.call(this, source, ...rest);
                };
            });
            await page.mouse.move(120, 80);
            await page.mouse.down();
            for (let i = 1; i <= 40; i++) {
                await page.mouse.move(120 + i / 2, 80);
                await page.waitForTimeout(16);
            }
            await page.mouse.up();
            // The last render, and one or two frames that reach past it, in place of one a move
            const frames = await page.evaluate(() => window.frames);
            assert.ok(frames >= 2 && frames <= 6, `${frames} frames`);
            await finished(page);
            await assertDraws(page);
        });

        test('previews the Julia set under the pointer', async () => {
            const page = await viewer.open('#s=flat&i=ff0000');
            const preview = () => page.evaluate(() => {
                const corner = document.querySelector('#julia canvas');
                const { width, height } = corner;
                const { data } = corner.getContext('2d').getImageData(0, 0, width, height);
                let red = 0;
                for (let i = 0; i < data.length; i += 4) red += data[i] === 255 && !data[i + 1] && !data[i + 2];
                return { width, share: red / (width * height) };
            });
            const settled = async (x, y) => {
                await page.mouse.move(x, y);
                await page.waitForTimeout(500);
                return preview();
            };
            await page.keyboard.press('j');
            // 0 lies a quarter of the width right of the center, and its Julia set is a disc
            const disc = await settled(180, 80);
            assert.ok(Math.abs(disc.share - Math.PI / 3.6 ** 2) < 0.02, `${disc.share} inside`);
            assert.equal((await settled(230, 10)).share, 0);
            const requests = await page.evaluate(async () => {
                let count = 0;
                const { requestAnimationFrame } = window;
                window.requestAnimationFrame = (callback) => {
                    count++;
                    return requestAnimationFrame(callback);
                };
                await new Promise((resolve) => setTimeout(resolve, 300));
                window.requestAnimationFrame = requestAnimationFrame;
                return count;
            });
            assert.equal(requests, 0, 'rests while nothing changes');
            await page.keyboard.press('j');
            assert.ok(await page.isHidden('#julia'));
            assert.deepEqual(page.errors, []);
        });

        test('makes a video that ends at the view', async () => {
            const page = await viewer.open('#p=seahorse-spiral&s=flat');
            const shown = await pixels(page);
            await page.evaluate(() => {
                document.querySelector('#video-size').add(new Option('small', '240x160', true, true));
                document.querySelector('#video-seconds').add(new Option('short', '1', true, true));
            });
            const saved = page.waitForEvent('download');
            await page.evaluate(() => document.querySelector('#make-video').click());
            assert.match(await page.textContent('#make-video'), /^Cancel/);
            const download = await saved;
            assert.equal(download.suggestedFilename(), 'mandelbrot_zoom_5.000e+4.mp4');
            const video = await readFile(await download.path());
            const { duration, size, last } = await page.evaluate(async (base64) => {
                const video = document.createElement('video');
                video.src = `data:video/mp4;base64,${base64}`;
                const until = (event) => new Promise((resolve, reject) => {
                    video.addEventListener(event, resolve, { once: true });
                    video.onerror = () => reject(new Error(video.error.message));
                });
                await until('loadeddata');
                video.currentTime = 2.2;
                await until('seeked');
                const context = new OffscreenCanvas(240, 160).getContext('2d');
                context.drawImage(video, 0, 0);
                const { data } = context.getImageData(0, 0, 240, 160);
                return { duration: video.duration, size: [video.videoWidth, video.videoHeight], last: Array.from(data) };
            }, video.toString('base64'));
            assert.ok(Math.abs(duration - 2.5) < 0.01, `${duration} s long`);
            assert.deepEqual(size, [240, 160]);
            // Averages of blocks, as compression and smoothing change single pixels
            const blocks = (rgba) => {
                const sums = new Float64Array(24 * 16 * 3);
                for (let i = 0; i < rgba.length; i += 4) {
                    const block = Math.floor(i / 4 / 240 / 10) * 24 + Math.floor(((i / 4) % 240) / 10);
                    for (let c = 0; c < 3; c++) sums[block * 3 + c] += rgba[i + c] / 100;
                }
                return sums;
            };
            const expected = blocks(shown);
            const off = blocks(last).reduce((sum, value, i) => sum + Math.abs(value - expected[i]), 0) / expected.length;
            assert.ok(off < 8, `colors are off by ${off}`);
            assert.equal(await page.textContent('#make-video'), 'Make video');
            assert.deepEqual(page.errors, []);
        });

        test('calls off a video', async () => {
            const page = await viewer.open('#p=spirals');
            const button = () => page.textContent('#make-video');
            await page.evaluate(() => document.querySelector('#make-video').click());
            await page.waitForTimeout(700);
            assert.match(await button(), /^Cancel/);
            await page.evaluate(() => document.querySelector('#make-video').click());
            await page.waitForFunction(() => document.querySelector('#make-video').textContent === 'Make video');
            assert.ok(await page.isHidden('#error'));
            assert.deepEqual(page.errors, []);
        });

        test('flies to a minibrot, and back', async () => {
            const page = await viewer.open('#p=elephant-valley');
            const zoom = () => Number(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('z'));
            const start = zoom();
            const seen = new Set();
            await page.exposeFunction('sawZoom', (text) => seen.add(text));
            await page.evaluate(() => {
                new MutationObserver(() => window.sawZoom(document.querySelector('#zoom').textContent))
                    .observe(document.querySelector('#zoom'), { childList: true });
            });
            await page.keyboard.press('m');
            await page.waitForFunction(() => document.querySelector('#autozoom').ariaPressed === 'true');
            await page.waitForFunction(() => document.querySelector('#autozoom').ariaPressed === 'false');
            await finished(page);
            await page.waitForTimeout(600);
            assert.ok(zoom() > 10 * start, `zoom ${zoom()}`);
            assert.ok(seen.size > 4, 'zooms in gradually');
            const rgba = await pixels(page);
            const center = 4 * (80 * 240 + 120);
            assert.deepEqual([...rgba.slice(center, center + 3)], [255, 255, 255]);
            await assertDraws(page);
            await page.goBack();
            assert.equal(zoom(), start);
        });

        test('shows other fractals, and links to them', async () => {
            const page = await viewer.open();
            const fractal = () => new URLSearchParams(new URL(page.url()).hash.slice(1)).get('f');
            assert.equal(fractal(), null);
            const groups = await page.$$eval('#preset optgroup', (all) => all.map(({ children }) => children.length));
            assert.equal(groups[0], 5);
            assert.equal(await page.textContent('#preset option[value=burning-ship]'), 'Burning Ship');
            const mandelbrot = await pixels(page);
            await page.evaluate(() => {
                const select = document.querySelector('#preset');
                select.value = 'burning-ship';
                select.dispatchEvent(new Event('change'));
            });
            await finished(page);
            await page.waitForTimeout(600);
            assert.equal(fractal(), 'burning-ship');
            assert.ok(await page.evaluate(() => document.querySelector('#find-minibrot').hidden));
            await assertDraws(page);
            const ship = await pixels(page);
            assert.notDeepEqual(ship, mandelbrot);

            const linked = await viewer.open(new URL(page.url()).hash);
            assert.equal(await linked.evaluate(() => document.querySelector('#preset').value), 'burning-ship');
            assert.deepEqual(await pixels(linked), ship);
            await linked.keyboard.press('+');
            await finished(linked);
            await assertDraws(linked);
            assert.equal(new URLSearchParams(new URL(linked.url()).hash.slice(1)).get('f'), 'burning-ship');

            await page.goBack();
            await finished(page);
            assert.equal(fractal(), null);
            assert.deepEqual(await pixels(page), mandelbrot);
            assert.deepEqual([...page.errors, ...linked.errors], []);
        });

        test('arrives at the deepest zoom', async () => {
            const page = await viewer.open('#x=0&y=1&z=4e999&it=6000');
            await page.keyboard.press(' ');
            await page.waitForFunction(() => document.querySelector('#autozoom').ariaPressed === 'true');
            await page.waitForFunction(() => document.querySelector('#autozoom').ariaPressed === 'false');
            await finished(page);
            await page.waitForTimeout(600);
            assert.equal(new URLSearchParams(new URL(page.url()).hash.slice(1)).get('z'), '1e1000');
            assert.ok(await page.evaluate(() => !document.querySelector('#zoom-limit').hidden));
            await assertDraws(page);
        });

        test('renders only the uncovered parts when panning', async () => {
            for (const antialias of ['1', '2']) {
                const page = await viewer.open('#p=seahorse-spiral', { antialias });
                // Both pictures get the same points per pixel, however long smoothing would go on
                await page.evaluate(() => {
                    document.querySelector('#refine-idle').checked = false;
                    window.drawn = 0;
                    const { putImageData } = CanvasRenderingContext2D.prototype;
                    CanvasRenderingContext2D.prototype.putImageData = function (image, ...rest) {
                        // Smoothing puts parts of a whole picture
                        if (this.canvas.id === 'view' && rest.length === 2) window.drawn += image.width * image.height;
                        return putImageData.call(this, image, ...rest);
                    };
                });
                for (const key of ['ArrowRight', 'ArrowUp', 'ArrowLeft']) {
                    await page.keyboard.press(key);
                    await finished(page);
                }
                assert.equal(await page.evaluate(() => window.drawn), 2 * 24 * 160 + 240 * 16);
                const panned = await pixels(page);
                await page.evaluate(() => document.querySelector('#backend').dispatchEvent(new Event('change')));
                await finished(page);
                const fresh = await pixels(page);
                assert.ok(await page.evaluate(() => window.drawn) >= 240 * 160, 'rendered in full');
                let differing = 0;
                for (let i = 0; i < fresh.length; i += 4) {
                    if ([0, 1, 2].some((c) => Math.abs(fresh[i + c] - panned[i + c]) > 8)) differing++;
                }
                assert.ok(differing < 0.01 * 240 * 160, `${differing} pixels differ with ${antialias} samples`);
            }
        });

        test('pans by dragging and zooms into a box with Shift', async () => {
            const page = await viewer.open('#p=seahorse-spiral');
            const view = () => {
                const params = new URLSearchParams(new URL(page.url()).hash.slice(1));
                return { x: Number(params.get('x')), y: Number(params.get('y')), zoom: Number(params.get('z')) };
            };
            const drag = async () => {
                const url = page.url();
                await page.mouse.move(100, 80);
                await page.mouse.down();
                await page.mouse.move(130, 90, { steps: 4 });
                await page.mouse.move(160, 100, { steps: 4 });
                await page.mouse.up();
                await page.waitForFunction((before) => location.href !== before, url);
                await finished(page);
            };
            const start = view();
            const pixel = 3 / start.zoom / 240;
            await drag();
            const panned = view();
            assert.equal(panned.zoom, start.zoom);
            assert.ok(Math.abs((start.x - panned.x) / pixel - 60) < 0.01, 'the picture follows the mouse');
            assert.ok(Math.abs((start.y - panned.y) / pixel - 20) < 0.01, 'the picture follows the mouse');
            await assertDraws(page);
            await page.keyboard.down('Shift');
            await drag();
            assert.ok(Math.abs(view().zoom / start.zoom - 4) < 1e-6, `zoom ${view().zoom}`);
            await assertDraws(page);
        });

        // Frames of a moving view stay on the GPU, unlike those that are saved
        test('draws the same picture straight from the GPU', { skip: !gpu }, async () => {
            const page = await viewer.open();
            const [drawn, read] = await page.evaluate(async () => {
                const asset = (name) => new URL(name, document.querySelector('script[src]').src);
                const { DEFAULT_COLORS } = await import(asset('colors.js'));
                const worker = new Worker(asset('gpu-worker.js'), { type: 'module' });
                const next = () => new Promise((resolve) => {
                    worker.onmessage = ({ data }) => resolve(data);
                });
                await next();
                const render = (pass) => {
                    const view = { fractal: 'mandelbrot', x: '-0.75', y: '0', zoom: '1' };
                    const passes = [{ pass, width: 240, height: 160 }];
                    const colors = { ...DEFAULT_COLORS, shading: 'flat' };
                    worker.postMessage({ generation: 1, view, iterations: 1000, colors, bands: null, passes });
                    return next();
                };
                const { pixels } = await render('export');
                let bitmap;
                // The worker first tries whether drawing works
                while (!bitmap) ({ bitmap } = await render('keyframe'));
                const context = new OffscreenCanvas(240, 160).getContext('2d');
                context.drawImage(bitmap, 0, 0);
                return [context.getImageData(0, 0, 240, 160).data, pixels].map((rgba) => Array.from(rgba));
            });
            assert.ok(describe(read).colors > 50);
            assert.deepEqual(drawn, read);
        });

        test('reads every frame back from the GPU in Safari', { skip: !gpu }, async () => {
            const page = await viewer.open('', {
                userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 '
                    + '(KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',
            });
            const drawn = await page.evaluate(async () => {
                const asset = (name) => new URL(name, document.querySelector('script[src]').src);
                const { DEFAULT_COLORS } = await import(asset('colors.js'));
                const worker = new Worker(asset('gpu-worker.js'), { type: 'module' });
                const next = () => new Promise((resolve) => {
                    worker.onmessage = ({ data }) => resolve(data);
                });
                await next();
                const bitmaps = [];
                // Other browsers may only draw to the canvas from the second frame on
                for (let frame = 0; frame < 5; frame++) {
                    const view = { fractal: 'mandelbrot', x: '-0.75', y: '0', zoom: '1' };
                    const passes = [{ pass: 'keyframe', width: 240, height: 160 }];
                    worker.postMessage({
                        generation: 1, view, iterations: 1000, colors: DEFAULT_COLORS, bands: null, passes,
                    });
                    const { bitmap, pixels } = await next();
                    bitmaps.push(Boolean(bitmap) || !pixels);
                    await new Promise((resolve) => setTimeout(resolve, 200));
                }
                return bitmaps;
            });
            assert.deepEqual(drawn, [false, false, false, false, false]);
        });

        // The moved view keeps the first one's reference orbit, which its workers share
        test('keeps the picture in place when panning a deep view', async () => {
            const page = await viewer.open(DEEP);
            const { width } = page.viewportSize();
            const before = await pixels(page);
            await page.keyboard.press('ArrowRight');
            await finished(page);
            await assertDraws(page);
            const after = await pixels(page);
            const shift = width / 10;
            let [moved, total] = [0, 0];
            for (let i = 0; i < after.length; i += 4) {
                if ((i / 4) % width >= width - shift) continue;
                total++;
                const differs = [0, 1, 2].some((c) => Math.abs(after[i + c] - before[i + shift * 4 + c]) > 8);
                if (differs) moved++;
            }
            // Any new view reshuffles its chaotic texture, a fifth of this one
            assert.ok(moved < 0.3 * total, `${moved} of ${total} pixels changed`);
        });
    });
}
