// Longer gaps between screen refreshes, as in background tabs, count as this many seconds
const MAX_STEP = 0.1;
// Colors move too slowly to need more than about 60 steps a second, on screens that refresh faster
const MIN_STEP_MS = 12;

/**
 * Moves the colors along the palette on every screen refresh. `host` connects it to the page:
 * `speed()`, in cycles per second, and `advance(cycles)`, which moves them, or returns false while
 * there is no finished picture to do that to.
 */
export function createCycle(host) {
    let request = 0;
    let lastTime = null;

    function step(time) {
        const speed = host.speed();
        request = speed ? requestAnimationFrame(step) : 0;
        if (!speed) {
            lastTime = null;
            return;
        }
        if (lastTime !== null && time - lastTime < MIN_STEP_MS) return;
        const seconds = lastTime === null ? 0 : Math.min((time - lastTime) / 1000, MAX_STEP);
        lastTime = host.advance(speed * seconds) ? time : null;
    }

    return {
        // Starts moving once there is a speed; it stops by itself
        start() {
            request ||= requestAnimationFrame(step);
        },
    };
}
