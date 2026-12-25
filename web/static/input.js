import { pan, zoomAt as zoomView } from './mandelbrot_web.js';
import { offsetFromCenter, pixelSize, zoomAt, zoomToRect } from './view.js';

export const CLICK_ZOOM = 2;
const DRAG_THRESHOLD = 5;
// Whether dragging from this `pointerdown` draws a box to zoom into, instead of panning
const drawsBox = (event) => event.pointerType !== 'touch' && event.shiftKey;
const WHEEL_ZOOM_PER_PIXEL = 1.0025;
// Wheel events further apart are separate zooms in the browser history
const WHEEL_GAP_MS = 150;
const KEY_PAN_FRACTION = 0.1;
// Held keys repeat some 30 times a second, so each repeat moves less than the first press
const HELD_PAN_FRACTION = 0.03;
const HELD_ZOOM = 2 ** (1 / 8);

/**
 * Moves the view with the mouse, fingers and keyboard on `canvas`. `host` connects them to the
 * page: `view()`, `navigate(view)`, `goToPreset()`, `findMinibrot()`, `toggleJulia()`, `autoZoom`, a `createAutoZoom`,
 * and `toggleAutoZoom()`; and for moving many times in a row, `move(view, { push, glide })`
 * and `writeUrl(push)`.
 */
export function setupInput(canvas, host) {
    setupBox(canvas, host);
    setupGestures(canvas, host);
    setupWheel(canvas, host);
    setupKeyboard(canvas, host);
}

function clientToCanvas(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
        px: ((clientX - rect.left) * canvas.width) / rect.width,
        py: ((clientY - rect.top) * canvas.height) / rect.height,
    };
}

function selectionRect(canvas, start, current) {
    const rect = canvas.getBoundingClientRect();
    const aspect = rect.width / rect.height;
    const dx = current.x - start.x;
    const dy = current.y - start.y;
    let width = Math.abs(dx);
    let height = Math.abs(dy);
    if (width / aspect > height) {
        height = width / aspect;
    } else {
        width = height * aspect;
    }
    return {
        left: dx < 0 ? start.x - width : start.x,
        top: dy < 0 ? start.y - height : start.y,
        width,
        height,
    };
}

// Steers the automatic zoom towards a clicked point, or zooms in there, or out with Shift
function click(canvas, host, { px, py }, event) {
    if (host.autoZoom.active) {
        host.autoZoom.retarget(px, py);
    } else {
        host.navigate(zoomAt(host.view(), canvas, px, py, event.shiftKey ? 1 / CLICK_ZOOM : CLICK_ZOOM));
    }
}

function setupBox(canvas, host) {
    const selection = document.getElementById('selection');
    let drag = null;

    const endDrag = () => {
        drag = null;
        selection.hidden = true;
    };

    canvas.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || !drawsBox(event)) return;
        canvas.setPointerCapture(event.pointerId);
        drag = { start: { x: event.clientX, y: event.clientY }, rect: null };
    });

    canvas.addEventListener('pointermove', (event) => {
        if (!drag) return;
        const current = { x: event.clientX, y: event.clientY };
        if (!drag.rect && Math.hypot(current.x - drag.start.x, current.y - drag.start.y) < DRAG_THRESHOLD) {
            return;
        }
        drag.rect = selectionRect(canvas, drag.start, current);
        Object.assign(selection.style, {
            left: `${drag.rect.left}px`,
            top: `${drag.rect.top}px`,
            width: `${drag.rect.width}px`,
            height: `${drag.rect.height}px`,
        });
        selection.hidden = false;
    });

    canvas.addEventListener('pointerup', (event) => {
        if (!drag) return;
        const { start, rect } = drag;
        endDrag();
        if (rect) {
            const center = clientToCanvas(canvas, rect.left + rect.width / 2, rect.top + rect.height / 2);
            const factor = canvas.getBoundingClientRect().width / rect.width;
            host.navigate(zoomToRect(host.view(), canvas, center.px, center.py, factor));
        } else {
            click(canvas, host, clientToCanvas(canvas, start.x, start.y), event);
        }
    });

    canvas.addEventListener('pointercancel', endDrag);
    window.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') endDrag();
    });
}

function setupWheel(canvas, host) {
    canvas.addEventListener('contextmenu', (event) => {
        event.preventDefault();
        const { px, py } = clientToCanvas(canvas, event.clientX, event.clientY);
        host.navigate(zoomAt(host.view(), canvas, px, py, 1 / CLICK_ZOOM));
    });

    let wheelTimer = null;
    canvas.addEventListener('wheel', (event) => {
        event.preventDefault();
        const pixels = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * 16 : event.deltaY;
        const { px, py } = clientToCanvas(canvas, event.clientX, event.clientY);
        const view = zoomAt(host.view(), canvas, px, py, WHEEL_ZOOM_PER_PIXEL ** -pixels);
        host.move(view, { push: wheelTimer === null, glide: true });
        clearTimeout(wheelTimer);
        wheelTimer = setTimeout(() => {
            wheelTimer = null;
        }, WHEEL_GAP_MS);
    }, { passive: false });
}

// The mouse or one finger pans and two fingers pinch, with the view following them
function setupGestures(canvas, host) {
    const touches = new Map();
    let gesture = null;

    // Positions are measured from where the current set of fingers went down
    const restart = () => {
        gesture = { view: host.view(), start: new Map(touches), moved: gesture?.moved ?? false };
    };
    const at = (event) => {
        const { px, py } = clientToCanvas(canvas, event.clientX, event.clientY);
        return { x: px, y: py };
    };
    const middle = (points) => ({
        x: points.reduce((sum, p) => sum + p.x, 0) / points.length,
        y: points.reduce((sum, p) => sum + p.y, 0) / points.length,
    });

    canvas.addEventListener('pointerdown', (event) => {
        if (event.button !== 0 || drawsBox(event)) return;
        canvas.setPointerCapture(event.pointerId);
        if (touches.size === 0) gesture = null;
        touches.set(event.pointerId, at(event));
        restart();
    });

    canvas.addEventListener('pointermove', (event) => {
        if (!touches.has(event.pointerId)) return;
        touches.set(event.pointerId, at(event));
        const ids = [...gesture.start.keys()].slice(0, 2);
        const from = ids.map((id) => gesture.start.get(id));
        const to = ids.map((id) => touches.get(id));
        const [start, now] = [middle(from), middle(to)];
        if (!gesture.moved && Math.hypot(now.x - start.x, now.y - start.y) < DRAG_THRESHOLD && ids.length === 1) {
            return;
        }
        gesture.moved = true;
        canvas.classList.add('panning');

        let view = gesture.view;
        if (ids.length === 2) {
            const spread = (points) => Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
            const { dx, dy } = offsetFromCenter(view, canvas, start.x, start.y);
            const [x, y, zoom] = zoomView(view.x, view.y, view.zoom, dx, dy, spread(to) / Math.max(spread(from), 1));
            view = { x, y, zoom: Number(zoom) };
        }
        const size = pixelSize(view, canvas);
        // In whole pixels, for the renderer to keep those that stay in view
        const [px, py] = [start.x - now.x, start.y - now.y].map(Math.round);
        const [x, y] = pan(view.x, view.y, view.zoom, px * size, py * size);
        host.move({ x, y, zoom: view.zoom });
    });

    const lift = (event) => {
        if (!touches.delete(event.pointerId)) return;
        if (touches.size > 0) {
            restart();
            return;
        }
        canvas.classList.remove('panning');
        if (gesture.moved) {
            host.writeUrl(true);
        } else if (event.type === 'pointerup') {
            const { x, y } = gesture.start.get(event.pointerId);
            click(canvas, host, { px: x, py: y }, event);
        }
    };
    canvas.addEventListener('pointerup', lift);
    canvas.addEventListener('pointercancel', lift);
}

function setupKeyboard(canvas, host) {
    const pans = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    window.addEventListener('keydown', (event) => {
        if (event.target.closest('input, select, textarea, button') || event.ctrlKey || event.metaKey || event.altKey) return;
        const { width, height } = canvas;
        const panFraction = event.repeat ? HELD_PAN_FRACTION : KEY_PAN_FRACTION;
        const zoom = event.repeat ? HELD_ZOOM : CLICK_ZOOM;
        const go = (view) => (event.repeat ? host.move(view, { glide: true }) : host.navigate(view));
        if (pans[event.key]) {
            const [sx, sy] = pans[event.key];
            const view = host.view();
            const size = pixelSize(view, canvas);
            const [px, py] = [sx * width, sy * height].map((side) => Math.round(side * panFraction));
            const [x, y] = pan(view.x, view.y, view.zoom, px * size, py * size);
            go({ x, y, zoom: view.zoom });
        } else if (event.key === '+' || event.key === '=') {
            go(zoomAt(host.view(), canvas, width / 2, height / 2, zoom));
        } else if (event.key === '-' || event.key === '_') {
            go(zoomAt(host.view(), canvas, width / 2, height / 2, 1 / zoom));
        } else if (event.key === 'r' || event.key === 'R') {
            host.goToPreset();
        } else if (event.key === 'm' || event.key === 'M') {
            host.findMinibrot();
        } else if (event.key === 'j' || event.key === 'J') {
            host.toggleJulia();
        } else if (event.key === ' ') {
            host.toggleAutoZoom();
        } else {
            return;
        }
        event.preventDefault();
    });
}
