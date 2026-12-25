import { DEFAULT_COLORS, isBuiltIn } from './colors.js';
import { createGradientEditor, randomPalette } from './gradient.js';
import { normalizePalette, paletteNames } from './mandelbrot_web.js';

const $ = (id) => document.getElementById(id);

const SAVED_KEY = 'gradient';

let gradient = null;
// The last palette seen that is not built in, which stays in the list of palettes
let custom = null;
// Which of the speeds cycling starts at
const chosenSpeed = () => Number($('cycle-speed').value);

export function updateColorControls(colors) {
    const { palette, shading, lightAngle, lightStrength, interior, density, shift, cycling } = colors;
    const { outline, outlineColor } = colors;
    if (!isBuiltIn(palette)) custom = palette;
    $('palette').options[$('palette').length - 1].disabled = !custom;
    $('palette').value = isBuiltIn(palette) ? palette : 'custom';
    gradient.show(palette);
    $('density').value = Math.log2(density);
    showShift(shift);
    $('cycle').setAttribute('aria-pressed', String(cycling !== 0));
    $('cycle').textContent = cycling ? '⏸ Stop cycling' : '▶ Cycle colors';
    if (cycling) {
        const speeds = [...$('cycle-speed').options].map((option) => option.value);
        const off = (speed) => Math.abs(speed - Math.abs(cycling));
        $('cycle-speed').value = speeds.reduce((best, speed) => (off(speed) < off(best) ? speed : best));
    }
    $('shading').value = shading;
    $('light-angle').value = lightAngle;
    $('light-strength').value = lightStrength;
    for (const id of ['light-angle', 'light-strength']) $(id).parentElement.hidden = shading === 'flat';
    $('interior').value = `#${interior}`;
    $('outline').value = Math.sqrt(outline);
    $('outline-color').value = `#${outlineColor}`;
}

export function showShift(shift) {
    $('shift').value = shift;
}

// Palettes made here, unlike those of links, are there on the next visit too
function save(palette) {
    try {
        localStorage.setItem(SAVED_KEY, palette);
    } catch {}
}

/**
 * Connects the color controls to `host`: `setColors(changes, live)`, where `live` means that more
 * changes follow right away, `setDensity(density, live)` and `setCycling(speed)`.
 */
export function setupColorControls(host) {
    const palette = $('palette');
    for (const name of paletteNames()) {
        palette.add(new Option(name[0].toUpperCase() + name.slice(1), name));
    }
    palette.add(new Option('Custom', 'custom'));
    try {
        custom = normalizePalette(localStorage.getItem(SAVED_KEY) ?? '') ?? null;
    } catch {}
    palette.addEventListener('change', () => {
        host.setColors({ palette: palette.value === 'custom' ? custom : palette.value });
    });
    const show = (made, live) => {
        if (!live && !isBuiltIn(made)) save(made);
        host.setColors({ palette: made }, live);
    };
    $('random-palette').addEventListener('click', () => show(randomPalette(), false));
    gradient = createGradientEditor(
        { track: $('gradient'), colorInput: $('stop-color'), removeButton: $('remove-stop') },
        show,
    );

    const onInput = (id, apply) => {
        $(id).addEventListener('input', () => apply($(id).value, true));
        $(id).addEventListener('change', () => apply($(id).value, false));
    };
    onInput('density', (value, live) => host.setDensity(Number((2 ** value).toFixed(4)), live));
    onInput('shift', (value, live) => host.setColors({ shift: Number(value) }, live));
    onInput('light-angle', (value, live) => host.setColors({ lightAngle: Number(value) }, live));
    onInput('light-strength', (value, live) => host.setColors({ lightStrength: Number(value) }, live));
    onInput('interior', (value, live) => host.setColors({ interior: value.slice(1) }, live));
    // Squared, for finer control of thin ones
    onInput('outline', (value, live) => host.setColors({ outline: Number((value ** 2).toFixed(3)) }, live));
    onInput('outline-color', (value, live) => host.setColors({ outlineColor: value.slice(1) }, live));
    $('shading').addEventListener('change', () => host.setColors({ shading: $('shading').value }));

    const cycle = $('cycle');
    cycle.addEventListener('click', () => {
        host.setCycling(cycle.getAttribute('aria-pressed') === 'true' ? 0 : chosenSpeed());
    });
    $('cycle-speed').addEventListener('change', () => {
        if (cycle.getAttribute('aria-pressed') === 'true') host.setCycling(chosenSpeed());
    });
    $('reset-colors').addEventListener('click', () => host.setColors(DEFAULT_COLORS));
}
