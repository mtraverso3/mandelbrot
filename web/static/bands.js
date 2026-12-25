// How far the scale of a view's color bands may be off for it to go on in those of the last one
const TOLERANCE = 0.25;

/** Whether a panned view, for which `chosen` were chosen, can keep the `previous` bands. */
export function canKeepBands(chosen, previous) {
    return Math.abs(chosen[0] / previous[0] - 1) <= TOLERANCE;
}
