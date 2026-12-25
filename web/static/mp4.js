// Writes MP4 files with one video track, as `VideoEncoder` produces it.

const TIMESCALE = 90000;
// Upright and at its own size
const MATRIX = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000];

const u8 = (...values) => Uint8Array.from(values);
const u16 = (...values) => Uint8Array.from(values.flatMap((v) => [v >> 8, v]));
const u32 = (...values) => {
    const bytes = new DataView(new ArrayBuffer(4 * values.length));
    values.forEach((value, i) => bytes.setUint32(4 * i, value));
    return new Uint8Array(bytes.buffer);
};
const text = (string) => new TextEncoder().encode(string);

function concat(parts) {
    const joined = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    let at = 0;
    for (const part of parts) {
        joined.set(part, at);
        at += part.length;
    }
    return joined;
}

function box(type, ...parts) {
    const content = concat(parts);
    return concat([u32(content.length + 8), text(type), content]);
}

// A box that starts with a version and flags
const fullBox = (type, version, flags, ...parts) => box(type, u32((version << 24) | flags), ...parts);

// Runs of equal values, as `[count, value]`
function runs(values) {
    const found = [];
    for (const value of values) {
        if (found.at(-1)?.[1] === value) found.at(-1)[0]++;
        else found.push([1, value]);
    }
    return found;
}

// The numbers ISO 23091-2 gives to the names WebCodecs uses
const PRIMARIES = { bt709: 1, bt470bg: 5, smpte170m: 6 };
const TRANSFERS = { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 };
const MATRICES = { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 };

// How a decoder is set up for the track's codec
function sampleEntry({ codec, description, colorSpace }, width, height) {
    const [name, ...fields] = codec.split('.');
    const visual = [
        u8(0, 0, 0, 0, 0, 0), u16(1), new Uint8Array(16), u16(width, height), u32(0x480000, 0x480000, 0),
        u16(1), new Uint8Array(32), u16(24, 0xffff),
    ];
    const colors = [PRIMARIES[colorSpace?.primaries] ?? 1, TRANSFERS[colorSpace?.transfer] ?? 1, MATRICES[colorSpace?.matrix] ?? 1];
    const fullRange = Number(colorSpace?.fullRange ?? false);
    const color = box('colr', text('nclx'), u16(...colors), u8(fullRange << 7));
    if (name === 'vp09') {
        const [profile, level, depth] = fields.map(Number);
        const chroma420 = 1;
        const config = fullBox('vpcC', 1, 0, u8(profile, level, (depth << 4) | (chroma420 << 1) | fullRange, ...colors), u16(0));
        return box('vp09', ...visual, config, color);
    }
    const setup = ArrayBuffer.isView(description)
        ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
        : new Uint8Array(description);
    return box('avc1', ...visual, box('avcC', setup), color);
}

/**
 * An MP4 file as a `Blob`. `samples` are the encoded frames in the order they came,
 * `{ data, timestamp, key }` with their bytes and the time they show in microseconds, each shown
 * for 1 / `frameRate` seconds. `config` is the `decoderConfig` that came with the first, for H.264
 * in its `avc` format or for VP9.
 */
export function writeMp4({ samples, config, width, height, frameRate }) {
    const frame = Math.round(TIMESCALE / frameRate);
    const duration = samples.length * frame;
    // Encoders may send frames in another order than they show in
    const offsets = samples.map(({ timestamp }, i) => Math.round((timestamp * TIMESCALE) / 1e6 / frame) * frame - i * frame);
    const offsetRuns = runs(offsets);
    const keys = samples.flatMap(({ key }, i) => (key ? [i + 1] : []));

    const type = box('ftyp', text('isom'), u32(0x200), text('isomiso2mp41'));
    const movie = (dataAt) => {
        const table = box('stbl',
            fullBox('stsd', 0, 0, u32(1), sampleEntry(config, width, height)),
            fullBox('stts', 0, 0, u32(1, samples.length, frame)),
            ...(offsets.some(Boolean) ? [fullBox('ctts', 1, 0, u32(offsetRuns.length, ...offsetRuns.flat()))] : []),
            fullBox('stss', 0, 0, u32(keys.length, ...keys)),
            fullBox('stsc', 0, 0, u32(1, 1, samples.length, 1)),
            fullBox('stsz', 0, 0, u32(0, samples.length, ...samples.map(({ data }) => data.length))),
            fullBox('stco', 0, 0, u32(1, dataAt)));
        const media = box('mdia',
            fullBox('mdhd', 0, 0, u32(0, 0, TIMESCALE, duration), u16(0x55c4, 0)),
            fullBox('hdlr', 0, 0, u32(0), text('vide'), u32(0, 0, 0), text('Video\0')),
            box('minf',
                fullBox('vmhd', 0, 1, u16(0, 0, 0, 0)),
                box('dinf', fullBox('dref', 0, 0, u32(1), fullBox('url ', 0, 1))),
                table));
        return box('moov',
            fullBox('mvhd', 0, 0, u32(0, 0, TIMESCALE, duration, 0x10000), u16(0x100, 0), u32(0, 0, ...MATRIX, 0, 0, 0, 0, 0, 0, 2)),
            box('trak',
                fullBox('tkhd', 0, 3, u32(0, 0, 1, 0, duration, 0, 0), u16(0, 0, 0, 0), u32(...MATRIX, width * 0x10000, height * 0x10000)),
                media));
    };
    // The index goes first, so that players can start before they have the whole file
    const size = samples.reduce((sum, { data }) => sum + data.length, 0);
    const dataAt = type.length + movie(0).length + 8;
    return new Blob([type, movie(dataAt), u32(size + 8), text('mdat'), ...samples.map(({ data }) => data)], { type: 'video/mp4' });
}
