let worker = null;

/**
 * Looks for the minibrot nearest to the center of `view`, on a canvas of `size`, resolving to the
 * view that shows it, or to nothing if there is none. Only one search may run at a time.
 */
export function findMinibrot(view, { width, height }, iterations) {
    // Off the page's thread, as deep searches can take seconds
    worker ??= new Worker(new URL('finder-worker.js', import.meta.url), { type: 'module' });
    return new Promise((resolve, reject) => {
        worker.onmessage = ({ data }) => (data.error ? reject(new Error(data.error)) : resolve(data.view));
        worker.onerror = (event) => {
            worker.terminate();
            worker = null;
            reject(new Error(event.message || 'the search did not start'));
        };
        worker.postMessage({ view, aspect: height / width, iterations });
    });
}
