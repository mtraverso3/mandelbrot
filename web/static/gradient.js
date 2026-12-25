import { maxStops, normalizePalette, paletteStops } from './mandelbrot_web.js';

// Positions in one cycle of a palette
const UNITS = 10000;
const KEY_STEP = 100;
// Dragging a stop this far off the bar takes it out, in CSS pixels
const REMOVE_DISTANCE = 40;
// Pointing at the bar this close to a stop takes hold of it, rather than adding another
const GRAB_DISTANCE = 6;

const hex = (color) => color.toString(16).padStart(6, '0');
const css = (color) => `#${hex(color)}`;

function readStops(text) {
    const flat = paletteStops(text);
    return Array.from({ length: flat.length / 2 }, (_, i) => ({ at: flat[2 * i], color: flat[2 * i + 1] }));
}

const writeStops = (stops) => normalizePalette(stops.map(({ at, color }) => `${hex(color)}_${at}`).join('-'));

const byPosition = (a, b) => a.at - b.at;

/** The color between the stops at `at`. */
function colorAt(stops, at) {
    const sorted = [...stops].sort(byPosition);
    const next = sorted.findIndex((stop) => stop.at > at);
    const from = next === 0 ? { ...sorted.at(-1), at: sorted.at(-1).at - UNITS } : sorted.at(next === -1 ? -1 : next - 1);
    const to = next === -1 ? { ...sorted[0], at: sorted[0].at + UNITS } : sorted[next];
    const t = (at - from.at) / (to.at - from.at);
    const channel = (color, shift) => (color >> shift) & 0xff;
    return [16, 8, 0].reduce((color, shift) => {
        const [a, b] = [channel(from.color, shift), channel(to.color, shift)];
        return color | (Math.round(a + (b - a) * t) << shift);
    }, 0);
}

/** The palette as a CSS background, one cycle from left to right. */
function background(stops) {
    const sorted = [...stops].sort(byPosition);
    // The ends run into each other
    const around = [
        { ...sorted.at(-1), at: sorted.at(-1).at - UNITS }, ...sorted, { ...sorted[0], at: sorted[0].at + UNITS },
    ];
    return `linear-gradient(to right, ${around.map(({ at, color }) => `${css(color)} ${at * 100 / UNITS}%`).join(', ')})`;
}

/** A few colors that go together, alternating between dark and bright. */
export function randomPalette() {
    const hue = Math.random() * 360;
    const spread = 30 + Math.random() * 120;
    const count = 2 * (2 + Math.floor(Math.random() * 2));
    const colors = Array.from({ length: count }, (_, i) => {
        const h = hue + (Math.random() - 0.5) * 2 * spread;
        const lightness = i % 2 ? 0.6 + Math.random() * 0.32 : 0.04 + Math.random() * 0.24;
        return hslToHex(h, 0.55 + Math.random() * 0.45, lightness);
    });
    return normalizePalette(colors.join('-'));
}

function hslToHex(h, s, l) {
    const channel = (n) => {
        const k = (((n + h / 30) % 12) + 12) % 12;
        const value = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
        return Math.round(value * 255).toString(16).padStart(2, '0');
    };
    return channel(0) + channel(8) + channel(4);
}

/**
 * Edits a palette on the bar `track`: clicking adds a color, dragging moves one, and dragging it
 * off the bar, Delete or `removeButton` takes it out. `colorInput` changes the selected one.
 * Calls `onChange(palette, live)` with the palette as text, where `live` means more is to come.
 */
export function createGradientEditor({ track, colorInput, removeButton }, onChange) {
    let text = null;
    let stops = [];
    let selected = 0;
    const handles = [];

    function draw() {
        track.style.background = background(stops);
        while (handles.length > stops.length) handles.pop().remove();
        while (handles.length < stops.length) handles.push(createHandle(handles.length));
        stops.forEach(({ at, color }, i) => {
            const handle = handles[i];
            handle.style.left = `${at * 100 / UNITS}%`;
            handle.style.background = css(color);
            handle.classList.toggle('selected', i === selected);
            handle.setAttribute('aria-valuenow', Math.round(at * 100 / UNITS));
            handle.setAttribute('aria-valuetext', `${css(color)} at ${Math.round(at * 100 / UNITS)}%`);
        });
        colorInput.value = css(stops[selected].color);
        removeButton.disabled = stops.length === 1;
    }

    function changed(live) {
        text = writeStops(stops);
        draw();
        onChange(text, live);
    }

    function select(i) {
        selected = i;
        draw();
    }

    function remove(i) {
        if (stops.length === 1) return;
        stops.splice(i, 1);
        selected = Math.min(i, stops.length - 1);
        changed(false);
        handles[selected].focus();
    }

    const positionAt = (clientX) => {
        const { left, width } = track.getBoundingClientRect();
        return Math.min(Math.max(Math.round(((clientX - left) / width) * UNITS), 0), UNITS - 1);
    };

    // Follows the pointer that went down on stop `i` until it lifts
    function drag(event, i) {
        const handle = handles[i];
        const from = event.clientX;
        const { at: start } = stops[i];
        const taken = stops[i];
        let moved = false;
        handle.setPointerCapture(event.pointerId);
        const move = ({ clientX, clientY }) => {
            const { top, bottom } = track.getBoundingClientRect();
            const off = Math.max(top - clientY, clientY - bottom);
            handle.classList.toggle('removing', off > REMOVE_DISTANCE && stops.length > 1);
            if (clientX === from && !moved) return;
            moved = true;
            const { width } = track.getBoundingClientRect();
            const at = start + Math.round(((clientX - from) / width) * UNITS);
            taken.at = Math.min(Math.max(at, 0), UNITS - 1);
            changed(true);
        };
        const end = ({ type }) => {
            const removing = handle.classList.contains('removing') && type === 'pointerup';
            handle.classList.remove('removing');
            for (const name of ['pointerup', 'pointercancel']) handle.removeEventListener(name, end);
            handle.removeEventListener('pointermove', move);
            if (removing) {
                remove(i);
            } else if (moved) {
                changed(false);
            }
        };
        handle.addEventListener('pointermove', move);
        for (const name of ['pointerup', 'pointercancel']) handle.addEventListener(name, end);
    }

    function createHandle(i) {
        const handle = document.createElement('button');
        handle.type = 'button';
        handle.setAttribute('role', 'slider');
        handle.setAttribute('aria-label', 'Color position');
        handle.setAttribute('aria-valuemin', 0);
        handle.setAttribute('aria-valuemax', 100);
        handle.addEventListener('focus', () => select(i));
        handle.addEventListener('pointerdown', (event) => {
            if (event.button !== 0) return;
            event.stopPropagation();
            select(i);
            drag(event, i);
        });
        handle.addEventListener('keydown', (event) => {
            const direction = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[event.key];
            if (direction) {
                const at = stops[i].at + direction * KEY_STEP;
                stops[i].at = Math.min(Math.max(at, 0), UNITS - 1);
                changed(false);
            } else if (event.key === 'Delete' || event.key === 'Backspace') {
                remove(i);
            } else {
                return;
            }
            event.preventDefault();
        });
        track.append(handle);
        return handle;
    }

    track.addEventListener('pointerdown', (event) => {
        if (event.button !== 0) return;
        const at = positionAt(event.clientX);
        const grab = (GRAB_DISTANCE / track.clientWidth) * UNITS;
        const near = stops.findIndex((stop) => Math.abs(stop.at - at) <= grab);
        if (near === -1 && stops.length >= maxStops()) return;
        if (near === -1) {
            stops.push({ at, color: colorAt(stops, at) });
            selected = stops.length - 1;
            changed(false);
        } else {
            select(near);
        }
        drag(event, selected);
    });
    const pick = (live) => () => {
        stops[selected].color = parseInt(colorInput.value.slice(1), 16);
        changed(live);
    };
    colorInput.addEventListener('input', pick(true));
    colorInput.addEventListener('change', pick(false));
    removeButton.addEventListener('click', () => remove(selected));

    return {
        // Shows `palette`, unless it is what was just edited here
        show(palette) {
            if (palette === text) return;
            text = palette;
            stops = readStops(palette);
            selected = 0;
            draw();
        },
    };
}
