// Color bands are `[scale, phase, start, scale, ...]`: an escape's position in the palette is its
// iteration count divided by the scale, plus the phase, and from each start on it goes on in
// another scale. See `ColorBands` in bands.rs.

export function sameBands(a, b) {
    if (!a || !b) return !a && !b;
    return a.length === b.length && a.every((value, i) => value === b[i]);
}

export function positionIn([scale, phase, ...bends], count) {
    let start = 0;
    for (let i = 0; i < bends.length && bends[i] <= count; i += 2) {
        phase += (bends[i] - start) / scale;
        [start, scale] = [bends[i], bends[i + 1]];
    }
    return (count - start) / scale + phase;
}
