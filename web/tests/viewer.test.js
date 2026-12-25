import assert from 'node:assert/strict';
import { after, before, describe as suite, test } from 'node:test';
import { describe, finished, pixels, startViewer } from './harness.js';

const DEEP = '#x=-1.24949889563508492587065068503213228909045011806661'
    + '&y=0.03033300303590165779311010118330780526875599532123&z=4.7e16&it=24000';

for (const gpu of [false, true]) {
    const device = gpu ? 'GPU' : 'CPU';
    suite(device, { timeout: 120_000 }, () => {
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

        test('draws with a very high iteration limit', async () => {
            await assertDraws(await viewer.open('#x=-0.12&y=0.74&z=1&it=1300000&s=flat'));
        });

        test('uses the CPU only for views too large for the GPU', async () => {
            const page = await viewer.open('#x=0&y=1&z=1e12&it=2500000', { smallGpu: true });
            await assertDraws(page, 'CPU');
            await page.evaluate(() => { location.hash = '#p=seahorse-spiral'; });
            await page.waitForFunction((on) => document.querySelector('#status').textContent.endsWith(on), device);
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

        test('zooms and pans', async () => {
            const page = await viewer.open('#p=seahorse-spiral');
            const start = await pixels(page);
            for (const key of ['+', 'ArrowLeft']) {
                const url = page.url();
                await page.keyboard.press(key);
                assert.notEqual(page.url(), url);
                await finished(page);
            }
            await assertDraws(page);
            assert.notDeepEqual(await pixels(page), start);
        });
    });
}
